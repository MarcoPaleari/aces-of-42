import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={}; vm.runInNewContext(readFileSync('src/tactics.js','utf8'),context);
const search=context.TacticalAI.searchTeam;
test('la scelta di squadra valuta le combinazioni invece del solo punteggio individuale',()=>{
 const result=search({initial:{step:0},horizon:1,beamWidth:4,maxNodes:50,expand:s=>[{state:{step:1},score:10,plans:['stesso','stesso']},{state:{step:1},score:16,plans:['copertura','attacco']}]});
 assert.deepEqual(Array.from(result.plans),['copertura','attacco']);
});
test('l’orizzonte considera conseguenze future e rispetta il budget',()=>{
 const expand=s=>s.step===0?[{state:{step:1,path:'a'},score:5,plans:['a']},{state:{step:1,path:'b'},score:4,plans:['b']}]:[{state:{step:2},score:s.path==='b'?20:0,plans:[]}];
 const r=search({initial:{step:0},horizon:2,beamWidth:2,maxNodes:10,expand});
 assert.equal(r.plans[0],'b'); assert.ok(r.nodes<=10);
 const limited=search({initial:{step:0},horizon:3,beamWidth:2,maxNodes:1,expand}); assert.ok(limited.nodes<=1); assert.ok(limited.plans.length);
});
