package br.burrinho.online;

import br.burrinho.api.Servicos;
import br.burrinho.api.Sessoes;
import br.burrinho.api.Sessoes.Sessao;
import br.burrinho.modelo.BurrinhoInteligente;
import br.burrinho.modelo.BurrinhoInteligente.Participante;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;

/* =====================================================================
   SALAS ONLINE (WebSocket)
   O servidor é o único dono da partida: guarda o modelo, valida a vez,
   aplica as regras, calcula os pontos e repassa os eventos a todos.
   Mesmo protocolo do backend Node (salas.js):

   Navegador -> servidor               Servidor -> navegador
   { tipo:'autenticar', token }        { tipo:'autenticado', jogador }
   { tipo:'criarSala', rodadas }       { tipo:'salas', salas:[...] }
   { tipo:'entrarSala', codigo }       { tipo:'sala', sala|null }
   { tipo:'sairSala' }                 { tipo:'evento', evento, dados, estado }
   { tipo:'iniciar' }                  { tipo:'erro', mensagem }
   { tipo:'puxar' }                    { tipo:'sessaoInvalida', mensagem }
   { tipo:'jogar', lado:'I'|'F' }

   Todas as mensagens passam por um único lock (métodos synchronized):
   o modelo não é thread-safe e as salas são compartilhadas.
   ===================================================================== */
@Component
public class Salas extends TextWebSocketHandler {

  /** Uma sala de espera/partida. */
  static class Sala {
    final String codigo;
    String dono;
    final int rodadas;
    List<Participante> membros = new ArrayList<>();
    String status = "aguardando"; // "aguardando" | "jogando" | "encerrada"
    BurrinhoInteligente partida = null;

    Sala(String codigo, Participante dono, int rodadas) {
      this.codigo = codigo;
      this.dono = dono.login();
      this.rodadas = rodadas;
      membros.add(dono);
    }

    boolean tem(String login) { return membros.stream().anyMatch(m -> m.login().equals(login)); }
  }

  /** Conexão de um navegador: a sessão (com envio seguro entre threads) e quem está nela. */
  static class Conexao {
    final WebSocketSession ws;
    Sessao sessao = null;
    Conexao(WebSocketSession ws) { this.ws = ws; }
  }

  private final Map<String, Sala> salas = new LinkedHashMap<>();       // codigo -> Sala
  private final Map<String, Conexao> clientes = new LinkedHashMap<>(); // login -> conexão
  private final Map<String, Conexao> conexoes = new HashMap<>();       // id da sessão ws -> conexão
  private final ObjectMapper json = new ObjectMapper();
  private final Servicos servicos;
  private final Sessoes sessoes;

  public Salas(Servicos servicos, Sessoes sessoes) {
    this.servicos = servicos;
    this.sessoes = sessoes;
  }

  /* ---------- envio ---------- */

  private static Map<String, Object> msg(Object... pares) {
    Map<String, Object> m = new LinkedHashMap<>();
    for (int i = 0; i + 1 < pares.length; i += 2) m.put((String) pares[i], pares[i + 1]);
    return m;
  }

  private void enviar(Conexao c, Map<String, Object> m) {
    if (c == null || !c.ws.isOpen()) return;
    try { c.ws.sendMessage(new TextMessage(json.writeValueAsString(m))); }
    catch (Exception e) { System.err.println("Falha ao enviar: " + e.getMessage()); }
  }

  private void paraLogin(String login, Map<String, Object> m) { enviar(clientes.get(login), m); }
  private void paraSala(Sala sala, Map<String, Object> m) {
    for (Participante p : new ArrayList<>(sala.membros)) paraLogin(p.login(), m);
  }

  private Sala salaDe(String login) {
    return salas.values().stream().filter(s -> s.tem(login)).findFirst().orElse(null);
  }

  private Map<String, Object> salaJson(Sala s) {
    List<Map<String, Object>> jogadores = new ArrayList<>();
    for (Participante m : s.membros)
      jogadores.add(msg("login", m.login(), "nome", m.nome(), "online", clientes.containsKey(m.login())));
    return msg("codigo", s.codigo, "dono", s.dono, "rodadas", s.rodadas, "status", s.status, "jogadores", jogadores);
  }

  private List<Map<String, Object>> listaSalas() {
    return salas.values().stream().map(this::salaJson).toList();
  }

  private void avisarSalas() {
    Map<String, Object> m = msg("tipo", "salas", "salas", listaSalas());
    for (Conexao c : new ArrayList<>(clientes.values())) enviar(c, m);
  }

