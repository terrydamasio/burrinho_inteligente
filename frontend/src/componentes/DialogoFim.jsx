import Ficha from './Ficha.jsx';

/** Janela de fim de partida com o ranking. Feita com JSX (sem <dialog>.showModal()). */
export default function DialogoFim({ fim, souDono, podeRepetir, aoJogarDeNovo, aoVoltar }) {
  const { vencedores, ranking, motivoTexto } = fim;
  const idsVencedores = new Set(vencedores.map(v => v.id));
  const titulo = vencedores.length === 1
    ? `${vencedores[0].nome} venceu!`
    : `Empate entre ${vencedores.map(v => v.nome).join(' e ')}`;
  return (
    <div className="fundo-modal">
      <section className="fim cartao" role="dialog" aria-modal="true" aria-labelledby="fimTitulo">
        <h2 id="fimTitulo">{titulo}</h2>
        <p>{motivoTexto}</p>
        <ol className="ranking">
          {ranking.map(j => (
            <li key={j.id} data-cor={j.id} className={idsVencedores.has(j.id) ? 'vencedor' : undefined}>
              <span className="nome"><Ficha cor={j.id} />{j.nome}</span>
              <strong>{j.pontos} pts</strong>
            </li>
          ))}
        </ol>
        <div className="fim-acoes">
          {souDono
            ? <button type="button" className="botao principal" onClick={aoJogarDeNovo} disabled={!podeRepetir} autoFocus>Jogar de novo</button>
            : <span className="espera">Quem criou a sala pode começar outra.</span>}
          <button type="button" className="botao secundario" onClick={aoVoltar}>Voltar às salas</button>
        </div>
        {souDono && !podeRepetir && <small>Para jogar de novo, a sala precisa de ao menos 2 jogadores.</small>}
      </section>
    </div>
  );
}
