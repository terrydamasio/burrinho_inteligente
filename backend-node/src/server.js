/* Backend Node.js do Burrinho Inteligente online.
   REST em /api/*  e  WebSocket em /ws  na mesma porta (padrão 3001). */
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { rotas } from './rest.js';
import { iniciarWebSocket } from './salas.js';

const app = express();
app.use(cors());
app.use(express.json());
app.get('/', (_req, res) => res.json({ status: 'sucesso', servidor: 'node', mensagem: 'Burrinho Inteligente online' }));
app.use('/api', rotas);
app.use((err, _req, res, _next) => res.status(400).json({ status: 'erro', mensagem: 'Requisição inválida.' }));

const servidor = createServer(app);
iniciarWebSocket(servidor);

const porta = Number(process.env.PORT) || 3001;
servidor.listen(porta, () => console.log(`Backend Node ouvindo em http://localhost:${porta} (REST /api, WebSocket /ws)`));
