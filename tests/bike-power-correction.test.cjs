const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const renderer = path.resolve(__dirname, '../ride-on-quest/play/renderer');
const protocol = require(path.join(renderer, 'trainer/protocol.js'));
const { UUID } = protocol;
function fixture() {
  let now = 100, selected;
  const channel = () => ({
    listeners: {},
    addEventListener(name, cb) { this.listeners[name] = cb; },
    removeEventListener(name) { delete this.listeners[name]; },
    startNotifications: async () => {},
    readValue: async () => new DataView(new ArrayBuffer(8)),
    send(bytes) { this.listeners.characteristicvaluechanged({target:{value:new DataView(Uint8Array.from(bytes).buffer)}}); },
  });
  const ibd = channel(), cpm = channel(), other = channel();
  function device(name, service, chars) {
    const gatt = {
      connected: true, connect: async () => gatt, disconnect() {},
      async getPrimaryService(id) {
        if (id !== service) throw Error('not supported');
        return { getCharacteristic: async id => chars[id] || other, getCharacteristics: async () => [] };
      },
    };
    return { name, gatt, addEventListener() {} };
  }
  const bike = device('IC4 test fixture', UUID.FTMS, {[UUID.IBD]:ibd});
  const meter = device('Power meter test fixture', UUID.CPS, {[UUID.CPM]:cpm});
  const window = {RQ:{protocol}};
  vm.runInNewContext(fs.readFileSync(path.join(renderer,'trainer/trainer.js'),'utf8'), {
    window, performance:{now:()=>now}, navigator:{bluetooth:{requestDevice:async()=>selected}},
    BluetoothUUID:{getService:x=>x}, setTimeout:()=>0, console,
  });
  return {
    trainer:window.RQ.trainer,
    async connectBike() { selected=bike; await window.RQ.trainer.connect(null,{readOnly:true}); },
    async connectMeter() { selected=meter; await window.RQ.trainer.connectPm(); },
    sample(w,cad=85) { ibd.send([0x44,0,0xc4,9,cad*2,0,w&255,w>>8]); },
    meter(w) { cpm.send([0,0,w&255,w>>8]); },
    advance(ms) { now+=ms; window.RQ.trainer.tick(now); },
  };
}
test('bike watts are corrected once, immediately, with cadence unchanged and reset at 100%', async () => {
  const f=fixture(), t=f.trainer, s=t.state;
  assert.equal(s.powerScale,100);
  await f.connectBike();
  assert.equal(s.src,'ble');
  f.sample(250);
  assert.deepEqual([s.rawPower,s.power,s.cad],[250,250,85]);
  assert.equal(t.setPowerScale(80),80);
  assert.deepEqual([s.rawPower,s.power,s.cad],[250,200,85]);
  f.sample(300);
  assert.deepEqual([s.rawPower,s.power,s.cad],[300,240,85]);
  t.setTargetPower(150);
  assert.equal(s.erg,150);
  t.setPowerScale(100);
  assert.deepEqual([s.rawPower,s.power,s.erg],[300,300,150]);
  t.setPowerScale(80);
  f.advance(3000);
  f.sample(250,0);
  assert.deepEqual([s.rawPower,s.power,s.cad],[0,0,0]);
  f.sample(250);
  f.advance(60000);
  assert.deepEqual([s.rawPower,s.power],[0,0]);
});
test('separate power meter and simulator are unaffected; invalid percentages are bounded', async () => {
  const f=fixture(), t=f.trainer, s=t.state;
  assert.equal(t.setPowerScale(NaN),100);
  assert.equal(t.setPowerScale(0),50);
  assert.equal(t.setPowerScale(200),150);
  t.setPowerScale(80);
  await f.connectBike();
  f.sample(250);
  await f.connectMeter();
  f.meter(180);
  assert.deepEqual([s.rawPower,s.power,s.cad],[180,180,85]);
  t.setPowerScale(60);
  assert.equal(s.power,180);
  t.startSim();
  Object.assign(s.sim,{power:150,cad:80});
  f.advance(100);
  assert.deepEqual([s.rawPower,s.power,s.cad],[150,150,80]);
});
