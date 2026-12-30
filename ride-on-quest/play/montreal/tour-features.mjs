import {batch} from '../assets/landmark/architecture.mjs';

// Original scenery in local metres. X follows the path, negative Z faces water.
export function feature(T,kind){
  const {box,drum,part,finish}=batch(T);
  const steel=0x376962,stone=0xc5b8a1,white=0xffefd2,red=0xc04e32,iron=0x324354;
  if(kind==='cross'){
    for(const side of [-1,1]){
      box(white,.34,32,.42,side*1.3,15,0);
      box(white,16,.34,.42,0,23+side*1.3,0);
    }
    for(let j=0;j<12;j++)box(steel,.24,3.7,.35,0,j*2.6,0,j%2?.785:-.785);
    box(stone,6,3,5,0,.5,0);
  }else if(kind==='stadium'||kind==='arena'){
    const big=kind==='stadium',radius=big?33:17;
    drum(stone,radius,radius*.84,12,5,32);
    drum(iron,radius*.99,radius,3,11,32);
    drum(white,radius*.67,radius*1.03,8,16,32);
    drum(steel,radius*.55,radius*.55,.8,20,32);
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18;
      box(white,1.1,16,1.8,radius*Math.cos(a),7,radius*Math.sin(a),0,-a);
    }
    if(big){
      box(white,9,76,10,23,34,5,.38);
      box(iron,12,4,12,10,69,5,.12);
      for(let i=0;i<6;i++){
        const dx=12+4*i;
        box(stone,.28,Math.hypot(dx,47),.26,10-dx/2,44,5-i*2,-Math.atan2(dx,47));
      }
    }
  }else if(kind==='stage'){
    box(iron,30,16,13,0,7,0);
    box(0x962d54,24,10,1,0,7,-6.6);
    for(let i=-6;i<=6;i++)box(i%2?0xf1ac35:0x3eb2c8,1,5+3*Math.sin(i),1,i*1.6,7,-7.3);
    box(white,31,1,16,0,15,-2);
  }else if(kind==='stalls'){
    for(let i=-2;i<=2;i++){
      const x=i*6;
      box(0x95543c,5,1.8,4,x,.45,0);
      for(const side of [-1,1])box(iron,.14,4,.14,x+side*2.3,1.8,0);
      for(let j=-2;j<=2;j++){
        box(j%2?white:i%2?red:steel,1.1,.4,5,x+j*1.1,3.7,0);
        box(j%2?0xf2b334:0x71a344,.86,.6,2,x+j,1.6,0);
      }
    }
  }else if(kind==='gazebo'){
    drum(stone,6,6,1,.1,8);
    for(let i=0;i<8;i++)box(white,.3,5,.3,5*Math.cos(i*.785),3,5*Math.sin(i*.785));
    drum(steel,.2,7,4,7,8);
  }else if(kind==='bridge'){
    box(iron,12,2,330,0,19,-95);
    for(const z of [-212,-140,-68,4,56]){
      for(const x of [-5,5]){
        box(stone,3,25,4,x,9,z);
        box(steel,1.5,13,1.5,x,26,z);
      }
      box(steel,12,1.6,2,0,32,z);
    }
    for(const x of [-5,5]){
      box(steel,1,1.2,330,x,32,-95);
      for(let i=0;i<33;i++){
        const beam=new T.BoxGeometry(.83,15.8,.83);
        beam.rotateX((i%2?1:-1)*.69);
        part(beam,steel,x,26,65-10*i);
      }
    }
  }else if(kind==='silos'){
    for(let i=-2;i<=2;i++)drum(stone,4,4,26,12,12,8*i,0);
    box(iron,41,3,5,0,26,0);
    box(white,9,32,8,-14,15,-2);
    box(red,9.5,1,9,-14,31,-2);
  }else if(kind==='mill'){
    drum(stone,3.4,4.8,12,5);
    drum(red,0,4.6,6,14);
    box(iron,1.5,3,.4,0,1.4,-4.4);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+.6;
      box(white,1.2,7,.3,-4*Math.sin(a),10+4*Math.cos(a),-5,a);
      box(iron,.23,8,.35,-4*Math.sin(a),10+4*Math.cos(a),-5.15,a);
    }
  }else if(kind==='beacon'){
    for(let j=0;j<5;j++)drum(j%2?red:white,2.7-j*.27,2.97-j*.27,3,1+j*3);
    drum(iron,2.4,2.4,.55,14.6);
    drum(0xffc855,1.5,1.5,2.4,16);
    drum(red,0,2.35,2,18);
  }else if(kind==='crane'){
    for(const x of [-4,4])box(red,1.2,25,2,x,11,0,x*.055);
    box(iron,12,2,5,0,22,0);
    box(red,39,1.6,2,5,25,0,.18);
    box(white,4,3,4,-4,24,0);
    for(const x of [18,22])box(iron,.12,13,.12,x,21,0);
    box(0xd69028,8,3,3,20,14,0);
  }else if(kind==='lookout'){
    for(const x of [-3,3])for(const z of [-3,3])box(0x714635,.5,10,.5,x,4,z);
    for(const y of [4,8])box(0xad7342,7,.5,7,0,y,0);
    drum(steel,0,6,3,11,4);
    for(let i=0;i<18;i++)box(stone,2,.25,.45,0,i*.45,-4+i*.43);
  }
  return finish();
}
