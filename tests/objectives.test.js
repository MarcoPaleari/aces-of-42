import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/mission-rules.js','utf8'),c);const R=c.MissionRules;
function state(type,targetAlive,enemiesAlive,playerAlive=true,pending=[]){return {planes:[{id:'p',team:'player',alive:playerAlive},{id:'e',team:'enemy',alive:enemiesAlive}],groundUnits:[{id:'target',alive:targetAlive}],currentObjective:{type,targetId:'target'},pendingReinforcements:pending};}
test('destroy-ground mission does not finish while target survives',()=>assert.equal(R.outcome(state('destroy_ground',true,false)),null));
test('destroying ground target wins even with enemy aircraft alive',()=>assert.equal(R.outcome(state('destroy_ground',false,true)),'victory'));
test('losing a protected ground target causes defeat',()=>assert.equal(R.outcome(state('protect_ground',false,true)),'defeat'));
test('eliminating enemy aircraft wins a standard mission',()=>assert.equal(R.outcome(state('eliminate_all',true,false)),'victory'));
test('enemy reinforcements prevent premature victory',()=>assert.equal(R.outcome(state('eliminate_all',true,false,true,[{team:'enemy',fleet:[{id:'r'}]}])),null));
test('a boss scheduled to arrive is not treated as destroyed',()=>assert.equal(R.outcome(state('assassinate_boss',true,true,true,[{team:'enemy',fleet:[{id:'target'}]}])),null));
