import { useCallback, useState } from 'react';
import BarraUsuario from './componentes/BarraUsuario.jsx';
import { useConexao } from './hooks/useConexao.js';
import CadastroPagina from './paginas/CadastroPagina.jsx';
import JogoPagina from './paginas/JogoPagina.jsx';
import LoginPagina from './paginas/LoginPagina.jsx';
import MinhasPartidasPagina from './paginas/MinhasPartidasPagina.jsx';
import SalasPagina from './paginas/SalasPagina.jsx';
import TrocaSenhaPagina from './paginas/TrocaSenhaPagina.jsx';

/* Navegação entre as páginas feita só com estado (Hooks):
   sem login  -> login | cadastro | senha
   com login  -> salas | partidas | senha, e a partida quando a sala está jogando. */
export default function App() {
  const [usuario, setUsuario] = useState(null); // { login, nome, token }
  const [pagina, setPagina] = useState('login');
  const [aviso, setAviso] = useState('');
  const [loginSugerido, setLoginSugerido] = useState('');

  const sair = useCallback(mensagem => {
    setUsuario(null);
    setPagina('login');
    setAviso(typeof mensagem === 'string' ? mensagem : '');
  }, []);

  const conexao = useConexao(usuario?.token, sair);

  const irPara = destino => { setAviso(''); setPagina(destino); };

  if (!usuario) {
    if (pagina === 'cadastro') {
      return <CadastroPagina irPara={irPara} aoCadastrar={login => { setLoginSugerido(login); setAviso('Conta criada! Agora é só entrar.'); setPagina('login'); }} />;
    }
    if (pagina === 'senha') {
      return <TrocaSenhaPagina aoVoltar={() => irPara('login')} aoTrocar={login => { setLoginSugerido(login); setAviso('Senha trocada. Entre com a nova senha.'); setPagina('login'); }} />;
    }
    return (
      <LoginPagina
        key={loginSugerido + aviso}
        aviso={aviso}
        loginInicial={loginSugerido}
        irPara={irPara}
        aoEntrar={u => { setUsuario(u); setAviso(''); setPagina('salas'); }}
      />
    );
  }

  // Sala jogando (ou com partida encerrada na tela): a mesa ocupa tudo.
  if (conexao.sala && conexao.sala.status !== 'aguardando') {
    return <JogoPagina usuario={usuario} conexao={conexao} />;
  }

  const barra = (
    <BarraUsuario usuario={usuario} conectado={conexao.conectado} pagina={pagina} irPara={irPara} aoSair={() => sair('')} />
  );

  if (pagina === 'partidas') return <MinhasPartidasPagina usuario={usuario} barra={barra} />;
  if (pagina === 'senha') {
    return (
      <TrocaSenhaPagina
        barra={barra}
        loginInicial={usuario.login}
        aoVoltar={() => irPara('salas')}
        aoTrocar={() => sair('Senha trocada. Entre de novo com a nova senha.')}
      />
    );
  }
  return <SalasPagina usuario={usuario} conexao={conexao} barra={barra} />;
}
