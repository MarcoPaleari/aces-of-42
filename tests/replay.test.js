import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const replay = vm.runInNewContext(readFileSync('src/replay.js','utf8') + '\nTurnReplay');
test('visual frames are independent and rendering always restores the live state', () => {
  const state = {phase:'planning', planes:[{id:'p',x:1,plan:{x:99},abilityCooldowns:{a:2}}], groundUnits:[{hp:5}], particles:[], clouds:[], screenShake:1};
  const frame = replay.capture(state);
  assert.equal(frame.planes[0].plan, undefined);
  state.planes[0].x = 8; state.groundUnits[0].hp = 3;
  const planes = state.planes, ground = state.groundUnits;
  assert.throws(() => replay.render(state, frame, () => {
    assert.equal(state.phase, 'simulating'); assert.equal(state.planes[0].x, 1); assert.equal(state.groundUnits[0].hp, 5);
    throw Error('draw');
  }), /draw/);
  assert.equal(state.phase, 'planning'); assert.equal(state.planes, planes); assert.equal(state.groundUnits, ground); assert.equal(state.planes[0].x, 8);
});
