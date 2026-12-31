const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../ride-on-quest/play/renderer/vendor/three.min.js');
const RQ = {};
const src = path.join(__dirname, '../ride-on-quest/play/renderer/ui/cyclists.js');
vm.runInNewContext(fs.readFileSync(src, 'utf8'), { window: { RQ } });

test('only cyclist IDs create rider models', () => {
  for (const id of ['warrior', 'toString', undefined]) assert.equal(RQ.cyclists.create(T, id), null);
});

for (const id of ['uni', 'single', 'cargo', 'office']) {
  test(id + ' maintains wheel, knee and pedal contact throughout a revolution', () => {
    const {group, update} = RQ.cyclists.create(T, id);
    const parts = name => group.children.filter(o => o.name === name);
    const wheels = parts('wheel');
    assert.equal(wheels.length, id === 'uni' ? 1 : 2);
    for (const w of wheels) assert.ok(Math.abs(new T.Box3().setFromObject(w).min.y) < 1e-5);
    const top = part => new T.Vector3(0, .43, 0).applyQuaternion(part.quaternion).add(part.position);
    for (let i=0; i<120; i++) {
      update(1/120, 6, 60);
      for (const j of [0,1]) {
        const shin=parts('shin')[j], shoe=parts('pedal')[j], crank=parts('crank')[j];
        assert.ok(top(parts('thigh')[j]).distanceTo(shin.position) < 1e-6);
        assert.ok(top(shin).distanceTo(shoe.position) < 1e-6);
        const pin=new T.Vector3(0,.155,0).applyQuaternion(crank.quaternion).add(crank.position);
        assert.ok(Math.abs(pin.y + .075 - shoe.position.y) < 1e-6);
        assert.ok(Math.abs(pin.z - .055 - shoe.position.z) < 1e-6);
      }
    }
    const angle=parts('crank')[0].rotation.x, roll=wheels[0].rotation.x;
    update(.1,4,0);
    assert.notEqual(wheels[0].rotation.x, roll);
    if (id === 'uni') {
      assert.equal(parts('crank')[1].rotation.x, wheels[0].rotation.x);
      assert.equal(parts('crank')[0].rotation.x, wheels[0].rotation.x + Math.PI);
    }
    else assert.equal(parts('crank')[0].rotation.x, angle);
    const stopped=wheels[0].rotation.x;
    update(.25,0,0);
    assert.equal(wheels[0].rotation.x, stopped);
  });
}

for (const id of Object.keys(RQ.cyclists.names)) {
  test(id + ' shifts weight with the downstroke and settles smoothly', () => {
    const {group, update} = RQ.cyclists.create(T, id);
    const torso = group.getObjectByName('torso');
    const speed = id === 'uni' ? .39 * 2 * Math.PI : 5;
    const tick = n => { for (let i=0; i<n; i++) update(1/60, speed, 60); };
    const shift = () => torso.localToWorld(new T.Vector3(0,.65,0)).x;
    assert.equal(shift(), 0);
    tick(75);
    const right = shift();
    assert.ok(right > .015 && right < .045);
    tick(30);
    assert.ok(Math.abs(shift() + right) < .0001);
    assert.equal(group.getObjectByName('frame').rotation.z, 0);
    assert.equal(group.getObjectByName('wheel').position.x, 0);
    const coast = id === 'uni' ? 0 : speed;
    update(.05, coast, 0);
    assert.ok(shift() < 0 && Math.abs(shift()) < right);
    update(1, coast, 0);
    assert.ok(Math.abs(shift()) < .0001);
  });
}

test('each rider has five distinct battle sprites and a matching portrait', () => {
  const images = new Set();
  for (const id of ['uni', 'single', 'cargo', 'office']) {
    const rider = RQ.cyclists.rider(id);
    for (const [frame, pose] of ['ready', 'step', 'swing', 'hurt', 'guard'].entries()) {
      const art = RQ.cyclists.sprite(rider.sprite, pose === 'guard' ? 'guard' : 'battle', frame);
      assert.equal(art.url, '../assets/hero/cyclists/' + id + '-' + pose + '.webp');
      const file = fs.readFileSync(path.resolve(path.dirname(src), '..', art.url));
      assert.equal(file.toString('ascii', 8, 12), 'WEBP');
      images.add(file.toString('base64'));
      if (!frame) assert.equal(RQ.cyclists.sprite(rider.sprite, 'front').url, art.url);
    }
  }
  assert.equal(images.size, 20);
  assert.equal(RQ.cyclists.sprite('warrior', 'battle', 1), null);
  assert.equal(RQ.cyclists.rider('toString'), null);
});

test('quest checkpoints preserve rider selection independently of the RPG class', () => {
  const resume = require('../ride-on-quest/play/renderer/game/resume.js');
  const run = resume.unpackRun(resume.packRun({heroId: 'warrior', cyclist: 'cargo'}));
  assert.equal(run.heroId, 'warrior');
  assert.equal(RQ.cyclists.rider(run.cyclist).sprite, 'cyclist-cargo');
});

test('older saves, links and ghosts resolve to the four cyclists', () => {
  const slots = { warrior:'single', wizard:'uni', monk:'cargo', priest:'office' };
  for (const [rideHero, cyclist] of Object.entries(slots)) {
    const settings = {rideHero, cyclist:null};
    RQ.cyclists.select(settings, settings.cyclist);
    assert.deepEqual(settings, {rideHero, cyclist});
    assert.equal(RQ.cyclists.resolve(rideHero).id, cyclist);
  }
  const explicit = {rideHero:'warrior', cyclist:'cargo'};
  RQ.cyclists.select(explicit, explicit.cyclist);
  assert.deepEqual(explicit, {rideHero:'monk', cyclist:'cargo'});
  for (const key of ['elf','valkyrie','samurai','mercenary','unknown','__proto__']) {
    assert.ok(RQ.cyclists.resolve(key).sprite.startsWith('cyclist-'));
  }
  assert.deepEqual(fs.readdirSync(path.resolve(path.dirname(src),'../../assets/hero')), ['cyclists']);
});

test('race riders share geometry but animate and fade independently', () => {
  const shared = [];
  const first = RQ.cyclists.create(T, 'single', shared);
  const second = RQ.cyclists.create(T, 'single', shared);
  first.update(.1, 7);
  first.material.opacity = .48;
  assert.equal(second.material.opacity, 1);
  assert.notEqual(first.group.getObjectByName('wheel').rotation.x,
    second.group.getObjectByName('wheel').rotation.x);
  first.group.children.forEach((joint, i) => {
    assert.equal(joint.children[0].geometry, second.group.children[i].children[0].geometry);
  });
});
