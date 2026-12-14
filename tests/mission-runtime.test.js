import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync('src/mission-runtime.js','utf8');
function setup(){
  const saved={},nodes={};
  const element=id=>nodes[id]??=( {hidden:false,textContent:'',innerHTML:'',value:'0',setAttribute(){},classList:{add(){},remove(){},contains(){return false}},addEventListener(k,f){this[k]=f;}} );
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

test('announces waves only on the preview turn and only once',()=>{
 const {c,state,element}=setup();element('radioModal').hidden=true;state.phase='planning';state.turn=1;state.pendingReinforcements=[{team:'enemy',turn:3,edge:'east',x:2560,y:100,fleet:[{id:'e2'},{id:'e3'}]}];
 c.MissionRuntime.announce();assert.equal(element('radioModal').hidden,true);
 state.turn=2;c.MissionRuntime.announce();assert.equal(element('radioModal').hidden,false);
 assert.match(element('radioMessage').textContent,/2/);assert.match(element('radioMessage').textContent,/nord-est/i);
 element('radioContinue').click();assert.equal(element('radioModal').hidden,true);c.MissionRuntime.announce();assert.equal(element('radioModal').hidden,true);
});
test('future reinforcements are not revealed by markers or radar before preview',()=>{
 const {c,state}=setup(),drawn=[];state.phase='planning';state.turn=1;state.pendingReinforcements=[{team:'enemy',turn:5,edge:'east',x:2560,y:960,fleet:[{id:'e2'}]}];
 c.ctx={save(){},restore(){},translate(){drawn.push('marker')},scale(){},beginPath(){},arc(){},stroke(){},moveTo(){},lineTo(){},fillText(){},rect(){drawn.push('radar')}};
 c.MissionRuntime.markers();c.MissionRuntime.radar(0,0,100,100);assert.equal(drawn.length,0);
});

test('simultaneous radio reports queue once in order',()=>{
 const {c,state,element}=setup();element('radioModal').hidden=true;state.turn=3;state.phase='planning';
 state.pendingReinforcements=[{team:'enemy',turn:4,edge:'north',x:200,y:0,fleet:[{id:'e'}]},{team:'player',turn:4,edge:'west',x:0,y:960,fleet:[{id:'p2'},{id:'p3'}]}];
 c.MissionRuntime.announce();assert.match(element('radioTitle').textContent,/RADAR/);assert.match(element('radioMessage').textContent,/nord-ovest/);
 c.MissionRuntime.announce();element('radioContinue').click();assert.match(element('radioTitle').textContent,/ALLEATA/);assert.match(element('radioMessage').textContent,/2 velivoli/);
 element('radioContinue').click();assert.equal(element('radioModal').hidden,true);
});

test('radio signals honor mute and never synthesize speech',()=>{
 const {c,state,element}=setup(),spoken=[],tones=[];element('radioModal').hidden=true;
 c.audio={enabled:true,playRadio:()=>tones.push(1)};c.SpeechSynthesisUtterance=function(text){this.text=text};c.speechSynthesis={speak:u=>spoken.push(u),cancel(){}};
 state.turn=1;state.pendingReinforcements=[{team:'player',turn:2,edge:'east',x:2560,y:960,fleet:[{id:'p2'}]}];c.MissionRuntime.announce();
 assert.equal(tones.length,1);assert.equal(spoken.length,0);
 element('radioContinue').click();c.audio.enabled=false;state.pendingReinforcements=[{team:'enemy',turn:2,edge:'east',x:2560,y:960,fleet:[{id:'e2'}]}];c.MissionRuntime.announce();
 assert.equal(tones.length,1);assert.equal(spoken.length,0);
});

test('front-specific best score does not overwrite allied progress',()=>{
 const {c,state,saved}=setup();saved['aces.missionStars.v1']=JSON.stringify({test:3});state.currentMissionData.progressId='test:axis';c.MissionRuntime.finish();
 const scores=JSON.parse(saved['aces.missionStars.v1']);assert.equal(scores.test,3);assert.equal(scores['test:axis'],2);
});
test('a pursuit won when reinforcements arrive continues without skipping their turn',()=>{
 const {c,state,element}=setup();state.currentObjective={type:'pursuit'};c.MissionRules.outcome=()=>state.planes.some(p=>p.id==='relief')?'victory':null;
 c.deployReinforcements=()=>{state.planes.push({id:'relief',team:'player',alive:true,x:20,y:20,angle:0});return true};
 c.MissionRuntime.finish();assert.equal(state.turn,2);assert.equal(state.phase,'victory_choice');element('continueVictory').click();
 assert.equal(state.turn,2);assert.equal(state.phase,'planning');
});
test('continuing a completed pursuit advances only once even if its condition remains satisfied',()=>{
 const {c,state,element}=setup();state.currentObjective={type:'pursuit'};c.MissionRules.outcome=()=> 'victory';
 c.MissionRuntime.finish();element('continueVictory').click();assert.equal(state.turn,2);
 state.phase='simulating';c.MissionRuntime.finish();assert.equal(state.turn,3);assert.equal(state.phase,'planning');
});
test('victory shows large stars and allows next mission without another confirmation',()=>{
 const {c,state,element}=setup();c.MissionRuntime.finish();assert.equal(element('victoryStars').hidden,false);assert.equal((element('victoryStars').innerHTML.match(/class="earned"/g)||[]).length,2);assert.equal((element('victoryStars').innerHTML.match(/class="empty"/g)||[]).length,1);assert.equal(element('nextMissionBtn').hidden,false);assert.equal(element('victoryChoice').hidden,false);
 let selected=0;element('nextMissionBtn').click=()=>{selected++};element('continueVictory').click();element('finishAfterVictory').click();assert.equal(selected,1);
});
test('a failed mission hides previously earned stars',()=>{
 const {c,element}=setup();c.MissionRuntime.finish();c.MissionRules.outcome=()=> 'defeat';c.state.victoryLocked=false;c.MissionRuntime.finish();assert.equal(element('victoryStars').hidden,true);
});

test('scripted radio reports play once on their own turn for the selected side',()=>{
 const {c,state,element}=setup();
 const report=call=>[{turn:7,call,text:'Segnale ricevuto'}];
 for(const front of ['axis','allied']){
   c.MissionRuntime.init({front,radio:report('Torre'),axisBriefing:{radio:report('Capo')}});
   state.turn=6;c.MissionRuntime.announce();assert.ok(element('radioModal').hidden);
   state.turn=7;c.MissionRuntime.announce();
   assert.equal(element('radioTitle').textContent,front==='axis'?'Capo':'Torre');
   element('radioContinue').click();c.MissionRuntime.announce();assert.ok(element('radioModal').hidden);
 }
});
