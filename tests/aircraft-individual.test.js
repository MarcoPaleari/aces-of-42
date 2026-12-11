import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
test('each historical aircraft has independent data and unchanged combat characteristics',()=>{
 const {aircraft}=loadContent(),baseline=JSON.parse(readFileSync('tests/fixtures/aircraft-baseline.json','utf8'));
 for(const [id,expected] of Object.entries(baseline)){
  const p=aircraft[id];assert.ok(p,`missing ${id}`);assert.equal(p.key,id);
  for(const key of ['maxHp','minSpeed','maxSpeed','maxTurnAngle'])assert.deepEqual(p[key],expected[key],`${id}: ${key}`);
  const narrowed=expected.weapons.map(w=>({...w,halfAngle:w.halfAngle<Math.PI?w.halfAngle*.9:w.halfAngle}));assert.deepEqual(p.weapons,narrowed,`${id}: armi`);
  assert.ok(!('enemyStats' in p));assert.ok(!p.weapons.some(w=>'enemy' in w));
 }
});
test('campaign units and reinforcements reference actual models',()=>{
 const {campaign,aircraft}=loadContent();
 for(const m of campaign)for(const unit of [...m.playerFleet,...m.enemyFleet,...(m.reinforcements||[]).flatMap(w=>w.fleet)])assert.ok(aircraft[unit.planeClass],`${m.id}: ${unit.planeClass}`);
 const first=campaign.find(m=>m.id==='aurora-canale');assert.equal(first.playerFleet[0].planeClass,'spitfire');assert.equal(first.enemyFleet[0].planeClass,'bf109');
});
