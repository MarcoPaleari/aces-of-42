import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup(){
  const jet={id:'j',team:'enemy',planeClass:'me262',alive:true,x:1000,y:1200,angle:0,hp:100,maxHp:100,abilityCooldowns:{}};
  const bomber={id:'b',team:'player',planeClass:'b25',alive:true,x:1400,y:1200,angle:0,hp:100,maxHp:100};
  for(const key of ['plan','activeAbilityId','fireAbilityId','weaponTargets']){
    Object.defineProperty(bomber,key,{get(){throw Error('private '+key);},enumerable:true});
  }
  const state={planes:[jet,bomber],portZones:[],groundUnits:[],turn:5,enemyAbilityLimits:{},
    currentMissionData:{cloudBanks:[{x:1400,y:1200,rx:150,ry:100}]},
    currentObjective:{type:'escape',attackerTeam:'player',bomberIds:['b'],exit:{x:3300,y:1200,radius:270}}};
  const stats={minSpeed:120,maxSpeed:250,maxTurnAngle:1,gunRange:100,gunHalfAngle:.4,
    damagePerHit:1,groundDamageMult:1,turretRange:0,abilities:[]};
  const c={state,Math,MAP_WIDTH:3600,MAP_HEIGHT:2400,document:{getElementById:()=>({value:'veterano'})},
    getPlaneStats:()=>stats,dist:(x,y,a,b)=>Math.hypot(x-a,y-b),normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),
    hasClearLineOfSight:()=>true,planEnemyTurnsLegacy:()=>{throw Error('fallback');}};
  c.computeFlightPlan=(p,x,y)=>{
    const angle=Math.atan2(y-p.y,x-p.x),length=Math.max(120,Math.min(250,Math.hypot(x-p.x,y-p.y)));
    const endX=p.x+Math.cos(angle)*length,endY=p.y+Math.sin(angle)*length;
    return {p0:{x:p.x,y:p.y},p1:{x:p.x+Math.cos(p.angle)*length*.42,y:p.y+Math.sin(p.angle)*length*.42},
      p2:{x:endX-Math.cos(angle)*length*.42,y:endY-Math.sin(angle)*length*.42},p3:{x:endX,y:endY},
      endX,endY,endAngle:angle,boundaryHit:null,terrainHit:null};
  };
  vm.runInNewContext(['src/cloud-cover.js','src/tactics.js','src/weapons.js','src/team-ai.js'].map(f=>readFileSync(f,'utf8')).join('\n'),c);
  return {c,state,jet,bomber};
}

test('un contatto nella nube non modifica la rotta della squadra',()=>{
  const {c,jet,bomber}=setup();
  c.planEnemyTurnsTeam();const hidden=jet.plan;
  bomber.alive=false;c.planEnemyTurnsTeam();
  assert.deepEqual(jet.plan,hidden);
});

test('il jet disimpegna dopo il passaggio con il contatto alle spalle',()=>{
  const {c,state,jet,bomber}=setup();
  state.currentMissionData.cloudBanks=[];
  bomber.x=700;
  c.planEnemyTurnsTeam();
  assert.ok(jet.plan.endX>jet.x);
});
