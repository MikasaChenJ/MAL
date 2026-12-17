export const CONFIG = {
  mainTargetDate: '2025-06-07T02:21:00',
  people: [
    { key: 'mikasa', name: 'Mikasa', birthMonth: 4, birthDay: 11, isLunar: false },
    { key: 'linlin', name: '琳琳', birthMonth: 6, birthDay: 19, isLunar: true },
  ] satisfies {
    key: 'mikasa' | 'linlin'
    name: string
    birthMonth: number
    birthDay: number
    isLunar: boolean
  }[],
  backgrounds: {
    desktop: 'image/pc.jpg',
    mobile: 'image/m.jpg',
  },
  footer: {
    description: 'This website is a gift for you — to celebrate our meeting.',
    copyright: '© 2025–2026 Mikasa & Linlin. All Rights Reserved.',
  },
  api: {
    hitokoto: 'https://v1.hitokoto.cn?c=i',
  },
  app: {
    defaultWeatherCity: {
      name: '杭州市',
      latitude: 30.2741,
      longitude: 120.1551,
    },
    enableInstallPrompt: true,
    weatherCacheMinutes: 30,
    locationCacheDays: 7,
    geoIpTimeoutMs: 1200,
  },
  music: {
    playlist: [
      {
        title: 'One Last Kiss',
        artist: '宇多田光',
        cover: 'image/pwa-v2/icon-512.png',
        src: 'music/onelastkiss.m4a',
      },
    ],
  },
}

export const GALLERY_CONFIG = [
  {
    date: '2025-06-07',
    title: '愿你拥有搞砸一些事的勇气',
    description: '这是我们故事的开始，也是一切美好的起点。',
    imageUrl: 'image/m.jpg',
    pageUrl: 'archives/2025/index.html',
  },
]
export const milestones: Record<number, string> = {
  520: '520 天 · 我爱你',
  666: '666 天 · 一路有你',
  888: '888 天 · 好事成双',
  1000: '1000 天 · 一千个日夜',
  1314: '1314 天 · 一生一世',
}
export type Person = (typeof CONFIG.people)[number]
export type Mode = 'together' | Person['key']
