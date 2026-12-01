/* =====================================================================
   SALAS ONLINE (WebSocket)
   O servidor é o único dono da partida: guarda o modelo, valida a vez,
   aplica as regras, calcula os pontos e repassa os eventos a todos.

   Navegador -> servidor               Servidor -> navegador
   { tipo:'autenticar', token }        { tipo:'autenticado', jogador }
   { tipo:'criarSala', rodadas }       { tipo:'salas', salas:[...] }
   { tipo:'entrarSala', codigo }       { tipo:'sala', sala|null }
   { tipo:'sairSala' }                 { tipo:'evento', evento, dados, estado }
   { tipo:'iniciar' }                  { tipo:'erro', mensagem }
   { tipo:'puxar' }                    { tipo:'sessaoInvalida', mensagem }
   { tipo:'jogar', lado:'I'|'F' }
   ===================================================================== */
import { WebSocketServer } from 'ws';
import { BurrinhoInteligente } from './modelo.js';
import { salvarPartida } from './servicos.js';
import { sessoes } from './rest.js';

const salas = new Map();     // codigo -> Sala
const clientes = new Map();  // login -> ws

class Sala {
  constructor(codigo, dono, rodadas) {
    this.codigo = codigo;
    this.dono = dono.login;
    this.rodadas = rodadas;
    this.membros = [dono];    // { login, nome }
    this.status = 'aguardando'; // 'aguardando' | 'jogando' | 'encerrada'
    this.partida = null;
  }
  tem(login) { return this.membros.some(m => m.login === login); }
  toJSON() {
    return {
      codigo: this.codigo, dono: this.dono, rodadas: this.rodadas, status: this.status,
      jogadores: this.membros.map(m => ({ login: m.login, nome: m.nome, online: clientes.has(m.login) }))
    };
  }
}

const enviar = (ws, msg) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const paraLogin = (login, msg) => enviar(clientes.get(login), msg);
const paraSala = (sala, msg) => sala.membros.forEach(m => paraLogin(m.login, msg));
const salaDe = login => [...salas.values()].find(s => s.tem(login)) || null;

function listaSalas() {
  return [...salas.values()].map(s => s.toJSON());
}
function avisarSalas() {
  const msg = { tipo: 'salas', salas: listaSalas() };
  for (const ws of clientes.values()) enviar(ws, msg);
}
function atualizarSala(sala) {
  paraSala(sala, { tipo: 'sala', sala: sala.toJSON() });
  avisarSalas();
}

function novoCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let c;
  do { c = Array.from({ length: 4 }, () => letras[Math.floor(Math.random() * letras.length)]).join(''); }
  while (salas.has(c));
  return c;
}

function sairDaSala(login) {
  const sala = salaDe(login);
  if (!sala) return;
  const membro = sala.membros.find(m => m.login === login);
  if (sala.status === 'jogando') sala.partida.abandonar(membro.nome); // dispara 'fim' para todos
  sala.membros = sala.membros.filter(m => m.login !== login);
  paraLogin(login, { tipo: 'sala', sala: null });
  if (!sala.membros.length) salas.delete(sala.codigo);
  else {
    if (sala.dono === login) sala.dono = sala.membros[0].login;
    paraSala(sala, { tipo: 'sala', sala: sala.toJSON() });
  }
  avisarSalas();
}

function iniciarPartida(sala) {
  const partida = new BurrinhoInteligente(sala.membros, sala.rodadas);
  sala.partida = partida;
  sala.status = 'jogando';
  partida.aoEmitir((evento, dados) => {
    if (evento === 'fim') {
      sala.status = 'encerrada';
      try {
        salvarPartida({ sala: sala.codigo, rodadas: partida.maxRodadas, motivo: partida.fim, ...dados });
      } catch (e) { console.error(e.message); }
    }
    paraSala(sala, { tipo: 'evento', evento, dados, estado: partida.estado() });
    if (evento === 'fim') atualizarSala(sala);
  });
  atualizarSala(sala);
  paraSala(sala, { tipo: 'evento', evento: 'inicio', dados: {}, estado: partida.estado() });
}

