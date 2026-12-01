'use strict';
/* =====================================================================
   INTERFACE DO JOGO
   As classes daqui só desenham. Elas escutam os eventos da partida
   (modelo.js) e animam o que mudou. Numa versão online, os eventos
   chegariam pela rede em vez de virem do objeto local — o resto fica igual.
   ===================================================================== */

/** Cria uma bolinha com a cor do jogador. */
function fichaDe(jogadorId) {
  const s = document.createElement('span');
  s.className = 'ficha';
  s.dataset.cor = jogadorId;
  s.setAttribute('aria-hidden', 'true');
  return s;
}

/** Placar: uma linha por jogador, reordenada pela pontuação. */
class PlacarView {
  constructor(tbody, jogadores) {
    this.tbody = tbody;
    this.linhas = new Map();
    for (const j of jogadores) {
      const tr = document.createElement('tr');
      tr.dataset.cor = j.id;
      const pos = document.createElement('td');
      const nome = document.createElement('td');
      nome.className = 'nome';
      nome.append(fichaDe(j.id), document.createTextNode(j.nome));
      const encaixes = document.createElement('td');
      const tdPontos = document.createElement('td');
      const pontos = document.createElement('span');
      pontos.className = 'pontos';
      pontos.textContent = j.pontos;
      tdPontos.append(pontos);
      tr.append(pos, nome, encaixes, tdPontos);
      this.tbody.append(tr);
      this.linhas.set(j.id, { tr, pos, encaixes, pontos });
    }
  }

  atualizar(ranking) {
    ranking.forEach((j, i) => {
      const l = this.linhas.get(j.id);
      l.pos.textContent = `${i + 1}º`;
      l.encaixes.textContent = j.encaixes;
      if (l.pontos.textContent !== String(j.pontos)) {
        l.pontos.textContent = j.pontos;
        Animador.repetir(l.pontos, 'pulsa');
      }
      this.tbody.append(l.tr); // reposiciona a linha na ordem do ranking
    });
  }

  marcarVez(id) {
    for (const [jid, l] of this.linhas) {
      l.tr.classList.toggle('da-vez', jid === id);
      if (jid === id) l.tr.setAttribute('aria-current', 'true'); else l.tr.removeAttribute('aria-current');
    }
  }

  marcarFim(vencedores) {
    const ids = new Set(vencedores.map(v => v.id));
    for (const [jid, l] of this.linhas) {
      l.tr.classList.remove('da-vez');
      l.tr.classList.toggle('vencedor', ids.has(jid));
    }
  }
}

/** Tabela de histórico: insere a jogada no topo e remove as mais antigas. */
class HistoricoView {
  constructor(tbody, info, jogadores, limite = 8) {
    Object.assign(this, { tbody, info, jogadores, limite, total: 0 });
  }

  adicionar(jogada) {
    this.tbody.querySelector('.vazia')?.remove();
    this.total++;

    const tr = document.createElement('tr');
    tr.classList.add('nova');
    if (!jogada.encaixou) tr.classList.add('falhou');
    const jogador = this.jogadores[jogada.jogadorId];

    const celulas = [
      jogada.numero,
      jogada.rodada,
      [fichaDe(jogador.id), document.createTextNode(jogador.nome)],
      [PecaDOM.criar({ esquerda: jogada.peca.menor, direita: jogada.peca.maior }, { tamanho: 'p' })],
      jogada.lado === 'I' ? 'Início' : 'Fim',
      !jogada.encaixou ? 'Voltou ao monte' : jogada.numero === 1 ? 'Abriu a mesa' : `+${jogada.pontos}`
    ];
    for (const c of celulas) {
      const td = document.createElement('td');
      if (Array.isArray(c)) td.append(...c); else td.textContent = c;
      tr.append(td);
    }
    tr.lastChild.className = 'res';
    this.tbody.prepend(tr);

    // mantém só as últimas N linhas: as antigas saem com animação
    const ativas = [...this.tbody.querySelectorAll('tr:not(.saindo)')];
    for (const velha of ativas.slice(this.limite)) {
      velha.classList.add('saindo');
      Animador.espera(300).then(() => velha.remove());
    }
    const mostradas = Math.min(this.total, this.limite);
    this.info.textContent = this.total > this.limite ? `${mostradas} de ${this.total}` : `${this.total} no total`;
  }
}

/** Lista (UL) das peças que ainda estão no monte. */
class MonteView {
  constructor(ul, contador) { this.ul = ul; this.contador = contador; }

  montar(pecas) {
    this.ul.replaceChildren(...pecas.map(p => this._item(p)));
    this._contar();
  }

