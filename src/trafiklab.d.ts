export type SLStockholmTime = string
export type SLTransportMode = 'BUS' | 'TRAM' | 'METRO' | 'TRAIN' | 'FERRY' | 'SHIP' | 'TAXI'
export type SLDirection = 'Unidentified' | 'Forward' | 'Backward'

export interface SLValidityPeriod {
  from: SLStockholmTime
  to?: SLStockholmTime
}

export interface SLSite {
  id: number
  gid: number
  lat?: number
  lon?: number
  name: string
  alias?: string
  abbreviation?: string
  note?: string
  stop_areas?: number[]
  valid: SLValidityPeriod
}

export type SLSitesResponse = SLSite[]
