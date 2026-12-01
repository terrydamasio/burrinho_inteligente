/* Chamadas aos endpoints REST. Toda resposta vem como { status, mensagem?, ... }. */
import { API_URL } from './config.js';

async function chamar(caminho, metodo = 'GET', corpo) {
  try {
    const resposta = await fetch(API_URL + caminho, {
      method: metodo,
      headers: { 'Content-Type': 'application/json' },
      body: corpo ? JSON.stringify(corpo) : undefined
    });
    return await resposta.json();
  } catch {
    return { status: 'erro', mensagem: 'Não foi possível falar com o servidor. Ele está no ar?' };
  }
}

export const api = {
  /** Autenticação — entrada: login e senha; retorno: status do login (+ token da sessão). */
  autenticar: (login, senha) => chamar('/api/autenticacao', 'POST', { login, senha }),
  /** Troca de senha — entrada: login, senha atual e nova senha. */
  trocarSenha: (login, senhaAtual, novaSenha) => chamar('/api/troca-senha', 'POST', { login, senhaAtual, novaSenha }),
  /** Cadastro de jogador — entrada: dados do jogador. */
  cadastrar: jogador => chamar('/api/jogadores', 'POST', jogador),
  /** Partidas de um jogador — entrada: login. */
  partidasDe: login => chamar(`/api/jogadores/${encodeURIComponent(login)}/partidas`)
};
