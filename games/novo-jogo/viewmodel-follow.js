const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const angleDelta = (target, current) => Math.atan2(Math.sin(target - current), Math.cos(target - current));

export function createViewmodelFollow() {
  let initialized = false;
  let yaw = 0;
  let pitch = 0;
  return {
    update(seconds, cameraYaw, cameraPitch, heavy=false) {
      const targetPitch = Math.min(0, cameraPitch);
      if (!initialized) {
        yaw = cameraYaw;
        pitch = targetPitch;
        initialized = true;
      }
      // A short, bounded lag gives the equipment weight without leaving it
      // behind on fast turns. Upward aim is anchored to the world horizon.
      const yawError = clamp(angleDelta(cameraYaw, yaw), heavy?-.18:-.12, heavy?.18:.12);
      const pitchError = clamp(targetPitch - pitch, heavy?-.14:-.10, heavy?.14:.10);
      const response = Math.exp(-Math.max(0, seconds) * (heavy?7:14));
      yaw = cameraYaw - yawError * response;
      pitch = Math.min(0, targetPitch - pitchError * response);
      return { yaw, pitch };
    },
  };
}
