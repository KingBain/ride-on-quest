import {neighbourhood,clearJunction} from './neighbourhoods.mjs';
import {feature} from './tour-features.mjs';
import {coast} from './island.mjs';
import {random,planBlock,buildBlock} from './facades/kit.mjs';
import {batch,architecture} from '../assets/landmark/architecture.mjs';
import {mountWildlife} from './wildlife.mjs';
import {mountVegetation} from './vegetation.mjs';
import {mountFurniture} from './furniture-view.mjs';
import {mountSigns} from './street-signs.mjs';
import {vessel} from './harbour.mjs';
import {mountWeather,seasons,tintSky} from './seasons.mjs';

const position=(p,d)=>({x:p.x+p.nx*d,z:p.z+p.nz*d,y:p.y,angle:p.angle});
const landmarks=['wheel','market','basilica','clock'];
// A continuous road section has a shared cross section at both ends. Positive
// offsets face inland when travelling clockwise, regardless of rider direction.
export function populateTile(tile,path){
  const items=tile.inland?neighbourhood(tile,path):shoreTile(tile,path);
  // Each road sample is about 5 m apart. Stagger the two verges so a
  // reflector passes every 15 m, independent of tile boundaries or FPS.
  for(let i=tile.from;i<tile.to;i++){
    const p=path.at(i);
    if(i%3 || p.margin<25)continue;
    const post=position(p,i%6===0?4.25:-4.25);
    if(items.props.some(q=>Math.hypot(post.x-q.x,post.z-q.z)<2))continue;
    items.props.push({...post,kind:'reflector'});
  }
  return clearJunction(tile,path,items);
}
function shoreTile(tile,path){
  const {from,to,kind,district,index}=tile,rng=random('tour-'+from);
  const urban=['city','quay','port'].includes(kind),wood=kind==='forest',green=wood||kind==='park';
  const houses=[],plants=[],props=[],boats=[],pools=[],flights=[],icons=[];
  const tree=(p,d,k)=>plants.push({...position(p,d),angle:rng()*6.28,size:.65+rng()*.62,
    kind:k||(wood&&rng()<.64?'pine':rng()<.32?'birch':'maple')});
  const fixture=(p,d,k,label)=>props.push({...position(p,d),kind:k,label,angle:p.angle+Math.PI/2});
  const bridge=index===1&&[2,7,14,22,25,27,29,36].includes(district);
  const mill=index===2&&[8,11,31].includes(district);
  const industry=kind==='port'&&index%4===1;
  const lookout=green&&index%7===3;
  const beacon=kind==='marina'&&index%6===2;
  const monument=(!district&&index<4)||bridge||mill||industry||lookout||beacon;
  if(bridge)icons.push({...position(tile.centre,-25),kind:'bridge'});
  if(mill)icons.push({...position(tile.centre,18),kind:'mill'});
  if(lookout)icons.push({...position(tile.centre,21),kind:'lookout'});
  if(beacon)icons.push({...position(tile.centre,-9),kind:'beacon'});
  if(industry)icons.push({...position(tile.centre,23),kind:index%8===1?'crane':'silos'});
  if(!district&&index<4)icons.push({...position(tile.centre,index===0?-11:24),kind:landmarks[index]});
  if(index%3===0){
    fixture(path.at(from+1),5.1,'plate','Quartier '+coast[district][2]);
    fixture(path.at(to-1),-5.1,'flag');
  }
  for(let i=from;i<to;i++){
    const j=i-from,p=path.at(i);
    if(j%7===2&&(!green||index%4===0))fixture(p,-4.8,'lamp');
    if(j===5)fixture(p,4.8,index%2?'sign':'hydrant');
    if(green&&j%2===0&&!monument)tree(p,11+rng()*3,'shrub');
    if(j===14&&urban)fixture(p,6.5,index%2?'patio':'ring');
    if(!monument&&j%2===0&&rng()<.73)tree(p,8+rng(),rng()<.23?'shrub':null);
    if(j%3===0&&!monument&&rng()<.72)tree(p,-8.5,green?'birch':rng()<.5?'rocks':'shrub');
    if(j%3===1&&!monument){
      if(rng()<(green?.09:urban?.96:.69)){
        houses.push({...position(p,14+rng()*(urban?1:5)),variant:Math.floor(rng()*6)+(urban?6:0)});
      }else{
        tree(p,16+rng()*4);
        tree(p,24+rng()*5);
      }
    }
    if(!monument&&j%2===1)tree(p,37+rng()*7);
    if(monument&&Math.abs(i-(from+to)/2)>4&&j%2===0)tree(p,15+rng()*12);
    if(j%5===2&&!bridge){
      if(green){
        for(let d=50;d<170;d+=12)tree(p,d+rng()*5);
      }else{
        houses.push({...position(p,52+rng()*4),variant:Math.floor(rng()*6),size:1.6});
        houses.push({...position(p,92+rng()*9),variant:6+Math.floor(rng()*6),size:urban?2.2:1.4});
      }
    }
  }
  const dock=['quay','marina','port'].includes(kind);
  if(!bridge&&!beacon&&(!monument||index!==0)&&rng()<(dock?.9:.25)){
    const type=kind==='port'&&rng()<.7?'cargo':rng()<.56?'sail':rng()<.6?'tug':'ferry';
    boats.push({...position(tile.centre,-12),kind:type});
  }
  if(index%2===0)pools.push({...position(path.at(from+4),-21),phase:rng()*6,rate:.22,count:4});
  if(index%3===0)flights.push({...position(tile.centre,-50),phase:rng()*6,rate:.14,r:48,count:7,y:tile.centre.y+18});
  return {houses,plants,props,boats,pools,flights,icons};
}

