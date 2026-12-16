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
  test('III-2 • '+front+' • one pier is insufficient, second counts on the last turn',()=>{
    const s=start(12,front),o=s.currentObjective;
    s.groundUnits[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    s.turn=o.limitTurn;
    assert.equal(c.MissionRules.outcome(s),axisWins);
    s.groundUnits[2].alive=false;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
    const fresh=start(12,front);
    fresh.planes.filter(p=>o.bomberIds.includes(p.id)).forEach(p=>p.alive=false);
    assert.equal(c.MissionRules.outcome(fresh),axisWins);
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

test('III-2 • separated formations and reachable independent piers',()=>{
  const m=campaign[12];
  assert.equal(m.id,'atto3-traghetto');
  assert.equal(m.objective.type,'crossing');
  for(const p of m.playerFleet)for(const e of m.enemyFleet)
    assert.ok(Math.hypot(p.dx-e.dx,p.dy-e.dy)>535);
  assert.equal(m.groundUnits.length,3);
  assert.ok(m.groundUnits.every(g=>!g.motion));
  const {aircraft}=loadContent();
  const b=aircraft.b25;
  for(const port of m.groundUnits){
    const distances=m.playerFleet.filter(p=>p.planeClass==='b25').map(p=>
      Math.hypot(port.x-1280-p.dx,port.y-960-p.dy));
    const first=Math.min(...distances)-b.bombRadius;
    assert.ok(first>2*b.maxSpeed && first<=m.objective.limitTurn*b.maxSpeed);
  }
});

test('III-2 • three stars require the central pier and both escorts in formation',()=>{
  const s=start(12,'allied'),m=campaign[12];
  const stars=()=>c.MissionRules.stars(s,m.stars);
  const close=(...ids)=>s.groundUnits.forEach(g=>g.alive=!ids.includes(g.id));
  for(const p of s.planes){p.x=p.dx;p.y=p.dy;}
  s.turn=5;
  close('nord','sud');
  assert.equal(c.MissionRules.outcome(s),'victory');
  assert.equal(stars(),2);
  s.turn=8;
  close('nord','centro');
  assert.equal(stars(),3);
  const escort=s.planes.find(p=>p.id==='p3');
  escort.y+=500;
  assert.equal(stars(),2);
  escort.y=escort.dy;
  escort.alive=false;
  assert.equal(stars(),2);
});
