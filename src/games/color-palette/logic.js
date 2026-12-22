// A small, deterministic optical-density model. This is a game model,
// not a physical prediction for a particular brand of paint.
export const pigments = [
  {name:'レモン',rgb:[250,218,30]}, {name:'コーラル',rgb:[227,61,50]},
  {name:'ローズ',rgb:[225,44,126]}, {name:'バイオレット',rgb:[111,65,190]},
  {name:'ブルー',rgb:[39,91,221]}, {name:'シアン',rgb:[32,188,197]},
  {name:'グリーン',rgb:[48,163,95]}, {name:'ホワイト',rgb:[255,255,255]},
  {name:'チャコール',rgb:[30,29,38]}
];
export const emptyRecipe = () => pigments.map(()=>0);
export const total = recipe => recipe.reduce((a,b)=>a+b,0);
export function mix(recipe) {
  const n=total(recipe);
  if (!n) return null;
  return [0,1,2].map(channel=>Math.round(255*Math.exp(recipe.reduce((sum,weight,i)=>
    sum+weight*Math.log(Math.max(1,pigments[i].rgb[channel])/255),0)/n)));
}
export const hex = rgb => rgb ? '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('').toUpperCase() : '—';
function lab(rgb) {
  const [r,g,b]=rgb.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,
    1.9779984951*l-2.428592205*m+.4505937099*s,
    .0259040371*l+.7827717662*m-.808675766*s];
}
export function matchScore(target,guess) {
  if (!guess) return 0;
  const a=lab(target), b=lab(guess);
  const d=Math.hypot(...a.map((v,i)=>v-b[i]));
  return Math.round(Math.max(0,100-180*d)*10)/10;
}
// All targets are achievable with the displayed pigments.
export function makeTarget(round=1,random=Math.random) {
  const recipe=emptyRecipe();
  const pick=arr=>arr[Math.floor(random()*arr.length)];
  const choices=[0,1,2,3,4,5,6];
  for(let i=0;i<(round===1?2:3);i++) {
    const pigment=pick(choices);
    choices.splice(choices.indexOf(pigment),1);
    recipe[pigment]=1+Math.floor(random()*(round+1));
  }
  if(round===1||random()<.75) recipe[7]=1+Math.floor(random()*4);
  if(round===3&&random()<.4) recipe[8]=1;
  return {recipe,rgb:mix(recipe)};
}
export function half(recipe) {return recipe.map(v=>v/2);}
