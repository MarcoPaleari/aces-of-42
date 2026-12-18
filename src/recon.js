/* Ricognizione: i siti sono indistinguibili finché non vengono fotografati. */
var Recon=(()=>{
  const norm=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function straight(plan){
    if(!plan)return false;
    const tangent=t=>{const u=1-t;return Math.atan2(3*u*u*(plan.p1.y-plan.p0.y)+6*u*t*(plan.p2.y-plan.p1.y)+3*t*t*(plan.p3.y-plan.p2.y),3*u*u*(plan.p1.x-plan.p0.x)+6*u*t*(plan.p2.x-plan.p1.x)+3*t*t*(plan.p3.x-plan.p2.x));};
    let previous=tangent(0),angle=0,low=0,high=0;
    for(let i=1;i<=60;i++){const next=tangent(i/60);angle+=norm(next-previous);previous=next;low=Math.min(low,angle);high=Math.max(high,angle);if(high-low>.22)return false;}
    return true;
  }
  function intersects(a,b,site,r){const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((site.x-a.x)*dx+(site.y-a.y)*dy)/d)):0;return Math.hypot(a.x+t*dx-site.x,a.y+t*dy-site.y)<=r;}
  function init(s,random=Math.random){
    s.reconTrueIds=[];s.reconPhotos=[];
    const o=s.currentObjective;if(o?.type!=='recon')return;
    const ids=[...o.siteIds];while(s.reconTrueIds.length<2)s.reconTrueIds.push(ids.splice(Math.floor(random()*ids.length),1)[0]);
    for(const g of s.groundUnits.filter(g=>o.siteIds.includes(g.id))){delete g.photographed;delete g.authentic;}
  }
  function step(s,previous,emit=()=>{}){
    const o=s.currentObjective;if(o?.type!=='recon')return;
    const p=s.planes.find(p=>p.id===o.scoutId&&p.team===o.attackerTeam&&p.alive);if(!p)return;
    if(straight(p.plan))for(const g of s.groundUnits.filter(g=>o.siteIds.includes(g.id)&&!g.photographed)){
      if(!intersects(previous||p,p,g,o.photoRadius))continue;
      g.photographed=true;g.authentic=s.reconTrueIds.includes(g.id);s.reconPhotos.push(g.id);
      emit({type:'text',x:g.x,y:g.y-35,text:g.id+' · '+(g.authentic?'FOTO VALIDA':'FALSO SITO'),color:g.authentic?'#aaf4c4':'#f3d9a1'});
      emit({type:'toast',text:'Sito '+g.id+': '+(g.authentic?'foto valida acquisita':'falso sito fotografato')});
    }
    if(s.reconPhotos.some(id=>s.reconTrueIds.includes(id))&&intersects(previous||p,p,o.exit,o.exit.radius))p.reconReturned=true;
  }
  function preview(s,p,bezier){
    const o=s.currentObjective;if(o?.type!=='recon'||p.id!==o.scoutId||p.team!=='player'||!p.plan)return;
    const valid=straight(p.plan),limit=Math.min(p.plan.boundaryHit??1,p.plan.terrainHit?.t??1);
    for(const g of s.groundUnits.filter(g=>o.siteIds.includes(g.id)&&!g.photographed)){
      let prev=bezier(p.plan.p0,p.plan.p1,p.plan.p2,p.plan.p3,0),hit=false;
      for(let i=1;i<=60;i++){const t=limit*i/60,next=bezier(p.plan.p0,p.plan.p1,p.plan.p2,p.plan.p3,t);if(intersects(prev,next,g,o.photoRadius))hit=true;prev=next;}
      if(!hit)continue;
      ctx.save();ctx.translate(g.x,g.y);ctx.scale(1/s.camera.zoom,1/s.camera.zoom);ctx.textAlign='center';ctx.font='bold 12px sans-serif';ctx.fillStyle=valid?'#aaf4c4':'#ffb3a5';ctx.fillText(valid?'FOTO PREVISTA':'ROTTA TROPPO CURVA',0,-32);ctx.restore();
    }
  }
  function drawSite(g,o){
    ctx.save();ctx.translate(g.x,g.y);ctx.beginPath();ctx.arc(0,0,o.photoRadius,0,Math.PI*2);ctx.strokeStyle='#e7dfb5';ctx.lineWidth=2/state.camera.zoom;ctx.setLineDash([8/state.camera.zoom,6/state.camera.zoom]);ctx.stroke();ctx.setLineDash([]);ctx.scale(1/state.camera.zoom,1/state.camera.zoom);ctx.fillStyle='#243a38';ctx.strokeStyle='#eee2b8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#fff0c8';ctx.textAlign='center';ctx.font='bold 14px sans-serif';ctx.fillText(g.id,0,5);if(g.photographed){ctx.font='bold 10px sans-serif';ctx.fillText(g.authentic?'FOTO VALIDA':'FALSO SITO',0,32);}ctx.restore();
  }
  return {init,step,straight,intersects,preview,drawSite};
})();
