/* Conexão WebSocket com o servidor central da partida.
   Guarda em estado (Hooks) tudo o que o servidor manda: lista de salas,
   a sala atual e a fila de eventos da partida, que a página do jogo
   consome um por um, no ritmo das animações. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { WS_URL } from '../config.js';

export function useConexao(token, aoExpirar) {
  const [conectado, setConectado] = useState(false);
  const [salas, setSalas] = useState([]);
  const [sala, setSala] = useState(null);
  const [fila, setFila] = useState([]);
  const [erro, setErro] = useState(null); // { mensagem, n } — n muda a cada erro para repetir a animação
  const socket = useRef(null);
  const expirar = useRef(aoExpirar);

  useEffect(() => { expirar.current = aoExpirar; }, [aoExpirar]);

  useEffect(() => {
    if (!token) return undefined;
    let ativo = true;
    let religar = null;

    const tratar = msg => {
      switch (msg.tipo) {
        case 'autenticado': setConectado(true); break;
        case 'salas': setSalas(msg.salas); break;
        case 'sala':
          setSala(msg.sala);
          if (!msg.sala) setFila([]);
          break;
        case 'evento':
          // quem volta para a partida recebe a foto completa: descarta o que estava pendente
          setFila(f => (msg.evento === 'sincronizar' || msg.evento === 'inicio' ? [msg] : [...f, msg]));
          break;
        case 'erro': setErro(e => ({ mensagem: msg.mensagem, n: (e?.n || 0) + 1 })); break;
        case 'sessaoInvalida':
          ativo = false;
          expirar.current?.(msg.mensagem);
          break;
        default: break;
      }
    };

    const abrir = () => {
      const ws = new WebSocket(WS_URL);
      socket.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ tipo: 'autenticar', token }));
      ws.onmessage = e => tratar(JSON.parse(e.data));
      ws.onclose = () => {
        setConectado(false);
        if (ativo) religar = setTimeout(abrir, 1500); // servidor caiu ou rede piscou: tenta de novo
      };
    };
    abrir();

    return () => {
      ativo = false;
      clearTimeout(religar);
      socket.current?.close();
      socket.current = null;
      setConectado(false);
      setSala(null);
      setSalas([]);
      setFila([]);
      setErro(null);
    };
  }, [token]);

  const enviar = useCallback(msg => {
    const ws = socket.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      setErro(null);
      ws.send(JSON.stringify(msg));
    } else {
      setErro(e => ({ mensagem: 'Sem conexão com o servidor. Tentando reconectar…', n: (e?.n || 0) + 1 }));
    }
  }, []);

  // tira da fila só o evento que acabou de ser animado (a fila pode ter sido trocada no meio)
  const consumirEvento = useCallback(evento => setFila(f => (f[0] === evento ? f.slice(1) : f)), []);
  const limparErro = useCallback(() => setErro(null), []);

  return { conectado, salas, sala, fila, erro, enviar, consumirEvento, limparErro };
}
