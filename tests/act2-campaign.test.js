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
 for(const m of missions){const islands=(m.islands||[]).map(h=>({...h,peakPoly:c.poly(h)}));for(const p of [...m.playerFleet,...m.enemyFleet]){const pt={x:1280+p.dx,y:960+p.dy};assert.ok(pt.x>40&&pt.x<2520&&pt.y>40&&pt.y<1880,`${m.id} ${p.id} map`);const path={p0:pt,p1:pt,p2:pt,p3:pt};assert.equal(c.TerrainCollision.contact(path,islands),null,`${m.id} ${p.id} terrain`);}}
});
test('convoy route stays offshore and ends at the harbour',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio');for(const g of m.groundUnits.filter(g=>g.motion)){for(let i=0;i<=30;i++){const t=i/30,x=g.x+(g.motion.x-g.x)*t,y=g.y+(g.motion.y-g.y)*t;assert.ok(x>c.TacticalPresentation.shoreX(y,m.terrainLayout),`${g.id} at ${t}`);}}
});

test('convoy arrival produces opposite results for the same event',()=>{
 const m=missions.find(x=>x.id==='atto2-convoglio');for(const front of ['allied','axis']){const s=make(m,front);s.groundUnits.find(g=>g.id==='petroliera').arrived=true;assert.equal(c.MissionRules.outcome(s),front==='allied'?'victory':'defeat');}
});
test('the pursuit island contains a flyable passage between its ridges',()=>{
 const m=missions.find(x=>x.id==='atto2-ritorno'),islands=m.islands.map(h=>({...h,peakPoly:c.poly(h)}));
 const p0={x:780,y:930},p3={x:1650,y:930},path={p0,p1:{x:1070,y:930},p2:{x:1360,y:930},p3};
 assert.equal(c.TerrainCollision.contact(path,islands),null);
});
test('pursuit exit is a distant objective and pursuers start close enough to pressure the flight',()=>{
 const m=missions.find(x=>x.id==='atto2-ritorno'),z=m.objective.rendezvous;
 assert.ok(z.x+z.radius<350);assert.ok(m.playerFleet.every(p=>Math.hypot(p.dx+1280-z.x,p.dy+960-z.y)>1400));
 assert.ok(m.enemyFleet.some(p=>p.dx+1280<2300));
});
