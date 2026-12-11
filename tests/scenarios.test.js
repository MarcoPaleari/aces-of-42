import {loadContent} from '../scripts/content-loader.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const campaign=loadContent().campaign;
const trials=JSON.parse(readFileSync('content/scenari-prova.json','utf8'));
test('laboratory scenarios cover all five reference situations',()=>{
  assert.equal(trials.length,5);
  assert.ok(trials.some(m=>m.id==='test-citta'&&m.objective.requiredIds.includes('b2')&&m.reinforcements.some(w=>w.fleet.some(p=>p.id==='b2'))));
  assert.ok(trials.some(m=>m.reinforcements?.some(w=>w.team==='player')));
  assert.ok(trials.some(m=>m.id==='test-missili'&&m.missileLoadout.p1>0&&m.missileLoadout.e1>0));
});
test('experimental missiles are not included in the initial campaign',()=>{
  assert.ok(campaign.every(m=>!m.missileSystem&&!m.missileLoadout));
});
test('port bombers are slower and have weaker, shorter-range defenses than fighters',()=>{
  const aircraft=loadContent().aircraft;
  const port=campaign.find(m=>m.title.includes('porto tra i rilievi'));
  const bomber=aircraft[port.enemyFleet.find(p=>p.id==='b1').planeClass];
  assert.ok(bomber.maxSpeed < aircraft.spitfire.maxSpeed*.7);
  assert.ok(bomber.weapons.every(w=>w.range<aircraft.spitfire.weapons[0].range));
  assert.ok(bomber.weapons.every(w=>w.airDamage<aircraft.spitfire.weapons[0].airDamage));
  assert.ok(bomber.weapons[1].halfAngle<Math.PI);
});

test('the first act adds a larger interception and retains the Blitz as finale',()=>{
 const interception=campaign.find(m=>m.id==='capitolo1-corridoio'),blitz=campaign.find(m=>m.id==='capitolo1-blitz');
 assert.equal(interception.playerFleet.length,3);assert.equal(interception.enemyFleet.length,5);
 assert.equal(blitz.playerFleet.length,3);assert.equal(blitz.enemyFleet.length,4);
 assert.ok(blitz.objective.requiredIds.includes('b5'));assert.equal(campaign.indexOf(blitz),campaign.indexOf(interception)+1);
});
