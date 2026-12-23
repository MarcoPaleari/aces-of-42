import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function startGame(saved={}){
 const nodes={},noop=()=>{};let next=0;
 function node(id){
  if(nodes[id])return nodes[id];
  return nodes[id]={id,children:[],attributes:{},value:id==='frontSelect'?'allied':id==='difficultySelect'?'asso':'',hidden:false,style:{},dataset:{},classList:{add:noop,remove:noop,contains:()=>false,toggle:noop},
   addEventListener(event,callback){this['on'+event]=callback;},appendChild(child){this.children.push(child);},replaceChildren:noop,setAttribute(name,value){this.attributes[name]=value;},focus:noop,
   querySelector(selector){return node(id+selector);},querySelectorAll:()=>[],getBoundingClientRect:()=>({width:800,height:600,left:0,top:0}),
   getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),measureText:()=>({width:20}),canvas:{width:800,height:600}},{get:(obj,key)=>key in obj?obj[key]:noop,set:(obj,key,val)=>(obj[key]=val,true)})};
 }
 const document={getElementById:node,createElement:()=>node('created'+next++),querySelector:selector=>({getBoundingClientRect:()=>selector==='header'?{bottom:60}:{top:context.window.innerHeight-130}}),querySelectorAll:()=>[],addEventListener:noop,body:node('body')};
 const context={console,document,getComputedStyle:()=>({getPropertyValue:()=>''}),window:{addEventListener(event,callback){this['on'+event]=callback},devicePixelRatio:1,innerWidth:800,innerHeight:600},Image:class{},Audio:class{addEventListener(){}play(){}pause(){}},localStorage:{getItem:key=>Object.hasOwn(saved,key)?saved[key]:null,setItem:(key,value)=>{saved[key]=String(value)},removeItem:key=>{delete saved[key]}},requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,performance:{now:()=>0},Math};
 context.window.document=document;vm.createContext(context);
 const html=readFileSync('gioco.html','utf8');for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(match[1].trim())vm.runInContext(match[1],context);
 return {nodes,context};
}
function play(nodes,front='allied'){if(front==='axis'){nodes.frontSelect.value='axis';nodes.frontSelect.onchange();}nodes.campaignPlay.onclick();}
for(const front of ['allied','axis'])test(`game starts with ${front} before the window load event`,()=>{
 const {nodes,context}=startGame();assert.equal(typeof nodes.campaignPlay.onclick,'function');play(nodes,front);assert.equal(nodes.frontSelect.value,front);assert.equal(nodes.campaignFrontModal.hidden,true);
 assert.equal(vm.runInContext('state.currentMissionData.front',context),front);assert.equal(nodes.briefingModal.hidden,false);
});
test('a failed initialization can be retried without reloading',()=>{
 const {nodes,context}=startGame();vm.runInContext('this.savedInit=initGame; initGame=()=>{throw new Error("test failure")}',context);
 play(nodes);assert.match(nodes.campaignStartError.textContent,/test failure/);assert.notEqual(nodes.campaignFrontModal?.hidden,true);
 vm.runInContext('initGame=this.savedInit',context);play(nodes);assert.equal(nodes.campaignFrontModal.hidden,true);
});

test('switching missions applies map dimensions and restores the default size',()=>{
 const {nodes,context}=startGame();play(nodes);
 vm.runInContext("initGame(String(CAMPAIGN_MISSIONS.findIndex(m=>m.id==='atto2-ritorno')))",context);
 assert.equal(vm.runInContext('MAP_WIDTH',context),3840);assert.equal(vm.runInContext('MAP_HEIGHT',context),2560);
 vm.runInContext("initGame('procedural')",context);assert.equal(vm.runInContext('MAP_WIDTH',context),2560);assert.equal(vm.runInContext('MAP_HEIGHT',context),1920);
 vm.runInContext("initGame('0')",context);assert.equal(vm.runInContext('MAP_WIDTH',context),2560);assert.equal(vm.runInContext('MAP_HEIGHT',context),1920);
});

