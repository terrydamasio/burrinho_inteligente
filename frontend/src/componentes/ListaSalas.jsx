/** Lista (UL) de salas abertas, atualizada ao vivo pelo servidor. */
export default function ListaSalas({ salas, aoEntrar }) {
  if (!salas.length) return <p className="vazio">Nenhuma sala aberta. Crie a primeira!</p>;
  return (
    <ul className="lista-salas">
      {salas.map(s => {
        const cheia = s.jogadores.length >= 4;
        const fechada = s.status === 'jogando' || cheia;
        return (
          <li key={s.codigo} className="sala-item entrando">
            <span className="codigo-sala">{s.codigo}</span>
            <span className="sala-info">
              <strong>{s.jogadores.map(j => j.nome).join(', ')}</strong>
              <small>{s.rodadas} rodadas · {s.status === 'jogando' ? 'jogando agora' : cheia ? 'cheia' : `${s.jogadores.length} de 4`}</small>
            </span>
            <button type="button" className="botao secundario pequeno" disabled={fechada} onClick={() => aoEntrar(s.codigo)}>Entrar</button>
          </li>
        );
      })}
    </ul>
  );
}
