import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/missiles.js','utf8'),c);const M=c.Missiles;
const config={speed:100,maxTurnRate:1,maxLifetime:5,maxDistance:400,damage:30,hitRadius:5,lostTarget:'self_destruct'};
const target={id:'t',alive:true,x:1000,y:0};
const missile=()=>M.create({x:0,y:0,angle:0,team:'player'},target,config);
test('turn rate bounds heading correction',()=>{let m=missile();M.step(m,{...target,x:0,y:100},0.1);assert.ok(Math.abs(m.angle-0.1)<1e-8);});
test('expires at the first of independent range and lifetime limits',()=>{let m=missile();M.step(m,target,5);assert.equal(m.alive,false);assert.equal(m.reason,'range');assert.equal(m.distance,400);m=M.create({x:0,y:0,angle:0},target,{...config,maxLifetime:1,maxDistance:400});M.step(m,target,2);assert.equal(m.reason,'lifetime');assert.equal(m.distance,100);});
test('hits a target crossed between simulation samples',()=>{let m=missile();let hit=M.step(m,{...target,x:50,y:0},1);assert.equal(hit,true);assert.equal(m.reason,'hit');});
test('target loss follows the configured behavior',()=>{let m=missile();M.step(m,null,0.1);assert.equal(m.reason,'lost');m=M.create({x:0,y:0,angle:0},target,{...config,lostTarget:'straight'});M.step(m,null,0.1);assert.equal(m.alive,true);assert.equal(m.x,10);});
test('unreachable target can trigger configurable self destruction',()=>{const m=M.create({x:0,y:0,angle:0},target,{...config,unreachable:'self_destruct'});M.step(m,target,.1);assert.equal(m.reason,'unreachable');});
test('a lateral evasive manoeuvre can defeat a limited-turn missile',()=>{
  const run=velocity=>{const t={id:'t',alive:true,x:200,y:0};const m=M.create({x:0,y:0,angle:0},t,{...config,speed:180,maxTurnRate:.7,maxLifetime:4,maxDistance:720,hitRadius:8});for(let n=0;n<40&&m.alive;n++){t.y=velocity*n*.1;M.step(m,t,.1);}return m.reason;};
  assert.equal(run(0),'hit');assert.equal(run(80),'range');
});