for(const front of ['allied','axis']) test(`large mission keeps ${front} aircraft and handle visible on mission change and rotation`,()=>{
 const {nodes,context}=startGame();
 context.window.innerWidth=390;context.window.innerHeight=844;context.window.onresize();
 play(nodes,front);
 const check=()=>{
  const points=vm.runInContext('(()=>{const p=getSelectedPlane();return [worldToScreen(p.x,p.y),worldToScreen(p.plan.endX,p.plan.endY)]})()',context);
  for(const p of points){assert.ok(p.x>=29.99 && p.x<=context.window.innerWidth-29.99,`x=${p.x}`);assert.ok(p.y>=89.99 && p.y<=context.window.innerHeight-159.99,`y=${p.y}`)}
  if(context.window.innerWidth<context.window.innerHeight) assert.ok(points[0].x>=49.99 && points[0].x<=context.window.innerWidth-49.99);
  const radar=vm.runInContext('miniRadarRect()',context);
  for(const p of points) assert.ok(p.x<=radar.x-47.99 || p.x>=radar.x+radar.w+47.99 || p.y<=radar.y-47.99 || p.y>=radar.y+radar.h+47.99,`radar overlap: ${JSON.stringify(p)}`);
 };
 vm.runInContext("initGame(String(CAMPAIGN_MISSIONS.findIndex(m=>m.id==='atto2-fuga')))",context);check();
 context.window.innerWidth=844;context.window.innerHeight=390;context.window.onresize();check();
 context.window.innerWidth=390;context.window.innerHeight=844;context.window.onresize();check();
});

const starsKey='aces.missionStars.v1';
test('campaign menu defaults to allies and enforces persisted shared unlocks',()=>{
 const saved={}, {nodes,context}=startGame(saved);
 const run=code=>vm.runInContext(code,context);
 const first=run('CAMPAIGN_MISSIONS[0].id');
 assert.equal(nodes.frontSelect.value,'allied');
 run('CampaignMenu.open()');
 run("CampaignMenu.launch('1')");
 assert.notEqual(run('state.currentMissionKey'),'1');
 for(const front of ['allied','axis'])for(const scoreFront of ['allied','axis'])for(const stars of [1,2,3]){
  saved[starsKey]=JSON.stringify({[first+(scoreFront==='axis'?':axis':'')]:stars});
  nodes.frontSelect.value=front;nodes.frontSelect.onchange();
  run('CampaignMenu.open()');run("CampaignMenu.launch('0')");
  assert.equal(run('state.currentMissionKey'),'0');
  run('CampaignMenu.open()');run("CampaignMenu.launch('1')");
  assert.equal(run('state.currentMissionKey'),'1',`${stars} stars on ${scoreFront} unlock ${front}`);
 }
});
test('the last won scenario remains playable after reopening the campaign',()=>{
 const saved={}, {context}=startGame(saved),run=code=>vm.runInContext(code,context);
 const first=run('CAMPAIGN_MISSIONS[0].id'),second=run('CAMPAIGN_MISSIONS[1].id');
 saved[starsKey]=JSON.stringify({[first]:1,[second+':axis']:2});
 run('CampaignMenu.open()');run("CampaignMenu.launch('1')");
 assert.equal(run('state.currentMissionKey'),'1');
});

test('legacy saves with gaps unlock through the next mission but cannot skip it',()=>{
 const {context,nodes}=startGame({[starsKey]:JSON.stringify({'atto2-ritorno:axis':2})});
 const run=code=>vm.runInContext(code,context);
 run("CampaignMenu.launch('9')");
 assert.equal(nodes.campaignFrontModal.hidden,false);
 nodes.campaignPlay.onclick();
 assert.equal(run('state.currentMissionData.id'),'atto2-convoglio');
 assert.equal(run('CampaignMenu.hasNext(8)'),false);
 run("CampaignMenu.open();CampaignMenu.launch('2')");
 assert.equal(run('state.currentMissionKey'),'2');
});
test('a completed campaign allows replay without advancing into the laboratory',()=>{
 const scores=vm.runInContext('Object.fromEntries(CAMPAIGN_MISSIONS.filter(m=>!m.isTestScenario).map(m=>[m.id,2]))',startGame().context);
 const saved={[starsKey]:JSON.stringify(scores)};
 const {context,nodes}=startGame(saved);
 assert.match(nodes.campaignPlay.textContent,/Rigioca/);
 nodes.campaignPlay.onclick();
 assert.equal(vm.runInContext('state.currentMissionKey',context),'1');
 assert.equal(vm.runInContext('CampaignMenu.hasNext(CAMPAIGN_MISSIONS.findLastIndex(m=>!m.isTestScenario))',context),false);
 assert.deepEqual(JSON.parse(saved[starsKey]),{...scores});
});

