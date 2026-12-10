import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {compileVisualImages} from '../scripts/visual-assets.js';
const file='content/grafica/caccia-britannico.png';
test('aircraft liveries and map art are embedded independently',()=>{
 const result=compileVisualImages({},[{mapImage:{src:file}}],{fighter:{images:{player:{src:file,width:80,height:60}}}});
 assert.match(result['structure:'+file],/^data:image\/png;base64,/);
});
test('map and aircraft image definitions reject bad dimensions and paths',()=>{
 assert.throws(()=>compileVisualImages({},[{mapImage:{src:'../x.png'}}],{}));
 assert.throws(()=>compileVisualImages({},[],{fighter:{images:{player:{src:file,width:0,height:20}}}}));
});
test('map image covers world and aircraft image uses its configured team artwork',()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=10;}set src(v){}}
 const c={Image:FakeImage};vm.runInNewContext(readFileSync('src/presentation.js','utf8'),c);
 c.TacticalPresentation.loadSprites({['structure:'+file]:'data:image/png;base64,test'});
 const calls=[];const ctx=new Proxy({}, {get(t,k){return (...args)=>calls.push([k,...args]);},set(){return true;}});
 assert.equal(c.TacticalPresentation.drawMapImage(ctx,{src:file},2560,1920),true);
 assert.equal(calls.find(c=>c[0]==='drawImage').slice(-4).join(','),'0,0,2560,1920');
 calls.length=0;assert.equal(c.TacticalPresentation.drawConfiguredAircraft(ctx,{player:{src:file,width:80,height:60,rotation:90}},'player'),true);
 assert.equal(calls.find(c=>c[0]==='drawImage').slice(-4).join(','),'-40,-30,80,60');
 assert.ok(calls.some(c=>c[0]==='rotate'&&Math.abs(c[1]-Math.PI/2)<1e-8));
 assert.equal(c.TacticalPresentation.drawConfiguredAircraft(ctx,{player:{src:file,width:80,height:60}},'enemy'),false);
});

test('generated game selects configured aircraft and map images before fallbacks',()=>{
 const html=readFileSync('gioco.html','utf8');
 assert.match(html,/drawConfiguredAircraft\?\.\(drawCtx, cls\.images, plane\.team\)/);
 assert.match(html,/drawMapImage\(ctx, state\.currentMissionData\?\.mapImage/);
 assert.match(html,/if \(!customMap\)/);
});
