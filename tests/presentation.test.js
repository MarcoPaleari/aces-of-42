import {loadContent} from '../scripts/content-loader.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={Path2D: class {constructor(path){this.path=path;}}};
vm.runInNewContext(readFileSync('src/coastal-plan.js','utf8'),context);
vm.runInNewContext(readFileSync('src/presentation.js','utf8'),context);
test('all campaign fleets through III-5 use the shared miniature set',()=>{
 const missions=loadContent().campaign.slice(1,16);
 assert.equal(missions.length,15);
 for(const m of missions){
   for(const p of [...m.playerFleet,...m.enemyFleet,...(m.reinforcements||[]).flatMap(w=>w.fleet)]){
     assert.ok(m.aircraftImages[p.planeClass]?.src,m.title+' '+p.planeClass);
   }
 }
});
test('bonus presentation can be overridden without changing its mechanics',()=>{
  const ability={id:'tight_turn',shortLabel:'Virata'};
  const result=context.TacticalPresentation.abilityDisplay(ability,{tight_turn:{symbol:'V',label:'Stretta'}});
  assert.equal(result.symbol,'V');assert.equal(result.label,'Stretta');assert.equal(ability.shortLabel,'Virata');
});
test('contours follow one shared elevation field rather than overlapping decorative rings',()=>{
  const {contourSegments,terrainElevation}=context.TacticalPresentation;
  const hills=[{x:650,y:430,baseR:210,landRidge:true}];
  const lines=contourSegments(1020,1920,hills);
  assert.ok(lines.length>100);
  assert.ok(terrainElevation(650,430,hills)>terrainElevation(1000,430,hills));
  for(const segment of lines) for(const [x,y] of [segment.a,segment.b]){
    assert.ok(Math.abs(terrainElevation(x,y,hills)-segment.level)<.035);
  }
});
test('port mission places harbor at the coast and hills on land',()=>{
  const mission=loadContent().campaign.find(m=>m.title.includes('porto tra i rilievi'));
  const port=mission.groundUnits.find(g=>g.id===mission.objective.targetId);
  assert.equal(port.visualType,'chart_port');
  const {shoreX,harborGeometry}=context.TacticalPresentation;
  const coast=shoreX(port.y,mission.terrainLayout),harbor=harborGeometry(port,mission.terrainLayout);
  assert.ok(shoreX(port.y-350,mission.terrainLayout)>coast+180);
  assert.ok(port.x<coast && harbor.pierEndX>coast);
  assert.ok(harbor.roadStartX<port.x);
  assert.ok(mission.islands.every(hill=>hill.landRidge && hill.x<shoreX(hill.y,mission.terrainLayout)));
});
test('port has flat ground, a tilted chart grid and room to maneuver',()=>{
  const m=loadContent().campaign.find(m=>m.title.includes('porto tra i rilievi'));
  assert.equal(m.visualTheme,'naval_chart');assert.equal(m.gridRotation,15);
  const base=m.groundUnits.find(g=>g.id===m.objective.targetId);
  const area=m.terrainLayout.flatAreas.find(a=>a.x===base.x&&a.y===base.y);
  assert.ok(area.radius>=100);
  const {terrainElevation,contourSegments}=context.TacticalPresentation;
  const centre=terrainElevation(base.x,base.y,m.islands,m.terrainLayout.flatAreas);
  assert.equal(terrainElevation(base.x+area.radius*.5,base.y,m.islands,m.terrainLayout.flatAreas),centre);
  assert.ok(contourSegments(1100,1920,m.islands,m.terrainLayout.flatAreas).every(s=>[s.a,s.b].every(([x,y])=>Math.hypot(x-base.x,y-base.y)>area.radius-20)));
  assert.ok(Math.min(...m.enemyFleet.map(e=>e.dx))-Math.max(...m.playerFleet.map(p=>p.dx))>=1200);
});
test('harbor headlands remain on land and offer cover from flank approaches',()=>{
  const m=loadContent().campaign.find(m=>m.title.includes('porto tra i rilievi'));
  const source=readFileSync('aces_of_42_cieli_d_europa (2).html','utf8');
  const start=source.indexOf('    function getIslandPeakPolygon('),end=source.indexOf('    function segmentsIntersect(',start);
  const engine={};vm.runInNewContext(source.slice(start,end)+readFileSync('src/terrain.js','utf8')+';this.poly=getIslandPeakPolygon;this.terrain=TerrainCollision;',engine);
  const hills=m.islands.map(h=>({...h,peakPoly:engine.poly(h)}));
  for(const hill of hills)for(const p of hill.peakPoly)assert.ok(p.x<context.TacticalPresentation.shoreX(p.y,m.terrainLayout));
  const line=(x,y)=>({p0:{x,y},p1:{x:x+(660-x)/3,y:y+(960-y)/3},p2:{x:x+2*(660-x)/3,y:y+2*(960-y)/3},p3:{x:660,y:960}});
  assert.equal(engine.terrain.contact(line(1500,100),hills)?.island.name,'Alture Nord');
  assert.equal(engine.terrain.contact(line(1500,1920),hills)?.island.name,'Alture Sud');
  assert.equal(engine.terrain.contact(line(1900,960),hills),null);
});
test('ridge collision outline follows a contour of the same elevation field',()=>{
  const m=loadContent().campaign.find(m=>m.title.includes('porto tra i rilievi'));
  const source=readFileSync('aces_of_42_cieli_d_europa (2).html','utf8');
  const start=source.indexOf('    function getIslandPeakPolygon('),end=source.indexOf('    function segmentsIntersect(',start);
  const c={};vm.runInNewContext(source.slice(start,end)+';this.poly=getIslandPeakPolygon;',c);
  for(const ridge of m.islands)for(const p of c.poly(ridge))assert.ok(Math.abs(context.TacticalPresentation.terrainElevation(p.x,p.y,m.islands,m.terrainLayout.flatAreas)-.72)<.015);
});
test('fallback bonus presentation contains no emoji',()=>{
  const result=context.TacticalPresentation.abilityDisplay({id:'tight_turn',shortLabel:'Virata'},null);
  assert.equal(result.symbol,'↶');assert.equal(result.label,'Virata');
});
test('training mission introduces controls without active bonuses',()=>{
  const missions=loadContent().campaign;
  assert.equal(missions[0].tutorial,true);assert.equal(missions[0].playerFleet.length,1);
  assert.deepEqual(missions[0].abilityLimits.spitfire,[]);
});
test('chapter coastal objectives have land beneath them and narrative without production notes',()=>{
  const missions=loadContent().campaign;
  for(const mission of missions.slice(1)) assert.doesNotMatch(mission.story,/episodio immaginario|ispirato/i);
  for(const mission of missions.filter(m=>m.objective.type==='protect_targets')){
    if(mission.id==='capitolo1-blitz') continue;
    assert.equal(mission.terrainLayout.type,'coast_left');
    for(const g of mission.groundUnits) assert.ok(g.x < context.TacticalPresentation.shoreX(g.y,mission.terrainLayout), `${mission.title}: ${g.name}`);
  }
});
test('Blitz takes place above a distinct night city',()=>{
  const mission=loadContent().campaign.find(m=>m.id==='capitolo1-blitz');
  assert.equal(mission.visualTheme,'night');
  assert.equal(mission.terrainLayout.type,'inland_plain');
  assert.equal(mission.groundUnits.find(g=>g.id===mission.objective.targetId).visualType,'city');
});
test('campaign maps use a consistent angled chart and place the coastal airfield on flat ground',()=>{
  const missions=loadContent().campaign;
  assert.ok(missions.every(m=>m.gridRotation===15));
  const mission=missions.find(m=>m.id==='capitolo1-allarme');
  const base=mission.groundUnits.find(g=>g.id===mission.objective.targetId);
  assert.equal(base.visualType,'chart_airfield');
  assert.ok(mission.terrainLayout.flatAreas.some(a=>a.x===base.x&&a.y===base.y&&a.radius>=100));
});
test('night river and roads form a continuous chart over the entire map',()=>{
 const m=loadContent().campaign.find(m=>m.id==='capitolo1-blitz');
 const layout=context.TacticalPresentation.nightLayout(2560,1920,m.terrainLayout.nightMap);
 assert.ok(layout.river[0].x<0);assert.ok(layout.river.at(-1).x>2560);
 assert.ok(layout.roads.some(r=>r[0].x<0&&r.at(-1).x>2560));
 assert.ok(layout.districts.some(d=>Math.hypot(d.x-590,d.y-960)<150));
});

