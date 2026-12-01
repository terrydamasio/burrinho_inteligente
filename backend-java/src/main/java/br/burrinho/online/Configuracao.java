package br.burrinho.online;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/** CORS liberado (o frontend pode estar em outra origem) e WebSocket em /ws. */
@Configuration
@EnableWebSocket
public class Configuracao implements WebMvcConfigurer, WebSocketConfigurer {
  private final Salas salas;

  public Configuracao(Salas salas) { this.salas = salas; }

  @Override
  public void addCorsMappings(CorsRegistry registry) {
    registry.addMapping("/**").allowedOrigins("*").allowedMethods("*").allowedHeaders("*");
  }

  @Override
  public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
    registry.addHandler(salas, "/ws").setAllowedOrigins("*");
  }
}
