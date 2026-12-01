-- Tabelas (iguais às do backend Node):
-- jogador   : dados do cliente/jogador, login e senha (hash SHA-256)
-- partida   : partida encerrada (chave inteira com autoincremento)
-- resultado : desempenho de um jogador numa partida — duas chaves
--             estrangeiras: partida e jogador.

CREATE TABLE IF NOT EXISTS jogador (
  id     INTEGER AUTO_INCREMENT PRIMARY KEY,
  nome   VARCHAR(100) NOT NULL,
  login  VARCHAR(100) NOT NULL UNIQUE,
  senha  VARCHAR(64)  NOT NULL
);

CREATE TABLE IF NOT EXISTS partida (
  id         INTEGER AUTO_INCREMENT PRIMARY KEY,
  sala       VARCHAR(10) NOT NULL,
  rodadas    INTEGER     NOT NULL,
  motivo     VARCHAR(20) NOT NULL,
  data_hora  VARCHAR(30) NOT NULL
);

CREATE TABLE IF NOT EXISTS resultado (
  id          INTEGER AUTO_INCREMENT PRIMARY KEY,
  partida_id  INTEGER NOT NULL REFERENCES partida(id) ON DELETE CASCADE,
  jogador_id  INTEGER NOT NULL REFERENCES jogador(id),
  posicao     INTEGER NOT NULL,
  pontos      INTEGER NOT NULL,
  encaixes    INTEGER NOT NULL,
  tentativas  INTEGER NOT NULL,
  vencedor    INTEGER NOT NULL
);
