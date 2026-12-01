/** Cartão "Como se joga" (mesmo texto da AV1, adaptado para o jogo online). */
export default function Regras() {
  return (
    <section className="cartao regras" aria-labelledby="tituloRegras">
      <h2 id="tituloRegras">Como se joga</h2>
      <ol>
        <li>Crie uma sala e passe o código para quem vai jogar. Cada pessoa entra do seu próprio computador.</li>
        <li>Na sua vez, puxe uma peça do monte sem ver qual é.</li>
        <li>Escolha por onde ela vai tentar entrar na fila: pelo início ou pelo fim.</li>
        <li>A peça percorre a fila nessa direção e entra no primeiro lugar onde serve — numa ponta ou entre duas peças que ela liga.</li>
        <li>Entrou antes da primeira peça: 2 pontos. Depois da última: 1 ponto. Entre duas peças: 1 ponto para cada peça que ficou entre ela e a ponta oposta à que você escolheu. A peça que abre a mesa não pontua.</li>
        <li>Não encaixou? A peça volta ao monte e você não pontua.</li>
        <li>A partida acaba quando o monte esvazia, quando as rodadas terminam ou quando nenhuma peça do monte serve mais. Vence quem somar mais pontos.</li>
      </ol>
    </section>
  );
}
