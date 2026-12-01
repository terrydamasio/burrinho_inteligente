import { useState } from 'react';
import Abertura from '../componentes/Abertura.jsx';
import ListaSalas from '../componentes/ListaSalas.jsx';
import MembrosSala from '../componentes/MembrosSala.jsx';
import MensagemErro from '../componentes/MensagemErro.jsx';
import Regras from '../componentes/Regras.jsx';

/** Tela inicial depois do login: criar sala, entrar numa sala e esperar os outros. */
export default function SalasPagina({ usuario, conexao, barra }) {
  const { sala, salas, enviar, erro } = conexao;
  const [rodadas, setRodadas] = useState('10');
  const [codigo, setCodigo] = useState('');
  const [erroLocal, setErroLocal] = useState({ texto: '', n: 0 });

  const falhar = texto => setErroLocal(e => ({ texto, n: e.n + 1 }));
  const mensagem = erroLocal.texto || erro?.mensagem || '';
  const chaveErro = erroLocal.n * 1000 + (erro?.n || 0);

  function criar(evento) {
    evento.preventDefault();
    const r = Number.parseInt(rodadas, 10);
    if (!(r >= 1 && r <= 99)) return falhar('Escolha entre 1 e 99 rodadas.');
    setErroLocal({ texto: '', n: erroLocal.n });
    enviar({ tipo: 'criarSala', rodadas: r });
  }

  function entrar(evento) {
    evento.preventDefault();
    const c = codigo.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(c)) return falhar('O código da sala tem 4 letras.');
    setErroLocal({ texto: '', n: erroLocal.n });
    enviar({ tipo: 'entrarSala', codigo: c });
  }

  const souDono = sala?.dono === usuario.login;
  const podeComecar = souDono && sala.jogadores.length >= 2;

  return (
    <div className="pagina-inicio">
      {barra}
      <Abertura chamada="Dominó às cegas para 2 a 4 pessoas, cada uma no seu computador. Puxe, escolha o lado e torça para encaixar." />

      <main className="inicio">
        {sala ? (
          <section className="cartao config">
            <div className="cabecalho-cartao">
              <h2>Sala <span className="codigo-sala grande">{sala.codigo}</span></h2>
              <span className="contagem">{sala.jogadores.length} de 4</span>
            </div>
            <p className="dica">Passe o código <strong>{sala.codigo}</strong> para quem vai jogar. Cada um entra do seu computador.</p>
            <MembrosSala jogadores={sala.jogadores} dono={sala.dono} meuLogin={usuario.login} />
            <p className="dica">{sala.rodadas} rodadas · cada rodada é uma jogada de cada pessoa.</p>
            <MensagemErro texto={mensagem} chave={chaveErro} />
            {souDono
              ? <button type="button" className="botao principal grande" disabled={!podeComecar} onClick={() => enviar({ tipo: 'iniciar' })}>
                  {podeComecar ? 'Começar partida' : 'Esperando mais jogadores…'}
                </button>
              : <p className="espera">Esperando o anfitrião começar a partida…</p>}
            <button type="button" className="botao secundario" onClick={() => enviar({ tipo: 'sairSala' })}>Sair da sala</button>
          </section>
        ) : (
          <section className="cartao config">
            <div className="cabecalho-cartao">
              <h2>Jogar online</h2>
              <span className="contagem">{salas.length} {salas.length === 1 ? 'sala' : 'salas'}</span>
            </div>

            <form className="linha-form" onSubmit={criar} noValidate>
              <label className="campo-rodadas">
                <span>
                  <strong>Rodadas</strong>
                  <small>Cada rodada é uma jogada de cada pessoa.</small>
                </span>
                <input type="number" min="1" max="99" value={rodadas} onChange={e => setRodadas(e.target.value)} inputMode="numeric" />
              </label>
              <button type="submit" className="botao principal">Criar sala</button>
            </form>

            <form className="linha-form entrar-codigo" onSubmit={entrar} noValidate>
              <input
                className="campo-codigo"
                placeholder="CÓDIGO"
                aria-label="Código da sala"
                maxLength={4}
                value={codigo}
                onChange={e => setCodigo(e.target.value.toUpperCase())}
              />
              <button type="submit" className="botao secundario">Entrar com código</button>
            </form>

            <MensagemErro texto={mensagem} chave={chaveErro} />

            <h2 className="subtitulo">Salas abertas</h2>
            <ListaSalas salas={salas} aoEntrar={c => enviar({ tipo: 'entrarSala', codigo: c })} />
          </section>
        )}
        <Regras />
      </main>
    </div>
  );
}
