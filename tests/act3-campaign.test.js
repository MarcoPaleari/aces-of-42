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
  c.state={planes,currentObjective:m.objective,groundUnits:m.groundUnits.map(g=>({...g,alive:!(g.readyTurn>1)})),
    turn:1,pendingReinforcements:m.reinforcements};
  assert.equal(c.MissionRules.outcome(c.state),null);
  return c.state;
}
for(const front of ['allied','axis']){
  const alliedWins=front==='allied'?'victory':'defeat',axisWins=front==='axis'?'victory':'defeat';
  test('II-2 • '+front+' • wait for the surviving runners, excluding relief',()=>{
    const s=start(7,front),o=s.currentObjective;
    const [a,b,d]=s.planes.filter(p=>o.runnerIds.includes(p.id));
    Object.assign(a,o.rendezvous);
    c.Act2World.step(1/60,1/60);
    assert.ok(a.reachedRendezvous&&a.alive);
    assert.equal(c.MissionRules.outcome(s),null);
    b.alive=false;
    Object.assign(d,o.rendezvous);
    c.Act2World.step(1/60,1/60);
    assert.equal(c.MissionRules.outcome(s),alliedWins);
  });
  test('III-2 • '+front+' • all survivors must return including one successful bomber',()=>{
    const s=start(12,front),o=s.currentObjective;
    const [a,b]=s.planes.filter(p=>o.bomberIds.includes(p.id));
    s.turn=o.strikeTurn;
    s.groundUnits[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),axisWins);
    s.groundUnits[1].alive=false;
    a.closedPier=true;
    Object.assign(b,o.exit);
    c.Act2World.step(1/60,1/60);
    assert.ok(b.reachedRendezvous&&b.alive);
    a.alive=false;
    assert.equal(c.MissionRules.outcome(s),axisWins);
    a.alive=true;
    Object.assign(b,{x:1600,y:500});
    Object.assign(a,o.exit);
    c.Act2World.step(1/60,1/60);
    assert.ok(a.reachedRendezvous&&a.alive&&b.reachedRendezvous);
    assert.equal(c.MissionRules.outcome(s),null);
    s.turn=o.limitTurn;
    assert.equal(c.MissionRules.outcome(s),axisWins);
    s.turn=o.strikeTurn;
    const escort=s.planes.filter(p=>p.alive&&p.team===o.attackerTeam&&!o.bomberIds.includes(p.id));
    escort[0].alive=false;
    Object.assign(escort[1],o.exit);
    c.Act2World.step(1/60,1/60);
    assert.equal(c.MissionRules.outcome(s),null);
    s.pendingReinforcements=[];
    s.turn=o.limitTurn;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
    a.alive=false;
    assert.equal(c.MissionRules.outcome(s),axisWins);
  });
  test('III-3 • '+front+' • both groups must be stopped',()=>{
    const s=start(13,front);
    const bombers=s.planes.filter(p=>s.currentObjective.bomberIds.includes(p.id));
    bombers[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    s.turn=s.currentObjective.limitTurn;
    assert.equal(c.MissionRules.outcome(s),alliedWins);
    s.turn=3;
    for(const p of bombers)p.alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    s.pendingReinforcements=[];
    assert.equal(c.MissionRules.outcome(s),alliedWins);
    s.groundUnits.find(g=>g.id===s.currentObjective.targetId).alive=false;
    assert.equal(c.MissionRules.outcome(s),axisWins);
  });
  test('III-4 • '+front+' • open dogfight with no compulsory exit',()=>{
    const s=start(14,front);
    assert.equal(s.currentObjective.type,'eliminate_all');
    assert.equal(s.currentObjective.exit,undefined);
    assert.equal(s.planes.length,6);
    const group=s.planes.filter(p=>p.team==='enemy');
    group[0].alive=group[1].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    group[2].alive=false;
    assert.equal(c.MissionRules.outcome(s),'victory');
    for(const p of s.planes)p.alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    s.planes.push({team:'player',alive:false});
    assert.equal(c.MissionRules.outcome(s),'defeat');
  });
  test('III-5 • '+front+' • arrivals, losses and the deadline count from both sides',()=>{
    const s=start(15,front),o=s.currentObjective;
    const wave=s.pendingReinforcements.find(w=>w.fleet.some(p=>o.bomberIds.includes(p.id)));
    assert.equal(wave.team,o.attackerTeam);
    s.turn=wave.turn-1;
    assert.equal(c.MissionRules.outcome(s),null);
    const group=wave.fleet.map(p=>({...p,team:wave.team,alive:true,x:0,y:0}));
    s.planes.push(...group);
    s.pendingReinforcements=s.pendingReinforcements.filter(w=>w!==wave);
    s.turn=wave.turn;
    group[0].alive=false;
    assert.equal(c.MissionRules.outcome(s),null);
    group[1].alive=false;
    assert.equal(c.MissionRules.outcome(s),axisWins);
    group[1].alive=true;
    for(const p of group.slice(1,3))Object.assign(p,o.exit);
    c.Act2World.step(0,0);
    assert.equal(c.MissionRules.outcome(s),null);
    s.turn=o.limitTurn;
    assert.equal(c.MissionRules.outcome(s),axisWins);
    Object.assign(group[3],o.exit);
    c.Act2World.step(0,0);
    assert.equal(c.MissionRules.outcome(s),alliedWins);
  });
}

