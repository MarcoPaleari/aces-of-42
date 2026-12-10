/* Intersezioni tra la rotta di Bézier e i poligoni di cresta usati per la copertura. */
var TerrainCollision = (() => {
  const EPS=1e-8;
  function roots(a,b,c,d){
    const f=t=>((a*t+b)*t+c)*t+d, cuts=[0,1], A=3*a,B=2*b,C=c;
    if(Math.abs(A)<EPS){if(Math.abs(B)>EPS)cuts.push(-C/B);}
    else {const disc=B*B-4*A*C;if(disc>=0){cuts.push((-B-Math.sqrt(disc))/(2*A),(-B+Math.sqrt(disc))/(2*A));}}
    const points=cuts.filter(t=>t>=0&&t<=1).sort((x,y)=>x-y), result=[];
    for(let i=0;i<points.length;i++){
      const start=points[i],v=f(start);
      if(Math.abs(v)<EPS)result.push(start);
      if(i+1===points.length||v*f(points[i+1])>=0)continue;
      let lo=start,hi=points[i+1];
      for(let j=0;j<45;j++){const mid=(lo+hi)/2;if(f(mid)*v>0)lo=mid;else hi=mid;}
      result.push((lo+hi)/2);
    }
    return result;
  }
  function contact(plan,islands){
    const p=[plan.p0,plan.p1,plan.p2,plan.p3];
    const coef=axis=>[-p[0][axis]+3*p[1][axis]-3*p[2][axis]+p[3][axis],3*p[0][axis]-6*p[1][axis]+3*p[2][axis],3*(p[1][axis]-p[0][axis]),p[0][axis]];
    const x=coef('x'),y=coef('y'),at=(co,t)=>((co[0]*t+co[1])*t+co[2])*t+co[3];
    let first=null;
    for(const island of islands||[]){
      const poly=island.peakPoly;if(!poly||poly.length<3)continue;
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const a=poly[i],b=poly[j];
        if((a.y>p[0].y)!==(b.y>p[0].y)&&p[0].x<(b.x-a.x)*(p[0].y-a.y)/(b.y-a.y)+a.x)inside=!inside;
      }
      if(inside)return {t:0,island};
      for(let i=0;i<poly.length;i++){
        const q=poly[i],r=poly[(i+1)%poly.length],dx=r.x-q.x,dy=r.y-q.y,len=dx*dx+dy*dy;
        if(len<EPS)continue;
        const cross=x.map((v,k)=>(v-(k===3?q.x:0))*dy-(y[k]-(k===3?q.y:0))*dx);
        let ts=roots(...cross);
        // Per una curva interamente sulla retta del lato, cerca l'ingresso nel segmento.
        if(cross.every(v=>Math.abs(v)<EPS)){
          const along=x.map((v,k)=>((v-(k===3?q.x:0))*dx+(y[k]-(k===3?q.y:0))*dy)/len);
          ts=[0,...roots(...along),...roots(along[0],along[1],along[2],along[3]-1)];
        }
        for(const t of ts){
          const projection=((at(x,t)-q.x)*dx+(at(y,t)-q.y)*dy)/len;
          if(projection>=-EPS&&projection<=1+EPS&&(!first||t<first.t))first={t,island};
        }
      }
    }
    return first;
  }
  return {contact};
})();
