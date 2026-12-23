import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const perspective=runInNewContext(readFileSync('src/perspective.js','utf8')+'\nMissionPerspective');
const cases=[
 ['04-la-notte-del-blitz','e2',5,'bf109','bf109'],
 ['09-ultima-rotta','e5',9,'bf109','bf109'],
 ['14-risponde-la-squadriglia','a1',10,'bf109','fw190'],
 ['19-ultimo-appello','e5',5,'fw190','me262']
];
for(const [file,id,turn,base,ace] of cases){
 test(file+' isolates only the opposing German ace',()=>{
  const mission=read('content/missions/'+file+'.json');
  const waves=mission.reinforcements.filter(w=>w.entryCondition);
  assert.equal(waves.length,1);
  const wave=waves[0];
  assert.equal(wave.team,'enemy');assert.equal(wave.turn,turn);
  assert.equal(wave.entryCondition.type,'isolated_ace');
  assert.equal(wave.entryCondition.maxOtherEnemies,1);
  assert.equal(wave.fleet.length,1);assert.equal(wave.fleet[0].id,id);
  assert.equal(wave.fleet[0].planeClass,base);
  assert.equal(wave.fleet[0].enemyAce.name,'Falco Rosso');
  assert.ok(wave.entryRadio.call&&wave.entryRadio.text&&!/\d/.test(wave.entryRadio.text));
  const allied=perspective.apply(mission,'allied'),axis=perspective.apply(mission,'axis');
  const find=m=>m.reinforcements.flatMap(w=>w.fleet).find(p=>p.id===id);
  assert.equal(find(allied).planeClass,ace);
  assert.equal(find(axis).planeClass,base);
  assert.equal(find(axis).name,wave.fleet[0].name);
  assert.equal(axis.reinforcements.find(w=>w.fleet.some(p=>p.id===id)).team,'player');
  const raf=mission.playerFleet.concat(mission.reinforcements.filter(w=>w.team==='player').flatMap(w=>w.fleet)).find(p=>p.enemyAce?.name==='Asso RAF');
  assert.ok(raf);
  assert.equal(axis.enemyFleet.concat(axis.reinforcements.flatMap(w=>w.fleet)).find(p=>p.id===raf.id)?.name,'Asso RAF');
 });
}
