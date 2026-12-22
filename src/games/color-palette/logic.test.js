import test from 'node:test';
import assert from 'node:assert/strict';
import {pigments,emptyRecipe,mix,half,makeTarget,matchScore,hex,total} from './logic.js';
test('empty and pure pigments',()=>{assert.equal(mix(emptyRecipe()),null);pigments.forEach((p,i)=>{const r=emptyRecipe();r[i]=1;assert.deepEqual(mix(r),p.rgb);});});
test('halving preserves mixed color',()=>{const r=[1,2,0,3,1,0,0,4,0];assert.equal(total(half(r)),total(r)/2);assert.deepEqual(mix(r),mix(half(r)));});
test('scores and reachable targets',()=>{assert.equal(matchScore([50,50,50],[50,50,50]),100);assert.equal(matchScore([0,0,0],[255,255,255]),0);assert.equal(matchScore([50,50,50],null),0);for(let i=1;i<=3;i++)for(let j=0;j<50;j++){const t=makeTarget(i);assert.equal(matchScore(t.rgb,mix(t.recipe)),100);assert.match(hex(t.rgb),/^#[0-9A-F]{6}$/);}});
