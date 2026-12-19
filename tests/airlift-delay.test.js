import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
import vm from 'node:vm';
const c={};vm.runInNewContext(['src/perspective.js','src/airlift.js','src/mission-rules.js','src/weapons.js','src/act2-world.js'].map(f=>readFileSync(f,'utf8')).join('\n'),c);
const mission=loadContent().campaign.find(m=>m.id==='atto4-giorno-piu-lungo');
for(const front of ['allied','axis'])test(`IV-1 ${front}: partenze differite fuori scena, non bersagli e scadenza`,()=>{
 const m=c.MissionPerspective.apply(mission,front),s={turn:1,currentObjective:m.objective,planes:[],groundUnits:m.groundUnits.map(g=>({...g,alive:true})),pendingReinforcements:[]};
 c.Airlift.init(s,(id,name,team,planeClass,x,y,angle)=>({id,name,team,planeClass,x,y,angle,alive:true,hp:100,maxHp:100}));
 const pending=s.planes.filter(p=>p.airliftPending);assert.ok(pending.length>0);assert.ok(pending.every(p=>!p.alive));
 const delayedShips=s.groundUnits.filter(g=>g.airliftPending);assert.ok(delayedShips.length>0);assert.ok(delayedShips.every(g=>!g.alive));
 assert.equal(c.MissionRules.landingStatus(s).possibleAir,5);assert.equal(c.MissionRules.landingStatus(s).possibleSea,4);assert.equal(c.MissionRules.outcome(s),null);
 if(front==='allied')assert.equal(c.MissionRules.stars(s,[{type:'max_losses',max:0},{type:'structures_alive',ids:m.objective.shipIds}]),3);
 const shooter={id:'a',team:pending[0].team==='player'?'enemy':'player',alive:true,x:pending[0].x,y:pending[0].y,angle:0,weaponTargets:{}};
 const w={id:'f',position:{forward:0,right:0},angle:0,halfAngle:Math.PI,range:1000,airDamage:10,retarget:'when_invalid'};
 assert.equal(c.Weapons.select(shooter,[w],pending,[],()=>true).length,0);
 c.state=s;for(let t=1;t<=m.objective.limitTurn;t++){s.turn=t;c.Airlift.activate(s);for(let i=0;i<60;i++){c.Airlift.step(s,1/60);c.Act2World.step(1/60,1/60);}}
 assert.equal(s.groundUnits.filter(g=>m.objective.shipIds.includes(g.id)&&g.arrived).length,4);
 assert.equal(s.planes.filter(p=>p.planeClass==='horsa'&&p.landed).length,5);
});
test('una stella non considera distrutti i mezzi ancora in attesa',()=>{const s={turn:1,currentObjective:{},planes:[],groundUnits:[{id:'a',alive:false,airliftPending:true}]};assert.equal(c.MissionRules.stars(s,[{type:'structures_destroyed',ids:['a']}]),1);});
