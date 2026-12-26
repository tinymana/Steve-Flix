import type { AthleteState, Collider, Goal, Mover, SurfaceId, Vec3 } from '../sim/types.ts';
import { makeAthlete, makeStats } from '../sim/athlete.ts';
import { SOLUTIONS } from './trickSolutions.ts';
/** 50 hand-placed physics puzzles. Everyone plays them with the same fixed Steve, so only aim and timing matter. */
export interface Trick { id: number; name: string; hint: string; surface: SurfaceId; colliders: Collider[]; goals: Goal[]; stars: 1 | 2 | 3 | 4; sol?: [yaw: number, pitch: number, tension: number, t0: number] }
export const TRICK_ATHLETE: AthleteState = makeAthlete(makeStats(k => (k === 'flexibility' ? 88 : k === 'accuracy' ? 97 : k === 'grip' ? 80 : 60)));
const wall = (x: number, y: number, z: number, w: number, h: number, yaw = 0, surface: SurfaceId = 'wood', move?: Mover): Collider => ({ type: 'box', pos: [x, y, z], size: [w, h, .8], yaw, surface, look: 'wall', ...(move && { move }) });
const slab = (x: number, y: number, z: number, w: number, d: number, tilt = 0, yaw = 0, surface: SurfaceId = 'wood', move?: Mover): Collider => ({ type: 'box', pos: [x, y, z], size: [w, .7, d], tilt, yaw, surface, look: 'slab', ...(move && { move }) });
const pad = (x: number, z: number, w = 6, d = 6, y = .3): Collider => ({ type: 'box', pos: [x, y, z], size: [w, .7, d], surface: 'trampoline', look: 'pad' });
const ball = (x: number, y: number, z: number, r: number, move?: Mover): Collider => ({ type: 'ball', pos: [x, y, z], r, surface: 'wood', look: 'ball', ...(move && { move }) });
const fan = (x: number, y: number, z: number, s: Vec3, push: Vec3): Collider => ({ type: 'fan', pos: [x, y, z], size: s, push });
const bin = (x: number, z: number, r = 1.8, h = 2.4, y = 0, move?: Mover): Goal => ({ type: 'bin', pos: [x, y, z], r, h, ...(move && { move }) });
const hoop = (x: number, y: number, z: number, r = 2.2, yaw = 0, move?: Mover): Goal => ({ type: 'hoop', pos: [x, y, z], r, yaw, ...(move && { move }) });
const stick = (x: number, y: number, z: number, w = 3.4, h = 3.4, yaw = 0, move?: Mover): Goal => ({ type: 'stick', pos: [x, y, z], size: [w, h, .6], yaw, ...(move && { move }) });
const side = (amp: number, period: number, phase = 0): Mover => ({ axis: [1, 0, 0], amp, period, phase }); const lift = (amp: number, period: number, phase = 0): Mover => ({ axis: [0, 1, 0], amp, period, phase }); const fore = (amp: number, period: number, phase = 0): Mover => ({ axis: [0, 0, 1], amp, period, phase }); const turn = (spin: number): Mover => ({ axis: [0, 0, 0], amp: 0, period: 1, spin });
type T = [name: string, hint: string, stars: Trick['stars'], colliders: Collider[], goals: Goal[], surface?: SurfaceId];
const D: T[] = [
  ['Trash Day', 'It is a bin. You are a finger. Work it out.', 1, [], [bin(0, 16, 2.4)]],
  ['Over the Fence', 'Up and over. Neighbors are watching.', 1, [wall(0, 3, 9, 16, 6)], [bin(0, 18, 2.4)]],
  ['Fridge Art', 'Stick it on the magnet board.', 1, [], [stick(0, 4, 22, 5, 5)]],
  ['Circus Dog', 'Through the hoop, whatever happens after.', 1, [], [hoop(0, 7, 14, 2.8)]],
  ['Left at the Lamp', 'The bin is not where you are facing.', 1, [ball(0, 3, 14, 2.4)], [bin(8, 24, 2.4)]],
  ['Hoop Dreams', 'Hoop first. Bin second.', 2, [], [hoop(0, 9, 10, 2.8), bin(0, 23, 2.4)]],
  ['Bank Manager', 'Off the backboard and in.', 2, [wall(0, 6, 20, 10, 12)], [bin(0, 16.6, 2.2)]],
  ['Low Ceiling', 'Flat and fast.', 2, [slab(0, 6.4, 14, 14, 18)], [stick(0, 3, 30, 5, 5)]],
  ['Trampoline Aunt', 'Bounce it in. She insists.', 2, [pad(0, 14, 8, 8)], [bin(0, 27, 2.8, 2.6)]],
  ['Moving Day', 'The bin will not wait.', 2, [], [bin(0, 22, 2.6, 2.4, 0, side(6, 5))]],
  ['The Mail Slot', 'Straight through the gap.', 2, [wall(-5.5, 5, 12, 8, 10), wall(5.5, 5, 12, 8, 10)], [stick(0, 5, 26, 4, 4)]],
  ['Second Story', 'Top shelf. Do not break anything.', 2, [slab(0, 8, 24, 8, 8)], [bin(0, 24, 2.2, 2, 8.35)]],
  ['Billiards', 'Side wall, then bin.', 2, [wall(8, 5, 16, 16, 10, 90)], [bin(-5, 28, 2.8)]],
  ['Fan Club', 'Let the fan push it across.', 2, [fan(0, 6, 16, [14, 14, 10], [24, 0, 0])], [bin(9, 30, 2.8)]],
  ['Headwind Harry', 'It is going to come back at you.', 2, [fan(0, 9, 20, [16, 18, 12], [0, 0, -26])], [bin(0, 26, 2.6)]],
  ['Three-Ring Circus', 'Three hoops. One flick.', 2, [], [hoop(0, 7.5, 8, 2.8), hoop(0, 11.5, 18, 3), hoop(0, 9, 30, 3)]],
  ['Down the Chimney', 'High. Higher. Now drop.', 3, [wall(0, 7, 13, 12, 14), wall(0, 5, 21, 12, 10)], [bin(0, 17, 2.4)]],
  ['The Revolving Door', 'Time it.', 2, [{ type: 'box', pos: [0, 4, 14], size: [9, 8, .7], surface: 'metal', look: 'wall', move: turn(1.4) }], [stick(0, 5, 27, 5, 5)]],
  ['Ski Jump', 'Land on the ramp. Let the ramp do the talking.', 3, [slab(0, 2.2, 15, 8, 9, -28, 0, 'ice')], [bin(0, 30, 3.4, 2.6)]],
  ['Sticky Bus', 'Tag the moving target.', 2, [], [stick(0, 4, 26, 5, 4, 0, side(9, 6))]],
  ['Double Bounce', 'Pad, pad, bin.', 3, [pad(0, 12, 8, 7), pad(0, 24, 9, 9)], [bin(0, 38, 3.4, 2.6)]],
  ['The Pinball', 'Two bumpers guard the door.', 2, [ball(-4, 4, 14, 2.4), ball(4, 4, 14, 2.4)], [bin(0, 24, 2.4)]],
  ['Window Washer', 'The window goes up and down. You go through.', 2, [wall(0, 2, 16, 14, 4), wall(0, 15, 16, 14, 8)], [hoop(0, 7.5, 16, 2.4), stick(0, 6, 30, 7, 7)]],
  ['Elevator Pitch', 'Catch it on the way up.', 2, [], [stick(0, 9, 24, 5, 4, 0, lift(6, 6))]],
  ['Corner Pocket', 'Two walls make a corner. A corner makes a point.', 3, [wall(9, 5, 18, 18, 10, 90), wall(0, 5, 27, 18, 10)], [bin(5, 22, 2.6)]],
  ['Limbo', 'How low can you go?', 2, [slab(0, 5, 10, 12, 4), slab(0, 5, 20, 12, 4)], [stick(0, 2.6, 28, 5, 4)]],
  ['Updraft', 'The floor fan has opinions.', 3, [fan(0, 7, 14, [10, 14, 10], [0, 20, 0]), slab(0, 14, 32, 9, 9)], [bin(0, 32, 2.8, 2, 14.35)]],
  ['Crosstown Traffic', 'Three trucks. One gap.', 3, [wall(0, 4, 10, 6, 8, 0, 'metal', side(7, 4)), wall(0, 4, 16, 6, 8, 0, 'metal', side(7, 5, .3)), wall(0, 4, 22, 6, 8, 0, 'metal', side(7, 4.5, .6))], [stick(0, 4, 29, 6, 6)]],
  ['Behind You', 'The wall is your friend. The bin is behind it, sort of.', 3, [wall(0, 8, 26, 14, 16)], [bin(0, 13, 2.8)]],
  ['Around the World', 'Hoop on the left, bin on the right.', 3, [wall(9, 6, 20, 20, 12, 65)], [bin(-6, 27, 3)]],
  ['The Accountant', 'Low bin, tall lip, no drama.', 2, [wall(0, 4.5, 18, 8, 9)], [bin(0, 21.5, 2.2, 1.8)]],
  ['Bouncy Castle', 'Everything is a trampoline if you are brave.', 3, [pad(0, 18, 20, 14), wall(0, 5, 27, 16, 10)], [bin(0, 36, 3.4)]],
  ['Frogger', 'Across the road and into the pond bin.', 3, [wall(0, 3, 9, 7, 6, 0, 'metal', side(6, 3.4)), ball(0, 9, 17, 2, side(6, 4, .4))], [bin(0, 27, 2.4)]],
  ['Shooting Star', 'Hoop at the very top of the arc.', 3, [], [hoop(0, 17, 17, 2.6), bin(0, 34, 2.8)]],
  ['Pendulum', 'Swing, swing, now.', 3, [ball(0, 6, 16, 3, side(7, 3.6)), ball(0, 7, 22, 3, side(7, 3.6, .5))], [stick(0, 5, 30, 4, 4)]],
  ['Garage Sale', 'Over the junk, under the door.', 3, [wall(0, 2.5, 12, 14, 5), wall(0, 14, 20, 14, 9)], [bin(0, 28, 2.4)]],
  ['Ice Rink', 'Bank it off the frozen wall.', 3, [wall(-9, 6, 20, 26, 12, 90, 'ice')], [bin(6, 34, 3)]],
  ['Chimney Sweep', 'Between the towers.', 3, [wall(-3.6, 9, 20, 4, 18), wall(3.6, 9, 20, 4, 18)], [bin(0, 33, 2.4)]],
  ['Runaway Bin', 'It is getting closer. Then it is not.', 3, [], [bin(0, 26, 2.4, 2.4, 0, fore(9, 6))]],
  ['Windmill', 'Crazy golf rules apply.', 3, [{ type: 'box', pos: [0, 8, 18], size: [1.6, 15, .7], surface: 'wood', look: 'wall', move: side(5, 2.6) }, wall(-7.5, 5, 18, 5, 10), wall(7.5, 5, 18, 5, 10)], [bin(0, 29, 2.4)]],
  ['The Skylight', 'Land it through the roof.', 3, [slab(-6, 10, 22, 8, 12), slab(6, 10, 22, 8, 12), wall(0, 5, 15, 20, 10)], [bin(0, 22, 2.6)]],
  ['Air Mail', 'Two fans, opposite moods.', 4, [fan(0, 7, 11, [14, 14, 7], [30, 0, 0]), fan(0, 7, 23, [18, 14, 9], [-34, 0, 0])], [stick(0, 5, 33, 5, 5)]],
  ['Hopscotch', 'Three pads, then heaven.', 4, [pad(0, 10, 6, 5), pad(0, 20, 7, 7), pad(0, 32, 9, 9)], [bin(0, 45, 3.8, 2.6)]],
  ['Keyhole Surgery', 'A very small hoop.', 4, [wall(0, 2.2, 18, 12, 4.4), wall(0, 13.4, 18, 12, 9)], [hoop(0, 6.6, 18, 1.5), bin(0, 27, 2.4)]],
  ['Bank Holiday', 'Backboard, floor pad, bin. In that order.', 4, [wall(0, 9, 28, 14, 18, 0, 'metal'), pad(0, 20, 12, 9)], [bin(0, 11, 3)]],
  ['Rush Hour', 'Everything moves. You do not.', 4, [ball(0, 5, 10, 2, side(5, 3)), ball(0, 8, 17, 2.4, side(6, 3.7, .4)), wall(0, 5, 24, 5, 10, 0, 'metal', side(6, 4.4, .2))], [bin(0, 31, 2.6, 2.4, 0, side(4, 6))]],
  ['The Tightrope', 'Narrow shelf. Long way down.', 4, [slab(0, 12, 30, 3.2, 18)], [stick(0, 14, 36, 3, 3)]],
  ['Full Court Press', 'From one end to the other.', 3, [], [hoop(0, 16, 26, 3), bin(0, 56, 3)]],
  ['Needle and Thread', 'Three hoops. None of them agree.', 4, [], [hoop(-1.4, 8, 9, 1.9), hoop(-3, 12.4, 19, 2.1), hoop(-5, 9.6, 32, 2.3)]],
  ['The Philosopher', 'If you can solve this you no longer need to.', 4, [wall(0, 4, 9, 10, 8), { type: 'box', pos: [0, 12, 22], size: [10, 6, .7], surface: 'metal', look: 'wall', move: side(8, 4) }, fan(0, 8, 30, [16, 16, 8], [-22, 0, 0])], [hoop(0, 15, 14, 3), bin(-3, 38, 3)]],
];
export const TRICKS: Trick[] = D.map(([name, hint, stars, colliders, goals, surface], i) => ({ id: i + 1, name, hint, stars, colliders, goals, surface: surface ?? 'track', ...(SOLUTIONS[i + 1] && { sol: SOLUTIONS[i + 1]! }) }));
