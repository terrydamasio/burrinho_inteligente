import Peca from './Peca.jsx';

const DECORACAO = [[6, 6], [6, 3], [3, 1]];

/** Cabeçalho das telas de entrada: três peças que tombam, título e chamada. */
export default function Abertura({ chamada, compacta = false }) {
  return (
    <header className={compacta ? 'abertura compacta' : 'abertura'}>
      <div className="decoracao" aria-hidden="true">
        {DECORACAO.map(([a, b], i) => <Peca key={i} peca={{ esquerda: a, direita: b, dono: i }} tamanho="g" />)}
      </div>
      <h1>Burrinho Inteligente</h1>
      {chamada && <p className="chamada">{chamada}</p>}
    </header>
  );
}
