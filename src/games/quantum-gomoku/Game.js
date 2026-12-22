import {mountEmbeddedGame} from '../embedded.js';
export function mount(root, context) {
  return mountEmbeddedGame(root, context, {url:new URL('./index.html',import.meta.url),title:'量子五目並べ'});
}
