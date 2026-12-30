// Local only. node tools/ride-physics.cjs <Bluetooth log.json> <rider + bike kg>
// Rows show the most recent FTMS fields and road simulation at the HUD tick.
const { readFileSync } = require('node:fs');
const { parseIBD } = require('../ride-on-quest/play/renderer/trainer/protocol.js');
const { physStep } = require('../ride-on-quest/play/renderer/trainer/phys.js');

const { MAX_SPEED } = require('../ride-on-quest/play/renderer/game/ride.js');
const { TUNE } = require('../ride-on-quest/play/renderer/game/data.js');

function compare(log, kg) {
  if (!Number.isFinite(kg) || kg <= 0) throw Error('Supply combined rider and bike mass in kg.');
  const rows = [];
  let speed, power, previous;
  for (const [ms, type, key, value] of log.rows) {
    if (type === 'ibd') {
      const data = Buffer.from(key, 'hex');
      let packet;
      try { packet = parseIBD(new DataView(data.buffer, data.byteOffset, data.byteLength)); }
      catch { continue; } // Truncated packet. Do not refresh either field.
      if (packet.speed != null) speed = { ms, value: packet.speed };
      if (packet.power != null) power = { ms, value: packet.power };
    }
    if (type !== 'ev' || key !== 'ridePhysics') continue;
    const sample = JSON.parse(value);
    const fresh = field => !sample.stale && field && ms >= field.ms && ms - field.ms <= 3000
      ? field.value : null;
    const rawW = fresh(power);
    const row = {
      ms, bikeKph: fresh(speed), gameKph: sample.kph, gradePct: +(100 * sample.grade).toFixed(3),
      rpm: sample.cadence, rawW, gameW: sample.watts, predictedKph: null, errorKph: null
    };
    // One interval only. Approximate input changes by linear interpolation.
    // Skip missing power and long gaps so a pause cannot look like drag.
    const dt = previous ? (ms - previous.ms) / 1000 : 0;
    if (dt > 0 && dt <= 1.5 && previous.rawW != null && rawW != null) {
      let v = previous.gameKph / 3.6;
      const n = Math.ceil(dt / .05);
      for (let i = 0; i < n; i++) {
        const mix = (a,b) => a + (b - a) * (i + .5) / n;
        const watts = mix(previous.gameW, row.gameW);
        v = physStep(v, watts, mix(previous.gradePct, row.gradePct) / 100, kg, dt / n);
        v = Math.min(MAX_SPEED, Math.max(watts > 0 ? TUNE.minKmh / 3.6 : 0, v));
      }
      row.predictedKph = +(v * 3.6).toFixed(2);
      row.errorKph = +(sample.kph - v * 3.6).toFixed(2);
    }
    rows.push(row);
    previous = row;
  }
  return rows;
}
module.exports = { compare };
if (require.main === module) {
  const [file, kg] = process.argv.slice(2);
  if (!file || !kg) throw Error('Usage: node tools/ride-physics.cjs log.json combined-kg');
  const rows = compare(JSON.parse(readFileSync(file, 'utf8')), Number(kg));
  if (!rows.length) throw Error('No ridePhysics samples. Export a new FTMS ride with logging support.');
  console.log(Object.keys(rows[0]).join(','));
  for (const row of rows) console.log(Object.values(row).join(','));
}