function surface(T,tile,path,season){
  const pos=[],col=[],indices=[],tone=new T.Color();
  const grass={spring:0x98bb61,summer:0x77a157,autumn:0xb4954e,winter:0xe2eaed}[season];
  const bank=['quay','port'].includes(tile.kind)?0xc9b291:grass;
  // [edge, height, colour of strip ending here]
  const urban=['arts','downtown','market','brick','industry'].includes(tile.kind);
  const verge=urban?0xb9aea0:grass;
  const left=tile.kind==='canal'?[[-320,0],[-44,0,grass],[-39,-1,0xb49268],[-14,-1,0x368197],[-12,0,0xb49268]]:
    [[-320,0],[-60,0,grass],[-34,0,verge],[-12,0,verge]];
  const bands=tile.inland?[...left,[-6,0,verge],[-3.85,0,0xd4c9b9],[-3.66,0,0xfff1ce],
    [-.09,0,0x596471],[.09,0,0xffbf55],[3.66,0,0x596471],[3.85,0,0xfff1ce],
    [6,0,0xd4c9b9],[12,0,verge],[34,0,verge],[60,0,grass],[320,0,grass]]:[[-340,-1],[-86,-1,0x31799a],[-35,-1,0x3588a2],[-15,-1,0x469fae],
    [-12,0,0xd8bf85],[-6,0,bank],[-3.8,0,0xd6c9af],[-3.6,0,0xfff1ce],
    [-.09,0,0x68787b],[.09,0,0xffca63],[3.6,0,0x68787b],[3.8,0,0xfff1ce],
    [6,0,0xd6c9af],[11,0,grass],[34,0,bank],[45,0,grass],[50,0,0x788183],[320,0,grass]];
  for(let i=tile.from;i<tile.to;i++){
    for(let j=1;j<bands.length;j++){
      const base=pos.length/3;
      tone.set(bands[j][2]).multiplyScalar(1+.045*Math.sin(i*12+j));
      // Alternate concrete slabs without adding pavement geometry.
      if(i%2 && [0xd4c9b9,0xd6c9af].includes(bands[j][2]))tone.multiplyScalar(.84);
      for(const p of [path.at(i),path.at(i+1)])for(const [d,h] of [bands[j-1],bands[j]]){
        // Taper shoulders at a branch and drop the outer verge below the
        // neighbouring road. Keep water on the shoreline side of the ring.
        const width=tile.inland?Math.min(Math.abs(d),4.1+p.margin*1.45)*Math.sign(d):d;
        const setback=Math.max(0,Math.abs(width)-3.7);
        const drop=(tile.inland||d>0)&&p.margin<500?setback*.016*Math.min(1,(500-p.margin)/100):0;
        pos.push(p.x+p.nx*width,p.y+h-drop,p.z+p.nz*width);col.push(tone.r,tone.g,tone.b);
      }
      indices.push(base,base+1,base+2,base+2,base+1,base+3);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);
  return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
}

function disposeGroup(group,shared){
  group.removeFromParent();
  group.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(!o.geometry||shared.has(o.geometry))return;
    o.geometry.dispose();
    o.material.map?.dispose();o.material.dispose();
  });
}

