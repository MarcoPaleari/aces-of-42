import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function setup(){
 const player={id:'p',team:'player',alive:true,x:1100,y:900,angle:Math.PI,planeClass:'fighter',hp:100,maxHp:100,abilityCooldowns:{}};
 Object.defineProperty(player,'plan',{get(){throw Error('lettura della rotta del giocatore');},enumerable:true});
 const enemy=id=>({id,team:'enemy',alive:true,x:500,y:id==='e1'?800:1000,angle:0,planeClass:'fighter',hp:100,maxHp:100,abilityCooldowns:{}});
 const state={planes:[player,enemy('e1'),enemy('e2')],enemyAbilityLimits:{fighter:[]},portZones:[],groundUnits:[],currentObjective:{type:'eliminate_all'}};
 const stats={minSpeed:100,maxSpeed:200,maxTurnAngle:1,gunRange:300,gunHalfAngle:.6,damagePerHit:2,groundDamageMult:1,turretRange:0,abilities:[]};
 const context={state,Math,MAP_WIDTH:2560,MAP_HEIGHT:1920,document:{getElementById:()=>({value:'barone'})},getPlaneStats:()=>stats,dist:(x,y,a,b)=>Math.hypot(x-a,y-b),normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),hasClearLineOfSight:()=>true,computeFlightPlan:(p,x,y)=>({endX:x,endY:y,endAngle:Math.atan2(y-p.y,x-p.x),boundaryHit:null,terrainHit:null}),planEnemyTurnsLegacy:()=>{throw Error('fallback inatteso')}};
 vm.runInNewContext(readFileSync('src/tactics.js','utf8')+'\n'+readFileSync('src/weapons.js','utf8')+'\n'+readFileSync('src/team-ai.js','utf8'),context);
 return context;
}
test('la pianificazione produce rotte per tutta la squadra senza leggere la rotta alleata',()=>{
 const c=setup();c.planEnemyTurnsTeam();for(const p of c.state.planes.filter(p=>p.team==='enemy')){assert.ok(p.plan);assert.equal(p.activeAbilityId,null);}
});
test('la ricerca proietta copie senza spostare gli aerei reali',()=>{
 const c=setup(),before=c.state.planes.map(p=>[p.x,p.y,p.angle]);c.planEnemyTurnsTeam();assert.deepEqual(c.state.planes.map(p=>[p.x,p.y,p.angle]),before);
});
test('la valutazione tattica consulta le stesse postazioni del combattimento',()=>{
 const c=setup(),original=c.Weapons.select;let calls=0;c.Weapons.select=(...args)=>{calls++;return original(...args);};c.planEnemyTurnsTeam();assert.ok(calls>0);
});
test('a bomber plots a route over a protected ground objective',()=>{
 const c=setup(),b=c.state.planes.find(p=>p.id==='e1');b.planeClass='bomber';b.x=500;b.y=800;b.angle=0;
 c.state.planes.find(p=>p.id==='e2').alive=false;c.state.currentObjective={type:'protect_targets',targetId:'base'};
 c.state.groundUnits=[{id:'base',team:'player',alive:true,x:680,y:800}];c.state.enemyAbilityLimits={bomber:[]};
 const stats={minSpeed:100,maxSpeed:200,maxTurnAngle:1,gunRange:100,gunHalfAngle:.4,damagePerHit:1,groundDamageMult:.12,turretRange:0,abilities:[],renderClass:'bomber',bombRadius:45,bombDamage:55};
 c.getPlaneStats=p=>p.id==='e1'?stats:{...stats,renderClass:'fighter',bombRadius:0};
 c.computeFlightPlan=(p,x,y)=>({p0:{x:p.x,y:p.y},p1:{x:p.x+(x-p.x)/3,y:p.y+(y-p.y)/3},p2:{x:p.x+2*(x-p.x)/3,y:p.y+2*(y-p.y)/3},p3:{x,y},endX:x,endY:y,endAngle:Math.atan2(y-p.y,x-p.x),boundaryHit:null,terrainHit:null});
 c.cubicBezier=(a,b,c,d,t)=>({x:(1-t)**3*a.x+3*(1-t)**2*t*b.x+3*(1-t)*t*t*c.x+t**3*d.x,y:(1-t)**3*a.y+3*(1-t)**2*t*b.y+3*(1-t)*t*t*c.y+t**3*d.y});
 c.planEnemyTurnsTeam();let closest=Infinity;for(let i=0;i<=24;i++){const p=c.cubicBezier(b.plan.p0,b.plan.p1,b.plan.p2,b.plan.p3,i/24);closest=Math.min(closest,Math.hypot(p.x-680,p.y-800));}
 assert.ok(closest<=stats.bombRadius);
});
test('la valutazione conserva i vincoli del bersaglio già agganciato',()=>{
 const c=setup(),enemy=c.state.planes.find(p=>p.id==='e1');enemy.weaponTargets={front:'p'};
 const original=c.Weapons.select;let observed=false;
 c.Weapons.select=(shooter,...rest)=>{if(shooter.id==='e1'&&shooter.weaponTargets?.front==='p')observed=true;return original(shooter,...rest);};
 c.planEnemyTurnsTeam();assert.equal(observed,true);assert.equal(enemy.weaponTargets.front,'p');
});

