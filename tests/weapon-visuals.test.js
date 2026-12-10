import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const calls=[];
const labels=[];
const c={Math,ctx:{save(){},restore(){},fillText(t){labels.push(t)},set font(v){},set fillStyle(v){}},drawFiringCone:(...a)=>calls.push({type:'arc',args:a}),drawTurretRing:(...a)=>calls.push({type:'ring',args:a}),getPlaneStats:p=>p.stats,getActiveAbilityObj:p=>p.ability||null};
for(const file of ['src/weapons.js','src/weapon-visuals.js'])vm.runInNewContext(readFileSync(file,'utf8'),c);
test('draws the configured rotated arc and explicit 360 degree turret',()=>{
  calls.length=0;const plane={team:'player',stats:{weapons:[{id:'rear',position:{forward:0,right:0},angle:Math.PI,halfAngle:.5,range:100,airDamage:10,groundDamage:0},{id:'turret',position:{forward:0,right:0},angle:0,halfAngle:Math.PI,range:80,airDamage:4,groundDamage:0}]}};
  c.WeaponVisuals.draw(plane,{endX:10,endY:20,endAngle:Math.PI/2},true);
  assert.equal(calls.length,2);assert.equal(calls[0].type,'arc');assert.equal(calls[0].args[2],Math.PI*1.5);assert.equal(calls[1].type,'ring');
  assert.ok(labels.some(label=>label.includes('TORRETTA PREVISTA')&&!label.includes('80')));
});
test('does not draw a disabled primary weapon',()=>{
  calls.length=0;const plane={team:'player',ability:{noFire:true},stats:{weapons:[{id:'front',angle:0,halfAngle:.5,range:100,airDamage:10,groundDamage:0,abilityNoFire:true}]}};
  c.WeaponVisuals.draw(plane,{endX:0,endY:0,endAngle:0},true);assert.equal(calls.length,0);
});
test('shows distinct air and ground ranges when configured',()=>{
  calls.length=0;const plane={team:'player',stats:{weapons:[{id:'front',angle:0,halfAngle:.5,range:100,groundRange:60,airDamage:10,groundDamage:5}]}};
  c.WeaponVisuals.draw(plane,{endX:0,endY:0,endAngle:0},true);
  assert.deepEqual(calls.map(x=>x.args[3]),[100,60]);
});
