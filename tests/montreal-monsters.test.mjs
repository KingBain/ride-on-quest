import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monsters, pick, encounterFor} from '../ride-on-quest/play/renderer/game/monsters.mjs';
import C from '../ride-on-quest/play/renderer/game/course.js';
import B from '../ride-on-quest/play/renderer/game/battle.js';
import D from '../ride-on-quest/play/renderer/game/data.js';
import badges from '../ride-on-quest/play/renderer/game/badges.js';

const roster = monsters(true);
for (const m of roster) D.ENEMIES[m.id] = m;

test('36 distinct sprites, unique names in both languages and no forced repeats', () => {
  const sprites = new Set(), won = [];
  for (const fr of [true,false]) assert.equal(new Set(monsters(fr).map(m => m.n)).size, 36);
  for (const m of roster) {
    const file = new URL('../ride-on-quest/play/renderer/' + m.sprite, import.meta.url);
    const image = readFileSync(file);
    assert.equal(image.toString('ascii',8,12), 'WEBP');
    sprites.add(image.toString('base64'));
    const next = pick(roster, won, {kind:'mountain'}, () => .1);
    assert.ok(!won.includes(next.id));
    won.push(next.id);
  }
  assert.equal(sprites.size,36);
  assert.ok(pick(roster,won,null));
});

test('all Montréal enemies resolve through the original cadence battle and recovery', () => {
  for (const foe of roster) for (const result of ['win','miss','skip']) {
    const run = C.createRun({heroId:'wizard', cont:true, encounter:encounterFor(foe,true)});
    C.skipField(run);
    const b = B.createBattle(C.battleSetup(run));
    assert.equal(b.foes[0].def, foe);
    assert.equal(b.kind, foe.kind);
    if (result !== 'skip') {
      for (let i=0; i<150 && b.phase!=='end'; i++)
        B.step(b,1,{power:B.targetPower(b),cad:result==='win'?B.bandCenter(b):20});
      assert.equal(b.phase,'end');
      assert.equal(b.defeated,result==='win');
    }
    C.finishBattle(run,{skipped:result==='skip',defeated:b.defeated,stars:b.stars});
    assert.equal(run.stats.wins,Number(result==='win'));
    assert.ok(run.seg.home);
  }
});

test('old badge saves upgrade, unique wins award once and survive reload', () => {
  let state = {got:{quest1:'2026-01-01'},c:{stars:9}};
  const earned = [];
  for (const m of roster) {
    const r = badges.update(state,{monsters:[m.id,m.id]},[]);
    earned.push(...r.fresh);
    state = JSON.parse(JSON.stringify(r.state));
    assert.deepEqual(badges.update(state,{monsters:[m.id]},[]).fresh,[]);
  }
  assert.equal(state.c.stars,9);
  assert.equal(state.c.monsters.length,36);
  assert.deepEqual(earned,['hunt1','hunt6','hunt18','hunt36']);
});

test('timed rides respect warm-up, frequency, No monsters and cooldown', () => {
  for (const roll of [0, .5, .999]) {
    for (const [mode, count] of [['low', 2], ['normal', 3], ['high', 4]]) {
      const due = C.rideHunts(mode, () => roll);
      const starts = [];
      for (let clock = 0; clock < 900; clock++) {
        const ride = {clock, total: 900};
        assert.equal(due(ride, 7, false), false);
        if (due(ride, 7, true)) starts.push(clock);
      }
      assert.ok(starts[0] >= 120);
      assert.ok(starts.at(-1) + C.MIN_BATTLE <= 780);
      if (mode === 'normal') assert.equal(starts.length, count);
      else assert.ok(Math.abs(starts.length - count) <= 1);
    }
  }
});

test('full routes estimate cooldown from riding speed and never start after finish', () => {
  const due = C.rideHunts('normal', () => 0);
  const ride = {clock: 200, ridden: 1600, goal: 2200};
  assert.equal(due(ride, 2, true), false);
  ride.goal = 9000;
  assert.equal(due(ride, 8, true), true);
  assert.equal(due({...ride, clock: 450, done: true}, 8, true), false);
});

test('five-minute medal is available without combat and previews do not commit rewards twice', () => {
  const state = badges.newState();
  const preview = sec => badges.update(state, {freeRide: true, sec}, []);
  assert.deepEqual(preview(299).fresh, []);
  assert.deepEqual(preview(300).fresh, ['ride5']);
  assert.deepEqual(state.got, {});
  const result = preview(900);
  assert.deepEqual(result.fresh, ['ride5']);
  assert.deepEqual(badges.update(result.state, {freeRide: true, sec: 900}, []).fresh, []);
});
