/* Nubi operative: geometria identica per contatti, tiro e carta. */
var Clouds=(()=>{
  const banks=s=>s.currentMissionData?.cloudBanks||[];
  function hidden(x,y,s){return banks(s).some(b=>((x-b.x)/b.rx)**2+((y-b.y)/b.ry)**2<=1);}
  function intersects(a,b,cloud){
    const x=(a.x-cloud.x)/cloud.rx,y=(a.y-cloud.y)/cloud.ry,dx=(b.x-a.x)/cloud.rx,dy=(b.y-a.y)/cloud.ry,d=dx*dx+dy*dy;
    const t=d?Math.max(0,Math.min(1,-(x*dx+y*dy)/d)):0;
    return (x+t*dx)**2+(y+t*dy)**2<=1;
  }
  function visible(observer,contact,s){return !banks(s).some(b=>intersects(observer,contact,b));}
  function draw(ctx,s){
    for(const b of banks(s)){ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.rx,b.ry);ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fillStyle='rgba(220,229,228,.55)';ctx.fill();ctx.strokeStyle='rgba(243,248,244,.8)';ctx.lineWidth=3/Math.max(b.rx,b.ry);ctx.setLineDash([12/Math.max(b.rx,b.ry),8/Math.max(b.rx,b.ry)]);ctx.stroke();ctx.restore();}
  }
  function drawMini(ctx,s,rect,width,height){
    for(const b of banks(s)){ctx.save();ctx.translate(rect.x+b.x/width*rect.w,rect.y+b.y/height*rect.h);ctx.scale(b.rx/width*rect.w,b.ry/height*rect.h);ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fillStyle='rgba(224,233,232,.62)';ctx.fill();ctx.restore();}
  }
  return {hidden,visible,draw,drawMini};
})();
