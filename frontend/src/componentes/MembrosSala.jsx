import Ficha from './Ficha.jsx';

/** Lista (UL) de quem está na sala, cada um com a sua cor. */
export default function MembrosSala({ jogadores, dono, meuLogin }) {
  return (
    <ul className="lista-jogadores">
      {jogadores.map((j, i) => (
        <li key={j.login} className="jogador entrando" data-cor={i}>
          <Ficha cor={i} />
          <span className="nome-membro">{j.nome}</span>
          {j.login === dono && <span className="etiqueta">anfitrião</span>}
          {j.login === meuLogin && <span className="etiqueta">você</span>}
        </li>
      ))}
    </ul>
  );
}
