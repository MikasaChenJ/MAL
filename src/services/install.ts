export type InstallRoute = 'native' | 'guide' | 'hidden'

export function installRoute({
  enabled,
  standalone,
  hasPrompt,
  userAgent,
  touchPoints,
}: {
  enabled: boolean
  standalone: boolean
  hasPrompt: boolean
  userAgent: string
  touchPoints: number
}): InstallRoute {
  if (!enabled || standalone) return 'hidden'
  if (hasPrompt) return 'native'
  const appleMobile =
    /iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && touchPoints > 1)
  return appleMobile ? 'guide' : 'hidden'
}
