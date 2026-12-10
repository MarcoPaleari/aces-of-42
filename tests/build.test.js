import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('build produces a standalone game from the original and new mission data',async()=>{
  const html=await readFile('gioco.html','utf8');
  assert.match(html,/const CAMPAIGN_MISSIONS =/);
  assert.match(html,/Pattuglia sul Canale/);
  assert.match(html,/id="chapterOneArt"/);
  assert.match(html,/function startTurnSimulation/);
  assert.match(html,/function drawBiplane/);
  const campaign=html.slice(html.indexOf('const CAMPAIGN_MISSIONS ='),html.indexOf('function generateProceduralMission'));
  assert.equal(campaign.includes('1. Scogliere di Dover'),false);
  assert.ok(html.includes('function finishTurnSimulation() { MissionRuntime.finish(); }'));
  assert.ok(html.includes('id="musicControl"'));
  assert.ok(html.includes('header.safe-top { flex-wrap: wrap; }'));
});
