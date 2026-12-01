'use strict';
/* Página inicial: monta a lista de jogadores e envia os nomes para jogo.html
   como parâmetros da URL (jogo.html?jogador=Ana&jogador=Bia&rodadas=10). */

class ConfiguracaoPartida {
  static MIN = 2;
  static MAX = 4;

  constructor() {
    this.form = document.getElementById('config');
    this.lista = document.getElementById('listaJogadores');
    this.btnAdd = document.getElementById('addJogador');
    this.erro = document.getElementById('erro');
    this.rodadas = document.getElementById('rodadas');
    this.contagem = document.getElementById('contagemJogadores');

    this._carregarAnteriores();
    this.btnAdd.addEventListener('click', () => this.adicionar('', true));
    this.form.addEventListener('submit', e => this.validar(e));
    this.lista.addEventListener('input', () => { this.erro.textContent = ''; });
  }

  /** Quem volta de uma partida chega com os nomes na URL: a lista já vem preenchida. */
  _carregarAnteriores() {
    const q = new URLSearchParams(location.search);
    const nomes = q.getAll('jogador').slice(0, ConfiguracaoPartida.MAX);
    const rodadas = parseInt(q.get('rodadas'), 10);
    if (rodadas >= 1 && rodadas <= 99) this.rodadas.value = rodadas;
    while (nomes.length < ConfiguracaoPartida.MIN) nomes.push('');
    nomes.forEach(n => this.adicionar(n));
  }

  get itens() { return [...this.lista.children].filter(li => !li.classList.contains('saindo')); }

  adicionar(nome = '', focar = false) {
    if (this.itens.length >= ConfiguracaoPartida.MAX) return;

    const li = document.createElement('li');
    li.className = 'jogador entrando';

    const ficha = document.createElement('span');
    ficha.className = 'ficha';
    ficha.setAttribute('aria-hidden', 'true');

    const input = document.createElement('input');
    input.type = 'text';
    input.name = 'jogador';
    input.maxLength = 16;
    input.autocomplete = 'off';
    input.value = nome;

    const remover = document.createElement('button');
    remover.type = 'button';
    remover.className = 'remover';
    remover.textContent = '×';
    remover.addEventListener('click', () => this.remover(li));

    li.append(ficha, input, remover);
    this.lista.append(li);
    this.renumerar();
    if (focar) input.focus();
  }

  async remover(li) {
    if (this.itens.length <= ConfiguracaoPartida.MIN) return;
    li.classList.add('saindo');
    li.querySelector('input').disabled = true; // campo desativado não vai na URL
    this.renumerar();
    await Animador.espera(250);
    li.remove();
    this.btnAdd.focus();
  }

  /** Recalcula cor, número e botões de cada linha depois de inserir/remover. */
  renumerar() {
    const itens = this.itens;
    itens.forEach((li, i) => {
      li.dataset.cor = i;
      const input = li.querySelector('input');
      input.placeholder = `Jogador ${i + 1}`;
      input.setAttribute('aria-label', `Nome do jogador ${i + 1}`);
      const btn = li.querySelector('.remover');
      btn.disabled = itens.length <= ConfiguracaoPartida.MIN;
      btn.setAttribute('aria-label', `Remover jogador ${i + 1}`);
    });
    this.btnAdd.disabled = itens.length >= ConfiguracaoPartida.MAX;
    this.contagem.textContent = `${itens.length} de ${ConfiguracaoPartida.MAX}`;
  }

  validar(evento) {
    const inputs = this.itens.map(li => li.querySelector('input'));
    const vistos = new Set();
    for (const [i, input] of inputs.entries()) {
      input.value = input.value.trim();
      const chave = input.value.toLocaleLowerCase('pt-BR');
      let msg = '';
      if (!input.value) msg = `Escreva o nome do jogador ${i + 1}.`;
      else if (vistos.has(chave)) msg = `Já existe um jogador chamado "${input.value}". Use nomes diferentes.`;
      if (msg) {
        evento.preventDefault();
        this.erro.textContent = msg;
        input.focus();
        return;
      }
      vistos.add(chave);
    }
    const r = parseInt(this.rodadas.value, 10);
    if (!(r >= 1 && r <= 99)) {
      evento.preventDefault();
      this.erro.textContent = 'Escolha entre 1 e 99 rodadas.';
      this.rodadas.focus();
    }
    // Se chegou aqui, o formulário segue: o navegador abre jogo.html com os nomes na URL.
  }
}

/** Três peças que tombam na abertura da página. */
function desenharDecoracao() {
  const alvo = document.getElementById('decoracao');
  [[6, 6], [6, 3], [3, 1]].forEach(([a, b], i) => {
    const p = PecaDOM.criar({ esquerda: a, direita: b, dono: i }, { tamanho: 'g' });
    p.style.animationDelay = `${i * 140}ms`;
    alvo.append(p);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  desenharDecoracao();
  new ConfiguracaoPartida();
});
