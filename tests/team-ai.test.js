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
test('la valutazione conserva i vincoli del bersaglio già agganciato',()=>{
 const c=setup(),enemy=c.state.planes.find(p=>p.id==='e1');enemy.weaponTargets={front:'p'};
 const original=c.Weapons.select;let observed=false;
 c.Weapons.select=(shooter,...rest)=>{if(shooter.id==='e1'&&shooter.weaponTargets?.front==='p')observed=true;return original(shooter,...rest);};
 c.planEnemyTurnsTeam();assert.equal(observed,true);assert.equal(enemy.weaponTargets.front,'p');
});
