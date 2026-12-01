/** Barra do topo nas telas de quem já entrou: nome, navegação e sair. */
export default function BarraUsuario({ usuario, conectado, pagina, irPara, aoSair }) {
  return (
    <nav className="barra-usuario" aria-label="Conta">
      <span className="quem">
        <span className={conectado ? 'status-conexao online' : 'status-conexao'} title={conectado ? 'Conectado' : 'Reconectando…'} />
        {usuario.nome}
      </span>
      <button type="button" className={pagina === 'salas' ? 'botao secundario pequeno ativo' : 'botao secundario pequeno'} onClick={() => irPara('salas')}>Salas</button>
      <button type="button" className={pagina === 'partidas' ? 'botao secundario pequeno ativo' : 'botao secundario pequeno'} onClick={() => irPara('partidas')}>Minhas partidas</button>
      <button type="button" className={pagina === 'senha' ? 'botao secundario pequeno ativo' : 'botao secundario pequeno'} onClick={() => irPara('senha')}>Trocar senha</button>
      <button type="button" className="botao secundario pequeno" onClick={aoSair}>Sair</button>
    </nav>
  );
}
