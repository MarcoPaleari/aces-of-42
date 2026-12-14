import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
import vm from 'node:vm';
const {campaign}=loadContent(),c={};for(const f of ['src/perspective.js','src/mission-rules.js','src/presentation.js'])vm.runInNewContext(readFileSync(f,'utf8'),c);
test('all campaign missions have playable opposing perspectives',()=>{
 for(const m of campaign){const a=c.MissionPerspective.apply(m,'axis');assert.equal(a.front,'axis',m.title);assert.equal(a.playerFleet[0].id,m.enemyFleet[0].id);assert.equal(a.progressId,m.id+':axis');}
});
test('the first act attack reverses the ground objective and waits for later bomber waves',()=>{
 const m=campaign.find(m=>m.id==='capitolo1-blitz'),a=c.MissionPerspective.apply(m,'axis');
 const s={currentObjective:a.objective,planes:[...a.playerFleet.map(p=>({...p,team:'player',alive:!['b1','b2'].includes(p.id)})),...a.enemyFleet.map(p=>({...p,team:'enemy',alive:true}))],groundUnits:a.groundUnits.map(g=>({...g,alive:true})),pendingReinforcements:a.reinforcements,turn:2};
 assert.equal(a.objective.type,'raid');assert.equal(a.objective.attackerTeam,'player');assert.equal(c.MissionRules.outcome(s),null);
 s.groundUnits.find(g=>g.id==='citta').alive=false;assert.equal(c.MissionRules.outcome(s),'victory');
});
test('front selection belongs to the campaign menu',()=>{
 const game=readFileSync('gioco.html','utf8');assert.ok(game.includes('id="campaignFrontModal"'));assert.ok(game.includes('id="campaignPlay"'));assert.ok(game.includes('id="frontSelect"'));assert.ok(game.includes('id="campaignStartError"'));assert.ok(!game.includes('id="briefingFrontSelect"'));assert.ok(!game.includes('id="chapterFrontSelect"'));
});
test('campaign revisions add coastal defences, space, and a delayed pursuit',()=>{
 const get=id=>campaign.find(m=>m.id===id);
 for(const id of ['atto2-malta','atto2-convoglio','atto2-torch','atto2-fuga']){const m=get(id),flak=m.groundUnits.find(g=>g.structure==='flak');assert.ok(flak,id);assert.ok(flak.x<c.TacticalPresentation.shoreX(flak.y,m.terrainLayout),id+' flak on land');}
 const chase=get('atto2-ritorno');assert.equal(chase.playerFleet.length,3);assert.equal(chase.reinforcements[0].turn,10);assert.ok(chase.playerFleet.every(p=>p.dx+chase.mapSize.width/2>2800));assert.ok(chase.enemyFleet.some(p=>p.dy+chase.mapSize.height/2>2200));
 const convoy=get('atto2-convoglio');assert.ok(convoy.groundUnits.filter(g=>g.motion).every(g=>g.motion.speed===120));assert.ok(convoy.playerFleet.every(p=>p.angle < -2));
 const finale=get('atto2-fuga');assert.equal(finale.objective.type,'raid');assert.ok(finale.playerFleet.some(p=>p.planeClass==='p40'));assert.ok(!finale.playerFleet.some(p=>p.planeClass==='p47'));assert.ok(finale.reinforcements.some(w=>w.team==='enemy'));
});
test('aircraft differences and defensive abilities remain independent of team',()=>{
 const {aircraft}=loadContent();assert.ok(!aircraft.bf109.abilityIds.includes('fighter.tight_turn'));assert.ok(aircraft.mosquito.maxSpeed>aircraft.spitfire.maxSpeed);assert.ok(aircraft.hurricane.damagePerHit>aircraft.spitfire.damagePerHit);assert.ok(aircraft.he111.bombDamage>aircraft.ju88.bombDamage);
 const chase=campaign.find(m=>m.id==='atto2-ritorno');assert.ok(chase.abilityLimits.mosquito.includes('looping'));assert.ok(!chase.abilityLimits.mosquito.includes('gas'));const malta=campaign.find(m=>m.id==='atto2-malta');assert.ok(malta.enemyAbilityLimits.bf110.includes('gas'));assert.ok(chase.enemyFleet.every(p=>p.planeClass==='bf109'));assert.ok(!malta.playerFleet.some(p=>p.planeClass==='mosquito'));
});
test('game offers a compact mobile menu and draws the selected handle after aircraft',()=>{
 const game=readFileSync('gioco.html','utf8');assert.ok(game.includes('id="mobileMenuBtn"'));assert.ok(game.includes('id="quickControls"'));
 const render=game.slice(game.indexOf('    function render()'));assert.ok(render.indexOf('const selected=state.planes.find')>render.indexOf('state.planes.forEach(plane =>'));
});
test('new aircraft are introduced for their tactical role and the convoy reuses them',()=>{
 const m=id=>campaign.find(x=>x.id===id),malta=m('atto2-malta'),chase=m('atto2-ritorno'),convoy=m('atto2-convoglio'),torch=m('atto2-torch'),finale=m('atto2-fuga');
 assert.ok(malta.enemyFleet.some(p=>p.planeClass==='bf110'));assert.ok(malta.lessons.some(l=>l.planeClass==='bf110'&&l.side==='enemy'));
 assert.ok(chase.playerFleet.some(p=>p.planeClass==='mosquito'));assert.ok(chase.lessons.some(l=>l.planeClass==='mosquito'));
 assert.ok(!convoy.enemyFleet.some(p=>p.planeClass==='he111'));assert.ok(torch.playerFleet.some(p=>p.planeClass==='p40'));assert.ok(!finale.playerFleet.some(p=>p.planeClass==='p47'));
 for(const a of [malta,chase,convoy,torch,finale])for(const front of ['allied','axis']){const p=c.MissionPerspective.apply(a,front);assert.equal(p.playerFleet.length,front==='allied'?a.playerFleet.length:a.enemyFleet.length);}
});

test('Act I includes historical context and different perspectives with all miniatures',()=>{
 for(const m of campaign.slice(1,6)){
   const axis=c.MissionPerspective.apply(m,'axis');
   assert.ok(m.history.length>80);
   assert.notEqual(axis.story,m.story);
   assert.notEqual(m.radio[0].text,m.axisBriefing.radio[0].text);
   assert.ok(m.axisBriefing.tacticalTip);
   for(const p of [...m.playerFleet,...m.enemyFleet,...(m.reinforcements||[]).flatMap(w=>w.fleet)])assert.ok(m.aircraftImages[p.planeClass]);
 }
});
