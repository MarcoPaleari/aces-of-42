import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compileGameData} from '../scripts/compile-game-data.js';

function input() {
  return {
    aircraft: {spitfire: {key:'spitfire', renderClass:'fighter', abilityIds:['turn'], image:'plane.png', maxHp:10, minSpeed:1, maxSpeed:2}},
    abilityCatalog: {turn:{id:'turn', cooldown:1}},
    missions: [{title:'Test', objective:{type:'eliminate_all', label:'Test'}, playerFleet:[{id:'p', planeClass:'spitfire'}], enemyFleet:[{id:'e', planeClass:'spitfire'}]}],
    reinforcementRules: {},
  };
}

test('game data compiles independently of the HTML template', () => {
  const data=input();
  const result=compileGameData(data);
  assert.deepEqual(result.runtimeClasses.spitfire.abilities, [data.abilityCatalog.turn]);
  assert.equal('abilityIds' in result.runtimeClasses.spitfire, false);
  assert.equal(result.missions, data.missions);
});

test('game data rejects references to unknown aircraft', () => {
  const data=input();
  data.missions[0].enemyFleet[0].planeClass='missing';
  assert.throws(() => compileGameData(data), /Aereo sconosciuto: missing/);
});
