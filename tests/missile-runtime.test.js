import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function setup(){
  const p={id:'p',team:'player',alive:true,x:0,y:0,angle:0},e={id:'e',team:'enemy',alive:true,x:200,y:0,angle:Math.PI,hp:100};
  const state={planes:[p,e]};
  const c={state,Math,MAP_WIDTH:2560,MAP_HEIGHT:1920,dist:(x,y,a,b)=>Math.hypot(x-a,y-b),normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),getActiveAbilityObj:()=>null,hasClearLineOfSight:()=>true,getTerrainImpactPoint:()=>null,spawnFloatingText(){},applyDamage:(target,d)=>{target.hp-=d;}};
  for(const file of ['src/missiles.js','src/missile-runtime.js'])vm.runInNewContext(readFileSync(file,'utf8'),c);
  c.MissileRuntime.init({missileSystem:{speed:100,maxTurnRate:1,maxLifetime:5,maxDistance:400,damage:30,hitRadius:5,launchRange:300,launchHalfAngle:1,lostTarget:'self_destruct'},missileLoadout:{p:1}});
  c.MissileRuntime.equip(p);c.MissileRuntime.equip(e);return {c,state,p,e};
}
test('ordered launch consumes ammunition and damages the target',()=>{
  const {c,state,p,e}=setup();state.missileOrders.p='e';c.MissileRuntime.launch();assert.equal(p.missilesRemaining,0);assert.equal(state.missiles.length,1);
  for(let i=0;i<30;i++)c.MissileRuntime.step(.1);
  assert.equal(e.hp,70);assert.equal(state.missiles.length,0);
});
test('invalid range does not consume ammunition',()=>{
  const {c,state,p,e}=setup();e.x=500;state.missileOrders.p='e';c.MissileRuntime.launch();assert.equal(p.missilesRemaining,1);assert.equal(state.missiles.length,0);
});
test('a terrain impact stops a missile before it can damage the target',()=>{
  const {c,state,e}=setup();state.missileOrders.p='e';c.MissileRuntime.launch();c.getTerrainImpactPoint=()=>({x:1,y:0});c.MissileRuntime.step(.1);
  assert.equal(state.missiles.length,0);assert.equal(e.hp,100);
});
