/* Carta tattica ridotta: usa la stessa costa e lo stesso profilo delle isole. */
var MiniMap=(()=>{
 function viewport(left,top,right,bottom,width,height){
  const clamp=(v,max)=>Math.max(0,Math.min(max,v));
  const x1=clamp(left,width),y1=clamp(top,height),x2=clamp(right,width),y2=clamp(bottom,height);
  return {x:x1/width,y:y1/height,w:Math.max(0,x2-x1)/width,h:Math.max(0,y2-y1)/height};
 }
 function draw(ctx,rect,world,shoreX){
  const {x,y,w,h}=rect,{width,height,layout,islands,objective,groundUnits=[]}=world;
  const px=v=>x+v/width*w,py=v=>y+v/height*h;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle='#779f9d';ctx.fillRect(x,y,w,h);
  if(layout?.type==='inland_plain'||layout?.type==='river_bridge'){ctx.fillStyle='#a5af8b';ctx.fillRect(x,y,w,h);}
  let painted=false;
  if(world.mapImage?.bounds){
   ctx.save();ctx.translate(x,y);ctx.scale(w/width,h/height);
   painted=TacticalPresentation.drawMapImage(ctx,world.mapImage,width,height);ctx.restore();
  }
  if(!painted && (layout?.type==='coast_left'||layout?.type==='coast_right')){
   const left=layout.type==='coast_left',edge=left?x:x+w;ctx.beginPath();ctx.moveTo(edge,y);
   for(let yy=0;yy<=height;yy+=60){const coast=left?shoreX(yy,layout):(layout.coastX||1560)+Math.sin(yy*.006+1.2)*48+Math.cos(yy*.014)*22;ctx.lineTo(px(coast),py(yy));}
   ctx.lineTo(edge,y+h);ctx.closePath();ctx.fillStyle='#a5af8b';ctx.fill();ctx.strokeStyle='#6b7058';ctx.lineWidth=1;ctx.stroke();
  }
  if(layout?.east){
   ctx.beginPath();ctx.moveTo(x+w,y);
   for(let yy=0;yy<=height;yy+=20)ctx.lineTo(px(width-shoreX(yy,layout.east)),py(yy));
   ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fillStyle='#a5af8b';ctx.fill();
  }
  for(const island of islands||[]){
   ctx.beginPath();
   if(island.landRidge&&island.peakPoly?.length){island.peakPoly.forEach((p,i)=>i?ctx.lineTo(px(p.x),py(p.y)):ctx.moveTo(px(p.x),py(p.y)));}
   else for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,seed=island.seed||0,r=island.baseR*(1+.16*Math.sin(a*3+seed)+.09*Math.cos(a*5-seed*1.7));const xx=px(island.x+Math.cos(a)*r),yy=py(island.y+Math.sin(a)*r*.84);if(i)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);}
   ctx.closePath();ctx.fillStyle=island.landRidge?'#747c60':'#b8b094';ctx.fill();ctx.strokeStyle='#626c58';ctx.lineWidth=.7;ctx.stroke();
  }
  for(const g of groundUnits){if(!g.alive)continue;ctx.fillStyle=g.unitType==='recon_site'?'#eee2b8':g.team==='player'?'#dcebd0':'#edb0a5';ctx.fillRect(px(g.x)-2,py(g.y)-2,4,4);}
  if(objective?.rendezvous||objective?.exit){const z=objective.rendezvous||objective.exit;ctx.strokeStyle='#ffe17c';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px(z.x),py(z.y),Math.max(3,z.radius/width*w),0,Math.PI*2);ctx.stroke();}
  ctx.restore();
 }
 return {draw,viewport};
})();
