const LEVELS=[
{name:'やさしい',desc:'足し算・引き算',n:3,ops:['＋','−']},
{name:'ふつう',desc:'四則演算',n:4,ops:['＋','−','×','÷','(',')']},
{name:'むずかしい',desc:'平方根・累乗',n:4,ops:['＋','−','×','÷','(',')','√','^','²']},
{name:'エキスパート',desc:'階乗・立方根',n:4,ops:['＋','−','×','÷','(',')','√','^','²','!','∛']},
{name:'マスター',desc:'5つの数字・全記号',n:5,ops:['＋','−','×','÷','(',')','√','^','²','!','∛','abs(']}];
const calc=t=>{let i=0;const lim=v=>{if(!Number.isFinite(v)||Math.abs(v)>1e10)throw Error('range');return v};
 function atom(){let x=t[i++];if(x==='('||x==='abs('){let v=sum();if(t[i++]!==')')throw Error('paren');return x==='abs('?Math.abs(v):v}if(typeof x==='number'&&Number.isInteger(x)&&x>=1&&x<=9)return x;throw Error('token')}
 function post(){let v=atom();while(t[i]==='!'||t[i]==='²'){if(t[i++]==='²')v=lim(v*v);else{if(!Number.isInteger(v)||v<0||v>10)throw Error('factorial');let r=1;for(let j=2;j<=v;j++)r*=j;v=r}}return v}
 function pow(){let v=post();if(t[i]==='^'){i++;v=lim(v**unary())}return v}
 function unary(){if(t[i]==='√'){i++;return lim(Math.sqrt(unary()))}if(t[i]==='∛'){i++;return lim(Math.cbrt(unary()))}if(t[i]==='−'){i++;return -unary()}return pow()}
 function term(){let v=unary();while(t[i]==='×'||t[i]==='÷'){let o=t[i++],b=unary();v=lim(o==='×'?v*b:v/b)}return v}
 function sum(){let v=term();while(t[i]==='＋'||t[i]==='−'){let o=t[i++],b=term();v=lim(o==='＋'?v+b:v-b)}return v}
 try{let v=sum();return i===t.length?lim(v):null}catch{return null}};
const pick=a=>a[Math.floor(Math.random()*a.length)], digit=()=>1+Math.floor(Math.random()*9);
const shuffle=a=>{let b=a.slice();for(let i=b.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
function generate(level,previous=''){
 const cfg=LEVELS[level];for(let attempt=0;attempt<2000;attempt++){
 let nums=Array.from({length:cfg.n},digit), groups=nums.map(n=>[n]);
 if(level===0){let t=[nums[0],pick(['＋','−']),nums[1],pick(['＋','−']),nums[2]];let p=finish(t,level,previous);if(p)return p;continue}
 if(level>=2){
 let k=Math.floor(Math.random()*groups.length), opts=['√','²','^'];if(level>=3)opts.push('!','∛');if(level>=4)opts.push('abs(');
 let sp=pick(opts);
 if(sp==='^'){let j=(k+1)%groups.length;groups[k]=[pick([2,3,4,5]),'^',pick([2,3])];groups.splice(j,1)}
 else if(sp==='√')groups[k]=['√',pick([4,9])];
 else if(sp==='∛')groups[k]=['∛',8];
 else if(sp==='!')groups[k]=[pick([3,4,5]),'!'];
 else if(sp==='²')groups[k]=[pick([2,3,4,5]),'²'];
 else {let j=(k+1)%groups.length;let a=pick([1,2,3,4]),b=pick([5,6,7,8,9]);groups[k]=['abs(',a,'−',b,')'];groups.splice(j,1)}
 }
 groups=shuffle(groups);
 while(groups.length>1){let a=groups.shift(),b=groups.shift(),op=pick(['＋','−','×','÷']);let t=[...a,op,...b];if(groups.length)t=['(',...t,')'];groups.push(t);groups=shuffle(groups)}
 let t=groups[0];if(level===1&&!t.some(x=>x==='×'||x==='÷'))continue;
 let p=finish(t,level,previous);if(p)return p;
 }
 // Valid, randomly permuted fallback with a known witness.
 const fallback=[[2,'＋',3,'＋',4],[2,'×',3,'＋',4,'−',1],['√',9,'＋',2,'×',4,'−',3],[3,'!','＋',2,'×',4,'−',1],[3,'!','＋',2,'×',4,'＋',5,'−',1]][level];
 for(const n of shuffle([1,2,3,4,5,6,7,8,9])){
  const t=fallback.slice();const last=t.findLastIndex(x=>typeof x==='number');t[last]=n;
  const p=finish(t,level,previous);if(p)return p;
 }
 return finish(fallback,level,'');
}
function finish(tokens,level,previous){const n=tokens.filter(x=>typeof x==='number');let v=calc(tokens);if(n.length!==LEVELS[level].n||v===null||Math.abs(v-Math.round(v))>1e-9||v<2||v>99)return null;let target=Math.round(v),key=n.slice().sort((a,b)=>a-b).join(',')+':'+target;if(key===previous)return null;return{nums:shuffle(n),target,solution:tokens,key}}
export {LEVELS,calc,generate};
