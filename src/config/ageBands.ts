export type AgeBandId = 'toddler' | 'preschool' | 'senior'

export interface AgeBand {
  id: AgeBandId
  label: string
  hint: string
  rank: number
}

export const AGE_BANDS: AgeBand[] = [
  { id: 'toddler', label: '3 岁', hint: '认图、听音、数 5 以内', rank: 0 },
  { id: 'preschool', label: '4-5 岁', hint: '加入拼音、汉字与 10 以内加减', rank: 1 },
  { id: 'senior', label: '6-7 岁', hint: '全部内容，20 以内计算', rank: 2 },
]

export const DEFAULT_AGE_BAND: AgeBandId = 'toddler'

export function getAgeBand(id: AgeBandId): AgeBand {
  return AGE_BANDS.find((band) => band.id === id) ?? AGE_BANDS[0]
}

export function nextAgeBand(id: AgeBandId): AgeBandId {
  const index = AGE_BANDS.findIndex((band) => band.id === id)
  return AGE_BANDS[(index + 1) % AGE_BANDS.length].id
}

export function bandAtLeast(current: AgeBandId, minimum: AgeBandId): boolean {
  return getAgeBand(current).rank >= getAgeBand(minimum).rank
}
