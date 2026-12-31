import test from 'node:test';
import assert from 'node:assert/strict';
import RN from '../ride-on-quest/play/renderer/game/roadnet.js';
import RD from '../ride-on-quest/play/renderer/game/ride.js';
import area from '../ride-on-quest/play/renderer/game/area.js';
import {createIsland,ribbon,coast} from '../ride-on-quest/play/montreal/island.mjs';
import {populateTile} from '../ride-on-quest/play/montreal/tour-scene.mjs';

const {map,net}=createIsland(RN),[course]=map.courses,path=ribbon(net);
test('tour has a closed shoreline, usable terrain and continuous grades',()=>{
  assert.equal(course.roads.length,37);
  assert.ok(course.dist>117000&&course.dist<118000);
  assert.ok(course.maxGrade<=3);
  assert.equal(course.up,281);
  for(const r of net.roads.slice(0,coast.length)){
    assert.ok(net.nodes[r.a].ends.length>=2);
    assert.deepEqual(r.grid.at(-1),net.roads[(r.id+1)%coast.length].grid[0]);
    for(const [i,[row,col]] of r.grid.entries()){
      assert.ok(row>0&&row<map.island.rows&&col>0&&col<map.island.cols);
      const [lat,lon,h]=r.points[i];
      assert.equal(area.areaAt(map.island,lat,lon),'coast');
      if(i%10===0)assert.ok(Math.abs(path.groundAt(col*25,row*25)-h)<.01);
    }
  }
});
for(const side of ['left','right'])test('complete distance lap from every start '+side,()=>{
  for(const first of net.roads.slice(0,coast.length)){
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
  const ring=path.tiles.filter(t=>!t.inland);
  for(const [i,tile] of ring.entries()){
    const next=ring[(i+1)%ring.length];
    for(const k of ['x','y','z','angle'])assert.equal(path.at(tile.to)[k],path.at(next.from)[k]);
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
  console.log(ring.length,totals);
});

test('ten inland routes form a connected network with navigable junctions',()=>{
  assert.equal(map.courses.length,11);
  const visited=new Set(),queue=[course.start];
  while(queue.length){
    const node=queue.pop();
    if(visited.has(node))continue;
    visited.add(node);
    for(const e of net.nodes[node].ends){
      const r=net.roads[e.road];queue.push(r.a,r.b);
    }
  }
  assert.equal(visited.size,Object.keys(net.nodes).length);
  assert.equal(new Set(map.courses.flatMap(c=>c.roads)).size,net.roads.length);
  for(const c of map.courses.slice(1)){
    assert.ok(c.maxGrade<9&&c.dist>8000);
    for(const node of [c.start,c.end])assert.ok(net.nodes[node].ends.length>=3);
    for(const side of ['left','right']){
      const plan=RN.coursePlan(net,c,side),start=RN.courseStart(net,c,side);
      const ride=RD.createRide({net,start,plan,minutes:Infinity,goal:c.dist});
      for(const leg of plan.seq){
        assert.equal(ride.road,leg.road);
        assert.equal(ride.dir,leg.dir);
        const r=net.roads[leg.road];
        RD.step(ride,((ride.dir>0?r.len-ride.s:ride.s)+.01)/7,7);
      }
      assert.ok(ride.done);
      const r=net.roads[ride.road];
      assert.equal(ride.dir>0?r.a:r.b,side==='right'?c.end:c.start);
    }
  }
});
test('corridor coverage and turn clearances',()=>{
  const totals={},seen=new Set();
  for(const t of path.tiles.filter(t=>t.inland)){
    const layout=populateTile(t,path);
    const count=totals[t.route]??={houses:0,plants:0,props:0,flights:0,icons:0};
    for(const k of Object.keys(count))count[k]+=layout[k].length;
    assert.ok(layout.plants.length&&layout.props.length);
    for(const o of layout.icons)seen.add(o.kind);
    for(const p of [...layout.houses,...layout.props,...layout.plants,...layout.icons]){
      assert.ok(Number.isFinite(p.x+p.y+p.z+p.angle));
      if(t.centre.margin<440)assert.ok(path.nearest(p.x,p.z,t.district).distance>5);
    }
    for(let i=t.from;i<t.to;i+=5){
      const p=path.at(i);assert.ok(Math.abs(path.groundAt(p.x,p.z)-p.y)<.001);
    }
  }
  assert.equal(Object.keys(totals).length,10);
  for(const counts of Object.values(totals)){
    assert.ok(counts.houses>450&&counts.plants>2000&&counts.props>350&&counts.flights&&counts.icons);
  }
  for(const kind of ['cross','stadium','stage','stalls','market'])assert.ok(seen.has(kind));
});
