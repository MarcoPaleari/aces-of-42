/* Presentazione della carta: nessuna regola di combattimento dipende da questi disegni. */
var TacticalPresentation = (() => {
  const symbols={tight_turn:'↶',overdrive:'FU',immelmann:'IM',turbo:'VE',repair:'RP',evade:'DF',looping:'LP'};
  function abilityDisplay(ability, overrides) {
    const config=overrides?.[ability.id] || {};
    return {symbol:config.symbol || symbols[ability.id] || '✦',label:config.label || ability.shortLabel};
  }
  function chartTexture(ctx,width,height) {
    ctx.save();
    ctx.strokeStyle='rgba(28,48,47,0.12)';ctx.lineWidth=1;
    for(let x=0;x<=width;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=0;y<=height;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    ctx.strokeStyle='rgba(233,222,184,0.16)';
    for(let x=160;x<width;x+=320)for(let y=160;y<height;y+=320){ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.moveTo(x,y-9);ctx.lineTo(x,y+9);ctx.stroke();}
    ctx.restore();
  }
  let paperPattern;
  function paperSurface(ctx,width,height) {
    if (!paperPattern) {
      const tile=document.createElement('canvas');tile.width=256;tile.height=256;
      const paper=tile.getContext('2d');
      for(let i=0;i<1800;i++){
        const x=(i*73+Math.floor(i/17)*11)%256,y=(i*151+Math.floor(i/13)*29)%256;
        paper.fillStyle=i%3===0?'rgba(246,231,193,.09)':'rgba(46,45,33,.055)';
        paper.fillRect(x,y,i%7===0?2:1,1);
      }
      // Fibre e leggere variazioni tonali, impresse una sola volta nella trama.
      for(let i=0;i<420;i++){
        const x=(i*127+Math.floor(i/11)*19)%256,y=(i*67+Math.floor(i/7)*31)%256;
        paper.strokeStyle=i%2?'rgba(246,227,184,.16)':'rgba(65,49,32,.10)';paper.lineWidth=i%5===0?1.5:.7;
        paper.beginPath();paper.moveTo(x,y);paper.lineTo(x+2+(i%7),y+(i%3)-1);paper.stroke();
      }
      paperPattern=ctx.createPattern(tile,'repeat');
    }
    ctx.save();
    ctx.fillStyle='rgba(222,198,150,.13)';ctx.fillRect(0,0,width,height);
    ctx.fillStyle=paperPattern;ctx.fillRect(0,0,width,height);
    // Patina dei bordi: carta calda e irregolare che sfuma verso la carta stampata.
    for(const [x0,y0,x1,y1,x,y,w,h] of [
      [0,0,145,0,0,0,145,height],[width,0,width-145,0,width-145,0,145,height],
      [0,0,0,145,0,0,width,145],[0,height,0,height-145,0,height-145,width,145]
    ]){
      const shade=ctx.createLinearGradient(x0,y0,x1,y1);
      shade.addColorStop(0,'rgba(97,64,35,.48)');shade.addColorStop(.24,'rgba(168,127,75,.25)');shade.addColorStop(1,'rgba(192,163,112,0)');
      ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);
    }
    ctx.strokeStyle='rgba(239,217,170,.20)';ctx.lineWidth=4;ctx.strokeRect(35,35,width-70,height-70);
    // Piccole abrasioni sparse lungo il bordo, sempre uguali fra un fotogramma e l'altro.
    for(let i=0;i<260;i++){
      const side=i%4,along=((i*193)%997)/997,depth=8+(i*37)%95;
      const x=side<2?along*width:(side===2?depth:width-depth);
      const y=side>=2?along*height:(side===0?depth:height-depth);
      ctx.fillStyle=i%2?'rgba(82,58,37,.12)':'rgba(246,225,182,.15)';ctx.fillRect(x,y,3+i%9,1+i%3);
    }
    // Pieghe sottili: ombra e luce adiacenti, senza nascondere la griglia.
    ctx.lineWidth=7;ctx.strokeStyle='rgba(38,42,37,.055)';ctx.beginPath();ctx.moveTo(width*.5,0);ctx.lineTo(width*.5,height);ctx.moveTo(0,height*.5);ctx.lineTo(width,height*.5);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='rgba(245,231,196,.11)';ctx.beginPath();ctx.moveTo(width*.5+4,0);ctx.lineTo(width*.5+4,height);ctx.moveTo(0,height*.5+4);ctx.lineTo(width,height*.5+4);ctx.stroke();ctx.restore();
  }
  function trainingChart(ctx,width,height) {
    ctx.save();
    paperSurface(ctx,width,height);
    ctx.lineWidth=1;
    for(let x=0;x<=width;x+=80){ctx.strokeStyle=x%320===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=0;y<=height;y+=80){ctx.strokeStyle=y%320===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    // Rosa stampata sulla carta, lontana dall'area iniziale di volo.
    ctx.translate(260,height-260);ctx.rotate(-Math.PI/12);ctx.strokeStyle='rgba(233,222,184,.48)';ctx.lineWidth=2;
    for(const radius of [38,85,94]){ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.stroke();}
    for(let i=0;i<32;i++){const a=i*Math.PI/16,inner=i%4===0?78:88;ctx.beginPath();ctx.moveTo(Math.sin(a)*inner,-Math.cos(a)*inner);ctx.lineTo(Math.sin(a)*94,-Math.cos(a)*94);ctx.stroke();}
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,len=i%2===0?76:56;ctx.save();ctx.rotate(a);
      ctx.fillStyle=i%2===0?'rgba(234,221,184,.45)':'rgba(234,221,184,.27)';
      ctx.beginPath();ctx.moveTo(0,-len);ctx.lineTo(-8,0);ctx.lineTo(0,8);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(49,72,72,.38)';ctx.beginPath();ctx.moveTo(0,-len);ctx.lineTo(8,0);ctx.lineTo(0,8);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.fillStyle='rgba(233,222,184,.65)';ctx.font='700 18px Georgia, serif';ctx.textAlign='center';
    for(const [label,x,y] of [['N',0,-108],['E',108,6],['S',0,119],['O',-108,6]])ctx.fillText(label,x,y);
    ctx.restore();
  }
  // Prova visiva: un dettaglio diverso sulle prime due mappe.
  function chartDeskDetails(ctx,width,height,mission) {
    const number=Number(mission);
    if (Number.isInteger(number) && number%3===0) {
    ctx.save();
    ctx.translate(width-270,215);ctx.rotate(-0.15);
    ctx.strokeStyle='rgba(92,53,28,.23)';ctx.lineWidth=12;
    ctx.beginPath();ctx.ellipse(0,0,94,88,0,0.12,Math.PI*1.83);ctx.stroke();
    ctx.strokeStyle='rgba(113,64,33,.12)';ctx.lineWidth=6;
    ctx.beginPath();ctx.ellipse(3,2,101,93,0,1.3,Math.PI*2.7);ctx.stroke();
    ctx.restore();
    }
    if (Number.isInteger(number) && number%3===2) {
      // Timbro grafico di fantasia, differenziato tra UK e US.
      ctx.save();ctx.translate(width-235,205);ctx.rotate(-.16);
      ctx.strokeStyle='rgba(105,54,45,.30)';ctx.fillStyle='rgba(105,54,45,.34)';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(0,0,86,0,Math.PI*2);ctx.arc(0,0,72,0,Math.PI*2);ctx.stroke();
      ctx.font='bold 30px Georgia, serif';ctx.textAlign='center';ctx.fillText(number%2===0?'UK':'US',0,10);
      ctx.font='bold 12px Georgia, serif';ctx.fillText('AIR OPERATIONS',0,-35);ctx.fillText('FIELD CHART',0,43);ctx.restore();
    }
    if (Number.isInteger(number) && number%3===1) {
      // Scala grafica decorativa, senza unità o distanze fittizie.
      ctx.save();ctx.translate(width-390,height-95);ctx.fillStyle='rgba(233,222,184,.52)';ctx.font='bold 14px Georgia, serif';ctx.fillText('SCALE',0,-12);
      for(let i=0;i<4;i++){ctx.fillStyle=i%2?'rgba(43,65,65,.48)':'rgba(233,222,184,.48)';ctx.fillRect(i*42,0,42,8);}
      ctx.strokeStyle='rgba(233,222,184,.55)';ctx.lineWidth=1;ctx.strokeRect(0,0,168,8);ctx.restore();
    }
    if (mission === '1') {
    ctx.save();ctx.translate(width-245,height-220);ctx.rotate(-0.35);
    ctx.shadowColor='rgba(20,25,20,.36)';ctx.shadowBlur=12;ctx.shadowOffsetX=5;ctx.shadowOffsetY=7;
    ctx.lineCap='round';ctx.lineJoin='round';
    // Due bracci metallici articolati e punte sottili, come un compasso da carteggio.
    ctx.strokeStyle='#493e2d';ctx.lineWidth=18;ctx.beginPath();ctx.moveTo(0,-95);ctx.lineTo(-62,102);ctx.moveTo(0,-95);ctx.lineTo(68,102);ctx.stroke();
    ctx.shadowColor='transparent';ctx.strokeStyle='#b9aa81';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(0,-95);ctx.lineTo(-62,102);ctx.moveTo(0,-95);ctx.lineTo(68,102);ctx.stroke();
    ctx.strokeStyle='#e2d3a8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,-84);ctx.lineTo(-62,91);ctx.moveTo(3,-84);ctx.lineTo(65,91);ctx.stroke();
    ctx.strokeStyle='#292a27';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-62,100);ctx.lineTo(-69,126);ctx.moveTo(68,100);ctx.lineTo(77,126);ctx.stroke();
    ctx.fillStyle='#66583f';ctx.beginPath();ctx.arc(0,-95,15,0,Math.PI*2);ctx.fill();ctx.fillStyle='#d5c59a';ctx.beginPath();ctx.arc(0,-95,7,0,Math.PI*2);ctx.fill();
    ctx.restore();
    }
  }
  function groundSymbol(ctx,unit) {
    const friendly=unit.team==='player';
    ctx.save();ctx.translate(unit.x,unit.y);
    ctx.shadowColor='rgba(22,28,25,.45)';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
    ctx.fillStyle=friendly?'#465e4d':'#65534a';ctx.strokeStyle='#e3d2a3';ctx.lineWidth=2;
    if(unit.unitType==='flak'){
      // Batteria con terrapieno ottagonale, piattaforma e due canne riconoscibili.
      ctx.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;const x=Math.cos(a)*21,y=Math.sin(a)*21;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle='#293932';ctx.fillRect(-10,-8,20,16);ctx.strokeRect(-10,-8,20,16);
      ctx.strokeStyle='#eee0b9';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(13,-19);ctx.moveTo(2,3);ctx.lineTo(19,-14);ctx.stroke();
    }else{
      // Deposito: due edifici, tetti a falde e tracce di magazzino.
      ctx.fillRect(-23,-11,28,23);ctx.strokeRect(-23,-11,28,23);ctx.fillRect(7,-4,18,16);ctx.strokeRect(7,-4,18,16);
      ctx.shadowBlur=0;ctx.fillStyle='#baac87';ctx.beginPath();ctx.moveTo(-26,-11);ctx.lineTo(-9,-21);ctx.lineTo(8,-11);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#263830';ctx.fillRect(-15,2,7,10);ctx.fillRect(13,3,6,9);
      ctx.strokeStyle='rgba(235,219,179,.6)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-20,-6);ctx.lineTo(2,-6);ctx.moveTo(10,0);ctx.lineTo(22,0);ctx.stroke();
    }
    ctx.restore();
  }
  return {abilityDisplay,chartTexture,trainingChart,chartDeskDetails,groundSymbol};
})();
