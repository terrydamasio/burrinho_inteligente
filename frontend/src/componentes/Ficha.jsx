/** Bolinha com a cor do jogador. */
export default function Ficha({ cor }) {
  return <span className="ficha" data-cor={cor} aria-hidden="true" />;
}
