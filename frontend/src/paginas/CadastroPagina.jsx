import { useState } from 'react';
import Abertura from '../componentes/Abertura.jsx';
import Campo from '../componentes/Campo.jsx';
import MensagemErro from '../componentes/MensagemErro.jsx';
import { api } from '../api.js';

/** Página de cadastro de jogador: valida e usa o endpoint de cadastro. */
export default function CadastroPagina({ aoCadastrar, irPara }) {
  const [dados, setDados] = useState({ nome: '', login: '', senha: '', confirmacao: '' });
  const [erro, setErro] = useState({ texto: '', n: 0 });
  const [enviando, setEnviando] = useState(false);

  const mudar = campo => valor => setDados(d => ({ ...d, [campo]: valor }));
  const falhar = texto => setErro(e => ({ texto, n: e.n + 1 }));

  function validar() {
    if (!dados.nome.trim()) return 'Informe o seu nome (é ele que aparece na mesa).';
    if (!dados.login.trim()) return 'Informe um login.';
    if (!/^[a-zA-Z0-9._-]{3,20}$/.test(dados.login.trim())) return 'O login deve ter de 3 a 20 letras, números, ponto, hífen ou sublinhado.';
    if (!dados.senha) return 'Informe uma senha.';
    if (dados.senha.length < 4) return 'A senha precisa ter ao menos 4 caracteres.';
    if (dados.senha !== dados.confirmacao) return 'A confirmação não bate com a senha.';
    return '';
  }

  async function cadastrar(evento) {
    evento.preventDefault();
    const problema = validar();
    if (problema) return falhar(problema);
    setEnviando(true);
    const r = await api.cadastrar({ nome: dados.nome.trim(), login: dados.login.trim(), senha: dados.senha });
    setEnviando(false);
    if (r.status === 'sucesso') aoCadastrar(dados.login.trim());
    else falhar(r.mensagem);
  }

  return (
    <div className="pagina-inicio">
      <Abertura compacta />
      <main className="conta">
        <form className="cartao config" onSubmit={cadastrar} noValidate>
          <h2>Criar conta</h2>
          <Campo rotulo="Nome na mesa" valor={dados.nome} aoMudar={mudar('nome')} autoFocus maxLength={16} />
          <Campo rotulo="Login" valor={dados.login} aoMudar={mudar('login')} maxLength={20} autoComplete="username" dica="De 3 a 20 caracteres, sem espaços." />
          <Campo rotulo="Senha" tipo="password" valor={dados.senha} aoMudar={mudar('senha')} autoComplete="new-password" />
          <Campo rotulo="Confirme a senha" tipo="password" valor={dados.confirmacao} aoMudar={mudar('confirmacao')} autoComplete="new-password" />
          <MensagemErro texto={erro.texto} chave={erro.n} />
          <button type="submit" className="botao principal grande" disabled={enviando}>{enviando ? 'Cadastrando…' : 'Cadastrar'}</button>
          <div className="links-conta">
            <button type="button" className="link" onClick={() => irPara('login')}>Já tenho conta</button>
          </div>
        </form>
      </main>
    </div>
  );
}
