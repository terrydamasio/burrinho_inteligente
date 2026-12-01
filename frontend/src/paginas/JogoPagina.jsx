import { useEffect, useRef, useState } from 'react';
import DialogoFim from '../componentes/DialogoFim.jsx';
import MensagemErro from '../componentes/MensagemErro.jsx';
import MonteLista from '../componentes/MonteLista.jsx';
import PainelJogada from '../componentes/PainelJogada.jsx';
import Placar from '../componentes/Placar.jsx';
import TabelaHistorico from '../componentes/TabelaHistorico.jsx';
import Tabuleiro from '../componentes/Tabuleiro.jsx';

const espera = ms => new Promise(r => setTimeout(r, ms));
const RESULTADO_INICIAL = { titulo: 'Puxe uma peça', classe: '', detalhe: 'Ela fica virada até você escolher o lado.' };

/* =====================================================================
   PÁGINA DA PARTIDA
   Não tem regra nenhuma: só mostra o que o servidor manda. Os eventos
   (inicio, puxou, jogou, vez, fim) chegam numa fila e são animados um
   de cada vez, trocando estados (Hooks) e classes CSS.
   ===================================================================== */
export default function JogoPagina({ usuario, conexao }) {
  const { sala, fila, consumirEvento, enviar, erro, conectado } = conexao;

  const [estado, setEstado] = useState(null);           // foto da partida vinda do servidor
  const [slot, setSlot] = useState({ tipo: 'vazio' });  // peça puxada
  const [resultado, setResultado] = useState(RESULTADO_INICIAL);
  const [novaId, setNovaId] = useState(null);           // peça que acabou de entrar na mesa
  const [saindoId, setSaindoId] = useState(null);       // peça saindo do monte
  const [voltouId, setVoltouId] = useState(null);       // peça que voltou ao monte
  const [vezKey, setVezKey] = useState(0);
  const [fim, setFim] = useState(null);
  const [animando, setAnimando] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const processando = useRef(false);

  /** Anima um evento do servidor. Retorna quando a animação termina. */
  async function animar({ evento, dados, estado: e }) {
    const nome = id => e.jogadores[id]?.nome;
    switch (evento) {
      case 'inicio':
      case 'sincronizar':
        setEstado(e);
        setFim(e.resultadoFim);
        setNovaId(null); setSaindoId(null); setVoltouId(null);
        setSlot(e.temPecaPuxada ? { tipo: 'verso' } : { tipo: 'vazio' });
        setResultado(e.temPecaPuxada
          ? { titulo: 'Início ou fim?', classe: '', detalhe: `${nome(e.vez)} puxou uma peça às cegas.` }
          : RESULTADO_INICIAL);
        setVezKey(k => k + 1);
        return espera(100);

      case 'puxou':
        setEstado(e);
        setSlot({ tipo: 'verso', classe: 'chegando' });
        setResultado({ titulo: 'Início ou fim?', classe: '', detalhe: `${nome(dados.jogadorId)} puxou uma peça às cegas.` });
        return espera(600);

      case 'jogou': {
        const { jogada } = dados;
        const lado = jogada.lado === 'I' ? 'pelo início' : 'pelo fim';
        // 1) a peça vira de face no slot e sai da lista do monte
        setNovaId(null); setVoltouId(null);
        setSlot({ tipo: 'face', peca: jogada.peca, classe: 'revelando' });
        setSaindoId(jogada.peca.id);
        await espera(600);
        if (jogada.encaixou) {
          setResultado({
            titulo: jogada.pontos > 0 ? `Encaixou! +${jogada.pontos}` : 'Abriu a mesa', classe: 'ok',
            detalhe: `${nome(jogada.jogadorId)} jogou ${jogada.descricao} ${lado}.`
          });
          // 2a) sobe do slot e aparece no lugar exato da fila
          setSlot({ tipo: 'face', peca: jogada.peca, classe: 'subindo' });
          await espera(350);
          setEstado(e);
          setNovaId(jogada.peca.id);
          setSlot({ tipo: 'vazio' });
          setSaindoId(null);
          await espera(650);
        } else {
          setResultado({ titulo: 'Não encaixou', classe: 'falhou', detalhe: `${jogada.descricao} não serviu ${lado}. Voltou ao monte.` });
          // 2b) treme e volta para o monte
          setSlot({ tipo: 'face', peca: jogada.peca, classe: 'recusada' });
          await espera(550);
          setSlot({ tipo: 'face', peca: jogada.peca, classe: 'descendo' });
          await espera(350);
          setEstado(e);
          setSaindoId(null);
          setVoltouId(jogada.peca.id);
          setSlot({ tipo: 'vazio' });
          await espera(400);
        }
        return undefined;
      }

      case 'vez':
        setEstado(e);
        setVezKey(k => k + 1);
        return espera(150);

      case 'fim':
        setEstado(e);
        setFim(dados);
        setSlot({ tipo: 'vazio' });
        return espera(0);

      default:
        return undefined;
    }
  }

  // Consome a fila de eventos: um por vez, no ritmo das animações.
  useEffect(() => {
    if (processando.current || fila.length === 0) return;
    const evento = fila[0];
    processando.current = true;
    setAnimando(true);
    animar(evento).finally(() => {
      processando.current = false;
      setAnimando(false);
      consumirEvento(evento);
    });
  }, [fila, animando]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!estado) {
    return <div className="pagina-jogo"><p className="carregando">Preparando a mesa…</p></div>;
  }

  const meuId = estado.jogadores.findIndex(j => j.login === usuario.login);
  const daVez = estado.jogadores[estado.vez];
  const terminou = Boolean(estado.fim);
  const ocupado = animando || fila.length > 0;
  const minhaVez = !terminou && estado.vez === meuId;
  const podePuxar = minhaVez && !ocupado && !estado.temPecaPuxada && conectado;
  const podeJogar = minhaVez && !ocupado && estado.temPecaPuxada && conectado;
  const online = Object.fromEntries((sala?.jogadores || []).map(j => [j.login, j.online]));
  const corVez = terminou ? undefined : estado.vez;

  let rotuloVez = minhaVez ? 'Sua vez' : 'Vez de';
  let nomeVez = daVez.nome;
  if (terminou && fim) {
    rotuloVez = fim.vencedores.length === 1 ? 'Vencedor' : 'Empate';
    nomeVez = fim.vencedores.map(v => v.nome).join(' e ');
  }
  let aguardo = '';
  if (!terminou && !minhaVez) aguardo = `Aguardando ${daVez.nome} jogar…`;
  if (!conectado) aguardo = 'Sem conexão. Tentando voltar…';

  // Teclado: Espaço/P puxa, ←/I início, →/F fim (atalhos da AV1).
  function teclar(e) {
    if (fim || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const tecla = e.key.toLowerCase();
    // Espaço num botão focado já dispara o clique nativo
    if ((e.code === 'Space' && e.target === e.currentTarget) || tecla === 'p') {
      e.preventDefault();
      if (podePuxar) enviar({ tipo: 'puxar' });
    } else if (e.key === 'ArrowLeft' || tecla === 'i') {
      e.preventDefault();
      if (podeJogar) enviar({ tipo: 'jogar', lado: 'I' });
    } else if (e.key === 'ArrowRight' || tecla === 'f') {
      e.preventDefault();
      if (podeJogar) enviar({ tipo: 'jogar', lado: 'F' });
    }
  }

  const sair = () => enviar({ tipo: 'sairSala' });

  return (
    <div className="pagina-jogo" tabIndex={0} onKeyDown={teclar}>
      <header className="topo">
        <span className="marca">Burrinho Inteligente</span>
        <span className="sala-topo">Sala {sala?.codigo}</span>
        <span className="rodada">{terminou ? 'Partida encerrada' : `Rodada ${estado.rodada} de ${estado.maxRodadas}`}</span>
        {confirmarSaida && !terminou ? (
          <span className="confirmar-saida">
            Sair? A partida acaba para todos.
            <button type="button" className="botao principal pequeno" onClick={sair}>Sair</button>
            <button type="button" className="botao secundario pequeno" onClick={() => setConfirmarSaida(false)}>Ficar</button>
          </span>
        ) : (
          <button type="button" className="botao secundario pequeno" onClick={() => (terminou ? sair() : setConfirmarSaida(true))}>Sair da partida</button>
        )}
      </header>

      <main className="mesa" data-vez={corVez}>
        <Tabuleiro pecas={estado.tabuleiro} novaId={novaId} />

        <aside className="painel cartao" data-cor={corVez} aria-label="Painel da jogada">
          <PainelJogada
            nomeVez={nomeVez}
            rotuloVez={rotuloVez}
            vezKey={vezKey}
            slot={slot}
            resultado={resultado}
            podePuxar={podePuxar}
            podeJogar={podeJogar}
            aguardandoLado={podeJogar}
            aoPuxar={() => enviar({ tipo: 'puxar' })}
            aoJogar={lado => enviar({ tipo: 'jogar', lado })}
            espera={aguardo}
          >
            <MensagemErro texto={erro?.mensagem || ''} chave={erro?.n || 0} classe="aviso" />
            <h2 className="titulo-placar">Placar</h2>
            <Placar jogadores={estado.jogadores} vez={estado.vez} vencedores={terminou ? fim?.vencedores : null} online={online} meuId={meuId} />
          </PainelJogada>
        </aside>

        <MonteLista pecas={estado.monte} saindoId={saindoId} voltouId={voltouId} />
        <TabelaHistorico jogadas={estado.historico} total={estado.totalJogadas} jogadores={estado.jogadores} />
      </main>

      {fim && !ocupado && (
        <DialogoFim
          fim={fim}
          souDono={sala?.dono === usuario.login}
          podeRepetir={(sala?.jogadores.length || 0) >= 2}
          aoJogarDeNovo={() => enviar({ tipo: 'iniciar' })}
          aoVoltar={sair}
        />
      )}
    </div>
  );
}
