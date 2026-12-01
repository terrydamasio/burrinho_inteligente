package br.burrinho.modelo;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiConsumer;

/* =====================================================================
   MODELO DO JOGO — Burrinho Inteligente (roda no servidor)
   Mesma regra do jogo original (modelo.js), portada classe a classe.
   Os navegadores mandam ações ({ tipo, jogadorId, lado }) e o servidor
   repassa os eventos (puxou, jogou, vez, fim) a todos.
   ===================================================================== */
public class BurrinhoInteligente {
  public static final int MIN_JOGADORES = 2;
  public static final int MAX_JOGADORES = 4;
  public static final int LIMITE_HISTORICO = 8;

  /** Quem participa: login e nome. */
  public record Participante(String login, String nome) {}

  public final List<Jogador> jogadores = new ArrayList<>();
  public final int maxRodadas;
  final Tabuleiro tabuleiro = new Tabuleiro();
  final Monte monte = new Monte();
  public int vez = 0;
  public int rodada = 1;
  Peca pecaPuxada = null;
  final List<Map<String, Object>> historico = new ArrayList<>();
  public String fim = null; // "acabou" | "fechado" | "rodadas" | "abandono"
  String quemSaiu = null;
  private final List<BiConsumer<String, Map<String, Object>>> ouvintes = new ArrayList<>();

  public BurrinhoInteligente(List<Participante> participantes, int maxRodadas) {
    if (participantes == null || participantes.size() < MIN_JOGADORES || participantes.size() > MAX_JOGADORES)
      throw new IllegalArgumentException("A partida precisa de " + MIN_JOGADORES + " a " + MAX_JOGADORES + " jogadores.");
    for (int i = 0; i < participantes.size(); i++)
      jogadores.add(new Jogador(i, participantes.get(i).nome(), participantes.get(i).login()));
    this.maxRodadas = maxRodadas;
  }

  public Jogador jogadorDaVez() { return jogadores.get(vez); }
  public boolean terminou() { return fim != null; }

  /** Registra quem recebe os eventos (o gerenciador de salas). */
  public void aoEmitir(BiConsumer<String, Map<String, Object>> fn) { ouvintes.add(fn); }

  /** Porta de entrada única: cada navegador manda a ação com o próprio jogadorId. */
  public void executar(String tipo, int jogadorId, Object lado) {
    if (terminou()) throw new IllegalStateException("A partida já terminou.");
    if (jogadorId != vez) throw new IllegalStateException("Agora é a vez de " + jogadorDaVez().nome + ".");
    if ("puxar".equals(tipo)) { puxar(); return; }
    if ("jogar".equals(tipo)) { jogar(lado); return; }
    throw new IllegalStateException("Ação desconhecida.");
  }

  /** Alguém saiu no meio: a partida acaba e vale o placar atual. */
  public void abandonar(String nome) {
    if (terminou()) return;
    fim = "abandono";
    quemSaiu = nome;
    emitir("fim", resumoFim());
  }

  private void puxar() {
    if (pecaPuxada != null) throw new IllegalStateException("Você já puxou. Agora escolha: início ou fim.");
    pecaPuxada = monte.sortear();
    // A peça não é revelada: o jogador escolhe o lado às cegas.
    Map<String, Object> d = new LinkedHashMap<>();
    d.put("jogadorId", vez);
    emitir("puxou", d);
  }

