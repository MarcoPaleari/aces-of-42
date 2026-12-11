import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/mission-rules.js','utf8'),c);const R=c.MissionRules;
const base=()=>({turn:3,planes:[{id:'p',team:'player',alive:true},{id:'b1',team:'enemy',alive:false},{id:'escort',team:'enemy',alive:true}],groundUnits:[{id:'base',alive:true,hp:80,maxHp:100}],pendingReinforcements:[],currentObjective:{type:'protect_targets',targetId:'base',requiredIds:['b1']}});
test('protection target mission succeeds without eliminating escort',()=>assert.equal(R.outcome(base()),'victory'));
test('unarrived required aircraft cannot be counted as destroyed',()=>{let s=base();s.currentObjective.requiredIds.push('b2');s.pendingReinforcements=[{team:'enemy',fleet:[{id:'b2'}]}];assert.equal(R.outcome(s),null);});
test('destroyed structure causes defeat',()=>{let s=base();s.groundUnits[0].alive=false;assert.equal(R.outcome(s),'defeat');});
test('pending allied reinforcements prevent premature defeat',()=>{let s=base();s.planes[0].alive=false;s.currentObjective.requiredIds.push('b2');s.pendingReinforcements=[{team:'player',fleet:[{id:'p2'}]}];assert.equal(R.outcome(s),null);});
test('stars award success plus configured requirements',()=>{let s=base();assert.equal(R.stars(s,[{type:'structure_health',targetId:'base',minPercent:70},{type:'max_losses',max:0}]),3);assert.equal(R.stars(s,[{type:'max_turn',max:2},{type:'structure_health',targetId:'base',minPercent:90}]),1);});
test('cumulative star conditions require the previous condition',()=>{let s=base();assert.equal(R.stars(s,[{type:'max_turn',max:2},{type:'max_losses',max:0}],true),1);});

test('flight training completes at an air engagement after two full turns',()=>{
 const s=base();s.currentObjective={type:'engage_air',minTurns:2};s.turn=2;s.lastAirEngagementTurn=2;assert.equal(R.outcome(s),null);
 s.turn=3;assert.equal(R.outcome(s),null);s.lastAirEngagementTurn=3;assert.equal(R.outcome(s),'victory');
});
test('training does not become stuck if the last enemy is shot down early',()=>{
 const s=base();s.currentObjective={type:'engage_air',minTurns:2};s.planes.find(p=>p.id==='escort').alive=false;s.lastAirEngagementTurn=1;
 s.turn=1;assert.equal(R.outcome(s),null);s.turn=2;assert.equal(R.outcome(s),'victory');
});
