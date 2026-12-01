/* =====================================================================
   MODELO DO JOGO — Burrinho Inteligente (roda no servidor)
   Mesma regra do jogo original (modelo.js). Agora o modelo vive só no
   backend: os navegadores mandam ações ({ tipo, jogadorId, lado }) e o
   servidor repassa os eventos (puxou, jogou, vez, fim) a todos.
   ===================================================================== */

/** Uma peça de dominó com duas cabeças (0 a 6). */
export class Peca {
  constructor(esquerda, direita) {
    this.esquerda = esquerda;
    this.direita = direita;
    this.id = `${Math.min(esquerda, direita)}-${Math.max(esquerda, direita)}`;
    this.dono = null;
  }
  get menor() { return Math.min(this.esquerda, this.direita); }
  get maior() { return Math.max(this.esquerda, this.direita); }
  tem(cabeca) { return this.esquerda === cabeca || this.direita === cabeca; }
  virar() { [this.esquerda, this.direita] = [this.direita, this.esquerda]; }
  toString() { return `[${this.esquerda}|${this.direita}]`; }
  toJSON() { return { id: this.id, esquerda: this.esquerda, direita: this.direita, dono: this.dono }; }
}

/** Nó da lista duplamente encadeada que forma a fila de peças. */
class CasaTabuleiro {
  constructor(peca) { this.peca = peca; this.proximo = null; this.anterior = null; }
}

/** Fila de peças na mesa (lista duplamente encadeada). */
export class Tabuleiro {
  constructor() { this.inicio = null; this.fim = null; this.tamanho = 0; }

  _primeiraCasa(peca) {
    this.inicio = this.fim = new CasaTabuleiro(peca);
    this.tamanho = 1;
    return 0;
  }
  _inserirDepois(ref, peca) {
    const c = new CasaTabuleiro(peca);
    c.anterior = ref; c.proximo = ref.proximo;
    if (ref.proximo) ref.proximo.anterior = c; else this.fim = c;
    ref.proximo = c; this.tamanho++;
  }
  _inserirAntes(ref, peca) {
    const c = new CasaTabuleiro(peca);
    c.proximo = ref; c.anterior = ref.anterior;
    if (ref.anterior) ref.anterior.proximo = c; else this.inicio = c;
    ref.anterior = c; this.tamanho++;
  }
  _compartilha(a, b) { return a.tem(b.esquerda) || a.tem(b.direita); }
  _encaixaInicio(peca) { return peca.tem(this.inicio.peca.esquerda); }
  _encaixaFim(peca) { return peca.tem(this.fim.peca.direita); }
  _encaixaEntre(peca, a, b) {
    const x = a.peca.direita, y = b.peca.esquerda;
    return (peca.esquerda === x && peca.direita === y) || (peca.esquerda === y && peca.direita === x);
  }
  _orientar(peca, lado, valor) { if (peca[lado] !== valor) peca.virar(); }

  _antesDoInicio(peca) {
    this._orientar(peca, 'direita', this.inicio.peca.esquerda);
    this._inserirAntes(this.inicio, peca);
    return 2;
  }
  _depoisDoFim(peca) {
    this._orientar(peca, 'esquerda', this.fim.peca.direita);
    this._inserirDepois(this.fim, peca);
    return 1;
  }
  _entre(peca, a, andadas) {
    const pontos = this.tamanho - andadas - 1;
    this._orientar(peca, 'esquerda', a.peca.direita);
    this._inserirDepois(a, peca);
    return pontos;
  }

  /** Tenta encaixar varrendo a partir do início. Retorna os pontos ou -1. */
  incluirDoInicio(peca) {
    if (this.tamanho === 0) return this._primeiraCasa(peca);
    if (this.tamanho === 1) {
      const casa = this.inicio.peca;
      if (!this._compartilha(peca, casa)) return -1;
      if (!peca.tem(casa.direita)) casa.virar();
      this._orientar(peca, 'esquerda', casa.direita);
      this._inserirDepois(this.inicio, peca);
      return 1;
    }
    if (this._encaixaInicio(peca)) return this._antesDoInicio(peca);
    let atual = this.inicio, andadas = 0;
    while (atual.proximo) {
      if (this._encaixaEntre(peca, atual, atual.proximo)) return this._entre(peca, atual, andadas);
      atual = atual.proximo; andadas++;
    }
    if (this._encaixaFim(peca)) return this._depoisDoFim(peca);
    return -1;
  }

