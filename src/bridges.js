/* Scelta e impegno dell'attraversamento; il treno si ferma con la locomotiva. */
var Bridges=(()=>{
  const unit=(s,id)=>s.groundUnits.find(g=>g.id===id);
  function choose(s,id){
    const o=s.currentObjective,c=unit(s,o?.targetId),b=unit(s,id);
    if(o?.type!=='bridges'||!c?.alive||c.bridgeCommitted||!o.bridgeIds.includes(id)||!b?.alive)return false;
    c.bridgeChoice=id;return true;
  }
  function init(s){const o=s.currentObjective;if(o?.type==='bridges'){const c=unit(s,o.targetId);if(c)c.bridgeChoice=o.bridgeIds.find(id=>unit(s,id)?.alive)||null;}}
  function step(s,fraction,project){
    const o=s.currentObjective;if(o?.type!=='bridges')return;
    const c=unit(s,o.targetId),engine=unit(s,o.engineId);
    if(c?.alive&&!c.arrived){
      const available=o.bridgeIds.filter(id=>unit(s,id)?.alive);
      if(!c.bridgeCommitted&&!available.includes(c.bridgeChoice))c.bridgeChoice=available[0]||null;
      if(c.bridgeCommitted){
        if(unit(s,c.bridgeCommitted)?.alive)Object.assign(c,project(c,fraction));
      }else if(c.motion){
        Object.assign(c,project(c,fraction));
        if(c.arrived&&c.bridgeChoice){
          c.bridgeCommitted=c.bridgeChoice;c.motion=JSON.parse(JSON.stringify(o.routes[c.bridgeChoice]));c.leg=0;c.arrived=false;
        }
      }
    }
    if(engine?.alive){
      for(const id of [o.engineId,...o.trainIds]){const g=unit(s,id);if(g?.alive&&g.motion&&!g.arrived)Object.assign(g,project(g,fraction));}
    }
  }
  function refresh(s){
    const panel=document.getElementById('bridgeOrders'),o=s.currentObjective;
    const c=o?.type==='bridges'&&unit(s,o.targetId);
    panel.hidden=!(c&&o.attackerTeam==='enemy'&&c.alive&&!c.bridgeCommitted&&s.phase==='planning');
    if(panel.hidden)return;
    if(!unit(s,c.bridgeChoice)?.alive)c.bridgeChoice=o.bridgeIds.find(id=>unit(s,id)?.alive)||null;
    for(const id of o.bridgeIds){const b=document.getElementById('bridge-'+id),bridge=unit(s,id);if(!b)continue;b.disabled=!bridge?.alive;b.setAttribute('aria-pressed',String(c.bridgeChoice===id));b.textContent=(id==='west'?'Ponte ovest':'Ponte est')+(bridge?.alive?(c.bridgeChoice===id?' ✓':''):' · crollato');}
  }
  function draw(s){
    const o=s.currentObjective;if(o?.type!=='bridges')return;
    const c=unit(s,o.targetId),scale=1/s.camera.zoom;
    if(c?.alive&&!c.arrived){
      for(const id of o.bridgeIds){const b=unit(s,id),r=o.routes[id];if(!b?.alive)continue;ctx.save();ctx.strokeStyle=id===(c.bridgeCommitted||c.bridgeChoice)?'#ffe1a0':'rgba(238,222,184,.48)';ctx.lineWidth=(id===(c.bridgeCommitted||c.bridgeChoice)?3:1.5)*scale;ctx.setLineDash([9*scale,7*scale]);ctx.beginPath();ctx.moveTo(c.x,c.y);if(!c.bridgeCommitted&&c.motion){for(const p of (c.motion.waypoints||[]).slice(c.leg||0))ctx.lineTo(p.x,p.y);ctx.lineTo(c.motion.x,c.motion.y);}for(const p of (r.waypoints||[]).slice(c.bridgeCommitted?(c.leg||0):0))ctx.lineTo(p.x,p.y);ctx.lineTo(r.x,r.y);ctx.stroke();ctx.restore();}
    }
  }
  function drawRuined(g,s){ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.heading||0);ctx.scale(1/s.camera.zoom,1/s.camera.zoom);ctx.strokeStyle='#49372b';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-30,-9);ctx.lineTo(-8,-9);ctx.moveTo(8,9);ctx.lineTo(30,9);ctx.stroke();ctx.fillStyle='#ffb789';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('PONTE CROLLATO',0,26);ctx.restore();}
  function drawStoppedEngine(g,s){ctx.save();ctx.translate(g.x,g.y);ctx.scale(1/s.camera.zoom,1/s.camera.zoom);ctx.fillStyle='#59463b';ctx.fillRect(-21,-9,42,18);ctx.strokeStyle='#e99c72';ctx.lineWidth=2;ctx.strokeRect(-21,-9,42,18);ctx.fillStyle='#ffcb9c';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('LOCOMOTIVA FERMA',0,25);ctx.restore();}
  return {init,choose,step,refresh,draw,drawRuined,drawStoppedEngine};
})();
