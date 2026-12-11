import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
test('each historical aircraft has independent valid combat data',()=>{
 const {aircraft}=loadContent(),baseline=JSON.parse(readFileSync('tests/fixtures/aircraft-baseline.json','utf8'));
 for(const id of Object.keys(baseline)){
  const p=aircraft[id];assert.ok(p,`missing ${id}`);assert.equal(p.key,id);
  for(const key of ['maxHp','minSpeed','maxSpeed','maxTurnAngle'])assert.ok(p[key]>0,`${id}: ${key}`);
  assert.ok(p.maxSpeed>=p.minSpeed);assert.ok(p.weapons.length>0);
  assert.ok(!('enemyStats' in p));assert.ok(!p.weapons.some(w=>'enemy' in w));
 }
 assert.ok(aircraft.bf109.maxSpeed>aircraft.spitfire.maxSpeed*1.1);
 assert.ok(aircraft.bf109.damagePerHit>aircraft.spitfire.damagePerHit);
 assert.ok(aircraft.p40.maxHp>aircraft.spitfire.maxHp);assert.ok(aircraft.p40.damagePerHit>aircraft.spitfire.damagePerHit);
});
test('campaign units and reinforcements reference actual models',()=>{
 const {campaign,aircraft}=loadContent();
 for(const m of campaign)for(const unit of [...m.playerFleet,...m.enemyFleet,...(m.reinforcements||[]).flatMap(w=>w.fleet)])assert.ok(aircraft[unit.planeClass],`${m.id}: ${unit.planeClass}`);
 const first=campaign.find(m=>m.id==='aurora-canale');assert.equal(first.playerFleet[0].planeClass,'spitfire');assert.equal(first.enemyFleet[0].planeClass,'bf109');
});
