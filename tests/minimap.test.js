import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/minimap.js','utf8'),c);
test('viewport is clipped on each edge instead of overflowing the radar',()=>{
 const v=c.MiniMap.viewport(-100,300,1200,3000,2560,1920);assert.equal(v.x,0);assert.equal(v.w,1200/2560);assert.equal(v.y,300/1920);assert.ok(v.y+v.h<=1);
});
test('minimap paints the ocean, organic island, ridge, and exit marker',()=>{
 const paths=[],fills=[],ctx={save(){},restore(){},beginPath(){},rect(){},clip(){},fillRect(){fills.push(this.fillStyle)},moveTo(){},lineTo(){paths.push('coast')},closePath(){},fill(){fills.push(this.fillStyle)},stroke(){},arc(){paths.push('exit')}};
 c.MiniMap.draw(ctx,{x:0,y:0,w:120,h:90},{width:2560,height:1920,islands:[{x:1210,y:890,baseR:340,seed:2.1},{landRidge:true,peakPoly:[{x:0,y:0},{x:1,y:0},{x:0,y:1}]}],objective:{type:'pursuit',rendezvous:{x:170,y:960,radius:90}}},()=>0);
 assert.ok(fills.includes('#779f9d'));assert.ok(fills.includes('#b8b094'));assert.ok(fills.includes('#747c60'));assert.ok(paths.includes('exit'));
});
