import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup(runnerTeam='enemy',count=2){
  const plane=(id,team,x,y)=>({id,team,planeClass:'fighter',alive:true,x,y,angle:0,hp:100,maxHp:100,abilityCooldowns:{}});
  const enemies=Array.from({length:count},(_,i)=>plane('e'+i,'enemy',500,600+i*100));
  const runner={...plane('b1',runnerTeam,1400,800),autonomous:true};
  const player=runnerTeam==='player'?runner:plane('p1','player',1300,800);
  for(const key of ['plan','activeAbilityId','fireAbilityId','weaponTargets']){
    Object.defineProperty(player,key,{get(){throw Error('private '+key);},enumerable:true});
  }
  const state={planes:[...enemies,...(runnerTeam==='player'?[runner]:[runner,player])],
    currentObjective:{type:'finale',runnerTeam,bomberIds:['b1'],missingIds:['m1'],required:1,
      corridorIds:['flak1'],interceptIds:['e0'],exit:{x:3300,y:1200,radius:300}},
    finaleCorridorOpen:true,groundUnits:[{id:'flak1',alive:true,x:2000,y:800}],
    portZones:[],turn:10,enemyAbilityLimits:{},currentMissionData:{cloudBanks:[]}};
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
  return {c,state,enemies,runner};
}

test('la scorta segue anche i compagni autonomi',()=>{
  const {c,enemies}=setup();
  c.planEnemyTurnsTeam();
  assert.ok(enemies.every(p=>p.plan&&p.plan.endX>p.x));
});

test('i gruppi numerosi pianificano senza leggere ordini privati',()=>{
  const {c,enemies}=setup('player',13);
  c.planEnemyTurnsTeam();
  assert.ok(enemies.every(p=>p.plan));
});
