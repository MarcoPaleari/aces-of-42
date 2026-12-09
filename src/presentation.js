/* Presentazione della carta: nessuna regola di combattimento dipende da questi disegni. */
var TacticalPresentation = (() => {
  const symbols={tight_turn:'VR',overdrive:'FU',immelmann:'IM',turbo:'VE',repair:'RP',evade:'DF',looping:'LP'};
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
  return {abilityDisplay,chartTexture,groundSymbol};
})();
