// Every tuning number for the flick lives here. See GAME_BALANCE.md for what each one does.
export const BALANCE = {
  gravity: 9.81,
  dt: 1 / 120,
  maxTime: 24,
  releaseHeight: 2.15,
  launch: {
    baseSpeed: 11.7,          // m/s with zero power
    speedPerPower: 0.266,     // m/s per point of POWER
    techniqueFloor: 0.9,      // share of energy transferred with zero TECHNIQUE
    techniqueGain: 0.1,
    flexFloor: 0.975,         // FLEXIBILITY lets the finger store more tension
    flexGain: 0.05,
    tensionExp: 0.8,
    overBonus: 0.17,          // extra speed per unit of tension past 1.0 (max 0.25 past)
    maxTension: 1.25,
    fatigueLoss: 0.13,        // speed lost at 100 fatigue with zero STAMINA
    massExp: 0.06,
    yawNoise: 3.1,            // degrees of 1-sigma scatter with zero ACCURACY
    pitchNoise: 1.6,
    releaseYaw: 5.5,          // degrees of pull per window of release error
    slipBase: 0.85,
    maxYaw: 35,
  },
  release: {
    windowBase: 0.17, windowFocus: 0.12, pressureCost: 0.06,
    // [error in windows, speed multiplier]
    curve: [[0, 1.032], [0.14, 1.026], [0.38, 1.0], [0.7, 0.95], [1.1, 0.885], [2.4, 0.68], [4, 0.45], [9, 0.34]] as [number, number][],
    grades: [[0.14, 'LEGENDARY'], [0.38, 'PERFECT'], [0.7, 'GREAT'], [1.1, 'GOOD'], [2.4, 'EARLY_LATE']] as [number, string][],
    sweepSeconds: 1.15,       // time for the marker to cross the gauge once
  },
  air: { k: 0.00335, magnus: 0.0021, spinDecay: 0.12 },
  sector: 14,                 // legal landing sector, degrees each side of center
  wr: { long: 127.84, high: 64.9, precision: 262, rapid: 292, basketball: 160, trick: 275, sync: 126.5, obstacle: 151.2, golden: 972 } as Record<string, number>,
};
export type Grade = 'LEGENDARY' | 'PERFECT' | 'GREAT' | 'GOOD' | 'EARLY' | 'LATE' | 'DISASTROUS';
