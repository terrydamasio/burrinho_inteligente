import { useState } from 'react';
import Abertura from '../componentes/Abertura.jsx';
import Campo from '../componentes/Campo.jsx';
import MensagemErro from '../componentes/MensagemErro.jsx';
import { api } from '../api.js';

/** Página de login: valida os campos e usa o endpoint de autenticação. */
export default function LoginPagina({ aviso, loginInicial = '', aoEntrar, irPara }) {
  const [login, setLogin] = useState(loginInicial);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState({ texto: '', n: 0 });
  const [enviando, setEnviando] = useState(false);

  const falhar = texto => setErro(e => ({ texto, n: e.n + 1 }));

  async function entrar(evento) {
    evento.preventDefault();
    if (!login.trim()) return falhar('Informe o login.');
    if (!senha) return falhar('Informe a senha.');
    setEnviando(true);
    const r = await api.autenticar(login.trim(), senha);
    setEnviando(false);
    if (r.status === 'sucesso' && r.autenticado) aoEntrar({ ...r.jogador, token: r.token });
    else falhar(r.mensagem || 'Login ou senha inválidos.');
  }

  return (
    <div className="pagina-inicio">
      <Abertura compacta chamada="Dominó às cegas para 2 a 4 pessoas, cada uma no seu computador." />
      <main className="conta">
        <form className="cartao config" onSubmit={entrar} noValidate>
          <h2>Entrar</h2>
          {aviso && <p className="sucesso" role="status">{aviso}</p>}
          <Campo rotulo="Login" valor={login} aoMudar={setLogin} autoFocus={!loginInicial} autoComplete="username" maxLength={20} />
          <Campo rotulo="Senha" tipo="password" valor={senha} aoMudar={setSenha} autoFocus={Boolean(loginInicial)} autoComplete="current-password" />
          <MensagemErro texto={erro.texto} chave={erro.n} />
          <button type="submit" className="botao principal grande" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
          <div className="links-conta">
            <button type="button" className="link" onClick={() => irPara('cadastro')}>Criar conta</button>
            <button type="button" className="link" onClick={() => irPara('senha')}>Trocar senha</button>
          </div>
        </form>
      </main>
    </div>
  );
}
