// Control points in the rotated 30 px/km concept map. Reuse the original
// perimeter nodes exactly so side roads are real choices in both directions.
const hubs={
  A:[860,655,'Marché Atwater'],D:[958,602,'Centre-ville'],Q:[1014,571,'Place des Arts'],
  M:[904,534,'Mont Royal'],O:[879,464,'Outremont'],J:[994,431,'Marché Jean-Talon'],
  T:[1028,504,'Plateau'],R:[1117,437,'Rosemont'],S:[1190,464,'Stade olympique'],
  E:[1245,367,'Anjou'],W:[398,353,'Dollard-des-Ormeaux'],L:[695,456,'Saint-Laurent']
};
export const corridors=[
  ['canal','Canal de Lachine',[7,'A',0],['canal','canal']],
  ['arts','Quartier des spectacles',[2,'A','D','Q',36],['brick','downtown','arts','arts']],
  ['mountain','La montagne',['D','M','O',24],['mountain','mountain','garden']],
  ['main','La Main',[0,'Q','T','J',25],['downtown','brick','market','garden']],
  ['stadium','Marché au Stade',['O','J','R','S',35],['market','market','olympic','olympic']],
  ['plateau','Les escaliers du Plateau',['M','T','R',26],['garden','brick','brick']],
  ['quays','Les quais de l’Est',['S','E',32],['olympic','industry']],
  ['rivers','Les deux rivières',[27,'E',34],['woodland','garden']],
  ['west','Traversée de l’Ouest',[11,'W',20],['village','woodland']],
  ['parks','Des parcs au cœur de l’île',[17,'W',9,'L','O'],['woodland','village','industry','garden']]
];
const id=k=>typeof k==='number'?'shore-'+k:'hub-'+k;
const grid=(x,y)=>[(-.6*(x-610)+.8*(y+510))/.75,(.8*(x-610)+.6*(y+510))/.75];
const [mr,mc]=grid(...hubs.M);
export function relief(r,c){
  return 180*Math.exp(-(((c-mc)/93)**2+((r-mr)/93)**2));
}

export function addCrossings(nodes,places,edges,sample,base){
  for(const [key,[x,y,name]] of Object.entries(hubs))nodes[id(key)]=places[name]=grid(x,y);
  const names=new Map(Object.entries(places).map(([name,p])=>[p,name]));
  return corridors.map(([slug,name,stops,kinds],route)=>{
    const roads=[];
    for(const [i,kind] of kinds.entries()){
      const a=id(stops[i]),b=id(stops[i+1]),u=nodes[a],v=nodes[b];
      const dr=v[0]-u[0],dc=v[1]-u[1],span=Math.hypot(dr,dc);
      const steps=Math.ceil(span*25/10);
      const pts=Array.from({length:steps+1},(_,j)=>{
        if(!j)return u;
        if(j===steps)return v;
        const t=j/steps;
        const bend=Math.sin(t*Math.PI)**2*Math.sin(t*span*.14+route)*
          (kind==='mountain'?4:kind==='woodland'?2.6:kind==='canal'?.4:1.1);
        return [u[0]+dr*t+dc*bend/span,u[1]+dc*t-dr*bend/span];
      });
      const profileCm=sample(pts,(x,z,t)=>{
        // Ease the mountain into the original coast profile at shore junctions.
        const weight=Math.min(1,a.startsWith('shore')?t*4:1,b.startsWith('shore')?(1-t)*4:1);
        return base(x,z)+Math.round(100*weight*relief(z/25,x/25));
      });
      const key=slug+'-'+i;
      roads.push(key);
      edges.push({id:key,name:name+' · '+names.get(v),a,b,pts,profileCm,kind,route});
    }
    const labels=stops.map(k=>names.get(nodes[id(k)]));
    return {id:slug,name,level:'Montréal',desc:labels.join(' · '),labels,
      start:id(stops[0]),end:id(stops.at(-1)),loop:false,roads,directions:roads.map(()=>1)};
  });
}
