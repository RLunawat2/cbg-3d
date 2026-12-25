/** All Hindi texts, by their English pattern. tests/hindi.test.ts lists what is missing or no longer used. */
import type { Dictionary } from '../../i18n';
import explain from './explain.json';
import names from './names.json';
import texts from './texts.json';
import ui from './ui.json';

export const hindi: Dictionary = { ...explain, ...texts, ...names, ...ui };
