import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function make(){const c={state:{planes:[],groundUnits:[],currentObjective:{},turn:1,gasClouds:[]},Math,applyDamage(p,d){p.hp-=d;if(p.hp<=0)p.alive=false;}};vm.runInNewContext(readFileSync('src/act2-world.js','utf8'),c);return c;}
test('ships advance toward a destination and become arrived',()=>{const c=make(),ship={id:'ship',alive:true,x:0,y:0,motion:{x:10,y:0,speed:10,arrivalRadius:1}};c.state.groundUnits=[ship];c.Act2World.step(1,1);assert.equal(ship.arrived,true);assert.equal(ship.x,10);});
test('a bomber reaching the exit is escaped rather than destroyed',()=>{const c=make(),p={id:'b',alive:true,x:5,y:5};c.state.planes=[p];c.state.currentObjective={type:'escape',bomberIds:['b'],exit:{x:5,y:5,radius:10}};c.Act2World.step(0,0);assert.equal(p.escaped,true);assert.equal(p.alive,false);});
test('gas affects opponents, not its owner or allies, and expires',()=>{const c=make(),owner={id:'p',team:'player',alive:true,x:0,y:0,hp:100,activeAbilityId:'gas'},friend={id:'f',team:'player',alive:true,x:0,y:0,hp:100},enemy={id:'e',team:'enemy',alive:true,x:0,y:0,hp:100};c.state.planes=[owner,friend,enemy];c.Act2World.step(.5,.2);assert.equal(friend.hp,100);assert.ok(enemy.hp<100);owner.activeAbilityId=null;c.Act2World.step(10,.2);assert.equal(c.state.gasClouds.length,0);});
