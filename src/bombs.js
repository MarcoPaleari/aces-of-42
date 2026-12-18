/* Bombardamento automatico: un rilascio per velivolo e turno, solo sul bersaglio sorvolato. */
var Bombs=(()=>{
  function step(){
    if(state.currentObjective?.type==='battery_hunt')return BatteryHunt.step(state);
    for(const plane of state.planes){
      if(!plane.alive||plane.bombLastTurn===state.turn)continue;
      const {bombDamage,bombRadius}=getPlaneStats(plane);
      if(!(bombDamage>0&&bombRadius>0))continue;
      const target=state.groundUnits.filter(g=>g.unitType!=='recon_site'&&g.alive&&!g.arrived&&g.team!==plane.team&&(!state.currentMissionData?.cloudBanks?.length||Clouds.visible(plane,g,state))&&Math.hypot(g.x-plane.x,g.y-plane.y)<=bombRadius)
        .sort((a,b)=>Math.hypot(a.x-plane.x,a.y-plane.y)-Math.hypot(b.x-plane.x,b.y-plane.y))[0];
      if(!target)continue;
      plane.bombLastTurn=state.turn;target.hp=Math.max(0,target.hp-bombDamage);
      triggerExplosion(target.x,target.y);spawnFloatingText(target.x,target.y-26,`BOMBA · -${bombDamage}`,'#ffb866');
      if(target.hp===0){
        if(state.currentObjective?.type==='crossing'&&state.currentObjective.targetIds.includes(target.id))plane.closedPier=true;
        target.alive=false;spawnFloatingText(target.x,target.y-46,`${target.name} DISTRUTTO!`,'#fb923c');}
    }
  }
  function draw(){
    if(state.phase!=='planning')return;
    const plane=getSelectedPlane();if(!plane||plane.team!=='player'||!plane.alive)return;
    const {bombRadius}=getPlaneStats(plane);if(!(bombRadius>0))return;
    ctx.save();ctx.strokeStyle='#ffcb7a';ctx.lineWidth=2/state.camera.zoom;ctx.setLineDash([6/state.camera.zoom,4/state.camera.zoom]);
    for(const target of state.groundUnits.filter(g=>g.unitType!=='recon_site'&&g.alive&&!g.arrived&&g.team!==plane.team)){
      ctx.beginPath();ctx.arc(target.x,target.y,bombRadius,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  return {step,draw};
})();
