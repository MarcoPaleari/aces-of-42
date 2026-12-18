/* Ordini del giocatore e simulazione dei missili durante i sottopassi. */
var MissileRuntime = (() => {
  let selecting=false;
  const cloudVisible=(a,b)=>typeof Clouds==='undefined'||Clouds.visible(a,b,state);
  const cloudHidden=p=>typeof Clouds!=='undefined'&&Clouds.hidden(p.x,p.y,state);
  function init(m){state.missileConfig=m.missileSystem||null;state.missileLoadout=m.missileLoadout||{};state.missiles=[];state.missileOrders={};selecting=false;}
  function equip(p){p.missilesRemaining=state.missileLoadout?.[p.id]||0;}
  function launchProblem(p,target,c){
    if(!cloudVisible(p,target))return 'Bersaglio nascosto dalle nubi';
    if(dist(p.x,p.y,target.x,target.y)>c.launchRange)return 'Bersaglio fuori portata di lancio';
    if(Math.abs(normalizeAngle(Math.atan2(target.y-p.y,target.x-p.x)-p.angle))>c.launchHalfAngle)return 'Bersaglio fuori dal settore di lancio';
    if(c.requireLineOfSight&&!hasClearLineOfSight(p.x,p.y,target.x,target.y))return 'Rilievo tra aereo e bersaglio';
    if(c.requireFire&&getActiveAbilityObj(p)?.noFire)return 'La manovra attiva impedisce il lancio';
    return null;
  }
  function update(){
    const b=document.getElementById('missileButton'),p=getSelectedPlane();
    const show=!!state.missileConfig&&!!p&&p.team==='player'&&state.phase==='planning';b.hidden=!show;
    if(show){const target=state.planes.find(e=>e.id===state.missileOrders[p.id]&&e.alive);b.textContent=selecting?'Tocca un nemico · annulla':`Missili ${p.missilesRemaining} · ${target?'annulla '+target.name:'scegli bersaglio'}`;b.disabled=p.missilesRemaining<=0;}
  }
  function selectAt(x,y){
    if(!selecting)return false;
    const hit=PlanningControls.pickPlanningTarget(state.planes.filter(t=>t.team==='player'||!cloudHidden(t)),x,y,state.camera.zoom),p=getSelectedPlane();
    if(hit?.type==='enemy'&&p){const problem=launchProblem(p,hit.plane,state.missileConfig);if(problem){showToast(problem);return true;}state.missileOrders[p.id]=hit.plane.id;selecting=false;showToast('Bersaglio selezionato: il lancio sarà verificato a inizio turno');}
    else showToast('Tocca un aereo nemico per il missile');
    update();return true;
  }
  function launch(){
    const c=state.missileConfig;if(!c)return;
    for(const p of state.planes){
      const target=p.team==='enemy'&&c.enemyAutoFire
        ? state.planes.filter(t=>t.team==='player'&&t.alive&&cloudVisible(p,t)).sort((a,b)=>dist(p.x,p.y,a.x,a.y)-dist(p.x,p.y,b.x,b.y))[0]
        : state.planes.find(t=>t.id===state.missileOrders[p.id]&&t.alive&&t.team!==p.team);
      if(!p.alive||!target||!(p.missilesRemaining>0))continue;
      if(launchProblem(p,target,c)){
        spawnFloatingText(p.x,p.y-40,'LANCIO NON POSSIBILE', '#ffd27c');continue;
      }
      state.missiles.push(Missiles.create(p,target,c));p.missilesRemaining--;spawnFloatingText(p.x,p.y-40,'MISSILE LANCIATO','#ffd27c');
    }
    state.missileOrders={};selecting=false;
  }
  function step(dt){
    for(const m of state.missiles||[]){
      if(!m.alive)continue;const target=state.planes.find(p=>p.id===m.targetId&&p.alive&&cloudVisible(m,p));
      const x=m.x,y=m.y,hit=Missiles.step(m,target,dt);
      if(getTerrainImpactPoint(x,y,m.x,m.y)){m.alive=false;m.reason='terrain';continue;}
      if(m.x<0||m.y<0||m.x>MAP_WIDTH||m.y>MAP_HEIGHT){m.alive=false;m.reason='boundary';continue;}
      if(hit&&target)applyDamage(target,m.config.damage,m.x,m.y);
    }
    state.missiles=(state.missiles||[]).filter(m=>m.alive);
  }
  function draw(){
    const p=getSelectedPlane(),c=state.missileConfig;
    if(state.phase==='planning'&&p&&c&&p.missilesRemaining>0){
      ctx.save();ctx.strokeStyle='rgba(255,195,90,.65)';ctx.lineWidth=2;ctx.setLineDash([8,10]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.arc(p.x,p.y,c.launchRange,p.angle-c.launchHalfAngle,p.angle+c.launchHalfAngle);ctx.closePath();ctx.stroke();
      const target=state.planes.find(e=>e.id===state.missileOrders[p.id]&&e.alive);if(target){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(target.x,target.y);ctx.stroke();ctx.fillStyle='#ffe2a3';ctx.font='bold 15px Inter';ctx.fillText('BERSAGLIO ATTUALE · NON È LA ROTTA',p.x,p.y-50);}ctx.restore();
    }
    for(const m of state.missiles||[]){ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.angle);ctx.strokeStyle='#ffb55e';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-16,0);ctx.lineTo(5,0);ctx.stroke();ctx.fillStyle='#f9ebc8';ctx.beginPath();ctx.moveTo(11,0);ctx.lineTo(-2,-4);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.restore();}
  }
  function connect(){document.getElementById('missileButton').addEventListener('click',()=>{const p=getSelectedPlane();if(p&&state.missileOrders[p.id]){delete state.missileOrders[p.id];selecting=false;showToast('Lancio annullato');}else{selecting=!selecting;if(selecting)showToast('Tocca il bersaglio nemico');}update();});}
  return {init,equip,update,selectAt,launch,step,draw,connect};
})();
