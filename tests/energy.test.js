import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

function setup(hangar=true){
  const data=JSON.parse(readFileSync('content/hangar.json','utf8'));
  const classes=Object.fromEntries(Object.keys(data.profiles).map(id=>[id,{
    minSpeed:140,maxSpeed:300,maxTurnAngle:1.4,damagePerHit:3,
    weapons:[{id:'front',position:{forward:0,right:0},angle:0,halfAngle:.6,range:800,airDamage:3,groundDamage:.3}]
  }]));
  const c={state:{currentMissionData:{isHangar:hangar}},Hangar:{data},PLANE_CLASSES:classes,Math};
  vm.runInNewContext(readFileSync('src/energy.js','utf8'),c);
  return {E:c.Energy,c,classes};
}
const route=(angle=0)=>({endX:220,endY:Math.sin(angle)*200,endAngle:angle,travelDist:200});

test('energia e azioni non si applicano alla campagna',()=>{
  const {E,classes}=setup(false),p={planeClass:'spitfire',x:0,y:0,angle:0};
  E.initPlane(p);assert.equal(p.energy,undefined);
  assert.equal(E.stats(p,classes.spitfire,'agile'),classes.spitfire);
  assert.equal(E.plan(p,route()).endEnergy,undefined);
  assert.equal(E.damageMultiplier(p),1);
});

test('rettilineo recupera, virata e azione consumano, energia limitata',()=>{
  const {E}=setup(),p={planeClass:'spitfire',x:0,y:0,angle:0};
  E.initPlane(p);
  const straight=E.plan(p,route()),turn=E.plan(p,route(1),'agile');
  assert.ok(straight.endEnergy>p.energy);
  assert.ok(turn.endEnergy<p.energy);
  E.apply(p,turn);assert.equal(p.energy,turn.endEnergy);
  p.energy=0;assert.equal(E.actionOptions(p).length,0);
});

test('i sei profili hanno effetti distinti e il primo attacco si consuma',()=>{
  const {E,classes}=setup();
  const make=id=>E.initPlane({planeClass:id,x:0,y:0,angle:0});
  const spit=make('spitfire'),p38=make('p38'),p47=make('p47'),bf=make('bf109'),fw=make('fw190'),jet=make('me262');
  assert.ok(E.stats(spit,classes.spitfire,'agile').maxTurnAngle>1.4);
  assert.ok(E.stats(p38,classes.p38,'dash').maxSpeed>300);
  assert.ok(E.stats(p47,classes.p47,'steady').weapons[0].airDamage>3);
  assert.ok(E.stats(bf,classes.bf109,'climb').maxSpeed>300);
  assert.equal(E.shotMultiplier(bf),1);
  bf.hangarActionId='climb';assert.equal(E.shotMultiplier(bf),1.4);assert.equal(E.shotMultiplier(bf),1);
  E.apply(bf,E.plan(bf,route()));bf.hangarActionId=null;assert.equal(E.shotMultiplier(bf),1);
  bf.hangarActionId='climb';assert.equal(E.shotMultiplier(bf),1.4);
  fw.hangarActionId='brace';fw.plan=E.plan(fw,route());
  assert.ok(E.damageMultiplier(fw)<1);
  assert.ok(E.stats(jet,classes.me262,'surge').maxSpeed>300);
});

test('la deriva trasversale riduce i danni e l’anteprima non modifica lo stato',()=>{
  const {E}=setup(),p=E.initPlane({planeClass:'p38',x:0,y:0,angle:0});
  const before=p.energy;
  p.plan=E.plan(p,{endX:150,endY:130,endAngle:.8,travelDist:200});
  assert.ok(p.plan.hangarExposure>0);
  assert.ok(E.damageMultiplier(p)<1);
  assert.equal(p.energy,before);
});

test('la squadra Hangar valuta azioni e costo usando le stesse rotte',()=>{
  const {E,c,classes}=setup();
  const enemy=E.initPlane({id:'e1',team:'enemy',planeClass:'p47',alive:true,x:800,y:800,angle:0,hp:100,maxHp:100,abilityCooldowns:{}});
  const player=E.initPlane({id:'p1',team:'player',planeClass:'spitfire',alive:true,x:1100,y:800,angle:0,hp:100,maxHp:100});
  c.state.planes=[enemy,player];c.state.portZones=[];c.state.groundUnits=[];c.state.currentObjective={type:'eliminate_all'};
  c.state.enemyAbilityLimits={};c.state.turn=1;c.Math=Math;c.MAP_WIDTH=3200;c.MAP_HEIGHT=2200;
  c.document={getElementById:()=>({value:'veterano'})};
  c.getPlaneStats=p=>E.stats(p,{...classes[p.planeClass],gunRange:800,gunHalfAngle:.6,groundDamageMult:.12,abilities:[]});
  c.dist=(x,y,a,b)=>Math.hypot(x-a,y-b);c.normalizeAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));c.hasClearLineOfSight=()=>true;
  c.computeFlightPlan=(p,x,y)=>{
    const stats=c.getPlaneStats(p),f=E.flight(p,c.normalizeAngle(Math.atan2(y-p.y,x-p.x)-p.angle),Math.hypot(x-p.x,y-p.y),stats);
    const angle=p.angle+f.angleDiff,endX=p.x+Math.cos(angle)*f.travelDist,endY=p.y+Math.sin(angle)*f.travelDist;
    return E.plan(p,{p0:{x:p.x,y:p.y},p1:{x:p.x,y:p.y},p2:{x:endX,y:endY},p3:{x:endX,y:endY},endX,endY,endAngle:angle,travelDist:f.travelDist,boundaryHit:null,terrainHit:null});
  };
  vm.runInNewContext(['src/tactics.js','src/weapons.js','src/team-ai.js'].map(f=>readFileSync(f,'utf8')).join('\n'),c);
  c.planEnemyTurnsTeam();
  assert.ok(Number.isFinite(enemy.plan.endEnergy));
  assert.equal(enemy.hangarActionId,'steady');
});
