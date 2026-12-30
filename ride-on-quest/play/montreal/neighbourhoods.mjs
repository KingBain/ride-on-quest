import {random} from './facades/kit.mjs';
import {corridors} from './crossings.mjs';

// A local setback is measured from the road centre, with the front of each
// facade facing the rider. The opposite bank turns through half a revolution.
function place(p,d,kind){
  return {x:p.x+p.nx*d,y:p.y,z:p.z+p.nz*d,angle:p.angle+(d<0?Math.PI:0),kind};
}
export function neighbourhood(t,path){
  const {kind,from,to,index,count,route}=t;
  const rng=random(t.name+'-'+index),pick=a=>a[Math.floor(rng()*a.length)];
  const houses=[],plants=[],props=[],boats=[],pools=[],flights=[],icons=[];
  const forest=kind==='mountain'||kind==='woodland',garden=kind==='garden',canal=kind==='canal';
  const downtown=kind==='arts'||kind==='downtown',industry=kind==='industry';
  const local=kind==='village'||garden;
  const tree=(p,d,species)=>plants.push({...place(p,d,species||pick(forest?['pine','maple','pine','birch']:['maple','birch','maple'])),angle:rng()*6.28,size:.72+rng()*.56});
  const prop=(p,d,k,label)=>props.push({...place(p,d,k),angle:p.angle+Math.PI/2,label});
  // Leave a low, planted promenade on both approaches to the major icons.
  const plaza=index>=count-3&&['Mont Royal','Stade olympique','Marché Atwater'].some(n=>t.name.endsWith(n));
  let special;
  if(t.name.endsWith('Mont Royal')&&index===count-2)special='cross';
  else if(t.name.endsWith('Stade olympique')&&index===count-2)special='stadium';
  else if(t.name.endsWith('Marché Atwater')&&index===count-2)special='market';
  else if(plaza)special=null;
  else if(kind==='market'&&index%3===1)special='stalls';
  else if(kind==='arts'&&index%3===0)special='stage';
  else if(forest&&index%6===2)special='lookout';
  else if(industry&&index%3===1)special=pick(['crane','silos']);
  else if(kind==='olympic'&&index%5===3)special='arena';
  else if(canal&&index%5===1)special='silos';
  else if(garden&&index%4===1)special='gazebo';
  if(special)icons.push(place(t.centre,special==='stadium'?45:special==='market'?36:23,special));
  for(let i=from;i<to;i++){
    const j=i-from,p=path.at(i),mid=Math.abs(i-(from+to)/2);
    if(j===4&&index%2===0)prop(p,5.3,'plate','R'+(route+1)+' '+corridors[route][1]);
    if(j===9)prop(p,-5,'sign');
    if(j%8===2)prop(p,5,'lamp');
    if(j===15)prop(p,-5.4,index%3===0?'flag':local||forest?'ring':'hydrant');
    if(j===7&&!forest&&!garden&&!industry)prop(p,7.3,'patio');
    for(const side of [-1,1]){
      if(plaza&&side===1){
        if(j%3===0)tree(p,9,'shrub');
        if(j%5===2)tree(p,92,'maple');
        if(j===7)prop(p,6,'ring');
        continue;
      }
      if(j%3===0)tree(p,side*(8.6+rng()),rng()<.28?'shrub':null);
      if(canal&&side<0){
        if(j%4===2)tree(p,-10.8,'rocks');
        if(j%4===1)houses.push({...place(p,-54),variant:pick([6,7,10]),size:1.38});
        continue;
      }
      const reserved=special&&side===1&&(mid<6||special==='stadium'||special==='market');
      if(forest){
        if(!reserved&&j%2===0)tree(p,side*(14+rng()*3));
        if(!reserved&&j%3===1)tree(p,side*(21+rng()*5),pick(['shrub','rocks','birch']));
        if(j%3===0)for(let k=0;k<6;k++)tree(p,side*(34+k*13+rng()*7));
        continue;
      }
      if(!reserved&&j%3===1){
        if(rng()<(garden?.52:local?.8:.96)){
          const variant=kind==='brick'?pick([7,10,12,13]):local?pick([0,1,2,3,4,5]):
            downtown?pick([8,9,10,11,14,15]):pick([2,4,6,7,9]);
          houses.push({...place(p,side*(local?16+rng()*4:13)),variant});
        }else{
          tree(p,side*17);tree(p,side*24);
        }
      }
      if(j%3===0&&!reserved)tree(p,side*31);
      if(j%5===2&&(!reserved||special!=='stadium')){
        houses.push({...place(p,side*52),variant:local?pick([0,2,3]):pick([6,9,10,11]),size:1.52});
        if(downtown||industry)houses.push({...place(p,side*97),variant:downtown?14:8,size:2});
        else tree(p,side*76);
      }
    }
  }
  if(canal&&index>0&&index<count-1){
    if(index%3===1)boats.push({...place(t.centre,-12,'tug'),angle:t.centre.angle,canal:true});
    if(index%2===0)pools.push({...place(t.centre,-22),phase:rng()*6,rate:.22,count:4});
  }
  if(index%3===1)flights.push({...place(t.centre,0),phase:rng()*6,rate:.15,r:44,count:6,y:t.centre.y+(downtown?65:31)});
  return {houses,plants,props,boats,pools,flights,icons};
}

// Cull obstacles beside intersecting roads, including the existing ring's
// inland lots. Larger setbacks account for building depth and orientation.
export function clearJunction(tile,path,items){
  if(tile.centre.margin>440)return items;
  const keep=(p,r)=>path.nearest(p.x,p.z,tile.district).distance>r;
  items.houses=items.houses.filter(p=>keep(p,7+15*(p.size||1)));
  items.plants=items.plants.filter(p=>keep(p,8));
  items.props=items.props.filter(p=>keep(p,6));
  items.icons=items.icons.filter(p=>keep(p,p.kind==='stadium'?49:32));
  return items;
}
