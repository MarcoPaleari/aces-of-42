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

test('aircraft artwork follows the model identity even on the opposite team',()=>{
 const html=readFileSync('gioco.html','utf8'),start=html.indexOf('    function drawBiplane('),end=html.indexOf('    function drawPlanningOverlays()',start);
 const ctx=new Proxy({}, {get(){return ()=>{};},set(){return true;}}),styles=[];
 const c={Math,ctx,PLANE_CLASSES:{bf109:{renderClass:'fighter',visualSide:'enemy'}},state:{selectedPlaneId:null,inspectedEnemyId:null,camera:{zoom:1},propellerPhase:0,currentMissionData:{},phase:'planning'},getActiveAbilityObj:()=>null,TacticalPresentation:{drawChartAircraft(_ctx,_kind,style){styles.push(style);return true;}}};
 vm.runInNewContext(html.slice(start,end)+';this.draw=drawBiplane;',c);
 c.draw({id:'captured',planeClass:'bf109',team:'player',isBriefing:true},0,0,0,true,ctx);
 assert.deepEqual(styles,['enemy']);
});
