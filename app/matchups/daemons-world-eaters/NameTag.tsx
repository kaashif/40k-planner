import { at, type Unit } from "./board";

const shortNames: Record<string, string[]> = {
  G:["Great Unclean","One"], P:["Plaguebearers","+ Bilepiper"], T:["Bloodthirster"],
  X1:["Exalted Eightbound","+ Slaughterbound"], X2:["Exalted Eightbound"],
  R:["Khârn’s Rhino"], L1:["Slaughterbound"], L2:["Slaughterbound"],
  F1:["Forgefiend"], F2:["Forgefiend"], E1:["Eightbound"], E2:["Eightbound"],
};
export function NameTag({unit, step, mini=false}:{unit:Unit;step:number;mini?:boolean}){
  const bases=at(unit,step);
  if(!bases.length)return null;
  const x=bases.reduce((a,b)=>a+b[0],0)/bases.length;
  const y=bases.reduce((a,b)=>a+b[1],0)/bases.length;
  const deep=step>=4;
  const lines=shortNames[unit.id]??[unit.name];
  const size=mini?2.2:1.02;
  const w=Math.max(...lines.map(l=>l.length))*.56*size+1.12;
  const h=lines.length*size*1.15+.5;
  const positions:Record<string,number[]>={
    G:deep?[4,36]:[x-1,y+3.7], B:deep?[8.5,41.7]:[x,y],
    T:deep?[17,38.6]:[x+1,y], H:deep?[11.8,33.55]:[10.7,40.1],
    P:[47.8,y-3.65], S:[56.6,y-2.2], N:[x,y-2.1],
    A:[x,y], F1:[9,step===4?3.1:3.55],F2:[55.6,y],
    R:step===5?[33,1.1]:[4,1.05], E1:[x,y+2.05],E2:[x,y+2.15],
    L1:step===4?[18.5,2.9]:[12.45,8.8], L2:[55.1,10.1],
    X1:deep?[32.2,15.7]:[30.4,6.35], X2:deep?[x,y+2.05]:[41,1.25],
    D:[48.4,4.55], M:[x,y+2.5],
  };
  const inset:Record<string,number[]>={
    F1:[9,11],F2:[51,11],P:[47,35],R:[24,12],A:[44,14],T:[15,35],
    E2:[48,18],N:[44,29],X1:[29,20],E1:[24,13],L1:[10,20],L2:[49,20],
    D:[49,13],X2:[21,9],M:[35,26],
  };
  if(step>=6){
    const rush=step===8;
    Object.assign(positions,{
      H:[9,35.25], T:[4,41.8], G:rush?[44.3,7.55]:[13.7,41.5], B:[21.8,41.8],
      P:[52.3,y-3.25], S:step===7?[37.5,32.4]:[34,42.62], N:[18.5,17.5],
      F1:[8,y],F2:[55.7,y],R:rush?[36.8,14.25]:[32.5,1.08],
      E1:[20.8,y+2.18],E2:[50.5,y+2.1],L1:rush?[11.5,12.65]:[14.55,8.45],
      L2:rush?[55.25,20.42]:[55.6,10],D:rush?[49.5,14.3]:[48.4,4.25],
      X1:rush?[26.5,14.6]:[33.7,15.9],M:rush?[33,22.5]:[36,22.15],
    });
  }
  const [left,top]=(mini?inset[unit.id]:positions[unit.id])??[x,y];
  const tx=Math.max(w/2+.12,Math.min(59.88-w/2,left));
  const ty=Math.max(h/2+.12,Math.min(43.88-h/2,top));
  const color=unit.enemy?"#b5e8ff":"#ffe1a2";
  return <g pointerEvents={mini?"none":"auto"}>
    <path d={`M${x} ${y} L${tx} ${ty}`} stroke="#16202d" strokeWidth={size*.26}/>
    <rect x={tx-w/2} y={ty-h/2} width={w} height={h} rx={size*.35} stroke={color} strokeWidth={size*.075} fill={unit.enemy?"#102c45":"#70243b"}/>
    {lines.map((l,i)=><text key={l} x={tx} y={ty+(i-(lines.length-1)/2)*1.15*size+size*.35}
      textAnchor="middle" fontFamily="Arial" fontWeight="bold" fill={color} fontSize={size}
      textLength={Math.min(w-.76,l.length*size*.54)} lengthAdjust="spacingAndGlyphs">{l}</text>)}
  </g>;
}
