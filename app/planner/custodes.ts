import type {OpponentList,OpponentUnit} from './opponent-utils';

// The latest roster from the Purge the Foe notes, with Trajann attached
// to one of the trios. The second trio carries the repeat surcharge.
const source='https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/';
function squad(id:string,name:string,slug:string,points:number,count:number,base:number,move:number,scout=0):OpponentUnit {
  return {id,name,points,source:source+slug,rules:['custodes'],
    models:[{name,count,widthMm:base,heightMm:base,move,scout}]};
}
export function caladius(ann:boolean){
  const u=squad('caladius',ann?'Caladius Annihilator':'Caladius · Iliastus',ann?'Caladius-Annihilator-Grav-Tank':'Caladius-Grav-Tank',ann?250:230,1,95,10);
  u.models[0].heightMm=150;
  return u;
}
const allarus=(i:number,n:number,points:number)=>squad('allarus-'+i,'Allarus '+i+' ×'+n,'Allarus-Custodians',points,n,40,7);
const led=allarus(2,3,270);
const leader=squad('trajann','Trajann Valoris','Trajann-Valoris',280,1,40,8);

export const custodes:OpponentList={
  id:'custodes',name:'Custodes · 8 Allarus & Trajann',
  detachments:'Purge the Foe',note:'Trajann leads three Allarus. Caladius shown on its oval base.',
  units:[
    {...led,name:'Trajann + 3 Allarus',points:leader.points+led.points,models:[...leader.models,...led.models]},
    allarus(1,2,180),allarus(3,3,300),
    squad('achillus','Achillus · Dreadspear','Contemptor-Achillus-Dreadnought',230,1,60,9),
    squad('telemon','Telemon · Augury Uplink','Telemon-Heavy-Dreadnought',330,1,100,10),
    caladius(true),
    squad('witchseekers','Witchseekers ×5','Witchseeker-Squad',60,5,32,7,7),
    ...[1,2].map(i=>squad('prosecutors-'+i,'Prosecutors '+i+' ×5','Prosecutor-Squad',50,5,32,7))
  ]
};
