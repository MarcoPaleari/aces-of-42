import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync('src/mission-runtime.js','utf8');
function setup(){
  const saved={},nodes={};
  const element=id=>nodes[id]??=( {hidden:false,textContent:'',value:'0',classList:{add(){},remove(){}},addEventListener(k,f){this[k]=f;}} );
  const state={phase:'simulating',turn:1,planes:[{id:'p',team:'player',alive:true},{id:'e',team:'enemy',alive:true}],pendingReinforcements:[],currentMissionData:{id:'test',stars:[]},camera:{zoom:1}};
  const c={state,document:{getElementById:element},localStorage:{getItem:k=>saved[k]||null,setItem:(k,v)=>saved[k]=v},MissionRules:{outcome:()=> 'victory',stars:()=>2},showGameOverModal(){},updateHUD(){},populateMissionDropdown(){},deployReinforcements:()=>false,planEnemyTurns(){},showToast(){},getPlaneStats:()=>({minSpeed:1,maxSpeed:1}),computeFlightPlan:()=>({}),Math};
  c.MAP_WIDTH=2560;c.MAP_HEIGHT=1920;
  vm.runInNewContext(readFileSync('src/reinforcements.js','utf8'),c);
  vm.runInNewContext(code,c);c.MissionRuntime.connect();return {c,state,saved,element};
}
test('victory freezes stars and survives later loss of every ally',()=>{
  const {c,state,saved,element}=setup();c.MissionRuntime.finish();assert.equal(state.phase,'victory_choice');assert.equal(state.victoryStars,2);assert.equal(JSON.parse(saved['aces.missionStars.v1']).test,2);
  element('continueVictory').click();state.planes[0].alive=false;state.phase='simulating';c.MissionRuntime.finish();
  assert.equal(state.phase,'gameover');assert.equal(state.victoryStars,2);assert.equal(element('gameOverTitle').textContent,'Vittoria confermata');
});
test('previews each reinforcement only in the preceding turn at its actual entry position',()=>{
  const {c,state}=setup(),drawn=[],translations=[];
  c.ctx={save(){},restore(){},translate(x,y){translations.push([x,y]);},scale(){},beginPath(){},arc(){},stroke(){},moveTo(){},lineTo(){},fillText(){}};
  c.drawBiplane=(plane,x,y,angle,ghost)=>drawn.push({plane,angle,ghost});
  state.phase='planning';state.pendingReinforcements=[{turn:3,team:'enemy',x:2200,y:960,fleet:[{id:'later',planeClass:'fighter',dx:0,dy:25,angle:Math.PI}]}];
  state.turn=1;c.MissionRuntime.markers();assert.equal(drawn.length,0);
  state.turn=2;c.MissionRuntime.markers();assert.equal(drawn.length,1);assert.equal(drawn[0].ghost,true);assert.equal(drawn[0].plane.id,'preview-later');assert.deepEqual(translations.at(-1),[2520,985]);assert.equal(state.planes.length,2);
  state.turn=3;c.MissionRuntime.markers();assert.equal(drawn.length,1);
});
test('best result is retained when a later victory earns fewer stars',()=>{
  const {c,saved}=setup();saved['aces.missionStars.v1']=JSON.stringify({test:3});c.MissionRuntime.finish();assert.equal(JSON.parse(saved['aces.missionStars.v1']).test,3);
});
test('continuation keeps future enemy waves and advances the turn',()=>{
  const {c,state,element}=setup();state.planes[1].alive=false;state.pendingReinforcements=[{team:'enemy',turn:3,fleet:[{id:'later'}]}];c.MissionRuntime.finish();element('continueVictory').click();
  assert.equal(state.phase,'planning');assert.equal(state.turn,2);assert.equal(state.pendingReinforcements.length,1);assert.equal(state.victoryStars,2);
});

test('victory ends directly when no enemy aircraft or enemy waves remain',()=>{
 const {c,state,element}=setup();state.planes[1].alive=false;c.MissionRuntime.finish();
 assert.equal(state.phase,'gameover');assert.equal(element('victoryChoice').hidden,true);
 assert.equal(element('gameOverTitle').textContent,'Vittoria confermata');
});

test('a pending allied wave alone does not offer a fight against eliminated enemies',()=>{
 const {c,state,element}=setup();state.planes[1].alive=false;state.pendingReinforcements=[{team:'player',turn:3,fleet:[{id:'p2'}]}];c.MissionRuntime.finish();
 assert.equal(state.phase,'gameover');assert.equal(element('victoryChoice').hidden,true);
});
