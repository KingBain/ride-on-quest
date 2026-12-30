import test from 'node:test';
import assert from 'node:assert/strict';
import RN from '../ride-on-quest/play/renderer/game/roadnet.js';
import RD from '../ride-on-quest/play/renderer/game/ride.js';
import area from '../ride-on-quest/play/renderer/game/area.js';
import {createIsland,ribbon,coast} from '../ride-on-quest/play/montreal/island.mjs';
import {populateTile} from '../ride-on-quest/play/montreal/tour-scene.mjs';

const {map,net}=createIsland(RN),[course]=map.courses,path=ribbon(net);
test('tour has a closed shoreline, usable terrain and continuous grades',()=>{
  assert.equal(net.roads.length,37);
  assert.ok(course.dist>117000&&course.dist<118000);
  assert.ok(course.maxGrade<=3);
  assert.equal(course.up,281);
  for(const r of net.roads){
    assert.equal(net.nodes[r.a].ends.length,2);
    assert.deepEqual(r.grid.at(-1),net.roads[(r.id+1)%net.roads.length].grid[0]);
    for(const [i,[row,col]] of r.grid.entries()){
      assert.ok(row>0&&row<map.island.rows&&col>0&&col<map.island.cols);
      const [lat,lon,h]=r.points[i];
      assert.equal(area.areaAt(map.island,lat,lon),'coast');
      if(i%10===0)assert.ok(Math.abs(path.groundAt(col*25,row*25)-h)<.01);
    }
  }
});
for(const side of ['left','right'])test('complete distance lap from every start '+side,()=>{
  for(const first of net.roads){
    const c={...course,start:first.a,end:first.a,roads:course.roads.slice(first.id).concat(course.roads.slice(0,first.id))};
    const plan=RN.coursePlan(net,c,side),start=RN.courseStart(net,c,side);
    const ride=RD.createRide({net,start,plan,minutes:Infinity,goal:c.dist});
    for(const leg of plan.seq){
      assert.equal(ride.road,leg.road);
      assert.equal(ride.dir,leg.dir);
      const left=ride.dir>0?net.roads[ride.road].len-ride.s:ride.s;
      RD.step(ride,(left+.01)/7,7);
    }
    assert.ok(ride.done&&ride.finishTime>7200);
    assert.equal(ride.road,start.road);
    assert.ok(Math.abs(ride.s-start.s)<.1);
  }
});
test('every shore tile has plants and fixtures and meets its neighbour',()=>{
  const totals={},features=new Set(),districts=new Set();
  for(const [i,tile] of path.tiles.entries()){
    const next=path.tiles[(i+1)%path.tiles.length];
    assert.equal(path.at(tile.to),path.at(next.from));
    const layout=populateTile(tile,path);
    assert.ok(layout.props.length&&layout.plants.length);
    for(const item of layout.icons)features.add(item.kind);
    if(layout.houses.length)districts.add(tile.district);
    for(const [name,items] of Object.entries(layout)){
      totals[name]=(totals[name]||0)+items.length;
      for(const p of items)assert.ok(Number.isFinite(p.x+p.y+p.z+p.angle));
    }
  }
  assert.equal(districts.size,coast.length);
  assert.equal(features.size,10);
  assert.ok(totals.houses>9000&&totals.plants>40000&&totals.flights>300);
  console.log(path.tiles.length,totals);
});
