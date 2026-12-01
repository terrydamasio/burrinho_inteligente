package br.burrinho.modelo;

import java.util.ArrayList;
import java.util.List;

/** Fila de peças na mesa (lista duplamente encadeada). */
public class Tabuleiro {
  CasaTabuleiro inicio = null;
  CasaTabuleiro fim = null;
  int tamanho = 0;

  private int primeiraCasa(Peca peca) {
    inicio = fim = new CasaTabuleiro(peca);
    tamanho = 1;
    return 0;
  }

  private void inserirDepois(CasaTabuleiro ref, Peca peca) {
    CasaTabuleiro c = new CasaTabuleiro(peca);
    c.anterior = ref; c.proximo = ref.proximo;
    if (ref.proximo != null) ref.proximo.anterior = c; else fim = c;
    ref.proximo = c; tamanho++;
  }

  private void inserirAntes(CasaTabuleiro ref, Peca peca) {
    CasaTabuleiro c = new CasaTabuleiro(peca);
    c.proximo = ref; c.anterior = ref.anterior;
    if (ref.anterior != null) ref.anterior.proximo = c; else inicio = c;
    ref.anterior = c; tamanho++;
  }

  private boolean compartilha(Peca a, Peca b) { return a.tem(b.esquerda) || a.tem(b.direita); }
  private boolean encaixaInicio(Peca peca) { return peca.tem(inicio.peca.esquerda); }
  private boolean encaixaFim(Peca peca) { return peca.tem(fim.peca.direita); }
  private boolean encaixaEntre(Peca peca, CasaTabuleiro a, CasaTabuleiro b) {
    int x = a.peca.direita, y = b.peca.esquerda;
    return (peca.esquerda == x && peca.direita == y) || (peca.esquerda == y && peca.direita == x);
  }

  /** Vira a peça, se preciso, para que o lado indicado tenha o valor pedido. */
  private void orientar(Peca peca, String lado, int valor) {
    int atual = lado.equals("esquerda") ? peca.esquerda : peca.direita;
    if (atual != valor) peca.virar();
  }

  private int antesDoInicio(Peca peca) {
    orientar(peca, "direita", inicio.peca.esquerda);
    inserirAntes(inicio, peca);
    return 2;
  }

  private int depoisDoFim(Peca peca) {
    orientar(peca, "esquerda", fim.peca.direita);
    inserirDepois(fim, peca);
    return 1;
  }

  private int entre(Peca peca, CasaTabuleiro a, int andadas) {
    int pontos = tamanho - andadas - 1;
    orientar(peca, "esquerda", a.peca.direita);
    inserirDepois(a, peca);
    return pontos;
  }

  /** Tenta encaixar varrendo a partir do início. Retorna os pontos ou -1. */
  public int incluirDoInicio(Peca peca) {
    if (tamanho == 0) return primeiraCasa(peca);
    if (tamanho == 1) {
      Peca casa = inicio.peca;
      if (!compartilha(peca, casa)) return -1;
      if (!peca.tem(casa.direita)) casa.virar();
      orientar(peca, "esquerda", casa.direita);
      inserirDepois(inicio, peca);
      return 1;
    }
    if (encaixaInicio(peca)) return antesDoInicio(peca);
    CasaTabuleiro atual = inicio;
    int andadas = 0;
    while (atual.proximo != null) {
      if (encaixaEntre(peca, atual, atual.proximo)) return entre(peca, atual, andadas);
      atual = atual.proximo; andadas++;
    }
    if (encaixaFim(peca)) return depoisDoFim(peca);
    return -1;
  }

  /** Tenta encaixar varrendo a partir do fim. Retorna os pontos ou -1. */
  public int incluirDoFim(Peca peca) {
    if (tamanho == 0) return primeiraCasa(peca);
    if (tamanho == 1) {
      Peca casa = inicio.peca;
      if (!compartilha(peca, casa)) return -1;
      if (!peca.tem(casa.esquerda)) casa.virar();
      orientar(peca, "direita", casa.esquerda);
      inserirAntes(inicio, peca);
      return 1;
    }
    if (encaixaFim(peca)) return depoisDoFim(peca);
    CasaTabuleiro atual = fim;
    int andadas = 0;
    while (atual.anterior != null) {
      if (encaixaEntre(peca, atual.anterior, atual)) return entre(peca, atual.anterior, andadas);
      atual = atual.anterior; andadas++;
    }
    if (encaixaInicio(peca)) return antesDoInicio(peca);
    return -1;
  }

  /** Verifica, sem alterar nada, se a peça encaixa em algum lugar. */
  public boolean podeEncaixar(Peca peca) {
    if (tamanho == 0) return true;
    if (tamanho == 1) return compartilha(peca, inicio.peca);
    if (encaixaInicio(peca) || encaixaFim(peca)) return true;
    for (CasaTabuleiro c = inicio; c.proximo != null; c = c.proximo)
      if (encaixaEntre(peca, c, c.proximo)) return true;
    return false;
  }

  public List<Peca> pecas() {
    List<Peca> r = new ArrayList<>();
    for (CasaTabuleiro c = inicio; c != null; c = c.proximo) r.add(c.peca);
    return r;
  }
}
