export function validateWeapons(classes){
  for(const [id,plane] of Object.entries(classes)){
    if(plane.weapons===undefined)continue; // Compatibilità con definizioni precedenti.
    if(!Array.isArray(plane.weapons))throw Error(`Postazioni non valide: ${id}`);
    const seen=new Set();
    for(const weapon of plane.weapons){
      if(!weapon.id||seen.has(weapon.id))throw Error(`ID postazione non valido: ${id}`);
      seen.add(weapon.id);
      for(const w of [weapon,{...weapon,...(weapon.enemy||{})}]){
        if(!Number.isFinite(w.angle)||!Number.isFinite(w.halfAngle)||w.halfAngle<0||w.halfAngle>Math.PI||!Number.isFinite(w.range)||w.range<=0||
          (w.groundRange!==undefined&&(!Number.isFinite(w.groundRange)||w.groundRange<=0))||
          !Number.isFinite(w.airDamage)||w.airDamage<0||!Number.isFinite(w.groundDamage)||w.groundDamage<0||
          !Number.isFinite(w.position?.forward)||!Number.isFinite(w.position?.right)||
          !['when_invalid','never'].includes(w.retarget)||typeof w.allowFocus!=='boolean')throw Error(`Postazione non valida: ${id}.${weapon.id}`);
      }
    }
  }
}