  _item(peca) {
    const li = document.createElement('li');
    li.dataset.id = peca.id;
    li.dataset.chave = peca.menor * 10 + peca.maior;
    li.append(PecaDOM.criar({ esquerda: peca.menor, direita: peca.maior, id: peca.id }, { vertical: true, tamanho: 'p' }));
    return li;
  }

  async remover(id) {
    const li = this.ul.querySelector(`li[data-id="${id}"]`);
    if (!li) return;
    li.classList.add('saindo');
    await Animador.espera(320);
    li.remove();
    this._contar();
  }

  /** Devolve a peça à lista, na posição ordenada, com destaque. */
  inserir(peca) {
    const li = this._item(peca);
    li.classList.add('voltou');
    const chave = Number(li.dataset.chave);
    const depois = [...this.ul.children].find(x => Number(x.dataset.chave) > chave);
    this.ul.insertBefore(li, depois || null);
    this._contar();
  }

  _contar() { this.contador.textContent = this.ul.querySelectorAll('li:not(.saindo)').length; }
}

/** A fila de peças encaixadas. */
class TabuleiroView {
  constructor(el, contador) { this.el = el; this.contador = contador; }

  /** Redesenha a fila; devolve o elemento da peça recém-chegada, se houver. */
  desenhar(pecas, idNova = null) {
    this.el.replaceChildren();
    this.contador.textContent = `${pecas.length} ${pecas.length === 1 ? 'peça' : 'peças'}`;
    if (!pecas.length) {
      const p = document.createElement('p');
      p.className = 'fila-vazia';
      p.textContent = 'A primeira peça puxada abre a mesa.';
      this.el.append(p);
      return null;
    }
    let nova = null;
    for (const peca of pecas) {
      const el = PecaDOM.criar(peca, { tamanho: 'm' });
      if (peca.id === idNova) nova = el;
      this.el.append(el);
    }
    return nova;
  }
}

/** Orquestra a página: liga botões/teclado às ações e anima os eventos. */
class InterfaceJogo {
  constructor(partida) {
    this.partida = partida;
    this.pendentes = 0;               // animações em andamento (bloqueiam os botões)
    this.fila = Promise.resolve();    // eventos são animados em ordem

    const $ = id => document.getElementById(id);
    this.el = {
      mesa: $('mesa'), painel: $('painel'), slot: $('slot'), pilha: $('pilha'), monte: $('monte'),
      nomeVez: $('nomeVez'), rotuloVez: $('rotuloVez'), faixaVez: $('faixaVez'), rodada: $('rodada'),
      resultado: $('resultado'), detalhe: $('detalhe'), aviso: $('aviso'),
      puxar: $('btnPuxar'), inicio: $('btnInicio'), fim: $('btnFim'), sair: $('sair'),
      dialogo: $('dialogoFim'), fimTitulo: $('fimTitulo'), fimMotivo: $('fimMotivo'), ranking: $('ranking'),
      jogarDeNovo: $('jogarDeNovo'), trocar: $('trocarJogadores')
    };

    this.placar = new PlacarView($('placar'), partida.jogadores);
    this.historico = new HistoricoView($('historico'), $('infoHistorico'), partida.jogadores);
    this.monte = new MonteView($('monte'), $('qtdMonte'));
    this.tabuleiro = new TabuleiroView($('tabuleiro'), $('qtdTabuleiro'));

    this.monte.montar(partida.monte.ordenadas());
    this.tabuleiro.desenhar([]);
    this.placar.atualizar(partida.ranking());
    this._esvaziarSlot();
    this._mostrarVez({ jogadorId: partida.vez, rodada: partida.rodada });
    this._ligarEventos();
    this._atualizarControles();
    this.el.puxar.focus();
  }

