const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const dir = __dirname + '/../ride-on-quest/play/renderer/trainer/';
const { physStep, stoppedSeconds } = require(dir + 'phys.js');
const protocol = require(dir + 'protocol.js');

test('bounded sprint start and consistent frame subdivision', () => {
  const start = physStep(0, 900, 0, 85, .5);
  assert.ok(start > 0 && start <= 1);
  let v = 0;
  for (let i = 0; i < 10; i++) v = physStep(v, 900, 0, 85, .05);
  assert.equal(v, start);
});

test('150 W steady speed follows road grade and rider mass', () => {
  const speed = (grade, mass = 85) => physStep(0, 150, grade, mass, 240) * 3.6;
  assert.ok(speed(0) > 28 && speed(0) < 30);
  assert.ok(speed(.05) > 10 && speed(.05) < 12);
  assert.ok(speed(.05, 100) < speed(.05));
  assert.ok(speed(-.05) > speed(0));
});

test('zero watts keeps rolling until stationary, including downhill starts', () => {
  const flat = physStep(8, 0, 0, 85, 5);
  assert.ok(flat > 0 && flat < 8);
  assert.ok(physStep(8, 0, .05, 85, 5) < flat);
  assert.ok(physStep(0, 0, -.05, 85, 1) > 0);
  assert.equal(stoppedSeconds(1, 1, 0, flat), 0);
  assert.equal(physStep(flat, 0, 0, 85, 180), 0);
  assert.equal(stoppedSeconds(1, 1, 0, 0), 2);
  assert.equal(stoppedSeconds(2, .05, 100, 0), 0);
});

test('FTMS stop, restart, scaling and partial packet timeouts', async () => {
  let now = 100, notify;
  const ibd = { addEventListener(_, fn) { notify = fn; }, async startNotifications() {} };
  const service = { async getCharacteristic(id) {
    if (id === protocol.UUID.IBD) return ibd;
    throw Error('unsupported');
  }};
  const server = { connected: true, async getPrimaryService(id) {
    if (id === protocol.UUID.FTMS) return service;
    throw Error('unsupported');
  }};
  const device = { addEventListener() {}, gatt: { connect: async () => server } };
  const window = { RQ: { protocol } };
  vm.runInNewContext(fs.readFileSync(dir + 'trainer.js', 'utf8'), {
    window, console: { warn() {} }, performance: { now: () => now }, setTimeout() {},
    navigator: { bluetooth: { requestDevice: async () => device } },
    BluetoothUUID: { getService: id => id }
  });
  const trainer = window.RQ.trainer, s = trainer.state;
  await trainer.connect(null, {readOnly: true});
  assert.equal(s.src, 'ble', s.conn);
  const send = (...bytes) => notify({ target: { value: new DataView(Uint8Array.from(bytes).buffer) } });
  trainer.setPowerScale(80);
  const pedal = rpm => send(68, 0, 0, 0, rpm * 2, 0, 150, 0);
  pedal(80); pedal(80); pedal(80);
  assert.equal(s.power, 120);
  pedal(0);
  assert.equal(s.power, 0);
  assert.equal(s.cad, 0);
  pedal(90);
  assert.equal(s.power, 120);
  now += 3100;
  send(4, 0, 0, 0, 160, 0);
  trainer.tick(now);
  assert.equal(s.power, 0);
  assert.equal(s.stale, true);
  pedal(80);
  trainer.tick(now);
  assert.equal(s.stale, false);
  now += 3100;
  send(64, 0, 0, 0, 150, 0);
  trainer.tick(now);
  assert.equal(s.power, 0);
});

test('flat coast from 30 km/h stops in 35–45 seconds before auto-pause', () => {
  for (const dt of [.05, .5]) {
    let v = 30 / 3.6, ticks = 0;
    while (v > 0 && ticks * dt < 46) {
      v = physStep(v, 0, 0, 85, dt);
      ticks++;
    }
    assert.equal(v, 0);
    assert.ok(ticks * dt >= 35 && ticks * dt <= 45);
  }
});

test('extra deceleration ramps up below 20 km/h and releases on the first powered step', () => {
  const extra = (kmh, power = 0) => {
    const v = kmh / 3.6;
    const natural = (power * .97 / v - .216 * v * v) / 85 - .005 * 9.81;
    return natural - (physStep(v, power, 0, 85, .05) - v) / .05;
  };
  for (const speed of [30, 20]) assert.ok(Math.abs(extra(speed)) < 1e-10);
  assert.ok(extra(15) > 0 && extra(10) > extra(15) && extra(5) > extra(10));
  assert.ok(Math.abs(extra(5, 100)) < 1e-10);
});

test('even a shallow 1% descent can accelerate a slow coasting rider', () => {
  assert.ok(physStep(1, 0, -.01, 85, 1) > 1);
});
