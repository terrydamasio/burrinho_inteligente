package br.burrinho.modelo;

/** Nó da lista duplamente encadeada que forma a fila de peças. */
class CasaTabuleiro {
  final Peca peca;
  CasaTabuleiro proximo = null;
  CasaTabuleiro anterior = null;

  CasaTabuleiro(Peca peca) { this.peca = peca; }
}
