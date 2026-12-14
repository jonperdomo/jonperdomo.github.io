export const raceLaps = 3;
export const trackHalfWidth = 5;
export const trackLengthX = 110;
export const trackLengthZ = 55;
export const maxRaceSpeed = 24;
export const vehicles = {
  sedan: { name: 'Sedan', color: 0x5c7890, length: 3.8, width: 1.8, cabin: 1.05 }
};
const lapLength = Math.PI * 2;
const raceLength = raceLaps * lapLength;
const segmentCount = 720;
const segmentAngle = lapLength / segmentCount;

export function trackPoint(progress, lane = 0) {
  const angle = progress - Math.PI / 2;
  const dx = trackLengthX * Math.cos(angle);
  const dz = 2 * trackLengthZ * Math.cos(2 * angle);
  const speed = Math.hypot(dx, dz);
  const crossing = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  const bridge = Math.max(0, Math.min(1, (0.65 - crossing) / 0.45));
  const y = 8 * bridge * bridge * (3 - 2 * bridge);
  return {
    x: trackLengthX * Math.sin(angle) - dz / speed * lane,
    y,
    z: trackLengthZ * Math.sin(2 * angle) + dx / speed * lane,
    dx, dz, speed,
    heading: Math.atan2(-dx, -dz)
  };
}

export function trackPitch(progress, heading, lane = 0) {
  const before = trackPoint(progress - 0.001, lane);
  const after = trackPoint(progress + 0.001, lane);
  const dx = after.x - before.x;
  const dz = after.z - before.z;
  const distance = Math.hypot(dx, dz);
  const alignment = (-Math.sin(heading) * dx - Math.cos(heading) * dz) / distance;
  return Math.atan((after.y - before.y) / distance * alignment);
}

const centerline = Array.from({ length: segmentCount + 1 }, (_, index) => trackPoint(index * segmentAngle));
const segmentDistances = [0];
for (let i = 1; i <= segmentCount; i++) {
  const a = centerline[i - 1];
  const b = centerline[i];
  segmentDistances.push(segmentDistances[i - 1] + Math.hypot(b.x - a.x, b.z - a.z));
}
const circuitDistance = segmentDistances[segmentCount];

function trackDistance(progress) {
  const laps = Math.floor(progress / lapLength);
  const position = (progress - laps * lapLength) / segmentAngle;
  const index = Math.min(segmentCount - 1, Math.floor(position));
  const fraction = position - index;
  return laps * circuitDistance + segmentDistances[index] +
    (segmentDistances[index + 1] - segmentDistances[index]) * fraction;
}

function progressAtDistance(distance) {
  const laps = Math.floor(distance / circuitDistance);
  const remaining = distance - laps * circuitDistance;
  let low = 0;
  let high = segmentCount;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (segmentDistances[middle] <= remaining) low = middle;
    else high = middle;
  }
  const fraction = (remaining - segmentDistances[low]) / (segmentDistances[low + 1] - segmentDistances[low]);
  return laps * lapLength + (low + fraction) * segmentAngle;
}

