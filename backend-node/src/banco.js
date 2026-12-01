/* Banco de dados SQLite (módulo nativo node:sqlite).
   Tabelas:
   - jogador   : dados do cliente/jogador, login e senha (hash SHA-256)
   - partida   : partida encerrada (chave inteira com autoincremento)
   - resultado : desempenho de um jogador numa partida — duas chaves
                 estrangeiras: partida e jogador. */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const arquivo = process.env.DB_FILE || './data/burrinho.db';
mkdirSync(dirname(arquivo), { recursive: true });

export const db = new DatabaseSync(arquivo);

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS jogador (
    id     INTEGER PRIMARY KEY AUTOINCREMENT,
    nome   TEXT NOT NULL,
    login  TEXT NOT NULL UNIQUE,
    senha  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS partida (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    sala       TEXT NOT NULL,
    rodadas    INTEGER NOT NULL,
    motivo     TEXT NOT NULL,
    data_hora  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS resultado (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    partida_id  INTEGER NOT NULL REFERENCES partida(id) ON DELETE CASCADE,
    jogador_id  INTEGER NOT NULL REFERENCES jogador(id),
    posicao     INTEGER NOT NULL,
    pontos      INTEGER NOT NULL,
    encaixes    INTEGER NOT NULL,
    tentativas  INTEGER NOT NULL,
    vencedor    INTEGER NOT NULL
  );
`);
