/* Movimento das navi, uscita dal settore e nube evasiva. */
var Act2World=(()=>{
 function step(seconds,turnFraction){
  for(const g of state.groundUnits||[]){
   if(!g.alive||g.arrived||!g.motion)continue;
   const {x,y,speed,arrivalRadius=8}=g.motion,dx=x-g.x,dy=y-g.y,d=Math.hypot(dx,dy),travel=Math.min(d,speed*turnFraction);
   if(d>0){g.x+=dx/d*travel;g.y+=dy/d*travel;}if(Math.hypot(x-g.x,y-g.y)<=arrivalRadius)g.arrived=true;
  }
  const o=state.currentObjective;if(o?.type==='escape')for(const p of state.planes){
   if(p.alive&&(o.bomberIds||[]).includes(p.id)&&Math.hypot(p.x-o.exit.x,p.y-o.exit.y)<=o.exit.radius){p.escaped=true;p.alive=false;}
  }
  if(o?.type==='pursuit'&&o.rendezvous)for(const p of state.planes){if(p.alive&&(o.runnerIds||[]).includes(p.id)&&Math.hypot(p.x-o.rendezvous.x,p.y-o.rendezvous.y)<=o.rendezvous.radius)p.reachedRendezvous=true;}
  state.gasClouds ||= [];
  for(const p of state.planes){
   if(!p.alive||p.activeAbilityId!=='gas')continue;
   p.gasDelay=(p.gasDelay||0)-seconds;if(p.gasDelay<=0){p.gasDelay=.35;state.gasClouds.push({x:p.x,y:p.y,team:p.team,ttl:5,radius:55});}
  }
  for(const cloud of state.gasClouds)cloud.ttl-=seconds;state.gasClouds=state.gasClouds.filter(c=>c.ttl>0);
  for(const p of state.planes){
   if(!p.alive)continue;
   if(state.gasClouds.some(c=>c.team!==p.team&&Math.hypot(p.x-c.x,p.y-c.y)<c.radius)){
    p.gasDamageClock=(p.gasDamageClock||0)+seconds;if(p.gasDamageClock>=.25){applyDamage(p,15*p.gasDamageClock,p.x,p.y);p.gasDamageClock=0;}
   }else p.gasDamageClock=0;
  }
 }
 function draw(){
  ctx.save();ctx.beginPath();ctx.rect(0,0,MAP_WIDTH,MAP_HEIGHT);ctx.clip();for(const c of state.gasClouds||[]){ctx.beginPath();ctx.arc(c.x,c.y,c.radius,0,Math.PI*2);ctx.fillStyle='rgba(139,174,91,.18)';ctx.fill();ctx.strokeStyle='rgba(188,214,129,.45)';ctx.lineWidth=2;ctx.stroke();}
  const o=state.currentObjective;
  if(o?.type==='convoy'){
   const ship=(state.groundUnits||[]).find(g=>g.id===o.targetId);
   if(ship?.motion&&!ship.arrived&&ship.alive){
    const scale=state.currentMissionData?.visualTheme==='painted'?1/state.camera.zoom:1;
    const d=ship.motion;ctx.beginPath();ctx.setLineDash([8*scale,7*scale]);ctx.moveTo(ship.x,ship.y);ctx.lineTo(d.x,d.y);ctx.strokeStyle='rgba(255,235,184,.8)';ctx.lineWidth=1.8*scale;ctx.stroke();
    ctx.beginPath();ctx.arc(d.x,d.y,d.arrivalRadius||8,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.font='bold '+Math.max(16,12*scale)+'px Inter, sans-serif';ctx.fillStyle='#f2e3b4';ctx.textAlign='center';ctx.fillText('PORTO',d.x,d.y-40-7*scale);
   }
  }
  if(o?.type==='pursuit'&&o.rendezvous){const z=o.rendezvous;ctx.beginPath();ctx.arc(z.x,z.y,z.radius,0,Math.PI*2);ctx.setLineDash([12,8]);ctx.strokeStyle='#e3c88a';ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([]);ctx.font='bold 20px sans-serif';ctx.fillStyle='#f2e3b4';ctx.textAlign='center';ctx.fillText('USCITA',z.x,z.y-z.radius-12);}
  if(o?.type==='escape'&&o.exit){ctx.beginPath();ctx.arc(o.exit.x,o.exit.y,o.exit.radius,0,Math.PI*2);ctx.setLineDash([12,8]);ctx.strokeStyle='#e3c88a';ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([]);ctx.font='bold 16px sans-serif';ctx.fillStyle='#f2e3b4';ctx.textAlign='center';ctx.fillText('USCITA',o.exit.x,o.exit.y-o.exit.radius-12);}
  ctx.restore();
 }
 return {step,draw};
})();
