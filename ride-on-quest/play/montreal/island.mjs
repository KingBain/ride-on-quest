import {addCrossings,relief} from './crossings.mjs';
// Authored game coordinates (west longitude, north latitude, district, land use).
// The rounded shoreline and rolling elevations are fictional, not GPS directions.
export const coast=[
  [73.55,45.506,'Vieux-Port','quay'],
  [73.548,45.492,'Pointe-Saint-Charles','port'],
  [73.559,45.472,'Verdun','city'],
  [73.573,45.451,'Promenade de Verdun','park'],
  [73.59,45.431,'Rapides de Lachine','park'],
  [73.632,45.416,'LaSalle','village'],
  [73.666,45.427,'Parc des Rapides','park'],
  [73.681,45.443,'Canal de Lachine','quay'],
  [73.711,45.436,'Lachine','village'],
  [73.749,45.438,'Dorval','marina'],
  [73.79,45.429,'Lac Saint-Louis','village'],
  [73.827,45.428,'Pointe-Claire','marina'],
  [73.86,45.422,'Beaconsfield','village'],
  [73.904,45.41,'Baie-D’Urfé','park'],
  [73.95,45.402,'Sainte-Anne-de-Bellevue','marina'],
  [73.971,45.423,'Senneville','forest'],
  [73.961,45.45,'Anse à l’Orme','forest'],
  [73.922,45.467,'Cap-Saint-Jacques','park'],
  [73.89,45.477,'Pierrefonds','village'],
  [73.853,45.497,'Sainte-Geneviève','marina'],
  [73.807,45.504,'Roxboro','park'],
  [73.772,45.519,'Bois-de-Liesse','forest'],
  [73.734,45.529,'Cartierville','city'],
  [73.69,45.542,'Parc de la Merci','park'],
  [73.655,45.556,'Ahuntsic','city'],
  [73.634,45.58,'Sault-au-Récollet','village'],
  [73.616,45.61,'Montréal-Nord','city'],
  [73.583,45.64,'Rivière-des-Prairies','village'],
  [73.546,45.674,'Pointe-aux-Prairies','forest'],
  [73.51,45.694,'Bout-de-l’Île','park'],
  [73.481,45.699,'Pointe de l’Est','park'],
  [73.478,45.675,'Pointe-aux-Trembles','village'],
  [73.49,45.64,'Montréal-Est','port'],
  [73.505,45.608,'Mercier','city'],
  [73.513,45.58,'Promenade Bellerive','park'],
  [73.53,45.55,'Hochelaga','port'],
  [73.542,45.527,'Pont Jacques-Cartier','city']
];
const cell=25,cols=1681,rows=1441;
const bounds={cell,cols,rows,vScale:1,lon0:-73.99,lat0:45.71,
  lon1:-73.99+42000/78000,lat1:45.71-36000/111200};
