import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={};vm.runInNewContext(readFileSync('src/tactics.js','utf8'),context);
const {formationScore}=context.TacticalAI;
test('considers every ready bonus and honors mission restrictions',()=>{
  const abilities=[{id:'overdrive'},{id:'tight_turn'},{id:'turbo'}];
  assert.deepEqual(Array.from(context.TacticalAI.abilityOptions(abilities,{overdrive:2},null,'fighter')),[null,'tight_turn','turbo']);
  assert.deepEqual(Array.from(context.TacticalAI.abilityOptions(abilities,{}, {fighter:['tight_turn']},'fighter')),[null,'tight_turn']);
});
test('uses firepower only when a clear shot exists and healing when damaged',()=>{
  const score=context.TacticalAI.abilityScore;
  const enemy={hp:40,maxHp:100};
  assert.ok(score({id:'repair',noFire:true},enemy,{shot:false,threat:false})>0);
  assert.ok(score({id:'overdrive',dmgMult:1.55},enemy,{shot:true,threat:false})>score({id:'overdrive',dmgMult:1.55},enemy,{shot:false,threat:false}));
});
const plan=(x,y)=>({endX:x,endY:y,endAngle:0});
test('discourages allied aircraft from selecting the same endpoint',()=>{
  const companion={alive:true,plan:plan(500,500)};
  assert.ok(formationScore(plan(505,500),[companion])<formationScore(plan(700,500),[companion]));
});
test('discourages ending close to the map edge',()=>{
  assert.ok(formationScore(plan(60,500),[])<formationScore(plan(500,500),[]));
});
test('discourages heading outward before the next turn',()=>{
  assert.ok(formationScore({...plan(2300,960),endAngle:Math.PI},[])>formationScore({...plan(2300,960),endAngle:0},[]));
});

test('repeated turns change prediction, reversing breaks the pattern and a new flight resets it',()=>{
  const ai=context.TacticalAI,mission={},stats={minSpeed:100,maxSpeed:250,maxTurnAngle:1};
  const track=(turn,angle,m=mission)=>ai.observe(m,turn,[{id:'p',x:turn*220,y:0,angle}]).tracks.get('p');
  track(1,3);
  const once=track(2,-3),twice=track(3,-2.7);
  assert.ok(once.drift>0&&twice.drift>once.drift);
  assert.equal(track(3,0),twice);
  const p={x:0,y:0,angle:0};
  assert.ok(ai.predict(p,stats,twice,0,1).y>ai.predict(p,stats,twice,0,.6).y);
  assert.ok(track(4,-3).drift<0);
  assert.equal(track(1,0,{}).drift,0);
});
test('fighters prefer crossing angles and avoid piling onto one target',()=>{
  const {supportScore}=context.TacticalAI,first={mark:'p1',bearing:0};
  const flank={mark:'p1',bearing:Math.PI/2};
  assert.ok(supportScore(flank,[first])>0);
  assert.ok(supportScore(first,[first])<0);
  assert.ok(supportScore(flank,[first,first])<0);
  assert.equal(supportScore({...flank,mark:'p2'},[first]),0);
});
