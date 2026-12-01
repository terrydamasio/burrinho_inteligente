'use strict';
/* Utilitários de tela usados pelas duas páginas: desenhar peças e animar. */

/** Monta o elemento DOM de uma peça de dominó. */
class PecaDOM {
  // posições dos pontos numa grade 3x3 (0..8) para cada valor
  static PONTOS = { 0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

  /**
   * @param {{esquerda:number, direita:number, dono?:number|null}|null} peca
   * @param {{vertical?:boolean, tamanho?:'p'|'m'|'g', verso?:boolean}} opcoes
   */
  static criar(peca, { vertical = false, tamanho = 'm', verso = false } = {}) {
    const el = document.createElement('span');
    el.classList.add('peca', `peca-${tamanho}`);
    if (vertical) el.classList.add('vertical');
    if (verso) el.classList.add('verso');
    if (!verso && peca && peca.dono !== null && peca.dono !== undefined) el.dataset.dono = peca.dono;
    if (!verso && peca) el.dataset.id = peca.id ?? `${peca.esquerda}-${peca.direita}`;

    const rotulo = verso ? 'Peça virada para baixo' : `Peça ${peca.esquerda} e ${peca.direita}`;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', rotulo);
    el.title = rotulo;

    const valores = verso ? [null, null] : [peca.esquerda, peca.direita];
    for (const v of valores) el.append(PecaDOM._metade(v));
    return el;
  }

  static _metade(valor) {
    const metade = document.createElement('span');
    metade.className = 'metade';
    if (valor === null) return metade;
    for (let i = 0; i < 9; i++) {
      const ponto = document.createElement('span');
      ponto.className = 'ponto';
      if (PecaDOM.PONTOS[valor].includes(i)) ponto.classList.add('cheio');
      metade.append(ponto);
    }
    return metade;
  }
}

/** Animações por JS (Web Animations API, nativa do navegador). */
class Animador {
  static get reduzido() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

  static espera(ms) { return new Promise(r => setTimeout(r, Animador.reduzido ? 0 : ms)); }

  static centro(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  /** Reinicia uma animação CSS de classe (ex.: pulsar um número). */
  static repetir(el, classe) {
    el.classList.remove(classe);
    void el.offsetWidth; // força o navegador a recalcular, para a animação recomeçar
    el.classList.add(classe);
  }

  /**
   * Faz um "fantasma" (cópia da peça) voar em arco de um retângulo da tela até outro.
   * O fantasma termina exatamente sobre o destino e então é removido.
   */
  static async voar(fantasma, de, para, opc = {}) {
    const { duracao = 650, giroInicial = 0, giroFinal = 0, escalaInicial = 1, escalaFinal = 1, opacidadeFinal = 1, arco = 70 } = opc;
    if (Animador.reduzido) return;

    fantasma.classList.add('fantasma');
    document.body.append(fantasma);
    const medida = fantasma.getBoundingClientRect();
    const cd = Animador.centro(de), cp = Animador.centro(para);
    fantasma.style.left = `${cp.x - medida.width / 2}px`;
    fantasma.style.top = `${cp.y - medida.height / 2}px`;

    const dx = cd.x - cp.x, dy = cd.y - cp.y;
    const giroMeio = (giroInicial + giroFinal) / 2, escalaMeio = Math.max(escalaInicial, escalaFinal) * 1.1;
    const anim = fantasma.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(${giroInicial}deg) scale(${escalaInicial})`, opacity: 1 },
      { transform: `translate(${dx / 2}px, ${dy / 2 - arco}px) rotate(${giroMeio}deg) scale(${escalaMeio})`, opacity: 1, offset: 0.5 },
      { transform: `translate(0, 0) rotate(${giroFinal}deg) scale(${escalaFinal})`, opacity: opacidadeFinal }
    ], { duration: duracao, easing: 'cubic-bezier(.33,.66,.4,1)', fill: 'forwards' });

    await anim.finished;
    fantasma.remove();
  }
}
