// Planimetria decorativa per le coste a sinistra. Il chiamante ritaglia sulla terra.
var CoastalPlan = (() => {
  function draw(ctx, width, height, layout, groundUnits) {
    if (!layout || layout.type !== 'coast_left' || width <= 0 || height <= 0) return;
    const shore = y => TacticalPresentation.shoreX(Math.max(0, Math.min(height, y)), layout);
    const units = (groundUnits || []).filter(g => Number.isFinite(g.x) && Number.isFinite(g.y));
    const clear = (x, y, radius) => units.every(g => Math.hypot(x - g.x, y - g.y) > radius + 100);
    const seed = (layout.coastX || 650) + (layout.bay?.depth || 0);
    const noise = n => { const v = Math.sin(seed + n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
    const polygon = points => {
      ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.closePath();
    };

    ctx.save();
    // Anche le strade rispettano una fascia libera attorno agli obiettivi.
    for (const g of units) {
      ctx.beginPath();ctx.rect(0,0,width,height);
      ctx.moveTo(g.x+88,g.y);ctx.arc(g.x,g.y,88,0,Math.PI*2,true);
      ctx.clip('evenodd');
    }

    // Campi irregolari, tenui e radi.
    for (let i = 0; i < 44; i++) {
      const y = noise(i * 5 + 1) * height, coast = shore(y);
      const x = noise(i * 5 + 2) * Math.max(0, coast - 100);
      const w = 55 + noise(i * 5 + 3) * 100, h = 35 + noise(i * 5 + 4) * 65;
      if (x + w > shore(y + h) - 25 || !clear(x, y, Math.max(w, h))) continue;
      polygon([[x,y],[x+w,y+8],[x+w-12,y+h],[x-8,y+h-9]]);
      ctx.fillStyle = i % 2 ? 'rgba(213,205,158,.12)' : 'rgba(102,127,87,.10)'; ctx.fill();
      ctx.strokeStyle = 'rgba(224,215,179,.20)'; ctx.lineWidth = 1; ctx.stroke();
    }

    // Un viale sinuoso segue la costa; le diramazioni entrano nell'entroterra.
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(229,219,185,.65)'; ctx.lineWidth = 9;
    ctx.beginPath();
    for (let y = 0; y <= height + 40; y += 40) {
      const x = Math.max(20, shore(y) - 155 - 25 * Math.sin(y * .004));
      y === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const y = height * (i + .5) / 7, x = Math.max(20, shore(y) - 155 - 25 * Math.sin(y * .004));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x * .54, y - 45, 0, y + (i % 2 ? 110 : -90)); ctx.stroke();
    }

    // Piccoli nuclei irregolari: sagome in pianta, corti e piazzette.
    for (let i = 0; i < 8; i++) {
      const y = height * (i + .5) / 8 + (noise(i + 60) - .5) * 60;
      const x = shore(y) * (.27 + noise(i + 80) * .52);
      if (x < 95 || !clear(x, y, 95)) continue;
      const avenue = Math.max(20, shore(y) - 155 - 25 * Math.sin(y * .004));
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+avenue)/2,y-35,avenue,y);ctx.stroke();
      if (i%2===0) {
        const size=Math.min(x-15,shore(y)-x-20,114+noise(i+90)*104);
        district(ctx,x,y,size,size*(.37+noise(i+77)*.28),(noise(i + 100)-.5)*1.25 + (i%4?Math.PI:0));
        continue;
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate((noise(i + 100) - .5) * .8);
      polygon([[-94,-22],[-54,-65],[20,-75],[90,-35],[96,25],[45,65],[-40,55],[-85,25]]);
      ctx.fillStyle = 'rgba(225,215,181,.68)'; ctx.fill();
      ctx.fillStyle = 'rgba(167,142,113,.75)'; ctx.strokeStyle = 'rgba(112,103,84,.55)'; ctx.lineWidth = 1.5;
      const blocks = [
        [[-78,-20],[-49,-49],[-19,-48],[-26,-24],[-58,-12]],
        [[-11,-57],[23,-60],[40,-43],[19,-27],[-14,-32]],
        [[48,-42],[76,-25],[80,-2],[51,-6],[36,-22]],
        [[55,12],[80,14],[57,42],[30,43],[34,25]],
        [[-13,30],[13,27],[20,49],[-12,47],[-23,38]],
        [[-69,2],[-39,-3],[-30,17],[-39,35],[-65,23]]
      ];
      for (const block of blocks) { polygon(block); ctx.fill(); ctx.stroke(); }
      // Corte aperta, disegnata nella stessa vista dall'alto.
      polygon([[-21,-12],[14,-14],[21,13],[-12,16]]);
      ctx.fillStyle = 'rgba(239,228,196,.9)'; ctx.fill();
      ctx.fillStyle = 'rgba(116,139,94,.7)'; ctx.beginPath(); ctx.arc(2, 1, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  // Isolati tracciati per la prova A+ di Malta, in coordinate della carta originale.
  const lots = [
    '105 226L132 217 164 170 182 181 151 222 114 242',
    '119 250L155 232 189 188 208 200 191 222 178 219 162 248 129 263',
    '172 162L197 156 218 123 235 133 210 166 193 175',
    '204 178L244 138 256 148 248 169 225 188',
    '223 114L271 101 280 124 241 128',
    '279 101L325 67 339 80 325 104 294 116',
    '343 84L371 91 366 114 343 110 332 102',
    '382 91L430 82 447 104 427 116 400 109 378 114',
    '452 113L486 125 481 139 460 135 454 146 435 127',
    '495 130L530 139 552 158 545 171 512 158 488 152',
    '259 140L296 125 308 143 287 148 281 166 259 163',
    '304 124L327 112 352 122 339 134 319 132 320 144',
    '376 125L399 118 429 125 450 151 435 161 411 142 386 148',
    '392 157L413 150 430 167 417 183 397 178',
    '441 170L466 145 479 148 467 179 450 185',
    '487 162L541 181 528 197 503 188 497 194 478 181',
    '533 201L552 178 570 182 565 196 555 194 545 212',
    '187 243L213 210 226 221 216 242 200 248',
    '221 201L246 184 257 202 247 218 234 217',
    '234 238L267 206 277 217 274 239 259 235 251 243',
    '287 244L283 209 306 203 315 215 303 221 308 243',
    '316 201L350 197 354 211 328 218',
    '317 228L356 220 359 235 320 246',
    '364 211L382 184 409 191 401 205 385 203 381 221 394 224 393 235 369 229',
    '403 236L411 212 437 221 433 243',
    '421 201L443 189 469 189 477 209 457 218',
    '448 248L454 225 481 217 498 231 481 253',
    '488 208L503 198 523 207 505 225',
  ];
  function district(ctx, x, y, rx, ry, angle, night=false) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(rx/235,ry/110);
    ctx.translate(-320,-163);
    const plan = new Path2D('M90 221L129 209 165 149 194 147 217 98 286 89 328 54 377 79 436 72 470 110 535 128 571 168 545 209 482 266 377 241 300 257 239 248 125 285Z');
    ctx.fillStyle=night?'#647171':'#e5d9b4';
    ctx.fill(plan);
    ctx.strokeStyle=night?'#b7b490':'#786d56';
    ctx.lineWidth=1.5;
    for(const [i,d] of lots.entries()){
      const block=new Path2D('M'+d+'Z');
      ctx.fillStyle=night?(i%5?'#414f54':'#817c68'):(i%3?'#b89f7c':'#c6af8a');
      ctx.fill(block);ctx.stroke(block);
    }
    const church=new Path2D('M286 163L314 159 313 151 332 148 334 156 347 154 350 174 337 176 338 184 318 187 317 179 289 183Z');
    ctx.fillStyle=night?'#d2b579':'#ab8d69';ctx.fill(church);ctx.stroke(church);
    ctx.beginPath();ctx.arc(267,185,7,0,Math.PI*2);
    ctx.fillStyle=night?'#e4cb92':'#8fa6a0';ctx.fill();ctx.stroke();
    ctx.restore();
  }

  // Le onde e le tre batimetriche appartengono alla carta statica.
  let previous, sheet;
  function chart(ctx,width,height,layout,units,mission,ridges) {
    if(!sheet || previous!==mission || sheet.width!==width || sheet.height!==height){
      previous=mission;
      sheet=document.createElement('canvas');
      sheet.width=width;sheet.height=height;
      const pen=sheet.getContext('2d');
      const coast=layout?.type==='coast_left';
      pen.beginPath();
      for(let i=0;i<Math.round(width*height/35000);i++){
        const x=(i*757+Math.sin(i*61)*180+222)%width;
        const y=(i*373+Math.cos(i*23)*140+180)%height;
        if(coast && x<TacticalPresentation.shoreX(y,layout)+14)continue;
        pen.moveTo(x,y);pen.quadraticCurveTo(x+6,y-4,x+12,y);
        pen.quadraticCurveTo(x+18,y+4,x+24,y);
      }
      pen.strokeStyle='#f8f2d47a';pen.lineWidth=1.6;pen.stroke();
      if(layout?.orchards){
        const field=units.find(g=>g.visualType==='chart_airfield');
        pen.fillStyle='#a5af88';pen.fillRect(0,0,width,height);
        for(let i=0;i<14;i++)for(let j=0;j<13;j++){
          const x=i*196+24*Math.sin(j),y=j*163+20*Math.sin(i);
          if(field&&Math.hypot(x-field.x,y-field.y)<230)continue;
          pen.save();pen.translate(x,y);pen.rotate(.28*Math.sin(i+j*.4));
          pen.fillStyle=['#a2ac85','#bbba8d','#9aa581','#aeb38b'][(i*3+j)%4];
          pen.fillRect(-90,-70,180,140);
          if((i*3+j)%5===0){
            pen.fillStyle='#798b68';pen.beginPath();
            for(let u=-76;u<85;u+=22)for(let v=-58;v<65;v+=22){
              pen.moveTo(u+5,v);pen.arc(u,v,5,0,Math.PI*2);
            }
            pen.fill();
          }
          pen.restore();
        }
        pen.strokeStyle='#e7daba';pen.lineWidth=9;
        for(const y of [height*.24,height*.78]){
          pen.beginPath();pen.moveTo(0,y);
          pen.bezierCurveTo(width*.35,y-240,width*.68,y+300,width,y);pen.stroke();
          district(pen,width*(y<height/2?.22:.78),y,220,110,-.18);
        }
        if(field){
          pen.beginPath();pen.moveTo(field.x-190,height*.24);
          pen.lineTo(field.x-125,field.y+70);pen.lineTo(field.x+240,height*.78);pen.stroke();
        }
      }
      if(layout?.valley){
        pen.fillStyle='#9ead88';pen.fillRect(0,0,width,height);
        pen.strokeStyle='#6b795d88';pen.lineWidth=1.6;
        pen.beginPath();
        for(const segment of TacticalPresentation.contourSegments(width,height,ridges)){
          pen.moveTo(...segment.a);pen.lineTo(...segment.b);
        }
        pen.stroke();
        if(layout.fork){
          // Carta di fondovalle. Il torrente e la strada si separano ai piedi dello sperone.
          const {x,y}=layout.fork;
          pen.save();pen.translate(x,y);
          const water=new Path2D('M-1650 -100 C-1260 -250 -1190 120 -920 45 S-600 -90 -410 -205 S-65 -385 200 -270 S470 -40 770 -105 S1290 -170 1660 90');
          const road=new Path2D('M-1650 100 Q-1300 -50 -850 142 T-340 235 Q-15 365 345 196 T880 65 Q1200 12 1680 226');
          const bridge=new Path2D('M-880 130 L-960 -40 Q-1020 -145 -995 -290 M700 53 L785 -125 990 -218');
          pen.lineJoin='round';
          for(const [path,size,color] of [[water,31,'#afbea1'],[water,16,'#748e87'],[water,10,'#93b7ac'],[road,14,'#897f5a'],[road,10,'#dfd2ad'],[bridge,8,'#e1d7b6']]){
            pen.lineWidth=size;pen.strokeStyle=color;pen.stroke(path);
          }
          district(pen,-960,-128,130,68,-.3);
          district(pen,885,154,144,74,.32);
          district(pen,478,-180,70,42,-.22);
          pen.restore();
        }else for(const pass of layout.valley){
          pen.strokeStyle='#eee0bba6';pen.lineWidth=6;
          pen.beginPath();pen.moveTo(0,height/2);
          pen.bezierCurveTo(width*.24,height/2,pass.x-380,pass.y,pass.x,pass.y);
          pen.bezierCurveTo(pass.x+380,pass.y,width*.78,pass.y+90,width,pass.y-45);
          pen.stroke();
          district(pen,pass.x+650,pass.y+65,136,68,.15);
        }
      }
      if(coast){
        shore(layout);
        if(layout.east){
          pen.save();pen.translate(width,0);pen.scale(-1,1);
          shore({type:'coast_left',...layout.east});
          pen.restore();
        }
      }
      function shore(layout){
        const edge=new Path2D();
        for(let y=0;y<=height;y+=20)edge.lineTo(TacticalPresentation.shoreX(y,layout),y);
        pen.lineJoin='round';
        for(const d of [107,48,14]){
          pen.lineWidth=d*2;pen.strokeStyle='#e3f0d788';pen.stroke(edge);
          pen.lineWidth=d*2-3;pen.strokeStyle='#000';pen.globalCompositeOperation='destination-out';pen.stroke(edge);
          pen.globalCompositeOperation='source-over';pen.lineWidth=d*2-3;
          pen.strokeStyle=d===107?'#c3e3da12':'#c5e1bc30';pen.stroke(edge);
        }
        const land=new Path2D(edge);
        land.lineTo(0,height);land.lineTo(0,0);land.closePath();
        pen.save();pen.clip(land);
        if(layout.portY||layout.ports){pen.fillStyle='#96a882';pen.fillRect(0,0,width,height);}
        else pen.clearRect(0,0,width,height);
        draw(pen,width,height,layout,units);
        pen.strokeStyle='#e8dbb5';pen.lineWidth=15;pen.stroke(edge);
        pen.strokeStyle='#756f53';pen.lineWidth=3;pen.stroke(edge);
        pen.restore();
        if(layout.beach){
          const {from,to}=layout.beach;
          const shoreX=y=>TacticalPresentation.shoreX(y,layout);
          pen.save();pen.lineCap='round';
          for(const [offset,weight,color] of [[-31,65,'#dfc99e'],[-12,23,'#ecd9ad'],[11,5,'#fbedd0']]){
            pen.beginPath();
            for(let y=from;y<=to;y+=8)pen.lineTo(shoreX(y)+offset,y);
            pen.lineWidth=weight;pen.strokeStyle=color;pen.stroke();
          }
          for(let row=0;row<2;row++)for(let y=from+15+row*32;y<to;y+=64){
            const x=shoreX(y)-44+row*30+6*Math.sin(y);
            pen.beginPath();pen.moveTo(x-6,y-6);pen.lineTo(x+6,y+6);pen.moveTo(x-6,y+6);pen.lineTo(x+6,y-6);
            pen.strokeStyle='#836f55';pen.lineWidth=3;pen.stroke();
            pen.beginPath();pen.moveTo(x+76,y-8);pen.lineTo(x+80,y+7);pen.lineTo(x+78,y+18);
            pen.lineWidth=2;pen.strokeStyle='#fff5ceaa';pen.stroke();
          }
          pen.restore();
        }
        for(const portY of layout.ports || (layout.portY?[layout.portY]:[])){
          pen.strokeStyle='#e6d6ad';pen.lineWidth=13;
          for(const y of [portY-55,portY+60]){
            const x=TacticalPresentation.shoreX(y,layout);
            pen.beginPath();pen.moveTo(x-20,y);pen.lineTo(x+140,y);pen.stroke();
          }
        }
      }
    }
    ctx.drawImage(sheet,0,0);
  }
  return {draw,chart,district};
})();
