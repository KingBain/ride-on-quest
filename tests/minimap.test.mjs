import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import RN from '../ride-on-quest/play/renderer/game/roadnet.js';
import RD from '../ride-on-quest/play/renderer/game/ride.js';
import { createIsland } from '../ride-on-quest/play/montreal/island.mjs';

test('Vieux-Port minimap keeps the shoreline and route aligned when reversing', () => {
  const { map, net } = createIsland(RN);
  const RQ = { mapData: map, ride: RD, montreal: { tour: true }, ergGuard: { create: () => ({}) } };
  const noop = () => {};
  const paint = { beginPath: noop, closePath: noop, fill: noop, stroke: noop, fillRect: noop,
    clearRect: noop, drawImage: noop, moveTo: noop, lineTo: noop };
  const document = { createElement: () => ({ getContext: () => paint }) };
  const file = new URL('../ride-on-quest/play/renderer/ui/common.js', import.meta.url);
  vm.runInNewContext(readFileSync(file, 'utf8'), { window: { RQ }, document });

  let ride, angle, base, marker, next;
  const ctx = { ...paint, save: noop, restore: noop, translate: noop,
    rotate(a) { angle = a; }, drawImage(image) { base = image; },
    arc(x, y) { marker = [x, y]; }, lineTo(x, y) { next = [x, y]; } };
  const mm = { clientWidth: 180, clientHeight: 150, getContext: () => ctx };
  const draw = RQ.ui.minimap(mm, net, () => {
    const p = RD.info(ride), q = RD.ahead(ride, 4);
    return { ...p, route: [[p.lat, p.lon], [q.lat, q.lon]] };
  });
  for (const dir of [1, -1]) {
    ride = RD.createRide({ net, start: { road: 0, s: 1580, dir } });
    draw(ride);
    assert.ok(Math.hypot(marker[0] - base.width / 2, marker[1] - base.height / 2) < 1e-6);
    const dx = next[0] - marker[0], dy = next[1] - marker[1];
    assert.ok(Math.abs(dx * Math.cos(angle) - dy * Math.sin(angle)) < 1e-6);
    assert.ok(dx * Math.sin(angle) + dy * Math.cos(angle) < 0);
    // The river lies east (+X) of this stretch. Outbound it must be on the left.
    assert.ok(dir * Math.cos(angle) < 0);
  }
});
