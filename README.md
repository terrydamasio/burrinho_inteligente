# Burrinho Inteligente — online (AV2)

O jogo da AV1 (`burrinho 4/`) refeito em **React**, agora multiplayer: cada jogador joga do **seu próprio computador**.
Regras, sorteio, vez, pontuação e fim de partida rodam **só no backend**. Os navegadores mandam ações e recebem eventos por **WebSocket**.

```
frontend/        React + Vite (um componente por página + componentes menores, só Hooks, sem DOM)
backend-node/    Node.js: Express (REST) + ws (WebSocket) + SQLite (node:sqlite)
backend-java/    Spring Boot 3: REST + WebSocket + H2 (JdbcTemplate) — mesmas funções e o mesmo contrato do Node
burrinho 4/      versão original da AV1 (JS puro), mantida como referência
```

## Como rodar

São necessários Node ≥ 22.5 e, para o backend Java, JDK 21 + Maven.

```bash
# Backend Node (porta 3001)
cd backend-node && npm install && npm start

# OU backend Java (porta 8080)
cd backend-java && mvn -DskipTests pac
kage && java -jar target/burrinho-backend-java.jar

# Frontend (porta 5173, aberto para a rede)
cd frontend && npm install && npm run dev
```

Para jogar em computadores diferentes, cada pessoa abre `http://IP-da-máquina-do-servidor:5173`.

### Trocar de backend = mudar só a URL

Em [frontend/src/config.js](frontend/src/config.js) fica a única URL do frontend: troque a porta `3001` (Node) por `8080` (Java).
Também dá para trocar sem editar nada: `VITE_API_URL=http://localhost:8080 npm run dev`.
O WebSocket é derivado dessa mesma URL (`/ws`).

## Banco de dados (adaptação das tabelas da especificação)

| Especificação | Aqui | Observação |
|---|---|---|
| Cliente (dados, login, senha) | `jogador` (id, nome, login único, senha) | senha guardada como hash SHA-256 |
| Serviço de TI (PK inteira autoincremento) | `partida` (id autoincremento, sala, rodadas, motivo, data_hora) | gravada pelo servidor ao fim de cada partida |
| Solicitação (2 chaves estrangeiras) | `resultado` (partida_id → partida, jogador_id → jogador, posição, pontos, encaixes, tentativas, vencedor) | uma linha por jogador em cada partida |

## Endpoints REST (iguais nos dois backends)

Toda resposta traz `status: "sucesso" | "erro"` e, em caso de erro, `mensagem`.

| Método e caminho | Entrada | Retorno |
|---|---|---|
| `POST /api/autenticacao` | `{ login, senha }` | `{ status, autenticado, token, jogador }` |
| `POST /api/troca-senha` | `{ login, senhaAtual, novaSenha }` | `{ status, mensagem? }` |
| `POST /api/jogadores` | `{ nome, login, senha }` | `{ status, mensagem? }` (erro se o login já existe) |
| `GET /api/jogadores/{login}/partidas` | login | `{ status, partidas[], mensagem? }` |

## WebSocket `/ws` (o servidor centraliza a partida)

| Navegador → servidor | Servidor → navegador |
|---|---|
| `autenticar {token}` | `autenticado`, `salas`, `sala` |
| `criarSala {rodadas}`, `entrarSala {codigo}`, `sairSala`, `iniciar` | `sala` (para quem está nela), `salas` (para todos) |
| `puxar`, `jogar {lado: 'I'\|'F'}` | `evento {evento: inicio\|puxou\|jogou\|vez\|fim\|sincronizar, dados, estado}` |
| | `erro {mensagem}` (ex.: "Agora é a vez de Ana.") |

O servidor recusa jogada fora da vez e só revela a peça no evento `jogou`, então nenhum navegador sabe qual peça foi puxada antes da hora.
Quem fecha a página no meio da partida pode voltar: basta entrar de novo, e o servidor reenvia a mesa (`sincronizar`).
Se alguém clica em "Sair da partida", ela acaba para todos e vale o placar até ali.

## Páginas (um componente React por página)

| Página | Componente | Endpoint |
|---|---|---|
| Login | `LoginPagina` | autenticação |
| Cadastro de jogador | `CadastroPagina` | cadastro de jogador |
| Troca de senha | `TrocaSenhaPagina` | troca de senha |
| Salas (antiga tela inicial) | `SalasPagina` | WebSocket |
| Partida | `JogoPagina` | WebSocket |
| Minhas partidas | `MinhasPartidasPagina` | consulta de partidas do jogador |

Componentes menores: `Peca`, `Ficha`, `Abertura`, `Campo`, `MensagemErro`, `Regras`, `BarraUsuario`, `ListaSalas`, `MembrosSala`, `Tabuleiro`, `PainelJogada`, `Placar`, `MonteLista`, `TabelaHistorico`, `DialogoFim`. O hook `useConexao` cuida da conexão WebSocket.

### Sem DOM
Todo o estado fica em Hooks (`useState`, `useEffect`, `useRef`, `useCallback`). Nenhum `getElementById`, `querySelector`, `addEventListener`, `classList` ou `confirm`.
As animações vêm de classes CSS ligadas ao estado e de `key`s que remontam elementos: peça entrando na fila, linha nova no histórico, pontos pulsando, peça saindo do monte ou voltando para ele.
O `<dialog>` virou um componente JSX.
A única referência à página é `document.getElementById('raiz')` em `main.jsx`, que é onde o React se monta.
