package br.burrinho;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Backend Java (Spring Boot) do Burrinho Inteligente online.
    REST em /api/*  e  WebSocket em /ws  na mesma porta (padrão 8080). */
@SpringBootApplication
public class BurrinhoApplication {
  public static void main(String[] args) {
    SpringApplication.run(BurrinhoApplication.class, args);
  }
}
