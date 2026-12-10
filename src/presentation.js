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
  function trainingChart(ctx,width,height) {
    ctx.save();
    ctx.lineWidth=1;
    for(let x=0;x<=width;x+=80){ctx.strokeStyle=x%320===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=0;y<=height;y+=80){ctx.strokeStyle=y%320===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    // Rosa stampata sulla carta, lontana dall'area iniziale di volo.
    ctx.translate(260,height-260);ctx.strokeStyle='rgba(233,222,184,.48)';ctx.fillStyle='rgba(233,222,184,.42)';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(0,0,85,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.sin(a)*34,-Math.cos(a)*34);ctx.lineTo(Math.sin(a)*(i%2?70:96),-Math.cos(a)*(i%2?70:96));ctx.stroke();}
    ctx.beginPath();ctx.moveTo(0,-62);ctx.lineTo(-9,0);ctx.lineTo(0,62);ctx.lineTo(9,0);ctx.closePath();ctx.fill();
    ctx.font='700 22px Georgia, serif';ctx.textAlign='center';ctx.fillText('N',0,-110);
    ctx.restore();
  }
  // Prova visiva: un dettaglio diverso sulle prime due mappe.
  function chartDeskDetails(ctx,width,height,mission) {
    if (mission === '0') {
    ctx.save();
    ctx.translate(width-270,215);ctx.rotate(-0.15);
    ctx.strokeStyle='rgba(92,53,28,.23)';ctx.lineWidth=12;
    ctx.beginPath();ctx.ellipse(0,0,94,88,0,0.12,Math.PI*1.83);ctx.stroke();
    ctx.strokeStyle='rgba(113,64,33,.12)';ctx.lineWidth=6;
    ctx.beginPath();ctx.ellipse(3,2,101,93,0,1.3,Math.PI*2.7);ctx.stroke();
    ctx.restore();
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
