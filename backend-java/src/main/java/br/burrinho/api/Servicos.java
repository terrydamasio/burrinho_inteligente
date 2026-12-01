package br.burrinho.api;

import br.burrinho.modelo.Jogador;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.PreparedStatement;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/* Funcionalidades do backend (usadas pelos endpoints REST e pelas salas).
   Cada método retorna o valor pedido ou lança ErroNegocio com a mensagem
   pertinente — o endpoint transforma isso em { status: 'erro', mensagem }. */
@Service
public class Servicos {
  private static final DateTimeFormatter ISO =
      DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'");

  private final JdbcTemplate jdbc;

  public Servicos(JdbcTemplate jdbc) { this.jdbc = jdbc; }

  static String hash(Object senha) {
    try {
      byte[] d = MessageDigest.getInstance("SHA-256").digest(String.valueOf(senha).getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(d);
    } catch (Exception e) { throw new IllegalStateException(e); }
  }

  static String texto(Object v) { return v instanceof String s ? s.trim() : ""; }
  static boolean vazio(Object v) { return v == null || "".equals(v) || Boolean.FALSE.equals(v); }

  /** Autenticação: lê o jogador pelo login e compara a senha. Retorna true/false. */
  public boolean autenticar(Object login, Object senha) {
    List<String> r = jdbc.queryForList("SELECT senha FROM jogador WHERE login = ?", String.class, texto(login));
    return !r.isEmpty() && r.get(0).equals(hash(senha));
  }

  /** Lê id, nome e login do jogador; null se não existir. */
  public Map<String, Object> buscarJogador(Object login) {
    List<Map<String, Object>> r = jdbc.query("SELECT id, nome, login FROM jogador WHERE login = ?", (rs, i) -> {
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", rs.getInt("id"));
      m.put("nome", rs.getString("nome"));
      m.put("login", rs.getString("login"));
      return m;
    }, texto(login));
    return r.isEmpty() ? null : r.get(0);
  }

  /** Troca de senha: autentica com a senha atual e grava a nova. */
  public void trocarSenha(Object login, Object senhaAtual, Object novaSenha) {
    if (texto(login).isEmpty() || vazio(senhaAtual) || vazio(novaSenha))
      throw new ErroNegocio("Informe login, senha atual e nova senha.");
    if (String.valueOf(novaSenha).length() < 4) throw new ErroNegocio("A nova senha precisa ter ao menos 4 caracteres.");
    if (!autenticar(login, senhaAtual)) throw new ErroNegocio("Login ou senha atual inválidos.", 401);
    int n = jdbc.update("UPDATE jogador SET senha = ? WHERE login = ?", hash(novaSenha), texto(login));
    if (n != 1) throw new ErroNegocio("Não foi possível trocar a senha.", 500);
  }

  /** Cadastro de jogador (cliente): só verifica se o login já existe. */
  public void cadastrarJogador(Map<String, Object> dados) {
    Map<String, Object> d = dados == null ? Map.of() : dados;
    Object nome = d.get("nome"), login = d.get("login"), senha = d.get("senha");
    if (texto(nome).isEmpty() || texto(login).isEmpty() || vazio(senha))
      throw new ErroNegocio("Informe nome, login e senha.");
    if (buscarJogador(login) != null) throw new ErroNegocio("O login \"" + texto(login) + "\" já existe.", 409);
    String n = texto(nome);
    jdbc.update("INSERT INTO jogador (nome, login, senha) VALUES (?, ?, ?)",
        n.substring(0, Math.min(16, n.length())), texto(login), hash(senha));
  }

  /** Cadastro de partida encerrada e dos resultados de cada jogador. Retorna o id gerado. */
  @Transactional
  public int salvarPartida(String sala, int rodadas, String motivo, List<Jogador> ranking, List<Jogador> vencedores) {
    Set<String> vencedoresLogin = vencedores.stream().map(v -> v.login).collect(Collectors.toSet());
    try {
      GeneratedKeyHolder chave = new GeneratedKeyHolder();
      String agora = ZonedDateTime.now(ZoneOffset.UTC).format(ISO);
      jdbc.update(con -> {
        PreparedStatement ps = con.prepareStatement(
            "INSERT INTO partida (sala, rodadas, motivo, data_hora) VALUES (?, ?, ?, ?)", new String[] {"ID"});
        ps.setString(1, sala);
        ps.setInt(2, rodadas);
        ps.setString(3, motivo);
        ps.setString(4, agora);
        return ps;
      }, chave);
      int partidaId = chave.getKey().intValue();
      for (int i = 0; i < ranking.size(); i++) {
        Jogador j = ranking.get(i);
        jdbc.update("""
            INSERT INTO resultado (partida_id, jogador_id, posicao, pontos, encaixes, tentativas, vencedor)
            VALUES (?, (SELECT id FROM jogador WHERE login = ?), ?, ?, ?, ?, ?)""",
            partidaId, j.login, i + 1, j.pontos, j.encaixes, j.tentativas, vencedoresLogin.contains(j.login) ? 1 : 0);
      }
      return partidaId;
    } catch (Exception e) {
      throw new ErroNegocio("Não foi possível salvar a partida: " + e.getMessage(), 500);
    }
  }

  /** Consulta as partidas de um jogador (pelo login), com todos os participantes. */
  public List<Map<String, Object>> consultarPartidas(String login) {
    Map<String, Object> jogador = buscarJogador(login);
    if (jogador == null) throw new ErroNegocio("Jogador \"" + texto(login) + "\" não encontrado.", 404);
    return jdbc.query("""
        SELECT p.id, p.sala, p.rodadas, p.motivo, p.data_hora,
               r.posicao, r.pontos, r.encaixes, r.tentativas, r.vencedor
          FROM resultado r JOIN partida p ON p.id = r.partida_id
         WHERE r.jogador_id = ?
         ORDER BY p.id DESC""", (rs, i) -> {
      Map<String, Object> p = new LinkedHashMap<>();
      int id = rs.getInt("id");
      p.put("id", id);
      p.put("sala", rs.getString("sala"));
      p.put("rodadas", rs.getInt("rodadas"));
      p.put("motivo", rs.getString("motivo"));
      p.put("dataHora", rs.getString("data_hora"));
      p.put("posicao", rs.getInt("posicao"));
      p.put("pontos", rs.getInt("pontos"));
      p.put("encaixes", rs.getInt("encaixes"));
      p.put("tentativas", rs.getInt("tentativas"));
      p.put("vencedor", rs.getInt("vencedor") == 1);
      p.put("participantes", participantes(id));
      return p;
    }, jogador.get("id"));
  }

  private List<Map<String, Object>> participantes(int partidaId) {
    return jdbc.query("""
        SELECT j.nome, j.login, r.posicao, r.pontos, r.vencedor
          FROM resultado r JOIN jogador j ON j.id = r.jogador_id
         WHERE r.partida_id = ? ORDER BY r.posicao""", (rs, i) -> {
      Map<String, Object> x = new LinkedHashMap<>();
      x.put("nome", rs.getString("nome"));
      x.put("login", rs.getString("login"));
      x.put("posicao", rs.getInt("posicao"));
      x.put("pontos", rs.getInt("pontos"));
      x.put("vencedor", rs.getInt("vencedor") == 1);
      return x;
    }, partidaId);
  }
}
