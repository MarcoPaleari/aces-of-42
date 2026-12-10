/* Scheda operativa: le ondate non sono sommate alle forze iniziali. */
var MissionBriefing=(()=>{
  function summarize(m){
    function group(fleet,hidden){
      const counts=new Map();for(const p of fleet||[])counts.set(p.planeClass,(counts.get(p.planeClass)||0)+1);
      return [...counts].map(([type,count])=>({type,count:hidden?null:count}));
    }
    return {allies:group(m.playerFleet,false),enemies:m.enemyTypesHidden?[{type:null,count:null}]:group(m.enemyFleet,!!m.enemyNumbersHidden)};
  }
  function sectors(cls,team){
    if(!cls)return [];
    const stats=team==='enemy'?{...cls,...(cls.enemyStats||{})}:cls;
    return Weapons.effective(stats,team,null).filter(w=>w.airDamage>0);
  }
  function preview(canvas,cls,type,team,drawPlane,showSectors){
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const center={x:canvas.width/2,y:canvas.height/2},orientation=-Math.PI/2;
    if(showSectors){
      const arms=sectors(cls,team),max=Math.max(1,...arms.map(w=>w.range)),scale=48/max;
      for(const [index,w] of arms.entries()){
        const origin=Weapons.origin({x:center.x,y:center.y,angle:orientation},{...w,position:{forward:(w.position?.forward||0)*scale,right:(w.position?.right||0)*scale}});
        const angle=orientation+w.angle;ctx.beginPath();ctx.moveTo(origin.x,origin.y);
        ctx.arc(origin.x,origin.y,w.range*scale,angle-w.halfAngle,angle+w.halfAngle);ctx.closePath();
        ctx.fillStyle=index===0?'rgba(246,128,105,.23)':'rgba(242,189,111,.25)';ctx.fill();ctx.strokeStyle=index===0?'#e78778':'#e9c389';ctx.lineWidth=1.5;ctx.stroke();
      }
    }
    drawPlane({id:'briefing-preview',team,planeClass:type,activeAbilityId:null,isBriefing:true},center.x,center.y,orientation,true,ctx);
  }
  function render(m,catalog,container,header,drawPlane){
    header.textContent='FORZE IN CAMPO';container.replaceChildren();
    const data=summarize(m);
    for(const [side,label,list] of [['player','ALLEATI',data.allies],['enemy','NEMICI AVVISTATI',data.enemies]]){
      const section=document.createElement('section');section.className='briefing-force '+side;
      const title=document.createElement('h3');title.textContent=label;section.appendChild(title);
      for(const entry of list){
        const row=document.createElement('div');row.className='briefing-force-row';
        const cls=entry.type&&catalog[entry.type],renderClass=cls?.renderClass||entry.type;
        const icon=document.createElement('span');icon.className='briefing-force-icon';icon.setAttribute('aria-hidden','true');
        if(entry.type&&drawPlane){const canvas=document.createElement('canvas');canvas.width=130;canvas.height=120;canvas.className='briefing-plane';icon.appendChild(canvas);preview(canvas,cls,entry.type,side,drawPlane,renderClass==='bomber');}
        else if(!entry.type)icon.textContent='?';row.appendChild(icon);
        const details=document.createElement('div');const name=document.createElement('strong');
        name.textContent=!entry.type?'Tipo non identificato':side==='player'?(cls?.fullTitle||entry.type):(m.tutorial?'Bersaglio di addestramento':cls?.enemyTitle||cls?.enemyLabel||entry.type);
        details.appendChild(name);const quantity=document.createElement('span');quantity.className='briefing-quantity';quantity.textContent=entry.count===null?' · numero sconosciuto':` · ${entry.count} ${entry.count===1?'velivolo':'velivoli'}`;details.appendChild(quantity);
        const info=document.createElement('p');info.textContent=!entry.type?'Nessun dato disponibile.':renderClass==='bomber'?'Rosso: arma frontale · Oro: torretta. Bombe sulla verticale.':side==='player'?'Caccia intercettore':m.tutorial?'Esercizio di intercettazione':'Caccia nemico';details.appendChild(info);
        row.appendChild(details);section.appendChild(row);
      }
      container.appendChild(section);
    }
  }
  return {summarize,sectors,preview,render};
})();