test('a dangerous player route remains visible when another plane is selected',()=>{
 const {nodes,context}=startGame(),run=s=>vm.runInContext(s,context);
 play(nodes);
 run("initGame('1');state.planes[1].plan.boundaryHit=.4;updateHUD()");
 assert.equal(nodes.routeWarning.hidden,false);
 assert.match(nodes.routeWarning.textContent,/Fuori mappa/);
 run('state.planes[1].plan.boundaryHit=null;updateHUD()');
 assert.equal(nodes.routeWarning.hidden,true);
});
test('rendering an extra frame does not consume simulation randomness',()=>{
 const {nodes,context}=startGame();play(nodes);
 vm.runInContext('state.screenShake=5;this.savedRandom=Math.random;this.count=0;Math.random=()=>{count++;return .5};try{render()}finally{Math.random=savedRandom}',context);
 assert.equal(context.count,0);
});


test('II-5 unlocks III-1 on either front without changing earlier stars',()=>{
 for(const front of ['allied','axis']){const scores={'atto2-fuga:axis':2,'atto2-ritorno':3},saved={[starsKey]:JSON.stringify(scores)}, {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);
  nodes.frontSelect.value=front;nodes.frontSelect.onchange();run('CampaignMenu.open()');run("CampaignMenu.launch('11')");
  assert.equal(run('state.currentMissionData.id'),'atto3-voce');assert.equal(run('state.currentMissionData.front'),front);
  run('CampaignMenu.open()');assert.deepEqual(JSON.parse(saved[starsKey]),scores);
 }
});
test('III-1 identifies a sector by radio once, without an immediate strike',()=>{
 const {nodes,context}=startGame(),run=code=>vm.runInContext(code,context);play(nodes);
 run("initGame('11');const scout=state.planes[0];scout.x=state.groundUnits[0].x;scout.y=state.groundUnits[0].y;Bombs.step();MissionRuntime.finish()");
 assert.equal(run('state.phase'),'radio');
 assert.equal(nodes.radioTitle.textContent,'OSSERVATORE');
 nodes.radioContinue.onclick();
 assert.equal(run('state.turn'),2);
 assert.equal(run('state.groundUnits.filter(g=>g.scannedAt===1).length'),2);
 assert.equal(nodes.radioModal.hidden,true);
});

for(const front of ['allied','axis'])test('Act III sequential unlock, radio and chapter total • '+front,()=>{
 const {context,nodes}=startGame({[starsKey]:JSON.stringify({'atto2-fuga':2})});
 const run=code=>vm.runInContext(code,context);
 nodes.frontSelect.value=front;nodes.frontSelect.onchange();
 run("CampaignMenu.launch('11')");
 for(let i=11;i<=15;i++){
   assert.equal(run('state.currentMissionKey'),String(i));
   assert.equal(run('state.currentMissionData.front'),front);
   assert.equal(run('CampaignMenu.hasNext('+i+')'),false);
   // Inject terminal events to exercise progression independently from player choices.
   run(`(()=>{
     const o=state.currentObjective,allied=state.currentMissionData.front==='allied';
     if(o.type==='escape'){state.turn=6;deployReinforcements();}
     state.pendingReinforcements=[];
     if(o.type==='battery_hunt'){
       if(allied)state.groundUnits.filter(g=>!g.decoy).forEach(g=>g.alive=false);
       else state.turn=o.limitTurn;
     }else if(o.type==='pursuit'){
       const group=state.planes.filter(p=>o.runnerIds.includes(p.id));
       if(allied)group.forEach(p=>Object.assign(p,{reachedRendezvous:true}));else group.forEach(p=>p.alive=false);
     }else if(o.type==='crossing'){
       if(allied){state.groundUnits.slice(0,2).forEach(g=>g.alive=false);state.planes.find(p=>p.id===o.bomberIds[0]).closedPier=true;
         for(const p of state.planes)if(p.team===o.attackerTeam)p.reachedRendezvous=true;
         state.pendingReinforcements=[];}
       else state.turn=o.limitTurn;
     }else if(o.type==='raid'){
       if(allied)state.planes.filter(p=>o.bomberIds.includes(p.id)).forEach(p=>p.alive=false);
       else state.groundUnits.find(g=>g.id===o.targetId).alive=false;
     }else if(o.type==='eliminate_all'){
       state.planes.filter(p=>p.team==='enemy').forEach(p=>p.alive=false);
     }else{
       state.turn=o.limitTurn;
       if(allied)for(const id of o.bomberIds.slice(0,o.required))Object.assign(state.planes.find(p=>p.id===id),{alive:false,escaped:true});
     }
     MissionRuntime.finish();
   })()`);
   if(i===15)assert.equal(nodes.radioTitle.textContent,'POSTO COSTIERO');
   for(let j=0;j<4&&run("state.phase==='radio'");j++)nodes.radioContinue.onclick();
   assert.equal(run('state.victoryLocked'),true);
   assert.equal(run('CampaignMenu.hasNext('+i+')'),true);
   if(i<15)nodes.nextMissionBtn.onclick();
 }
 assert.match(nodes.gameOverTitle.textContent,/Atto completato/);
 assert.match(nodes.gameOverDesc.textContent,/su 15 stelle/);
 assert.equal(run("CHAPTERS[2].missions.length"),5);
});