  private void atualizarSala(Sala sala) {
    paraSala(sala, msg("tipo", "sala", "sala", salaJson(sala)));
    avisarSalas();
  }

  private String novoCodigo() {
    String letras = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    String c;
    do {
      StringBuilder sb = new StringBuilder();
      for (int i = 0; i < 4; i++) sb.append(letras.charAt(ThreadLocalRandom.current().nextInt(letras.length())));
      c = sb.toString();
    } while (salas.containsKey(c));
    return c;
  }

  /* ---------- regras das salas ---------- */

  private void sairDaSala(String login) {
    Sala sala = salaDe(login);
    if (sala == null) return;
    Participante membro = sala.membros.stream().filter(m -> m.login().equals(login)).findFirst().get();
    if (sala.status.equals("jogando")) sala.partida.abandonar(membro.nome()); // dispara 'fim' para todos
    sala.membros = new ArrayList<>(sala.membros.stream().filter(m -> !m.login().equals(login)).toList());
    paraLogin(login, msg("tipo", "sala", "sala", null));
    if (sala.membros.isEmpty()) salas.remove(sala.codigo);
    else {
      if (sala.dono.equals(login)) sala.dono = sala.membros.get(0).login();
      paraSala(sala, msg("tipo", "sala", "sala", salaJson(sala)));
    }
    avisarSalas();
  }

  private void iniciarPartida(Sala sala) {
    BurrinhoInteligente partida = new BurrinhoInteligente(sala.membros, sala.rodadas);
    sala.partida = partida;
    sala.status = "jogando";
    partida.aoEmitir((evento, dados) -> {
      if (evento.equals("fim")) {
        sala.status = "encerrada";
        try {
          servicos.salvarPartida(sala.codigo, partida.maxRodadas, partida.fim, partida.ranking(), partida.vencedores());
        } catch (Exception e) { System.err.println(e.getMessage()); }
      }
      paraSala(sala, msg("tipo", "evento", "evento", evento, "dados", dados, "estado", partida.estado()));
      if (evento.equals("fim")) atualizarSala(sala);
    });
    atualizarSala(sala);
    paraSala(sala, msg("tipo", "evento", "evento", "inicio", "dados", Map.of(), "estado", partida.estado()));
  }

  /** Igual a Number.parseInt do JS: lê o inteiro do começo do texto, ou null. */
  private static Integer parseIntJs(Object v) {
    if (v == null) return null;
    Matcher m = Pattern.compile("^\\s*([+-]?\\d+)").matcher(String.valueOf(v));
    if (!m.find()) return null;
    try { return Integer.parseInt(m.group(1)); } catch (NumberFormatException e) { return null; }
  }

  private void criarSala(Sessao s, Map<String, Object> m) {
    if (salaDe(s.login()) != null) throw new IllegalStateException("Você já está numa sala.");
    Integer rodadas = parseIntJs(m.get("rodadas"));
    if (rodadas == null || rodadas < 1 || rodadas > 99) throw new IllegalStateException("Escolha entre 1 e 99 rodadas.");
    Sala sala = new Sala(novoCodigo(), new Participante(s.login(), s.nome()), rodadas);
    salas.put(sala.codigo, sala);
    atualizarSala(sala);
  }

  private void entrarSala(Sessao s, Map<String, Object> m) {
    if (salaDe(s.login()) != null) throw new IllegalStateException("Você já está numa sala.");
    Object bruto = m.get("codigo");
    String codigo = (bruto == null || "".equals(bruto) ? "" : String.valueOf(bruto)).trim().toUpperCase();
    Sala sala = salas.get(codigo);
    if (sala == null) throw new IllegalStateException("Sala não encontrada.");
    if (sala.status.equals("jogando")) throw new IllegalStateException("Essa sala já está jogando.");
    if (sala.membros.size() >= BurrinhoInteligente.MAX_JOGADORES) throw new IllegalStateException("A sala está cheia (máximo 4).");
    sala.membros.add(new Participante(s.login(), s.nome()));
    atualizarSala(sala);
  }

  private void iniciar(Sessao s) {
    Sala sala = salaDe(s.login());
    if (sala == null) throw new IllegalStateException("Você não está numa sala.");
    if (!sala.dono.equals(s.login())) throw new IllegalStateException("Só quem criou a sala pode começar a partida.");
    if (sala.status.equals("jogando")) throw new IllegalStateException("A partida já começou.");
    if (sala.membros.size() < BurrinhoInteligente.MIN_JOGADORES) throw new IllegalStateException("Espere ao menos 2 jogadores na sala.");
    iniciarPartida(sala);
  }

