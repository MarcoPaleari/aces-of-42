import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('aircraft and abilities can be defined independently',()=>{
  const aircraft=JSON.parse(readFileSync('content/aircraft.json','utf8'));
  const abilities=JSON.parse(readFileSync('content/abilities.json','utf8'));
  assert.ok(aircraft.fighter);assert.ok(abilities['fighter.tight_turn']);
  assert.ok(aircraft.fighter.abilityIds.includes('fighter.tight_turn'));
  assert.ok(!('abilities' in aircraft.fighter));
});
