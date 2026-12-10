/* Gli stessi parametri usati dal combattimento definiscono ogni settore visibile. */
var WeaponVisuals = (() => {
  function draw(plane,plan,selected,when='PREVISTA'){
    const simulated={...plane,x:plan.endX,y:plan.endY,angle:plan.endAngle};
    const stations=Weapons.effective(getPlaneStats(plane),plane.team,getActiveAbilityObj(plane));
    let labelIndex=0;
    for(const w of stations){
      if(w.disabled)continue;
      const p=Weapons.origin(simulated,w),angle=simulated.angle+w.angle;
      const options=[];
      if(w.airDamage>0)options.push({range:w.range,label:'A'});
      if(w.groundDamage>0&&(w.airDamage<=0||(w.groundRange??w.range)!==w.range))options.push({range:w.groundRange??w.range,label:'T'});
      for(const option of options){
        const turret=w.halfAngle>=Math.PI,enemy=plane.team==='enemy';
        const fill=enemy?'rgba(244,63,94,0.08)':turret?'rgba(56,189,248,0.07)':`rgba(52,211,153,${selected ? 0.14 : 0.06})`;
        const stroke=enemy?'rgba(224,51,63,.8)':turret?'rgba(20,119,155,.85)':'rgba(52,145,112,.7)';
        if(turret)drawTurretRing(p.x,p.y,option.range,fill,stroke);
        else drawFiringCone(p.x,p.y,angle,option.range,w.halfAngle,fill,stroke);
        if(options.length>1){ctx.save();ctx.fillStyle=stroke;ctx.font='bold 13px Inter,sans-serif';ctx.fillText(option.label,p.x+Math.cos(angle)*option.range*.8,p.y+Math.sin(angle)*option.range*.8);ctx.restore();}
      }
      if(selected&&w.id!=='front'&&options.length){
        const zoom=typeof state==='undefined'?1:Math.max(state.camera?.zoom||1,.1);
        const name=w.label||(w.id==='turret'?'TORRETTA':w.id.toUpperCase());
        const ranges=options.map(o=>`${options.length>1?o.label+' ':''}${Math.round(o.range)}`).join(' / ');
        ctx.save();ctx.fillStyle=plane.team==='enemy'?'#9b2631':'#155c70';ctx.textAlign='center';ctx.font=`bold ${12/zoom}px Inter,sans-serif`;
        ctx.fillText(`${name} ${when} · ${ranges}`,p.x,p.y-(45+labelIndex*15)/zoom);ctx.restore();labelIndex++;
      }
    }
  }
  return {draw};
})();
