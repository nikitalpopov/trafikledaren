import type { SLDirection, SLTransportMode } from '../../trafiklab'

export const SLTransportValue: Record<SLTransportMode, number> = {
  BUS: 0,
  TRAM: 1,
  METRO: 2,
  TRAIN: 3,
  FERRY: 4,
  SHIP: 5,
  TAXI: 6,
}

export const SLDirectionValue: Record<SLDirection, number> = {
  Unidentified: 0,
  Forward: 1,
  Backward: 2,
}
