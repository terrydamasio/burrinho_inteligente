import Ficha from './Ficha.jsx';
import Peca from './Peca.jsx';

/** Últimas jogadas: a mais nova entra no topo; o servidor manda só as 8 últimas. */
export default function TabelaHistorico({ jogadas, total, jogadores }) {
  const info = total === 0 ? 'nenhuma ainda' : total > jogadas.length ? `${jogadas.length} de ${total}` : `${total} no total`;
  return (
    <section className="historico cartao" aria-labelledby="tituloHistorico">
      <div className="cabecalho-area">
        <h2 id="tituloHistorico">Últimas jogadas</h2>
        <span className="contagem">{info}</span>
      </div>
      <div className="rolagem">
        <table className="tabela-historico">
          <thead>
            <tr><th scope="col">Nº</th><th scope="col">Rodada</th><th scope="col">Jogador</th><th scope="col">Peça</th><th scope="col">Lado</th><th scope="col">Resultado</th></tr>
          </thead>
          <tbody>
            {jogadas.length === 0 && <tr className="vazia"><td colSpan={6}>As jogadas aparecem aqui.</td></tr>}
            {jogadas.map(j => (
              // a chave é o número da jogada: só a linha nova é montada (e anima)
              <tr key={j.numero} className={j.encaixou ? 'nova' : 'nova falhou'}>
                <td>{j.numero}</td>
                <td>{j.rodada}</td>
                <td><Ficha cor={j.jogadorId} />{jogadores[j.jogadorId]?.nome}</td>
                <td><Peca peca={j.peca} tamanho="p" /></td>
                <td>{j.lado === 'I' ? 'Início' : 'Fim'}</td>
                <td className="res">{!j.encaixou ? 'Voltou ao monte' : j.numero === 1 ? 'Abriu a mesa' : `+${j.pontos}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
