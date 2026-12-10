import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
test('aircraft and abilities can be defined independently',()=>{
  const aircraft=JSON.parse(readFileSync('content/aircraft.json','utf8'));
  const abilities=JSON.parse(readFileSync('content/abilities.json','utf8'));
  assert.ok(aircraft.fighter);assert.ok(abilities['fighter.tight_turn']);
  assert.ok(aircraft.fighter.abilityIds.includes('fighter.tight_turn'));
  assert.ok(!('abilities' in aircraft.fighter));
});
test('new stations preserve existing aircraft and enemy damage and range values',()=>{
  const aircraft=JSON.parse(readFileSync('content/aircraft.json','utf8')),context={};
  vm.runInNewContext(readFileSync('src/weapons.js','utf8'),context);
  for(const plane of Object.values(aircraft).filter(p=>p.key!=='bomber_port'))for(const team of ['player','enemy']){
    const old=team==='enemy'?{...plane,...plane.enemyStats}:plane;
    const [front,turret]=context.Weapons.effective(old,team,null);
    assert.equal(front.range,old.gunRange);assert.equal(front.halfAngle,old.gunHalfAngle);
    assert.equal(front.airDamage,old.damagePerHit);assert.equal(front.groundDamage,old.damagePerHit*old.groundDamageMult);
    if(old.turretRange>0){assert.equal(turret.range,old.turretRange);assert.equal(turret.airDamage,old.turretDamage);assert.equal(turret.halfAngle,Math.PI);}
    else assert.equal(turret,undefined);
  }
});
