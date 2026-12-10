import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('aircraft renderer can draw the game silhouette into a briefing canvas',()=>{
  const html=readFileSync('gioco.html','utf8'),start=html.indexOf('    function drawBiplane('),end=html.indexOf('    function drawPlanningOverlays()',start);
  assert.ok(start>=0&&end>start);
  const calls=[];
  const makeContext=label=>new Proxy({}, {get(target,key){if(key in target)return target[key];return (...args)=>calls.push({label,key,args});},set(target,key,value){target[key]=value;return true;}});
  const c={Math,ctx:makeContext('game'),PLANE_CLASSES:{fighter:{renderClass:'fighter'}},state:{selectedPlaneId:null,inspectedEnemyId:null,camera:{zoom:1},propellerPhase:0,currentMissionData:{aircraftStyle:'chart'},phase:'planning'},getActiveAbilityObj:()=>null,TacticalPresentation:{drawAircraftSprite:()=>false}};
  vm.runInNewContext(html.slice(start,end)+';this.draw=drawBiplane;',c);
  c.draw({id:'preview',planeClass:'fighter',team:'enemy',isBriefing:true},65,60,-Math.PI/2,true,makeContext('briefing'));
  assert.ok(calls.some(call=>call.label==='briefing'&&call.key==='fill'));
  assert.ok(calls.every(call=>call.label!=='game'));
});
