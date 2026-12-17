export const lights = { auto: '自动', dawn: '晨曦', day: '白昼', sunset: '黄昏', night: '星夜' }
export const seasons = { auto: '自动', spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
export type Preferences = { light: keyof typeof lights; season: keyof typeof seasons }
export const defaults: Preferences = { light: 'auto', season: 'auto' }
export const sceneryKey = 'mal.scenery.v1'
export function readScenery(storage?: Pick<Storage, 'getItem'>): Preferences {
  try {
    const value = JSON.parse((storage ?? localStorage).getItem(sceneryKey) || 'null')
    if (
      typeof value?.light === 'string' &&
      Object.hasOwn(lights, value.light) &&
      typeof value.season === 'string' &&
      Object.hasOwn(seasons, value.season)
    ) {
      return { light: value.light, season: value.season }
    }
  } catch {}
  return defaults
}

export function resolveScenery(date: Date, prefs: Preferences) {
  const h = date.getHours()
  const month = date.getMonth() + 1
  const period = h < 5 || h >= 19 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'sunset'
  const quarter = ['winter', 'spring', 'summer', 'autumn'] as const
  return {
    light: prefs.light === 'auto' ? period : prefs.light,
    season: prefs.season === 'auto' ? quarter[Math.floor((month % 12) / 3)] : prefs.season,
  } as const
}
export type Scenery = ReturnType<typeof resolveScenery>