test('AI bomber can pursue a moving ground target even with no enemy aircraft',()=>{
 const c=setup();c.state.planes.find(p=>p.team==='player').alive=false;const bomber=c.state.planes.find(p=>p.id==='e1');bomber.planeClass='ju88';c.state.planes.find(p=>p.id==='e2').alive=false;
 c.state.currentObjective={type:'convoy',attackerTeam:'enemy',targetId:'ship'};c.state.groundUnits=[{id:'ship',team:'player',alive:true,x:850,y:800}];
 const stats={minSpeed:100,maxSpeed:200,maxTurnAngle:1,gunRange:100,gunHalfAngle:.4,damagePerHit:1,groundDamageMult:.12,turretRange:0,abilities:[],renderClass:'bomber',bombRadius:45,bombDamage:55};c.getPlaneStats=()=>stats;
 c.computeFlightPlan=(p,x,y)=>({p0:{x:p.x,y:p.y},p1:{x:p.x+(x-p.x)/3,y:p.y+(y-p.y)/3},p2:{x:p.x+2*(x-p.x)/3,y:p.y+2*(y-p.y)/3},p3:{x,y},endX:x,endY:y,endAngle:Math.atan2(y-p.y,x-p.x),boundaryHit:null,terrainHit:null});
 c.cubicBezier=(a,b,c,d,t)=>({x:(1-t)**3*a.x+3*(1-t)**2*t*b.x+3*(1-t)*t*t*c.x+t**3*d.x,y:(1-t)**3*a.y+3*(1-t)**2*t*b.y+3*(1-t)*t*t*c.y+t**3*d.y});
 c.planEnemyTurnsTeam();assert.ok(bomber.plan);assert.ok(bomber.plan.endX>bomber.x);
});
test('AI escaping bomber chooses a route toward the exit',()=>{
 const c=setup(),b=c.state.planes.find(p=>p.id==='e1');b.planeClass='ju88';b.angle=Math.PI;c.state.planes.find(p=>p.id==='e2').alive=false;
 c.state.currentObjective={type:'escape',attackerTeam:'enemy',bomberIds:['e1'],exit:{x:50,y:800,radius:100}};
 const stats={minSpeed:100,maxSpeed:200,maxTurnAngle:1,gunRange:100,gunHalfAngle:.4,damagePerHit:1,groundDamageMult:.12,turretRange:0,abilities:[],renderClass:'bomber'};c.getPlaneStats=()=>stats;c.planEnemyTurnsTeam();
 assert.ok(b.plan);assert.ok(b.plan.endX<b.x);
});
for(const attackerTeam of ['enemy','player'])test(`convoy ${attackerTeam==='enemy'?'attacker':'defender'} prioritizes the moving ship`,()=>{
 const route=objective=>{const c=setup(),e=c.state.planes.find(p=>p.id==='e1');c.state.planes.find(p=>p.id==='e2').alive=false;
  c.state.currentObjective=objective?{type:'convoy',attackerTeam,targetId:'ship'}:{type:'eliminate_all'};
  c.state.groundUnits=[{id:'ship',team:attackerTeam==='enemy'?'player':'enemy',alive:true,x:500,y:1150,motion:{x:500,y:1600,speed:150}}];
  c.planEnemyTurnsTeam();return e.plan;};
 const baseline=route(false),convoy=route(true);
 assert.ok(convoy.endY>baseline.endY,`convoy ${convoy.endY} should turn toward the ship more than ${baseline.endY}`);
});
test('a destroyed convoy target does not influence aircraft routes',()=>{
 const c=setup();c.state.planes.find(p=>p.id==='e2').alive=false;c.state.currentObjective={type:'convoy',attackerTeam:'player',targetId:'ship'};
 c.state.groundUnits=[{id:'ship',team:'enemy',alive:false,x:500,y:1500}];c.planEnemyTurnsTeam();const y=c.state.planes.find(p=>p.id==='e1').plan.endY;
 c.state.currentObjective={type:'eliminate_all'};c.planEnemyTurnsTeam();assert.equal(c.state.planes.find(p=>p.id==='e1').plan.endY,y);
});

test('AI osserva una sola volta per turno e non legge bonus o ordini privati',()=>{
  const c=setup(),p=c.state.planes[0];
  for(const key of ['activeAbilityId','fireAbilityId','customPlanned','weaponTargets']){
    Object.defineProperty(p,key,{enumerable:true,get(){throw Error(key);}});
  }
  c.state.turn=1;c.planEnemyTurnsTeam();
  const first=c.state.planes[1].plan;
  c.planEnemyTurnsTeam();
  assert.deepEqual(c.state.planes[1].plan,first);
});
test('Asso considera il fuoco durante un incrocio anche quando gli estremi sono liberi',()=>{
  const c=setup(),original=c.Weapons.select;
  c.state.planes[2].alive=false;
  c.computeFlightPlan=(p,x,y)=>({p0:p,p1:p,p2:{x,y},p3:{x,y},endX:x,endY:y,endAngle:0,boundaryHit:null,terrainHit:null});
  c.cubicBezier=(a,b,d,e)=>({x:(a.x+e.x)/2,y:(a.y+e.y)/2});
  c.cubicBezierTangent=()=>0;
  let midChecks=0;
  c.Weapons.select=(p,w,air,...rest)=>{
    if(p.id==='p'&&p.x===1025)midChecks++;
    return original(p,w,air,...rest);
  };
  c.planEnemyTurnsTeam();
  assert.ok(midChecks>0);
});

test('Asso sceglie intercettazioni diverse a parità di posizione se cambia la storia delle virate',()=>{
  function intercept(sign){
    const c=setup(),p=c.state.planes[0],e=c.state.planes[1];
    c.state.planes[2].alive=false;
    e.y=900;
    for(let turn=1;turn<=3;turn++){
      c.state.turn=turn;
      p.x=1000+(3-turn)*170;
      p.angle=Math.PI+sign*(3-turn)*.65;
      c.planEnemyTurnsTeam();
    }
    return e.plan.endY;
  }
  assert.notEqual(intercept(1),intercept(-1));
});
