export function createNightfall(duration = 12) {
  let target = 0;
  let from = 0;
  let value = 0;
  let moving = false;
  let time = 0;
  function toggle() {
    if (moving) return false;
    from = value;
    target = target === 1 ? 0 : 1;
    time = 0;
    moving = true;
    return true;
  }
  return {
    get triggered() { return target === 1; },
    get transitioning() { return moving; },
    get progress() { return value; },
    get shake() {
      if (!moving) return 0;
      return Math.sin(Math.PI * Math.min(1, time / duration)) * 0.04;
    },
    start() { if (target === 1 || moving) return false; return toggle(); },
    toggle,
    update(seconds) {
      if (!moving) return;
      time = Math.min(duration, time + Math.max(0, seconds));
      const t = time / duration;
      const blend = t * t * (3 - 2 * t);
      value = from + (target - from) * blend;
      if (time >= duration) { value = target; moving = false; }
    },
  };
}
