// PITWALL // ONE race maths. Pure functions, shared by the website, the desktop app and the tests (node --test).
(function (root) {
  // "1:32.456", "92.456" or "1:32" -> seconds. Returns NaN for anything else.
  function parseLapTime(text) {
    const s = String(text ?? '').trim();
    const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(s);
    if (!m) return NaN;
    if (m[1] && Number(m[2]) >= 60) return NaN;
    return (m[1] ? Number(m[1]) * 60 : 0) + Number(m[2]);
  }
  // seconds -> "m:ss.mmm"
  function formatLapTime(secs) {
    if (!Number.isFinite(secs) || secs < 0) return '—';
    const m = Math.floor(secs / 60), s = secs - m * 60;
    return `${m}:${s.toFixed(3).padStart(6, '0')}`;
  }
  // seconds -> "h:mm:ss"
  function formatDuration(secs) {
    if (!Number.isFinite(secs) || secs < 0) return '—';
    const t = Math.round(secs), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // Fuel and pit strategy.
  // mode 'laps': distance = laps. mode 'time': distance = minutes; a timed race finishes the lap in progress, so +1 lap.
  // tank = usable tank capacity (same unit as burn); 0 or empty = no stop planning.
  function fuelPlan({ mode = 'laps', distance, lapTime, burn, formation = false, overtime = 0, margin = 0, tank = 0 }) {
    const lap = typeof lapTime === 'number' ? lapTime : parseLapTime(lapTime);
    const d = Number(distance), b = Number(burn), m = Number(margin) || 0, ot = Math.max(0, Math.floor(Number(overtime) || 0)), cap = Number(tank) || 0;
    if (!(d > 0) || !(b > 0) || (mode === 'time' && !(lap > 0))) return null;
    const raceLaps = mode === 'time' ? Math.floor((d * 60) / lap) + 1 : Math.ceil(d);
    const totalLaps = raceLaps + (formation ? 1 : 0) + ot;
    const minFuel = totalLaps * b;
    const safeFuel = minFuel * (1 + m / 100);
    let stops = 0, stintLaps = totalLaps, stints = [totalLaps];
    if (cap > 0 && safeFuel > cap) {
      stintLaps = Math.max(1, Math.floor(cap / (b * (1 + m / 100))));   // laps one full tank covers with the margin
      stops = Math.ceil(totalLaps / stintLaps) - 1;
      stints = Array.from({ length: stops + 1 }, (_, i) => Math.min(stintLaps, totalLaps - i * stintLaps));
    }
    return { raceLaps, totalLaps, minFuel, safeFuel, stops, stintLaps, stints,
      raceTime: lap > 0 ? totalLaps * lap : NaN, startFuel: cap > 0 ? Math.min(cap, safeFuel) : safeFuel };
  }

  // Endurance stint plan: drivers rotate in order; a stint is at most maxStintMinutes and at most one fuel stint.
  function stintPlan({ raceMinutes, drivers, maxStintMinutes, lapTime, fuelStintLaps = 0, pitLossSeconds = 0, tyresEvery = 1 }) {
    const lap = typeof lapTime === 'number' ? lapTime : parseLapTime(lapTime);
    const total = Number(raceMinutes) * 60, names = (drivers ?? []).map((d) => String(d).trim()).filter(Boolean);
    if (!(total > 0) || !names.length || !(Number(maxStintMinutes) > 0)) return null;
    let limit = Number(maxStintMinutes) * 60;
    if (fuelStintLaps > 0 && lap > 0) limit = Math.min(limit, fuelStintLaps * lap);
    const plan = [];
    for (let t = 0, i = 0; t < total && i < 200; i++) {
      const len = Math.min(limit, total - t);
      plan.push({ n: i + 1, driver: names[i % names.length], start: t, end: t + len, laps: lap > 0 ? Math.round(len / lap) : null, tyres: i > 0 && i % Math.max(1, tyresEvery) === 0 });
      t += len + (t + len < total ? Number(pitLossSeconds) || 0 : 0);
    }
    const perDriver = {};
    for (const s of plan) perDriver[s.driver] = (perDriver[s.driver] ?? 0) + (s.end - s.start);
    return { stints: plan, stops: plan.length - 1, perDriver };
  }

  // Lap delta: gap per lap, total gap over a distance, and pace difference as a percentage.
  function lapDelta(a, b, laps = 1) {
    const x = typeof a === 'number' ? a : parseLapTime(a), y = typeof b === 'number' ? b : parseLapTime(b);
    if (!(x > 0) || !(y > 0)) return null;
    const perLap = y - x;
    return { perLap, total: perLap * (Number(laps) || 1), pct: (perLap / x) * 100 };
  }

  // Club100 ballast: racing weight is the driver in full race kit plus ballast. Classes per the 2027 brief:
  // Super Lightweight 60 kg minimum; Lightweight 70 kg minimum with the driver at least 63 kg in kit.
  const CLUB100_CLASSES = { super: { name: 'Super Lightweight', min: 60, driverMin: 0 }, light: { name: 'Lightweight', min: 70, driverMin: 63 } };
  function club100Ballast(cls, driverKg) {
    const c = CLUB100_CLASSES[cls], kg = Number(driverKg);
    if (!c || !(kg > 0)) return null;
    const ballast = Math.max(0, c.min - kg);
    return { class: c.name, min: c.min, ballast, ballastRounded: Math.ceil(ballast * 2) / 2, total: kg + ballast, eligible: kg >= c.driverMin, driverMin: c.driverMin };
  }

  // Kart gearing: ratio = rear / front sprocket; top speed from max rpm and rear tyre diameter (mm).
  function gearing(front, rear, rpm = 0, tyreMm = 0) {
    const f = Number(front), r = Number(rear);
    if (!(f > 0) || !(r > 0)) return null;
    const ratio = r / f;
    const kmh = rpm > 0 && tyreMm > 0 ? ((Number(rpm) / ratio) * Math.PI * (Number(tyreMm) / 1000) * 60) / 1000 : NaN;
    return { ratio, kmh, mph: kmh / 1.609344 };
  }

  const api = { parseLapTime, formatLapTime, formatDuration, fuelPlan, stintPlan, lapDelta, club100Ballast, gearing, CLUB100_CLASSES };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PW = api;
})(typeof window !== 'undefined' ? window : globalThis);
