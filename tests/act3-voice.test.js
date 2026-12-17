import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {loadContent} from '../scripts/content-loader.js';
const campaign=loadContent().campaign, m=campaign.find(m=>m.id==='atto3-voce'), c={};
for(const f of ['src/perspective.js','src/mission-rules.js'])vm.runInNewContext(readFileSync(f,'utf8'),c);
function state(front){const x=c.MissionPerspective.apply(m,front);return {currentObjective:x.objective,planes:[...x.playerFleet.map(p=>({...p,team:'player',alive:true})),...x.enemyFleet.map(p=>({...p,team:'enemy',alive:true}))],groundUnits:[],pendingReinforcements:[],turn:1};}
test('III-1 follows II-5 and starts from both fronts',()=>{assert.equal(campaign[campaign.indexOf(m)-1].id,'atto2-fuga');assert.equal(m.objective.runnerIds.length,2);assert.equal(m.objective.pursuerIds.length,5);for(const front of ['allied','axis'])assert.equal(c.MissionRules.outcome(state(front)),null);});
test('both arrivals count, losing the first before the second arrives is fatal',()=>{
  for(const front of ['allied','axis']){
    const s=state(front),r=s.planes.filter(p=>s.currentObjective.runnerIds.includes(p.id));
    const win=front==='allied'?'victory':'defeat',lose=front==='allied'?'defeat':'victory';
    r[0].reachedRendezvous=true;
    assert.equal(c.MissionRules.outcome(s),null);
    r[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),lose);
    r[0].alive=true;r[1].reachedRendezvous=true;
    assert.equal(c.MissionRules.outcome(s),win);
    r[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),lose);
  }
});
