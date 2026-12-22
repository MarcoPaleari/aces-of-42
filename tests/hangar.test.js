import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {loadContent} from '../scripts/content-loader.js';
import {compileHangarData} from '../scripts/hangar-integration.js';

const read=p=>JSON.parse(readFileSync(p,'utf8'));
const raw=read('content/hangar.json');
const {aircraft}=loadContent();
const sets=read('content/aircraft-sets.json');
const data=compileHangarData(raw,aircraft,sets);
function runtime(storage={}){
 const localStorage={getItem:k=>storage[k]??null,setItem:(k,v)=>{storage[k]=v;}};
 const code=readFileSync('src/hangar.js','utf8').replace('@@HANGAR_DATA@@',JSON.stringify(data));
 return runInNewContext(code+'\nHangar',{localStorage});
}
test('Hangar validates profiles, images and stages',()=>{
 assert.equal(Object.keys(data.profiles).length,6);
 assert.ok(Object.values(data.profiles).every(p=>p.image.src&&p.action.id));
 const invalid=structuredClone(raw);invalid.fronts.allied.stages[0].preset=['p47',null,null];
 assert.throws(()=>compileHangarData(invalid,aircraft,sets));
});
test('Hangar progression stays separate by front and persists',()=>{
 const storage={},h=runtime(storage);
 assert.equal(h.unlocked('allied'),1);
 assert.equal(h.recordWin('allied',3),1);
 assert.equal(h.recordWin('allied',1),2);
 assert.equal(h.unlocked('axis'),1);
 assert.equal(runtime(storage).unlocked('allied'),2);
 assert.equal(h.recordWin('allied',2),3);
 assert.deepEqual(Object.keys(storage),['aces-of-42-hangar-v1']);
});
test('Slots enforce unlocks and duplicate limit; free practice opens all models',()=>{
 const h=runtime();
 assert.equal(h.valid('allied',1,['spitfire',null,null]),true);
 assert.equal(h.valid('axis',1,['bf109',null,null]),true);
 assert.equal(h.valid('allied',1,[null,null,null]),false);
 assert.equal(h.valid('allied',1,['spitfire','spitfire',null]),true);
 assert.equal(h.valid('allied',1,['spitfire','spitfire','spitfire']),false);
 assert.equal(h.valid('allied',2,['spitfire','p38',null]),false);
 assert.equal(h.valid('allied',3,['spitfire','p38','p47'],true),true);
 assert.equal(h.valid('axis',3,['bf109','fw190','me262'],true),true);
 assert.throws(()=>h.mission('allied',1,['p47',null,null]));
});
test('Generated missions use player perspective and separate identifiers',()=>{
 const h=runtime(),m=h.mission('axis',3,['bf109','fw190','me262'],true);
 assert.equal(m.isHangar,true);assert.equal(m.front,'axis');assert.equal(m.hangarFree,true);
 assert.equal(m.playerFleet.length,3);assert.equal(m.enemyFleet.length,3);
 assert.equal(m.playerFleet[2].planeClass,'me262');assert.equal(m.objective.type,'eliminate_all');
 assert.ok(m.id.startsWith('hangar-'));assert.equal(h.unlocked('axis'),1);
});
