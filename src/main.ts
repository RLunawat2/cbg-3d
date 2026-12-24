import './main.css';
import { startApp } from './ui/app';
import type { App } from './ui/context';

declare global { interface Window { /** For tests and trying things in the browser console */ cbg: App } }
window.cbg = startApp(document.querySelector<HTMLElement>('#app')!);
