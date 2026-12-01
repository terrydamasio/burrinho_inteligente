package br.burrinho.modelo;

import java.util.LinkedHashMap;
import java.util.Map;

/** Uma peça de dominó com duas cabeças (0 a 6). */
public class Peca {
  int esquerda;
  int direita;
  final String id;
  Integer dono = null; // id do jogador que encaixou a peça

  public Peca(int esquerda, int direita) {
    this.esquerda = esquerda;
    this.direita = direita;
    this.id = Math.min(esquerda, direita) + "-" + Math.max(esquerda, direita);
  }

  public int menor() { return Math.min(esquerda, direita); }
  public int maior() { return Math.max(esquerda, direita); }
  boolean tem(int cabeca) { return esquerda == cabeca || direita == cabeca; }
  void virar() { int t = esquerda; esquerda = direita; direita = t; }

  @Override public String toString() { return "[" + esquerda + "|" + direita + "]"; }

  public Map<String, Object> toJson() {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("id", id);
    m.put("esquerda", esquerda);
    m.put("direita", direita);
    m.put("dono", dono);
    return m;
  }
}