export function mountTour(T,parent,path,atlas,env){
  const scene=new T.Group();parent.add(scene);
  const weather=mountWeather(T,scene),cache=new Map(),shared=new Set();
  const texture=atlas.clone();
  texture.encoding=T.sRGBEncoding;texture.magFilter=T.NearestFilter;
  const walls=new T.MeshLambertMaterial({map:texture});
  const prototypes=Array.from({length:16},(_,i)=>{
    const [b]=planBlock('island-'+i,1);
    Object.assign(b,{x:-5,width:10,stairs:i%3===1,wall:['brick','limestone','ochre'][i%3],
      floors:i<6?1+i%2:3+i%4,shop:i>=6,roof:i>=6?'flat':b.roof});
    if(i===12||i===13)Object.assign(b,{stairs:true,wall:'brick',floors:2,shop:false,roof:'flat'});
    if(i>=14)Object.assign(b,{floors:i===14?10:8,wall:'limestone',roof:'flat',stairs:false});
    const geometry=buildBlock(T,[b],i<6);
    shared.add(geometry);
    return geometry;
  });
  function mount(tile){
    const group=new T.Group();scene.add(group);
    const layout=populateTile(tile,path);
    const ground=surface(T,tile,path,env.season);group.add(ground);
    const plants=mountVegetation(T,group,layout.plants);
    if(env.season!=='summer')plants.recolour(seasons[env.season].plants);
    const furniture=mountFurniture(T,group,layout.props);
    const signs=mountSigns(T,group,layout.props);
    const birds=mountWildlife(T,group,null,layout,(x,z)=>path.groundAt(x,z)-1);
    const pose=new T.Object3D();
    for(const variant of new Set(layout.houses.map(b=>b.variant))){
      const lots=layout.houses.filter(b=>b.variant===variant);
      const mesh=new T.InstancedMesh(prototypes[variant],walls,lots.length);
      mesh.frustumCulled=false;
      lots.forEach((b,i)=>{
        pose.position.set(b.x,b.y-.26,b.z);pose.rotation.y=b.angle;
        pose.scale.setScalar(b.size||1);pose.updateMatrix();
        mesh.setMatrixAt(i,pose.matrix);
      });
      group.add(mesh);
    }
    const extras=[];
    for(const b of layout.boats){
      const parts=batch(T),big=b.kind==='cargo',ferry=b.kind==='ferry';
      vessel(T,parts,()=>-1,[b.canal?12:big?56:26,0,b.kind,big?61:ferry?26:14,big?14:ferry?8:4,-1]);
      const mesh=parts.finish();mesh.rotation.y=b.angle+Math.PI/2;
      mesh.position.set(b.x,b.y,b.z);group.add(mesh);extras.push(mesh);
    }
    const icons=layout.icons.map(b=>{
      const icon=landmarks.includes(b.kind)?architecture(T,b.kind,false):feature(T,b.kind);
      icon.position.set(b.x,b.y,b.z);icon.rotation.y=b.angle+(b.kind==='wheel'?.15:0);
      icon.traverse(m=>{if(m.isMesh)extras.push(m);});
      group.add(icon);return icon;
    });
    return {group,update(x,z,night,time){
      const light=night?.24:1;
      ground.material.color.setScalar(light);
      signs?.material.color.setScalar(night?.65:1);
      for(const mesh of extras)mesh.material.color.setScalar(light);
      for(const icon of icons)icon.userData.spin?.(time);
      plants(x,z,night);furniture(x,z,night);birds(x,z,night,time);
    }};
  }
  let lastX=Infinity,lastZ=Infinity,season;
  function update(x,z,night,time){
    if(season!==env.season||Math.hypot(x-lastX,z-lastZ)>18){
      for(const [tile,item] of cache){
        if(season!==env.season||Math.hypot(tile.centre.x-x,tile.centre.z-z)>370){
          disposeGroup(item.group,shared);cache.delete(tile);
        }
      }
      for(const tile of path.tiles){
        if(!cache.has(tile)&&Math.hypot(tile.centre.x-x,tile.centre.z-z)<340)cache.set(tile,mount(tile));
      }
      lastX=x;lastZ=z;season=env.season;
    }
    for(const item of cache.values())item.update(x,z,night,time);
    weather(env.effect,time,night);
  }
  return {update,tintSky:sky=>tintSky(sky,env),dispose(){
    disposeGroup(scene,shared);cache.clear();
    for(const g of shared)g.dispose();
    texture.dispose();walls.dispose();
  }};
}
