import assert from 'node:assert/strict';
import test from 'node:test';
import { AIRLINES } from '../config/airlines';
import { PRESENTATION_CHAPTERS } from '../config/simulation/chapters';
import {
  ANTENNA_PLACEMENT_SPECS,
  computeBusinessModelProjection,
  computeFlightTelemetry,
  computeOrbitalTrackPoints,
  computeSatellitePositions,
  computeSimulatedSpeedTest,
  createConstellationSeeds,
  DEFAULT_ANTENNA_PLACEMENT,
  DEFAULT_WINDOW_STATION,
  formatNgnCompact,
  INFLIGHT_WIFI_PLANS,
  NETWORK_CONDITION_PROFILES,
  resolveAirlineFromLocation,
  resolveAirlineFromPathname,
  selectOptimalSatellite,
} from './simulationLogic';

test('airline configurations preserve distinct Rano Air and Max Air identities and official logos', () => {
  assert.equal(AIRLINES.rano.name, 'Rano Air');
  assert.equal(AIRLINES.max.name, 'Max Air');
  assert.notEqual(AIRLINES.rano.aircraft.airframeType, AIRLINES.max.aircraft.airframeType);
  assert.equal(AIRLINES.rano.aircraft.cabinLayout, '1-2');
  assert.equal(AIRLINES.max.aircraft.cabinLayout, '3-3');
  assert.match(AIRLINES.rano.logos.icon, /\/assets\/aistudio\//);
  assert.match(AIRLINES.max.logos.icon, /\/assets\/aistudio\//);
  assert.match(AIRLINES.rano.deploymentNote, /STC|illustrative/i);
  assert.match(AIRLINES.max.deploymentNote, /STC|illustrative/i);
});

test('satellite constellation generates 24 orbiting nodes along curved LEO tracks and selects optimal handoff', () => {
  const seeds = createConstellationSeeds();
  assert.equal(seeds.length, 24);

  const track = computeOrbitalTrackPoints(0, 32);
  assert.equal(track.length, 33);
  // Arc zenith (midpoint) must sit higher than horizon endpoints
  assert.ok(track[16].y > track[0].y);
  assert.ok(track[16].y > track[32].y);

  const positionsT0 = computeSatellitePositions(seeds, 0);
  const positionsT1 = computeSatellitePositions(seeds, 18);
  assert.equal(positionsT0.length, 24);
  assert.notEqual(positionsT0[0].x, positionsT1[0].x);

  const selection = selectOptimalSatellite(positionsT0, 'excellent', null, 0);
  const manualHandoff = selectOptimalSatellite(positionsT0, 'excellent', selection.activeSatelliteId, 1);
  assert.notEqual(selection.activeSatelliteId, manualHandoff.activeSatelliteId);
  assert.equal(manualHandoff.isHandingOff, true);
  assert.ok(selection.elevationDeg >= 20 && selection.elevationDeg <= 90);
});

test('simulated speed test stays within configured bounds for every network condition', () => {
  const conditions = ['excellent', 'good', 'moderate', 'congested'] as const;
  for (const cond of conditions) {
    const profile = NETWORK_CONDITION_PROFILES[cond];
    const low = computeSimulatedSpeedTest(cond, 0.0);
    const high = computeSimulatedSpeedTest(cond, 1.0);
    assert.equal(low.isSimulated, true);
    assert.equal(high.isSimulated, true);
    assert.ok(low.downloadMbps >= profile.downloadRangeMbps[0]);
    assert.ok(high.downloadMbps <= profile.downloadRangeMbps[1]);
    assert.ok(low.downloadMbps < high.downloadMbps);
    assert.ok(high.pingMs <= low.pingMs);
  }
});

test('flight telemetry snapshot marks simulated values and tracks active satellite', () => {
  const seeds = createConstellationSeeds();
  const sats = computeSatellitePositions(seeds, 12);
  const handoff = selectOptimalSatellite(sats, 'good', null, 0);
  const telemetry = computeFlightTelemetry(33000, 445, 50, 12, handoff, 'good');

  assert.equal(telemetry.isSimulated, true);
  assert.equal(telemetry.activeSatelliteId, handoff.activeSatelliteId);
  assert.ok(telemetry.altitudeFt > 32500 && telemetry.altitudeFt < 33500);
  assert.ok(telemetry.connectedDevices >= 6);
});

test('URL endpoint router defaults to Max Air and resolves Rano Air paths, query params, and hashes cleanly', () => {
  assert.equal(resolveAirlineFromPathname('/'), 'max');
  assert.equal(resolveAirlineFromPathname('/max-air'), 'max');
  assert.equal(resolveAirlineFromPathname('/MAX-AIR/'), 'max');
  assert.equal(resolveAirlineFromPathname('/rano-air'), 'rano');
  assert.equal(resolveAirlineFromPathname('/Rano-Air/'), 'rano');
  assert.equal(resolveAirlineFromPathname('/rano'), 'rano');
  assert.equal(resolveAirlineFromPathname('/aa-rano'), 'rano');
  assert.equal(resolveAirlineFromPathname('/aa-rano-air'), 'rano');
  assert.equal(resolveAirlineFromLocation('/', '?airline=rano-air', ''), 'rano');
  assert.equal(resolveAirlineFromLocation('/', '?airline=aa-rano', ''), 'rano');
  assert.equal(resolveAirlineFromLocation('/', '', '#/rano-air'), 'rano');
  assert.equal(resolveAirlineFromLocation('/', '', '#/aa-rano-air'), 'rano');
  assert.equal(resolveAirlineFromLocation('/', '?airline=max-air', ''), 'max');
});

test('business model revenue projection computes realistic fleet & flight Naira revenue for Rano Air and Max Air', () => {
  assert.ok(INFLIGHT_WIFI_PLANS.length >= 3);
  const minPlanPrice = Math.min(...INFLIGHT_WIFI_PLANS.map((p) => p.priceNgn));
  assert.equal(minPlanPrice, 10000);
  const fullFlightPlan = INFLIGHT_WIFI_PLANS.find((p) => p.id === 'full_flight');
  assert.ok(fullFlightPlan);
  assert.equal(fullFlightPlan.priceNgn, 10000);

  const ranoProj = computeBusinessModelProjection({
    seatCount: AIRLINES.rano.aircraft.illustrativeSeatCount,
    ...AIRLINES.rano.businessDefaults,
  });
  const maxProj = computeBusinessModelProjection({
    seatCount: AIRLINES.max.aircraft.illustrativeSeatCount,
    ...AIRLINES.max.businessDefaults,
  });

  assert.equal(ranoProj.isIllustrative, true);
  assert.equal(maxProj.isIllustrative, true);
  assert.equal(ranoProj.operatingDaysPerMonth, 26);
  assert.equal(maxProj.operatingDaysPerMonth, 26);
  assert.equal(ranoProj.dailyFleetFlights, 20); // 5 ERJ-145s * 4 flights/day
  assert.equal(maxProj.dailyFleetFlights, 16); // 4 active B737s * 4 flights/day
  assert.ok(ranoProj.revenuePerFlightNgn > 0);
  assert.ok(maxProj.annualFleetTotalNgn > ranoProj.annualFleetTotalNgn);
  assert.equal(formatNgnCompact(10000), '₦10,000');
  assert.equal(formatNgnCompact(250_000_000), '₦250.0M');
  assert.equal(formatNgnCompact(1_450_000_000), '₦1.45B');
});

test('guided presentation includes all 7 executive chapters in sequence', () => {
  assert.equal(PRESENTATION_CHAPTERS.length, 7);
  assert.equal(PRESENTATION_CHAPTERS[0].title, 'The Vision');
  assert.equal(PRESENTATION_CHAPTERS[1].title, 'Starlink in Space');
  assert.equal(PRESENTATION_CHAPTERS[2].title, 'Aircraft Installation');
  assert.equal(PRESENTATION_CHAPTERS[3].title, 'Onboard Network');
  assert.equal(PRESENTATION_CHAPTERS[4].title, 'Passenger Experience');
  assert.equal(PRESENTATION_CHAPTERS[5].title, 'Performance Demonstration');
  assert.equal(PRESENTATION_CHAPTERS[6].title, 'The Opportunity');
});

test('default Starlink placement uses 2 opposite-facing window units and preserves roof-radome toggle', () => {
  assert.equal(DEFAULT_ANTENNA_PLACEMENT, 'window-array');
  assert.equal(DEFAULT_WINDOW_STATION, 'cabin');
  assert.equal(ANTENNA_PLACEMENT_SPECS['window-array'].stationCount, 2);
  assert.equal(ANTENNA_PLACEMENT_SPECS['window-array'].stations.length, 2);
  assert.match(ANTENNA_PLACEMENT_SPECS['window-array'].summary, /Two opposite-facing/i);
  assert.equal(ANTENNA_PLACEMENT_SPECS['roof-radome'].stationCount, 1);
});

