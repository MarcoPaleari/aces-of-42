import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={};
vm.runInNewContext(readFileSync('src/terrain.js','utf8'),context);
const {contact}=context.TerrainCollision;
const square=[{x:4,y:4},{x:6,y:4},{x:6,y:6},{x:4,y:6}];
const line=(x,y,x2,y2)=>({p0:{x,y},p1:{x:x+(x2-x)/3,y:y+(y2-y)/3},p2:{x:x+2*(x2-x)/3,y:y+2*(y2-y)/3},p3:{x:x2,y:y2}});
test('finds the first entry into the peak even when the end is beyond it',()=>{
  const hit=contact(line(0,5,10,5),[{name:'Monte',peakPoly:square}]);
  assert.ok(Math.abs(hit.t-0.4)<1e-6); assert.equal(hit.island.name,'Monte');
});
test('allows routes beside the peak and on the low ground',()=>{
  assert.equal(contact(line(0,3,10,3),[{peakPoly:square}]),null);
});
test('detects a curved route crossing a peak when its straight chord misses',()=>{
  const plan={p0:{x:0,y:0},p1:{x:0,y:7},p2:{x:10,y:7},p3:{x:10,y:0}};
  assert.ok(contact(plan,[{peakPoly:square}]));
  assert.equal(contact(line(0,0,10,0),[{peakPoly:square}]),null);
});
test('detects an aircraft starting within the peak',()=>{
  assert.equal(contact(line(5,5,10,5),[{peakPoly:square}]).t,0);
});
test('selects the first peak on a route regardless of list order',()=>{
  const second=square.map(p=>({x:p.x+4,y:p.y}));
  assert.ok(Math.abs(contact(line(0,5,12,5),[{peakPoly:second},{peakPoly:square}]).t-1/3)<1e-6);
});
