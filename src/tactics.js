/* Valutazione delle posizioni di squadra per i piani nemici. */
var TacticalAI = (() => {
  function formationScore(plan, companions, width=2560, height=1920) {
    let score=0;
    const edge=Math.min(plan.endX,plan.endY,width-plan.endX,height-plan.endY);
    if(edge<320)score-=Math.max(0,320-edge)*1.25;
    for(const ally of companions){
      if(!ally.alive||!ally.plan)continue;
      const gap=Math.hypot(plan.endX-ally.plan.endX,plan.endY-ally.plan.endY);
      // I gregari cercano posizioni diverse, mantenendo però una distanza utile.
      if(gap<180)score-=(180-gap)*0.8;
      else if(gap<600)score+=18;
    }
    return score;
  }
  return {formationScore};
})();