  /** Tenta encaixar varrendo a partir do fim. Retorna os pontos ou -1. */
  incluirDoFim(peca) {
    if (this.tamanho === 0) return this._primeiraCasa(peca);
    if (this.tamanho === 1) {
      const casa = this.inicio.peca;
      if (!this._compartilha(peca, casa)) return -1;
      if (!peca.tem(casa.esquerda)) casa.virar();
      this._orientar(peca, 'direita', casa.esquerda);
      this._inserirAntes(this.inicio, peca);
      return 1;
    }
    if (this._encaixaFim(peca)) return this._depoisDoFim(peca);
    let atual = this.fim, andadas = 0;
    while (atual.anterior) {
      if (this._encaixaEntre(peca, atual.anterior, atual)) return this._entre(peca, atual.anterior, andadas);
      atual = atual.anterior; andadas++;
    }
    if (this._encaixaInicio(peca)) return this._antesDoInicio(peca);
    return -1;
  }

  /** Verifica, sem alterar nada, se a peça encaixa em algum lugar. */
  podeEncaixar(peca) {
    if (this.tamanho === 0) return true;
    if (this.tamanho === 1) return this._compartilha(peca, this.inicio.peca);
    if (this._encaixaInicio(peca) || this._encaixaFim(peca)) return true;
    for (let c = this.inicio; c.proximo; c = c.proximo)
      if (this._encaixaEntre(peca, c, c.proximo)) return true;
    return false;
  }

  pecas() { const r = []; for (let c = this.inicio; c; c = c.proximo) r.push(c.peca); return r; }
}

/** As peças que ainda não foram encaixadas. */
export class Monte {
  constructor() {
    this.pecas = [];
    for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) this.pecas.push(new Peca(a, b));
  }
  get tamanho() { return this.pecas.length; }
  get vazio() { return this.pecas.length === 0; }
  sortear() { return this.pecas.splice(Math.floor(Math.random() * this.pecas.length), 1)[0]; }
  devolver(peca) { peca.dono = null; this.pecas.push(peca); }
  algumaEncaixa(tabuleiro) { return this.pecas.some(p => tabuleiro.podeEncaixar(p)); }
  ordenadas() { return [...this.pecas].sort((a, b) => a.menor - b.menor || a.maior - b.maior); }
}

/** Um jogador humano (agora identificado pelo login) e sua pontuação. */
export class Jogador {
  constructor(id, nome, login) {
    this.id = id;
    this.nome = nome;
    this.login = login;
    this.pontos = 0;
    this.encaixes = 0;
    this.tentativas = 0;
  }
  registrar(pontos, encaixou) {
    this.tentativas++;
    if (encaixou) { this.encaixes++; this.pontos += pontos; }
  }
  toJSON() {
    return { id: this.id, nome: this.nome, login: this.login, pontos: this.pontos, encaixes: this.encaixes, tentativas: this.tentativas };
  }
}

/** A partida. Recebe ações, aplica as regras e emite eventos. */
export class BurrinhoInteligente {
  static MIN_JOGADORES = 2;
  static MAX_JOGADORES = 4;
  static LIMITE_HISTORICO = 8;

  /** @param {{nome:string, login:string}[]} participantes */
  constructor(participantes, maxRodadas = 10) {
    const { MIN_JOGADORES: min, MAX_JOGADORES: max } = BurrinhoInteligente;
    if (!Array.isArray(participantes) || participantes.length < min || participantes.length > max)
      throw new Error(`A partida precisa de ${min} a ${max} jogadores.`);
    this.jogadores = participantes.map((p, i) => new Jogador(i, p.nome, p.login));
    this.maxRodadas = maxRodadas;
    this.tabuleiro = new Tabuleiro();
    this.monte = new Monte();
    this.vez = 0;
    this.rodada = 1;
    this.pecaPuxada = null;
    this.historico = [];
    this.fim = null; // 'acabou' | 'fechado' | 'rodadas' | 'abandono'
    this.quemSaiu = null;
    this.ouvintes = [];
  }

  get jogadorDaVez() { return this.jogadores[this.vez]; }
  get terminou() { return this.fim !== null; }

  /** Registra quem recebe os eventos (o gerenciador de salas). */
  aoEmitir(fn) { this.ouvintes.push(fn); }

