import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=f=>readFileSync(f,'utf8');
const ctx={state:{currentMissionData:{cloudBanks:[{x:100,y:100,rx:40,ry:20}]}}};
vm.runInNewContext(source('src/cloud-cover.js')+'\n'+source('src/weapons.js'),ctx);
const {Clouds,Weapons,state}=ctx;
const point=(x,y)=>({x,y});
test('nube ellittica occulta i contatti e blocca anche i segmenti che la attraversano',()=>{
 assert.equal(Clouds.hidden(100,100,state),true);assert.equal(Clouds.hidden(145,100,state),false);
 assert.equal(Clouds.visible(point(0,100),point(200,100),state),false);
 assert.equal(Clouds.visible(point(100,100),point(200,140),state),false);
 assert.equal(Clouds.visible(point(0,140),point(200,140),state),true);
 assert.equal(Clouds.visible(point(200,100),point(0,100),state),false);
});
test('le armi non acquisiscono da o verso una nube né attraverso una nube',()=>{
 const p={id:'a',team:'player',alive:true,x:0,y:100,angle:0,weaponTargets:{}};
 const t={id:'b',team:'enemy',alive:true,x:200,y:100};
 const w={id:'front',position:{forward:0,right:0},angle:0,halfAngle:Math.PI,range:500,airDamage:1,groundDamage:0,retarget:'when_invalid'};
 assert.equal(Weapons.select(p,[w],[t],[],()=>true).length,0);
 p.y=140;t.y=140;assert.equal(Weapons.select(p,[w],[t],[],()=>true).length,1);
 p.x=100;p.y=100;assert.equal(Weapons.select(p,[w],[t],[],()=>true).length,0);
});
test('il Me 262 ha velocità maggiori e sterzata normale più ampia del Fw 190',()=>{
 const jet=JSON.parse(source('content/aircraft/me262.json')),fw=JSON.parse(source('content/aircraft/fw190.json'));
 assert.ok(jet.minSpeed>fw.minSpeed&&jet.maxSpeed>fw.maxSpeed);assert.ok(jet.maxTurnAngle<fw.maxTurnAngle);
});
