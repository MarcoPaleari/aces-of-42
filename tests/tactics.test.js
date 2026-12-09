import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={};vm.runInNewContext(readFileSync('src/tactics.js','utf8'),context);
const {formationScore}=context.TacticalAI;
const plan=(x,y)=>({endX:x,endY:y,endAngle:0});
test('discourages allied aircraft from selecting the same endpoint',()=>{
  const companion={alive:true,plan:plan(500,500)};
  assert.ok(formationScore(plan(505,500),[companion])<formationScore(plan(700,500),[companion]));
});
test('discourages ending close to the map edge',()=>{
  assert.ok(formationScore(plan(60,500),[])<formationScore(plan(500,500),[]));
});