test('night chart and city target draw with the canvas API',()=>{
 const calls=[];const gradient={addColorStop(){}};
 const ctx=new Proxy({}, {get(target,key){if(key==='createLinearGradient')return ()=>gradient;return (...args)=>calls.push([key,...args]);},set(){return true;}});
 const m=loadContent().campaign.find(m=>m.id==='capitolo1-blitz');
 context.TacticalPresentation.nightCity(ctx,2560,1920,m.terrainLayout.nightMap);
 context.TacticalPresentation.groundSymbol(ctx,{x:590,y:960,team:'player',unitType:'base',visualType:'city'});
 assert.ok(calls.some(c=>c[0]==='fill'&&c[1] instanceof context.Path2D));
 assert.ok(calls.some(c=>c[0]==='lineTo'&&c[1]>2560));
 assert.ok(calls.some(c=>c[0]==='arc'&&c[3]===45));
});

test('coastal airfield is on flat land near the shoreline and has room for a runway',()=>{
 const m=loadContent().campaign.find(m=>m.id==='capitolo1-allarme');
 const base=m.groundUnits.find(g=>g.id===m.objective.targetId);
 const distance=context.TacticalPresentation.shoreX(base.y,m.terrainLayout)-base.x;
 assert.ok(distance>=130&&distance<=280);
 assert.ok(m.terrainLayout.flatAreas.some(a=>a.x===base.x&&a.y===base.y&&a.radius>=160));
});
test('Blitz geography is authored in mission configuration',()=>{
 const m=loadContent().campaign.find(m=>m.id==='capitolo1-blitz');
 assert.ok(m.terrainLayout.nightMap.river.length>=5);
 const layout=context.TacticalPresentation.nightLayout(2560,1920,m.terrainLayout.nightMap);
 assert.equal(layout.river[1].x,m.terrainLayout.nightMap.river[1][0]);
});

test('night map draws its grid above the dark background and aligns its compass',()=>{
 const build=readFileSync('src/game.js.in','utf8');
 assert.match(build,/nightCity\(ctx, MAP_WIDTH, MAP_HEIGHT, state\.terrainLayout\?\.nightMap\);\s*}\s*if \([^\n]+\) TacticalPresentation\.trainingChart/);
 const src=readFileSync('src/presentation.js','utf8');
 assert.match(src,/ctx\.rotate\(gridRotation\*Math\.PI\/180\);ctx\.strokeStyle/);
 assert.match(build,/TacticalPresentation\.nightCloud/);
});

test('map scale uses the same rotation as the chart grid',()=>{
 const rotations=[];const ctx=new Proxy({}, {get(target,key){if(key==='rotate')return angle=>rotations.push(angle);return ()=>{};},set(){return true;}});
 context.TacticalPresentation.chartDeskDetails(ctx,2560,1920,'4',15);
 assert.ok(rotations.some(angle=>Math.abs(angle-15*Math.PI/180)<1e-10));
});
