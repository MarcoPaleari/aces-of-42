import {loadContent} from '../scripts/content-loader.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('aircraft and abilities can be defined independently',()=>{
  const aircraft=loadContent().aircraft;
  const abilities=JSON.parse(readFileSync('content/abilities.json','utf8'));
  assert.ok(aircraft.spitfire);assert.ok(abilities['fighter.tight_turn']);
  assert.ok(aircraft.spitfire.abilityIds.includes('fighter.tight_turn'));
  assert.ok(!('abilities' in aircraft.spitfire));
});
test('aircraft stations retain their own configured values on either side',()=>{
  const {aircraft}=loadContent(),context={};vm.runInNewContext(readFileSync('src/weapons.js','utf8'),context);
  for(const plane of Object.values(aircraft))for(const team of ['player','enemy']){
    const effective=context.Weapons.effective(plane,team,null);
    assert.equal(effective.length,plane.weapons.length);
    for(let i=0;i<effective.length;i++){assert.equal(effective[i].range,plane.weapons[i].range);assert.equal(effective[i].airDamage,plane.weapons[i].airDamage);}
  }
});

test('all campaign Ju 88s, including reinforcements, use one balanced catalog entry',()=>{
 const aircraft=loadContent().aircraft;
 const missions=loadContent().campaign;
 const bombers=missions.flatMap(m=>[...m.enemyFleet,...(m.reinforcements||[]).filter(w=>w.team==='enemy').flatMap(w=>w.fleet)]).filter(p=>p.planeClass==='ju88');
 assert.ok(bombers.length>=6);assert.ok(bombers.every(p=>p.planeClass==='ju88'));
 assert.equal(aircraft.bomber_port,undefined);
 const bomber=aircraft.ju88;assert.equal(bomber.maxSpeed,180);
 assert.equal(bomber.weapons[1].range,145);assert.equal(bomber.weapons[1].halfAngle,Math.PI/2*.9);
});
