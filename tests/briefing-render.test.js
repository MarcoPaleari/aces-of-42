import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('game and briefing renderer draw the image belonging to the selected model',()=>{
 const html=readFileSync('gioco.html','utf8'),start=html.indexOf('    function miniatureFor('),end=html.indexOf('    function drawPlanningOverlays()',start);
 const calls=[];const ctx=new Proxy({}, {get(){return ()=>{};},set(){return true;}});
 const image={src:'bf109.svg',width:90,height:90};
 const c={Math,ctx,PLANE_CLASSES:{bf109:{image}},state:{selectedPlaneId:null,inspectedEnemyId:null,camera:{zoom:1},propellerPhase:0,currentMissionData:{},phase:'planning'},getActiveAbilityObj:()=>null,TacticalPresentation:{drawConfiguredAircraft(context,spec){calls.push([context,spec]);return true;}}};
 vm.runInNewContext(html.slice(start,end)+';this.draw=drawBiplane;',c);
 c.draw({id:'captured',planeClass:'bf109',team:'player',isBriefing:true},0,0,0,true,ctx);
 assert.equal(calls[0][0],ctx);assert.equal(calls[0][1],image);
 const painted={src:'painted.webp',width:101,height:101};
 c.state.currentMissionData.aircraftImages={bf109:painted};
 c.draw({id:'captured',planeClass:'bf109',team:'enemy',isBriefing:true},0,0,0,true,ctx);
 assert.equal(calls[1][1],painted);
 c.state.currentMissionData={};
 c.draw({id:'captured',planeClass:'bf109',team:'enemy'},0,0,0,true,ctx);
 assert.equal(calls[2][1],image);
});
