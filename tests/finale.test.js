import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=f=>readFileSync(f,'utf8');
function setup(runner='player'){
 const o={type:'finale',runnerTeam:runner,bomberIds:['b1','b2','b3','b4'],missingIds:['m1','m2','m3'],corridorIds:['f1','f2'],interceptIds:['e1','e2'],required:3,limitTurn:30,exit:{x:200,y:200,radius:20}};
 const state={currentObjective:o,currentMissionData:{id:'final',front:runner==='player'?'allied':'axis',stars:[{type:'finale_missing',min:2}]},turn:10,phase:'simulating',planes:[...o.bomberIds.map(id=>({id,name:id,team:runner,alive:true})),...o.interceptIds.map(id=>({id,name:id,team:runner==='player'?'enemy':'player',alive:true})),{id:'pilot',name:'Pilota',team:'player',alive:true}],groundUnits:o.corridorIds.map(id=>({id,alive:true})),pendingReinforcements:[{turn:18,team:runner,fleet:o.missingIds.map(id=>({id}))}],camera:{zoom:1}};
 const nodes={},saved={},el=id=>nodes[id]??={hidden:false,textContent:'',innerHTML:'',value:'allied',setAttribute(){},focus(){},classList:{add(){},remove(){},contains(){return false}},addEventListener(k,f){this[k]=f;}};
 const c={state,document:{getElementById:el},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},CAMPAIGN_MISSIONS:[{id:'school'},{id:'final'}],CHAPTERS:[],showGameOverModal(){},updateHUD(){},deployReinforcements:()=>false,planEnemyTurns(){},showToast(){},getPlaneStats:()=>({minSpeed:1,maxSpeed:1}),computeFlightPlan:()=>({}),Math,MAP_WIDTH:2560,MAP_HEIGHT:1920};
 vm.runInNewContext(['src/finale.js','src/mission-rules.js','src/reinforcements.js','src/mission-runtime.js'].map(source).join('\n'),c);c.MissionRuntime.connect();return {c,state,el,saved};
}
for(const runner of ['player','enemy'])test('corridoio e rientro decidono il finale da '+runner,()=>{
 const {c,state}=setup(runner);assert.equal(c.MissionRules.outcome(state),null);
 for(const p of state.planes.filter(p=>p.id.startsWith('b')).slice(0,3)){p.alive=false;p.escaped=true;}
 assert.equal(c.MissionRules.outcome(state),null);state.groundUnits.forEach(g=>g.alive=false);
 assert.equal(c.MissionRules.outcome(state),runner==='player'?'victory':'defeat');
});
test('la scelta di proseguire conserva la vittoria, aggiorna stelle e appello',()=>{
 const {c,state,el}=setup();state.groundUnits.forEach(g=>g.alive=false);
 for(const p of state.planes.filter(p=>p.id.startsWith('b')).slice(0,3)){p.alive=false;p.escaped=true;}
 c.MissionRuntime.finish();assert.equal(state.phase,'victory_choice');assert.equal(el('finishFinale').hidden,false);
 el('continueVictory').click();assert.equal(state.finaleOptional,true);assert.equal(state.turn,11);
 state.pendingReinforcements=[];state.planes.push({id:'m1',name:'Disperso 1',team:'player',alive:false,escaped:true},{id:'m2',name:'Disperso 2',team:'player',alive:false,escaped:true},{id:'m3',name:'Disperso 3',team:'player',alive:false});
 c.MissionRuntime.finish();assert.equal(el('radioModal').hidden,false);assert.match(el('radioMessage').textContent,/Disperso 1 · RIENTRATO/);assert.match(el('radioMessage').textContent,/Disperso 3 · PERDUTO/);
 el('radioContinue').click();assert.equal(state.phase,'gameover');assert.equal(state.victoryStars,2);assert.match(el('gameOverDesc').textContent,/2 su 3/);
});
test('la chiusura immediata non descrive gli aerei vivi come rientrati',()=>{
 const {c,state,el}=setup();state.groundUnits.forEach(g=>g.alive=false);for(const p of state.planes.filter(p=>p.id.startsWith('b')).slice(0,3)){p.alive=false;p.escaped=true;}
 c.MissionRuntime.finish();el('finishFinale').click();assert.match(el('radioMessage').textContent,/Pilota · IN VOLO/);el('radioContinue').click();assert.equal(state.phase,'gameover');
});
