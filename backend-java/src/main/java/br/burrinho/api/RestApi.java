package br.burrinho.api;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** Endpoints REST. Toda resposta traz { status: 'sucesso' | 'erro', mensagem? }. */
@RestController
public class RestApi {
  private final Servicos servicos;
  private final Sessoes sessoes;

  public RestApi(Servicos servicos, Sessoes sessoes) {
    this.servicos = servicos;
    this.sessoes = sessoes;
  }

  private static Map<String, Object> corpo(String status) {
    Map<String, Object> m = new LinkedHashMap<>();
    m.put("status", status);
    return m;
  }

  private static ResponseEntity<Map<String, Object>> ok(Object... extra) {
    Map<String, Object> m = corpo("sucesso");
    for (int i = 0; i + 1 < extra.length; i += 2) m.put((String) extra[i], extra[i + 1]);
    return ResponseEntity.ok(m);
  }

  private static ResponseEntity<Map<String, Object>> falha(Exception e, Object... extra) {
    int http = e instanceof ErroNegocio en ? en.http : 500;
    Map<String, Object> m = corpo("erro");
    m.put("mensagem", e.getMessage() != null ? e.getMessage() : "Erro inesperado.");
    for (int i = 0; i + 1 < extra.length; i += 2) m.put((String) extra[i], extra[i + 1]);
    return ResponseEntity.status(http).body(m);
  }

  private static Map<String, Object> seguro(Map<String, Object> body) { return body == null ? Map.of() : body; }

  @GetMapping("/")
  public Map<String, Object> raiz() {
    Map<String, Object> m = corpo("sucesso");
    m.put("servidor", "java");
    m.put("mensagem", "Burrinho Inteligente online");
    return m;
  }

  /** Autenticação — entrada: login e senha; retorno: status do login. */
  @PostMapping("/api/autenticacao")
  public ResponseEntity<Map<String, Object>> autenticacao(@RequestBody(required = false) Map<String, Object> body) {
    try {
      Map<String, Object> b = seguro(body);
      if (!servicos.autenticar(b.get("login"), b.get("senha"))) {
        Map<String, Object> m = corpo("erro");
        m.put("autenticado", false);
        m.put("mensagem", "Login ou senha inválidos.");
        return ResponseEntity.status(401).body(m);
      }
      Map<String, Object> j = servicos.buscarJogador(b.get("login"));
      String login = (String) j.get("login"), nome = (String) j.get("nome");
      String token = sessoes.criar(login, nome);
      Map<String, Object> jogador = new LinkedHashMap<>();
      jogador.put("login", login);
      jogador.put("nome", nome);
      return ok("autenticado", true, "token", token, "jogador", jogador);
    } catch (Exception e) { return falha(e, "autenticado", false); }
  }

  /** Troca de senha — entrada: login, senha atual e nova senha. */
  @PostMapping("/api/troca-senha")
  public ResponseEntity<Map<String, Object>> trocaSenha(@RequestBody(required = false) Map<String, Object> body) {
    try {
      Map<String, Object> b = seguro(body);
      servicos.trocarSenha(b.get("login"), b.get("senhaAtual"), b.get("novaSenha"));
      return ok();
    } catch (Exception e) { return falha(e); }
  }

  /** Cadastro de jogador (cliente) — entrada: nome, login e senha. */
  @PostMapping("/api/jogadores")
  public ResponseEntity<Map<String, Object>> cadastro(@RequestBody(required = false) Map<String, Object> body) {
    try {
      servicos.cadastrarJogador(body);
      return ok();
    } catch (Exception e) { return falha(e); }
  }

  /** Consulta das partidas de um jogador — entrada: login. */
  @GetMapping("/api/jogadores/{login}/partidas")
  public ResponseEntity<Map<String, Object>> partidas(@PathVariable String login) {
    try {
      return ok("partidas", servicos.consultarPartidas(login));
    } catch (Exception e) { return falha(e, "partidas", List.of()); }
  }

  /** JSON malformado: mesma resposta do backend Node. */
  @ExceptionHandler(HttpMessageNotReadableException.class)
  public ResponseEntity<Map<String, Object>> invalida() {
    Map<String, Object> m = corpo("erro");
    m.put("mensagem", "Requisição inválida.");
    return ResponseEntity.status(400).body(m);
  }
}
