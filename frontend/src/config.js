/* =====================================================================
   ÚNICO PONTO QUE MUDA ENTRE OS BACKENDS
   Troque só a porta/endereço abaixo para usar o outro servidor:
     Node.js     -> porta 3001
     Spring Boot -> porta 8080
   Também dá para escolher sem editar: VITE_API_URL=http://host:8080 npm run dev
   ===================================================================== */
export const API_URL = import.meta.env.VITE_API_URL || `http://${location.hostname}:3001`;

/** O WebSocket fica no mesmo servidor, em /ws. */
export const WS_URL = API_URL.replace(/^http/, 'ws') + '/ws';
