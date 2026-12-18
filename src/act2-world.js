/* Movimento delle navi, uscita dal settore e nube evasiva. */
var Act2World=(()=>{
 // L’ingresso in porto decide l’esito. L’accostata prosegue nei fotogrammi del replay.
 function dock(g,dt){
  const berth=g.motion.berth;
  if(!berth||g.docked)return;
  const start=g.dockStart??={x:g.x,y:g.y};
  const t=g.dockProgress=Math.min(1,(g.dockProgress||0)+dt/berth.duration);
  const u=1-t,{a,b}=berth;
  for(const k of ['x','y'])g[k]=u*u*u*start[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t*t*t*berth[k];
  const tangent=k=>u*u*(a[k]-start[k])+2*u*t*(b[k]-a[k])+t*t*(berth[k]-b[k]);
  g.heading=Math.atan2(tangent('y'),tangent('x'));
  g.docked=t===1;
 }
 // Un solo calcolo per moto, previsione e rotta mostrata sulla carta.
 function project(g,turns){
  const m=g.motion,points=m.waypoints||[];
  let {x,y,heading}=g,leg=g.leg||0,left=m.speed*turns;
  while(leg<=points.length){
   const next=points[leg]||m,dx=next.x-x,dy=next.y-y,d=Math.hypot(dx,dy);
   if(d>0)heading=Math.atan2(dy,dx);
   if(d>left){x+=dx*left/d;y+=dy*left/d;break;}
   x=next.x;y=next.y;left-=d;
   if(leg===points.length)break;
   leg++;
  }
  return {x,y,leg,heading,arrived:leg===points.length&&Math.hypot(m.x-x,m.y-y)<=(m.arrivalRadius??8)};
 }
 function step(seconds,turnFraction){
  const bridgeObjective=state.currentObjective?.type==='bridges'?state.currentObjective:null;
  if(bridgeObjective)Bridges.step(state,turnFraction,project);
  for(const g of state.groundUnits||[]){
   if(bridgeObjective&&[bridgeObjective.targetId,bridgeObjective.engineId,...bridgeObjective.trainIds].includes(g.id))continue;
   if(!g.alive||!g.motion)continue;
   if(g.arrived){dock(g,turnFraction);continue;}
   Object.assign(g,project(g,turnFraction));
  }
  const o=state.currentObjective;
  if(o?.type==='crossing'&&o.exit&&state.groundUnits.filter(g=>o.targetIds.includes(g.id)&&!g.alive).length>=o.required){
    for(const p of state.planes)if(p.alive&&p.team===o.attackerTeam&&Math.hypot(p.x-o.exit.x,p.y-o.exit.y)<=o.exit.radius){
      p.reachedRendezvous=true;
    }
  }
  if(o?.type==='finale'){
   state.finaleCorridorOpen=Finale.corridorOpen(state);
   if(state.finaleCorridorOpen)for(const p of state.planes)if(p.alive&&p.team===o.runnerTeam&&[...o.bomberIds,...o.missingIds].includes(p.id)&&Math.hypot(p.x-o.exit.x,p.y-o.exit.y)<=o.exit.radius){p.escaped=true;p.alive=false;}
  }
  if(o?.type==='escape')for(const p of state.planes){
   if(p.alive&&(o.bomberIds||[]).includes(p.id)&&Math.hypot(p.x-o.exit.x,p.y-o.exit.y)<=o.exit.radius){p.escaped=true;p.alive=false;}
  }
  if(o?.type==='pursuit'&&o.rendezvous)for(const p of state.planes){if(p.alive&&(o.runnerIds||[]).includes(p.id)&&Math.hypot(p.x-o.rendezvous.x,p.y-o.rendezvous.y)<=o.rendezvous.radius) {
    p.reachedRendezvous=true;
   }
  }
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
    const d=ship.motion;ctx.beginPath();ctx.setLineDash([8*scale,7*scale]);ctx.moveTo(ship.x,ship.y);for(const point of (d.waypoints||[]).slice(ship.leg||0))ctx.lineTo(point.x,point.y);ctx.lineTo(d.x,d.y);ctx.strokeStyle='rgba(255,235,184,.8)';ctx.lineWidth=1.8*scale;ctx.stroke();
    ctx.beginPath();ctx.arc(d.x,d.y,d.arrivalRadius||8,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.font='bold '+Math.max(16,12*scale)+'px Inter, sans-serif';ctx.fillStyle='#f2e3b4';ctx.textAlign='center';ctx.fillText('PORTO',d.x,d.y-40-7*scale);
   }
  }
  const z=o?.rendezvous||o?.exit;
  const waiting=o?.type==='crossing'&&state.groundUnits.filter(g=>o.targetIds.includes(g.id)&&!g.alive).length<o.required;
  if(z&&!waiting){const scale=1/state.camera.zoom;ctx.beginPath();ctx.arc(z.x,z.y,z.radius,0,Math.PI*2);ctx.setLineDash([12*scale,8*scale]);ctx.strokeStyle='#e3c88a';ctx.lineWidth=3*scale;ctx.stroke();ctx.setLineDash([]);ctx.font='bold '+Math.max(20,14*scale)+'px sans-serif';ctx.fillStyle='#f2e3b4';ctx.textAlign='center';ctx.fillText(z.label||'USCITA',z.x,z.y-z.radius-12*scale);}
  ctx.restore();
 }
 return {step,draw,project};
})();
