import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const Bridges=runInNewContext(readFileSync('src/bridges.js','utf8')+'\nBridges',{structuredClone});
const Rules=runInNewContext(readFileSync('src/mission-rules.js','utf8')+'\nMissionRules');
const project=(g,f)=>{const x=Math.min(g.motion.x,g.x+g.motion.speed*f);return {x,y:g.y,arrived:x===g.motion.x,leg:0};};
function make(attackerTeam='enemy'){const move=(id,x,dest)=>({id,x,y:0,alive:true,motion:{x:dest,y:0,speed:10}});return {turn:1,currentObjective:{type:'bridges',attackerTeam,targetId:'column',bridgeIds:['west','east'],engineId:'loco',trainIds:['aa1','aa2'],limitTurn:21,routes:{west:{x:20,y:0,speed:10},east:{x:30,y:0,speed:10}}},planes:[],groundUnits:[move('column',0,10),{id:'west',alive:true},{id:'east',alive:true},move('loco',0,100),move('aa1',-5,95),move('aa2',-10,90)]};}
const unit=(s,id)=>s.groundUnits.find(g=>g.id===id);
test('scelta, deviazione prima del bivio e crollo dopo impegno',()=>{const s=make();Bridges.init(s);assert.equal(unit(s,'column').bridgeChoice,'west');assert.ok(Bridges.choose(s,'east'));unit(s,'east').alive=false;Bridges.step(s,1,project);assert.equal(unit(s,'column').bridgeCommitted,'west');assert.equal(Bridges.choose(s,'east'),false);assert.equal(Rules.outcome(s),null);unit(s,'west').alive=false;assert.equal(Rules.outcome(s),'defeat');});
test('arrivo, scadenza e perdita della colonna decidono entrambi i fronti',()=>{for(const t of ['player','enemy']){const s=make(t);Bridges.init(s);Bridges.step(s,1,project);Bridges.step(s,1,project);assert.equal(Rules.outcome(s),t==='enemy'?'victory':'defeat');const f=make(t);f.turn=21;assert.equal(Rules.outcome(f),t==='enemy'?'defeat':'victory');f.turn=1;unit(f,'column').alive=false;assert.equal(Rules.outcome(f),t==='enemy'?'defeat':'victory');}});
test('locomotiva distrutta arresta i vagoni senza disarmarli',()=>{const s=make();unit(s,'aa1').unitType='flak';unit(s,'aa1').range=300;Bridges.step(s,1,project);const before=unit(s,'aa1').x;unit(s,'loco').alive=false;Bridges.step(s,1,project);assert.equal(unit(s,'aa1').x,before);assert.equal(unit(s,'aa1').alive,true);assert.equal(unit(s,'aa1').range,300);});
