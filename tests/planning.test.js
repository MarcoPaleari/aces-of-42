import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync('src/planning.js','utf8');
const context={}; vm.runInNewContext(code,context);
const {pickPlanningTarget,availablePlayerAbilities}=context.PlanningControls;
const p=(id,x,y,ex,ey)=>({id,x,y,alive:true,team:'player',planeClass:'fighter',plan:{endX:ex,endY:ey}});
test('selects the nearest aircraft instead of the first matching aircraft',()=>{
  const planes=[p('a',100,100,300,100),p('b',130,100,330,100)];
  assert.equal(pickPlanningTarget(planes,127,100,1).plane.id,'b');
});
test('an aircraft takes precedence over a nearby route handle',()=>{
  const planes=[p('a',0,0,125,100),p('b',130,100,300,100)];
  assert.equal(pickPlanningTarget(planes,130,100,1).plane.id,'b');
  assert.equal(pickPlanningTarget(planes,130,100,1).type,'plane');
});
test('mission limits abilities without affecting other classes',()=>{
  const abilities=[{id:'one'},{id:'two'}];
  assert.equal(availablePlayerAbilities('fighter',abilities,{fighter:['two']})[0].id,'two');
  assert.equal(availablePlayerAbilities('bomber',abilities,{fighter:['two']}).length,2);
});