test('III-2 • either B-25 can reach its nearer pier or the centre at cruise speed after a diversion',()=>{
 const {context}=startGame();
 const arrivals=vm.runInContext(`(()=>{
   initGame('12','allied');
   const arrivals=[];
   for(const id of ['p1','p2']){
     const start=state.planes.find(p=>p.id===id);
     for(const target of state.groundUnits.filter(g=>g.id==='centro'||g.id===(id==='p1'?'nord':'sud'))){
       const plane={...start},stats=getPlaneStats(plane);
       const cruise=(stats.minSpeed+stats.maxSpeed)/2;
       let reached=false;
       for(let turn=1;turn<=state.currentObjective.strikeTurn;turn++){
         const angle=turn===1?.5:Math.atan2(target.y-plane.y,target.x-plane.x);
         const plan=computeFlightPlan(plane,plane.x+cruise*Math.cos(angle),plane.y+cruise*Math.sin(angle));
         if(plan.boundaryHit!==null||plan.terrainHit!==null)break;
         for(let step=0;step<=60;step++){
           const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,step/60);
           if(Math.hypot(p.x-target.x,p.y-target.y)<=stats.bombRadius){reached=true;break;}
         }
         if(reached){arrivals.push(turn);break;}
         Object.assign(plane,{x:plan.endX,y:plan.endY,angle:plan.endAngle});
       }
     }
   }
   return arrivals;
 })()`,context);
 assert.equal(arrivals.length,4);
 assert.ok(arrivals.every(t=>t>=5 && t<=8));
});

test('III-2 • western AA comes online in stages and returning pilots can continue fighting',()=>{
 const {context,nodes}=startGame();
 const run=code=>vm.runInContext(code,context);
 run("initGame('12','allied')");
 const count=()=>run('state.groundUnits.filter(g=>g.readyTurn&&g.alive).length');
 assert.equal(count(),0);
 run('state.turn=2;MissionRuntime.finish()');
 assert.equal(count(),1);
 run('MissionRuntime.finish()');
 assert.equal(count(),2);
 run(`state.turn=7;deployReinforcements();
   state.groundUnits.slice(0,2).forEach(g=>g.alive=false);
   state.planes.find(p=>p.id==='p1').closedPier=true;
   for(const p of state.planes)if(p.team==='player')Object.assign(p,state.currentObjective.exit);
   Act2World.step(0,0);MissionRuntime.finish();`);
 assert.equal(run("state.planes.filter(p=>p.planeClass==='mosquito'&&p.alive&&p.reachedRendezvous).length"),2);
 assert.equal(nodes.victoryChoice.hidden,false);
 nodes.continueVictory.onclick();
 assert.equal(run("state.phase==='planning'&&state.victoryLocked&&state.continuingVictory"),true);
});
test('III-5 • briefing only gives own wave times on both fronts',()=>{
 for(const front of ['axis','allied']){
   const {context,nodes}=startGame();
   vm.runInContext("initGame('15','"+front+"')",context);
   const times=Object.values(nodes).filter(n=>n.className==='briefing-quantity').map(n=>n.textContent).join(' ');
   assert.match(times,front==='allied'?/T6 da nord/:/T5 da/);
   assert.doesNotMatch(times,front==='allied'?/T(5|10) da/:/T(6|9) da/);
 }
});

test('III-3 • live planner assigns a bomber screen or two interception pairs on the selected front',()=>{
 const {context,nodes}=startGame();
 const run=code=>vm.runInContext(code,context);
 run(`const realCoordinate=TacticalAI.coordinate;
   let sections;
   TacticalAI.coordinate=(...args)=>{sections=realCoordinate(...args);return sections;};`);
 for(const level of ['asso','barone']){
   nodes.difficultySelect.value=level;
   run("initGame('13','allied')");
   assert.equal(run("sections.size"),2);
   assert.ok(run("[...sections.values()].every(o=>o.partner&&state.currentObjective.bomberIds.includes(o.guard))"));
   run("initGame('13','axis')");
   assert.equal(run("sections.size"),4);
   assert.ok(run("[...sections.values()].every(o=>o.intercept&&sections.get(o.partner).target===o.target)"));
   assert.equal(run("new Set([...sections.values()].map(o=>o.target)).size"),2);
 }
 nodes.difficultySelect.value='cadetto';
 run("sections=null;initGame('13','allied')");
 assert.equal(run('sections'),null);
});

