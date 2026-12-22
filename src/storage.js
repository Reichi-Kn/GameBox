const KEY='gamebox:v1';
export const emptyState=()=>({favorites:[],history:[],best:{},theme:'light'});
export function readState(storage=globalThis.localStorage){try{const data=JSON.parse(storage.getItem(KEY));return {...emptyState(),...data,favorites:Array.isArray(data?.favorites)?data.favorites:[],history:Array.isArray(data?.history)?data.history:[],best:data?.best&&typeof data.best==='object'?data.best:{}};}catch{return emptyState();}}
export function saveState(state,storage=globalThis.localStorage){try{storage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
export function recordResult(state,id,score,summary=''){if(!Number.isFinite(score)||score<0)return state;return {...state,best:{...state.best,[id]:Math.max(state.best[id]??0,score)},history:[{id,score,summary,at:new Date().toISOString()},...state.history].slice(0,100)};}
