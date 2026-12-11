import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/ability-state.js','utf8'),c);
const abilities=[{id:'overdrive',dmgMult:1.55,coneMult:.55},{id:'tight_turn',turnMult:1.38,speedMult:.65},{id:'looping',noFire:true}];
test('concentrated fire and a firing manoeuvre can be combined in either order',()=>{
 for(const sequence of [[abilities[0],abilities[1]],[abilities[1],abilities[0]]]){
  const p={};for(const ability of sequence)assert.equal(c.AbilityState.toggle(p,ability,abilities),true);
  const effect=c.AbilityState.combined(p,abilities);assert.equal(effect.dmgMult,1.55);assert.equal(effect.coneMult,.55);assert.equal(effect.turnMult,1.38);
  c.AbilityState.toggle(p,abilities[0],abilities);assert.equal(p.fireAbilityId,null);assert.equal(p.activeAbilityId,'tight_turn');
 }
});
test('a no-fire manoeuvre cannot be combined with concentrated fire',()=>{
 const p={};c.AbilityState.toggle(p,abilities[0],abilities);assert.equal(c.AbilityState.toggle(p,abilities[2],abilities),false);
 c.AbilityState.toggle(p,abilities[0],abilities);c.AbilityState.toggle(p,abilities[2],abilities);assert.equal(c.AbilityState.toggle(p,abilities[0],abilities),false);
});
