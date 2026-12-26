export type EventId = 'long' | 'high' | 'precision' | 'rapid' | 'basketball' | 'trick' | 'sync' | 'obstacle' | 'golden';
export interface EventDef { id: EventId; name: string; unit: string; decimals: number; agg: 'best' | 'sum'; attempts: number; blurb: string; how: string; holder: string; year: number; icon: string }
export const EVENTS: EventDef[] = [
  { id: 'long', name: 'Long Flick', unit: 'm', decimals: 2, agg: 'best', attempts: 3, blurb: 'The one that matters. Greatest legal distance to first impact.', how: 'Stay inside the sector. Best of three counts.', holder: 'ivan', year: 2023, icon: '↗' },
  { id: 'high', name: 'High Flick', unit: 'm', decimals: 2, agg: 'best', attempts: 3, blurb: 'Straight up. Highest altitude wins.', how: 'Aim steep. FLEXIBILITY raises your maximum angle.', holder: 'femi-flicksworth', year: 2024, icon: '↑' },
  { id: 'precision', name: 'Precision Flick', unit: 'pts', decimals: 0, agg: 'sum', attempts: 3, blurb: 'Three targets, each further and smaller than the last.', how: 'First bounce counts. Power sets the distance, so ease off.', holder: 'jcvd', year: 2022, icon: '◎' },
  { id: 'rapid', name: 'Rapid Flick', unit: 'pts', decimals: 0, agg: 'best', attempts: 1, blurb: 'Thirty seconds. As many as you can load.', how: 'Pull, release, repeat. Clean releases score more.', holder: 'jimmy-jab', year: 2021, icon: '»' },
  { id: 'basketball', name: 'Booger Basketball', unit: 'pts', decimals: 0, agg: 'sum', attempts: 3, blurb: 'Three bins. Further bins pay more.', how: 'High arcs drop in. Flat ones hit the rim.', holder: 'kim-ji-tip', year: 2024, icon: '⌂' },
  { id: 'trick', name: 'Trick Flick', unit: 'pts', decimals: 0, agg: 'sum', attempts: 3, blurb: 'Walls, ramps, fans. One try at each.', how: 'Find the line, trust the line.', holder: 'carlos-catarro', year: 2023, icon: '∿' },
  { id: 'sync', name: 'Synchronized Flicking', unit: 'pts', decimals: 1, agg: 'best', attempts: 3, blurb: 'Two fingers, one moment.', how: 'Release dead center to match your partner. Distance multiplies.', holder: 'yuki-tsum', year: 2020, icon: '‖' },
  { id: 'obstacle', name: 'Obstacle Flick', unit: 'pts', decimals: 1, agg: 'best', attempts: 3, blurb: 'Through the hoops, around the hazards.', how: 'Distance plus 12 per hoop. Obstacles keep moving, so watch the gap.', holder: 'phantom', year: 2024, icon: '⊚' },
  { id: 'golden', name: 'The Golden Flick', unit: 'pts', decimals: 0, agg: 'best', attempts: 3, blurb: 'Distance, accuracy, technique and consistency, judged together.', how: 'Land long, land centerd, release clean, then do it again.', holder: 'ivan', year: 2024, icon: '★' },
];
export const eventById = (id: EventId) => EVENTS.find(e => e.id === id)!;
export const fmtScore = (id: EventId, v: number) => `${v.toFixed(eventById(id).decimals)}${eventById(id).unit === 'm' ? ' m' : ''}`;
