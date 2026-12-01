# Burrinho Inteligente

Abra `index.html` no navegador. Não precisa de servidor nem de internet.

## Estrutura
- `index.html` + `css/inicio.css` + `js/inicio.js` — configuração (nomes e rodadas)
- `jogo.html` + `css/jogo.css` + `js/jogo.js` — a partida
- `js/modelo.js` — regras do jogo, sem DOM
- `js/pecas-dom.js` e `css/base.css` — peças e animações usadas pelas duas páginas

## Onde está cada requisito
| Requisito | Onde |
|---|---|
| Animação com figuras | Peça voa do monte para a mão, vira de face e voa até o ponto exato da fila (`Animador.voar`, Web Animations API) |
| 2+ jogadores humanos | 2 a 4, revezando na mesma tela |
| TABLE dinâmica | Histórico: linha nova entra no topo, as mais antigas que 8 são removidas (`HistoricoView`) |
| UL/OL dinâmica | Lista de jogadores na tela inicial (adicionar/remover), monte de peças (sai ao revelar, volta se não encaixar) e ranking final |
| Estilo muda com o estado | Cor de quem joga pinta a borda da mesa, o painel, os botões e a linha do placar (`data-vez`, `classList`) |
| Eventos | Cliques, teclado (Espaço, ←, →), submit do formulário e eventos da partida (`puxou`, `jogou`, `vez`, `fim`) |
| Placar | Tabela com nome, encaixes e pontos, reordenada pelo ranking |
| Duas páginas + parâmetros | `index.html` envia `jogo.html?jogador=Ana&jogador=Bia&rodadas=10` (GET); `jogo.js` lê com `URLSearchParams` |
| Classes JS | `Peca`, `CasaTabuleiro`, `Tabuleiro`, `Monte`, `Jogador`, `Jogada`, `BurrinhoInteligente`, e na tela `PecaDOM`, `Animador`, `PlacarView`, `HistoricoView`, `MonteView`, `TabuleiroView`, `InterfaceJogo`, `ConfiguracaoPartida` |
| Sem bibliotecas | Só HTML, CSS e JS nativos; fontes do sistema |
| Separação total | Nenhum `style`, `<style>`, `<script>` inline ou `onclick` nos HTMLs |

## Pensado para online
A regra fica isolada em `BurrinhoInteligente`, que não conhece a tela. A tela só faz duas coisas:
1. envia ações com `partida.executar({ tipo, jogadorId, lado })`;
2. reage aos eventos `puxou`, `jogou`, `vez` e `fim`.

Na versão online, o modelo roda no servidor: cada navegador manda a ação com o próprio `jogadorId` (o modelo já recusa jogada fora da vez), e o servidor repassa os eventos a todos. `estado()` gera a foto serializável da partida para quem entrar no meio. O sorteio da peça já acontece só no modelo e a peça só é revelada no evento `jogou`, então nenhum cliente sabe a peça antes da hora.
