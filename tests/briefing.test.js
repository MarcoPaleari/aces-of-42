import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/briefing.js','utf8'),c);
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
