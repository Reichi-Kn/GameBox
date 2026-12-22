export const symbols=['◆','●','▲','✦','■','✚'];
export function makeDeck(random=Math.random){const deck=[...symbols,...symbols];for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;}
export function scoreFor(moves){return Math.max(0,1200-(Math.max(6,moves)-6)*60);}
