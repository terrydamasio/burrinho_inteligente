import Ficha from './Ficha.jsx';

/** Mesmo critério do servidor: pontos, depois encaixes, depois ordem de entrada. */
export const ordenarRanking = jogadores =>
  [...jogadores].sort((a, b) => b.pontos - a.pontos || b.encaixes - a.encaixes || a.id - b.id);

/** Placar: uma linha por jogador, reordenada pela pontuação. */
export default function Placar({ jogadores, vez, vencedores, online, meuId }) {
  const idsVencedores = new Set((vencedores || []).map(v => v.id));
  return (
    <table className="placar">
      <thead>
        <tr><th scope="col">#</th><th scope="col">Jogador</th><th scope="col">Encaixes</th><th scope="col">Pontos</th></tr>
      </thead>
      <tbody>
        {ordenarRanking(jogadores).map((j, i) => {
          const daVez = !vencedores && j.id === vez;
          const classe = [daVez && 'da-vez', idsVencedores.has(j.id) && 'vencedor'].filter(Boolean).join(' ');
          return (
            <tr key={j.id} data-cor={j.id} className={classe} aria-current={daVez ? 'true' : undefined}>
              <td>{i + 1}º</td>
              <td className="nome">
                <Ficha cor={j.id} />{j.nome}
                {j.id === meuId && <span className="etiqueta">você</span>}
                {online && online[j.login] === false && <span className="etiqueta fora">fora</span>}
              </td>
              <td>{j.encaixes}</td>
              <td>
                {/* a chave muda com os pontos: o número remonta e pulsa */}
                <span key={j.pontos} className={j.pontos > 0 ? 'pontos pulsa' : 'pontos'}>{j.pontos}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