test('finali ordinari • un solo asso, sempre avversario, anche nei replay',()=>{
 const {context}=startGame(),run=code=>vm.runInContext(code,context);
 for(const [key,redTurn,blueTurn,redModel] of [[5,5,6,'bf109'],[10,9,5,'bf109'],[15,10,1,'fw190']]){
   for(const front of ['allied','axis','allied']){
     const axis=front==='axis',turn=axis?blueTurn:redTurn;
     run("initGame('"+key+"','"+front+"')");
     if(turn>1){
       run('state.turn='+(turn-1)+';deployReinforcements()');
       assert.equal(run("state.planes.some(p=>p.livery)"),false);
       run('state.turn++;deployReinforcements()');
     }
     if(!axis)run("state.planes.filter(p=>p.team==='enemy').forEach(p=>p.alive=false);state.pendingReinforcements=state.pendingReinforcements.filter(w=>w.entryCondition);state.lastAirEngagementTurn=1;deployReinforcements()");
     assert.equal(run("state.planes.filter(p=>p.livery).length"),1);
     run('state.turn=15;deployReinforcements()');
     const planes=run('TurnReplay.capture(state).planes');
     const aces=planes.filter(p=>p.livery);
     assert.equal(aces.length,1);
     const [ace]=aces;
     assert.equal(ace.name,axis?'Asso RAF':'Falco Rosso');
     assert.equal(ace.planeClass,axis?'spitfire':redModel);
     assert.equal(ace.team,'enemy');
     assert.equal(ace.isBoss,false);
     assert.equal(context.miniatureFor(ace).src,'content/grafica/malta/'+(axis?'spitfire-raf-blu':redModel+'-falco')+'.svg');
     assert.ok(planes.filter(p=>p.team==='player').every(p=>!p.livery&&!/Falco Rosso|Asso RAF/.test(p.name)));
     if(axis&&key===15)assert.equal(planes.find(p=>p.id==='a1').planeClass,'bf109');
   }
 }
});

for(const front of ['allied','axis'])test('IV-1 • '+front+' • tow, release and beach landings',()=>{
 const {context}=startGame(),run=code=>vm.runInContext(code,context);
 run("initGame('16','"+front+"')");
 const win=front==='allied'?'victory':'defeat';
 assert.equal(run("state.planes.filter(p=>p.autonomous&&!p.plan).length"),10);
 assert.equal(run("state.planes.filter(p=>p.team==='player'&&!p.autonomous).length"),front==='allied'?4:3);
 assert.equal(run("state.planes.filter(p=>p.autonomous).every(p=>p.team!==state.currentObjective.attackerTeam)"),true);
 run("startTurnSimulation();stepSimulation(TURN_DURATION)");
 assert.equal(run("state.turn"),2);
 assert.equal(run("state.planes.filter(p=>p.autonomous&&!p.plan).length"),10);
 run("state.planes.find(p=>p.id==='c470').alive=false");
 run("for(let turn=2;turn<=state.currentObjective.limitTurn;turn++){state.turn=turn;Airlift.activate(state);for(let t=0;t<60;t++){Airlift.step(state,1/60);Act2World.step(1/60,1/60);}}");
 assert.ok(run("state.planes.find(p=>p.id==='horsa0').short"));
 assert.ok(run("state.planes.find(p=>p.id==='horsa1').released"));
 assert.equal(run("MissionRules.landingStatus(state).landed"),4);
 assert.equal(run("MissionRules.landingStatus(state).arrived"),4);
 assert.equal(run("MissionRules.outcome(state)"),win);
});
test('IV-1 • failure in either sector ends the operation',()=>{
 const {context}=startGame(),run=code=>vm.runInContext(code,context);
 for(const failure of ["state.planes.filter(p=>p.planeClass==='horsa').slice(0,3).forEach(p=>p.alive=false)","state.groundUnits.filter(g=>state.currentObjective.shipIds.includes(g.id)).slice(0,3).forEach(g=>g.alive=false)","state.turn=26"]){
   run("initGame('16','allied');state.turn=7;Airlift.activate(state);"+failure);
   assert.equal(run("MissionRules.outcome(state)"),'defeat');
 }
});

