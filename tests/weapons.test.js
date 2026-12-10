import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/weapons.js','utf8'),c);const W=c.Weapons;
const shooter=()=>({id:'s',team:'player',alive:true,x:0,y:0,angle:0});
const target=(id,x,y,team='enemy')=>({id,team,alive:true,x,y});
const gun=(id,changes={})=>({id,position:{forward:0,right:0},angle:0,halfAngle:Math.PI/4,range:100,airDamage:10,groundDamage:5,retarget:'when_invalid',allowFocus:true,...changes});
const clear=()=>true;
test('one station engages only one of two valid targets',()=>{
  const shots=W.select(shooter(),[gun('front')],[target('a',40,0),target('b',60,0)],[],clear);
  assert.equal(shots.length,1);assert.equal(shots[0].target.id,'a');
});
test('independent forward and rear stations can engage different targets',()=>{
  const shots=W.select(shooter(),[gun('front'),gun('rear',{angle:Math.PI})],[target('a',40,0),target('b',-40,0)],[],clear);
  assert.deepEqual(Array.from(shots,x=>x.target.id),['a','b']);
});
test('range, arc and terrain each exclude an otherwise valid target',()=>{
  const s=shooter(),w=gun('front');assert.equal(W.select(s,[w],[target('far',110,0),target('side',0,50)],[],clear).length,0);
  assert.equal(W.select(s,[w],[target('covered',40,0)],[],()=>false).length,0);
});
test('sector and station position rotate with the aircraft',()=>{
  const s=shooter();s.angle=Math.PI/2;const w=gun('front',{position:{forward:10,right:0}});
  const shots=W.select(s,[w],[target('north',0,50),target('east',40,0)],[],clear);
  assert.equal(shots[0].target.id,'north');assert.ok(Math.abs(shots[0].origin.y-10)<1e-8);
});
test('station keeps a valid target and retargets only if configured',()=>{
  const s=shooter(),a=target('a',50,0),b=target('b',60,0),w=gun('front');
  assert.equal(W.select(s,[w],[a,b],[],clear)[0].target.id,'a');b.x=20;
  assert.equal(W.select(s,[w],[a,b],[],clear)[0].target.id,'a');a.alive=false;
  assert.equal(W.select(s,[w],[a,b],[],clear)[0].target.id,'b');
  const locked=shooter(),never=gun('locked',{retarget:'never'});a.alive=true;W.select(locked,[never],[a,b],[],clear);b.alive=false;
  assert.equal(W.select(locked,[never],[a,b],[],clear).length,0);
});
test('a station may switch when its target leaves the sector or becomes obstructed',()=>{
  const s=shooter(),w=gun('front'),a=target('a',30,0),b=target('b',50,0);
  assert.equal(W.select(s,[w],[a,b],[],clear)[0].target.id,'a');
  a.y=80;assert.equal(W.select(s,[w],[a,b],[],clear)[0].target.id,'b');
  a.y=0;assert.equal(W.select(s,[w],[a,b],[],(x,y,tx)=>tx!==50)[0].target.id,'a');
});
test('stations may concentrate fire only when both permit it',()=>{
  let shots=W.select(shooter(),[gun('a'),gun('b')],[target('x',40,0)],[],clear);assert.equal(shots.length,2);
  shots=W.select(shooter(),[gun('a',{allowFocus:false}),gun('b')],[target('x',40,0)],[],clear);assert.equal(shots.length,1);
});
test('equally near targets are distributed between independent stations',()=>{
  const shots=W.select(shooter(),[gun('front'),gun('turret',{halfAngle:Math.PI})],[target('a',40,0),target('b',-40,0)],[],clear);
  assert.deepEqual(Array.from(shots,x=>x.target.id),['a','b']);
});
test('a station can choose ground targets with separate damage and range',()=>{
  const s=shooter(),w=gun('front',{groundRange:30});assert.equal(W.select(s,[w],[],[target('ground',40,0)],clear).length,0);
  const shot=W.select(s,[w],[],[target('ground',20,0)],clear)[0];assert.equal(shot.kind,'ground');assert.equal(shot.damage,5);
});
test('enemy overrides and bonus effects preserve independent turret behavior',()=>{
  const stats={weapons:[gun('front',{abilityCone:true,abilityDamage:true,abilityNoFire:true,enemy:{range:120,airDamage:12}}),gun('turret',{angle:0,halfAngle:Math.PI,abilityNoFire:false,abilityDamage:false})]};
  const [front,turret]=W.effective(stats,'enemy',{coneMult:.5,dmgMult:1.5,noFire:true});
  assert.equal(front.range,120);assert.equal(front.airDamage,18);assert.equal(front.halfAngle,Math.PI/8);assert.equal(front.disabled,true);
  assert.equal(turret.airDamage,10);assert.equal(turret.disabled,false);assert.equal(turret.halfAngle,Math.PI);
});
test('an old aircraft definition still provides one front group and an explicit circular turret',()=>{
  const [front,turret]=W.effective({gunHalfAngle:.4,gunRange:200,damagePerHit:3,groundDamageMult:2,turretRange:150,turretDamage:1},'player',null);
  assert.equal(front.airDamage,3);assert.equal(front.groundDamage,6);assert.equal(turret.halfAngle,Math.PI);assert.equal(turret.airDamage,1);
});
