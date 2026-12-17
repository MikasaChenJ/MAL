export type Axes = { x: number; y: number }
export type Attitude = { gamma: number; beta: number; angle: number }
export const clampAxis = (value: number) => Math.min(1, Math.max(-1, value))

// Relative to the way the phone was held on activation, in screen coordinates.
export function inclination(origin: Attitude, reading: Attitude): Axes {
  if (origin.angle !== reading.angle) return { x: 0, y: 0 }
  const radians = (reading.angle * Math.PI) / 180
  const x = reading.gamma - origin.gamma
  const y = ((reading.beta - origin.beta + 540) % 360) - 180
  return {
    x: clampAxis((x * Math.cos(radians) + y * Math.sin(radians)) / 26),
    y: clampAxis((y * Math.cos(radians) - x * Math.sin(radians)) / 26),
  }
}

// Resistance increases as the dragged card approaches the edge of the viewport.
export function pull(distance: number, limit: number) {
  return limit * Math.tanh(distance / (limit * 2.4))
}

// Damped return in real time. A busy frame skips ahead instead of delaying the next one.
export function recoil(ms: number) {
  if (ms >= 480) return 0
  const t = Math.max(0, ms) / 480
  return Math.exp(-6.5 * t) * (Math.cos(10 * t) + 0.65 * Math.sin(10 * t))
}
