import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const context={}; vm.runInNewContext(readFileSync('src/presentation.js','utf8'),context);
test('bonus presentation can be overridden without changing its mechanics',()=>{
  const ability={id:'tight_turn',shortLabel:'Virata'};
  const result=context.TacticalPresentation.abilityDisplay(ability,{tight_turn:{symbol:'V',label:'Stretta'}});
  assert.equal(result.symbol,'V');assert.equal(result.label,'Stretta');assert.equal(ability.shortLabel,'Virata');
});
test('contours follow one shared elevation field rather than overlapping decorative rings',()=>{
  const {contourSegments,terrainElevation}=context.TacticalPresentation;
  const hills=[{x:650,y:430,baseR:210,landRidge:true}];
  const lines=contourSegments(1020,1920,hills);
  assert.ok(lines.length>100);
  assert.ok(terrainElevation(650,430,hills)>terrainElevation(1000,430,hills));
  for(const segment of lines) for(const [x,y] of [segment.a,segment.b]){
    assert.ok(Math.abs(terrainElevation(x,y,hills)-segment.level)<.035);
  }
});
test('port mission places harbor at the coast and hills on land',()=>{
  const mission=JSON.parse(readFileSync('content/aurora.json','utf8')).find(m=>m.title.includes('porto tra i rilievi'));
  const port=mission.groundUnits.find(g=>g.id===mission.objective.targetId);
  assert.equal(port.visualType,'harbor');
  assert.ok(mission.terrainLayout.coastX-port.x<160);
  assert.ok(mission.islands.every(hill=>hill.landRidge && hill.x+hill.baseR<mission.terrainLayout.coastX));
});
test('fallback bonus presentation contains no emoji',()=>{
  const result=context.TacticalPresentation.abilityDisplay({id:'tight_turn',shortLabel:'Virata'},null);
  assert.equal(result.symbol,'↶');assert.equal(result.label,'Virata');
});
test('training mission introduces controls without active bonuses',()=>{
  const missions=JSON.parse(readFileSync('content/aurora.json','utf8'));
  assert.equal(missions[0].tutorial,true);assert.equal(missions[0].playerFleet.length,1);
  assert.deepEqual(missions[0].abilityLimits.fighter,[]);
});
test('chapter coastal objectives have land beneath them and narrative without production notes',()=>{
  const missions=JSON.parse(readFileSync('content/aurora.json','utf8'));
  for(const mission of missions.slice(1)) assert.doesNotMatch(mission.story,/episodio immaginario|ispirato/i);
  for(const mission of missions.filter(m=>m.objective.type==='protect_targets')){
    if(mission.id==='capitolo1-blitz') continue;
    assert.equal(mission.terrainLayout.type,'coast_left');
    for(const g of mission.groundUnits) assert.ok(g.x < mission.terrainLayout.coastX-70, `${mission.title}: ${g.name}`);
  }
});
test('Blitz takes place above a distinct night city',()=>{
  const mission=JSON.parse(readFileSync('content/aurora.json','utf8')).find(m=>m.id==='capitolo1-blitz');
  assert.equal(mission.visualTheme,'night');
  assert.equal(mission.terrainLayout.type,'inland_plain');
  assert.equal(mission.groundUnits.find(g=>g.id===mission.objective.targetId).visualType,'city');
});
test('fighter sprite selection distinguishes sides and leaves other classes available for fallback',()=>{
  assert.equal(context.TacticalPresentation.aircraftAsset('fighter','player'),'caccia-britannico');
  assert.equal(context.TacticalPresentation.aircraftAsset('fighter','enemy'),'caccia-tedesco');
  assert.equal(context.TacticalPresentation.aircraftAsset('bomber','enemy'),null);
});