for(const front of ['allied','axis'])test(`IV-2 unlock and startup - ${front}`,()=>{
 const saved={[starsKey]:JSON.stringify({'atto4-giorno-piu-lungo':2})};
 const {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);
 nodes.frontSelect.value=front;nodes.frontSelect.onchange();
 run("CampaignMenu.open();CampaignMenu.launch('17')");
 assert.equal(run('state.currentMissionData.id'),'atto4-occhio-del-cielo');
 assert.equal(run('state.currentMissionData.front'),front);
 assert.equal(run('state.reconTrueIds.length'),2);
 assert.equal(run('state.groundUnits.filter(g=>g.unitType===\'recon_site\'&&!g.photographed).length'),4);
 assert.equal(run('MissionRules.outcome(state)'),null);
 assert.equal(run('state.planes.find(p=>p.id===state.currentObjective.scoutId).team'),front==='allied'?'player':'enemy');
 assert.equal(run('CampaignMenu.hasNext(17)'),false);
});

for(const front of ['allied','axis'])test(`IV-3 unlock, startup and route progression - ${front}`,()=>{
 const saved={[starsKey]:JSON.stringify({'atto4-occhio-del-cielo':2})};
 const {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);
 nodes.frontSelect.value=front;nodes.frontSelect.onchange();
 run("CampaignMenu.open();CampaignMenu.launch('18')");
 assert.equal(run('state.currentMissionData.id'),'atto4-ponte-troppo-lontano');
 assert.equal(run('state.currentMissionData.front'),front);
 assert.equal(run('MissionRules.outcome(state)'),null);
 assert.equal(nodes.bridgeOrders.hidden,front==='axis');
 assert.equal(run("state.groundUnits.find(g=>g.id==='column').bridgeChoice"),'west');
 if(front==='allied'){nodes['bridge-east'].onclick();assert.equal(run("state.groundUnits.find(g=>g.id==='column').bridgeChoice"),'east');}
 run("startTurnSimulation();stepSimulation(TURN_DURATION)");
 assert.equal(run('state.turn'),2);
 assert.ok(run("state.groundUnits.find(g=>g.id==='column').x")>500);
 assert.equal(run("state.groundUnits.filter(g=>g.image?.src?.includes('/olanda/')).length"),6);
 for(const name of ["carta","colonna","ponte","locomotiva","vagone"])assert.ok(readFileSync("gioco.html","utf8").includes(readFileSync("content/grafica/olanda/"+name+".svg").toString("base64")));
 assert.equal(run('CampaignMenu.hasNext(18)'),false);
});

for(const front of ['allied','axis'])test(`IV-4 unlock, cloud cover and jet arrival - ${front}`,()=>{
 const saved={[starsKey]:JSON.stringify({'atto4-ponte-troppo-lontano':2})};
 const {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);
 nodes.frontSelect.value=front;nodes.frontSelect.onchange();run("CampaignMenu.open();CampaignMenu.launch('19')");
 assert.equal(run('state.currentMissionData.id'),'atto4-rumore-futuro');assert.equal(run('state.currentMissionData.front'),front);
 assert.equal(run('MissionRules.outcome(state)'),null);assert.equal(run('state.currentMissionData.cloudBanks.length'),3);
 assert.equal(run("state.planes.some(p=>p.planeClass==='me262')"),false);
 run('startTurnSimulation();stepSimulation(TURN_DURATION)');assert.equal(run('state.turn'),2);
 run('state.turn=5;deployReinforcements()');assert.equal(run("state.planes.filter(p=>p.planeClass==='me262').length"),2);
 assert.equal(run("state.planes.find(p=>p.planeClass==='me262').team"),front==='axis'?'player':'enemy');
 assert.equal(run("Clouds.visible({x:1000,y:850},{x:1700,y:850},state)"),false);
 for(const file of ['content/grafica/inverno/carta.svg','content/grafica/malta/me262.svg'])assert.ok(readFileSync('gioco.html','utf8').includes(readFileSync(file).toString('base64')));
 assert.equal(run('CampaignMenu.hasNext(19)'),false);
});