  private void jogarNaPartida(String login, String tipo, Object lado) {
    Sala sala = salaDe(login);
    if (sala == null || sala.partida == null) throw new IllegalStateException("Você não está numa partida.");
    int jogadorId = -1;
    for (int i = 0; i < sala.partida.jogadores.size(); i++)
      if (sala.partida.jogadores.get(i).login.equals(login)) { jogadorId = i; break; }
    sala.partida.executar(tipo, jogadorId, lado);
  }

  /** Quem volta (recarregou a página) recebe a sala e a foto da partida. */
  private void sincronizar(String login) {
    Sala sala = salaDe(login);
    enviar(clientes.get(login), msg("tipo", "salas", "salas", listaSalas()));
    if (sala == null) { paraLogin(login, msg("tipo", "sala", "sala", null)); return; }
    atualizarSala(sala);
    if (sala.partida != null && !sala.status.equals("aguardando"))
      paraLogin(login, msg("tipo", "evento", "evento", "sincronizar", "dados", Map.of(), "estado", sala.partida.estado()));
  }

  /* ---------- WebSocket ---------- */

  @Override
  public synchronized void afterConnectionEstablished(WebSocketSession ws) {
    conexoes.put(ws.getId(), new Conexao(new ConcurrentWebSocketSessionDecorator(ws, 10_000, 1 << 20)));
  }

  @Override
  @SuppressWarnings("unchecked")
  protected synchronized void handleTextMessage(WebSocketSession ws, TextMessage texto) {
    Conexao c = conexoes.get(ws.getId());
    if (c == null) return;
    Map<String, Object> m;
    try {
      Object lido = json.readValue(texto.getPayload(), Object.class);
      if (!(lido instanceof Map)) throw new IllegalArgumentException();
      m = (Map<String, Object>) lido;
    } catch (Exception e) {
      enviar(c, msg("tipo", "erro", "mensagem", "Mensagem inválida."));
      return;
    }
    Object tipo = m.get("tipo");

    if ("autenticar".equals(tipo)) {
      c.sessao = sessoes.buscar(m.get("token"));
      if (c.sessao == null) { enviar(c, msg("tipo", "sessaoInvalida", "mensagem", "Sessão expirada. Entre de novo.")); return; }
      Conexao antigo = clientes.get(c.sessao.login());
      if (antigo != null && antigo != c) {
        enviar(antigo, msg("tipo", "sessaoInvalida", "mensagem", "Você entrou em outra janela."));
        try { antigo.ws.close(); } catch (Exception ignorado) { }
      }
      clientes.put(c.sessao.login(), c);
      enviar(c, msg("tipo", "autenticado", "jogador", msg("login", c.sessao.login(), "nome", c.sessao.nome())));
      sincronizar(c.sessao.login());
      return;
    }

    if (c.sessao == null) { enviar(c, msg("tipo", "sessaoInvalida", "mensagem", "Entre com seu login primeiro.")); return; }
    Sessao s = c.sessao;
    try {
      switch (String.valueOf(tipo)) {
        case "criarSala" -> criarSala(s, m);
        case "entrarSala" -> entrarSala(s, m);
        case "sairSala" -> sairDaSala(s.login());
        case "iniciar" -> iniciar(s);
        case "puxar" -> jogarNaPartida(s.login(), "puxar", null);
        case "jogar" -> jogarNaPartida(s.login(), "jogar", m.get("lado"));
        default -> enviar(c, msg("tipo", "erro", "mensagem", "Ação desconhecida."));
      }
    } catch (Exception e) {
      enviar(c, msg("tipo", "erro", "mensagem", e.getMessage()));
    }
  }

  @Override
  public synchronized void afterConnectionClosed(WebSocketSession ws, CloseStatus status) {
    Conexao c = conexoes.remove(ws.getId());
    if (c == null || c.sessao == null || clientes.get(c.sessao.login()) != c) return;
    String login = c.sessao.login();
    clientes.remove(login);
    Sala sala = salaDe(login);
    // Fora de partida, fechar a página tira o jogador da sala.
    // Durante a partida ele continua nela e pode voltar fazendo login de novo.
    if (sala != null && !sala.status.equals("jogando")) sairDaSala(login);
    else if (sala != null) atualizarSala(sala);
  }
}
