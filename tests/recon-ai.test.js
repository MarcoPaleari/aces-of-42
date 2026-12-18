import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup(attackerTeam='enemy'){
  const scout={id:'p1',team:attackerTeam,alive:true,x:500,y:800,angle:0,planeClass:'scout',hp:100,maxHp:100,abilityCooldowns:{}};
  const defender={id:'e2',team:'enemy',alive:true,x:500,y:1100,angle:0,planeClass:'fighter',hp:100,maxHp:100,abilityCooldowns:{}};
  const player=attackerTeam==='enemy'?{...defender,id:'player',team:'player'}:scout;
  for(const key of ['plan','activeAbilityId','fireAbilityId','weaponTargets']){
    Object.defineProperty(player,key,{enumerable:true,get(){throw Error('private '+key);}});
  }
  const sites=[{id:'A',x:850,y:800},{id:'B',x:1400,y:900}];
  for(const g of sites)Object.defineProperty(g,'authentic',{get(){throw Error('unphotographed site');},configurable:true});
  const state={planes:attackerTeam==='enemy'?[scout,defender,player]:[player,defender],
    currentObjective:{type:'recon',attackerTeam,scoutId:'p1',siteIds:['A','B'],exit:{x:200,y:800,radius:100},photoRadius:180},
    reconPhotos:[],groundUnits:sites,portZones:[],enemyAbilityLimits:{},turn:1};
  const stats={minSpeed:100,maxSpeed:200,maxTurnAngle:1,gunRange:100,gunHalfAngle:.4,damagePerHit:1,groundDamageMult:1,turretRange:0,abilities:[]};
  const c={state,Math,MAP_WIDTH:2560,MAP_HEIGHT:1920,document:{getElementById:()=>({value:'asso'})},
    getPlaneStats:()=>stats,dist:(x,y,a,b)=>Math.hypot(x-a,y-b),normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),
    hasClearLineOfSight:()=>true,planEnemyTurnsLegacy:()=>{throw Error('fallback');}};
  c.cubicBezier=(a,b,d,e,t)=>({x:(1-t)**3*a.x+3*(1-t)**2*t*b.x+3*(1-t)*t*t*d.x+t**3*e.x,
    y:(1-t)**3*a.y+3*(1-t)**2*t*b.y+3*(1-t)*t*t*d.y+t**3*e.y});
  c.computeFlightPlan=(p,x,y)=>{
    const angle=Math.atan2(y-p.y,x-p.x),length=Math.max(100,Math.min(200,Math.hypot(x-p.x,y-p.y)));
    const endX=p.x+Math.cos(angle)*length,endY=p.y+Math.sin(angle)*length;
    return {p0:{x:p.x,y:p.y},p1:{x:p.x+Math.cos(p.angle)*length*.42,y:p.y+Math.sin(p.angle)*length*.42},
      p2:{x:endX-Math.cos(angle)*length*.42,y:endY-Math.sin(angle)*length*.42},p3:{x:endX,y:endY},
      endX,endY,endAngle:angle,boundaryHit:null,terrainHit:null};
  };
  vm.runInNewContext(['src/tactics.js','src/weapons.js','src/team-ai.js'].map(f=>readFileSync(f,'utf8')).join('\n'),c);
  return {c,state,scout,defender,sites};
}

test('il ricognitore cerca una foto senza conoscere i siti autentici',()=>{
  const {c,scout}=setup();
  c.planEnemyTurnsTeam();
  assert.ok(scout.plan.endX>scout.x);
  assert.ok(Math.abs(scout.plan.endAngle-scout.angle)<=.22);
});

test('dopo una foto autentica il ricognitore punta al rientro',()=>{
  const {c,state,scout,sites}=setup();
  scout.angle=Math.PI;
  state.reconPhotos=['A'];
  Object.defineProperty(sites[0],'authentic',{value:true});
  c.planEnemyTurnsTeam();
  assert.ok(scout.plan.endX<scout.x);
});

test('gli intercettori anticipano il ricognitore senza leggere ordini privati',()=>{
  const {c,defender}=setup('player');
  c.planEnemyTurnsTeam();
  assert.ok(defender.plan.endX>defender.x);
  assert.ok(defender.plan.endY<defender.y);
});
