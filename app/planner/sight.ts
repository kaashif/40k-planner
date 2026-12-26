import {rotateVector,projectedSize,type PlannerMarker} from './planner-utils.ts';
export type Point = [number, number];
export type Sample = {p:Point; wing:boolean};
type Mask = {w:number; h:number; ids:Int32Array};
const mm = 25.4;

// Fractions of half-span (x) and full front-to-back depth (y). The model
// faces up at 0 degrees. These are top-view estimates of the wing envelope,
// including the rear sweep and unequal tips, not a reconstruction in 3D.
const typical:Point[]=[[.06,0],[.45,-.48],[.8,-.38],[1,-.1],[.91,.52],[.6,.21],[.29,.29]];
const profiles:Record<string,[Point[],Point[]]>={
  belakor:[
    [[.06,.02],[.28,-.3],[.64,-.42],[1,-.22],[.9,.27],[.64,.52],[.41,.4],[.18,.25]],
    [[.06,.02],[.27,-.32],[.65,-.48],[1,-.17],[.94,.27],[.68,.46],[.36,.42],[.18,.25]]
  ],
  skarbrand:[
    [[.05,0],[.29,-.06],[.72,.1],[.92,.34],[.8,.66],[.5,.57],[.21,.35]],
    [[.04,0],[.25,-.08],[.66,.08],[1.08,.57],[.86,.92],[.54,.72],[.25,.4]]
  ],
  bloodthirster:[
    [[.04,.02],[.28,-.16],[.52,-.22],[.84,.06],[.76,.66],[.5,.47],[.28,.31]],
    [[.06,.02],[.42,-.34],[.94,-.32],[1.16,-.1],[.97,.45],[.72,.6],[.39,.36]]
  ]
};

export function wingsOf(m:Pick<PlannerMarker,'x'|'y'|'wings'>):Point[][] {
  if (!m.wings) return [];
  const {angle,span,depth}=m.wings;
  const a=angle*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  const profile=m.wings.profile;
  const outlines=profile && Object.hasOwn(profiles,profile) ? profiles[profile] : [typical,typical];
  return [-1,1].map((side,i)=>outlines[i].map(([u,v]):Point=>{
    const x=u*side*span/(2*mm), y=v*depth/mm;
    return [m.x*44+x*c-y*s,m.y*60+x*s+y*c];
  }));
}

function withinBase(m:PlannerMarker,dx:number,dy:number){
  const p=rotateVector(dx,dy,-(m.angle??0));
  const x=p.x*2*mm/m.widthMm, y=p.y*2*mm/m.heightMm;
  return m.shape==='hull'?Math.max(Math.abs(x),Math.abs(y))<=1:x*x+y*y<=1;
}

export function samples(m:PlannerMarker):Sample[] {
  const cx=m.x*44,cy=m.y*60;
  const pts:Sample[]=[{p:[cx,cy],wing:false}];
  for(let i=0;i<16;i++){
    let x=Math.cos(i*Math.PI/8),y=Math.sin(i*Math.PI/8);
    if(m.shape==='hull'){const scale=Math.max(Math.abs(x),Math.abs(y));x/=scale;y/=scale;}
    const p=rotateVector(x*m.widthMm/(2*mm),y*m.heightMm/(2*mm),m.angle??0);
    pts.push({p:[cx+p.x,cy+p.y],wing:false});
  }
  for(const polygon of wingsOf(m)){
    polygon.forEach(([x,y],i)=>{
      const [u,v]=polygon[(i+1)%polygon.length];
      const n=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)/.65));
      for(let j=0;j<n;j++){
        const a=x+(u-x)*j/n,b=y+(v-y)*j/n;
        if(!withinBase(m,a-cx,b-cy))
          pts.push({p:[a,b],wing:true});
      }
    });
  }
  return pts;
}

// A base in a ruin can see out. A wing over the neighbouring ruin does
// not put the base in that ruin. Label connected footprints once per map.
export function footprints(w:number,h:number,pixels:Uint8ClampedArray):Mask {
  const ids=new Int32Array(w*h),queue=new Int32Array(w*h);
  let id=0;
  for(let start=0;start<ids.length;start++){
    if(ids[start]||pixels[start*4]<128)continue;
    let n=1;queue[0]=start;ids[start]=++id;
    for(let j=0;j<n;j++){
      const i=queue[j];
      for(const k of [i-1,i+1,i-w,i+w]){
        if(k<0||k>=ids.length||ids[k]||pixels[4*k]<128||Math.abs(i%w-k%w)>1)continue;
        ids[k]=id;queue[n++]=k;
      }
    }
  }
  return {w,h,ids};
}
export type BoardMask=ReturnType<typeof footprints>;
export function onBoard([x,y]:Point){return x>=0&&y>=0&&x<=44&&y<=60;}
export function occupied(mask:Mask,m:PlannerMarker){
  const {w,h,ids}=mask, ignore=new Set<number>();
  const size=projectedSize(m);
  const x=m.x*w,y=m.y*h,rx=size.widthMm*w/(44*2*mm),ry=size.heightMm*h/(60*2*mm);
  for(let j=Math.max(0,Math.floor(y-ry));j<=Math.min(h-1,y+ry);j++)
    for(let i=Math.max(0,Math.floor(x-rx));i<=Math.min(w-1,x+rx);i++){
      const id=ids[j*w+i];
      if(id&&withinBase(m,(i+.5-x)*44/w,(j+.5-y)*60/h))ignore.add(id);
    }
  return ignore;
}

export function clear(mask:Mask,a:Point,b:Point,ignore:Set<number>){
  const {w,h,ids}=mask;
  const x=a[0]*w/44,y=a[1]*h/60,dx=(b[0]-a[0])*w/44,dy=(b[1]-a[1])*h/60;
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)*2));
  for(let j=0;j<=n;j++){
    const u=Math.floor(x+dx*j/n),v=Math.floor(y+dy*j/n);
    if(u<0||v<0||u>=w||v>=h)continue;
    const zone=ids[v*w+u];
    if(zone&&!ignore.has(zone))return false;
  }
  return true;
}
export function sightLine(mask:Mask,source:PlannerMarker,target:PlannerMarker){
  const ignore=new Set([...occupied(mask,source),...occupied(mask,target)]);
  const from=samples(source).filter(s=>onBoard(s.p)), to=samples(target).filter(s=>onBoard(s.p));
  // Try every base-only line first, then try both models' wing projections.
  for(const wing of [false,true])for(const a of from)for(const b of to){
    if((a.wing||b.wing)===wing && clear(mask,a.p,b.p,ignore))
      return {from:a.p,to:b.p,wing};
  }
  return null;
}

// Trace a fan for each sample. Take unions on the canvas to avoid darkening
// regions where multiple samples have the same view.
export function fan(mask:Mask,p:Point,ignore:Set<number>,path:Path2D){
  const {w,h,ids}=mask;
  const x=p[0]*w/44,y=p[1]*h/60;
  const count=1440;
  for(let i=0;i<count;i++){
    const a=i*2*Math.PI/count,dx=.72*Math.cos(a),dy=.72*Math.sin(a);
    let u=x,v=y;
    while(u>=0&&v>=0&&u<w&&v<h){
      const zone=ids[(v|0)*w+(u|0)];
      if(zone&&!ignore.has(zone))break;
      u+=dx;v+=dy;
    }
    if(i===0)path.moveTo(u,v);else path.lineTo(u,v);
  }
  path.closePath();
}
