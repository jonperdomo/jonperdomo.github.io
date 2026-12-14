import { advanceRace, createRaceState, ghostPosition, nearestTrackPoint, overlapsRaceTrack, raceLap, trackHalfWidth, trackPitch, trackPoint } from './racing';

test('road clearance checks the entire footprint rather than just its center', () => {
  expect(overlapsRaceTrack({ minX: -2, maxX: 2, minZ: -2, maxZ: 2 })).toBe(true);
  expect(overlapsRaceTrack({ minX: -2, maxX: 2, minZ: 90, maxZ: 94 })).toBe(false);
  expect(overlapsRaceTrack({ minX: -120, maxX: 120, minZ: -60, maxZ: 60 })).toBe(true);
});

test('figure-eight crossing has separate bridge and ground levels', () => {
  const bridge = trackPoint(Math.PI / 2);
  const ground = trackPoint(3 * Math.PI / 2);
  expect(bridge.x).toBeCloseTo(ground.x);
  expect(bridge.z).toBeCloseTo(ground.z);
  expect(bridge.y - ground.y).toBeGreaterThan(7);
  expect(nearestTrackPoint(bridge.x, bridge.z, Math.PI / 2).y).toBeGreaterThan(7);
  expect(nearestTrackPoint(ground.x, ground.z, 3 * Math.PI / 2).y).toBeLessThan(1);
});

test('bridge pitch follows the slope and the direction the car faces', () => {
  const uphill = Math.PI / 2 - 0.4;
  const downhill = Math.PI / 2 + 0.4;
  expect(trackPitch(uphill, trackPoint(uphill).heading)).toBeGreaterThan(0.1);
  expect(trackPitch(downhill, trackPoint(downhill).heading)).toBeLessThan(-0.1);
  expect(trackPitch(uphill, trackPoint(uphill).heading + Math.PI)).toBeLessThan(-0.1);
  expect(trackPitch(uphill, trackPoint(uphill).heading + Math.PI / 2)).toBeCloseTo(0);
  expect(trackPitch(Math.PI / 2, trackPoint(Math.PI / 2).heading)).toBeCloseTo(0);
});

test('accelerates, steers and keeps the car on the track', () => {
  const state = createRaceState();
  state.traffic = [];
  advanceRace(state, {}, 1);
  expect(state.elapsed).toBe(0);
  for (let i = 0; i < 80; i++) advanceRace(state, { forward: true, left: true }, 0.05);
  expect(state.elapsed).toBeCloseTo(4);
  expect(nearestTrackPoint(state.x, state.z, state.progress).distance).toBeLessThanOrEqual(trackHalfWidth - 0.8 + 1e-8);
  expect(state.samples.length).toBeGreaterThan(1);
});

test('traffic blocks the player and a finish records the completed run', () => {
  const blocked = createRaceState();
  blocked.speed = 12;
  blocked.traffic = [{ angle: 0.04, lane: 0, speed: 0 }];
  advanceRace(blocked, { forward: true }, 0.05);
  expect(blocked.speed).toBeLessThan(12);
  expect(blocked.traffic[0].speed).toBeGreaterThan(0);

  const state = createRaceState();
  state.traffic = [];
  state.started = true;
  state.progress = Math.PI * 6 - 0.002;
  const nearFinish = trackPoint(state.progress);
  Object.assign(state, { x: nearFinish.x, y: nearFinish.y, z: nearFinish.z, heading: nearFinish.heading, speed: 15 });
  advanceRace(state, { forward: true }, 0.05);
  expect(state.finished).toBe(true);
  expect(raceLap(state)).toBe(3);
  expect(state.samples[state.samples.length - 1].time).toBe(state.elapsed);
  const elapsed = state.elapsed;
  advanceRace(state, { forward: true }, 0.05);
  expect(state.elapsed).toBe(elapsed);
});

test('reports actual player and traffic impacts, but not separated cars', () => {
  const impact = jest.fn();
  const state = createRaceState();
  state.speed = 12;
  state.traffic = [{ angle: 0.04, lane: 0, speed: 0 }];
  advanceRace(state, { forward: true }, 0.05, impact);
  expect(impact).toHaveBeenCalledWith(expect.any(Number), expect.any(Number), expect.any(Number));
  expect(impact.mock.calls[0][0]).toBeGreaterThan(0.25);

  impact.mockClear();
  const start = trackPoint(Math.PI);
  Object.assign(state, { x: start.x, y: start.y, z: start.z, heading: start.heading, progress: Math.PI, speed: 0, started: true });
  state.traffic = [{ angle: 0.1, lane: 0, speed: 15 }, { angle: 0.15, lane: 0, speed: 2 }];
  for (let i = 0; i < 25; i++) advanceRace(state, {}, 0.05, impact);
  expect(impact).toHaveBeenCalled();

  impact.mockClear();
  state.traffic = [];
  advanceRace(state, {}, 0.05, impact);
  expect(impact).not.toHaveBeenCalled();
});

test.each([['sedan', 3.75], ['semi', 5.85]])(
  'keeps a moving player behind a stationary %s without overlapping it', (kind, minimumGap) => {
    const state = createRaceState();
    state.traffic = [{ angle: 0.07, lane: 0, speed: 0, kind }];
    for (let i = 0; i < 35; i++) {
      advanceRace(state, { forward: true }, 0.05);
      const car = state.traffic[0];
      const position = trackPoint(car.angle, car.lane + (car.laneOffset || 0));
      expect(Math.hypot(state.x - position.x, state.z - position.z)).toBeGreaterThan(minimumGap);
      expect(state.z).toBeGreaterThan(position.z);
    }
  }
);

