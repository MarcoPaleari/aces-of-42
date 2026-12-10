/* Valutazione delle posizioni di squadra per i piani nemici. */
var TacticalAI = (() => {
  function formationScore(plan, companions, width=2560, height=1920) {
    let score=0;
    const edge=Math.min(plan.endX,plan.endY,width-plan.endX,height-plan.endY);
    if(edge<320)score-=Math.max(0,320-edge)*1.25;
    if(edge<500){
      const towardCenter=Math.cos(plan.endAngle)*(width/2-plan.endX)+Math.sin(plan.endAngle)*(height/2-plan.endY);
      if(towardCenter<0)score-=(500-edge)*0.45;
    }
    for(const ally of companions){
      if(!ally.alive||!ally.plan)continue;
      const gap=Math.hypot(plan.endX-ally.plan.endX,plan.endY-ally.plan.endY);
      // I gregari cercano posizioni diverse, mantenendo però una distanza utile.
      if(gap<180)score-=(180-gap)*0.8;
      else if(gap<600)score+=18;
    }
    return score;
  }
  function abilityOptions(abilities,cooldowns,limits,planeClass){
    const allowed=limits && Object.hasOwn(limits,planeClass) ? limits[planeClass] : null;
    return [null,...abilities.filter(ab=>!(cooldowns[ab.id]>0)&&(!allowed||allowed.includes(ab.id))).map(ab=>ab.id)];
  }
  function abilityScore(ab,enemy,{shot,threat}){
    if(!ab)return 0;
    let score=-10;
    if(ab.id==='repair')score+=Math.min(30,Math.max(0,enemy.maxHp-enemy.hp))*2.5;
    if(ab.dmgTakenMult<1&&threat)score+=(1-ab.dmgTakenMult)*65;
    if(ab.dmgMult>1&&shot)score+=(ab.dmgMult-1)*100;
    if(ab.noFire&&shot)score-=95;
    return score;
  }
  return {formationScore,abilityOptions,abilityScore};
})();
