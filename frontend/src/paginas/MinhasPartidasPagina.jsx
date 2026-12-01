import { useEffect, useState } from 'react';
import Ficha from '../componentes/Ficha.jsx';
import { api } from '../api.js';

const MOTIVOS = { acabou: 'Monte vazio', fechado: 'Jogo fechado', rodadas: 'Fim das rodadas', abandono: 'Alguém saiu' };
const formatarData = iso => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Partidas do jogador logado, lidas do banco pelo endpoint de consulta. */
export default function MinhasPartidasPagina({ usuario, barra }) {
  const [carga, setCarga] = useState({ status: 'carregando', partidas: [], mensagem: '' });

  useEffect(() => {
    let ativo = true;
    api.partidasDe(usuario.login).then(r => {
      if (ativo) setCarga({ status: r.status, partidas: r.partidas || [], mensagem: r.mensagem || '' });
    });
    return () => { ativo = false; };
  }, [usuario.login]);

  const vitorias = carga.partidas.filter(p => p.vencedor).length;

  return (
    <div className="pagina-inicio">
      {barra}
      <main className="partidas">
        <section className="cartao historico">
          <div className="cabecalho-area">
            <h2>Minhas partidas</h2>
            <span className="contagem">
              {carga.status === 'sucesso' && `${carga.partidas.length} partidas · ${vitorias} vitórias`}
            </span>
          </div>
          {carga.status === 'carregando' && <p className="vazio">Carregando…</p>}
          {carga.status === 'erro' && <p className="erro">{carga.mensagem}</p>}
          {carga.status === 'sucesso' && (
            <div className="rolagem">
              <table className="tabela-historico">
                <thead>
                  <tr><th scope="col">Nº</th><th scope="col">Data</th><th scope="col">Sala</th><th scope="col">Jogadores</th><th scope="col">Fim</th><th scope="col">Posição</th><th scope="col">Pontos</th></tr>
                </thead>
                <tbody>
                  {carga.partidas.length === 0 && <tr className="vazia"><td colSpan={7}>Você ainda não terminou nenhuma partida.</td></tr>}
                  {carga.partidas.map(p => (
                    <tr key={p.id} className={p.vencedor ? 'nova' : 'nova falhou'}>
                      <td>{p.id}</td>
                      <td>{formatarData(p.dataHora)}</td>
                      <td>{p.sala}</td>
                      <td className="participantes">
                        {p.participantes.map((x, i) => (
                          <span key={x.login} className={x.vencedor ? 'participante vencedor' : 'participante'}>
                            <Ficha cor={i} />{x.nome} <small>{x.pontos}</small>
                          </span>
                        ))}
                      </td>
                      <td>{MOTIVOS[p.motivo] || p.motivo}</td>
                      <td>{p.posicao}º</td>
                      <td className="res">{p.vencedor ? `${p.pontos} 🏆` : p.pontos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
