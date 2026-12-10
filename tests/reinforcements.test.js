import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={}; vm.runInNewContext(readFileSync('src/reinforcements.js','utf8'),context);
const R=context.Reinforcements;
test('only releases waves due at the start of the requested turn',()=>{
  const pending=[{turn:2,team:'enemy'},{turn:4,team:'player'}];
  const result=R.takeDue(pending,2);
  assert.equal(result.due.length,1);assert.equal(result.due[0].team,'enemy');
  assert.equal(result.pending.length,1);assert.equal(result.pending[0].turn,4);
});
test('future enemy waves prevent premature elimination victory',()=>{
  assert.equal(R.hasEnemyWave([{team:'player'},{team:'enemy'}]),true);
  assert.equal(R.hasEnemyWave([{team:'player'}]),false);
});
