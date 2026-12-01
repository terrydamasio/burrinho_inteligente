package br.burrinho.api;

/** Erro com mensagem pertinente para o usuário e o status HTTP correspondente. */
public class ErroNegocio extends RuntimeException {
  public final int http;

  public ErroNegocio(String mensagem) { this(mensagem, 400); }
  public ErroNegocio(String mensagem, int http) { super(mensagem); this.http = http; }
}
