export type Point = { clientX: number; clientY: number }
export function swipe(from: Point, to: Point) {
  const x = to.clientX - from.clientX,
    y = to.clientY - from.clientY
  if (Math.abs(x) >= 54 && Math.abs(x) > Math.abs(y) * 1.6) return x < 0 ? 'left' : 'right'
  if (y >= 78 && y > Math.abs(x) * 1.6) return 'down'
  return null
}
