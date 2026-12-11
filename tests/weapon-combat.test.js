import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function setup(){
  const front={id:'front',position:{forward:0,right:0},angle:0,halfAngle:Math.PI/4,range:100,airDamage:10,groundDamage:5,retarget:'when_invalid',allowFocus:true,abilityNoFire:true};
  const rear={...front,id:'rear',angle:Math.PI,groundDamage:0,abilityNoFire:false};
  const shooter={id:'s',team:'player',alive:true,x:0,y:0,angle:0,hp:100,weaponStats:{weapons:[front]}};
  const air=(id,x,y,team='enemy')=>({id,team,alive:true,x,y,hp:100,weaponStats:{weapons:[]}});
  const state={planes:[shooter],groundUnits:[],tracers:[]};
  const c={state,Math,getPlaneStats:p=>p.weaponStats,getActiveAbilityObj:p=>p.ability||null,hasClearLineOfSight:()=>true,audio:{playGunshot(){}},applyDamage:(t,d)=>{t.hp-=d;if(t.hp<=0)t.alive=false;},triggerExplosion(){},spawnFloatingText(){}};
  for(const file of ['src/weapons.js','src/weapon-combat.js'])vm.runInNewContext(readFileSync(file,'utf8'),c);
  return {c,state,shooter,front,rear,air};
}
test('one station deals damage to only one target during a combat tick',()=>{
  const {c,state,air}=setup(),a=air('a',30,0),b=air('b',50,0);state.planes.push(a,b);c.WeaponCombat.resolve();assert.equal(a.hp,90);assert.equal(b.hp,100);
});
test('two independent stations apply damage to separate targets',()=>{
  const {c,state,shooter,rear,air}=setup(),a=air('a',30,0),b=air('b',-30,0);shooter.weaponStats.weapons.push(rear);state.planes.push(a,b);c.WeaponCombat.resolve();assert.equal(a.hp,90);assert.equal(b.hp,90);
});
test('different stations can concentrate damage on the same target',()=>{
  const {c,state,shooter,front,air}=setup(),a=air('a',30,0);shooter.weaponStats.weapons.push({...front,id:'other'});state.planes.push(a);c.WeaponCombat.resolve();assert.equal(a.hp,80);
});
test('focus can be disabled while two stations engage separate aircraft',()=>{
  const {c,state,shooter,front,air}=setup(),a=air('a',30,0),b=air('b',50,0);shooter.weaponStats.weapons=[{...front,allowFocus:false},{...front,id:'other',allowFocus:true}];state.planes.push(a,b);c.WeaponCombat.resolve();assert.equal(a.hp,90);assert.equal(b.hp,90);
});
test('a destroyed aircraft cannot fire later in the same combat tick',()=>{
  const {c,state,shooter,front,air}=setup(),enemy=air('enemy',30,0);shooter.weaponStats.weapons[0]={...front,airDamage:200};enemy.weaponStats.weapons=[{...front,angle:Math.PI}];state.planes.push(enemy);c.WeaponCombat.resolve();assert.equal(shooter.hp,100);assert.equal(enemy.alive,false);
});
test('ground damage uses the configured value and obstruction prevents damage',()=>{
  const {c,state}=setup(),g={id:'g',team:'enemy',alive:true,x:30,y:0,hp:100};state.groundUnits=[g];c.hasClearLineOfSight=()=>false;c.WeaponCombat.resolve();assert.equal(g.hp,100);c.hasClearLineOfSight=()=>true;c.WeaponCombat.resolve();assert.equal(g.hp,95);
});
test('switching targets replaces the old tracer for the same station',()=>{
  const {c,state,air}=setup(),a=air('a',30,0),b=air('b',50,0);state.planes.push(a,b);c.WeaponCombat.resolve();
  a.alive=false;c.WeaponCombat.resolve();assert.equal(state.tracers.filter(t=>t.weaponKey==='s:front').length,1);assert.equal(b.hp,90);
});
test('a no-fire manoeuvre disables only stations configured to obey it',()=>{
  const {c,state,shooter,rear,air}=setup(),a=air('a',30,0),b=air('b',-30,0);shooter.ability={noFire:true};shooter.weaponStats.weapons.push(rear);state.planes.push(a,b);c.WeaponCombat.resolve();assert.equal(a.hp,100);assert.equal(b.hp,90);
});

test('an actual air shot records an engagement',()=>{
 const {c,state,air}=setup();state.turn=3;state.planes.push(air('enemy',30,0));c.WeaponCombat.resolve();assert.equal(state.lastAirEngagementTurn,3);
});
test('ground fire alone is not an air engagement',()=>{
 const {c,state}=setup();state.groundUnits=[{id:'base',x:30,y:0,team:'enemy',alive:true,hp:100}];c.WeaponCombat.resolve();assert.equal(state.lastAirEngagementTurn,undefined);
});
