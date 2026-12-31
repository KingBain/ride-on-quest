const test = require('node:test');
const assert = require('node:assert/strict');
const units = require('../ride-on-quest/play/renderer/game/units.js');
const {createMusic} = require('../ride-on-quest/play/renderer/audio/music.js');
const scenes = require('../ride-on-quest/play/renderer/audio/scenes.js');

test('Canadian units preserve SI ride data and accept pounds', () => {
  units.set('canadian');
  assert.equal(units.speedU(), 'km/h');
  assert.equal(units.speedV(28), 28);
  assert.equal(units.dist(10), '10.0 km');
  assert.equal(units.elev(85), '85 m');
  assert.equal(units.massU(), 'lb');
  assert.equal(units.massV(105), 231);
  const kg = units.massKg(200);
  assert.equal(kg, 90.718474);
  units.set('metric');
  assert.equal(units.massV(kg), 91);
  units.set('imperial');
  assert.equal(units.massV(kg), 200);
  assert.equal(units.speedU(), 'mph');
});

test('radio only suppresses music, including across settings changes', () => {
  const buses = {};
  const synth = {setBus: (name, level) => buses[name] = level, ready: () => false};
  const m = createMusic({synth, scenes, songs:{}});
  m.setVolumes({bgmOn:true, sfxOn:true});
  const original = {...buses};
  assert.ok(original.sfx > 0 && original.bgm > 0);
  m.radio(true);
  assert.deepEqual(buses, {...original, bgm:0});
  m.setVolumes({bgmOn:true, sfxOn:false});
  assert.deepEqual(buses, {bgm:0, sfx:0});
  m.radio(false);
  assert.deepEqual(buses, {...original, sfx:0});
  m.setVolumes({bgmOn:false});
  m.radio(true);
  m.radio(false);
  assert.equal(buses.bgm, 0);
});
