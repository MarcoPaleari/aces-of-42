import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const game=readFileSync('src/game.js.in','utf8');
const flight=game.slice(game.indexOf('    function computeRawFlightPlan('),game.indexOf('    // --- STATO GLOBALE DEL GIOCO ---'));
const read=name=>readFileSync(`src/${name}.js`,'utf8');
function setup(difficulty){
  const mission=JSON.parse(readFileSync('content/missions/13-il-valico.json'));
  const islands=mission.islands.map(v=>({...v,peakPoly:Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2,r=v.baseR*v.peakScale*(1+.16*Math.sin(a*3+v.seed)+.09*Math.cos(a*5-v.seed*1.7));return {x:v.x+Math.cos(a)*r,y:v.y+Math.sin(a)*r*.84};})}));
  const enemy={id:'e',team:'enemy',alive:true,x:1100,y:1160,angle:0,planeClass:'bf109',hp:90,maxHp:90,abilityCooldowns:{}};
  const player={id:'p',team:'player',alive:true,x:2500,y:1160,angle:Math.PI,planeClass:'spitfire',hp:95,maxHp:95};
  const stats=JSON.parse(readFileSync('content/aircraft/bf109.json'));stats.abilities=[];
  const state={planes:[enemy,player],islands,windStreams:[],enemyAbilityLimits:{bf109:[]},portZones:[],groundUnits:[],currentObjective:{type:'eliminate_all'}};
  const c={state,Math,MAP_WIDTH:mission.mapSize.width,MAP_HEIGHT:mission.mapSize.height,document:{getElementById:()=>({value:difficulty})},getPlaneStats:()=>stats,getActiveAbilityObj:()=>null,getWindAt:()=>({wx:0,wy:0}),dist:(x,y,a,b)=>Math.hypot(x-a,y-b),normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),hasClearLineOfSight:()=>true,planEnemyTurnsLegacy:()=>{throw Error('fallback inatteso')}};
  vm.runInNewContext([read('boundary'),read('terrain'),flight,read('tactics'),read('weapons'),read('team-ai')].join('\n'),c);
  return {c,enemy,stats};
}
function escape(c,plane,plan,depth){
  if(plan.boundaryHit!=null||plan.terrainHit!=null)return false;
  if(!depth)return true;
  const next={...plane,x:plan.endX,y:plan.endY,angle:plan.endAngle,activeAbilityId:null},stats=c.getPlaneStats(next);
  return [0,-.5,.5,-1,1].some(turn=>[stats.minSpeed,stats.maxSpeed].some(distance=>{
    const angle=next.angle+turn*stats.maxTurnAngle;
    return escape(c,next,c.computeFlightPlan(next,next.x+Math.cos(angle)*distance,next.y+Math.sin(angle)*distance),depth-1);
  }));
}
for(const difficulty of ['veterano','asso','barone'])test(`${difficulty}: rotta e due manovre successive praticabili nella gola`,()=>{
  const {c,enemy}=setup(difficulty);let calls=0;const actual=c.computeFlightPlan;
  c.computeFlightPlan=(...args)=>{calls++;return actual(...args);};
  c.planEnemyTurnsTeam();
  assert.ok(enemy.plan);assert.ok(escape(c,enemy,enemy.plan,2));
  assert.ok(calls<12000,`ricerca troppo costosa: ${calls} rotte`);
});
test('la previsione usa la curva completa: una rotta contro lo sperone è respinta',()=>{
  const {c,enemy,stats}=setup('veterano');
  const p={...enemy,x:1390};const plan=c.computeFlightPlan(p,p.x+stats.maxSpeed,p.y);
  assert.ok(plan.terrainHit);assert.equal(escape(c,p,plan,2),false);
});
