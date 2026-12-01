package br.burrinho.api;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/** token -> { login, nome }. O token identifica o navegador no WebSocket. */
@Component
public class Sessoes {
  public record Sessao(String login, String nome) {}

  private final Map<String, Sessao> porToken = new ConcurrentHashMap<>();

  public String criar(String login, String nome) {
    String token = UUID.randomUUID().toString();
    porToken.put(token, new Sessao(login, nome));
    return token;
  }

  public Sessao buscar(Object token) {
    return token instanceof String t ? porToken.get(t) : null;
  }
}
