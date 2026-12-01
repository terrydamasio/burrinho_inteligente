/** Campo de formulário controlado (rótulo + input), usado nas telas de conta. */
export default function Campo({ rotulo, valor, aoMudar, tipo = 'text', dica, autoFocus = false, maxLength, autoComplete = 'off' }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      <input
        type={tipo}
        value={valor}
        onChange={e => aoMudar(e.target.value)}
        autoFocus={autoFocus}
        maxLength={maxLength}
        autoComplete={autoComplete}
      />
      {dica && <small>{dica}</small>}
    </label>
  );
}
