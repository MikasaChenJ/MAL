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
