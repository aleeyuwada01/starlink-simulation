import { MAX_AIR_CONFIG } from './maxAir';
import { RANO_AIR_CONFIG } from './ranoAir';
import type { AirlineConfig, AirlineId } from './types';

export const AIRLINES: Record<AirlineId, AirlineConfig> = {
  rano: RANO_AIR_CONFIG,
  max: MAX_AIR_CONFIG,
};

export const AIRLINE_LIST: AirlineConfig[] = [RANO_AIR_CONFIG, MAX_AIR_CONFIG];

export type { AirlineConfig, AirlineId, AircraftAirframeType } from './types';
