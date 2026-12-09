import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={};vm.runInNewContext(readFileSync('src/boundary.js','utf8'),context);
const B=context.FlightBoundary;
const line=(x,y,x2,y2,angle=0)=>({p0:{x,y},p1:{x:x+(x2-x)/3,y:y+(y2-y)/3},p2:{x:x+2*(x2-x)/3,y:y+2*(y2-y)/3},p3:{x:x2,y:y2},endX:x2,endY:y2,endAngle:angle});
test('finds first contact without changing the flight curve',()=>{
  const plan=line(900,500,1100,500); const original=JSON.stringify(plan);
  assert.ok(Math.abs(B.contact(plan,1000,1000)-0.5)<1e-6);
  assert.equal(JSON.stringify(plan),original);
  assert.equal(B.contact(line(500,500,700,500),1000,1000),null);
});
test('rejects a curve that crosses a boundary between endpoints',()=>{
  const p=line(100,100,100,100);p.p1.x=-500;p.p2.x=-500;
  assert.equal(B.inside(p,1000,1000),false);
});
test('keeps a safe requested plan',()=>{
  const p=line(500,500,600,500);assert.equal(B.choose({x:500,y:500,angle:0},p,()=>p,1000,1000),p);
});
test('chooses a route that points away from a nearby boundary',()=>{
  const plane={x:850,y:500,angle:0};const danger=line(850,500,1050,500);
  const generator=(p,a,d)=>line(p.x,p.y,p.x+Math.cos(a)*d,p.y+Math.sin(a)*d,a);
  const result=B.choose(plane,danger,generator,1000,1000,{turn:Math.PI,speed:150});
  assert.ok(result);assert.notEqual(result,danger);assert.equal(B.inside(result,1000,1000),true);
});
