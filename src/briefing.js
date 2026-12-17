/* Scheda operativa: le ondate non sono sommate alle forze iniziali. */
var MissionBriefing=(()=>{
  function summarize(m){
    function group(fleet,hidden){
      const counts=new Map();for(const p of fleet||[])counts.set(p.planeClass,(counts.get(p.planeClass)||0)+1);
      return [...counts].map(([type,count])=>({type,count:hidden?null:count}));
    }
    return {allies:group(m.playerFleet,false),enemies:m.enemyTypesHidden?[{type:null,count:null}]:group(m.enemyFleet,true)};
  }
  function sectors(cls,team){
    if(!cls)return [];
    const stats=cls;
    return Weapons.effective(stats,team,null).filter(w=>w.airDamage>0);
  }
  function preview(canvas,cls,type,team,drawPlane,showSectors){
    const ctx=canvas.getContext('2d');if(!ctx)return;
    if(typeof TacticalPresentation!=='undefined')TacticalPresentation.onImageReady?.(cls?.image,()=>preview(canvas,cls,type,team,drawPlane,showSectors));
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
    if(m.tutorial){header.hidden=true;return;}
    header.hidden=false;
    for(const [side,label,list] of [['player',m.front==='axis'?'LE TUE FORZE':'ALLEATI',data.allies],['enemy','NEMICI AVVISTATI',data.enemies]]){
      const section=document.createElement('section');section.className='briefing-force '+side;
      const title=document.createElement('h3');title.textContent=label;section.appendChild(title);
      // Mostra a parte le formazioni annunciate, senza gonfiare la pattuglia iniziale.
      if(m.showWaves&&!(side==='enemy'&&m.enemyTypesHidden)){
        for(const wave of m.reinforcements.filter(w=>w.team===side)){
          const counts=new Map();
          for(const p of wave.fleet)counts.set(p.planeClass,(counts.get(p.planeClass)||0)+1);
          for(const [type,count] of counts)list.push({type,count:side==='player'?count:null,wave});
        }
      }
      for(const entry of list){
        const row=document.createElement('div');row.className='briefing-force-row';
        const cls=entry.type&&catalog[entry.type],renderClass=cls?.renderClass||entry.type;
        const icon=document.createElement('span');icon.className='briefing-force-icon';icon.setAttribute('aria-hidden','true');
        if(entry.type&&drawPlane){const canvas=document.createElement('canvas');canvas.width=130;canvas.height=120;canvas.className='briefing-plane';icon.appendChild(canvas);preview(canvas,cls,entry.type,side,drawPlane,renderClass==='bomber');}
        else if(!entry.type)icon.textContent='?';row.appendChild(icon);
        const details=document.createElement('div');const name=document.createElement('strong');
        name.textContent=!entry.type?'Tipo non identificato':side==='player'?(cls?.fullTitle||entry.type):(m.tutorial?'Bersaglio di addestramento':cls?.fullTitle||entry.type);
        details.appendChild(name);const quantity=document.createElement('span');quantity.className='briefing-quantity';quantity.textContent=entry.count===null?'':` · ${entry.count} ${entry.count===1?'velivolo':'velivoli'}`;if(entry.wave){
          const from={west:'ovest',east:'est',north:'nord',south:'sud'};
          quantity.textContent+=' · T'+entry.wave.turn+' da '+from[entry.wave.edge];
        }
        details.appendChild(quantity);
        const info=document.createElement('p');info.textContent=!entry.type?'Nessun dato disponibile.':renderClass==='bomber'?'Rosso: arma frontale · Oro: torretta. Bombe sulla verticale.':(cls?.roleHint||'Caccia');if(m.showWaves&&cls){
          const limits=side==='player'?m.abilityLimits:m.enemyAbilityLimits;
          if(entry.type==='bf109')info.textContent='Più veloce dello Spitfire, apre il fuoco da più lontano. Perde terreno in virata stretta.';
          if(entry.type==='bf110')info.textContent='Bimotore robusto, ampio tiro frontale. '+(limits?.bf110?.includes('gas')?'Lascia una scia che danneggia gli inseguitori.':'Fa fatica a seguire una virata stretta.');
          if(entry.type==='b24')info.textContent=side==='player'?cls.briefingDesc:cls.intel;
        }
        details.appendChild(info);
        row.appendChild(details);section.appendChild(row);
      }
      container.appendChild(section);
    }
    const kind=m.lesson==='turn'&&m.front!=='axis'?'turn':m.id==='aurora-porto'?'terrain':null;
    if(kind&&drawPlane)renderGuide(kind,container,drawPlane,m);
    for(const lesson of m.lessons||[]){
      const section=document.createElement('section');section.className='briefing-guide';
      const title=document.createElement('h3');title.textContent=lesson.title;section.appendChild(title);
      const canvas=document.createElement('canvas');canvas.width=600;canvas.height=170;canvas.className='briefing-guide-canvas';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',lesson.text||lesson.title);section.appendChild(canvas);
      const ctx=canvas.getContext('2d');
      if(ctx&&drawPlane){
        ctx.fillStyle='#849785';ctx.fillRect(0,0,600,170);ctx.strokeStyle='#f8d78a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(115,100);ctx.lineTo(420,100);ctx.stroke();
        const side=lesson.side==='enemy'?'enemy':'player';
        const type=lesson.planeClass||m.playerFleet?.find(p=>/fumogena|tossica/i.test(lesson.title)?['bf110','mosquito'].includes(p.planeClass):/concentrato/i.test(lesson.title)?['hurricane','bf109'].includes(p.planeClass):/P-40/i.test(lesson.title)?p.planeClass==='p40':/P-47/i.test(lesson.title)?p.planeClass==='p47':/BOMBARDIERI/i.test(lesson.title)?p.planeClass==='ju88':/LOOPING|DIFENSIVA/i.test(lesson.title)?p.planeClass==='mosquito':p.planeClass==='spitfire')?.planeClass||m.playerFleet?.[0]?.planeClass;
        if(type){const paint=()=>drawPlane({id:'lesson-preview',team:side,planeClass:type,activeAbilityId:null,isBriefing:true},105,100,0,true,ctx);paint();if(typeof TacticalPresentation!=='undefined')TacticalPresentation.onImageReady?.(catalog[type]?.image,paint);}
        ctx.fillStyle='#f3c55c';ctx.beginPath();ctx.arc(420,100,19,0,Math.PI*2);ctx.fill();ctx.fillStyle='#182a27';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText('➤',420,107);
        const icon=/fumogena|tossica/i.test(lesson.title)?'GS':/concentrato/i.test(lesson.title)?'FU':/bombardieri/i.test(lesson.title)?'RP / DF':/looping|difensiva/i.test(lesson.title)?'LP':'VE';ctx.fillStyle='#1b2a25';ctx.beginPath();ctx.arc(420,42,24,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f7e4a5';ctx.fillText(icon,420,48);
        if(/fumogena|tossica/i.test(lesson.title)){ctx.fillStyle='rgba(128,176,77,.6)';for(const x of [25,50,75]){ctx.beginPath();ctx.arc(x,100,18,0,Math.PI*2);ctx.fill();}}else if(/looping|difensiva/i.test(lesson.title)){ctx.strokeStyle='#c8e3f2';ctx.lineWidth=4;ctx.beginPath();ctx.arc(245,85,35,.3,Math.PI*1.8);ctx.stroke();}else if(/concentrato/i.test(lesson.title)){ctx.fillStyle='rgba(246,128,105,.35)';ctx.beginPath();ctx.moveTo(175,100);ctx.lineTo(310,75);ctx.lineTo(310,125);ctx.closePath();ctx.fill();}
        ctx.font='bold 15px sans-serif';ctx.fillStyle='#fff4d8';ctx.fillText(side==='enemy'?'SCIA NEMICA':'① SELEZIONA',115,155);ctx.fillText(side==='enemy'?'EVITA LA SCIA':'② TOCCA IL BONUS',420,155);
      }
      container.appendChild(section);
    }
  }
  function guideText(kind){
    return kind==='turn'?'Seleziona il caccia, trascina la freccia di arrivo e tocca ↶ accanto alla destinazione. La virata si stringe e il caccia rallenta.':
      'Le creste bloccano i colpi: attraversarle distrugge il velivolo. La contraerea spara automaticamente ai nemici a portata.';
  }
  function renderGuide(kind,container,drawPlane,mission){
    const section=document.createElement('section');section.className='briefing-guide';
    const title=document.createElement('h3');title.textContent=kind==='turn'?'VIRATA STRETTA':'RILIEVI E CONTRAEREA';section.appendChild(title);
    const canvas=document.createElement('canvas');canvas.width=600;canvas.height=190;canvas.className='briefing-guide-canvas';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',kind==='turn'?'Confronto schematico: virata normale e virata stretta':'Schema: un rilievo ferma il tiro e la contraerea spara ai nemici');section.appendChild(canvas);
    const ctx=canvas.getContext('2d');
    if(ctx){
      ctx.fillStyle='#849785';ctx.fillRect(0,0,600,190);ctx.strokeStyle='rgba(36,56,48,.15)';ctx.lineWidth=1;
      for(let x=0;x<600;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,190);ctx.stroke();}
      for(let y=0;y<190;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(600,y);ctx.stroke();}
      const plane=(team,x,y,angle)=>drawPlane({id:'guide',team,planeClass:(team==='player'?mission.playerFleet?.[0]?.planeClass:mission.enemyFleet?.find(p=>p.planeClass==='bf109')?.planeClass||mission.enemyFleet?.[0]?.planeClass)||'spitfire',activeAbilityId:null,isBriefing:true},x,y,angle,true,ctx);
      ctx.font='bold 15px sans-serif';ctx.fillStyle='#fff4d8';ctx.textAlign='center';
      if(kind==='turn'){
        ctx.fillText('NORMALE',150,25);ctx.fillText('VIRATA STRETTA ↶',450,25);
        ctx.lineWidth=4;ctx.strokeStyle='#e9cf89';ctx.beginPath();ctx.moveTo(65,150);ctx.bezierCurveTo(200,150,240,125,240,55);ctx.stroke();
        ctx.strokeStyle='#f6d278';ctx.beginPath();ctx.moveTo(365,150);ctx.bezierCurveTo(425,150,445,120,445,55);ctx.stroke();
        plane('player',65,150,0);plane('player',365,150,0);
        ctx.fillStyle='#fff4d8';ctx.font='13px sans-serif';ctx.fillText('più ampia',150,180);ctx.fillText('più stretta · meno velocità',450,180);
      }else{
        ctx.fillStyle='#716c50';ctx.beginPath();ctx.moveTo(250,35);ctx.lineTo(305,16);ctx.lineTo(350,52);ctx.lineTo(338,145);ctx.lineTo(285,165);ctx.lineTo(245,125);ctx.closePath();ctx.fill();ctx.strokeStyle='#ded1a5';ctx.lineWidth=2;ctx.stroke();
        ctx.setLineDash([8,6]);ctx.strokeStyle='#ffd38a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(110,75);ctx.lineTo(250,75);ctx.stroke();ctx.setLineDash([]);
        ctx.strokeStyle='#e67f72';ctx.beginPath();ctx.moveTo(445,145);ctx.lineTo(520,65);ctx.stroke();
        ctx.fillStyle='#fff4d8';ctx.font='bold 14px sans-serif';ctx.fillText('TIRO BLOCCATO',175,50);ctx.fillText('CRESTA',300,100);ctx.fillText('FUOCO AUTO',460,175);
        plane('player',90,75,0);plane('enemy',520,65,Math.PI);
        if(typeof TacticalPresentation!=='undefined')TacticalPresentation.groundSymbol(ctx,{x:445,y:145,unitType:'flak',team:'player',visualType:'chart_flak'});
      }
    }
    const copy=document.createElement('p');copy.textContent=guideText(kind);section.appendChild(copy);container.appendChild(section);
  }
  return {summarize,sectors,preview,render,guideText};
})();
