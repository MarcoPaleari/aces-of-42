import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync('src/game.js.in','utf8');
const start=src.indexOf('    function computeRawFlightPlan('),end=src.indexOf('    function computeFlightPlan(',start);
const jet=JSON.parse(readFileSync('content/aircraft/me262.json','utf8'));
const sandbox={getPlaneStats:()=>jet,getActiveAbilityObj:()=>null,normalizeAngle:a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),getWindAt:()=>({wx:0,wy:0})};
vm.runInNewContext(src.slice(start,end),sandbox);
test('la pianificazione del Me 262 applica velocità minima, massima e virata larga',()=>{
 const p={x:1000,y:1000,angle:0};
 assert.equal(sandbox.computeRawFlightPlan(p,1001,1000).travelDist,jet.minSpeed);
 assert.equal(sandbox.computeRawFlightPlan(p,3000,1000).travelDist,jet.maxSpeed);
 const turn=sandbox.computeRawFlightPlan(p,0,1000);assert.ok(Math.abs(turn.endAngle-jet.maxTurnAngle)<1e-10);
});
