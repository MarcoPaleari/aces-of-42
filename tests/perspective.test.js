import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/perspective.js','utf8'),c);
test('changing front swaps control but preserves positions and events',()=>{
 const base={id:'m',playerFleet:[{id:'p',dx:-50,dy:80,angle:1}],enemyFleet:[{id:'e',dx:100,dy:-70,angle:2}],groundUnits:[{id:'base',team:'player',x:10,y:30}],reinforcements:[{team:'enemy',turn:5,fleet:[{id:'e2'}]}],objective:{type:'scenario',attackerTeam:'enemy'},axisBriefing:{label:'Attacca'}};
 const m=c.MissionPerspective.apply(base,'axis');assert.equal(m.playerFleet[0].id,'e');assert.equal(m.playerFleet[0].dx,100);assert.equal(m.enemyFleet[0].id,'p');assert.equal(m.groundUnits[0].team,'enemy');assert.equal(m.reinforcements[0].team,'player');assert.equal(m.reinforcements[0].turn,5);assert.equal(m.objective.attackerTeam,'player');assert.equal(m.objective.label,'Attacca');assert.equal(base.playerFleet[0].id,'p');
});
