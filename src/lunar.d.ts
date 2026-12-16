declare module 'lunar-javascript' {
  export const LunarYear: { fromYear(year: number): { getLeapMonth(): number } }
  export const Lunar: {
    fromYmd(
      year: number,
      month: number,
      day: number,
    ): { getSolar(): { getYear(): number; getMonth(): number; getDay(): number } }
  }
}
