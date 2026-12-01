package br.burrinho.modelo;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/** As peças que ainda não foram encaixadas. */
public class Monte {
  final List<Peca> pecas = new ArrayList<>();

  public Monte() {
    for (int a = 0; a <= 6; a++) for (int b = a; b <= 6; b++) pecas.add(new Peca(a, b));
  }

  public int tamanho() { return pecas.size(); }
  public boolean vazio() { return pecas.isEmpty(); }
  Peca sortear() { return pecas.remove(ThreadLocalRandom.current().nextInt(pecas.size())); }
  void devolver(Peca peca) { peca.dono = null; pecas.add(peca); }
  boolean algumaEncaixa(Tabuleiro tabuleiro) { return pecas.stream().anyMatch(tabuleiro::podeEncaixar); }

  public List<Peca> ordenadas() {
    List<Peca> r = new ArrayList<>(pecas);
    r.sort(Comparator.comparingInt(Peca::menor).thenComparingInt(Peca::maior));
    return r;
  }
}
