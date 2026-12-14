import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
import vm from 'node:vm';
const {campaign}=loadContent();const missions=campaign.filter(m=>m.id.startsWith('atto2-'));
const c={};for(const file of ['src/perspective.js','src/mission-rules.js','src/presentation.js'])vm.runInNewContext(readFileSync(file,'utf8'),c);
const raw=readFileSync('aces_of_42_cieli_d_europa (2).html','utf8');const a=raw.indexOf('    function getIslandPeakPolygon('),b=raw.indexOf('    function segmentsIntersect(',a);vm.runInNewContext(raw.slice(a,b)+readFileSync('src/terrain.js','utf8')+';this.poly=getIslandPeakPolygon;',c);
function make(m,front){const x=c.MissionPerspective.apply(m,front);return {currentObjective:x.objective,planes:[...x.playerFleet.map(p=>({...p,team:'player',alive:true})),...x.enemyFleet.map(p=>({...p,team:'enemy',alive:true}))],groundUnits:x.groundUnits.map(g=>({...g,alive:true})),pendingReinforcements:x.reinforcements,turn:1};}
test('all five missions can start from either side without a completed objective',()=>{
 assert.equal(missions.length,5);for(const m of missions)for(const front of ['allied','axis'])assert.equal(c.MissionRules.outcome(make(m,front)),null,`${m.id} ${front}`);
});
test('the same world event has opposite outcomes on the two fronts',()=>{
 for(const m of missions)for(const front of ['allied','axis']){const s=make(m,front),o=s.currentObjective;
  if(o.type==='raid')s.groundUnits.find(g=>g.id===o.targetId).alive=false;
  if(o.type==='pursuit')for(const p of s.planes.filter(p=>o.runnerIds.includes(p.id)))p.alive=false;
  if(o.type==='convoy')s.groundUnits.find(g=>g.id===o.targetId).alive=false;
  if(o.type==='escape')s.planes.find(p=>p.id===o.bomberIds[0]).escaped=true;
  assert.equal(c.MissionRules.outcome(s),front==='axis'?'victory':'defeat',`${m.id} ${front}`);
 }
});
test('initial aircraft start within map and outside terrain collision peaks',()=>{
 for(const m of missions){const islands=(m.islands||[]).map(h=>({...h,peakPoly:c.poly(h)}));for(const p of [...m.playerFleet,...m.enemyFleet]){const width=m.mapSize?.width??2560,height=m.mapSize?.height??1920,pt={x:width/2+p.dx,y:height/2+p.dy};assert.ok(pt.x>40&&pt.x<width-40&&pt.y>40&&pt.y<height-40,`${m.id} ${p.id} map`);const path={p0:pt,p1:pt,p2:pt,p3:pt};assert.equal(c.TerrainCollision.contact(path,islands),null,`${m.id} ${p.id} terrain`);}}
});
test('convoy route stays offshore and ends at the harbour',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio');for(const g of m.groundUnits.filter(g=>g.motion)){for(let i=0;i<=30;i++){const t=i/30,x=g.x+(g.motion.x-g.x)*t,y=g.y+(g.motion.y-g.y)*t;assert.ok(x>c.TacticalPresentation.shoreX(y,m.terrainLayout),`${g.id} at ${t}`);}}
});

test('convoy arrival produces opposite results for the same event',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio');for(const front of ['allied','axis']){const s=make(m,front);s.groundUnits.find(g=>g.id==='petroliera').arrived=true;assert.equal(c.MissionRules.outcome(s),front==='allied'?'victory':'defeat');}
});
test('pursuit offers open routes north and south of the island',()=>{
 const m=missions.find(x=>x.id==='atto2-ritorno'),islands=m.islands.map(h=>({...h,peakPoly:c.poly(h)}));
 for(const y of [700,1850]){const p0={x:2800,y},p3={x:900,y},path={p0,p1:{x:2200,y},p2:{x:1500,y},p3};assert.equal(c.TerrainCollision.contact(path,islands),null);}
});
test('enlarged pursuit places the exit far west and interceptors south',()=>{
 const m=missions.find(x=>x.id==='atto2-ritorno'),z=m.objective.rendezvous,{width,height}=m.mapSize;
 assert.ok(width>2560&&height>1920);assert.ok(z.x+z.radius<350);
 assert.ok(m.playerFleet.every(p=>Math.hypot(p.dx+width/2-z.x,p.dy+height/2-z.y)>2600));
 assert.ok(m.enemyFleet.filter(p=>p.dy+height/2>height*.85&&Math.sin(p.angle)<0).length>=2);
});

test('Malta puts the tanker between two merchants and rewards the ships independently',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio'),s=make(m,'allied');
 const [tanker,a,b]=s.groundUnits;
 assert.equal(tanker.x,(a.x+b.x)/2);assert.equal(tanker.y,(a.y+b.y)/2);
 tanker.maxHp=tanker.hp;
 assert.equal(c.MissionRules.stars(s,m.stars),3);
 a.alive=false;assert.equal(c.MissionRules.stars(s,m.stars),2);
 tanker.hp=0.69*tanker.maxHp;assert.equal(c.MissionRules.stars(s,m.stars),1);
 tanker.arrived=true;assert.equal(c.MissionRules.outcome(s),'victory');
});

test('Malta ships enter port, turn and settle at separate berths by the last replay frame',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio'),state=make(m,'allied');
 const world={state};vm.runInNewContext(readFileSync('src/act2-world.js','utf8'),world);
 const ships=state.groundUnits.filter(g=>g.motion);
 for(let i=1;i<=13*60;i++){
   world.Act2World.step(2.2/60,1/60);
   if(i===12*60)assert.equal(c.MissionRules.outcome(state),null);
   for(const g of ships)if(g.docked)assert.ok(g.arrived);
   // Separating axes of the two rotated ship images, including during docking.
   const angle=g=>g.heading??g.image.rotation*Math.PI/180;
   const radius=(g,a)=>(g.image.width*Math.abs(Math.cos(angle(g)-a))+g.image.height*Math.abs(Math.sin(angle(g)-a)))/2;
   for(const [j,g] of ships.entries())for(const h of ships.slice(j+1)){
     const axes=[angle(g),angle(h)].flatMap(a=>[a,a+Math.PI/2]);
     assert.ok(axes.some(a=>Math.abs((g.x-h.x)*Math.cos(a)+(g.y-h.y)*Math.sin(a))>radius(g,a)+radius(h,a)),g.id+' / '+h.id+' step '+i);
   }
 }
 assert.equal(c.MissionRules.outcome(state),'victory');
 for(const g of ships){
   const {x,y,b}=g.motion.berth;
   assert.equal(g.docked,true,g.id);
   assert.deepEqual([g.x,g.y,g.heading],[x,y,Math.atan2(y-b.y,x-b.x)]);
   assert.ok(ships.every(h=>h===g||Math.hypot(x-h.x,y-h.y)>120));
 }
});

test('Malta has one allied port defence on either side in both perspectives',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio');
 for(const front of ['allied','axis']){
   const {groundUnits}=make(m,front),port=groundUnits.find(g=>g.id==='porto');
   const posts=groundUnits.filter(g=>g.structure==='flak');
   assert.equal(posts.length,2);
   assert.ok(posts.every(g=>g.team===port.team&&g.x<c.TacticalPresentation.shoreX(g.y,m.terrainLayout)));
   assert.ok(posts.some(g=>g.y<port.y)&&posts.some(g=>g.y>port.y));
 }
});
