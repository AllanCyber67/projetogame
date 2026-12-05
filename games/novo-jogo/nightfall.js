export function createNightfall(duration = 12) {
  let triggered = false;
  let time = 0;
  return {
    get triggered() { return triggered; },
    get progress() { const t = Math.min(1, time / duration); return t * t * (3 - 2 * t); },
    get shake() {
      if (!triggered || time >= duration) return 0;
      return Math.sin(Math.PI * Math.min(1, time / duration)) * 0.04;
    },
    start() { if (triggered) return false; triggered = true; return true; },
    update(seconds) { if (triggered) time = Math.min(duration, time + Math.max(0, seconds)); },
  };
}
