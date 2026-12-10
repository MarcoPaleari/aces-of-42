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
  // Le isoipse sono solo cartografiche: le creste che bloccano il volo restano separate.
  function coastalContours(ctx,width,height,layout) {
    if (!layout || layout.type!=='coast_left') return;
    const coast=layout.coastX||650;
    ctx.save();ctx.beginPath();ctx.moveTo(0,0);
    for(let y=0;y<=height;y+=60)ctx.lineTo(coast+Math.sin(y*.006)*48+Math.cos(y*.015)*22,y);
    ctx.lineTo(0,height);ctx.closePath();ctx.clip();
    ctx.strokeStyle='rgba(65,76,53,.28)';ctx.lineWidth=1.3;
    for(let cy=120;cy<height+300;cy+=360){
      for(let cx=80;cx<coast+250;cx+=420){
        for(let band=0;band<7;band++){
          const rx=60+band*26,ry=45+band*21;
          ctx.beginPath();
          for(let i=0;i<=72;i++){
            const a=i*Math.PI/36,w=1+.13*Math.sin(3*a+cy*.01)+.07*Math.cos(5*a+cx*.01);
            const x=cx+Math.cos(a)*rx*w,y=cy+Math.sin(a)*ry*w;
            if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
          }
          ctx.closePath();ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  function landRidge(ctx,ridge) {
    ctx.save();ctx.translate(ridge.x,ridge.y);
    for(let n=6;n>=1;n--){
      const rx=ridge.baseR*(.35+n*.14),ry=rx*.72;
      ctx.beginPath();
      for(let i=0;i<=64;i++){
        const a=i*Math.PI/32,w=1+.09*Math.sin(3*a+ridge.seed)+.05*Math.cos(5*a-ridge.seed);
        const x=Math.cos(a)*rx*w,y=Math.sin(a)*ry*w;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.fillStyle=n===6?'rgba(112,126,91,.18)':'rgba(112,107,79,.07)';ctx.fill();
      ctx.strokeStyle='rgba(82,80,58,.38)';ctx.lineWidth=1.5;ctx.stroke();
    }
    ctx.restore();
    const poly=ridge.peakPoly||[];
    if(poly.length){
      ctx.save();ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
      ctx.fillStyle='#827b60';ctx.fill();ctx.strokeStyle='#e3c18b';ctx.lineWidth=2;ctx.stroke();
      ctx.font='700 11px Inter,sans-serif';ctx.textAlign='center';ctx.fillStyle='#f6ead3';ctx.fillText('▲ RILIEVO',ridge.x,ridge.y+4);ctx.restore();
    }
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
      paperPattern=ctx.createPattern(tile,'repeat');
    }
    ctx.save();ctx.fillStyle=paperPattern;ctx.fillRect(0,0,width,height);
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
    }else if(unit.visualType==='harbor'){
      // Porto terrestre a ovest della linea di costa, con moli che si protendono in mare.
      ctx.shadowBlur=0;ctx.fillStyle='#7b896e';ctx.strokeStyle='#59624f';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(-140,-125);ctx.lineTo(35,-125);ctx.lineTo(60,-105);ctx.lineTo(60,125);ctx.lineTo(-140,125);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#b8ad8d';
      for(const y of [-90,-25,40,105]){ctx.fillRect(40,y,140,17);ctx.strokeRect(40,y,140,17);}
      ctx.strokeStyle='#c2b69a';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-100,-100);ctx.lineTo(-100,100);ctx.moveTo(-100,0);ctx.lineTo(58,0);ctx.stroke();
      for(const [x,y,w,h] of [[-80,-104,40,23],[-28,-103,40,23],[-79,-64,51,23],[-14,-59,37,22],[-77,26,47,24],[-15,33,40,25],[-75,70,42,23],[-20,75,47,20]]){
        ctx.fillStyle='#4f564a';ctx.fillRect(x+3,y+3,w,h);ctx.fillStyle='#c2b79a';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#626758';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);ctx.beginPath();ctx.moveTo(x+2,y+h/2);ctx.lineTo(x+w-2,y+h/2);ctx.stroke();
      }
      // Navi affiancate ai moli e gru sulle banchine.
      for(const y of [-63,8,72]){ctx.fillStyle='#394c4c';ctx.beginPath();ctx.moveTo(94,y);ctx.lineTo(165,y);ctx.lineTo(174,y+6);ctx.lineTo(165,y+12);ctx.lineTo(94,y+12);ctx.lineTo(86,y+6);ctx.closePath();ctx.fill();ctx.fillStyle='#ccc3a9';ctx.fillRect(117,y+3,22,6);}
      ctx.strokeStyle='#635d4c';ctx.lineWidth=3;for(const y of [-82,-17,48,113]){ctx.beginPath();ctx.moveTo(68,y);ctx.lineTo(68,y-20);ctx.lineTo(89,y-20);ctx.lineTo(89,y-8);ctx.stroke();}
    }else{
      // Complesso visto dall'alto: piste, piazzali e magazzini, non un marcatore.
      ctx.shadowBlur=0;ctx.fillStyle='#87916e';ctx.strokeStyle='#5e644f';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(-76,-39);ctx.lineTo(69,-46);ctx.lineTo(83,40);ctx.lineTo(-69,46);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.save();ctx.rotate(-.16);
      ctx.fillStyle='#777b6c';ctx.fillRect(-68,-12,136,24);
      ctx.strokeStyle='#c8c0a3';ctx.lineWidth=1;ctx.strokeRect(-68,-12,136,24);
      ctx.setLineDash([8,7]);ctx.beginPath();ctx.moveTo(-60,0);ctx.lineTo(60,0);ctx.stroke();ctx.setLineDash([]);
      ctx.restore();
      ctx.strokeStyle='#b8ad8d';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-33,4);ctx.lineTo(-38,30);ctx.lineTo(55,30);ctx.stroke();
      for(const [x,y,w,h] of [[-50,22,22,12],[-19,24,25,13],[15,21,24,14],[46,20,19,12],[-45,-35,26,12],[0,-38,30,12]]){
        ctx.fillStyle='#595c4e';ctx.fillRect(x+2,y+2,w,h);ctx.fillStyle='#c2b79a';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#555948';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);
        ctx.beginPath();ctx.moveTo(x+2,y+h/2);ctx.lineTo(x+w-2,y+h/2);ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {abilityDisplay,chartTexture,coastalContours,landRidge,trainingChart,chartDeskDetails,groundSymbol};
})();
