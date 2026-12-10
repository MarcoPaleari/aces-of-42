import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/briefing.js','utf8'),c);
vm.runInNewContext(readFileSync('src/weapons.js','utf8'),c);
test('briefing groups aircraft and hides enemy numbers when requested',()=>{
  const mission={playerFleet:[{planeClass:'fighter'},{planeClass:'fighter'}],enemyFleet:[{planeClass:'fighter'},{planeClass:'bomber'}],enemyNumbersHidden:true,reinforcements:[{team:'enemy',fleet:[{planeClass:'fighter'}]}]};
  const data=c.MissionBriefing.summarize(mission);
  assert.equal(data.allies[0].count,2);assert.equal(data.enemies[0].count,null);assert.equal(data.enemies.length,2);
});
test('an unknown enemy type can be withheld without exposing its class',()=>{
  const data=c.MissionBriefing.summarize({playerFleet:[],enemyFleet:[{planeClass:'jet'}],enemyTypesHidden:true});
  assert.equal(data.enemies[0].type,null);assert.equal(data.enemies[0].count,null);
});
test('operational sheet renders allied and enemy sections without exposing hidden numbers',()=>{
  const node=()=>({children:[],textContent:'',className:'',innerHTML:'',appendChild(child){this.children.push(child);},replaceChildren(){this.children=[];},setAttribute(){}});
  c.document={createElement:()=>node()};const container=node(),header=node();
  c.MissionBriefing.render({playerFleet:[{planeClass:'fighter'},{planeClass:'fighter'}],enemyFleet:[{planeClass:'fighter'}],enemyNumbersHidden:true},{fighter:{renderClass:'fighter',fullTitle:'Caccia',enemyTitle:'Nemico',enemyIntel:'Agile'}},container,header);
  assert.equal(header.textContent,'FORZE IN CAMPO');assert.equal(container.children.length,2);
  assert.equal(container.children[0].children[1].children[1].children[1].textContent,' · 2 velivoli');
  assert.equal(container.children[1].children[1].children[1].children[1].textContent,' · numero sconosciuto');
});
test('bomber preview uses real enemy weapon sectors and range',()=>{
 const aircraft=JSON.parse(readFileSync('content/aircraft.json','utf8'));
 for(const name of ['bomber','bomber_port']){
  const plane=aircraft[name],stats={...plane,...plane.enemyStats};
  const expected=c.Weapons.effective(stats,'enemy',null).filter(w=>w.airDamage>0);
  const shown=c.MissionBriefing.sectors(plane,'enemy');
  assert.equal(shown.length,expected.length);
  for(let i=0;i<shown.length;i++){assert.equal(shown[i].angle,expected[i].angle);assert.equal(shown[i].halfAngle,expected[i].halfAngle);assert.equal(shown[i].range,expected[i].range);}
 }
});
test('bomber diagram calls the game aircraft renderer and draws each real sector',()=>{
 const aircraft=JSON.parse(readFileSync('content/aircraft.json','utf8')),arcs=[];
 const ctx={beginPath(){},moveTo(){},arc(...args){arcs.push(args)},closePath(){},fill(){},stroke(){}};
 const canvas={width:130,height:120,getContext:()=>ctx};let used=null;
 c.MissionBriefing.preview(canvas,aircraft.bomber_port,'bomber_port','enemy',(...args)=>{used=args},true);
 assert.equal(used[0].planeClass,'bomber_port');assert.equal(used[0].team,'enemy');assert.equal(used[5],ctx);
 assert.equal(arcs.length,2);assert.ok(Math.abs((arcs[1][4]-arcs[1][3])-Math.PI)<1e-8);
});
