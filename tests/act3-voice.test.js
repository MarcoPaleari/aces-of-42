import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {loadContent} from '../scripts/content-loader.js';
const campaign=loadContent().campaign, m=campaign.find(m=>m.id==='atto3-voce'), c={};
for(const f of ['src/perspective.js','src/mission-rules.js'])vm.runInNewContext(readFileSync(f,'utf8'),c);

Object.assign(c,{triggerExplosion(){},spawnFloatingText(){}});
vm.runInNewContext(readFileSync('src/battery-hunt.js','utf8'),c);
function start(front,random=()=>0){
  const x=c.MissionPerspective.apply(m,front);
  const planes=['player','enemy'].flatMap(team=>x[team+'Fleet'].map(p=>({...p,team,alive:true,x:2000,y:1100})));
  const s={currentObjective:x.objective,planes,groundUnits:x.groundUnits.map(g=>({...g,alive:true})),turn:1};
  c.BatteryHunt.init(s,random);
  return s;
}
test('III-1 keeps its campaign slot and has four possible pairs of real sites',()=>{
  assert.equal(campaign[campaign.indexOf(m)-1].id,'atto2-fuga');
  const choices=new Set();
  for(const a of [0,.9])for(const b of [0,.9]){
    const values=[a,b],s=start('allied',()=>values.shift());
    choices.add(s.groundUnits.filter(g=>!g.decoy).map(g=>g.id).join(''));
  }
  assert.deepEqual([...choices],['AC','AD','BC','BD']);
});
for(const front of ['allied','axis']){
  const win=front==='allied'?'victory':'defeat',loss=front==='allied'?'defeat':'victory';
  test('III-1 '+front+' • scout first, one release per loaded plane, no win by clearing the sky',()=>{
    const s=start(front),o=s.currentObjective,[a,b,d]=s.groundUnits;
    const [one,two]=s.planes.filter(p=>o.strikeIds.includes(p.id));
    s.planes.filter(p=>p.team!==o.attackerTeam).forEach(p=>p.alive=false);
    assert.equal(c.MissionRules.outcome(s),null);
    const visit=(p,g)=>{p.x=g.x;p.y=g.y;c.BatteryHunt.step(s);};
    visit(one,b);
    assert.equal(a.scannedAt,1);
    assert.equal(d.scannedAt,null);
    visit(one,a);
    assert.ok(a.alive&&!one.released);
    s.turn++;
    visit(one,b);
    assert.ok(b.alive&&!one.released);
    visit(one,a);
    assert.ok(one.released&&!a.alive);
    assert.equal(c.MissionRules.outcome(s),null);
    visit(one,d);
    s.turn=o.limitTurn;
    visit(one,d);
    assert.ok(d.alive);
    assert.equal(c.MissionRules.outcome(s),loss);
    visit(two,d);
    assert.equal(c.MissionRules.outcome(s),win);
  });
  test('III-1 '+front+' • insufficient bombs end the mission',()=>{
    const s=start(front);
    const [a,b]=s.planes.filter(p=>s.currentObjective.strikeIds.includes(p.id));
    a.alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    b.alive=false;
    assert.equal(c.MissionRules.outcome(s),loss);
  });
}
