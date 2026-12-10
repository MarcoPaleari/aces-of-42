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
test('previews only reinforcements arriving on the next turn',()=>{
  const waves=[{turn:2},{turn:3},{turn:4}];assert.deepEqual(Array.from(R.preview(waves,2),w=>w.turn),[3]);
});
test('legacy interior coordinates resolve to the nearest entry edge',()=>{
  assert.equal(R.edge({x:350,y:1100},2560,1920),'west');assert.equal(R.edge({x:2200,y:960},2560,1920),'east');
  const point=R.entry({x:2200,y:850},{dx:0,dy:120},2560,1920);
  assert.equal(point.x,2520);assert.equal(point.y,970);
});
test('explicit north and south entries stay inside the map with formation offsets',()=>{
  const north=R.entry({edge:'north',x:600,y:0},{dx:30,dy:100},2560,1920);
  const south=R.entry({edge:'south',x:600,y:1920},{dx:-30,dy:-100},2560,1920);
  assert.deepEqual({x:north.x,y:north.y},{x:630,y:40});assert.deepEqual({x:south.x,y:south.y},{x:570,y:1880});
});
test('entry requires an aircraft heading into the map',()=>{
  assert.equal(R.pointsInward('west',0),true);assert.equal(R.pointsInward('west',Math.PI),false);
  assert.equal(R.pointsInward('north',Math.PI/2),true);assert.equal(R.pointsInward('south',-Math.PI/2),true);
});
