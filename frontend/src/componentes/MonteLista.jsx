import Peca from './Peca.jsx';

/** Lista (UL) das peças que ainda estão no monte. */
export default function MonteLista({ pecas, saindoId, voltouId }) {
  const restantes = pecas.filter(p => p.id !== saindoId).length;
  return (
    <section className="monte cartao" aria-labelledby="tituloMonte">
      <div className="cabecalho-area">
        <div className="pilha" aria-hidden="true"><span /><span /><span /></div>
        <h2 id="tituloMonte">Peças que faltam puxar</h2>
        <span className="contagem">{restantes}</span>
      </div>
      <ul className="lista-monte">
        {pecas.map(p => (
          <li key={p.id} className={p.id === saindoId ? 'saindo' : p.id === voltouId ? 'voltou' : undefined}>
            <Peca peca={{ esquerda: p.esquerda < p.direita ? p.esquerda : p.direita, direita: p.esquerda < p.direita ? p.direita : p.esquerda }} vertical tamanho="p" />
          </li>
        ))}
      </ul>
    </section>
  );
}
