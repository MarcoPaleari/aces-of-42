import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const campaign=JSON.parse(readFileSync('content/aurora.json','utf8'));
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
