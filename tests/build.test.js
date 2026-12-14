import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('build produces a standalone game from the project templates and mission data',async()=>{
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

test('map artwork is clipped before its frame is drawn',async()=>{
 const html=await readFile('gioco.html','utf8');
 const start=html.indexOf('function drawCartographicMap()'),end=html.indexOf('function drawTerrainLayout()',start),map=html.slice(start,end);
 assert.ok(map.indexOf('ctx.clip()')<map.indexOf('TacticalPresentation.drawMapImage('));
 assert.equal(map.match(/TacticalPresentation\.drawMapImage\(/g)?.length,1);
 assert.ok(map.includes('ctx.strokeRect(0, 0, MAP_WIDTH, MAP_HEIGHT)'));
 assert.match(map,/ctx\.rect\(0, 0, MAP_WIDTH, MAP_HEIGHT\);\s*ctx\.clip\(\)/);
 assert.ok(map.indexOf('ctx.restore(); // fine ritaglio carta')<map.indexOf('// Cornice cartografica perimetrale'));
});

test('built game connects enemy planning to the coordinated team planner',async()=>{
 const html=await readFile('gioco.html','utf8');
 assert.match(html,/function planEnemyTurns\(\) \{ planEnemyTurnsTeam\(\); \}/);
 assert.match(html,/TacticalAI\.searchTeam\(/);
 assert.match(html,/TacticalAI\.formationScore\(option\.plan,companions/);
});