export function nearestTrackPoint(x, z, progress) {
  const center = Math.floor(progress / segmentAngle);
  let closest = null;
  for (let offset = -10; offset <= 10; offset++) {
    const index = center + offset;
    const wrapped = ((index % segmentCount) + segmentCount) % segmentCount;
    const a = centerline[wrapped];
    const b = centerline[wrapped + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const fraction = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    const px = a.x + dx * fraction;
    const pz = a.z + dz * fraction;
    const distance = Math.hypot(x - px, z - pz);
    if (!closest || distance < closest.distance) {
      closest = { x: px, z: pz, y: a.y + (b.y - a.y) * fraction, distance, progress: (index + fraction) * segmentAngle };
    }
  }
  return closest;
}

export function overlapsRaceTrack(bounds) {
  const margin = trackHalfWidth + 1;
  const rectangle = { x: [bounds.minX - margin, bounds.maxX + margin], z: [bounds.minZ - margin, bounds.maxZ + margin] };
  for (let i = 0; i < segmentCount; i++) {
    const a = centerline[i];
    const b = centerline[i + 1];
    let enter = 0;
    let exit = 1;
    for (const axis of ['x', 'z']) {
      const delta = b[axis] - a[axis];
      const [min, max] = rectangle[axis];
      if (Math.abs(delta) < 1e-10) {
        if (a[axis] < min || a[axis] > max) { exit = -1; break; }
      } else {
        const first = (min - a[axis]) / delta;
        const second = (max - a[axis]) / delta;
        enter = Math.max(enter, Math.min(first, second));
        exit = Math.min(exit, Math.max(first, second));
        if (enter > exit) break;
      }
    }
    if (enter <= exit) return true;
  }
  return false;
}

export function createRaceState() {
  const start = trackPoint(0);
  return {
    x: start.x, y: start.y, z: start.z, heading: start.heading, speed: 0, slide: 0,
    progress: 0, elapsed: 0, started: false, finished: false, lastSample: 0,
    samples: [{ time: 0, x: start.x, y: start.y, z: start.z, heading: start.heading }],
    traffic: [
      { lane: -2.5, kind: 'sedan', color: 0xb44e43 },
      { lane: 2.5, kind: 'pickup', color: 0x647e58 },
      { lane: -2, kind: 'van', color: 0xd7d1b6 },
      { lane: 2, kind: 'semi', color: 0x3f6794 },
      { lane: -2.5, kind: 'sedan', color: 0xd0a75c },
      { lane: 2.5, kind: 'pickup', color: 0x74617d }
    ].map((car, index) => ({ ...car, speed: 7, cruiseSpeed: 7, angle: progressAtDistance(circuitDistance * (index + 0.5) / 6) }))
  };
}

function vehicleDimensions(car) {
  return {
    length: car.kind === 'semi' ? 8 : car.kind === 'van' ? 4.4 : car.kind === 'pickup' ? 4.5 : 3.8,
    width: car.kind === 'semi' ? 2.3 : car.kind === 'van' || car.kind === 'pickup' ? 1.95 : 1.8
  };
}

function vehicleContact(player, traffic, car, oldX, oldZ) {
  const playerForward = { x: -Math.sin(player.heading), z: -Math.cos(player.heading) };
  const playerRight = { x: Math.cos(player.heading), z: -Math.sin(player.heading) };
  const trafficForward = { x: -Math.sin(traffic.heading), z: -Math.cos(traffic.heading) };
  const trafficRight = { x: Math.cos(traffic.heading), z: -Math.sin(traffic.heading) };
  const first = vehicleDimensions(player);
  const second = vehicleDimensions(car);
  const dx = player.x - traffic.x;
  const dz = player.z - traffic.z;
  let contact = null;
  for (const axis of [playerForward, playerRight, trafficForward, trafficRight]) {
    const projection = (vector, direction) => Math.abs(vector.x * direction.x + vector.z * direction.z);
    const extent = first.length / 2 * projection(playerForward, axis) + (first.width / 2 + 0.15) * projection(playerRight, axis) +
      second.length / 2 * projection(trafficForward, axis) + (second.width / 2 + 0.15) * projection(trafficRight, axis);
    const distance = dx * axis.x + dz * axis.z;
    const overlap = extent - Math.abs(distance);
    if (overlap <= 0) return null;
    if (!contact || overlap < contact.overlap) {
      const previous = (oldX - traffic.x) * axis.x + (oldZ - traffic.z) * axis.z;
      const sign = Math.sign(distance || previous || 1);
      contact = { x: axis.x * sign, z: axis.z * sign, overlap };
    }
  }
  return contact;
}

function offsetTraffic(car, position, x, z) {
  const laneX = -position.dz / position.speed;
  const laneZ = position.dx / position.speed;
  car.angle = progressAtDistance(trackDistance(car.angle) - x * Math.sin(position.heading) - z * Math.cos(position.heading));
  car.laneOffset = Math.max(-3.3 - car.lane, Math.min(3.3 - car.lane,
    (car.laneOffset || 0) + x * laneX + z * laneZ));
}

function advanceRaceStep(state, keys, dt, onCollision) {
  if (state.finished) return;
  if (!state.started) {
    if (!keys.forward && !keys.back) return;
    state.started = true;
  }
  state.elapsed += dt;
  state.traffic.forEach(car => {
    if (car.cruiseSpeed !== undefined) car.speed += (car.cruiseSpeed - car.speed) * Math.min(1, dt * 0.6);
    car.angle = progressAtDistance(trackDistance(car.angle) + car.speed * dt);
    car.lateralVelocity = (car.lateralVelocity || 0) + (-(car.laneOffset || 0) * 8 - (car.lateralVelocity || 0) * 4) * dt;
    car.laneOffset = Math.max(-3.3 - car.lane, Math.min(3.3 - car.lane, (car.laneOffset || 0) + car.lateralVelocity * dt));
  });
  const throttle = (keys.forward ? 1 : 0) - (keys.back ? 1 : 0);
  state.speed = Math.max(-6, Math.min(maxRaceSpeed, state.speed + (throttle * 19 - state.speed * 0.55) * dt));
  const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  if (Math.abs(state.speed) > 0.2) {
    state.heading += steer * Math.min(Math.abs(state.speed) / 8, 1) * Math.sign(state.speed) * 1.5 * dt;
  }
  state.slide *= Math.exp(-3.5 * dt);
  const oldX = state.x;
  const oldZ = state.z;
  state.x += (-Math.sin(state.heading) * state.speed + Math.cos(state.heading) * state.slide) * dt;
  state.z += (-Math.cos(state.heading) * state.speed - Math.sin(state.heading) * state.slide) * dt;
  let closest = nearestTrackPoint(state.x, state.z, state.progress);
  if (closest.distance > trackHalfWidth - 0.8) {
    const scale = (trackHalfWidth - 0.8) / closest.distance;
    state.x = closest.x + (state.x - closest.x) * scale;
    state.z = closest.z + (state.z - closest.z) * scale;
    state.speed *= 0.97;
  }
  state.traffic.forEach(hit => {
    const position = trackPoint(hit.angle, hit.lane + (hit.laneOffset || 0));
    if (Math.abs(closest.y - position.y) >= 3) return;
    const contact = vehicleContact(state, position, hit, oldX, oldZ);
    if (!contact) return;
    const { x: nx, z: nz } = contact;
    const forwardX = -Math.sin(state.heading);
    const forwardZ = -Math.cos(state.heading);
    const rightX = Math.cos(state.heading);
    const rightZ = -Math.sin(state.heading);
    let vx = forwardX * state.speed + rightX * state.slide;
    let vz = forwardZ * state.speed + rightZ * state.slide;
    const trafficX = -Math.sin(position.heading) * hit.speed;
    const trafficZ = -Math.cos(position.heading) * hit.speed;
    const impact = Math.max(0, -((vx - trafficX) * nx + (vz - trafficZ) * nz)) * 0.6;
    if (onCollision && impact > 0.25) onCollision(impact, position.x, position.z);
    vx += impact * nx;
    vz += impact * nz;
    state.speed = Math.max(-6, Math.min(maxRaceSpeed, vx * forwardX + vz * forwardZ));
    state.slide = Math.max(-8, Math.min(8, vx * rightX + vz * rightZ));
    const laneX = -position.dz / position.speed;
    const laneZ = position.dx / position.speed;
    hit.speed = Math.max(-6, Math.min(maxRaceSpeed, hit.speed - impact *
      (nx * -Math.sin(position.heading) + nz * -Math.cos(position.heading))));
    hit.lateralVelocity = (hit.lateralVelocity || 0) - impact * (nx * laneX + nz * laneZ);
    state.x += nx * (contact.overlap + 0.001);
    state.z += nz * (contact.overlap + 0.001);
    closest = nearestTrackPoint(state.x, state.z, state.progress);
    if (closest.distance > trackHalfWidth - 0.8) {
      const scale = (trackHalfWidth - 0.8) / closest.distance;
      state.x = closest.x + (state.x - closest.x) * scale;
      state.z = closest.z + (state.z - closest.z) * scale;
    }
    const remaining = vehicleContact(state, position, hit, oldX, oldZ);
    if (remaining) {
      offsetTraffic(hit, position, -remaining.x * (remaining.overlap + 0.001), -remaining.z * (remaining.overlap + 0.001));
    }
  });
  state.traffic.forEach((car, index) => {
    state.traffic.slice(index + 1).forEach(other => {
      const a = trackPoint(car.angle, car.lane + (car.laneOffset || 0));
      const b = trackPoint(other.angle, other.lane + (other.laneOffset || 0));
      if (Math.abs(a.y - b.y) >= 3) return;
      const contact = vehicleContact({ ...a, kind: car.kind }, b, other, a.x, a.z);
      if (!contact) return;
      const vx = -Math.sin(a.heading) * car.speed + Math.cos(a.heading) * (car.lateralVelocity || 0) -
        (-Math.sin(b.heading) * other.speed + Math.cos(b.heading) * (other.lateralVelocity || 0));
      const vz = -Math.cos(a.heading) * car.speed - Math.sin(a.heading) * (car.lateralVelocity || 0) -
        (-Math.cos(b.heading) * other.speed - Math.sin(b.heading) * (other.lateralVelocity || 0));
      const impulse = Math.max(0, -(vx * contact.x + vz * contact.z)) * 0.6;
      if (onCollision && impulse > 0.25) onCollision(impulse, (a.x + b.x) / 2, (a.z + b.z) / 2);
      car.speed = Math.max(-6, Math.min(maxRaceSpeed, car.speed + impulse *
        (-contact.x * Math.sin(a.heading) - contact.z * Math.cos(a.heading))));
      other.speed = Math.max(-6, Math.min(maxRaceSpeed, other.speed - impulse *
        (-contact.x * Math.sin(b.heading) - contact.z * Math.cos(b.heading))));
      car.lateralVelocity = (car.lateralVelocity || 0) + impulse *
        (contact.x * Math.cos(a.heading) - contact.z * Math.sin(a.heading));
      other.lateralVelocity = (other.lateralVelocity || 0) - impulse *
        (contact.x * Math.cos(b.heading) - contact.z * Math.sin(b.heading));
      const separation = (contact.overlap + 0.002) / 2;
      offsetTraffic(car, a, contact.x * separation, contact.z * separation);
      offsetTraffic(other, b, -contact.x * separation, -contact.z * separation);
    });
  });
  closest = nearestTrackPoint(state.x, state.z, state.progress);
  state.y = closest.y;
  state.progress = Math.max(-lapLength, closest.progress);
  state.finished = state.progress >= raceLength;
  if (state.finished || state.elapsed - state.lastSample >= 0.1) {
    state.samples.push({ time: state.elapsed, x: state.x, y: state.y, z: state.z, heading: state.heading });
    state.lastSample = state.elapsed;
  }
}

export function advanceRace(state, keys, dt, onCollision) {
  const steps = Math.max(1, Math.ceil(dt / 0.025));
  for (let i = 0; i < steps && !state.finished; i++) advanceRaceStep(state, keys, dt / steps, onCollision);
}

export function raceLap(state) {
  return Math.min(raceLaps, Math.max(1, Math.floor(state.progress / lapLength) + 1));
}

export function ghostPosition(samples, time) {
  if (!samples || !samples.length || time > samples[samples.length - 1].time) return null;
  let low = 0;
  let high = samples.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (samples[middle].time < time) low = middle + 1;
    else high = middle;
  }
  const end = samples[low];
  if (!low) return end;
  const start = samples[low - 1];
  const fraction = (time - start.time) / (end.time - start.time);
  const turn = Math.atan2(Math.sin(end.heading - start.heading), Math.cos(end.heading - start.heading));
  return {
    x: start.x + (end.x - start.x) * fraction,
    y: start.y + (end.y - start.y) * fraction,
    z: start.z + (end.z - start.z) * fraction,
    heading: start.heading + turn * fraction
  };
}