const knots=coast.map(([w,n])=>[(bounds.lat0-n)*111200/cell,(-w-bounds.lon0)*78000/cell]);
const wrap=i=>(i+knots.length)%knots.length;
function curve(i,t){
  const [a,b,c,d]=[-1,0,1,2].map(j=>knots[wrap(i+j)]);
  // Shallow bends break up long straight stretches without kinks at district boundaries.
  const dr=c[0]-b[0],dc=c[1]-b[1],span=Math.hypot(dr,dc);
  const bend=Math.sin(Math.PI*t)**2*Math.sin(t*span*cell/144+i)*.83;
  return b.map((v,k)=>v+bend*(k?-dr:dc)/span+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k]))));
}
const height=(x,z)=>Math.round(2400+330*Math.sin(x/570)+260*Math.sin(z/360)+110*Math.sin((x+z)/165));
function sample(pts,elevation){
    const offsets=[0];
    for(let j=1;j<pts.length;j++)offsets.push(offsets[j-1]+cell*Math.hypot(...pts[j].map((v,k)=>v-pts[j-1][k])));
    const len=offsets.at(-1),n=Math.round(len/5);
    let seg=1;
    return Array.from({length:n+1},(_,j)=>{
      const distance=len*(j/n);
      while(offsets[seg]<distance)seg++;
      const t=(distance-offsets[seg-1])/(offsets[seg]-offsets[seg-1]);
      const [r,c]=pts[seg-1].map((v,k)=>v+(pts[seg][k]-v)*t);
      return elevation(c*cell,r*cell,j/n);
    });
}
export function createIsland(RN){
  const nodes={},places={},edges=[],profile={scale:1,spacingMetres:5,verticalDatum:'EPSG:5713'};
  for(const [i,[,,name]] of coast.entries()){
    const a='shore-'+i,b='shore-'+wrap(i+1);
    nodes[a]=places[name]=knots[i];
    const pts=Array.from({length:320},(_,j)=>curve(i,j/320));
    pts.push(knots[wrap(i+1)]);
    const profileCm=sample(pts,height);
    edges.push({id:'coast-'+i,name,a,b,pts,profileCm});
  }
  // Rasterise the closed curve for the area classifier and overview. Use
  // byte heights off-road and retain centimetres on the actual ride.
  const cuts=Array.from({length:rows},()=>[]);
  for(const {pts} of edges)for(let j=1;j<pts.length;j++){
    const [r,c]=pts[j-1],[s,d]=pts[j];
    for(let y=Math.ceil(Math.min(r,s));y<Math.max(r,s);y++)cuts[y].push(c+(d-c)*(y-r)/(s-r));
  }
  const elev=cuts.map((line,r)=>{
    const row=new Uint8Array(cols);
    line.sort((a,b)=>a-b);
    for(let i=0;i<line.length;i+=2)for(let c=Math.ceil(line[i]);c<line[i+1];c++){
      const mountain=relief(r,c);
      row[c]=Math.round(height(c*cell,r*cell)/100+mountain);
    }
    return row;
  });
  const island={...bounds,elev};
  const routes=addCrossings(nodes,places,edges,sample,height);
  const roads={nodes,edges,profile},net=RN.build(roads,island,places);
  const labels=new Map(Object.entries(places).map(([name,p])=>[p,name]));
  net.roads.forEach((r,i)=>{
    r.kind=edges[i].kind;r.route=edges[i].route;
    r.toward={a:labels.get(nodes[r.a]),b:labels.get(nodes[r.b])};
  });
  const course={id:'tour',name:'Tour de l’île',level:'Montréal',desc:'Vieux-Port · Ouest · Rivière des Prairies · Est',
    start:'shore-0',end:'shore-0',loop:true,cw:true,roads:edges.slice(0,coast.length).map(e=>e.id),directions:coast.map(()=>1)};
  const courses=[course,...routes];
  for(const c of courses){
    const legs=c.roads.map(k=>net.roads[net.byName.get(k)]);
    c.dist=legs.reduce((s,r)=>s+r.len,0);
    c.up=Math.round(legs.reduce((s,r)=>s+r.up,0));
    c.down=Math.round(legs.reduce((s,r)=>s+r.down,0));
    c.maxGrade=Math.max(...legs.map(r=>r.maxGrade));
  }
  const map={worldId:'montreal',revision:'tour-'+net.version,island,places,roads,courses,
    roles:{default:course.id},trialStarts:[],features:{},landmarks:[]};
  return {map,net};
}

// Share the trainer's five-metre samples with the mesh and camera. Every tile
// includes its neighbour's first cross-section, including across the lap seam.
export function ribbon(net){
  const points=[],tiles=[],bins=new Map();
  const key=(x,z)=>Math.floor(x/128)+512*Math.floor(z/128);
  for(const road of net.roads){
    const start=points.length,n=road.grid.length-1,count=Math.ceil(n/24);
    for(let j=0;j<=n;j++){
      const [r,c]=road.grid[j],x=c*cell,z=r*cell,k=key(x,z);
      if(j<n){
        if(!bins.has(k))bins.set(k,[]);
        bins.get(k).push(points.length);
      }
      const [r0,c0]=road.grid[Math.max(0,j-1)],[r1,c1]=road.grid[Math.min(n,j+1)];
      const angle=Math.atan2(r0-r1,c1-c0);
      points.push({x,z,y:road.points[j][2],angle,nx:Math.sin(angle),nz:Math.cos(angle),
        road:road.id,margin:Math.min(j,n-j)*5});
    }
    for(let j=0;j<count;j++){
      const from=start+Math.round(j*n/count),to=start+Math.round((j+1)*n/count);
      tiles.push({from,to,centre:points[(from+to)>>1],district:road.id,index:j,count,
        kind:road.kind||coast[road.id][3],inland:!!road.kind,route:road.route,name:road.name});
    }
  }
  const at=i=>points[i];
  // Keep a continuous cross-section on the ring. Inland branches have their
  // own normal at each end and never make a strip to the next unrelated road.
  const ring=tiles.filter(t=>!t.inland);
  for(const [i,tile] of ring.entries()){
    if(tile.index!==0)continue;
    const prev=at(ring[(i+ring.length-1)%ring.length].to),p=at(tile.from);
    const angle=Math.atan2(prev.nx+p.nx,prev.nz+p.nz);
    for(const q of [prev,p])Object.assign(q,{angle,nx:Math.sin(angle),nz:Math.cos(angle)});
  }
  function nearest(x,z,exclude=-1){
    let best=Infinity,y=0;
    for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++){
      for(const i of bins.get(key(x,z)+512*r+c)||[]){
        const a=at(i),b=at(i+1),dx=b.x-a.x,dz=b.z-a.z;
        if(a.road===exclude)continue;
        const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));
        const d=(x-a.x-t*dx)**2+(z-a.z-t*dz)**2;
        if(d<best){best=d;y=a.y+t*(b.y-a.y);}
      }
    }
    return {y,distance:Math.sqrt(best)};
  }
  return {tiles,at,nearest,groundAt:(x,z)=>nearest(x,z).y};
}
