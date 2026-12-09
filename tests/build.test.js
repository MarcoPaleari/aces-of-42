import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

test('build produces a standalone game from the original and new mission data',async()=>{
  execFileSync(process.execPath,['scripts/build.js']);
  const html=await readFile('gioco.html','utf8');
  assert.match(html,/const CAMPAIGN_MISSIONS =/);
  assert.match(html,/Squadriglia Aurora/);
  assert.match(html,/function startTurnSimulation/);
  assert.match(html,/function drawBiplane/);
  const campaign=html.slice(html.indexOf('const CAMPAIGN_MISSIONS ='),html.indexOf('function generateProceduralMission'));
  assert.equal(campaign.includes('1. Scogliere di Dover'),false);
  assert.ok(html.includes("enemiesAlive.length === 0 && state.currentObjective.type !== 'destroy_ground'"));
  assert.ok(html.includes('id="musicControl"'));
  assert.ok(html.includes('header.safe-top { flex-wrap: wrap; }'));
});
