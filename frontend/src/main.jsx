import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './css/base.css';
import './css/inicio.css';
import './css/jogo.css';
import './css/online.css';

// Único ponto em que o React precisa de um elemento da página: a raiz onde ele se monta.
createRoot(document.getElementById('raiz')).render(<App />);
