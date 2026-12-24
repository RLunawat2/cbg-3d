import './main.css';
import { mountFlowDiagram } from './ui/flowDiagram';

const app = document.querySelector<HTMLElement>('#app')!;
app.innerHTML = `
  <header class="app-header">
    <h1>CBG Plant Explorer: how a compressed biogas plant works</h1>
    <p id="edu-label">Educational model. Not for design or safety use.</p>
  </header>
  <main class="app-main"></main>`;
mountFlowDiagram(app.querySelector<HTMLElement>('.app-main')!);
