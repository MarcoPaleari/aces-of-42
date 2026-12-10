/* Presentazione della carta: nessuna regola di combattimento dipende da questi disegni. */
var TacticalPresentation = (() => {
  const symbols={tight_turn:'↶',overdrive:'FU',immelmann:'IM',turbo:'VE',repair:'RP',evade:'DF',looping:'LP'};
  const sprites={};
  function loadSprites(data){for(const [id,url] of Object.entries(data)){const image=new Image();image.src=url;sprites[id]=image;}}
  function aircraftAsset(renderClass,team){return renderClass==='fighter'?(team==='player'?'caccia-britannico':'caccia-tedesco'):null;}
  function drawAircraftSprite(ctx,renderClass,team,phase,activeAbility,simulating){
    const asset=aircraftAsset(renderClass,team),image=asset&&sprites[asset];
    if(!image||!image.complete||!image.naturalWidth)return false;
    ctx.save();
    if(simulating&&activeAbility&&['evade','looping'].includes(activeAbility.id))ctx.scale(1,.75+.25*Math.abs(Math.cos(phase*.1)));
    ctx.rotate(Math.PI/2);ctx.drawImage(image,-42,-28,84,56);ctx.restore();
    ctx.save();ctx.strokeStyle='rgba(232,222,193,.8)';ctx.lineWidth=1.5;ctx.beginPath();const prop=4+5*Math.abs(Math.sin(phase));ctx.moveTo(26,-prop);ctx.lineTo(26,prop);ctx.stroke();ctx.restore();
    return true;
  }
  function abilityDisplay(ability, overrides) {
    const config=overrides?.[ability.id] || {};
    return {symbol:config.symbol || symbols[ability.id] || '✦',label:config.label || ability.shortLabel};
  }
  // Sagome cartografiche comuni a battaglia e briefing, orientate verso destra.
  function drawChartAircraft(ctx,type,team,phase=0){
    if(type!=='fighter'&&type!=='bomber')return false;
    const allied=team==='player',base=allied?'#687c58':'#677782',dark=allied?'#3e503a':'#414e58',line='#202b2b';
    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=1.5;ctx.strokeStyle=line;
    if(type==='fighter'){
      // Ali ellittiche dello Spitfire; ali rastremate per il Bf 109.
      ctx.fillStyle=base;ctx.beginPath();
      if(allied){ctx.moveTo(7,-5);ctx.bezierCurveTo(8,-16,3,-29,-3,-30);ctx.bezierCurveTo(-9,-29,-11,-16,-11,-5);ctx.lineTo(-11,5);ctx.bezierCurveTo(-11,16,-9,29,-3,30);ctx.bezierCurveTo(3,29,8,16,7,5);}
      else{ctx.moveTo(8,-5);ctx.lineTo(1,-29);ctx.lineTo(-7,-27);ctx.lineTo(-12,-5);ctx.lineTo(-12,5);ctx.lineTo(-7,27);ctx.lineTo(1,29);ctx.lineTo(8,5);}
      ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(-20,-3);ctx.lineTo(-26,-13);ctx.lineTo(-31,-12);ctx.lineTo(-29,0);ctx.lineTo(-31,12);ctx.lineTo(-26,13);ctx.lineTo(-20,3);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=base;ctx.beginPath();ctx.moveTo(-29,0);ctx.bezierCurveTo(-27,-3,-17,-4,4,-4);ctx.bezierCurveTo(19,-4,25,-3,28,0);ctx.bezierCurveTo(25,3,19,4,4,4);ctx.bezierCurveTo(-17,4,-27,3,-29,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=allied?'#aabdc1':'#c3d0c8';ctx.beginPath();ctx.ellipse(2,0,6,3,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle=allied?'#324432':'#34414a';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-4,-9);ctx.lineTo(-4,-24);ctx.moveTo(-4,9);ctx.lineTo(-4,24);ctx.moveTo(-17,-2);ctx.lineTo(-17,2);ctx.stroke();
      for(const y of [-18,18]){
        if(allied){ctx.fillStyle='#ded9be';ctx.beginPath();ctx.arc(-3,y,4.1,0,Math.PI*2);ctx.fill();ctx.fillStyle='#345986';ctx.beginPath();ctx.arc(-3,y,3,0,Math.PI*2);ctx.fill();ctx.fillStyle='#bd5147';ctx.beginPath();ctx.arc(-3,y,1.35,0,Math.PI*2);ctx.fill();}
        else{ctx.strokeStyle='#e2ddc7';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,y-4);ctx.lineTo(-4,y+4);ctx.moveTo(-8,y);ctx.lineTo(0,y);ctx.stroke();}
      }
      ctx.fillStyle=allied?'#d1c48f':'#e0bb58';ctx.beginPath();ctx.moveTo(25,-3);ctx.lineTo(31,0);ctx.lineTo(25,3);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(232,223,191,.9)';ctx.lineWidth=1.5;ctx.beginPath();const prop=5+3*Math.abs(Math.sin(phase));ctx.moveTo(30,-prop);ctx.lineTo(30,prop);ctx.stroke();
    }else{
      // Bimotore: ali rastremate, gondole separate e abitacolo vetrato.
      ctx.fillStyle=base;ctx.beginPath();ctx.moveTo(11,-5);ctx.lineTo(2,-38);ctx.lineTo(-7,-39);ctx.lineTo(-15,-6);ctx.lineTo(-15,6);ctx.lineTo(-7,39);ctx.lineTo(2,38);ctx.lineTo(11,5);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=dark;ctx.beginPath();ctx.moveTo(-24,-3);ctx.lineTo(-30,-17);ctx.lineTo(-35,-15);ctx.lineTo(-32,0);ctx.lineTo(-35,15);ctx.lineTo(-30,17);ctx.lineTo(-24,3);ctx.closePath();ctx.fill();ctx.stroke();
      for(const y of [-17,17]){ctx.fillStyle=dark;ctx.beginPath();ctx.roundRect(-6,y-4,22,8,3);ctx.fill();ctx.stroke();ctx.strokeStyle='#e6debf';ctx.beginPath();ctx.moveTo(17,y-6);ctx.lineTo(17,y+6);ctx.stroke();ctx.strokeStyle=line;}
      ctx.fillStyle=base;ctx.beginPath();ctx.moveTo(-33,0);ctx.bezierCurveTo(-28,-4,-12,-6,16,-5);ctx.lineTo(29,-3);ctx.lineTo(35,0);ctx.lineTo(29,3);ctx.lineTo(16,5);ctx.bezierCurveTo(-12,6,-28,4,-33,0);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#a8bdc2';ctx.beginPath();ctx.ellipse(23,0,8,3.8,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle=dark;ctx.beginPath();ctx.arc(-7,0,3.2,0,Math.PI*2);ctx.fill();ctx.stroke();
      for(const y of [-27,27]){ctx.strokeStyle='#e7e1cf';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-4,y-4);ctx.lineTo(-4,y+4);ctx.moveTo(-8,y);ctx.lineTo(0,y);ctx.stroke();}
    }
    ctx.restore();return true;
  }
  function chartLabel(ctx,text,x,y,angle=0){ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);ctx.fillText(text,0,0);ctx.restore();}
  function chartTexture(ctx,width,height) {
    ctx.save();
    ctx.strokeStyle='rgba(28,48,47,0.12)';ctx.lineWidth=1;
    for(let x=0;x<=width;x+=80){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
    for(let y=0;y<=height;y+=80){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    ctx.strokeStyle='rgba(233,222,184,0.16)';
    for(let x=160;x<width;x+=320)for(let y=160;y<height;y+=320){ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.moveTo(x,y-9);ctx.lineTo(x,y+9);ctx.stroke();}
    ctx.restore();
  }
  const ridgePolygons=new Map();
  function ridgeRadiusRatio(x,y,ridge){
    const dx=x-ridge.x,dy=y-ridge.y;if(Math.hypot(dx,dy)<1e-8)return 0;
    const key=[ridge.x,ridge.y,ridge.baseR,ridge.seed,ridge.peakScale].join(':');
    if(!ridgePolygons.has(key)){
      const points=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2,w=1+.16*Math.sin(a*3+ridge.seed)+.09*Math.cos(a*5-ridge.seed*1.7),r=ridge.baseR*(ridge.peakScale||.52)*w;points.push({x:Math.cos(a)*r,y:Math.sin(a)*r*.84});}ridgePolygons.set(key,points);
    }
    const poly=ridgePolygons.get(key);
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length],ex=q.x-p.x,ey=q.y-p.y,den=dx*ey-dy*ex;
      if(Math.abs(den)<1e-9)continue;
      const t=(p.x*ey-p.y*ex)/den,u=(p.x*dy-p.y*dx)/den;
      if(t>0&&u>=-1e-8&&u<=1+1e-8)return 1/t;
    }
    return Infinity;
  }
  // Un unico campo di quote evita curve sovrapposte o ripetute come timbri.
  function terrainElevation(x,y,ridges=[],flatAreas=[]) {
    let z=.19+.12*Math.sin(x/260+y/710)+.09*Math.cos(y/310-x/520)
      +.045*Math.sin(x/110+y/180)*Math.cos(y/240-x/260);
    let ridgeProtected=false;
    for(const [cx,cy,rx,ry,h] of [[150,230,340,270,.33],[430,1040,360,540,.36],[110,1740,280,340,.28],[790,820,320,260,.14]]){
      z+=h*Math.exp(-((x-cx)**2/rx**2+(y-cy)**2/ry**2));
    }
    for(const ridge of ridges.filter(r=>r.landRidge)){
      if(Math.hypot(x-ridge.x,y-ridge.y)>ridge.baseR*1.5)continue;
      const r=ridgeRadiusRatio(x,y,ridge);
      if(r<=1.02)ridgeProtected=true;
      if(r<=1)z=.72+.22*(1-r);
      else if(r<2){const t=r-1,blend=t*t*(3-2*t);z=.72*(1-blend)+z*blend;}
    }
    if(ridgeProtected)return z;
    for(const area of flatAreas){
      if(Math.hypot(x-area.x,y-area.y)<=area.radius)return terrainElevation(area.x,area.y,ridges);
    }
    for(const area of flatAreas){
      const distance=Math.hypot(x-area.x,y-area.y), transition=area.transition||120;
      const t=Math.max(0,Math.min(1,(distance-area.radius)/transition)),blend=t*t*(3-2*t);
      const elevation=terrainElevation(area.x,area.y,ridges);
      z=elevation*(1-blend)+z*blend;
    }
    return z;
  }
  function contourSegments(width,height,ridges=[],flatAreas=[]) {
    const step=24, lines=[], rows=[];
    for(let y=0;y<=height+step;y+=step){const row=[];for(let x=0;x<=width+step;x+=step)row.push({x,y,z:terrainElevation(x,y,ridges,flatAreas)});rows.push(row);}
    // Ogni cella viene divisa in triangoli per risolvere senza ambiguità i valichi.
    for(let level=.12;level<=1.08;level+=.06){
      for(let j=0;j<rows.length-1;j++)for(let i=0;i<rows[j].length-1;i++){
        const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i];
        for(const tri of [[a,b,c],[a,c,d]]){
          const hits=[];
          for(let k=0;k<3;k++){
            const p=tri[k],q=tri[(k+1)%3];
            if((p.z<level)===(q.z<level))continue;
            const t=(level-p.z)/(q.z-p.z);hits.push([p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t]);
          }
          if(hits.length===2)lines.push({a:hits[0],b:hits[1],level});
        }
      }
    }
    return lines;
  }
  let contourCacheKey='',contourCache=[];
  function shoreX(y,layout){
    const cx=layout.coastX||650;
    let shore=cx+Math.sin(y*.006)*48+Math.cos(y*.015)*22;
    if(layout.bay){
      const b=layout.bay,dy=y-b.centerY;
      shore-=b.depth*Math.exp(-((dy/b.halfWidth)**2));
      for(const h of b.headlands||[])shore+=h.projection*Math.exp(-(((y-h.y)/h.width)**2));
    }
    return shore;
  }
  function harborGeometry(port,layout){
    const coastline=shoreX(port.y,layout);
    return {coastline,pierStartX:coastline-14,pierEndX:coastline+70,roadStartX:port.x-260};
  }
  function harborChart(ctx,port,layout){
    if(!port||!layout?.bay||structureImage(port))return;
    const h=harborGeometry(port,layout),x=port.x,y=port.y;
    ctx.save();ctx.lineJoin='round';
    // Strada e piazzale collegano i magazzini alla rete di terra.
    ctx.strokeStyle='#776b55';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(h.roadStartX-100,y+140);ctx.bezierCurveTo(x-180,y+130,x-160,y+45,x-80,y+30);ctx.lineTo(x+12,y+30);ctx.stroke();
    ctx.strokeStyle='#d3c4a0';ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle='#b1a98e';ctx.strokeStyle='#686758';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x-85,y-95);ctx.lineTo(x+20,y-95);ctx.lineTo(x+42,y-65);ctx.lineTo(x+42,y+85);ctx.lineTo(x-85,y+85);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#aaa289';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(x+10,y+30);ctx.lineTo(shoreX(y+30,layout)-3,y+30);ctx.stroke();
    // La banchina segue la sponda; ogni molo parte dalla costa locale.
    ctx.strokeStyle='#777568';ctx.lineWidth=11;ctx.beginPath();for(let dy=-100;dy<=100;dy+=10){const coast=shoreX(y+dy,layout);dy===-100?ctx.moveTo(coast-3,y+dy):ctx.lineTo(coast-3,y+dy);}ctx.stroke();
    for(const dy of [-68,-12,44,90]){
      const coast=shoreX(y+dy,layout);ctx.fillStyle='#afa991';ctx.strokeStyle='#535b53';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(coast-5,y+dy-5);ctx.lineTo(coast+90,y+dy-5);ctx.lineTo(coast+96,y+dy);ctx.lineTo(coast+90,y+dy+5);ctx.lineTo(coast-5,y+dy+5);ctx.closePath();ctx.fill();ctx.stroke();
      // Piccole navi accostate, sempre sul lato acqua.
      ctx.fillStyle='#465f62';ctx.beginPath();ctx.moveTo(coast+24,y+dy+9);ctx.lineTo(coast+73,y+dy+9);ctx.lineTo(coast+81,y+dy+14);ctx.lineTo(coast+73,y+dy+19);ctx.lineTo(coast+24,y+dy+19);ctx.lineTo(coast+18,y+dy+14);ctx.closePath();ctx.fill();
      ctx.fillStyle='#d1c9ad';ctx.fillRect(coast+41,y+dy+11,19,6);
    }
    for(const [dx,dy,w,hg] of [[-70,-80,29,17],[-31,-80,31,17],[-70,-52,29,17],[-31,-52,31,17],[-65,3,33,19],[-21,3,32,19],[-60,43,38,18],[-10,43,27,18]]){
      ctx.fillStyle='#625f53';ctx.fillRect(x+dx+2,y+dy+2,w,hg);ctx.fillStyle='#d2c7a8';ctx.fillRect(x+dx,y+dy,w,hg);ctx.strokeStyle='#777262';ctx.lineWidth=1;ctx.strokeRect(x+dx,y+dy,w,hg);ctx.beginPath();ctx.moveTo(x+dx+2,y+dy+hg/2);ctx.lineTo(x+dx+w-2,y+dy+hg/2);ctx.stroke();
    }
    // Frangiflutti verso l'apertura della rada, senza attraversare i rilievi.
    const outer=shoreX(y-115,layout)+95;ctx.strokeStyle='#8c8975';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(shoreX(y-115,layout),y-115);ctx.lineTo(outer,y-115);ctx.lineTo(outer+18,y-90);ctx.stroke();ctx.restore();
  }
  // Isoipse decorative; il contorno delle creste rimane la geometria di collisione.
  function coastalContours(ctx,width,height,layout,ridges=[]) {
    if (!layout || layout.type!=='coast_left') return;
    const coast=layout.coastX||650;
    ctx.save();ctx.beginPath();ctx.moveTo(0,0);
    for(let y=0;y<=height;y+=20)ctx.lineTo(shoreX(y,layout),y);
    ctx.lineTo(0,height);ctx.closePath();ctx.clip();
    const flatAreas=layout.flatAreas||[];
    const key=JSON.stringify([coast,height,layout.bay,ridges.map(r=>[r.x,r.y,r.baseR,r.seed,r.peakScale,r.landRidge]),flatAreas]);
    if(key!==contourCacheKey){const extension=Math.max(0,...(layout.bay?.headlands||[]).map(h=>h.projection));contourCache=contourSegments(coast+extension+90,height,ridges,flatAreas);contourCacheKey=key;}
    ctx.strokeStyle='rgba(65,76,53,.33)';ctx.lineWidth=1.4;ctx.beginPath();
    for(const s of contourCache){ctx.moveTo(s.a[0],s.a[1]);ctx.lineTo(s.b[0],s.b[1]);}ctx.stroke();
    ctx.restore();
  }
  function landRidge(ctx,ridge,gridRotation=0) {
    const poly=ridge.peakPoly||[];
    if(poly.length){
      ctx.save();ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
      ctx.fillStyle='rgba(102,96,70,.36)';ctx.fill();ctx.strokeStyle='rgba(81,76,58,.65)';ctx.lineWidth=2;ctx.stroke();
      ctx.font='700 14px Inter,sans-serif';ctx.textAlign='center';ctx.fillStyle='#f6ead3';chartLabel(ctx,'▲ RILIEVO',ridge.x,ridge.y+4,gridRotation);ctx.restore();
    }
  }
  // Geografia della carta notturna, nelle stesse coordinate degli obiettivi.
  function nightLayout(width,height,config){
    const sx=width/2560,sy=height/1920;
    const scale=([x,y])=>({x:x*sx,y:y*sy});
    const map=config||{river:[[-120,1190],[2680,880]],roads:[],districts:[]};
    return {river:map.river.map(scale),roads:map.roads.map(road=>road.map(scale)),districts:map.districts.map(([x,y,rx,ry])=>({x:x*sx,y:y*sy,rx:rx*sx,ry:ry*sy}))};
  }
  function nightCity(ctx,width,height,config) {
    const layout=nightLayout(width,height,config);
    ctx.save();ctx.fillStyle='rgba(12,24,39,.63)';ctx.fillRect(0,0,width,height);
    // Quartieri irregolari, più fitti attorno al centro: nessuna griglia di case ripetute.
    for(const [index,d] of layout.districts.entries()){
      ctx.save();ctx.translate(d.x,d.y);ctx.rotate((index%3-1)*.19);
      ctx.fillStyle='rgba(198,190,157,.07)';ctx.strokeStyle='rgba(214,203,166,.18)';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(-d.rx*.92,-d.ry*.25);ctx.lineTo(-d.rx*.66,-d.ry*.83);ctx.lineTo(d.rx*.2,-d.ry);ctx.lineTo(d.rx*.9,-d.ry*.48);ctx.lineTo(d.rx,d.ry*.35);ctx.lineTo(d.rx*.35,d.ry*.88);ctx.lineTo(-d.rx*.6,d.ry*.76);ctx.closePath();ctx.fill();ctx.stroke();
      for(let i=0;i<34;i++){
        const x=((i*73+index*29)%180/90-1)*d.rx*.83,y=((i*47+index*11)%160/80-1)*d.ry*.7;
        if(x*x/(d.rx*d.rx)+y*y/(d.ry*d.ry)>.72)continue;
        ctx.fillStyle=i%7===0?'rgba(234,197,122,.35)':'rgba(190,188,166,.24)';ctx.fillRect(x,y,5+i%4*2,4+i%3*2);
      }
      ctx.restore();
    }
    function trace(points){ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<points.length-1;i++){const p=points[i],n=points[i+1];ctx.quadraticCurveTo(p.x,p.y,(p.x+n.x)/2,(p.y+n.y)/2);}const last=points[points.length-1];ctx.lineTo(last.x,last.y);}
    for(const road of layout.roads){trace(road);ctx.strokeStyle='rgba(206,193,157,.23)';ctx.lineWidth=3;ctx.stroke();}
    // Il Tamigi continua fino ai bordi e le strade lo attraversano su piccoli ponti.
    trace(layout.river);ctx.strokeStyle='rgba(41,64,76,.94)';ctx.lineWidth=64;ctx.lineCap='round';ctx.stroke();
    ctx.strokeStyle='rgba(149,170,169,.35)';ctx.lineWidth=2;ctx.stroke();
    ctx.strokeStyle='rgba(211,199,164,.48)';ctx.lineWidth=5;
    for(const [x,y,a] of [[420,1088,-.25],[760,1104,.25],[1125,1031,-.12],[1510,1036,-.18],[2050,958,.12]]){ctx.save();ctx.translate(x*width/2560,y*height/1920);ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,-38);ctx.lineTo(0,38);ctx.stroke();ctx.restore();}
    // Fasci discreti; non modificano la visibilità delle unità.
    for(const [x,y,a] of [[420,1210,-1.05],[830,1050,-.8],[270,820,-1.3]]){
      ctx.save();ctx.translate(x*width/2560,y*height/1920);ctx.rotate(a);const beam=ctx.createLinearGradient(0,0,500,0);
      beam.addColorStop(0,'rgba(250,230,174,.13)');beam.addColorStop(1,'rgba(250,230,174,0)');ctx.fillStyle=beam;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(500,-42);ctx.lineTo(500,42);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function nightCloud(ctx,cloud,width,height){
    // Veli notturni irregolari, trasparenti e mobili; non alterano tiro o visibilità.
    const r=cloud.radius;ctx.save();ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();ctx.translate(cloud.x,cloud.y);ctx.rotate(-.16);
    ctx.fillStyle='rgba(200,215,214,.085)';ctx.beginPath();ctx.moveTo(-r*.95,0);
    ctx.bezierCurveTo(-r*.85,-r*.25,-r*.58,-r*.22,-r*.42,-r*.18);ctx.bezierCurveTo(-r*.2,-r*.42,r*.04,-r*.3,r*.16,-r*.22);
    ctx.bezierCurveTo(r*.38,-r*.34,r*.64,-r*.2,r*.75,-r*.09);ctx.bezierCurveTo(r*.98,-r*.04,r,0,r*.85,r*.1);
    ctx.bezierCurveTo(r*.47,r*.22,-r*.35,r*.2,-r*.95,0);ctx.closePath();ctx.fill();ctx.restore();
  }
  let paperPattern;
  function paperSurface(ctx,width,height,gridRotation=0) {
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
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();ctx.translate(width*.5,height*.5);ctx.rotate(gridRotation*Math.PI/180);
    const extent=Math.hypot(width,height);
    ctx.lineWidth=7;ctx.strokeStyle='rgba(38,42,37,.055)';ctx.beginPath();ctx.moveTo(0,-extent);ctx.lineTo(0,extent);ctx.moveTo(-extent,0);ctx.lineTo(extent,0);ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='rgba(245,231,196,.11)';ctx.beginPath();ctx.moveTo(4,-extent);ctx.lineTo(4,extent);ctx.moveTo(-extent,4);ctx.lineTo(extent,4);ctx.stroke();ctx.restore();
  }
  function trainingChart(ctx,width,height,gridRotation=0) {
    ctx.save();
    paperSurface(ctx,width,height,gridRotation);
    ctx.lineWidth=1;
    if(gridRotation){
      ctx.save();ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();ctx.translate(width/2,height/2);ctx.rotate(gridRotation*Math.PI/180);
      const extent=Math.hypot(width,height);
      for(let x=-extent;x<=extent;x+=80){ctx.strokeStyle=Math.round(x/80)%4===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(x,-extent);ctx.lineTo(x,extent);ctx.stroke();}
      for(let y=-extent;y<=extent;y+=80){ctx.strokeStyle=Math.round(y/80)%4===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(-extent,y);ctx.lineTo(extent,y);ctx.stroke();}ctx.restore();
    }else{
      for(let x=0;x<=width;x+=80){ctx.strokeStyle=x%320===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,height);ctx.stroke();}
      for(let y=0;y<=height;y+=80){ctx.strokeStyle=y%320===0?'rgba(226,224,198,.24)':'rgba(224,225,209,.10)';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(width,y);ctx.stroke();}
    }
    // Rosa stampata sulla carta, lontana dall'area iniziale di volo.
    ctx.translate(260,height-260);ctx.rotate(gridRotation*Math.PI/180);ctx.strokeStyle='rgba(233,222,184,.48)';ctx.lineWidth=2;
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
  function configuredImage(spec){
    const image=spec&&sprites['structure:'+spec.src];
    return image&&image.complete&&image.naturalWidth?image:null;
  }
  function onImageReady(spec,callback){
    const image=spec&&sprites['structure:'+spec.src];
    if(image&&!image.complete&&typeof image.addEventListener==='function')image.addEventListener('load',callback,{once:true});
  }
  function drawConfiguredAircraft(ctx,images,team){
    const spec=images?.[team],image=configuredImage(spec);if(!image)return false;
    ctx.save();ctx.rotate((spec.rotation||0)*Math.PI/180);ctx.drawImage(image,-spec.width/2,-spec.height/2,spec.width,spec.height);ctx.restore();return true;
  }
  function drawMapImage(ctx,spec,width,height){
    const image=configuredImage(spec);if(!image)return false;
    ctx.drawImage(image,0,0,width,height);return true;
  }
  function structureImage(unit){
    return configuredImage(unit.image);
  }
  function groundSymbol(ctx,unit) {
    const friendly=unit.team==='player';
    ctx.save();ctx.translate(unit.x,unit.y);
    const configuredImage=structureImage(unit);
    if(configuredImage){
      const spec=unit.image;ctx.rotate((spec.rotation||0)*Math.PI/180);
      ctx.drawImage(configuredImage,-spec.width/2,-spec.height/2,spec.width,spec.height);ctx.restore();return;
    }
    const asset=unit.team==='player'&&!unit.visualType?(unit.unitType==='flak'?'contraerea':'base-aerea'):null;
    const picture=asset&&sprites[asset];
    if(picture&&picture.complete&&picture.naturalWidth){
      const size=unit.unitType==='flak'?[104,70]:[240,160];
      ctx.drawImage(picture,-size[0]/2,-size[1]/2,size[0],size[1]);ctx.restore();return;
    }
    ctx.shadowColor='rgba(22,28,25,.45)';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
    ctx.fillStyle=friendly?'#465e4d':'#65534a';ctx.strokeStyle='#e3d2a3';ctx.lineWidth=2;
    if(unit.unitType==='flak'&&unit.visualType!=='chart_flak'){
      // Batteria con terrapieno ottagonale, piattaforma e due canne riconoscibili.
      ctx.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;const x=Math.cos(a)*21,y=Math.sin(a)*21;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
      ctx.shadowBlur=0;ctx.fillStyle='#293932';ctx.fillRect(-10,-8,20,16);ctx.strokeRect(-10,-8,20,16);
      ctx.strokeStyle='#eee0b9';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(13,-19);ctx.moveTo(2,3);ctx.lineTo(19,-14);ctx.stroke();
    }else if(unit.visualType==='chart_port'){
      // Moli, edifici e strade sono disegnati insieme alla costa dalla carta nautica.
      ctx.shadowBlur=0;
    }else if(unit.visualType==='chart_airfield'){
      ctx.shadowBlur=0;ctx.rotate(-.16);
      // Pista, raccordi, piazzale, hangar e strada d'accesso formano un unico aerodromo.
      ctx.fillStyle='#8d9878';ctx.strokeStyle='#6b745e';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-145,-66);ctx.lineTo(130,-66);ctx.lineTo(145,55);ctx.lineTo(-145,55);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#a69f87';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(-140,80);ctx.lineTo(-85,48);ctx.lineTo(100,48);ctx.lineTo(120,14);ctx.stroke();
      ctx.fillStyle='#787d70';ctx.fillRect(-125,-12,250,24);ctx.strokeStyle='#d1c9ad';ctx.lineWidth=1.5;ctx.strokeRect(-125,-12,250,24);
      ctx.setLineDash([12,10]);ctx.beginPath();ctx.moveTo(-113,0);ctx.lineTo(113,0);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#d8d1b4';for(const x of [-113,-105,-97,97,105,113])ctx.fillRect(x,-8,3,16);
      ctx.strokeStyle='#c2baa0';ctx.lineWidth=5;for(const x of [-70,0,70]){ctx.beginPath();ctx.moveTo(x,12);ctx.lineTo(x,36);ctx.stroke();}
      for(const [x,y,w,hg] of [[-94,34,40,24],[-35,34,40,24],[25,34,40,24],[80,32,32,21],[-105,-52,34,19],[-58,-52,32,19]]){
        ctx.fillStyle='#515c4e';ctx.fillRect(x+3,y+3,w,hg);ctx.fillStyle='#c4b99b';ctx.fillRect(x,y,w,hg);ctx.strokeStyle='#555d51';ctx.lineWidth=1;ctx.strokeRect(x,y,w,hg);ctx.beginPath();ctx.moveTo(x+2,y+hg/2);ctx.lineTo(x+w-2,y+hg/2);ctx.stroke();
      }
    }else if(unit.visualType==='chart_flak'){
      // Piazzola ottagonale con terrapieno, basamento e due canne.
      ctx.shadowBlur=0;ctx.fillStyle='#777d66';ctx.strokeStyle='#d2c49f';ctx.lineWidth=1.6;
      ctx.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,x=Math.cos(a)*20,y=Math.sin(a)*20;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#485447';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,15,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#424f43';ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.strokeStyle='#e2d4b0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-2,-3);ctx.lineTo(13,-18);ctx.moveTo(2,2);ctx.lineTo(17,-13);ctx.stroke();
      ctx.fillStyle='#d4c7a6';for(const [x,y] of [[-12,-6],[-10,9],[7,10]])ctx.fillRect(x,y,3,3);
    }else if(unit.visualType==='city'){
      // Centro londinese a scala di carta: isolati, strade, stazione e cupola.
      ctx.shadowBlur=0;ctx.save();ctx.rotate(-.08);
      ctx.fillStyle='rgba(173,171,150,.16)';ctx.strokeStyle='rgba(217,207,174,.34)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(-150,-70);ctx.lineTo(-92,-125);ctx.lineTo(52,-130);ctx.lineTo(150,-66);ctx.lineTo(143,85);ctx.lineTo(55,125);ctx.lineTo(-100,112);ctx.lineTo(-155,45);ctx.closePath();ctx.fill();ctx.stroke();
      // Strade principali articolate e attraversamenti del centro.
      ctx.strokeStyle='rgba(216,204,169,.42)';ctx.lineWidth=5;
      for(const path of [[[-150,-25],[-70,-30],[0,-5],[80,12],[150,0]],[[-95,-115],[-70,-35],[-50,35],[-20,115]],[[45,-120],[35,-40],[55,35],[85,105]]]){
        ctx.beginPath();path.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
      }
      ctx.strokeStyle='rgba(210,201,174,.28)';ctx.lineWidth=1.5;
      for(const y of [-92,-58,30,65,95]){ctx.beginPath();ctx.moveTo(-120,y);ctx.lineTo(110,y+8);ctx.stroke();}
      for(const x of [-120,-92,-27,4,95,122]){ctx.beginPath();ctx.moveTo(x,-92);ctx.lineTo(x+8,90);ctx.stroke();}
      // Isolati variati, con tetti e ombre visibili anche in zoom ridotto.
      for(let row=0;row<7;row++)for(let col=0;col<9;col++){
        const x=-126+col*28+(row%2)*4,y=-95+row*28+(col%3)*2;
        if(Math.hypot(x/1.35,y)>105||Math.hypot(x,y)<34||Math.abs(x+55)<11||Math.abs(x-55)<11||Math.abs(y)<12)continue;
        const w=12+(col*7+row*3)%10,h=10+(col*3+row*5)%9;
        ctx.fillStyle='rgba(27,38,38,.50)';ctx.fillRect(x+3,y+3,w,h);ctx.fillStyle=(row+col)%3===0?'#aaa58e':'#8c9185';ctx.fillRect(x,y,w,h);
        ctx.strokeStyle='rgba(224,215,187,.38)';ctx.lineWidth=.8;ctx.strokeRect(x,y,w,h);
      }
      // Edifici pubblici nel settore protetto: la vita è ancorata al centro.
      ctx.fillStyle='#b9b29a';ctx.strokeStyle='#e2d7b8';ctx.lineWidth=1.3;
      ctx.fillRect(-21,-14,42,28);ctx.strokeRect(-21,-14,42,28);ctx.fillStyle='#d2c8a9';ctx.beginPath();ctx.arc(0,0,11,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#c1baa1';ctx.fillRect(-82,41,38,22);ctx.strokeRect(-82,41,38,22);ctx.fillRect(74,-74,24,34);ctx.strokeRect(74,-74,24,34);
      ctx.strokeStyle='rgba(233,209,152,.72)';ctx.lineWidth=1.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(0,0,45,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.restore();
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
  return {abilityDisplay,chartLabel,loadSprites,aircraftAsset,drawAircraftSprite,drawChartAircraft,chartTexture,terrainElevation,contourSegments,shoreX,harborGeometry,harborChart,coastalContours,landRidge,nightLayout,nightCity,nightCloud,trainingChart,chartDeskDetails,groundSymbol,drawConfiguredAircraft,drawMapImage,onImageReady};
})();
