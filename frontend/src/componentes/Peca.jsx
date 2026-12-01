/* Peça de dominó desenhada só com JSX + CSS (antiga classe PecaDOM). */

// posições dos pontos numa grade 3x3 (0..8) para cada valor
const PONTOS = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const CASAS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function Metade({ valor }) {
  if (valor === null) return <span className="metade" />;
  return (
    <span className="metade">
      {CASAS.map(i => <span key={i} className={PONTOS[valor].includes(i) ? 'ponto cheio' : 'ponto'} />)}
    </span>
  );
}

/**
 * @param {{peca?: {esquerda:number, direita:number, dono?:number|null}, vertical?: boolean,
 *          tamanho?: 'p'|'m'|'g', verso?: boolean, classe?: string}} props
 */
export default function Peca({ peca, vertical = false, tamanho = 'm', verso = false, classe = '' }) {
  const classes = ['peca', `peca-${tamanho}`, vertical && 'vertical', verso && 'verso', classe].filter(Boolean).join(' ');
  const dono = !verso && peca && peca.dono !== null && peca.dono !== undefined ? peca.dono : undefined;
  const rotulo = verso ? 'Peça virada para baixo' : `Peça ${peca.esquerda} e ${peca.direita}`;
  const valores = verso ? [null, null] : [peca.esquerda, peca.direita];
  return (
    <span className={classes} data-dono={dono} role="img" aria-label={rotulo} title={rotulo}>
      <Metade valor={valores[0]} />
      <Metade valor={valores[1]} />
    </span>
  );
}