  /* ---------- entrada ---------- */
  _ligarEventos() {
    const { el, partida } = this;
    el.puxar.addEventListener('click', () => this._acao({ tipo: 'puxar' }));
    el.inicio.addEventListener('click', () => this._acao({ tipo: 'jogar', lado: 'I' }));
    el.fim.addEventListener('click', () => this._acao({ tipo: 'jogar', lado: 'F' }));

    document.addEventListener('keydown', e => {
      if (el.dialogo.open || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      // em botão focado, Espaço/Enter já disparam o clique nativo
      if (e.target.closest('button') && (e.code === 'Space' || e.key === 'Enter')) return;
      const tecla = e.key.toLowerCase();
      if (e.code === 'Space' || tecla === 'p') { e.preventDefault(); this._acao({ tipo: 'puxar' }); }
      else if (e.key === 'ArrowLeft' || tecla === 'i') { e.preventDefault(); this._acao({ tipo: 'jogar', lado: 'I' }); }
      else if (e.key === 'ArrowRight' || tecla === 'f') { e.preventDefault(); this._acao({ tipo: 'jogar', lado: 'F' }); }
    });

    el.sair.addEventListener('click', () => {
      if (partida.terminou || confirm('Sair da partida? O placar desta partida será perdido.')) location.href = this._urlInicio();
    });
    el.jogarDeNovo.addEventListener('click', () => location.reload());
    el.trocar.addEventListener('click', () => { location.href = this._urlInicio(); });

    // eventos do modelo → animações em fila
    partida.addEventListener('puxou', e => this._enfileirar(() => this._animarPuxada(e.detail)));
    partida.addEventListener('jogou', e => this._enfileirar(() => this._animarJogada(e.detail)));
    partida.addEventListener('vez', e => this._enfileirar(() => this._mostrarVez(e.detail)));
    partida.addEventListener('fim', e => this._enfileirar(() => this._mostrarFim(e.detail)));
  }

  /** Jogo local (uma tela): a ação sai em nome de quem está na vez.
      Online, cada navegador enviaria o próprio jogadorId ao servidor. */
  _acao(dados) {
    if (this.pendentes > 0) return;
    this.el.aviso.textContent = '';
    try {
      this.partida.executar({ ...dados, jogadorId: this.partida.vez });
    } catch (erro) {
      this.el.aviso.textContent = erro.message;
      Animador.repetir(this.el.aviso, 'treme');
    }
  }

  _enfileirar(tarefa) {
    this.pendentes++;
    this._atualizarControles();
    this.fila = this.fila.then(tarefa).catch(console.error).finally(() => {
      this.pendentes--;
      this._atualizarControles();
      if (this.pendentes === 0) this._focarProximaAcao();
    });
  }

  /** Deixa o foco no botão que faz sentido agora (jogo todo pelo teclado). */
  _focarProximaAcao() {
    if (this.partida.terminou) return;
    const botao = this.partida.pecaPuxada ? this.el.inicio : this.el.puxar;
    botao.focus({ preventScroll: true });
  }

  _atualizarControles() {
    const { partida, el } = this;
    const travado = this.pendentes > 0 || partida.terminou;
    el.puxar.disabled = travado || partida.pecaPuxada !== null;
    el.inicio.disabled = el.fim.disabled = travado || partida.pecaPuxada === null;
    el.painel.classList.toggle('aguardando-lado', !travado && partida.pecaPuxada !== null);
  }

  /* ---------- animações ---------- */
  _esvaziarSlot() {
    const marca = document.createElement('span');
    marca.className = 'marca-slot';
    this.el.slot.replaceChildren(marca);
  }

  async _animarPuxada({ jogadorId }) {
    const nome = this.partida.jogadores[jogadorId].nome;
    this.el.resultado.textContent = 'Início ou fim?';
    this.el.resultado.className = 'resultado-titulo';
    this.el.detalhe.textContent = `${nome} puxou uma peça às cegas.`;

    const de = this.el.pilha.getBoundingClientRect();
    const para = this.el.slot.getBoundingClientRect();
    await Animador.voar(PecaDOM.criar(null, { vertical: true, tamanho: 'g', verso: true }), de, para,
      { escalaInicial: 0.45, giroInicial: -25, duracao: 550 });
    this.el.slot.replaceChildren(PecaDOM.criar(null, { vertical: true, tamanho: 'g', verso: true }));
  }

  async _animarJogada({ jogada }) {
    const { peca } = jogada;
    const jogador = this.partida.jogadores[jogada.jogadorId];

    // 1) revela a peça no slot (vira de face)
    const revelada = PecaDOM.criar(peca, { vertical: true, tamanho: 'g' });
    revelada.classList.add('revelando');
    this.el.slot.replaceChildren(revelada);
    this.monte.remover(peca.id);  // sai da lista enquanto é revelada
    await Animador.espera(450);

    const lado = jogada.lado === 'I' ? 'pelo início' : 'pelo fim';
    if (jogada.encaixou) {
      this.el.resultado.textContent = jogada.pontos > 0 ? `Encaixou! +${jogada.pontos}` : 'Abriu a mesa';
      this.el.resultado.className = 'resultado-titulo ok';
      this.el.detalhe.textContent = `${jogador.nome} jogou ${jogada.descricao} ${lado}.`;

      // 2a) a peça voa do slot até o lugar exato onde entrou na fila
      const de = revelada.getBoundingClientRect();
      const alvo = this.tabuleiro.desenhar(this.partida.tabuleiro.pecas(), peca.id);
      alvo.classList.add('aguardando');
      alvo.scrollIntoView({ block: 'nearest', behavior: Animador.reduzido ? 'auto' : 'smooth' });
      await Animador.espera(Animador.reduzido ? 0 : 120);
      this._esvaziarSlot();
      const fantasma = PecaDOM.criar(peca, { tamanho: 'm' });
      await Animador.voar(fantasma, de, alvo.getBoundingClientRect(), { giroInicial: 90, escalaInicial: 1.8, duracao: 700 });
      alvo.classList.remove('aguardando');
      Animador.repetir(alvo, 'encaixada');
    } else {
      this.el.resultado.textContent = 'Não encaixou';
      this.el.resultado.className = 'resultado-titulo falhou';
      this.el.detalhe.textContent = `${jogada.descricao} não serviu ${lado}. Voltou ao monte.`;

      // 2b) a peça treme e volta para o monte
      Animador.repetir(revelada, 'recusada');
      await Animador.espera(480);
      const de = revelada.getBoundingClientRect();
      this._esvaziarSlot();
      await Animador.voar(PecaDOM.criar(peca, { vertical: true, tamanho: 'g' }), de, this.el.monte.getBoundingClientRect(),
        { escalaFinal: 0.35, opacidadeFinal: 0.2, duracao: 600 });
      this.monte.inserir(peca);
    }

    this.historico.adicionar(jogada);
    this.placar.atualizar(this.partida.ranking());
  }

  /** Muda estilos da tela para a cor e o nome de quem joga agora. */
  _mostrarVez({ jogadorId, rodada }) {
    const jogador = this.partida.jogadores[jogadorId];
    this.el.mesa.dataset.vez = jogadorId;                 // CSS usa isto para pintar a borda da mesa
    this.el.painel.dataset.cor = jogadorId;               // e os botões de jogar
    this.el.nomeVez.textContent = jogador.nome;
    Animador.repetir(this.el.faixaVez, 'troca');
    this.el.rodada.textContent = `Rodada ${rodada} de ${this.partida.maxRodadas}`;
    document.title = `Vez de ${jogador.nome} — Burrinho Inteligente`;
    this.placar.marcarVez(jogadorId);
  }

  _mostrarFim({ motivo, ranking, vencedores }) {
    this.placar.marcarFim(vencedores);
    delete this.el.mesa.dataset.vez;
    delete this.el.painel.dataset.cor;
    this.el.rotuloVez.textContent = vencedores.length === 1 ? 'Vencedor' : 'Empate';
    this.el.nomeVez.textContent = vencedores.map(v => v.nome).join(' e ');
    this.el.rodada.textContent = 'Partida encerrada';
    document.title = 'Fim de partida — Burrinho Inteligente';

    this.el.fimTitulo.textContent = vencedores.length === 1
      ? `${vencedores[0].nome} venceu!`
      : `Empate entre ${vencedores.map(v => v.nome).join(' e ')}`;
    this.el.fimMotivo.textContent = BurrinhoInteligente.MOTIVOS[motivo];

    this.el.ranking.replaceChildren();
    for (const j of ranking) {
      const li = document.createElement('li');
      li.dataset.cor = j.id;
      if (vencedores.includes(j)) li.classList.add('vencedor');
      const nome = document.createElement('span');
      nome.className = 'nome';
      nome.append(fichaDe(j.id), document.createTextNode(j.nome));
      const pts = document.createElement('strong');
      pts.textContent = `${j.pontos} pts`;
      li.append(nome, pts);
      this.el.ranking.append(li);
    }
    this.el.dialogo.showModal();
    this.el.jogarDeNovo.focus();
  }

  _urlInicio() {
    const q = new URLSearchParams();
    this.partida.jogadores.forEach(j => q.append('jogador', j.nome));
    q.set('rodadas', this.partida.maxRodadas);
    return `index.html?${q}`;
  }
}

/** Lê os nomes enviados pela página inicial (parâmetros da URL). */
function lerParametros() {
  const q = new URLSearchParams(location.search);
  const nomes = q.getAll('jogador').map(n => n.trim().slice(0, 16)).filter(Boolean);
  const rodadas = parseInt(q.get('rodadas'), 10);
  return { nomes, rodadas: rodadas >= 1 && rodadas <= 99 ? rodadas : 10 };
}

document.addEventListener('DOMContentLoaded', () => {
  const { nomes, rodadas } = lerParametros();
  const unicos = new Set(nomes.map(n => n.toLocaleLowerCase('pt-BR')));
  const valido = nomes.length >= BurrinhoInteligente.MIN_JOGADORES
    && nomes.length <= BurrinhoInteligente.MAX_JOGADORES && unicos.size === nomes.length;

  if (!valido) {
    document.getElementById('mesa').hidden = true;
    document.getElementById('sair').hidden = true;
    document.getElementById('semJogadores').hidden = false;
    return;
  }
  new InterfaceJogo(new BurrinhoInteligente(nomes, rodadas));
});