for(const front of ['allied','axis'])test(`IV-5 unlock, waves, ace and finale decision - ${front}`,()=>{
 const saved={[starsKey]:JSON.stringify({'atto4-rumore-futuro':2})};
 const {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);
 nodes.frontSelect.value=front;nodes.frontSelect.onchange();run("CampaignMenu.open();CampaignMenu.launch('20')");
 assert.equal(run('state.currentMissionData.id'),'atto4-ultimo-appello');assert.equal(run('MissionRules.outcome(state)'),null);
 assert.equal(run('state.currentMissionData.front'),front);assert.equal(run("state.planes.filter(p=>p.team==='player'&&!p.autonomous).length"),front==='allied'?6:4);
 run('startTurnSimulation();stepSimulation(TURN_DURATION)');assert.equal(run('state.turn'),2);
 for(const turn of [5,6,9,11,14,18,21,24]){
   run('state.turn='+turn+';deployReinforcements()');
   assert.ok(run("state.planes.filter(p=>p.team==='player'&&p.alive&&!p.autonomous).length")<=7,'turn '+turn);
 }
 if(front==='allied')run("state.turn=25;state.planes.filter(p=>p.team==='enemy').forEach(p=>p.alive=false);state.pendingReinforcements=state.pendingReinforcements.filter(w=>w.entryCondition);state.lastAirEngagementTurn=1;deployReinforcements()");
 assert.equal(run("state.planes.filter(p=>p.livery).length"),1);
 assert.equal(run("state.planes.find(p=>p.livery).team"),'enemy');
 assert.equal(run("state.planes.find(p=>p.livery).name"),front==='allied'?'Falco Rosso':'Asso RAF');
 assert.equal(run("state.planes.find(p=>p.id==='m3').hp"),run("Math.floor(state.planes.find(p=>p.id==='m3').maxHp/2)"));
 assert.equal(run("state.planes.filter(p=>state.currentObjective.missingIds.includes(p.id)&&p.autonomous).length"),3);
 if(front==='allied')run("state.groundUnits.filter(g=>state.currentObjective.corridorIds.includes(g.id)).forEach(g=>g.alive=false);state.planes.filter(p=>state.currentObjective.bomberIds.includes(p.id)).slice(0,3).forEach(p=>{p.escaped=true;p.alive=false})");
 else run("state.planes.filter(p=>state.currentObjective.bomberIds.includes(p.id)).slice(0,2).forEach(p=>p.alive=false)");
 assert.equal(run('MissionRules.outcome(state)'),'victory');run('MissionRuntime.finish()');
 assert.equal(run('state.phase'),'victory_choice');assert.equal(nodes.finishFinale.hidden,false);nodes.finishFinale.onclick();
 assert.match(nodes.radioMessage.textContent,/IN VOLO|RIENTRATO|PERDUTO/);nodes.radioContinue.onclick();
 assert.equal(run('state.phase'),'gameover');assert.match(nodes.gameOverDesc.textContent,/Stelle campagna.*su 60/);
 for(const file of ['content/grafica/appello/carta.svg','content/grafica/appello/me262-falco.svg'])assert.ok(readFileSync('gioco.html','utf8').includes(readFileSync(file).toString('base64')));
 assert.equal(run('CampaignMenu.hasNext(20)'),false);
});

for(const front of ['allied','axis'])test('IV-1 '+front+': roster diretto e formazione disabilitata',()=>{
 const {context,nodes}=startGame(),run=code=>vm.runInContext(code,context);
 run("initGame('16','"+front+"')");
 assert.equal(nodes.formationOrders.hidden,true);
 const count=run("state.planes.filter(p=>p.team==='player'&&p.alive&&!p.autonomous).length");
 const buttons=nodes.rosterContainer.children.slice(-count);assert.equal(buttons.length,count);
 assert.equal(new Set(buttons.map(b=>b.attributes['aria-label'])).size,count);
 assert.ok(buttons.every(b=>/punti salute, rotta iniziale/.test(b.attributes['aria-label'])));
 const chosen=run("state.planes.filter(p=>p.team==='player'&&p.alive&&!p.autonomous)[1]");
 buttons[1].onclick();assert.equal(run('state.selectedPlaneId'),chosen.id);assert.equal(run('state.camera.x'),chosen.x);assert.equal(run('state.camera.y'),chosen.y);
 run("state.phase='simulating';updateHUD()");assert.ok(nodes.rosterContainer.children.slice(-count).every(b=>!b.disabled));
});

