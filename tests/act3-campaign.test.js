import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {loadContent} from '../scripts/content-loader.js';

const {campaign}=loadContent(), c={};
for(const name of ['perspective','mission-rules','act2-world','presentation'])
  vm.runInNewContext(readFileSync('src/'+name+'.js','utf8'),c);
function start(i,front){
  const m=c.MissionPerspective.apply(campaign[i],front);
  const planes=['player','enemy'].flatMap(team=>m[team+'Fleet'].map(p=>({...p,alive:true,team})));
  c.state={planes,currentObjective:m.objective,groundUnits:m.groundUnits.map(g=>({...g,alive:true})),
    turn:1,pendingReinforcements:m.reinforcements};
  assert.equal(c.MissionRules.outcome(c.state),null);
  return c.state;
}
for(const front of ['allied','axis']){
  const alliedWins=front==='allied'?'victory':'defeat',axisWins=front==='axis'?'victory':'defeat';
  test('III-2 • '+front+' • ferry rounds the bend, stays in water and reaches the pier',()=>{
    const s=start(12,front),ship=s.groundUnits[0],layout=campaign[12].terrainLayout;
    const projected=c.Act2World.project(ship,4);
    for(let i=1;i<=420&&!ship.arrived;i++){
      c.Act2World.step(1/60,1/60);
      assert.ok(ship.x>c.TacticalPresentation.shoreX(ship.y,layout));
      assert.ok(ship.x<2560-c.TacticalPresentation.shoreX(ship.y,layout.east));
      if(i===240){
        assert.equal(ship.leg,1);
        assert.ok(Math.hypot(projected.x-ship.x,projected.y-ship.y)<.01);
      }
    }
    assert.ok(ship.arrived);
    assert.equal(c.MissionRules.outcome(s),axisWins);
    ship.alive=false;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
  });
  test('III-3 • '+front+' • both groups must be stopped',()=>{
    const s=start(13,front);
    const bombers=s.planes.filter(p=>s.currentObjective.bomberIds.includes(p.id));
    bombers[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    bombers[1].alive=false;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
    s.groundUnits.find(g=>g.id===s.currentObjective.targetId).alive=false;
    assert.equal(c.MissionRules.outcome(s),axisWins);
  });
  test('III-4 • '+front+' • one escape settles the chase',()=>{
    const s=start(14,front);
    const runners=s.planes.filter(p=>s.currentObjective.bomberIds.includes(p.id));
    runners[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    Object.assign(runners[1],s.currentObjective.exit);
    c.Act2World.step(1/60,1/60);
    assert.ok(runners[1].escaped);
    assert.equal(c.MissionRules.outcome(s),axisWins);
    runners[1].escaped=false;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
  });
  test('III-5 • '+front+' • only original survivors count at the deadline',()=>{
    const s=start(15,front),o=s.currentObjective;
    const group=s.planes.filter(p=>o.survivorIds.includes(p.id));
    s.turn=o.limitTurn-1;
    group[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    s.turn++;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
    group[1].alive=false;
    s.planes.push({id:'extra',team:o.defenderTeam,alive:true});
    assert.equal(c.MissionRules.outcome(s),axisWins);
    group[1].alive=true;s.turn=2;
    for(const p of s.planes)if(p.team!==o.defenderTeam)p.alive=false;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
  });
}
