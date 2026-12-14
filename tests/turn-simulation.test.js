import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const simulation = vm.runInNewContext(readFileSync('src/turn-simulation.js','utf8') + '\nTurnSimulation');
function run(deltas) {
  const state = {planes:[{id:1,alive:true,team:'enemy',x:0,y:0,angle:0,hp:30,maxHp:100,plan:{p0:{x:0,y:0},p1:{x:0,y:0},p2:{x:0,y:0},p3:{x:60,y:0},boundaryHit:null}}],portIntelLeaked:false,portZones:[{x:30,y:0,radius:1}],particles:[]};
  const events=[], order=[], frames=[]; let seed=12345, progress=0;
  const deps={duration:2.2, cubicBezier:(a,b,c,d,t)=>({x:d.x*t,y:d.y*t}),cubicBezierTangent:()=>0,dist:(x,y,a,b)=>Math.hypot(x-a,y-b), random:()=>((seed=(seed*1664525+1013904223)>>>0)/2**32),emit:e=>events.push(e),worldStep:()=>order.push('world'),missileStep:()=>order.push('missile'),bombStep:()=>order.push('bomb'),combatStep:()=>order.push('combat'),afterStep:(_,s)=>frames.push(s)};
  for(const dt of deltas){const prev=Math.floor(progress*60); progress=Math.min(1,progress+dt/2.2); simulation.advance(state,prev,Math.floor(progress*60),deps);}
  return JSON.parse(JSON.stringify({state,events,order,frames}));
}
test('fixed steps produce identical state and events across frame rates',()=>{
  const slow=run(Array(11).fill(.2).concat([.001]));
  const fast=run(Array(220).fill(.01).concat([.001]));
  assert.deepEqual(fast,slow);
  assert.equal(slow.frames.length,60);
  assert.equal(slow.events.length,2);
  assert.deepEqual(slow.order.slice(0,10),['world','missile','bomb','world','missile','bomb','world','missile','bomb','combat']);
});
