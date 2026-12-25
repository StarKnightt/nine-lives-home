import { boot } from './shell.js';
import { Game } from './game.js';
import { song } from './music/songs.js';
import { install } from './credits.js';
import { big, drawDisplay, text, catWipe } from './ui.js';

window.__song = song; // for the tools
window.__ui = { big, drawDisplay, text, catWipe, song };
install(Game);
boot(new Game());