const acoes = {
  criarSala(login, nome, msg) {
    if (salaDe(login)) throw new Error('Você já está numa sala.');
    const rodadas = Number.parseInt(msg.rodadas, 10);
    if (!(rodadas >= 1 && rodadas <= 99)) throw new Error('Escolha entre 1 e 99 rodadas.');
    const sala = new Sala(novoCodigo(), { login, nome }, rodadas);
    salas.set(sala.codigo, sala);
    atualizarSala(sala);
  },

  entrarSala(login, nome, msg) {
    if (salaDe(login)) throw new Error('Você já está numa sala.');
    const sala = salas.get(String(msg.codigo || '').trim().toUpperCase());
    if (!sala) throw new Error('Sala não encontrada.');
    if (sala.status === 'jogando') throw new Error('Essa sala já está jogando.');
    if (sala.membros.length >= BurrinhoInteligente.MAX_JOGADORES) throw new Error('A sala está cheia (máximo 4).');
    sala.membros.push({ login, nome });
    atualizarSala(sala);
  },

  sairSala(login) { sairDaSala(login); },

  iniciar(login) {
    const sala = salaDe(login);
    if (!sala) throw new Error('Você não está numa sala.');
    if (sala.dono !== login) throw new Error('Só quem criou a sala pode começar a partida.');
    if (sala.status === 'jogando') throw new Error('A partida já começou.');
    if (sala.membros.length < BurrinhoInteligente.MIN_JOGADORES) throw new Error('Espere ao menos 2 jogadores na sala.');
    iniciarPartida(sala);
  },

  puxar(login, nome, msg) { jogarNaPartida(login, { tipo: 'puxar' }); },
  jogar(login, nome, msg) { jogarNaPartida(login, { tipo: 'jogar', lado: msg.lado }); }
};

function jogarNaPartida(login, acao) {
  const sala = salaDe(login);
  if (!sala || !sala.partida) throw new Error('Você não está numa partida.');
  const jogadorId = sala.partida.jogadores.findIndex(j => j.login === login);
  sala.partida.executar({ ...acao, jogadorId });
}

/** Quem volta (recarregou a página) recebe a sala e a foto da partida. */
function sincronizar(login) {
  const sala = salaDe(login);
  enviar(clientes.get(login), { tipo: 'salas', salas: listaSalas() });
  if (!sala) return paraLogin(login, { tipo: 'sala', sala: null });
  atualizarSala(sala);
  if (sala.partida && sala.status !== 'aguardando')
    paraLogin(login, { tipo: 'evento', evento: 'sincronizar', dados: {}, estado: sala.partida.estado() });
}

export function iniciarWebSocket(servidorHttp) {
  const wss = new WebSocketServer({ server: servidorHttp, path: '/ws' });

  wss.on('connection', ws => {
    let sessao = null;

    ws.on('message', bruto => {
      let msg;
      try { msg = JSON.parse(bruto); } catch { return enviar(ws, { tipo: 'erro', mensagem: 'Mensagem inválida.' }); }

      if (msg.tipo === 'autenticar') {
        sessao = sessoes.get(msg.token) || null;
        if (!sessao) return enviar(ws, { tipo: 'sessaoInvalida', mensagem: 'Sessão expirada. Entre de novo.' });
        const antigo = clientes.get(sessao.login);
        if (antigo && antigo !== ws) { enviar(antigo, { tipo: 'sessaoInvalida', mensagem: 'Você entrou em outra janela.' }); antigo.close(); }
        clientes.set(sessao.login, ws);
        enviar(ws, { tipo: 'autenticado', jogador: sessao });
        return sincronizar(sessao.login);
      }

      if (!sessao) return enviar(ws, { tipo: 'sessaoInvalida', mensagem: 'Entre com seu login primeiro.' });
      const acao = acoes[msg.tipo];
      if (!acao) return enviar(ws, { tipo: 'erro', mensagem: 'Ação desconhecida.' });
      try { acao(sessao.login, sessao.nome, msg); }
      catch (e) { enviar(ws, { tipo: 'erro', mensagem: e.message }); }
    });

    ws.on('close', () => {
      if (!sessao || clientes.get(sessao.login) !== ws) return;
      clientes.delete(sessao.login);
      const sala = salaDe(sessao.login);
      // Fora de partida, fechar a página tira o jogador da sala.
      // Durante a partida ele continua nela e pode voltar fazendo login de novo.
      if (sala && sala.status !== 'jogando') sairDaSala(sessao.login);
      else if (sala) atualizarSala(sala);
    });
  });
}
