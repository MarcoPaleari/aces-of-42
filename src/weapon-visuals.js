/* Gli stessi parametri usati dal combattimento definiscono ogni settore visibile. */
var WeaponVisuals = (() => {
  function draw(plane,plan,selected){
    const simulated={...plane,x:plan.endX,y:plan.endY,angle:plan.endAngle};
    const stations=Weapons.effective(getPlaneStats(plane),plane.team,getActiveAbilityObj(plane));
    for(const w of stations){
      if(w.disabled)continue;
      const p=Weapons.origin(simulated,w),angle=simulated.angle+w.angle;
      const options=[];
      if(w.airDamage>0)options.push({range:w.range,label:'A'});
      if(w.groundDamage>0&&(w.airDamage<=0||(w.groundRange??w.range)!==w.range))options.push({range:w.groundRange??w.range,label:'T'});
      for(const option of options){
        const turret=w.halfAngle>=Math.PI,enemy=plane.team==='enemy';
        const fill=enemy?'rgba(244,63,94,0.08)':turret?'rgba(56,189,248,0.07)':`rgba(52,211,153,${selected ? 0.14 : 0.06})`;
        const stroke=enemy?'rgba(244,63,94,.35)':turret?'rgba(56,189,248,.42)':'rgba(52,211,153,.5)';
        if(turret)drawTurretRing(p.x,p.y,option.range,fill,stroke);
        else drawFiringCone(p.x,p.y,angle,option.range,w.halfAngle,fill,stroke);
        if(options.length>1){ctx.save();ctx.fillStyle=stroke;ctx.font='bold 13px Inter,sans-serif';ctx.fillText(option.label,p.x+Math.cos(angle)*option.range*.8,p.y+Math.sin(angle)*option.range*.8);ctx.restore();}
      }
    }
  }
  return {draw};
})();
