/* Trasporti e alianti partecipano al combattimento ma seguono la propria rotta. */
var Airlift=(()=>{
  function init(s,create){
    const o=s.currentObjective,a=o?.airlift;
    if(!a)return;
    const team=o.attackerTeam==='player'?'enemy':'player';
    a.lanes.forEach(({y,delay=0},i)=>{
      const x=a.startX+(i%2)*110;
      for(const [type,offset] of [['c47',0],['horsa',a.gap]]){
        const p=create(type+i,(type==='c47'?'C-47 ':'Horsa ')+(i+1),team,type,x+offset,y,Math.PI);
        Object.assign(p,{autonomous:true,lane:i,plan:null,airliftReadyTurn:1+delay,airliftPending:delay>0});
        if(p.airliftPending)p.alive=false;
        s.planes.push(p);
      }
    });
    for(const g of s.groundUnits||[])if(o.shipIds.includes(g.id)&&g.motion?.delay>0){g.airliftReadyTurn=1+g.motion.delay;g.airliftPending=true;g.alive=false;}
  }
  function activate(s){
    for(const u of [...s.planes,...(s.groundUnits||[])])if(u.airliftPending&&s.turn>=u.airliftReadyTurn){u.airliftPending=false;u.alive=true;}
  }
  function step(s,dt){
    const a=s.currentObjective?.airlift;
    if(!a)return;
    activate(s);
    for(const p of s.planes){
      if(!p.autonomous||!p.alive)continue;
      if(p.planeClass==='c47'){
        if(!p.released){
          p.x-=a.towSpeed*dt;
          if(p.x<=a.releaseX)p.released=true;
        }else{
          // La virata di rientro lascia libero il corridoio di planata.
          p.angle=Math.min(Math.PI*2,p.angle+dt*1.35);
          p.x+=Math.cos(p.angle)*a.towSpeed*dt;
          p.y+=Math.sin(p.angle)*a.towSpeed*dt;
          if(p.x>=a.startX+215){p.alive=false;p.escaped=true;}
        }
        continue;
      }
      const tug=s.planes.find(t=>t.id==='c47'+p.lane);
      if(!p.released&&tug.alive&&!tug.released){p.x=tug.x+a.gap;continue;}
      if(!p.released){p.released=true;p.remaining=a.glideRange;}
      const field=a.lanes[p.lane],travel=Math.min(p.remaining,a.glideSpeed*dt);
      p.x-=travel;p.remaining-=travel;
      if(p.x<=field.x){
        p.x=field.x;p.landed=true;p.escaped=true;p.alive=false;
      }else if(p.remaining<=0){
        p.hp=0;p.alive=false;p.short=true;
      }
    }
  }
  function draw(s,ctx){
    const o=s.currentObjective,a=o?.airlift;
    if(!a)return;
    ctx.save();
    const scale=1/s.camera.zoom;
    for(const ship of s.groundUnits){
      if(!o.shipIds.includes(ship.id)||!ship.alive||ship.arrived)continue;
      ctx.save();ctx.strokeStyle='#f9ebbf99';ctx.lineWidth=1.5*scale;ctx.setLineDash([6*scale,8*scale]);
      ctx.beginPath();ctx.moveTo(ship.x,ship.y);ctx.lineTo(ship.motion.x,ship.motion.y);ctx.stroke();ctx.restore();
    }
    for(const p of s.planes){
      if(!p.autonomous||p.planeClass!=='horsa')continue;
      const field=a.lanes[p.lane];
      ctx.save();ctx.translate(field.x,field.y);
      ctx.fillStyle=p.landed?'#376152cc':'#e5d6a177';ctx.strokeStyle=p.alive?'#ffe9b7':'#4a5449';
      ctx.lineWidth=2*scale;ctx.setLineDash([9*scale,5*scale]);
      ctx.fillRect(-75,-30,150,60);ctx.strokeRect(-75,-30,150,60);
      ctx.scale(scale,scale);ctx.textAlign='center';ctx.font='bold 12px Inter';
      ctx.fillStyle=p.landed?'#fff5ce':'#203a37';
      ctx.fillText(p.landed?'✓':p.airliftPending?'T'+p.airliftReadyTurn:p.alive?'Z '+(p.lane+1):'×',0,4);ctx.restore();
      if(!p.alive)continue;
      const tug=s.planes.find(t=>t.id==='c47'+p.lane);
      if(!p.released&&tug.alive){
        ctx.strokeStyle='#493d2a';ctx.lineWidth=2*scale;ctx.beginPath();
        ctx.moveTo(tug.x+36,tug.y);ctx.lineTo(p.x-38,p.y);ctx.stroke();ctx.lineWidth=.85*scale;ctx.strokeStyle='#ffe0a2';ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {init,activate,step,draw};
})();
