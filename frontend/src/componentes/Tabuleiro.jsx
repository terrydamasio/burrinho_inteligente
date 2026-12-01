import Peca from './Peca.jsx';

/** A fila de peças encaixadas, sobre o feltro. */
export default function Tabuleiro({ pecas, novaId }) {
  return (
    <section className="feltro" aria-labelledby="tituloTabuleiro">
      <div className="cabecalho-area">
        <h2 id="tituloTabuleiro">Mesa</h2>
        <span className="pontas"><span>Início</span><span>{pecas.length} {pecas.length === 1 ? 'peça' : 'peças'}</span><span>Fim</span></span>
      </div>
      <div className="fila" aria-live="polite">
        {pecas.length === 0 && <p className="fila-vazia">A primeira peça puxada abre a mesa.</p>}
        {pecas.map(p => <Peca key={p.id} peca={p} tamanho="m" classe={p.id === novaId ? 'encaixada' : ''} />)}
      </div>
    </section>
  );
}
