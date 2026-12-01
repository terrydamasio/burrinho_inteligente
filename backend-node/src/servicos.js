/* Funcionalidades do backend (usadas pelos endpoints REST e pelas salas).
   Cada função retorna o valor pedido ou lança ErroNegocio com a mensagem
   pertinente — o endpoint transforma isso em { status: 'erro', mensagem }. */
import { createHash } from 'node:crypto';
import { db } from './banco.js';

export class ErroNegocio extends Error {
  constructor(mensagem, http = 400) { super(mensagem); this.http = http; }
}

const hash = senha => createHash('sha256').update(String(senha)).digest('hex');
const texto = v => (typeof v === 'string' ? v.trim() : '');

/** Autenticação: lê o jogador pelo login e compara a senha. Retorna true/false. */
export function autenticar(login, senha) {
  const j = db.prepare('SELECT senha FROM jogador WHERE login = ?').get(texto(login));
  return Boolean(j) && j.senha === hash(senha);
}

export function buscarJogador(login) {
  return db.prepare('SELECT id, nome, login FROM jogador WHERE login = ?').get(texto(login)) || null;
}

/** Troca de senha: autentica com a senha atual e grava a nova. */
export function trocarSenha(login, senhaAtual, novaSenha) {
  if (!texto(login) || !senhaAtual || !novaSenha) throw new ErroNegocio('Informe login, senha atual e nova senha.');
  if (String(novaSenha).length < 4) throw new ErroNegocio('A nova senha precisa ter ao menos 4 caracteres.');
  if (!autenticar(login, senhaAtual)) throw new ErroNegocio('Login ou senha atual inválidos.', 401);
  const r = db.prepare('UPDATE jogador SET senha = ? WHERE login = ?').run(hash(novaSenha), texto(login));
  if (r.changes !== 1) throw new ErroNegocio('Não foi possível trocar a senha.', 500);
}

/** Cadastro de jogador (cliente): só verifica se o login já existe. */
export function cadastrarJogador({ nome, login, senha } = {}) {
  if (!texto(nome) || !texto(login) || !senha) throw new ErroNegocio('Informe nome, login e senha.');
  if (buscarJogador(login)) throw new ErroNegocio(`O login "${texto(login)}" já existe.`, 409);
  db.prepare('INSERT INTO jogador (nome, login, senha) VALUES (?, ?, ?)').run(texto(nome).slice(0, 16), texto(login), hash(senha));
}

/** Cadastro de partida encerrada e dos resultados de cada jogador. Retorna o id gerado. */
export function salvarPartida({ sala, rodadas, motivo, ranking, vencedores }) {
  const vencedoresLogin = new Set(vencedores.map(v => v.login));
  db.exec('BEGIN');
  try {
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO partida (sala, rodadas, motivo, data_hora) VALUES (?, ?, ?, ?)'
    ).run(sala, rodadas, motivo, new Date().toISOString());
    const ins = db.prepare(`INSERT INTO resultado
      (partida_id, jogador_id, posicao, pontos, encaixes, tentativas, vencedor)
      VALUES (?, (SELECT id FROM jogador WHERE login = ?), ?, ?, ?, ?, ?)`);
    ranking.forEach((j, i) =>
      ins.run(lastInsertRowid, j.login, i + 1, j.pontos, j.encaixes, j.tentativas, vencedoresLogin.has(j.login) ? 1 : 0));
    db.exec('COMMIT');
    return Number(lastInsertRowid);
  } catch (e) {
    db.exec('ROLLBACK');
    throw new ErroNegocio(`Não foi possível salvar a partida: ${e.message}`, 500);
  }
}

/** Consulta as partidas de um jogador (pelo login), com todos os participantes. */
export function consultarPartidas(login) {
  const jogador = buscarJogador(login);
  if (!jogador) throw new ErroNegocio(`Jogador "${texto(login)}" não encontrado.`, 404);
  const partidas = db.prepare(`
    SELECT p.id, p.sala, p.rodadas, p.motivo, p.data_hora AS dataHora,
           r.posicao, r.pontos, r.encaixes, r.tentativas, r.vencedor
      FROM resultado r JOIN partida p ON p.id = r.partida_id
     WHERE r.jogador_id = ?
     ORDER BY p.id DESC`).all(jogador.id);
  const participantes = db.prepare(`
    SELECT j.nome, j.login, r.posicao, r.pontos, r.vencedor
      FROM resultado r JOIN jogador j ON j.id = r.jogador_id
     WHERE r.partida_id = ? ORDER BY r.posicao`);
  return partidas.map(p => ({
    id: p.id, sala: p.sala, rodadas: p.rodadas, motivo: p.motivo, dataHora: p.dataHora,
    posicao: p.posicao, pontos: p.pontos, encaixes: p.encaixes, tentativas: p.tentativas,
    vencedor: p.vencedor === 1,
    participantes: participantes.all(p.id).map(x => ({ nome: x.nome, login: x.login, posicao: x.posicao, pontos: x.pontos, vencedor: x.vencedor === 1 }))
  }));
}
