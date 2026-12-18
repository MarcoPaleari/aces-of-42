import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup(attackerTeam='enemy'){
  const plane=(id,team,planeClass,x,y)=>({id,team,planeClass,x,y,angle:0,alive:true,hp:100,maxHp:100,abilityCooldowns:{}});
  const bomber=plane('b','enemy','bomber',500,800);
  const fighter=plane('f','enemy','fighter',500,1000);
  const player=plane('p','player','bomber',1100,800);
  for(const key of ['plan','activeAbilityId','fireAbilityId','weaponTargets']){
    Object.defineProperty(player,key,{get(){throw Error('private '+key);},enumerable:true});
  }
  const column={id:'column',team:attackerTeam==='enemy'?'player':'enemy',alive:true,x:1800,y:800};
  const state={planes:[bomber,fighter,player],groundUnits:[column,
    {id:'west',alive:true,x:850,y:800},{id:'east',alive:true,x:1400,y:1400}],
    currentObjective:{type:'bridges',attackerTeam,targetId:'column',bridgeIds:['west','east'],engineId:'loco',trainIds:['aa1','aa2']},
    portZones:[],enemyAbilityLimits:{},turn:1};
  const stats=p=>({minSpeed:100,maxSpeed:200,maxTurnAngle:1,gunRange:100,gunHalfAngle:.4,
    damagePerHit:1,groundDamageMult:1,turretRange:0,abilities:[],bombRadius:p.planeClass==='bomber'?50:0,
    renderClass:p.planeClass});
  const c={state,Math,MAP_WIDTH:3600,MAP_HEIGHT:2400,document:{getElementById:()=>({value:'asso'})},
    getPlaneStats:stats,dist:(x,y,a,b)=>Math.hypot(x-a,y-b),normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),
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
  return {c,state,bomber,fighter,column};
}

test('il pianificatore sceglie un attraversamento raggiungibile',()=>{
  const {c,bomber}=setup();
  c.planEnemyTurnsTeam();
  assert.ok(bomber.plan.endX>bomber.x);
  assert.ok(Math.abs(bomber.plan.endY-800)<50);
});

test('dopo il bivio ignora il ponte non impegnato',()=>{
  const {c,bomber,column}=setup();
  column.bridgeCommitted='east';
  column.x=2300;column.y=1800;
  c.planEnemyTurnsTeam();
  assert.ok(bomber.plan.endY>bomber.y);
});

test('la difesa anticipa i velivoli diretti alla colonna senza leggerne gli ordini',()=>{
  const {c,bomber,fighter}=setup('player');
  bomber.alive=false;
  c.planEnemyTurnsTeam();
  assert.ok(fighter.plan.endX>fighter.x);
  assert.ok(fighter.plan.endY<fighter.y,JSON.stringify(fighter.plan));
});
