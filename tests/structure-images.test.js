import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {compileStructureImages} from '../scripts/structure-images.js';

test('images from templates and mission overrides are embedded for offline play',()=>{
 const result=compileStructureImages({port:{image:{src:'content/grafica/base-aerea.png',width:180,height:90}}},[{groundUnits:[{image:{src:'content/grafica/contraerea.png',width:30,height:30}}]}]);
 assert.match(result['structure:content/grafica/base-aerea.png'],/^data:image\/png;base64,/);
 assert.match(result['structure:content/grafica/contraerea.png'],/^data:image\/png;base64,/);
});
test('invalid image paths, formats and sizes are rejected during build',()=>{
 for(const image of [{src:'../private.png',width:10,height:10},{src:'content/grafica/base-aerea.png',width:0,height:10},{src:'content/abilities.json',width:10,height:10}])
  assert.throws(()=>compileStructureImages({bad:{image}},[]));
});
test('a configured image is drawn centered, rotated and scaled; unavailable images fall back',()=>{
 const calls=[];class FakeImage{constructor(){this.complete=true;this.naturalWidth=100;}set src(v){this.url=v}}
 const c={Image:FakeImage};vm.runInNewContext(readFileSync('src/presentation.js','utf8'),c);
 c.TacticalPresentation.loadSprites({'structure:content/grafica/base-aerea.png':'data:image/png;base64,test'});
 const ctx=new Proxy({}, {get(t,k){return (...args)=>calls.push([k,...args]);},set(){return true;}});
 c.TacticalPresentation.groundSymbol(ctx,{x:40,y:50,team:'player',unitType:'base',visualType:'chart_airfield',image:{src:'content/grafica/base-aerea.png',width:200,height:100,rotation:90}});
 assert.ok(calls.some(c=>c[0]==='rotate'&&Math.abs(c[1]-Math.PI/2)<1e-8));
 assert.ok(calls.some(c=>c[0]==='drawImage'&&c.slice(-4).join(',')==='-100,-50,200,100'));
 calls.length=0;c.TacticalPresentation.groundSymbol(ctx,{x:0,y:0,team:'player',unitType:'flak',visualType:'chart_flak',image:{src:'missing',width:10,height:10}});
 assert.ok(!calls.some(c=>c[0]==='drawImage'));assert.ok(calls.some(c=>c[0]==='fill'));
});

test('an illustrated harbor does not also draw the procedural piers',()=>{
 class FakeImage{constructor(){this.complete=true;this.naturalWidth=10;}set src(v){}}
 const c={Image:FakeImage};vm.runInNewContext(readFileSync('src/presentation.js','utf8'),c);
 c.TacticalPresentation.loadSprites({'structure:content/grafica/base-aerea.png':'data:image/png;base64,test'});
 const ctx=new Proxy({}, {get(){return ()=>{throw Error('procedural harbor should not draw');}}});
 assert.doesNotThrow(()=>c.TacticalPresentation.harborChart(ctx,{x:100,y:100,image:{src:'content/grafica/base-aerea.png',width:20,height:20}},{bay:{}}));
});
