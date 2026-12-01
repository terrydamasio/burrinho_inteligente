package br.burrinho.modelo;

import java.util.LinkedHashMap;
import java.util.Map;

/** Um jogador humano (identificado pelo login) e sua pontuação. */
public class Jogador {
  public final int id;
  public final String nome;
  public final String login;
  public int pontos = 0;
  public int encaixes = 0;
  public int tentativas = 0;

  public Jogador(int id, String nome, String login) {
    this.id = id;
    this.nome = nome;
    this.login = login;
  }

  void registrar(int pts, boolean encaixou) {
    tentativas++;
    if (encaixou) { encaixes++; pontos += pts; }
  }

  public Map<String, Object> toJson() {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("nome", nome);
    m.put("login", login);
    m.put("pontos", pontos);
    m.put("encaixes", encaixes);
    m.put("tentativas", tentativas);
    return m;
  }
}
