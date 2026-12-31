/* パワー → 速度。tanken-ride（MIT）の physStep を移植（StreetSpinner と同じ係数）。
   移動中の速さの表示と、将来の地形の勾配に使う。 */
(function (root) {
  // 2026-10-24 ユーザー判断：実際の路上の感覚に寄せた（平地が 1〜3 km/h 速すぎた）。CdA 0.32→0.36、Crr 0.004→0.005、駆動のロス 3%（脚のパワーの 97% が進む力になる）
  const PHY = { rho: 1.2, CdA: 0.36, Crr: 0.005, eff: 0.97, g: 9.81 };
  // Virtual brake only. Fade out on gentle descents and leave gravity
  // alone wherever it can overcome rolling resistance.
  const BRAKE_START = 20 / 3.6;
  const MAX_BRAKE = 0.35; // m/s² as speed approaches zero
  // v: m/s、power: W、grade: 0.05 = 5%、mass: kg（人と自転車）、dt: 秒。新しい速度を返す
  // Keep slow starts bounded even on a delayed frame. Limit tyre force
  // to 2 m/s² of drive before road forces. Grade is rise/run.
  function physStep(v, power, grade, mass, dt) {
    const th = Math.atan(grade);
    const road = mass * PHY.g * (PHY.Crr * Math.cos(th) + Math.sin(th));
    const watts = Math.max(0, power) * PHY.eff;
    const brakeScale = watts > 0 ? 0 : MAX_BRAKE * Math.max(0, Math.min(1, 1 + grade / PHY.Crr));
    const steps = Math.ceil(dt / 0.05);
    for (let i = 0; i < steps; i++) {
      const drag = PHY.rho * PHY.CdA * v * v / 2;
      const drive = Math.min(2 * mass, watts / Math.max(v, 0.3));
      const brake = brakeScale * Math.max(0, 1 - v / BRAKE_START);
      v = Math.max(0, v + ((drive - road - drag) / mass - brake) * (dt / steps));
      // Let gravity start the rider even below walking speed.
      if (!watts && road >= 0 && v < 0.3) v = 0;
    }
    return v;
  }
  function stoppedSeconds(previous, dt, watts, speed) {
    return watts > 0 || speed > 0 ? 0 : previous + dt;
  }
  const api = { PHY, physStep, stoppedSeconds };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.RQ = root.RQ || {}).phys = api;
})(typeof window !== 'undefined' ? window : globalThis);
