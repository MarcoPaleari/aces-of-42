import {loadContent} from '../scripts/content-loader.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const c={};vm.runInNewContext(readFileSync('src/briefing.js','utf8'),c);
vm.runInNewContext(readFileSync('src/weapons.js','utf8'),c);
test('briefing groups aircraft and always hides enemy numbers',()=>{
  const mission={playerFleet:[{planeClass:'fighter'},{planeClass:'fighter'}],enemyFleet:[{planeClass:'fighter'},{planeClass:'bomber'}],reinforcements:[{team:'enemy',fleet:[{planeClass:'fighter'}]}]};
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
  assert.equal(container.children[1].children[1].children[1].children[1].textContent,'');
});
test('bomber preview uses real enemy weapon sectors and range',()=>{
 const aircraft=loadContent().aircraft;
 for(const name of ['ju88']){
  const plane=aircraft[name],stats=plane;
  const expected=c.Weapons.effective(stats,'enemy',null).filter(w=>w.airDamage>0);
  const shown=c.MissionBriefing.sectors(plane,'enemy');
  assert.equal(shown.length,expected.length);
  for(let i=0;i<shown.length;i++){assert.equal(shown[i].angle,expected[i].angle);assert.equal(shown[i].halfAngle,expected[i].halfAngle);assert.equal(shown[i].range,expected[i].range);}
 }
});
test('bomber diagram calls the game aircraft renderer and draws each real sector',()=>{
 const aircraft=loadContent().aircraft,arcs=[];
 const ctx={beginPath(){},moveTo(){},arc(...args){arcs.push(args)},closePath(){},fill(){},stroke(){}};
 const canvas={width:130,height:120,getContext:()=>ctx};let used=null;
 c.MissionBriefing.preview(canvas,aircraft.ju88,'ju88','enemy',(...args)=>{used=args},true);
 assert.equal(used[0].planeClass,'ju88');assert.equal(used[0].team,'enemy');assert.equal(used[5],ctx);
 assert.equal(arcs.length,2);assert.ok(Math.abs((arcs[1][4]-arcs[1][3])-aircraft.ju88.weapons[1].halfAngle*2)<1e-8);
});

test('briefing diagrams explain activation and terrain without exposing unit counts',()=>{
 assert.match(c.MissionBriefing.guideText('turn'),/seleziona/i);
 assert.match(c.MissionBriefing.guideText('turn'),/↶/);
 assert.match(c.MissionBriefing.guideText('terrain'),/automaticamente/i);
 assert.match(c.MissionBriefing.guideText('terrain'),/blocc/i);
});

test('campaign objectives and enemy intelligence use player-facing language',()=>{
 const missions=loadContent().campaign;
 for(const m of missions) assert.doesNotMatch(m.objective.label,/entrambi|due avversari/i);
 const aircraft=loadContent().aircraft;
 for(const plane of Object.values(aircraft)) assert.doesNotMatch(plane.intel||'',/\b(?:px|km\/h|HP|dmg)\b/i);
 const runtime=readFileSync('src/mission-runtime.js','utf8');
 assert.doesNotMatch(runtime.slice(runtime.indexOf('function briefing('),runtime.indexOf('function markers(')),/★/);
});

test('visual guides use the game aircraft renderer for turn and terrain',()=>{
 const context=new Proxy({}, {get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
 const node=()=>({children:[],textContent:'',className:'',appendChild(child){this.children.push(child);},replaceChildren(){this.children=[];},setAttribute(){},getContext(){return context;}});
 c.document={createElement:()=>node()};c.TacticalPresentation={groundSymbol(){}};
 for(const mission of [{lesson:'turn'},{id:'aurora-porto'}]){
  const container=node(),header=node(),draws=[];
  c.MissionBriefing.render({...mission,playerFleet:[{planeClass:'fighter'}],enemyFleet:[{planeClass:'fighter'}]},{fighter:{renderClass:'fighter'}},container,header,(...args)=>draws.push(args));
  assert.equal(container.children.at(-1).className,'briefing-guide');
  assert.ok(draws.length>=4);
 }
});

test('terrain diagram uses the map flak symbol rather than a separate illustration',()=>{
 const source=readFileSync('src/briefing.js','utf8');
 assert.match(source,/visualType:'chart_flak'/);
});
test('enemy ability illustration uses the actual enemy aircraft',()=>{
 const calls=[];const paint=new Proxy({}, {get:(o,k)=>k in o?o[k]:(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const node=type=>({children:[],textContent:'',className:'',appendChild(v){this.children.push(v)},replaceChildren(){this.children=[]},setAttribute(){},getContext(){return type==='canvas'?paint:null}});
 c.document={createElement:node};const m={playerFleet:[{planeClass:'spitfire'}],enemyFleet:[{planeClass:'bf110'}],lessons:[{title:'SCIA TOSSICA',planeClass:'bf110',side:'enemy'}]};
 c.MissionBriefing.render(m,{spitfire:{},bf110:{}},node('div'),node('h2'),plane=>calls.push(plane));
 assert.ok(calls.some(p=>p.id==='lesson-preview'&&p.planeClass==='bf110'&&p.team==='enemy'));
});
