import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
import vm from 'node:vm';
const c={};vm.runInNewContext(['src/reinforcements.js','src/perspective.js','src/mission-rules.js'].map(f=>readFileSync(f,'utf8')).join('\n'),c);
const missions=loadContent().campaign.filter(m=>['capitolo1-blitz','atto2-porto','atto3-squadriglia','atto4-ultimo-appello'].includes(m.id)||m.reinforcements?.some(w=>w.entryCondition));
test('Falco condizionale: finestra raggiungibile nei quattro finali e fallback Asse',()=>{
 const finals=missions.filter(m=>m.reinforcements?.some(w=>w.entryCondition));assert.equal(finals.length,4);
 for(const m of finals){const a=c.MissionPerspective.apply(m,'allied'),wave=a.reinforcements.find(w=>w.entryCondition),s={turn:3,currentMissionData:a,currentObjective:a.objective,planes:[{team:'player',alive:true,x:100,y:100},{team:'enemy',alive:true,x:100,y:100}],lastAirEngagementTurn:1};
  const actual=a.reinforcements.filter(w=>w===wave||w.turn>3);assert.equal(c.Reinforcements.takeDue(actual,3,s).due.includes(wave),true,m.id);
  assert.equal(c.Reinforcements.preview([wave],wave.turn-1,s).length,0);
  const axis=c.MissionPerspective.apply(m,'axis'),base=axis.reinforcements.find(w=>w.entryCondition),axisState={...s,currentMissionData:axis,currentObjective:axis.objective};
  assert.equal(c.Reinforcements.takeDue([base],base.turn-1,axisState).due.length,0);assert.equal(c.Reinforcements.takeDue([base],base.turn,axisState).due.length,1);
 }
});
test('niente ingresso all’inizio, con più contatti, vicino o insieme ad altra ondata',()=>{
 const w={turn:5,team:'enemy',x:2000,y:1000,entryCondition:{type:'isolated_ace',maxOtherEnemies:1}},s={currentMissionData:{front:'allied'},currentObjective:{},lastAirEngagementTurn:0,planes:[{team:'player',alive:true},{team:'enemy',alive:true,x:200,y:200}]};
 assert.equal(c.Reinforcements.takeDue([w],2,s).due.length,0);s.lastAirEngagementTurn=1;
 s.planes.push({team:'enemy',alive:true,x:500,y:500});assert.equal(c.Reinforcements.takeDue([w],3,s).due.length,0);s.planes.pop();
 s.planes[1].x=2000;s.planes[1].y=1000;assert.equal(c.Reinforcements.takeDue([w],3,s).due.length,0);s.planes[1].x=200;
 const other={turn:4,team:'enemy'};assert.equal(c.Reinforcements.takeDue([w,other],3,s).due.length,0);assert.equal(c.Reinforcements.takeDue([w],3,s).due.length,1);
});
test('il Falco ancora facoltativo non blocca la vittoria',()=>{const s={turn:3,currentMissionData:{front:'allied'},currentObjective:{type:'eliminate_all'},planes:[{team:'player',alive:true}],groundUnits:[],pendingReinforcements:[{team:'enemy',fleet:[{}],entryCondition:{type:'isolated_ace',maxOtherEnemies:1}}]};assert.equal(c.MissionRules.outcome(s),'victory');});
