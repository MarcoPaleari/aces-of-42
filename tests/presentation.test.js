import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={}; vm.runInNewContext(readFileSync('src/presentation.js','utf8'),context);
test('bonus presentation can be overridden without changing its mechanics',()=>{
  const ability={id:'tight_turn',shortLabel:'Virata'};
  const result=context.TacticalPresentation.abilityDisplay(ability,{tight_turn:{symbol:'V',label:'Stretta'}});
  assert.equal(result.symbol,'V');assert.equal(result.label,'Stretta');assert.equal(ability.shortLabel,'Virata');
});
test('fallback bonus presentation contains no emoji',()=>{
  const result=context.TacticalPresentation.abilityDisplay({id:'tight_turn',shortLabel:'Virata'},null);
  assert.equal(result.symbol,'VR');assert.equal(result.label,'Virata');
});
test('training mission introduces controls without active bonuses',()=>{
  const missions=JSON.parse(readFileSync('content/aurora.json','utf8'));
  assert.equal(missions[0].tutorial,true);assert.equal(missions[0].playerFleet.length,1);
  assert.deepEqual(missions[0].abilityLimits.fighter,[]);
});
