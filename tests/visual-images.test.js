import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {compileVisualImages} from '../scripts/visual-assets.js';
const file='content/grafica/caccia-britannico.png';
test('aircraft liveries and map art are embedded independently',()=>{
 const result=compileVisualImages({},[{mapImage:{src:file}}],{spitfire:{image:{src:file,width:80,height:60}}});
 assert.match(result['structure:'+file],/^data:image\/png;base64,/);
});
test('map and aircraft image definitions reject bad dimensions and paths',()=>{
 assert.throws(()=>compileVisualImages({},[{mapImage:{src:'../x.png'}}],{}));
 assert.throws(()=>compileVisualImages({},[],{spitfire:{image:{src:file,width:0,height:20}}}));
});
test('mission aircraft images and map bounds are validated and embedded',()=>{
 const image={src:file,width:80,height:60,rotation:90};
 const aircraft={spitfire:{}};
 const result=compileVisualImages({},[{aircraftImages:{spitfire:image},mapImage:{src:file,bounds:{x:-100,y:-200,width:3000,height:2500}}}],aircraft);
 assert.match(result['structure:'+file],/^data:image\/png;base64,/);
 assert.throws(()=>compileVisualImages({},[{aircraftImages:{unknown:image}}],aircraft),/sconosciuto/);
 for(const images of [null,[],{spitfire:null},{spitfire:{...image,width:0}},{spitfire:{...image,rotation:Infinity}},{spitfire:{...image,src:'../x.png'}}])
  assert.throws(()=>compileVisualImages({},[{aircraftImages:images}],aircraft));
 for(const bounds of [null,[],{}, {x:Infinity,y:0,width:1,height:1},{x:0,y:NaN,width:1,height:1},{x:0,y:0,width:0,height:1},{x:0,y:0,width:1,height:-1},{x:0,y:0,width:Infinity,height:1}])
  assert.throws(()=>compileVisualImages({},[{mapImage:{src:file,bounds}}],aircraft));
});
test('map image covers world and aircraft image uses its configured team artwork',()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=10;}set src(v){}}
 const c={Image:FakeImage};vm.runInNewContext(readFileSync('src/presentation.js','utf8'),c);
 c.TacticalPresentation.loadSprites({['structure:'+file]:'data:image/png;base64,test'});
 const calls=[];const ctx=new Proxy({}, {get(t,k){return (...args)=>calls.push([k,...args]);},set(){return true;}});
 assert.equal(c.TacticalPresentation.drawMapImage(ctx,{src:file},2560,1920),true);
 assert.equal(calls.find(c=>c[0]==='drawImage').slice(-4).join(','),'0,0,2560,1920');
 calls.length=0;
 assert.equal(c.TacticalPresentation.drawMapImage(ctx,{src:file,bounds:{x:-160,y:-80,width:3200,height:2100}},2560,1920),true);
 assert.deepEqual(calls.find(c=>c[0]==='drawImage').slice(-4),[-160,-80,3200,2100]);
 calls.length=0;assert.equal(c.TacticalPresentation.drawConfiguredAircraft(ctx,{src:file,width:80,height:60,rotation:90}),true);
 assert.equal(calls.find(c=>c[0]==='drawImage').slice(-4).join(','),'-40,-30,80,60');
 assert.ok(calls.some(c=>c[0]==='rotate'&&Math.abs(c[1]-Math.PI/2)<1e-8));
 assert.equal(c.TacticalPresentation.drawConfiguredAircraft(ctx,{src:'missing',width:80,height:60}),false);
});

test('generated game selects configured aircraft and map images before fallbacks',()=>{
 const html=readFileSync('gioco.html','utf8');
 assert.match(html,/drawConfiguredAircraft\(drawCtx,cls\.image\)/);
 assert.match(html,/drawMapImage\(ctx, state\.currentMissionData\?\.mapImage/);
 assert.match(html,/if \(!customMap\)/);
});
