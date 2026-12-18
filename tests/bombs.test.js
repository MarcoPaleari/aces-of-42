import {loadContent} from '../scripts/content-loader.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function setup(){
 const plane={id:'b',team:'enemy',alive:true,x:0,y:0,planeClass:'bomber',weaponStats:{bombDamage:55,bombRadius:45}};
 const target={id:'base',team:'player',alive:true,x:20,y:0,hp:100};
 const state={turn:1,planes:[plane],groundUnits:[target]};let explosions=0;
 const c={state,getPlaneStats:p=>p.weaponStats,triggerExplosion(){explosions++},spawnFloatingText(){}};
 vm.runInNewContext(readFileSync('src/bombs.js','utf8'),c);return {c,state,plane,target,explosions:()=>explosions};
}
test('a bomber damages a ground target underneath only once per turn',()=>{const {c,state,target}=setup();c.Bombs.step();c.Bombs.step();assert.equal(target.hp,45);state.turn++;c.Bombs.step();assert.equal(target.hp,0);assert.equal(target.alive,false);});
test('bombs do not affect friendly, distant or airborne units',()=>{const {c,state,target}=setup();target.team='enemy';state.planes.push({id:'fighter',team:'player',alive:true,x:0,y:0,hp:100,weaponStats:{}});c.Bombs.step();assert.equal(target.hp,100);assert.equal(state.planes[1].hp,100);target.team='player';target.x=80;c.Bombs.step();assert.equal(target.hp,100);});
test('only bombers have powerful bombs and forward guns are weak against structures',()=>{
 const aircraft=loadContent().aircraft;
 for(const p of Object.values(aircraft)){
  if(p.renderClass==='transport'){
    assert.deepEqual(p.weapons,[]);assert.equal(p.bombDamage,undefined);continue;
  }
  const front=p.weapons.find(w=>w.id==='front');
  assert.ok(front.groundDamage<front.airDamage*.2);
  if(p.renderClass==='bomber')assert.ok(p.bombDamage>=50&&p.bombRadius>0);else assert.equal(p.bombDamage,undefined);
 }
});
