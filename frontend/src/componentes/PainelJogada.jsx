import Peca from './Peca.jsx';

/** O que aparece no espaço da peça puxada. */
function Slot({ slot }) {
  if (slot.tipo === 'verso') return <Peca verso vertical tamanho="g" classe={slot.classe} />;
  if (slot.tipo === 'face') return <Peca peca={slot.peca} vertical tamanho="g" classe={slot.classe} />;
  return <span className="marca-slot" />;
}

/** Faixa da vez + peça puxada + resultado + botões de ação. */
export default function PainelJogada({ nomeVez, rotuloVez, vezKey, slot, resultado, podePuxar, podeJogar, aguardandoLado, aoPuxar, aoJogar, espera, children }) {
  return (
    <>
      <div key={vezKey} className="vez troca">
        <span className="vez-rotulo">{rotuloVez}</span>
        <strong className="vez-nome">{nomeVez}</strong>
      </div>

      <div className="jogada">
        <div className="slot"><Slot slot={slot} /></div>
        <div className="resultado">
          <span className={resultado.classe ? `resultado-titulo ${resultado.classe}` : 'resultado-titulo'}>{resultado.titulo}</span>
          <span className="resultado-detalhe">{resultado.detalhe}</span>
        </div>
      </div>

      <div className={aguardandoLado ? 'acoes aguardando-lado' : 'acoes'}>
        <button type="button" className="botao principal largo" disabled={!podePuxar} onClick={aoPuxar}>Puxar peça <kbd>Espaço</kbd></button>
        <button type="button" className="botao jogar" disabled={!podeJogar} onClick={() => aoJogar('I')}><kbd>←</kbd> Pelo início</button>
        <button type="button" className="botao jogar" disabled={!podeJogar} onClick={() => aoJogar('F')}>Pelo fim <kbd>→</kbd></button>
      </div>
      {espera && <p className="espera">{espera}</p>}
      {children}
    </>
  );
}
