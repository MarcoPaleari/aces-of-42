/* Valuta l'intera curva e prova vie di rientro senza bonus. */
var FlightBoundary = (() => {
  function inside(plan,w,h) {
    function axis(key,max){
      const [p0,p1,p2,p3]=[plan.p0[key],plan.p1[key],plan.p2[key],plan.p3[key]];
      const a=-p0+3*p1-3*p2+p3,b=3*p0-6*p1+3*p2,c=-3*p0+3*p1;
      const points=[0,1],A=3*a,B=2*b,C=c;
      if(Math.abs(A)<1e-9){if(Math.abs(B)>1e-9)points.push(-C/B);}
      else {const d=B*B-4*A*C;if(d>=0){points.push((-B+Math.sqrt(d))/(2*A),(-B-Math.sqrt(d))/(2*A));}}
      return points.filter(t=>t>=0&&t<=1).every(t=>{const value=((a*t+b)*t+c)*t+p0;return value>=0&&value<=max;});
    }
    return axis('x',w)&&axis('y',h);
  }
  const edge=(p,w,h)=>Math.min(p.endX,p.endY,w-p.endX,h-p.endY);
  function inward(plan,w,h){return Math.cos(plan.endAngle)*(w/2-plan.endX)+Math.sin(plan.endAngle)*(h/2-plan.endY)>0;}
  function escapes(plan,generate,w,h,opts,depth){
    if(!inside(plan,w,h))return false;
    const safeMargin=Math.min(480,Math.min(w,h)*0.2);
    if(edge(plan,w,h)>safeMargin || (edge(plan,w,h)>safeMargin*0.42 && inward(plan,w,h)))return true;
    if(depth===0)return false;
    const p={x:plan.endX,y:plan.endY,angle:plan.endAngle};
    const options=[-1,-0.5,0,0.5,1].map(turn=>generate(p,p.angle+turn*opts.turn,opts.speed));
    options.sort((a,b)=>edge(b,w,h)-edge(a,w,h));
    return options.some(next=>escapes(next,generate,w,h,opts,depth-1));
  }
  function choose(plane,requested,generate,w,h,opts={turn:Math.PI/2,speed:150}) {
    if(escapes(requested,generate,w,h,opts,2))return requested;
    const candidates=[];
    for(const t of [-1,-0.75,-0.5,-0.25,0,0.25,0.5,0.75,1]){
      const candidate=generate(plane,plane.angle+t*opts.turn,opts.speed);
      if(escapes(candidate,generate,w,h,opts,2))candidates.push(candidate);
    }
    candidates.sort((a,b)=>Math.hypot(a.endX-requested.endX,a.endY-requested.endY)-Math.hypot(b.endX-requested.endX,b.endY-requested.endY));
    return candidates[0]||null;
  }
  // Earliest intersection with any map edge, including a tangential touch.
  function contact(plan,w,h){
    let first=null;
    for(const [key,max] of [['x',w],['y',h]]){
      const [p0,p1,p2,p3]=[plan.p0[key],plan.p1[key],plan.p2[key],plan.p3[key]];
      const a=-p0+3*p1-3*p2+p3,b=3*p0-6*p1+3*p2,c=-3*p0+3*p1;
      const value=t=>((a*t+b)*t+c)*t+p0;
      const cuts=[0,1], A=3*a,B=2*b,C=c;
      if(Math.abs(A)<1e-10){if(Math.abs(B)>1e-10)cuts.push(-C/B);}
      else {const d=B*B-4*A*C;if(d>=0)cuts.push((-B+Math.sqrt(d))/(2*A),(-B-Math.sqrt(d))/(2*A));}
      const points=cuts.filter(t=>t>=0&&t<=1).sort((x,y)=>x-y);
      for(const edge of [0,max]) for(let i=0;i<points.length;i++){
        const l=points[i],v=value(l)-edge;
        if(Math.abs(v)<1e-7){if(first===null||l<first)first=l;continue;}
        if(i+1===points.length)continue;
        let lo=l,hi=points[i+1],end=value(hi)-edge;
        if(v*end>0)continue;
        for(let j=0;j<45;j++){const mid=(lo+hi)/2;if((value(mid)-edge)*v>0)lo=mid;else hi=mid;}
        const t=(lo+hi)/2;if(first===null||t<first)first=t;
      }
    }
    return first;
  }
  return {inside,choose,contact};
})();