test('Hangar UI: selezione, azione, turno e progressi isolati',()=>{
 const saved={[starsKey]:JSON.stringify({'atto4-giorno-piu-lungo':2})};const before=saved[starsKey];
 const {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);
 nodes.openHangar.onclick();assert.equal(nodes.hangarScreen.hidden,false);assert.match(nodes.hangarModeLabel.textContent,/Progressione/);
 nodes.hangarFront.onclick({target:{dataset:{front:'axis'}}});assert.match(nodes.hangarModeLabel.textContent,/Progressione/);
 nodes.hangarFront.onclick({target:{dataset:{mode:'free'}}});assert.match(nodes.hangarModeLabel.textContent,/Prova libera/);
 nodes.hangarStages.onclick({target:{dataset:{stage:'3'}}});assert.equal(nodes.hangarLaunch.disabled,false);
 nodes.hangarLaunch.onclick();assert.equal(run('state.currentMissionData.isHangar'),true);assert.equal(run('state.currentMissionData.front'),'axis');
 assert.equal(run('state.planes.filter(p=>p.team===\'player\').length'),3);assert.equal(nodes.hangarEnergy.hidden,false);
 const p=run('getSelectedPlane()');const oldEnergy=p.energy;
 run('getSelectedPlane().plan=computeFlightPlan(getSelectedPlane(),getSelectedPlane().x-1000,getSelectedPlane().y+1000);updateHUD()');
 const beforeTurn=run('getSelectedPlane().plan.endAngle'),tx=run('getSelectedPlane().plan.requestedX'),ty=run('getSelectedPlane().plan.requestedY');
 nodes.hangarAction.value='climb';nodes.hangarAction.onchange();
 assert.equal(run('getSelectedPlane().plan.requestedX'),tx);assert.equal(run('getSelectedPlane().plan.requestedY'),ty);
 assert.equal(run('getSelectedPlane().hangarActionId'),'climb');assert.notEqual(run('getSelectedPlane().plan.endEnergy'),oldEnergy);
 run('undoLastAction()');assert.equal(run('getSelectedPlane().hangarActionId'),null);assert.equal(run('getSelectedPlane().plan.endAngle'),beforeTurn);
 nodes.hangarAction.value='climb';nodes.hangarAction.onchange();const expected=run('getSelectedPlane().plan.endEnergy');
 run("state.planes.filter(p=>p.team==='enemy').forEach(p=>p.x=2000);startTurnSimulation();stepSimulation(TURN_DURATION)");
 assert.equal(p.energy,expected);assert.equal(saved[starsKey],before);
 run("state.planes.filter(p=>p.team==='enemy').forEach(p=>p.alive=false);MissionRuntime.finish()");
 assert.equal(nodes.hangarResult.hidden,false);assert.equal(saved[starsKey],before);assert.equal(saved['aces-of-42-hangar-v1'],undefined);
 nodes.hangarReturn.onclick();assert.equal(nodes.hangarScreen.hidden,false);nodes.hangarBack.onclick();assert.equal(nodes.campaignFrontModal.hidden,false);assert.equal(saved[starsKey],before);
});

test('Hangar: vittoria sblocca solo il proprio fronte senza scrivere stelle campagna',()=>{
 const saved={[starsKey]:JSON.stringify({'atto4-giorno-piu-lungo':2})},before=saved[starsKey];
 const {nodes,context}=startGame(saved),run=code=>vm.runInContext(code,context);nodes.openHangar.onclick();nodes.hangarLaunch.onclick();
 run("state.planes.filter(p=>p.team==='enemy').forEach(p=>p.alive=false);MissionRuntime.finish()");
 assert.equal(nodes.hangarResult.hidden,false);assert.equal(run("Hangar.unlocked('allied')"),2);assert.equal(run("Hangar.unlocked('axis')"),1);assert.equal(saved[starsKey],before);
 nodes.hangarNext.onclick();assert.equal(nodes.hangarScreen.hidden,false);assert.match(nodes.hangarStageTitle.textContent,/Velocità/);
});

test('Falco condizionale: ingresso, radio e segnale conservato nel replay',()=>{
 const {context,nodes}=startGame(),run=code=>vm.runInContext(code,context);run("initGame('5','allied');state.turn=3;state.lastAirEngagementTurn=1;state.planes.filter(p=>p.team==='enemy').forEach(p=>p.alive=false);deployReinforcements()");
 assert.equal(run("state.planes.filter(p=>p.livery).length"),1);assert.equal(run("state.planes.find(p=>p.livery).aceArrivalTurn"),3);
 assert.equal(run("TurnReplay.capture(state).planes.find(p=>p.livery).aceArrivalTurn"),3);
 nodes.radioModal.hidden=true;run('MissionRuntime.announce()');assert.equal(nodes.radioModal.hidden,false);assert.ok(nodes.radioMessage.textContent.length>0);
});
