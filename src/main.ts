import './main.css';
import { loadLanguage } from './data/i18n';
import type { App } from './ui/context';
import { loadSettings } from './ui/settings';

declare global { interface Window { /** For tests and trying things in the browser console */ cbg: App } }
const { lang } = loadSettings(false);
document.documentElement.lang = lang;
await loadLanguage(lang);
// Only now: some modules prepare their texts while they load
const { startApp } = await import('./ui/app');
window.cbg = startApp(document.querySelector<HTMLElement>('#app')!);
