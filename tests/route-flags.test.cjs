const test = require('node:test');
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync('ride-on-quest/play/renderer/ui/montreal-menu.js','utf8');

test('atlas pins follow the selected start and direction on a loop and an open road', () => {
  const nodes = [[1152,864],[1152,1164],[1452,1164],[1452,864]];
  const roads = nodes.map((point,a)=>({a,grid:[point,nodes[(a+1)%4]]}));
  const net = {roads,byName:new Map(roads.map((_,i)=>[String(i),i]))};
  const loop = {loop:true,roads:['0','1','2','3']};
  const road = {roads:['0'],start:0,end:1,labels:['A','B']};
  const pins = [], angles = [];
  const context = new Proxy({
    fillRect(x,y,w,h) {
      if (w===3 && h===3 && this.fillStyle==='#fff') pins.push([x+1,y+1]);
    },
    rotate(angle) { angles.push(angle); }
  },{get:(obj,key)=>obj[key] ?? (()=>{})});
  const atlas = new Function('RQ','Image',source.slice(source.indexOf('function drawAtlas'),source.lastIndexOf('})(window.RQ)'))+';return drawAtlas')(
    {mapData:{roads:{nodes}},cyclists:{names:{}}},class {});
  const paint = atlas({getContext:()=>context,setAttribute(){}},net,[loop,road],true);
  function render(course,side) {
    pins.length = angles.length = 0;
    paint(course,side,roads[1]);
    return pins.slice();
  }
  // Finish is painted first. The second district starts at (197.5,141.25).
  assert.deepEqual(render(loop,'right'),[[185,132],[188,154]]);
  assert.deepEqual(render(loop,'left'),[[188,154],[185,132]]);
  assert.deepEqual(render(road,'right'),[[198,141],[153,108]]);
  const forward = angles[0];
  assert.deepEqual(render(road,'left'),[[153,108],[198,141]]);
  assert.ok(Math.cos(angles[0]-forward)<-.99);
});
