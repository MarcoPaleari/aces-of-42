import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const Recon=runInNewContext(readFileSync('src/recon.js','utf8')+'\nRecon');
const Rules=runInNewContext(readFileSync('src/mission-rules.js','utf8')+'\nMissionRules');
const line={p0:{x:0,y:0},p1:{x:100,y:0},p2:{x:200,y:0},p3:{x:300,y:0}};
function make(team='player') {return {turn:1,currentObjective:{type:'recon',attackerTeam:team,scoutId:'p1',siteIds:['A','B','C','D'],photoRadius:20,exit:{x:300,y:0,radius:10},limitTurn:18},planes:[{id:'p1',team,alive:true,x:100,y:0,plan:line}],groundUnits:['A','B','C','D'].map((id,i)=>({id,x:100+i*30,y:0})),pendingReinforcements:[]};}
test('scelta unica, foto vere e false, rientro e stelle',()=>{const s=make();Recon.init(s,()=>0);assert.deepEqual([...s.reconTrueIds],['A','B']);Recon.step(s,{x:70,y:0});assert.equal(s.groundUnits[0].authentic,true);assert.equal(s.groundUnits[2].authentic,undefined);s.planes[0].x=220;Recon.step(s,{x:100,y:0});assert.equal(s.groundUnits[2].authentic,false);assert.equal(Rules.outcome(s),null);s.planes[0].x=300;Recon.step(s,{x:220,y:0});assert.equal(Rules.outcome(s),'victory');assert.equal(Rules.stars(s,[{type:'recon_photos',min:2}]),2);});
test('rotta curva non fotografa e scadenza o perdita decidono entrambi i fronti',()=>{for(const team of ['player','enemy']){const s=make(team);Recon.init(s,()=>0);s.planes[0].plan={...line,p1:{x:20,y:80}};Recon.step(s,{x:70,y:0});assert.equal(s.reconPhotos.length,0);assert.equal(Rules.outcome(s),null);s.turn=18;assert.equal(Rules.outcome(s),team==='player'?'defeat':'victory');s.turn=1;s.planes[0].alive=false;assert.equal(Rules.outcome(s),team==='player'?'defeat':'victory');}});
