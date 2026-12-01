import { useState } from 'react';
import Abertura from '../componentes/Abertura.jsx';
import Campo from '../componentes/Campo.jsx';
import MensagemErro from '../componentes/MensagemErro.jsx';
import { api } from '../api.js';

/** Página de troca de senha: valida e usa o endpoint de troca de senha. */
export default function TrocaSenhaPagina({ loginInicial = '', aoTrocar, aoVoltar, barra }) {
  const [dados, setDados] = useState({ login: loginInicial, atual: '', nova: '', confirmacao: '' });
  const [erro, setErro] = useState({ texto: '', n: 0 });
  const [enviando, setEnviando] = useState(false);

  const mudar = campo => valor => setDados(d => ({ ...d, [campo]: valor }));
  const falhar = texto => setErro(e => ({ texto, n: e.n + 1 }));

  function validar() {
    if (!dados.login.trim()) return 'Informe o login.';
    if (!dados.atual) return 'Informe a senha atual.';
    if (!dados.nova) return 'Informe a nova senha.';
    if (dados.nova.length < 4) return 'A nova senha precisa ter ao menos 4 caracteres.';
    if (dados.nova === dados.atual) return 'A nova senha deve ser diferente da atual.';
    if (dados.nova !== dados.confirmacao) return 'A confirmação não bate com a nova senha.';
    return '';
  }

  async function trocar(evento) {
    evento.preventDefault();
    const problema = validar();
    if (problema) return falhar(problema);
    setEnviando(true);
    const r = await api.trocarSenha(dados.login.trim(), dados.atual, dados.nova);
    setEnviando(false);
    if (r.status === 'sucesso') aoTrocar(dados.login.trim());
    else falhar(r.mensagem);
  }

  return (
    <div className="pagina-inicio">
      {barra}
      <Abertura compacta />
      <main className="conta">
        <form className="cartao config" onSubmit={trocar} noValidate>
          <h2>Trocar senha</h2>
          <Campo rotulo="Login" valor={dados.login} aoMudar={mudar('login')} autoFocus={!loginInicial} maxLength={20} autoComplete="username" />
          <Campo rotulo="Senha atual" tipo="password" valor={dados.atual} aoMudar={mudar('atual')} autoFocus={Boolean(loginInicial)} autoComplete="current-password" />
          <Campo rotulo="Nova senha" tipo="password" valor={dados.nova} aoMudar={mudar('nova')} autoComplete="new-password" />
          <Campo rotulo="Confirme a nova senha" tipo="password" valor={dados.confirmacao} aoMudar={mudar('confirmacao')} autoComplete="new-password" />
          <MensagemErro texto={erro.texto} chave={erro.n} />
          <button type="submit" className="botao principal grande" disabled={enviando}>{enviando ? 'Trocando…' : 'Trocar senha'}</button>
          <div className="links-conta">
            <button type="button" className="link" onClick={aoVoltar}>Voltar</button>
          </div>
        </form>
      </main>
    </div>
  );
}
