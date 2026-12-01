/** Linha de erro/aviso. A chave muda a cada erro, então a animação "treme" se repete. */
export default function MensagemErro({ texto, chave = 0, classe = 'erro' }) {
  return <p key={chave} className={texto ? `${classe} treme` : classe} role="alert">{texto}</p>;
}