  private void jogar(Object ladoBruto) {
    if (pecaPuxada == null) throw new IllegalStateException("Puxe uma peça antes de jogar.");
    String lado = ladoBruto == null || "".equals(ladoBruto) || Boolean.FALSE.equals(ladoBruto)
        ? "" : String.valueOf(ladoBruto).toUpperCase();
    if (!lado.equals("I") && !lado.equals("F")) throw new IllegalStateException("Escolha jogar pelo início ou pelo fim.");

    Jogador jogador = jogadorDaVez();
    Peca peca = pecaPuxada;
    pecaPuxada = null;
    String descricao = peca.toString();
    int ret = lado.equals("I") ? tabuleiro.incluirDoInicio(peca) : tabuleiro.incluirDoFim(peca);
    boolean encaixou = ret >= 0;

    if (encaixou) peca.dono = jogador.id;
    else monte.devolver(peca);
    jogador.registrar(ret, encaixou);

    Map<String, Object> pecaJson = new LinkedHashMap<>();
    pecaJson.put("id", peca.id);
    pecaJson.put("esquerda", peca.menor());
    pecaJson.put("direita", peca.maior());

    Map<String, Object> jogada = new LinkedHashMap<>();
    jogada.put("numero", historico.size() + 1);
    jogada.put("rodada", rodada);
    jogada.put("jogadorId", jogador.id);
    jogada.put("peca", pecaJson);
    jogada.put("descricao", descricao);
    jogada.put("lado", lado);
    jogada.put("encaixou", encaixou);
    jogada.put("pontos", encaixou ? ret : 0);
    historico.add(jogada);
    avancar(jogador.id);

    Map<String, Object> d = new LinkedHashMap<>();
    d.put("jogada", jogada);
    emitir("jogou", d);
    if (terminou()) emitir("fim", resumoFim());
    else {
      Map<String, Object> v = new LinkedHashMap<>();
      v.put("jogadorId", vez);
      v.put("rodada", rodada);
      emitir("vez", v);
    }
  }

  private void avancar(int idQueJogou) {
    int n = jogadores.size();
    vez = (idQueJogou + 1) % n;
    if (monte.vazio()) { fim = "acabou"; return; }
    if (idQueJogou == n - 1) {                       // fechou a rodada
      if (rodada >= maxRodadas) { fim = "rodadas"; return; }
      rodada++;
      if (!monte.algumaEncaixa(tabuleiro)) fim = "fechado";
    }
  }

  public List<Jogador> ranking() {
    List<Jogador> r = new ArrayList<>(jogadores);
    r.sort(Comparator.<Jogador>comparingInt(j -> -j.pontos)
        .thenComparingInt(j -> -j.encaixes)
        .thenComparingInt(j -> j.id));
    return r;
  }

  public List<Jogador> vencedores() {
    int max = jogadores.stream().mapToInt(j -> j.pontos).max().orElse(0);
    return jogadores.stream().filter(j -> j.pontos == max).toList();
  }

  public String motivoTexto() {
    if (fim == null) return "";
    return switch (fim) {
      case "acabou" -> "Todas as peças foram encaixadas.";
      case "fechado" -> "Jogo fechado: nenhuma peça do monte encaixa mais.";
      case "rodadas" -> "Chegou ao limite de rodadas.";
      case "abandono" -> quemSaiu + " saiu da partida. Vale o placar até aqui.";
      default -> "";
    };
  }

  public Map<String, Object> resumoFim() {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("motivo", fim);
    m.put("motivoTexto", motivoTexto());
    m.put("ranking", ranking().stream().map(Jogador::toJson).toList());
    m.put("vencedores", vencedores().stream().map(Jogador::toJson).toList());
    return m;
  }

  /** Foto serializável da partida — enviada aos navegadores junto de cada evento. */
  public Map<String, Object> estado() {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("jogadores", jogadores.stream().map(Jogador::toJson).toList());
    m.put("vez", vez);
    m.put("rodada", rodada);
    m.put("maxRodadas", maxRodadas);
    m.put("tabuleiro", tabuleiro.pecas().stream().map(Peca::toJson).toList());
    m.put("monte", monte.ordenadas().stream().map(Peca::toJson).toList());
    m.put("temPecaPuxada", pecaPuxada != null);
    m.put("fim", fim);
    m.put("totalJogadas", historico.size());
    List<Map<String, Object>> ultimas =
        new ArrayList<>(historico.subList(Math.max(0, historico.size() - LIMITE_HISTORICO), historico.size()));
    java.util.Collections.reverse(ultimas);
    m.put("historico", ultimas);
    m.put("resultadoFim", terminou() ? resumoFim() : null);
    return m;
  }

  private void emitir(String tipo, Map<String, Object> dados) {
    for (BiConsumer<String, Map<String, Object>> fn : ouvintes) fn.accept(tipo, dados);
  }
}
