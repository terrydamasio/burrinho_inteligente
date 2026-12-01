/* Endpoints REST. Toda resposta traz { status: 'sucesso' | 'erro', mensagem? }. */
import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { ErroNegocio, autenticar, buscarJogador, cadastrarJogador, consultarPartidas, trocarSenha } from './servicos.js';

/** token -> { login, nome }. O token identifica o navegador no WebSocket. */
export const sessoes = new Map();

const ok = (res, extra = {}) => res.json({ status: 'sucesso', ...extra });
function falha(res, e, extra = {}) {
  const http = e instanceof ErroNegocio ? e.http : 500;
  res.status(http).json({ status: 'erro', mensagem: e.message || 'Erro inesperado.', ...extra });
}

export const rotas = Router();

/** Autenticação — entrada: login e senha; retorno: status do login. */
rotas.post('/autenticacao', (req, res) => {
  try {
    const { login, senha } = req.body || {};
    if (!autenticar(login, senha))
      return res.status(401).json({ status: 'erro', autenticado: false, mensagem: 'Login ou senha inválidos.' });
    const j = buscarJogador(login);
    const token = randomUUID();
    sessoes.set(token, { login: j.login, nome: j.nome });
    ok(res, { autenticado: true, token, jogador: { login: j.login, nome: j.nome } });
  } catch (e) { falha(res, e, { autenticado: false }); }
});

/** Troca de senha — entrada: login, senha atual e nova senha. */
rotas.post('/troca-senha', (req, res) => {
  try {
    const { login, senhaAtual, novaSenha } = req.body || {};
    trocarSenha(login, senhaAtual, novaSenha);
    ok(res);
  } catch (e) { falha(res, e); }
});

/** Cadastro de jogador (cliente) — entrada: nome, login e senha. */
rotas.post('/jogadores', (req, res) => {
  try {
    cadastrarJogador(req.body);
    ok(res);
  } catch (e) { falha(res, e); }
});

/** Consulta das partidas de um jogador — entrada: login. */
rotas.get('/jogadores/:login/partidas', (req, res) => {
  try {
    ok(res, { partidas: consultarPartidas(req.params.login) });
  } catch (e) { falha(res, e, { partidas: [] }); }
});
