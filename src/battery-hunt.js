/* Caccia alle batterie. La ricognizione identifica un settore, lo sgancio richiede un passaggio successivo. */
var BatteryHunt=(()=>{
  function init(s,random=Math.random){
    const o=s.currentObjective;
    if(o?.type!=='battery_hunt')return;
    for(const pair of o.pairs){
      const live=pair[Math.floor(random()*pair.length)];
      for(const id of pair){
        const site=s.groundUnits.find(g=>g.id===id);
        site.decoy=id!==live;
        site.bombOnly=true;
        site.scannedAt=null;
      }
    }
  }
  function step(s){
    const o=s.currentObjective;
    for(const pair of o.pairs){
      const sites=pair.map(id=>s.groundUnits.find(g=>g.id===id));
      const battery=sites.find(g=>!g.decoy);
      if(!battery.alive)continue;
      for(const p of s.planes){
        if(!p.alive||p.team!==o.attackerTeam)continue;
        if(battery.scannedAt==null){
          const seen=sites.find(g=>Math.hypot(p.x-g.x,p.y-g.y)<=o.scanRadius);
          if(seen)for(const site of sites)site.scannedAt=s.turn;
          continue;
        }
        if(battery.scannedAt>=s.turn||!o.strikeIds.includes(p.id)||p.released)continue;
        if(Math.hypot(p.x-battery.x,p.y-battery.y)>o.dropRadius)continue;
        p.released=true;
        battery.hp=0;battery.alive=false;
        triggerExplosion(battery.x,battery.y);
        spawnFloatingText(battery.x,battery.y-38,'BATTERIA '+battery.id+' DISTRUTTA','#ffcb7a');
        break;
      }
    }
  }
  function report(s){
    const o=s.currentObjective,attack=o.attackerTeam==='player';
    const sites=s.groundUnits.filter(g=>g.bombOnly&&!g.decoy&&g.scannedAt===s.turn);
    if(!sites.length)return null;
    const ids=sites.map(g=>g.id).join(' e ');
    return attack?{call:'OSSERVATORE',text:'Fuoco dalle piazzole '+ids+'. Coordinate confermate. Lightning, potete entrare!'}
      :{call:'POSTO COSTIERO',text:'Ci hanno individuati. Coprite '+ids+'! Cercate le doppie code.'};
  }
  function drawSite(g,o){
    const hidden=g.scannedAt==null&&o.attackerTeam==='player';
    const empty=!hidden&&g.decoy,zoom=state.camera.zoom;
    ctx.save();ctx.translate(g.x,g.y);
    const color=hidden?'#fff2c7':empty?'#c3c6b5':g.team==='player'?'#9cf4db':'#ffce67';
    if(!empty){
      ctx.beginPath();ctx.arc(0,0,hidden?o.scanRadius:o.dropRadius,0,Math.PI*2);
      ctx.strokeStyle=color;ctx.lineWidth=2/zoom;
      if(hidden)ctx.setLineDash([8/zoom,6/zoom]);
      ctx.stroke();ctx.setLineDash([]);
    }
    ctx.scale(1/zoom,1/zoom);
    ctx.fillStyle='#132e32';ctx.strokeStyle=color;ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle=color;ctx.textAlign='center';ctx.font='bold 14px sans-serif';
    ctx.fillText(g.id+(hidden?'?':''),0,5);
    if(!hidden){
      ctx.fillStyle='#132e32';ctx.fillRect(-34,20,68,16);
      ctx.fillStyle=color;ctx.font='bold 10px sans-serif';
      ctx.fillText(empty?'ESCA':g.scannedAt==null?'COPERTA':'SCOPERTA',0,32);
    }
    ctx.restore();
  }
  return {init,step,report,drawSite};
})();
