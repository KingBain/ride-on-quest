import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import RN from '../ride-on-quest/play/renderer/game/roadnet.js';
import {createIsland,ribbon} from '../ride-on-quest/play/montreal/island.mjs';
import {populateTile} from '../ride-on-quest/play/montreal/tour-scene.mjs';
import {compare} from '../tools/ride-physics.cjs';

test('speed lens respects reduced motion, caps descents and eases consistently',()=>{
  const window={RQ:{}};
  vm.runInNewContext(readFileSync(new URL('../ride-on-quest/play/renderer/ui/view3d.js',import.meta.url),'utf8'),{window});
  const {nextRideFov}=window.RQ.view3d;
  for(const [kph,fov] of [[0,60],[10,65],[20,70],[30,75],[40,80],[60,85],[100,85]]){
    assert.equal(nextRideFov(65,kph/3.6,0,true,true),fov);
    assert.equal(nextRideFov(65,kph/3.6,.1,false,false),65);
  }
  const step=(f,dt)=>nextRideFov(f,20,dt,false,true);
  const halfway=step(60,.5);
  assert.ok(halfway>60 && halfway<85);
  assert.ok(Math.abs(step(halfway,.5)-step(60,1))<1e-9);
});

test('reflectors clear pavement across the ring and all inland roads',()=>{
  const {net}=createIsland(RN),path=ribbon(net),roads=new Set();
  for(const tile of path.tiles){
    const {props}=populateTile(tile,path);
    for(const post of props.filter(p=>p.kind==='reflector')){
      roads.add(tile.district);
      assert.ok(path.nearest(post.x,post.z).distance>4);
      assert.ok(props.every(q=>q===post||Math.hypot(q.x-post.x,q.z-post.z)>=2));
    }
  }
  assert.equal(roads.size,net.roads.length);
});

test('compare game physics independently of trainer speed and flag gaps',()=>{
  const sample=(ms,grade=0)=>[ms,'ev','ridePhysics',JSON.stringify({kph:10,grade,watts:16.7,cadence:80})];
  const rows=compare({rows:[
    [0,'ibd','4400f40ba0001500'],sample(0),sample(1000),sample(2000,.05),
    [4000,'ibd','04009808a000'],sample(4000),sample(5000)
  ]},85);
  assert.equal(rows[1].bikeKph,30.6);
  assert.equal(rows[1].rawW,21);
  assert.equal(rows[1].predictedKph,10);
  assert.ok(rows[2].predictedKph<10);
  assert.equal(rows[3].bikeKph,22);
  assert.equal(rows[3].rawW,null);
  assert.equal(rows[4].predictedKph,null);
  assert.throws(()=>compare({rows:[]},0));
});