test('separates faster traffic from slower traffic', () => {
  const state = createRaceState();
  state.started = true;
  const start = trackPoint(Math.PI);
  Object.assign(state, { x: start.x, y: start.y, z: start.z, heading: start.heading, progress: Math.PI });
  state.traffic = [{ angle: 0.10, lane: 0, speed: 15 }, { angle: 0.15, lane: 0, speed: 2 }];
  for (let i = 0; i < 25; i++) {
    advanceRace(state, {}, 0.05);
    const [first, second] = state.traffic.map(car => trackPoint(car.angle, car.lane + (car.laneOffset || 0)));
    expect(Math.hypot(first.x - second.x, first.z - second.z)).toBeGreaterThan(3.7);
    expect(state.traffic[0].angle).toBeLessThan(state.traffic[1].angle);
  }
  expect(state.traffic[0].speed).toBeLessThan(15);
  expect(state.traffic[1].speed).toBeGreaterThan(2);
});

test('allows cars to pass in adjacent lanes without a collision', () => {
  const state = createRaceState();
  const start = trackPoint(0, -2.5);
  Object.assign(state, { x: start.x, y: start.y, z: start.z, heading: start.heading, started: true });
  state.traffic = [{ angle: 0, lane: 2.5, speed: 0 }];
  advanceRace(state, {}, 0.05);
  expect(state.x).toBeCloseTo(start.x);
  expect(state.z).toBeCloseTo(start.z);
  expect(state.traffic[0].speed).toBe(0);
});

test('does not tunnel through traffic during a long frame', () => {
  const state = createRaceState();
  state.started = true;
  state.speed = 24;
  state.traffic = [{ angle: 0.09, lane: 0, speed: 0 }];
  advanceRace(state, { forward: true }, 0.5);
  const car = state.traffic[0];
  const position = trackPoint(car.angle, car.lane + (car.laneOffset || 0));
  expect(state.progress).toBeLessThan(car.angle);
  expect(Math.hypot(state.x - position.x, state.z - position.z)).toBeGreaterThan(3.7);
});

test('does not collide with traffic on the other level of the crossing', () => {
  const state = createRaceState();
  const bridge = trackPoint(Math.PI / 2);
  Object.assign(state, { x: bridge.x, y: bridge.y, z: bridge.z, heading: bridge.heading,
    progress: Math.PI / 2, started: true });
  state.traffic = [{ angle: Math.PI * 1.5, lane: 0, speed: 0 }];
  advanceRace(state, {}, 0.05);
  expect(state.speed).toBe(0);
  expect(state.x).toBeCloseTo(bridge.x);
  expect(state.z).toBeCloseTo(bridge.z);
});

test('traffic hitting a stationary car pushes it forward', () => {
  const state = createRaceState();
  state.started = true;
  state.traffic = [{ angle: -0.035, lane: 0, speed: 14 }];
  const start = { x: state.x, z: state.z };
  for (let i = 0; i < 30; i++) advanceRace(state, {}, 0.05);
  expect(Math.hypot(state.x - start.x, state.z - start.z)).toBeGreaterThan(1);
  expect(state.speed).toBeGreaterThan(0);
});

test('accelerates and ignores the former drift control', () => {
  const state = createRaceState();
  const comparison = createRaceState();
  state.traffic = [];
  comparison.traffic = [];
  for (let i = 0; i < 20; i++) advanceRace(state, { forward: true }, 0.05);
  expect(state.speed).toBeGreaterThan(12);
  for (let i = 0; i < 20; i++) advanceRace(comparison, { forward: true }, 0.05);
  for (let i = 0; i < 10; i++) {
    advanceRace(state, { forward: true, left: true, drift: true }, 0.05);
    advanceRace(comparison, { forward: true, left: true }, 0.05);
  }
  expect(state).toEqual(comparison);
});

test('traffic remains spaced apart while it circulates', () => {
  const state = createRaceState();
  state.started = true;
  for (let i = 0; i < 2000; i++) {
    advanceRace(state, {}, 0.05);
    if (i % 20) continue;
    state.traffic.forEach((car, index) => {
      const a = trackPoint(car.angle, car.lane + (car.laneOffset || 0));
      state.traffic.slice(index + 1).forEach(other => {
        const b = trackPoint(other.angle, other.lane + (other.laneOffset || 0));
        if (Math.abs(a.y - b.y) < 3) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(10);
      });
    });
  }
});

test('a complete three-lap drive can finish and reversing does not count as progress', () => {
  const state = createRaceState();
  state.traffic = [];
  advanceRace(state, { back: true }, 0.05);
  expect(state.progress).toBeLessThan(0);
  for (let i = 0; i < 12000 && !state.finished; i++) {
    const ahead = trackPoint(state.progress + 0.04);
    const target = Math.atan2(-(ahead.x - state.x), -(ahead.z - state.z));
    const difference = Math.atan2(Math.sin(target - state.heading), Math.cos(target - state.heading));
    advanceRace(state, { forward: true, left: difference > 0.03, right: difference < -0.03 }, 0.05);
  }
  expect(state.finished).toBe(true);
  expect(state.elapsed).toBeGreaterThan(10);
});

test('ghost replay interpolates movement and turns, then disappears', () => {
  const samples = [
    { time: 0, x: 0, y: 0, z: 0, heading: Math.PI - 0.1 },
    { time: 2, x: 4, y: 8, z: 2, heading: -Math.PI + 0.1 }
  ];
  expect(ghostPosition(samples, 0)).toEqual(samples[0]);
  const middle = ghostPosition(samples, 1);
  expect(middle.x).toBeCloseTo(2);
  expect(middle.z).toBeCloseTo(1);
  expect(middle.y).toBeCloseTo(4);
  expect(Math.abs(middle.heading)).toBeCloseTo(Math.PI);
  expect(ghostPosition(samples, 3)).toBeNull();
});