  /** Porta de entrada única: cada navegador manda a ação com o próprio jogadorId. */
  executar(acao) {
    if (this.terminou) throw new Error('A partida já terminou.');
    if (acao.jogadorId !== this.vez) throw new Error(`Agora é a vez de ${this.jogadorDaVez.nome}.`);
    if (acao.tipo === 'puxar') return this._puxar();
    if (acao.tipo === 'jogar') return this._jogar(acao.lado);
    throw new Error('Ação desconhecida.');
  }

  /** Alguém saiu no meio: a partida acaba e vale o placar atual. */
  abandonar(nome) {
    if (this.terminou) return;
    this.fim = 'abandono';
    this.quemSaiu = nome;
    this._emitir('fim', this.resumoFim());
  }

  _puxar() {
    if (this.pecaPuxada) throw new Error('Você já puxou. Agora escolha: início ou fim.');
    this.pecaPuxada = this.monte.sortear();
    // A peça não é revelada: o jogador escolhe o lado às cegas.
    this._emitir('puxou', { jogadorId: this.vez });
  }

  _jogar(lado) {
    if (!this.pecaPuxada) throw new Error('Puxe uma peça antes de jogar.');
    lado = String(lado || '').toUpperCase();
    if (lado !== 'I' && lado !== 'F') throw new Error('Escolha jogar pelo início ou pelo fim.');

    const jogador = this.jogadorDaVez;
    const peca = this.pecaPuxada;
    this.pecaPuxada = null;
    const descricao = peca.toString();
    const ret = lado === 'I' ? this.tabuleiro.incluirDoInicio(peca) : this.tabuleiro.incluirDoFim(peca);
    const encaixou = ret >= 0;

    if (encaixou) peca.dono = jogador.id;
    else this.monte.devolver(peca);
    jogador.registrar(ret, encaixou);

    const jogada = {
      numero: this.historico.length + 1, rodada: this.rodada, jogadorId: jogador.id,
      peca: { id: peca.id, esquerda: peca.menor, direita: peca.maior },
      descricao, lado, encaixou, pontos: encaixou ? ret : 0
    };
    this.historico.push(jogada);
    this._avancar(jogador.id);

    this._emitir('jogou', { jogada });
    if (this.terminou) this._emitir('fim', this.resumoFim());
    else this._emitir('vez', { jogadorId: this.vez, rodada: this.rodada });
    return jogada;
  }

  _avancar(idQueJogou) {
    const n = this.jogadores.length;
    this.vez = (idQueJogou + 1) % n;
    if (this.monte.vazio) { this.fim = 'acabou'; return; }
    if (idQueJogou === n - 1) {                       // fechou a rodada
      if (this.rodada >= this.maxRodadas) { this.fim = 'rodadas'; return; }
      this.rodada++;
      if (!this.monte.algumaEncaixa(this.tabuleiro)) this.fim = 'fechado';
    }
  }

  ranking() {
    return [...this.jogadores].sort((a, b) => b.pontos - a.pontos || b.encaixes - a.encaixes || a.id - b.id);
  }

  vencedores() {
    const max = Math.max(...this.jogadores.map(j => j.pontos));
    return this.jogadores.filter(j => j.pontos === max);
  }

  motivoTexto() {
    switch (this.fim) {
      case 'acabou': return 'Todas as peças foram encaixadas.';
      case 'fechado': return 'Jogo fechado: nenhuma peça do monte encaixa mais.';
      case 'rodadas': return 'Chegou ao limite de rodadas.';
      case 'abandono': return `${this.quemSaiu} saiu da partida. Vale o placar até aqui.`;
      default: return '';
    }
  }

  resumoFim() {
    return { motivo: this.fim, motivoTexto: this.motivoTexto(), ranking: this.ranking(), vencedores: this.vencedores() };
  }

  /** Foto serializável da partida — enviada aos navegadores junto de cada evento. */
  estado() {
    return JSON.parse(JSON.stringify({
      jogadores: this.jogadores, vez: this.vez, rodada: this.rodada, maxRodadas: this.maxRodadas,
      tabuleiro: this.tabuleiro.pecas(), monte: this.monte.ordenadas(),
      temPecaPuxada: this.pecaPuxada !== null, fim: this.fim,
      totalJogadas: this.historico.length,
      historico: this.historico.slice(-BurrinhoInteligente.LIMITE_HISTORICO).reverse(),
      resultadoFim: this.terminou ? this.resumoFim() : null
    }));
  }

  _emitir(tipo, dados) { for (const fn of this.ouvintes) fn(tipo, dados); }
}