test('III-2 • separated formations and reachable independent piers',()=>{
  const m=campaign[12];
  assert.equal(m.id,'atto3-traghetto');
  assert.equal(m.objective.type,'crossing');
  for(const p of m.playerFleet)for(const e of m.enemyFleet)
    assert.ok(Math.hypot(p.dx-e.dx,p.dy-e.dy)>535);
  const ports=m.groundUnits.filter(g=>m.objective.targetIds.includes(g.id));
  assert.equal(ports.length,3);
  assert.ok(m.groundUnits.every(g=>!g.motion));
  const {aircraft}=loadContent();
  const b=aircraft.b25;
  for(const port of ports){
    const distances=m.playerFleet.filter(p=>p.planeClass==='b25').map(p=>
      Math.hypot(port.x-1280-p.dx,port.y-960-p.dy));
    const first=Math.min(...distances)-b.bombRadius;
    assert.ok(first>2*b.maxSpeed && first<=m.objective.strikeTurn*b.maxSpeed);
  }
});
test('III-3 • southern formation and relief, flak covers the runway',()=>{
  const m=campaign[13],field=m.groundUnits.find(g=>g.id===m.objective.targetId);
  const aa=m.groundUnits.find(g=>g.team===field.team&&g.unitType==='flak');
  assert.ok(Math.hypot(aa.x-field.x,aa.y-field.y)<aa.range);
  assert.equal(m.playerFleet.length,4);
  assert.ok(m.playerFleet.every(p=>p.dy>0&&Math.sin(p.angle)<-.99));
  assert.equal(m.reinforcements.find(w=>w.team==='player').edge,'south');
});
test('Act III • formations start at least 1450 units apart',()=>{
  for(const m of campaign.slice(11,16))for(const p of m.playerFleet)for(const e of m.enemyFleet)
    assert.ok(Math.hypot(p.dx-e.dx,p.dy-e.dy)>1450,m.title);
});

test('Act III • operational deadlines stay out of voice traffic',()=>{
  for(const m of campaign.slice(11,16))for(const side of [m,m.axisBriefing]){
    for(const cue of [...side.radio||[],...Object.values(side.eventRadio||{})])
      assert.doesNotMatch(cue.text,/\bturn[oi]\b/i);
  }
});
test('III-5 • four Liberators arrive together between two interception waves',()=>{
  const m=campaign[15],planes=[...m.playerFleet,...m.enemyFleet,...m.reinforcements.flatMap(w=>w.fleet)];
  assert.equal(planes.length,21);
  const bombers=m.reinforcements.find(w=>w.turn===6);
  assert.deepEqual(bombers.fleet.map(p=>p.id),m.objective.bomberIds);
  assert.ok(bombers.fleet.every(p=>p.planeClass==='b24'));
  assert.ok(m.reinforcements.some(w=>w.team==='enemy'&&w.turn<6));
  assert.ok(m.reinforcements.some(w=>w.team==='enemy'&&w.turn>6));
  const b=loadContent().aircraft.b24;
  assert.equal(b.propellers.length,4);
  assert.equal(new Set(b.weapons.map(w=>w.angle)).size,4);
});

test('III-5 • destroyers approach from the south and cover the flanks by T16',()=>{
 const s=start(15,'allied'),z=s.currentObjective.exit;
 assert.equal(s.groundUnits.length,2);
 for(const ship of s.groundUnits){
   assert.ok(ship.y>z.y&&ship.unitType==='flak'&&ship.team==='player');
   assert.ok(!c.Act2World.project(ship,14).arrived);
   const end=c.Act2World.project(ship,15);
   assert.ok(end.arrived&&end.y<z.y&&Math.abs(z.x-end.x)>ship.range);
   assert.ok(Math.hypot(z.x-end.x,z.y-end.y)<ship.range+z.radius);
 }
});
test('III-5 • third arrival secures victory at the deadline, fourth earns the bonus',()=>{
 const s=start(15,'allied'),o=s.currentObjective;
 const group=o.bomberIds.map((id,i)=>({id,team:o.attackerTeam,alive:i===3,escaped:i!==3}));
 s.pendingReinforcements=[];s.planes.push(...group);
 s.turn=o.limitTurn-1;
 assert.equal(c.MissionRules.outcome(s),null);
 s.turn=o.limitTurn;
 assert.equal(c.MissionRules.outcome(s),'victory');
 assert.equal(c.MissionRules.stars(s,campaign[15].stars),2);
 Object.assign(group[3],{alive:false,escaped:true});
 assert.equal(c.MissionRules.stars(s,campaign[15].stars),3);
});
