import * as THREE from 'three';
import { advanceRace, createRaceState, ghostPosition, nearestTrackPoint, overlapsRaceTrack, raceLap, trackHalfWidth, trackLengthX, trackLengthZ, trackPitch, trackPoint, vehicles } from './racing';

const campusSpacing = 1.55 * 2 / 3;
const playerCollisionMargin = 0.6;
const raceDoorWidth = 1.6;
const courtThemes = {
  drexel: { paint: 0x07294d, accent: 0xffc600, seats: 0x12375a, wall: 0x687987 },
  penn: { paint: 0x011f5b, accent: 0x990000, seats: 0x243b62, wall: 0x827c79 },
  unc: { paint: 0x4b9cd3, accent: 0xffffff, seats: 0x73b5de, wall: 0x9caeb9 },
  pitt: { paint: 0x003594, accent: 0xffb81c, seats: 0x164287, wall: 0x7d8992 },
  duke: { paint: 0x003087, accent: 0xffffff, seats: 0x173b78, wall: 0x778490 }
};
export const campusBounds = { minX: -52 * campusSpacing, maxX: 52 * campusSpacing, minZ: -47 * campusSpacing, maxZ: 49 * campusSpacing };
export const campusStart = { x: 0, z: 43 * campusSpacing };
export const mascots = {
  dragon: { name: 'Dragon', shirt: 0x07294d, skin: 0x5c9562 },
  quaker: { name: 'Colonial Traveler', shirt: 0x174a93, skin: 0xd8ad8b },
  ram: { name: 'Ram', shirt: 0x4b9cd3, skin: 0xe7d9bb },
  panther: { name: 'Panther', shirt: 0x003594, skin: 0xb47c38 },
  devil: { name: 'Blue Horned Character', shirt: 0x003087, skin: 0x5987c1 },
  robot: { name: 'AI Robot', shirt: 0x587488, skin: 0xbacbd1 }
};

const campusLayouts = {
  drexel: {
    name: 'Drexel & Penn',
    location: 'Philadelphia, Pennsylvania',
    mascot: 'dragon',
    accent: '#f4c95d',
    ground: 0x86aa79,
    buildings: [
      { name: 'Mario the Magnificent', x: 22, z: -20, w: 4, h: 4, d: 4, color: 0x776a57, kind: 'dragon', hint: 'The Drexel Dragon' },
      { name: 'Daskalakis Athletic Center', x: 20, z: -36, w: 12, h: 6, d: 8, color: 0xa39e91, kind: 'arena', courtTheme: 'drexel', hint: 'Sam Cozen Court · Drexel basketball' },
      { name: 'Fisher Fine Arts Library', x: -11, z: 1, w: 11, h: 7, d: 7, color: 0x9f4f40, kind: 'fisher', interior: 'library', hint: 'University of Pennsylvania' },
      { name: 'The Split Button', x: -28, z: 0, w: 4, h: 2, d: 4, color: 0xe9e9df, kind: 'button', hint: 'University of Pennsylvania' },
      { name: 'The Palestra', x: 1, z: 19, w: 12, h: 7, d: 8, color: 0xa17b69, kind: 'stadium', court: true, courtTheme: 'penn', hint: 'University of Pennsylvania basketball' },
      { name: 'Drexel Main Building', x: 37, z: -10, w: 12, h: 8, d: 8, color: 0xaa7863, kind: 'gothic', hint: 'Drexel University' },
      { name: 'College Hall', x: -18, z: 18, w: 10, h: 8, d: 8, color: 0xaaa18e, kind: 'gothic', hint: 'University of Pennsylvania' },
      { name: 'Penn Bookstore', x: -38, z: 10, w: 10, h: 8, d: 8, color: 0xa48977, kind: 'bookstore', interior: 'bookstore', hint: 'Books, shopping and coffee at Penn' }
    ]
  },
  unc: {
    name: 'UNC Chapel Hill',
    location: 'Chapel Hill, North Carolina',
    mascot: 'ram',
    accent: '#9bd3f4',
    ground: 0x83a96e,
    buildings: [
      { name: 'Old Well', x: 0, z: -30, w: 5, h: 4, d: 5, color: 0xf6f0dc, kind: 'well', hint: 'McCorkle Place' },
      { name: 'Wilson Special Collections Library', x: 0, z: 2, w: 12, h: 7, d: 7, color: 0xbb7969, kind: 'library', interior: 'library', hint: 'South of the Old Well' },
      { name: 'Dean E. Smith Center (Dean Dome)', x: 16, z: 33, w: 12, h: 6, d: 8, color: 0xa9b8c2, kind: 'arena', courtTheme: 'unc', hint: 'Shoot hoops at the Dean Dome' },
      { name: 'Morehead Planetarium', x: 14, z: -39, w: 12, h: 7, d: 8, color: 0xba9c88, kind: 'library', hint: 'Near McCorkle Place' },
      { name: 'South Building', x: -8, z: -12, w: 11, h: 7, d: 8, color: 0xb87564, kind: 'library', hint: 'Historic heart of campus' }
    ]
  },
  pitt: {
    name: 'University of Pittsburgh',
    location: 'Pittsburgh, Pennsylvania',
    mascot: 'panther',
    accent: '#e9c366',
    ground: 0x85a581,
    buildings: [
      { name: 'Cathedral of Learning', x: -13, z: -18, w: 8, h: 20, d: 7, color: 0xb6aea0, kind: 'cathedral', hint: 'Pitt campus' },
      { name: 'Petersen Events Center', x: -30, z: -33, w: 12, h: 7, d: 8, color: 0xb0a99b, kind: 'arena', courtTheme: 'pitt', hint: 'Pitt basketball' },
      { name: 'Carnegie Museum of Natural History', x: 20, z: -9, w: 12, h: 7, d: 7, color: 0xc8bba7, kind: 'library', interior: 'museum', hint: 'Near Schenley Plaza' },
      { name: 'Carnegie Library of Pittsburgh - Main', x: 36, z: -9, w: 10, h: 7, d: 7, color: 0xbdb6a4, kind: 'library', interior: 'library', hint: 'Next to the Carnegie Museum' },
      { name: 'Dippy the Dinosaur', x: 20, z: 2, w: 6, h: 5, d: 4, color: 0x7e8180, kind: 'dinosaur', hint: 'Outside the Carnegie Museum' },
      { name: 'Heinz Memorial Chapel', x: 0, z: -8, w: 8, h: 10, d: 7, color: 0xb6aea0, kind: 'gothic', hint: 'Near the Cathedral of Learning' },
      { name: 'William Pitt Union', x: -3, z: 8, w: 11, h: 8, d: 8, color: 0xb9a894, kind: 'library', hint: 'Pitt student union' }
    ]
  },
  duke: {
    name: 'Duke University',
    location: 'Durham, North Carolina',
    mascot: 'devil',
    accent: '#a9c8ef',
    ground: 0x81a474,
    buildings: [
      { name: 'Duke University Chapel', x: 0, z: -25, w: 10, h: 18, d: 8, color: 0xaaa79c, kind: 'chapel', hint: 'West Campus' },
      { name: 'Perkins Library', x: -18, z: -22, w: 10, h: 7, d: 7, color: 0xa39e91, kind: 'gothic', interior: 'library', hint: 'Duke University Libraries' },
      { name: 'Sarah P. Duke Gardens', x: 26, z: -5, w: 6, h: 3, d: 6, color: 0x5b8657, kind: 'garden', hint: 'Botanic gardens at Duke' },
      { name: 'Cameron Indoor Stadium', x: -27, z: 8, w: 12, h: 7, d: 8, color: 0x9a897a, kind: 'stadium', court: true, courtTheme: 'duke', hint: 'Home of Duke basketball' },
      { name: 'Page Auditorium', x: -8, z: -7, w: 10, h: 7, d: 8, color: 0xa8a496, kind: 'gothic', hint: 'Duke West Campus' },
      { name: 'Nasher Museum of Art', x: 20, z: -26, w: 12, h: 6, d: 8, color: 0xb7b2a7, kind: 'library', hint: 'Duke University art museum' }
    ]
  }
};

export const campuses = Object.fromEntries(Object.entries(campusLayouts).map(([id, campus]) => [
  id, { ...campus, buildings: campus.buildings.map(building => ({
    ...building,
    interior: building.interior || (['gothic', 'library', 'chapel', 'cathedral'].includes(building.kind) ? 'generic' : undefined),
    x: building.x * campusSpacing, z: building.z * campusSpacing
  })) }
]));

const raceLandmarks = Object.values(campuses).flatMap(campus => campus.buildings).map(building => {
  if (building.name === 'Daskalakis Athletic Center') {
    return { ...building, name: 'Mary Schenley Memorial Fountain', kind: 'park', courtTheme: undefined, hint: 'Fountain plaza' };
  }
  if (building.name === 'Duke University Chapel') {
    return { ...building, name: 'Morehead-Patterson Bell Tower', kind: 'bell-tower',
      color: 0x9d6653, interior: undefined, hint: 'UNC Chapel Hill' };
  }
  if (building.name === 'Morehead Planetarium') return { ...building, raceYaw: -Math.PI / 2 };
  return building;
});
const raceLake = { x: -55, z: 0, radius: 14 };
const raceFootprint = building => ({
  minX: building.x - building.w / 2 - 6, maxX: building.x + building.w / 2 + 6,
  minZ: building.z - building.d / 2 - 6, maxZ: building.z + building.d / 2 + 6
});
const overlapsLake = bounds => {
  const x = THREE.MathUtils.clamp(raceLake.x, bounds.minX, bounds.maxX);
  const z = THREE.MathUtils.clamp(raceLake.z, bounds.minZ, bounds.maxZ);
  return Math.hypot(x - raceLake.x, z - raceLake.z) < raceLake.radius + 1;
};
const raceBuildings = raceLandmarks.reduce((placed, building, index) => {
  const initialProgress = index * Math.PI * 2 / raceLandmarks.length;
  for (let distance = 22; distance <= 94; distance += 8) {
    for (let step = 0; step <= 12; step++) {
      const offset = step === 0 ? 0 : Math.ceil(step / 2) * 0.045 * (step % 2 ? 1 : -1);
      for (const side of [index % 2 ? 1 : -1, index % 2 ? -1 : 1]) {
        const point = trackPoint(initialProgress + offset, side * distance);
        const candidate = { ...building, x: point.x, z: point.z };
        const bounds = raceFootprint(candidate);
        const withinGround = bounds.minX >= -trackLengthX - 50 && bounds.maxX <= trackLengthX + 50 &&
          bounds.minZ >= -trackLengthZ - 50 && bounds.maxZ <= trackLengthZ + 50;
        const occupied = placed.some(other => {
          const otherBounds = raceFootprint(other);
          return bounds.minX < otherBounds.maxX && bounds.maxX > otherBounds.minX &&
            bounds.minZ < otherBounds.maxZ && bounds.maxZ > otherBounds.minZ;
        });
        if (withinGround && !occupied && !overlapsLake(bounds) && !overlapsRaceTrack(bounds)) return [...placed, candidate];
      }
    }
  }
  throw new Error(`Unable to place racing landmark: ${building.name}`);
}, []);
const raceDippy = raceBuildings.find(building => building.name === 'Dippy the Dinosaur');
const raceMuseum = raceBuildings.find(building => building.name === 'Carnegie Museum of Natural History');
const museumNearDippy = { ...raceMuseum, x: raceDippy.x - raceMuseum.w / 2, z: raceDippy.z - 10 };
const museumBounds = raceFootprint(museumNearDippy);
if (overlapsLake(museumBounds) || overlapsRaceTrack(museumBounds) || raceBuildings.some(building => {
  if (building === raceDippy || building === raceMuseum) return false;
  const bounds = raceFootprint(building);
  return museumBounds.minX < bounds.maxX && museumBounds.maxX > bounds.minX &&
    museumBounds.minZ < bounds.maxZ && museumBounds.maxZ > bounds.minZ;
})) throw new Error('Unable to place the natural history museum near Dippy');
Object.assign(raceMuseum, { x: museumNearDippy.x, z: museumNearDippy.z });
const dippyInFront = { ...raceDippy, x: raceMuseum.x - raceMuseum.w / 2 };
const dippyBounds = { minX: dippyInFront.x - dippyInFront.w / 2, maxX: dippyInFront.x + dippyInFront.w / 2,
  minZ: dippyInFront.z - dippyInFront.d / 2, maxZ: dippyInFront.z + dippyInFront.d / 2 };
if (overlapsLake(dippyBounds) || overlapsRaceTrack(dippyBounds) || raceBuildings.some(building => {
  if (building === raceDippy || building === raceMuseum) return false;
  return dippyBounds.minX < building.x + building.w / 2 + 1 && dippyBounds.maxX > building.x - building.w / 2 - 1 &&
    dippyBounds.minZ < building.z + building.d / 2 + 1 && dippyBounds.maxZ > building.z - building.d / 2 - 1;
})) throw new Error('Unable to place Dippy in front of the natural history museum');
raceDippy.x = dippyInFront.x;
export const raceCampus = {
  ...campuses.drexel,
  name: 'Campus Circuit',
  buildings: raceBuildings
};

export function jump(player) {
  if (player.jumps < 2) {
    player.velocityY = player.jumps === 0 ? 8 : 7;
    player.jumps += 1;
    if (player.jumps === 2) player.flip = 0.001;
  }
}

export function advancePlayer(player, keys, buildings, dt, yaw = 0, skating = false, skateVelocity = null) {
  const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const z = (keys.back ? 1 : 0) - (keys.forward ? 1 : 0);
  const length = Math.hypot(x, z);
  let dx = 0;
  let dz = 0;
  if (length) {
    const speed = skating ? (keys.run ? 15 : 10) : (keys.run ? 11 : 6);
    const worldX = x * Math.cos(yaw) + z * Math.sin(yaw);
    const worldZ = -x * Math.sin(yaw) + z * Math.cos(yaw);
    dx = worldX / length * speed * dt;
    dz = worldZ / length * speed * dt;
    if (skating && skateVelocity) {
      skateVelocity.x = worldX / length * speed;
      skateVelocity.z = worldZ / length * speed;
    }
    player.heading = Math.atan2(-worldX, -worldZ);
  } else if (skating && skateVelocity) {
    const decay = Math.exp(-1.5 * dt);
    dx = skateVelocity.x * (1 - decay) / 1.5;
    dz = skateVelocity.z * (1 - decay) / 1.5;
    skateVelocity.x *= decay;
    skateVelocity.z *= decay;
    if (Math.hypot(skateVelocity.x, skateVelocity.z) < 0.05) {
      skateVelocity.x = 0;
      skateVelocity.z = 0;
    }
  }
  if (dx || dz) {
    const blocked = (px, pz) => buildings.some(b =>
      Math.abs(px - b.x) < b.w / 2 + playerCollisionMargin && Math.abs(pz - b.z) < b.d / 2 + playerCollisionMargin
    );
    const nextX = THREE.MathUtils.clamp(player.x + dx, campusBounds.minX, campusBounds.maxX);
    const nextZ = THREE.MathUtils.clamp(player.z + dz, campusBounds.minZ, campusBounds.maxZ);
    if (!blocked(nextX, player.z)) player.x = nextX;
    if (!blocked(player.x, nextZ)) player.z = nextZ;
    if (skating && skateVelocity) {
      if (Math.abs(player.x - nextX) > 0.0001 || (nextX === campusBounds.minX && dx < 0) || (nextX === campusBounds.maxX && dx > 0)) skateVelocity.x = 0;
      if (Math.abs(player.z - nextZ) > 0.0001 || (nextZ === campusBounds.minZ && dz < 0) || (nextZ === campusBounds.maxZ && dz > 0)) skateVelocity.z = 0;
    }
  }
  player.velocityY -= 20 * dt;
  player.y += player.velocityY * dt;
  if (player.y <= 0) {
    player.y = 0;
    player.velocityY = 0;
    player.jumps = 0;
  }
  if (player.flip) {
    player.flip += dt * 7;
    if (player.flip >= Math.PI * 2) player.flip = 0;
  }
}

export function landmarkApproach(landmark) {
  return { x: landmark.x, z: landmark.z + landmark.d / 2 + 2.2 };
}

export function campusScenery(campus) {
  const sceneryScale = campusSpacing / 3;
  const reserved = [
    { ...campusStart, w: 12, d: 12 },
    ...[[-12, 30], [12, 30], [-12, -5], [12, -5], [-40, -20], [40, -20],
      [-6, 32], [30, 25]].map(([x, z]) => ({
      x: x * campusSpacing, z: z * campusSpacing, w: 8, d: 10
    })),
    ...[[-8, 5], [7, 9], [-12, -3], [-10, -3], [12, 4], [-32, 23], [32, 20], [-33, -27],
      [34, -30], [-5, 24], [6, -24], [-20, 18], [22, 15], [-7, -18], [8, -35],
      [-38, 6], [38, 10], [-17, 36], [19, -37]].map(([x, z]) => ({
      x: x * campusSpacing, z: z * campusSpacing, w: 6, d: 3
    }))
  ];
  const clear = (candidate, obstacles, margin) => obstacles.every(b =>
    Math.abs(candidate.x - b.x) > (candidate.w + b.w) / 2 + margin ||
    Math.abs(candidate.z - b.z) > (candidate.d + b.d) / 2 + margin
  );
  const clearPaths = candidate => Math.abs(candidate.x) > candidate.w / 2 + 5 &&
    Math.abs(candidate.z - 2 * campusSpacing) > candidate.d / 2 + 4 &&
    campus.buildings.every(b => {
      const approach = landmarkApproach(b);
      return Math.abs(candidate.z - approach.z) > candidate.d / 2 + 3 ||
        candidate.x + candidate.w / 2 < Math.min(0, b.x) ||
        candidate.x - candidate.w / 2 > Math.max(0, b.x);
    });
  const obstacles = [...campus.buildings, ...reserved];
  const fountainPositions = [[-55, 65], [60, -35], [-95, -65], [95, 65], [-95, 95], [95, -95],
    [-55, -95], [55, 95], [-120, 35], [120, -35], [-75, 120], [75, -120]];
  [-135, -105, -75, -45, 45, 75, 105, 135].forEach(x =>
    [-135, -105, -75, -45, 45, 75, 105, 135].forEach(z => fountainPositions.push([x, z]))
  );
  const fountains = [];
  fountainPositions.forEach(([x, z]) => {
    const fountain = { x: x * sceneryScale, z: z * sceneryScale, w: 6, d: 6, h: 3 };
    if (fountains.length < 2 && clear(fountain, [...obstacles, ...fountains], 5) && clearPaths(fountain)) fountains.push(fountain);
  });
  obstacles.push(...fountains);
  const buildings = [];
  [-132, -110, -88, -66, -44, -22, 22, 44, 66, 88, 110, 132].forEach((x, column) => {
    [-120, -96, -72, -48, -24, 24, 48, 72, 96, 120].forEach((z, row) => {
      const building = { x: x * sceneryScale, z: z * sceneryScale, w: 8 + (column % 2) * 2, d: 6, h: 6 + (row % 3) * 2 };
      if ((column + row) % 4 !== 0 && clear(building, obstacles, 5) && clearPaths(building)) {
        buildings.push(building);
        obstacles.push(building);
      }
    });
  });
  const selectedBuildings = buildings.length < 6 ? buildings : buildings.filter((_, index) => index % 2 === 0);
  selectedBuildings.forEach((building, index) => {
    Object.assign(building, { name: `Campus Building ${index + 1}`, interior: 'generic' });
  });
  const coffeeIndices = selectedBuildings.length >= 3 ? [0, Math.floor(selectedBuildings.length / 2), selectedBuildings.length - 1] :
    selectedBuildings.map((_, index) => index);
  coffeeIndices.forEach((index, number) => {
    Object.assign(selectedBuildings[index], { name: `Coffee Shop ${number + 1}`, interior: 'coffee', hint: 'Coffee shop' });
  });
  const treeObstacles = [...campus.buildings, ...reserved, ...fountains, ...selectedBuildings];
  const trees = [];
  for (let x = -140; x <= 140; x += 12) {
    for (let z = -126; z <= 126; z += 12) {
      const tree = { x: (x + (Math.abs(z) % 3) * 2) * sceneryScale, z: z * sceneryScale, w: 5, d: 5 };
      if (clear(tree, treeObstacles, 0.5) && clear(tree, trees, 0.5) && clearPaths(tree)) trees.push(tree);
    }
  }
  const treeStep = Math.max(1, Math.ceil(trees.length / 24));
  return { buildings: selectedBuildings, fountains, trees: trees.filter((_, index) => index % treeStep === 0) };
}

export function advanceBookstoreEscalators(player, state, dt) {
  if (!state.riding) {
    if (state.level === 0 && Math.abs(player.x + 11) < 1.3 && player.z >= 8.5 && player.z <= 11) state.riding = -1;
    if (state.level === 1 && Math.abs(player.x - 11) < 1.3 && player.z >= -9 && player.z <= -7) state.riding = 1;
  }
  if (state.riding) {
    const side = state.riding;
    player.x = THREE.MathUtils.clamp(player.x, side * 11 - 1.2, side * 11 + 1.2);
    player.z = THREE.MathUtils.clamp(player.z + side * 3 * dt, -8, 10);
    player.y = (10 - player.z) / 18 * 4.5;
    player.velocityY = 0;
    player.jumps = 0;
    if (side === -1 && player.z <= -8) {
      state.level = 1;
      state.riding = 0;
    } else if (side === 1 && player.z >= 10) {
      state.level = 0;
      state.riding = 0;
    }
  } else if (state.level === 1) {
    player.z = Math.min(player.z, -8);
    if (player.y <= 4.5 && player.velocityY <= 0) {
      player.y = 4.5;
      player.velocityY = 0;
      player.jumps = 0;
    }
  }
}

export function nearbyLandmark(player, landmarks, found) {
  return landmarks.find(landmark => {
    const point = landmarkApproach(landmark);
    return (landmark.kind === 'arena' || landmark.court || landmark.interior || !found.includes(landmark.name)) &&
      Math.hypot(player.x - point.x, player.z - point.z) < 3;
  }) || null;
}

export function applySkateTerrain(player, previous, benches, ramps, moving) {
  const bench = moving && player.velocityY <= 0 && benches.find(b =>
    Math.abs(player.x - b.x) < b.w / 2 && Math.abs(player.z - b.z) < b.d / 2 + 0.25 &&
    player.y >= b.y - 0.15 && player.y <= b.y + 0.5
  );
  if (bench) {
    player.y = bench.y;
    player.velocityY = 0;
    player.jumps = 0;
    return 'grinding';
  }
  return applyRampTerrain(player, previous, ramps, moving, true);
}

export function applyBenchTerrain(player, previousY, benches) {
  const bench = benches.find(b =>
    Math.abs(player.x - b.x) < b.w / 2 && Math.abs(player.z - b.z) < b.d / 2 &&
    previousY >= b.y && player.y <= b.y && player.velocityY <= 0
  );
  if (bench) {
    player.y = bench.y;
    player.velocityY = 0;
    player.jumps = 0;
  }
}

export function benchSlideEnd(bench, z, heading) {
  const alongBench = -Math.cos(heading);
  const direction = Math.abs(alongBench) > 0.000001 ? Math.sign(alongBench) : (z >= bench.z ? 1 : -1);
  return bench.z + direction * bench.d / 2;
}

export function applyRampTerrain(player, previous, ramps, moving, launch = false) {
  const ramp = ramps.find(r => Math.abs(player.x - r.x) < r.w / 2 && Math.abs(player.z - r.z) < r.d / 2);
  if (ramp) {
    const height = ramp.h * (ramp.z + ramp.d / 2 - player.z) / ramp.d;
    if (player.velocityY <= 0 && player.y <= height + 0.15) {
      player.y = height;
      player.velocityY = 0;
      player.jumps = 0;
    }
    const lip = ramp.z - ramp.d / 2 + 0.6;
    if (launch && moving && previous.z > lip && player.z <= lip && player.y <= height + 0.15 && player.velocityY <= 0) {
      player.velocityY = 7;
      player.jumps = 1;
      return 'ramp';
    }
  }
  return '';
}

export function followCameraYaw(yaw, heading, dt, speed = 2.5) {
  const difference = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw));
  return yaw + difference * (1 - Math.exp(-speed * dt));
}

const hoops = [{ x: 0, y: 3.05, z: -15 }, { x: 0, y: 3.05, z: 15 }];
const hoop = hoops[0];
const ballGravity = 14;
const threePointRadius = 8.5;
const threePointCorner = 8;

export function isThreePointShot(x, z, target, scale = 1) {
  const dx = Math.abs(x - target.x);
  return dx > threePointCorner * scale ||
    (dx <= threePointCorner * scale && Math.hypot(dx, z - target.z) > threePointRadius * scale);
}

export function createBasketballShot(player, power = 0.5, targets = hoops) {
  const startX = player.x + 0.3 * Math.cos(player.heading) - 0.35 * Math.sin(player.heading);
  const startZ = player.z - 0.3 * Math.sin(player.heading) - 0.35 * Math.cos(player.heading);
  const forwardX = -Math.sin(player.heading);
  const forwardZ = -Math.cos(player.heading);
  const target = targets.reduce((best, candidate) => {
    const alignment = (candidate.x - startX) * forwardX + (candidate.z - startZ) * forwardZ;
    return alignment > best.alignment ? { hoop: candidate, alignment } : best;
  }, { hoop: targets[0], alignment: -Infinity }).hoop;
  const toX = target.x - startX;
  const toZ = target.z - startZ;
  const distance = Math.hypot(toX, toZ);
  let directionX = forwardX;
  let directionZ = forwardZ;
  if (distance > 0.01 && distance <= 36 &&
      (directionX * toX + directionZ * toZ) / distance >= Math.cos(Math.PI / 7)) {
    directionX = toX / distance;
    directionZ = toZ / distance;
  }
  const distanceToHoop = THREE.MathUtils.clamp(distance, 1, 36);
  const duration = THREE.MathUtils.clamp(distanceToHoop / 12, 0.75, 2.6);
  const range = distanceToHoop * (0.6 + 0.8 * THREE.MathUtils.clamp(power, 0, 1));
  const y = player.y + 2.35;
  return {
    x: startX, y, z: startZ, startX, startY: y, startZ,
    vx: directionX * range / duration, vz: directionZ * range / duration,
    vy: (hoop.y - y + ballGravity * duration * duration / 2) / duration,
    elapsed: 0, scored: false, bounces: 0
  };
}

export function advanceBasketballShot(shot, dt, targets = hoops, wallLimit = 20.5, heightLimit = 9.5) {
  const previous = { x: shot.x, y: shot.y, z: shot.z };
  shot.elapsed += dt;
  shot.x += shot.vx * dt;
  shot.y += shot.vy * dt - ballGravity * dt * dt / 2;
  shot.vy -= ballGravity * dt;
  shot.z += shot.vz * dt;
  targets.forEach(target => {
    const boardZ = target.z + Math.sign(target.z) * 0.75;
    const bounds = { x: [-1.64, 1.64], y: [2.66, 4.94], z: [boardZ - 0.3, boardZ + 0.3] };
    let enter = -Infinity;
    let exit = Infinity;
    let hitAxis = null;
    for (const axis of ['x', 'y', 'z']) {
      const delta = shot[axis] - previous[axis];
      const [min, max] = bounds[axis];
      if (Math.abs(delta) < 1e-10) {
        if (previous[axis] < min || previous[axis] > max) return;
        continue;
      }
      const first = (min - previous[axis]) / delta;
      const second = (max - previous[axis]) / delta;
      const near = Math.min(first, second);
      if (near > enter) {
        enter = near;
        hitAxis = axis;
      }
      exit = Math.min(exit, Math.max(first, second));
      if (enter > exit) return;
    }
    if (hitAxis && enter >= 0 && enter <= 1) {
      const contact = previous[hitAxis] + (shot[hitAxis] - previous[hitAxis]) * enter;
      shot[hitAxis] = contact - (shot[hitAxis] - contact) * 0.75;
      shot[`v${hitAxis}`] *= -0.75;
    }
  });
  let scored = false;
  let hoopIndex = -1;
  if (!shot.scored && previous.y >= hoop.y && shot.y < hoop.y) {
    const fraction = (previous.y - hoop.y) / (previous.y - shot.y);
    const x = previous.x + (shot.x - previous.x) * fraction;
    const z = previous.z + (shot.z - previous.z) * fraction;
    hoopIndex = targets.findIndex(target => Math.hypot(x - target.x, z - target.z) < 0.45);
    if (hoopIndex !== -1) {
      shot.scored = true;
      scored = true;
    }
  }
  ['x', 'z'].forEach(axis => {
    if (Math.abs(shot[axis]) > wallLimit) {
      shot[axis] = Math.sign(shot[axis]) * wallLimit;
      shot[axis === 'x' ? 'vx' : 'vz'] *= -0.75;
    }
  });
  if (shot.y > heightLimit) {
    shot.y = heightLimit;
    shot.vy = -Math.abs(shot.vy) * 0.75;
  }
  if (shot.y < 0.24) {
    shot.y = 0.24;
    shot.vy = Math.abs(shot.vy) * 0.65;
    shot.vx *= 0.85;
    shot.vz *= 0.85;
    shot.bounces++;
  }
  return { scored, hoopIndex, finished: shot.bounces >= 3 || shot.elapsed > 6 };
}

export function startCampusGame(renderer, canvas, campus, keys, onUpdate = () => {}, onSound = null) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdce9ed, 200, 500);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 550);
  const ambient = new THREE.HemisphereLight(0xffeed9, 0x536e50, 1.8);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffd9a8, 2.3);
  sun.position.set(-10, 25, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, near: 1, far: 120 });
  sun.shadow.bias = -0.0002;
  scene.add(sun);
  scene.add(sun.target);

  const material = color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const prepareMesh = mesh => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  const box = (parent, w, h, d, color, x, y, z) => {
    const mesh = prepareMesh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color)));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const cylinder = (parent, top, bottom, height, color, x, y, z, segments = 8) => {
    const mesh = prepareMesh(new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, segments), material(color)));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const cone = (parent, radius, height, color, x, y, z) => {
    const mesh = prepareMesh(new THREE.Mesh(new THREE.ConeGeometry(radius, height, 10), material(color)));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const sphere = (parent, color, x, y, z, sx, sy, sz) => {
    const mesh = prepareMesh(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material(color)));
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  };
  const basketball = (parent, x, y, z, radius) => {
    const ball = new THREE.Group();
    ball.name = 'basketball';
    ball.position.set(x, y, z);
    ball.scale.setScalar(radius);
    sphere(ball, 0xd57732, 0, 0, 0, 1, 1, 1);
    const seamMaterial = material(0x422d25);
    const equator = new THREE.Mesh(new THREE.TorusGeometry(1.008, 0.016, 6, 48), seamMaterial);
    equator.rotation.x = Math.PI / 2;
    ball.add(equator);
    const centerSeam = new THREE.Mesh(new THREE.TorusGeometry(1.008, 0.016, 6, 48), seamMaterial);
    centerSeam.rotation.y = Math.PI / 2;
    ball.add(centerSeam);
    [-1, 1].forEach(side => {
      const points = [];
      for (let i = 0; i < 64; i++) {
        const angle = i * Math.PI * 2 / 64;
        const width = Math.sin(angle);
        const curve = 0.75 * width;
        points.push(new THREE.Vector3(
          side * 1.008 * width * Math.sin(curve),
          1.008 * Math.cos(angle),
          1.008 * width * Math.cos(curve)
        ));
      }
      const path = new THREE.CatmullRomCurve3(points, true);
      ball.add(new THREE.Mesh(new THREE.TubeGeometry(path, 96, 0.016, 6, true), seamMaterial));
    });
    parent.add(ball);
    return ball;
  };

  const textures = [];
  const windowViews = Object.fromEntries([
    ['north', '#b8d5e4', '#91aa88'], ['south', '#d2e0e4', '#a8bb90'],
    ['east', '#c5dbe7', '#98b49b'], ['west', '#e1d7c6', '#a8ad86']
  ].map(([side, sky, groundColor]) => {
    const surface = document.createElement('canvas');
    surface.width = 512;
    surface.height = 256;
    const context = surface.getContext('2d');
    context.fillStyle = sky;
    context.fillRect(0, 0, 512, 190);
    context.fillStyle = groundColor;
    context.fillRect(0, 190, 512, 66);
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    return [side, texture];
  }));
  const textSign = (parent, text, width, height, color, x, y, z) => {
    const surface = document.createElement('canvas');
    surface.width = 512;
    surface.height = 128;
    const context = surface.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0, 0, 512, 128);
    context.fillStyle = '#ffffff';
    context.font = 'bold 68px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, 256, 64);
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    textures.push(texture);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }));
    sign.position.set(x, y, z);
    parent.add(sign);
    return sign;
  };
  const skySurface = document.createElement('canvas');
  skySurface.width = 2048;
  skySurface.height = 1024;
  const skyContext = skySurface.getContext('2d');
  const skyGradient = skyContext.createLinearGradient(0, 0, 0, skySurface.height);
  skyGradient.addColorStop(0, campus === raceCampus ? '#387bb6' : '#4e87bb');
  skyGradient.addColorStop(0.35, campus === raceCampus ? '#a4d0e7' : '#9cc9e1');
  skyGradient.addColorStop(0.5, '#dce9ed');
  skyGradient.addColorStop(1, '#dce9ed');
  skyContext.fillStyle = skyGradient;
  skyContext.fillRect(0, 0, skySurface.width, skySurface.height);
  if (campus === raceCampus) {
    const sunX = skySurface.width * 0.25;
    const sunY = skySurface.height * 0.445;
    const glow = skyContext.createRadialGradient(sunX, sunY, 0, sunX, sunY, 110);
    glow.addColorStop(0, 'rgba(255,255,245,1)');
    glow.addColorStop(0.09, 'rgba(255,255,238,1)');
    glow.addColorStop(0.12, 'rgba(255,245,205,0.8)');
    glow.addColorStop(0.4, 'rgba(255,240,197,0.2)');
    glow.addColorStop(1, 'rgba(255,240,197,0)');
    skyContext.fillStyle = glow;
    skyContext.fillRect(sunX - 110, sunY - 110, 220, 220);
  }
  [[0.08, 0.35, 115], [0.24, 0.4, 140], [0.42, 0.32, 90],
    [0.58, 0.39, 130], [0.76, 0.34, 105], [0.94, 0.4, 145]].forEach(([x, y, radius]) => {
    [-1, 0, 1].forEach(wrap => {
      [-1, -0.5, 0, 0.5, 1].forEach((offset, index) => {
        skyContext.save();
        skyContext.translate((x + wrap) * skySurface.width + offset * radius, y * skySurface.height - (index % 2) * 10);
        skyContext.scale(1, campus === raceCampus ? 0.45 : 0.32);
        const cloud = skyContext.createRadialGradient(0, 0, 0, 0, 0, radius);
        cloud.addColorStop(0, campus === raceCampus ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.22)');
        cloud.addColorStop(0.55, campus === raceCampus ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.12)');
        cloud.addColorStop(1, 'rgba(255,255,255,0)');
        skyContext.fillStyle = cloud;
        skyContext.fillRect(-radius, -radius, radius * 2, radius * 2);
        skyContext.restore();
      });
    });
  });
  const skyTexture = new THREE.CanvasTexture(skySurface);
  skyTexture.mapping = THREE.EquirectangularReflectionMapping;
  skyTexture.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTexture;
  textures.push(skyTexture);
  const groundTexture = (grass, repeatX, repeatY) => {
    const surface = document.createElement('canvas');
    surface.width = 256;
    surface.height = 256;
    const context = surface.getContext('2d');
    context.fillStyle = grass ? '#a7bc93' : '#ded4be';
    context.fillRect(0, 0, 256, 256);
    let seed = 1247;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < (grass ? 2500 : 1200); i++) {
      const shade = Math.floor(random() * 45);
      context.fillStyle = grass ? `rgba(46, 75, 38, ${shade / 250})` : `rgba(90, 77, 60, ${shade / 400})`;
      context.fillRect(random() * 256, random() * 256, grass ? 1 : 2, grass ? 3 : 2);
    }
    if (!grass) {
      context.strokeStyle = 'rgba(95, 82, 65, 0.28)';
      context.lineWidth = 2;
      for (let y = 0; y <= 256; y += 32) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(256, y);
        context.stroke();
        for (let x = (y / 32 % 2) * 32; x <= 256; x += 64) {
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x, y + 32);
          context.stroke();
        }
      }
    }
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeatX, repeatY);
    textures.push(texture);
    return texture;
  };
  const groundWidth = campus === raceCampus ? (trackLengthX + 55) * 2 : 112 * campusSpacing;
  const groundDepth = campus === raceCampus ? (trackLengthZ + 55) * 2 : 106 * campusSpacing;
  const ground = box(scene, groundWidth, 0.2, groundDepth, campus.ground, 0, -0.15, campusSpacing);
  ground.name = 'campus-ground';
  ground.material.map = groundTexture(true, 20 * campusSpacing, 19 * campusSpacing);
  ground.castShadow = false;
  const northPath = box(scene, 6, 0.04, 98 * campusSpacing, 0xffffff, 0, -0.02, campusSpacing);
  northPath.name = 'campus-path';
  northPath.material.map = groundTexture(false, 2, 32 * campusSpacing);
  northPath.castShadow = false;
  const crossPath = box(scene, 100 * campusSpacing, 0.05, 5, 0xffffff, 0, -0.01, 2 * campusSpacing);
  crossPath.name = 'campus-path';
  crossPath.material.map = groundTexture(false, 32 * campusSpacing, 2);
  crossPath.castShadow = false;
  const masonry = groundTexture(false, 4, 4);
  const scenery = campusScenery(campus);
  const outdoorObstacles = [...campus.buildings, ...scenery.buildings, ...scenery.fountains];
  const basketballMarkers = [];
  const coffeeMarkers = [];
  const fountainFlows = [];
  const fountainViews = [];
  const raceCameraDistance = 9;
  const raceCameraElevation = 0.2;
  const addFountainStream = (fountain, stream, phase, drops = 1) => {
    const water = new THREE.Mesh(new THREE.TubeGeometry(stream, 16, 0.035, 6, false),
      new THREE.MeshBasicMaterial({ color: 0xa9dce4, transparent: true, opacity: 0.65 }));
    water.name = 'fountain-stream';
    fountain.add(water);
    for (let i = 0; i < drops; i++) {
      const drop = sphere(fountain, 0xd3f5f5, 0, 0, 0, 0.075, 0.075, 0.075);
      drop.name = 'fountain-drop';
      fountainFlows.push({ stream, drop, phase: phase + i / drops });
    }
  };
  const createFountain = (name, x, z) => {
    const fountain = new THREE.Group();
    fountain.name = name;
    fountain.position.set(x, 0, z);
    cylinder(fountain, 3, 3.2, 0.5, 0xb8b1a3, 0, 0.25, 0, 24);
    cylinder(fountain, 2.6, 2.6, 0.14, 0x6ab6cb, 0, 0.55, 0, 24).name = 'fountain-water';
    cylinder(fountain, 0.6, 0.8, 1.1, 0xb8b1a3, 0, 1.05, 0, 16);
    cylinder(fountain, 1.3, 0.6, 0.25, 0xcac1b2, 0, 1.65, 0, 20);
    cylinder(fountain, 0.12, 0.12, 1, 0x8dd3e0, 0, 2.2, 0, 10);
    sphere(fountain, 0xb7e6ea, 0, 2.75, 0, 0.18, 0.18, 0.18);
    if (campus === raceCampus) {
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const dx = Math.cos(angle);
        const dz = Math.sin(angle);
        addFountainStream(fountain, new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 2.7, 0),
          new THREE.Vector3(dx * 1.2, 3.9, dz * 1.2),
          new THREE.Vector3(dx * 2.35, 0.65, dz * 2.35)
        ), i / 8, 2);
      }
    }
    return fountain;
  };
  campus.buildings.forEach(b => {
    const firstChild = scene.children.length;
    const approach = landmarkApproach(b);
    if (Math.abs(b.x) > 4) {
      const path = box(scene, Math.abs(b.x), 0.03, 2.5, 0xffffff, b.x / 2, -0.025, approach.z);
      path.name = 'campus-path';
      path.material.map = crossPath.material.map;
      path.castShadow = false;
    }
    if (b.kind === 'park') {
      const fountain = createFountain('memorial-fountain', b.x, b.z - 0.3);
      let nearest = null;
      for (let i = 0; i < 720; i++) {
        const progress = i * Math.PI * 2 / 720;
        const point = trackPoint(progress);
        const distance = Math.hypot(point.x - fountain.position.x, point.z - fountain.position.z);
        if (!nearest || distance < nearest.distance) nearest = { point, progress, distance };
      }
      const towardRoad = new THREE.Vector2(nearest.point.x - fountain.position.x, nearest.point.z - fountain.position.z).normalize();
      const sideOfPlaza = new THREE.Vector2(-towardRoad.y, towardRoad.x);
      const viewpoints = [];
      for (let i = -17; i <= 17; i++) {
        [-3, 0, 3].forEach(lane => {
          const point = trackPoint(nearest.progress + i * 0.02, lane);
          viewpoints.push(point, {
            x: point.x + Math.sin(point.heading) * raceCameraDistance * Math.cos(raceCameraElevation),
            z: point.z + Math.cos(point.heading) * raceCameraDistance * Math.cos(raceCameraElevation)
          });
        });
      }
      fountainViews.push({ x: fountain.position.x, z: fountain.position.z, viewpoints });
      box(scene, 14, 0.06, 17, 0x729b64, b.x, 0, b.z).name = 'park-lawn';
      const path = box(scene, 1.4, 0.02, 3.2, 0xcbbfa6,
        fountain.position.x + towardRoad.x * 4.2, 0.04, fountain.position.z + towardRoad.y * 4.2);
      path.rotation.y = Math.atan2(towardRoad.x, towardRoad.y);
      path.name = 'park-path';
      scene.add(fountain);
      [-1, 1].forEach(side => {
        const tree = new THREE.Group();
        tree.name = 'park-tree';
        tree.position.set(fountain.position.x + side * sideOfPlaza.x * 7 - towardRoad.x * 1.5, 0,
          fountain.position.z + side * sideOfPlaza.y * 7 - towardRoad.y * 1.5);
        cylinder(tree, 0.18, 0.25, 2.4, 0x80614c, 0, 1.2, 0, 8);
        sphere(tree, 0x527d51, 0, 3.25, 0, 1.4, 1.3, 1.4);
        scene.add(tree);
      });
      [-1, 1].forEach(side => {
        const bench = new THREE.Group();
        bench.name = 'park-bench';
        bench.position.set(fountain.position.x + side * sideOfPlaza.x * 6 + towardRoad.x, 0,
          fountain.position.z + side * sideOfPlaza.y * 6 + towardRoad.y);
        bench.rotation.y = Math.atan2(bench.position.x - fountain.position.x, bench.position.z - fountain.position.z);
        box(bench, 2.2, 0.14, 0.8, 0x805d3e, 0, 0.73, 0);
        box(bench, 2.2, 0.55, 0.12, 0x805d3e, 0, 1.08, 0.35);
        [-0.85, 0.85].forEach(dx => box(bench, 0.15, 0.7, 0.15, 0x414844, dx, 0.35, 0));
        scene.add(bench);
      });
    } else if (b.kind === 'well') {
      cylinder(scene, 2.5, 2.5, 0.3, b.color, b.x, 0.15, b.z, 24);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const x = b.x + Math.cos(angle) * 1.9;
        const z = b.z + Math.sin(angle) * 1.9;
        cylinder(scene, 0.16, 0.18, 3, 0xf8f5e9, x, 1.8, z, 12);
        cylinder(scene, 0.24, 0.24, 0.15, 0xf8f5e9, x, 3.35, z, 12);
      }
      cylinder(scene, 2.25, 2.25, 0.3, 0xf8f5e9, b.x, 3.55, b.z, 32);
      const dome = prepareMesh(new THREE.Mesh(
        new THREE.SphereGeometry(2.25, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), material(0x77938e)
      ));
      dome.position.set(b.x, 3.7, b.z);
      dome.scale.y = 0.4;
      scene.add(dome);
      cylinder(scene, 0.35, 0.45, 1, 0xe9e5d9, b.x, 0.8, b.z, 12);
    } else if (b.kind === 'button') {
      [0, Math.PI].forEach((start, index) => {
        const half = prepareMesh(new THREE.Mesh(
          new THREE.CylinderGeometry(2.2, 2.2, 0.45, 24, 1, false, start, Math.PI),
          material(b.color)
        ));
        half.position.set(b.x + (index === 0 ? 0.12 : -0.12), 0.35, b.z);
        scene.add(half);
      });
      [[-0.7, -0.7], [-0.7, 0.7], [0.7, -0.7], [0.7, 0.7]].forEach(([x, z]) =>
        cylinder(scene, 0.28, 0.28, 0.04, 0x8e9690, b.x + x, 0.59, b.z + z, 12)
      );
    } else if (b.kind === 'arena' && campus !== raceCampus) {
      const arena = cylinder(scene, 6, 6.5, 5.5, b.color, b.x, 2.75, b.z, 24);
      arena.scale.z = 8 / 13;
      cylinder(scene, 4.5, 6, 1.5, 0x6389a4, b.x, 6.25, b.z, 24).scale.z = 8 / 12;
      box(scene, 4, 2.5, 0.3, 0x415e75, b.x, 1.25, b.z + 4.05);
    } else if (b.kind === 'bell-tower') {
      const tower = new THREE.Group();
      tower.name = 'bell-tower';
      tower.position.set(b.x, 0, b.z);
      scene.add(tower);
      const brick = b.color;
      const stone = 0xd8cbbb;
      box(tower, 9.2, 0.25, 9.2, 0xaaa49a, 0, 0.125, 0);
      box(tower, 8.8, 4.4, 8.8, brick, 0, 2.45, 0).material.map = masonry;
      box(tower, 9, 0.35, 9, stone, 0, 4.75, 0);
      box(tower, 4.3, 18, 4.3, brick, 0, 13.9, 0).material.map = masonry;
      box(tower, 4.8, 0.3, 4.8, stone, 0, 23.05, 0);
      box(tower, 4.4, 3.2, 4.4, 0x4c4946, 0, 24.8, 0);
      box(tower, 4.8, 0.35, 4.8, stone, 0, 26.55, 0);
      [-1.9, 1.9].forEach(x => [-1.9, 1.9].forEach(z =>
        box(tower, 0.45, 3.2, 0.45, stone, x, 24.8, z)
      ));
      cylinder(tower, 1.6, 1.8, 0.4, brick, 0, 26.95, 0, 20);
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        cylinder(tower, 0.15, 0.15, 2.3, stone, Math.sin(angle) * 1.4, 28.3, Math.cos(angle) * 1.4, 8);
      }
      cylinder(tower, 1.8, 1.8, 0.3, stone, 0, 29.6, 0, 20);
      cone(tower, 1.85, 3.2, 0x515d5e, 0, 31.3, 0);
      for (let side = 0; side < 4; side++) {
        const facade = new THREE.Group();
        facade.rotation.y = side * Math.PI / 2;
        tower.add(facade);
        [-2.7, 0, 2.7].forEach(x => {
          box(facade, 1.35, 2.4, 0.08, 0x343936, x, 1.8, 4.43);
          const arch = new THREE.Mesh(new THREE.CircleGeometry(0.675, 20, 0, Math.PI), material(0x343936));
          arch.position.set(x, 3, 4.47);
          facade.add(arch);
          [-0.8, 0.8].forEach(offset =>
            box(facade, 0.2, 3.1, 0.2, stone, x + offset, 1.8, 4.48)
          );
        });
        const clock = new THREE.Group();
        clock.name = 'bell-tower-clock';
        clock.position.set(0, 19.5, 2.19);
        facade.add(clock);
        const rim = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), material(0x353d3c));
        const face = new THREE.Mesh(new THREE.CircleGeometry(1.13, 32), material(0xf4f1e7));
        face.position.z = 0.02;
        clock.add(rim, face);
        for (let tick = 0; tick < 12; tick++) {
          const angle = tick * Math.PI / 6;
          const mark = box(clock, 0.06, 0.16, 0.03, 0x303a39,
            Math.sin(angle) * 0.96, Math.cos(angle) * 0.96, 0.05);
          mark.rotation.z = -angle;
        }
        [-Math.PI / 3, Math.PI / 3].forEach((angle, index) => {
          const hand = new THREE.Group();
          hand.rotation.z = angle;
          clock.add(hand);
          box(hand, 0.09, index ? 0.65 : 0.85, 0.04, 0x303a39, 0, index ? 0.325 : 0.425, 0.08);
        });
      }
    } else if (b.kind === 'chapel') {
      const nave = box(scene, b.w, 6, b.d, b.color, b.x, 3, b.z);
      nave.material.map = masonry;
      box(scene, 4.2, 18, 3.5, b.color, b.x, 9, b.z + 1.5).material.map = masonry;
      box(scene, 4.7, 0.5, 4, 0x857f73, b.x, 18.2, b.z + 1.5);
      [-1.7, 1.7].forEach(x => [-1.2, 1.2].forEach(z => {
        box(scene, 0.55, 2, 0.55, b.color, b.x + x, 19.3, b.z + 1.5 + z);
        cylinder(scene, 0, 0.4, 0.7, 0x767a78, b.x + x, 20.65, b.z + 1.5 + z, 4);
      }));
      [-3.6, 3.6].forEach(x => {
        box(scene, 0.8, 3, 0.15, 0x546c79, b.x + x, 3.4, b.z + b.d / 2 + 0.08);
        cylinder(scene, 0, 0.65, 0.7, 0x546c79, b.x + x, 5.2, b.z + b.d / 2 + 0.08, 4);
      });
      box(scene, 1.5, 2.6, 0.16, 0x5a4a3c, b.x, 1.3, b.z + 3.3);
      box(scene, 0.9, 3, 0.16, 0x526d7a, b.x, 11, b.z + 3.32);
    } else if (b.kind === 'garden') {
      cylinder(scene, 2.9, 2.9, 0.2, 0x557c4f, b.x, 0.1, b.z, 24);
      [[-1.6, -1.3], [0, -1.8], [1.6, -1.3], [-1.5, 1], [1.5, 1]].forEach(([x, z], index) => {
        sphere(scene, 0x4c7849, b.x + x, 0.4, b.z + z, 0.85, 0.45, 0.8);
        [[-0.35, 0], [0.2, 0.25], [0.3, -0.3]].forEach(([dx, dz], flower) => {
          sphere(scene, [0xd88099, 0xe7d2a0, 0x9f89bb][(index + flower) % 3],
            b.x + x + dx, 0.8, b.z + z + dz, 0.17, 0.17, 0.17);
        });
      });
      cylinder(scene, 0.6, 0.8, 0.4, 0xc5c1ab, b.x, 0.25, b.z, 12);
      cylinder(scene, 0.1, 0.15, 1.3, 0xc5c1ab, b.x, 1, b.z, 12);
      cylinder(scene, 0.5, 0.25, 0.2, 0xc5c1ab, b.x, 1.7, b.z, 12);
    } else if (b.kind === 'dragon' || b.kind === 'dinosaur') {
      const dragon = b.kind === 'dragon';
      cylinder(scene, 2.4, 2.6, 0.4, 0x9f9a87, b.x, 0.2, b.z);
      sphere(scene, b.color, b.x, 1.8, b.z, dragon ? 1.1 : 1.5, 1, 0.8);
      const neck = cylinder(scene, 0.35, 0.55, 2.5, b.color, b.x + 1.1, 3.0, b.z, 10);
      neck.rotation.z = -0.45;
      sphere(scene, b.color, b.x + 1.65, 4.1, b.z, 0.7, 0.45, 0.5);
      [-0.8, 0.8].forEach(x => [-0.5, 0.5].forEach(z =>
        cylinder(scene, 0.25, 0.35, 1.2, b.color, b.x + x, 0.9, b.z + z)
      ));
      const tail = cone(scene, 0.55, 2.7, b.color, b.x - 2, 1.8, b.z);
      tail.rotation.z = 1.2;
      if (dragon) {
        [-1, 1].forEach(side => {
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.Float32BufferAttribute([
            b.x - 0.3, 2.1, b.z,
            b.x - 1.5, 4.1, b.z + side * 1.3,
            b.x - 1.7, 2.4, b.z + side * 1.4,
            b.x - 0.7, 1.8, b.z + side * 0.7
          ], 3));
          geometry.setIndex([0, 1, 2, 0, 2, 3]);
          geometry.computeVertexNormals();
          const wing = prepareMesh(new THREE.Mesh(geometry, material(0x5d554b)));
          wing.material.side = THREE.DoubleSide;
          scene.add(wing);
          sphere(scene, 0x343632, b.x + 1.93, 4.18, b.z + side * 0.36, 0.1, 0.1, 0.07);
          const horn = cone(scene, 0.16, 0.5, b.color, b.x + 1.45, 4.55, b.z + side * 0.23);
          horn.rotation.z = 0.35;
        });
        sphere(scene, b.color, b.x + 2.05, 3.98, b.z, 0.5, 0.22, 0.35);
      }
    } else {
      const walls = box(scene, b.w, b.h, b.d, b.color, b.x, b.h / 2, b.z);
      walls.name = 'building-main-wall';
      walls.material.map = masonry;
      box(scene, b.w + 0.2, 0.35, b.d + 0.2, 0xaea395, b.x, 0.18, b.z).name = 'building-base';
      box(scene, b.w + 0.5, 0.35, b.d + 0.5, 0x796f67, b.x, b.h + 0.17, b.z);
      const floors = Math.max(1, Math.floor(b.h / 3));
      const columns = Math.max(1, Math.floor(b.w / 3.2));
      for (let floor = 0; floor < floors; floor++) {
        for (let col = 0; col < columns; col++) {
          const x = b.x + (col - (columns - 1) / 2) * 3.2;
          const y = 1.5 + floor * 3;
          [1, -1].forEach(side => {
            if (side === 1 && floor === 0 && Math.abs(x - b.x) < raceDoorWidth / 2 + 0.425) return;
            const z = b.z + side * (b.d / 2 + 0.05);
            const frame = box(scene, 0.85, 1.2, 0.1, 0xd7c9b2, x, y, z);
            const glass = box(scene, 0.62, 0.95, 0.12, 0x648391, x, y, z + side * 0.06);
            glass.material.roughness = 0.28;
            glass.castShadow = false;
            const mullion = box(scene, 0.05, 0.95, 0.14, 0xcbbfae, x, y, z + side * 0.08);
            mullion.castShadow = false;
            if (side === 1) [frame, glass, mullion].forEach(part => { part.name = 'building-front-window'; });
          });
        }
      }
      const sideColumns = Math.max(1, Math.floor(b.d / 3.2));
      for (let floor = 0; floor < floors; floor++) {
        for (let col = 0; col < sideColumns; col++) {
          const z = b.z + (col - (sideColumns - 1) / 2) * 3.2;
          [-1, 1].forEach(side => {
            const x = b.x + side * (b.w / 2 + 0.05);
            box(scene, 0.1, 1.2, 0.85, 0xd7c9b2, x, 1.5 + floor * 3, z);
            const glass = box(scene, 0.12, 0.95, 0.62, 0x648391, x + side * 0.06, 1.5 + floor * 3, z);
            glass.material.roughness = 0.28;
            glass.castShadow = false;
          });
        }
      }
      box(scene, 1.4, 2.2, 0.1, 0x62544b, b.x, 1.1, b.z + b.d / 2 + 0.06).name = 'building-front-door';
      if (b.kind === 'library') {
        box(scene, 8, 0.4, 2, 0xe9dfca, b.x, 0.2, b.z + b.d / 2 + 0.8);
        [-3, -1, 1, 3].forEach(x =>
          cylinder(scene, 0.22, 0.28, 4.8, 0xe9dfca, b.x + x, 2.8, b.z + b.d / 2 + 0.4, 12)
        );
        box(scene, 8, 0.5, 1.5, 0xe9dfca, b.x, 5.4, b.z + b.d / 2 + 0.4);
        const pedimentShape = new THREE.Shape();
        pedimentShape.moveTo(-4, 0);
        pedimentShape.lineTo(4, 0);
        pedimentShape.lineTo(0, 1.25);
        pedimentShape.closePath();
        const pediment = prepareMesh(new THREE.Mesh(
          new THREE.ExtrudeGeometry(pedimentShape, { depth: 1.3, bevelEnabled: false }), material(0xe9dfca)
        ));
        pediment.name = 'library-pediment';
        pediment.position.set(b.x, 5.65, b.z + b.d / 2 - 0.25);
        scene.add(pediment);
      }
      if (b.kind === 'fisher') {
        box(scene, 2.8, 3.2, 2.8, 0x9f4f40, b.x - 3.5, b.h + 1.6, b.z);
        box(scene, 3.1, 0.3, 3.1, 0x824033, b.x - 3.5, b.h + 3.25, b.z);
        [-1.2, 0, 1.2].forEach(x => [-1.2, 1.2].forEach(z =>
          box(scene, 0.4, 0.7, 0.4, 0x9f4f40, b.x - 3.5 + x, b.h + 3.7, b.z + z)
        ));
      }
      if (b.kind === 'cathedral') {
        box(scene, b.w * 0.75, 4, b.d * 0.8, b.color, b.x, b.h + 2, b.z);
        box(scene, b.w * 0.5, 3, b.d * 0.55, b.color, b.x, b.h + 5.5, b.z).name = 'cathedral-crown';
        [-3.5, -2.6, 2.6, 3.5].forEach(x => [-1, 1].forEach(side =>
          box(scene, 0.32, b.h - 1, 0.2, 0xd0c8b7, b.x + x, b.h / 2, b.z + side * (b.d / 2 + 0.15)).name = 'cathedral-facade-pillar'
        ));
        [-1.7, 1.7].forEach(x => [-1.2, 1.2].forEach(z =>
          box(scene, 0.45, 1.2, 0.45, b.color, b.x + x, b.h + 7.4, b.z + z)
        ));
      }
      if (b.kind === 'gothic') {
        [-b.w / 2 + 0.5, b.w / 2 - 0.5].forEach(x =>
          box(scene, 0.7, b.h + 1, 0.7, b.color, b.x + x, (b.h + 1) / 2, b.z + b.d / 2)
        );
      }
      if (b.kind === 'stadium') {
        box(scene, b.w + 0.4, 0.5, b.d + 0.4, 0x465b68, b.x, b.h + 0.4, b.z);
        box(scene, 5, 0.5, 0.15, 0x234d83, b.x, 3.55, b.z + b.d / 2 + 0.15).name = 'stadium-sign';
      }
    }
    const point = landmarkApproach(b);
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshBasicMaterial({ color: 0xffd46b }));
    marker.position.set(point.x, 1.2, point.z);
    scene.add(marker);
    if (b.kind === 'arena' || b.court) {
      const markerBall = basketball(scene, b.x, b.h + 3.5, b.z, 1.5);
      markerBall.name = 'basketball-marker';
      basketballMarkers.push({ basketball: markerBall, height: markerBall.position.y });
    }
    if (campus === raceCampus) {
      const landmark = new THREE.Group();
      landmark.name = 'race-landmark';
      landmark.userData.landmark = b.name;
      scene.children.slice(firstChild).forEach(child => {
        if (child !== marker && child.name !== 'campus-path' && child.name !== 'basketball-marker') landmark.add(child);
      });
      if (b.raceYaw) {
        landmark.position.set(b.x, 0, b.z);
        landmark.children.forEach(child => {
          child.position.x -= b.x;
          child.position.z -= b.z;
        });
        landmark.rotation.y = b.raceYaw;
      }
      scene.add(landmark);
    }
  });

  scenery.buildings.forEach((b, index) => {
    const building = new THREE.Group();
    building.name = 'campus-building';
    building.position.set(b.x, 0, b.z);
    const wallColor = [0xb69b87, 0xa59582, 0xb5aba0, 0x987c6c][index % 4];
    box(building, b.w, b.h, b.d, wallColor, 0, b.h / 2, 0);
    box(building, b.w + 0.4, 0.35, b.d + 0.4, 0x756d62, 0, b.h + 0.17, 0);
    box(building, b.w + 0.2, 0.3, b.d + 0.2, 0x8f8477, 0, 0.15, 0);
    [-1, 1].forEach(side => {
      box(building, 0.35, b.h, 0.18, 0xd1c4b1, side * (b.w / 2 - 0.3), b.h / 2, b.d / 2 + 0.08);
      [-2.5, 2.5].forEach(x => {
        for (let y = 2; y < b.h; y += 3.2) {
          const frame = box(building, 1.15, 1.45, 0.06, 0xd2c7b5, x, y, side * (b.d / 2 + 0.03));
          const glass = box(building, 0.88, 1.16, 0.08, 0x68828c, x, y, side * (b.d / 2 + 0.07));
          [frame, glass].forEach(part => {
            part.castShadow = false;
            if (side === 1) part.name = 'scenery-front-window';
          });
        }
      });
      [-1.6, 1.6].forEach(z => {
        for (let y = 2; y < b.h; y += 3.2) {
          box(building, 0.08, 1.16, 0.88, 0x68828c, side * (b.w / 2 + 0.05), y, z).castShadow = false;
        }
      });
    });
    box(building, 1.5, 2.1, 0.12, 0x574d43, 0, 1.05, b.d / 2 + 0.1);
    box(building, 2.3, 0.18, 0.8, 0xb9ae9d, 0, 0.09, b.d / 2 + 0.4);
    if (b.interior === 'coffee') {
      building.name = 'coffee-shop';
      box(building, 3.6, 0.25, 1, index % 2 ? 0x426b5a : 0x855446, 0, 2.7, b.d / 2 + 0.45).name = 'coffee-awning';
      textSign(building, 'COFFEE', 3.6, 0.65, '#36594c', 0, 3.25, b.d / 2 + 0.12);
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshBasicMaterial({ color: 0x80c79e }));
      const point = landmarkApproach(b);
      marker.position.set(point.x, 1.2, point.z);
      scene.add(marker);
      const cup = new THREE.Group();
      cup.name = 'coffee-marker';
      cup.position.y = b.h + 2.1;
      cylinder(cup, 0.8, 0.6, 1.5, 0xf2e5ce, 0, 0, 0, 20);
      cylinder(cup, 0.81, 0.81, 0.12, 0x554539, 0, 0.81, 0, 20);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.1, 8, 20), material(0xf2e5ce));
      handle.position.set(0.8, 0.05, 0);
      cup.add(handle);
      building.add(cup);
      coffeeMarkers.push({ cup, height: cup.position.y });
    }
    scene.add(building);
  });
  scenery.fountains.forEach(({ x, z }) => {
    scene.add(createFountain('fountain', x, z));
  });
  const treeTrunks = prepareMesh(new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.45, 3, 8), material(0x80614c), scenery.trees.length));
  const treeCrowns = prepareMesh(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), material(0x527d51), scenery.trees.length));
  treeTrunks.name = 'tree-trunks';
  treeCrowns.name = 'tree-crowns';
  const treeTransform = new THREE.Object3D();
  scenery.trees.forEach(({ x, z }, index) => {
    treeTransform.position.set(x, 1.5, z);
    treeTransform.scale.set(1, 1, 1);
    treeTransform.updateMatrix();
    treeTrunks.setMatrixAt(index, treeTransform.matrix);
    treeTransform.position.set(x, 4.8, z);
    treeTransform.scale.set(2.6, 2.5, 2.6);
    treeTransform.updateMatrix();
    treeCrowns.setMatrixAt(index, treeTransform.matrix);
  });
  scene.add(treeTrunks, treeCrowns);
  const birds = scenery.trees.filter((_, index) => index % 12 === 5).slice(0, 9).map(({ x, z }, index) => {
    const bird = new THREE.Group();
    bird.name = 'bird';
    const color = [0x6a7074, 0x9a704e, 0x54758b][index % 3];
    sphere(bird, color, 0, 0, 0, 0.15, 0.12, 0.22);
    sphere(bird, color, 0, 0.06, -0.18, 0.11, 0.11, 0.11);
    const beak = cone(bird, 0.045, 0.12, 0xd5a55a, 0, 0.04, -0.3);
    beak.rotation.x = -Math.PI / 2;
    const wings = [-1, 1].map(side => {
      const wing = new THREE.Group();
      wing.position.x = side * 0.12;
      sphere(wing, color, side * 0.16, 0, 0.02, 0.2, 0.05, 0.14);
      bird.add(wing);
      return wing;
    });
    scene.add(bird);
    return { bird, wings, x, z, phase: index * 1.4 };
  });

  [[-7, 40], [7, 40], [-7, 12], [7, 12], [-7, -18], [7, -18], [-33, 6], [33, 6]].forEach(([localX, localZ]) => {
    const x = localX * campusSpacing;
    const z = localZ * campusSpacing;
    cylinder(scene, 0.08, 0.12, 3.2, 0x3e4942, x, 1.6, z, 10);
    cylinder(scene, 0.24, 0.13, 0.45, 0xe9d5a5, x, 3.3, z, 10);
    cylinder(scene, 0, 0.3, 0.25, 0x3e4942, x, 3.65, z, 10);
  });
  const clearOfLandmarks = (x, z, width, depth) => campus.buildings.every(b =>
    Math.abs(x - b.x) > (width + b.w) / 2 + 1 || Math.abs(z - b.z) > (depth + b.d) / 2 + 1
  );
  const benches = [[-12, 30], [12, 30], [-12, -5], [12, -5]]
    .map(([x, z]) => [x * campusSpacing, z * campusSpacing])
    .filter(([x, z]) => clearOfLandmarks(x, z, 5, 2))
    .map(([x, z]) => ({ x, z, w: 4, d: 0.8, y: 0.8 }));
  const addSkateBench = (parent, { x, z }, rotation = 0, length = 4) => {
    const bench = new THREE.Group();
    bench.name = 'skate-bench';
    bench.position.set(x, 0, z);
    bench.rotation.y = rotation;
    box(bench, length, 0.14, 0.8, 0x805d3e, 0, 0.73, 0);
    box(bench, length, 0.55, 0.12, 0x805d3e, 0, 1.08, 0.35);
    [0.5 - length / 2, length / 2 - 0.5]
      .forEach(offset => box(bench, 0.12, 0.7, 0.12, 0x434d46, offset, 0.35, 0));
    parent.add(bench);
  };
  benches.forEach(bench => addSkateBench(scene, bench));
  const ramps = [[-6, 32], [30, 25]]
    .map(([x, z]) => [x * campusSpacing, z * campusSpacing])
    .filter(([x, z]) => clearOfLandmarks(x, z, 4, 6))
    .map(([x, z]) => ({ x, z, w: 4, d: 6, h: 1.2 }));
  ramps.forEach(({ x, z, w, d, h }) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -w / 2, 0, d / 2, w / 2, 0, d / 2, -w / 2, h, -d / 2, w / 2, h, -d / 2,
      -w / 2, 0, -d / 2, w / 2, 0, -d / 2
    ], 3));
    geometry.setIndex([0, 2, 1, 1, 2, 3, 0, 4, 2, 1, 3, 5, 2, 4, 3, 3, 4, 5]);
    geometry.computeVertexNormals();
    const mesh = prepareMesh(new THREE.Mesh(geometry, material(0xa67247)));
    mesh.name = 'skate-ramp';
    mesh.material.side = THREE.DoubleSide;
    mesh.position.set(x, 0, z);
    scene.add(mesh);
    box(scene, w, 0.12, 0.15, 0xd7c8a9, x, h, z - d / 2).name = 'skate-ramp';
  });

  const addEye = (parent, x, y, z, iris = 0x684b39) => {
    sphere(parent, 0xfaf8f1, x, y, z + 0.01, 0.067, 0.075, 0.024);
    sphere(parent, iris, x, y, z - 0.012, 0.04, 0.047, 0.012);
    sphere(parent, 0x161b22, x, y, z - 0.022, 0.022, 0.03, 0.009);
    sphere(parent, 0xffffff, x - 0.012, y + 0.017, z - 0.031, 0.011, 0.012, 0.004);
  };
  const addPlant = (parent, x, z, y = 0) => {
    const plant = new THREE.Group();
    plant.name = 'interior-plant';
    plant.position.set(x, y, z);
    parent.add(plant);
    cylinder(plant, 0.28, 0.2, 0.45, 0xa97759, 0, 0.23, 0, 10);
    cylinder(plant, 0.045, 0.06, 0.8, 0x53704b, 0, 0.8, 0, 8);
    [[0, 1.3, 0], [-0.28, 1.1, 0], [0.28, 1.1, 0.05]].forEach(([dx, dy, dz]) =>
      sphere(plant, 0x5c8756, dx, dy, dz, 0.3, 0.35, 0.25)
    );
  };
  const person = (shirt, skin, showEyes = true) => {
    const group = new THREE.Group();
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    const headPivot = new THREE.Group();
    const face = new THREE.Group();
    pivot.position.y = 1.25;
    body.position.y = -1.25;
    headPivot.position.y = 2.3;
    face.position.y = -2.3;
    group.add(pivot);
    pivot.add(body);
    body.add(headPivot);
    headPivot.add(face);
    const torso = sphere(body, shirt, 0, 1.45, 0, 0.48, 0.62, 0.29);
    cylinder(body, 0.14, 0.17, 0.23, skin, 0, 2.02, 0, 12);
    const head = sphere(face, skin, 0, 2.3, 0, 0.32, 0.38, 0.3);
    const hair = prepareMesh(new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      material(0x42362e)
    ));
    hair.name = 'person-hair';
    hair.position.set(0, 2.53, 0.02);
    hair.scale.y = 0.54;
    face.add(hair);
    if (showEyes) [-0.14, 0.14].forEach(x => addEye(face, x, 2.4, -0.29));
    const legs = [-0.21, 0.21].map(x => {
      const leg = new THREE.Group();
      leg.position.set(x, 0.95, 0);
      body.add(leg);
      cylinder(leg, 0.16, 0.13, 0.75, 0x344658, 0, -0.37, 0, 10);
      sphere(leg, 0x323834, 0, -0.83, -0.07, 0.17, 0.1, 0.25);
      return leg;
    });
    const arms = [-0.52, 0.52].map(x => {
      const arm = new THREE.Group();
      arm.position.set(x, 1.85, 0);
      body.add(arm);
      cylinder(arm, 0.15, 0.12, 0.58, shirt, 0, -0.3, 0, 10);
      cylinder(arm, 0.1, 0.09, 0.28, skin, 0, -0.72, 0, 10);
      sphere(arm, skin, 0, -0.88, 0, 0.1, 0.13, 0.1);
      return arm;
    });
    scene.add(group);
    return { group, pivot, body, torso, head, headPivot, face, hair, legs, arms };
  };
  const avatar = person(0x537a99, 0xdcae89, false);
  avatar.body.visible = false;
  const mascotModels = {};
  let robotFlames;
  Object.entries(mascots).forEach(([id, option]) => {
    const model = person(option.shirt, option.skin, false);
    scene.remove(model.group);
    avatar.pivot.add(model.body);
    model.body.visible = false;
    model.hair.visible = id === 'quaker';
    const body = model.body;
    const face = model.face;
    const eye = (x, y, z, iris) => addEye(face, x, y, z, iris);
    if (id === 'dragon') {
      sphere(face, option.skin, 0, 2.17, -0.31, 0.31, 0.2, 0.3);
      [-0.18, 0.18].forEach(x => {
        eye(x, 2.4, -0.29);
        sphere(face, 0x314d37, x * 0.7, 2.23, -0.58, 0.035, 0.025, 0.02);
      });
      [[-0.3, 0.3], [0.32, 0.28], [0.94, 0.24], [1.56, 0.2]]
        .forEach(([contour, height]) => {
          const z = 0.3 * Math.sin(contour);
          const base = 2.3 + 0.38 * Math.cos(contour);
          const angle = Math.atan2(z / (0.3 ** 2), (base - 2.3) / (0.38 ** 2));
          const spike = cone(face, 0.09, height, 0xe7d8ad, 0,
            base + Math.cos(angle) * height / 2, z + Math.sin(angle) * height / 2);
          spike.rotation.x = angle;
          spike.name = 'dragon-head-spike';
        });
      const tailPath = new THREE.CatmullRomCurve3([
        [0, 1.05, 0.35], [0, 0.88, 0.75], [0, 0.48, 1.1],
        [0.08, 0.17, 1.55], [0.28, 0.11, 2], [0.65, 0.09, 2.4]
      ].map(point => new THREE.Vector3(...point)));
      const tailGeometry = new THREE.TubeGeometry(tailPath, 48, 0.22, 10, false);
      const tailPositions = tailGeometry.attributes.position;
      const tailVertex = new THREE.Vector3();
      const tailCenter = new THREE.Vector3();
      for (let ring = 0; ring <= 48; ring++) {
        tailPath.getPointAt(ring / 48, tailCenter);
        for (let segment = 0; segment <= 10; segment++) {
          const index = ring * 11 + segment;
          tailVertex.fromBufferAttribute(tailPositions, index).sub(tailCenter)
            .multiplyScalar(1 - 0.9 * ring / 48).add(tailCenter);
          tailPositions.setXYZ(index, tailVertex.x, tailVertex.y, tailVertex.z);
        }
      }
      tailGeometry.computeVertexNormals();
      const tail = prepareMesh(new THREE.Mesh(tailGeometry, material(option.skin)));
      tail.name = 'dragon-tail';
      tail.scale.set(0.82, 0.75, 2 / 3);
      tail.position.set(0, 0.35, -0.06);
      body.add(tail);
      [0.12, 0.28, 0.44, 0.6, 0.76, 0.9].forEach(t => {
        const point = tailPath.getPointAt(t);
        const radius = 0.22 * (1 - 0.9 * t);
        const height = radius * 2.7;
        const angle = Math.PI / 4;
        const spike = cone(tail, radius * 0.8, height, 0xe7d8ad,
          point.x, point.y + radius + height * Math.cos(angle) / 2, point.z + height * Math.sin(angle) / 2, 6);
        spike.rotation.x = angle;
        spike.name = 'dragon-tail-spike';
      });
    } else if (id === 'ram') {
      sphere(face, 0xbda787, 0, 2.13, -0.25, 0.24, 0.2, 0.22);
      const hornCurve = new THREE.CatmullRomCurve3([
        [0.21, 2.51, 0.11], [0.32, 2.65, 0.03], [0.51, 2.65, -0.02],
        [0.59, 2.52, -0.05], [0.52, 2.39, -0.08], [0.39, 2.4, -0.09],
        [0.37, 2.48, -0.09]
      ].map(point => new THREE.Vector3(...point)));
      const hornGeometry = new THREE.TubeGeometry(hornCurve, 48, 0.13, 10, false);
      const positions = hornGeometry.attributes.position;
      const vertex = new THREE.Vector3();
      const center = new THREE.Vector3();
      for (let ring = 0; ring <= 48; ring++) {
        hornCurve.getPointAt(ring / 48, center);
        for (let segment = 0; segment <= 10; segment++) {
          const index = ring * 11 + segment;
          vertex.fromBufferAttribute(positions, index).sub(center).multiplyScalar(1 - 0.92 * ring / 48).add(center);
          positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
        }
      }
      hornGeometry.computeVertexNormals();
      [-1, 1].forEach(side => {
        const horn = prepareMesh(new THREE.Mesh(hornGeometry, material(0xc5a052)));
        horn.scale.x = side;
        horn.position.z = -0.2;
        face.add(horn);
        sphere(face, option.skin, side * 0.34, 2.38, 0.07, 0.15, 0.1, 0.1);
        eye(side * 0.15, 2.4, -0.29);
        sphere(face, 0x554d42, side * 0.1, 2.14, -0.46, 0.03, 0.025, 0.02);
      });
    } else if (id === 'panther') {
      sphere(face, 0xd8b37e, 0, 2.15, -0.27, 0.25, 0.17, 0.22);
      [-1, 1].forEach(side => {
        sphere(face, option.skin, side * 0.25, 2.59, 0, 0.14, 0.15, 0.1);
        sphere(face, 0x514433, side * 0.25, 2.6, -0.08, 0.08, 0.09, 0.03);
        eye(side * 0.14, 2.4, -0.29, 0x526d37);
      });
      sphere(face, 0x202426, 0, 2.2, -0.47, 0.08, 0.06, 0.05);
    } else if (id === 'devil') {
      sphere(face, 0xd9ac84, 0, 2.22, -0.2, 0.25, 0.25, 0.2);
      sphere(face, 0xc28b68, 0, 2.26, -0.4, 0.1, 0.1, 0.12);
      [-1, 1].forEach(side => {
        const horn = cone(face, 0.09, 0.3, option.skin, side * 0.22, 2.7, 0);
        horn.rotation.z = -side * 0.3;
        sphere(face, 0xd9ac84, side * 0.32, 2.3, 0, 0.1, 0.16, 0.06);
        eye(side * 0.14, 2.4, -0.29);
      });
      const beard = cone(face, 0.1, 0.25, 0x202838, 0, 2.02, -0.3);
      beard.rotation.z = Math.PI;
    } else if (id === 'robot') {
      model.torso.visible = false;
      model.head.visible = false;
      cylinder(body, 0.43, 0.33, 1.05, 0x3e596b, 0, 1.48, 0, 8).scale.z = 0.76;
      box(face, 0.68, 0.55, 0.55, 0xb5c9d0, 0, 2.34, 0);
      box(face, 0.58, 0.29, 0.04, 0x152f42, 0, 2.37, -0.29);
      [-0.13, 0.13].forEach(x => {
        sphere(face, 0x7ce4f2, x, 2.39, -0.316, 0.07, 0.05, 0.009);
        sphere(face, 0xe7ffff, x - 0.014, 2.4, -0.326, 0.016, 0.013, 0.004);
      });
      [-1, 1].forEach(side => sphere(face, 0x718c9b, side * 0.36, 2.34, 0, 0.09, 0.13, 0.14));
      cylinder(face, 0.035, 0.035, 0.15, 0x718c9b, 0, 2.69, 0, 10);
      sphere(face, 0x7ce4f2, 0, 2.79, 0, 0.06, 0.06, 0.06);
      model.arms.forEach(arm => sphere(arm, 0x91abb7, 0, 0, 0, 0.18, 0.18, 0.18));
      model.legs.forEach(leg => leg.children[0].material.color.setHex(0x718c9b));
      const jetpack = new THREE.Group();
      jetpack.name = 'robot-jetpack';
      body.add(jetpack);
      box(jetpack, 0.52, 0.56, 0.22, 0x263e50, 0, 1.55, 0.4);
      robotFlames = new THREE.Group();
      robotFlames.name = 'robot-jet-flames';
      robotFlames.visible = false;
      jetpack.add(robotFlames);
      [-0.24, 0.24].forEach(x => {
        cylinder(jetpack, 0.13, 0.13, 0.65, 0x9eb7c0, x, 1.55, 0.45, 12);
        cylinder(jetpack, 0.15, 0.12, 0.12, 0x334c5c, x, 1.18, 0.45, 12);
        const flame = cone(robotFlames, 0.11, 0.48, 0xff6a00, x, 0.89, 0.45);
        flame.rotation.z = Math.PI;
        const core = cone(robotFlames, 0.055, 0.27, 0xffdf3e, x, 0.98, 0.45);
        core.rotation.z = Math.PI;
      });
    } else {
      [-0.14, 0.14].forEach(x => eye(x, 2.4, -0.29, 0x4272a0));
      sphere(face, 0xc58e70, 0, 2.26, -0.31, 0.08, 0.1, 0.09);
      cylinder(face, 0.41, 0.41, 0.1, 0x142f61, 0, 2.64, 0, 12);
      cylinder(face, 0.25, 0.3, 0.26, 0x142f61, 0, 2.79, 0, 12);
      cylinder(face, 0.26, 0.26, 0.055, 0xf5f2e8, 0, 2.71, 0, 12);
      model.arms.forEach(arm => arm.children[0].material.color.setHex(0xf5f2e8));
      model.legs.forEach(leg => leg.children[0].material.color.setHex(0xf5f2e8));
    }
    const upperParts = body.children.filter(child => !model.legs.includes(child) && child.name !== 'dragon-tail');
    const upperBody = new THREE.Group();
    upperBody.name = 'character-upper';
    upperBody.position.y = 0.95;
    const upperContent = new THREE.Group();
    upperContent.name = 'character-upper-content';
    upperContent.position.y = -0.95;
    upperBody.add(upperContent);
    body.add(upperBody);
    upperParts.forEach(part => upperContent.add(part));
    model.headPivot.name = 'character-head';
    model.upperBody = upperBody;
    mascotModels[id] = model;
    const coffee = new THREE.Group();
    coffee.name = 'held-coffee';
    coffee.position.set(0, -0.9, -0.12);
    cylinder(coffee, 0.12, 0.09, 0.26, 0xe7d8c0, 0, 0, 0, 12);
    cylinder(coffee, 0.13, 0.13, 0.05, 0x59483c, 0, 0.15, 0, 12);
    coffee.visible = false;
    model.arms[1].add(coffee);
    model.coffee = coffee;
  });
  let activeMascot = mascotModels[campus.mascot];
  if (!activeMascot) throw new Error(`Unknown campus mascot: ${campus.mascot}`);
  activeMascot.body.visible = true;
  const skateboard = new THREE.Group();
  skateboard.name = 'skateboard';
  avatar.group.add(skateboard);
  box(skateboard, 0.65, 0.12, 1.8, 0x9b593c, 0, 0.18, 0);
  box(skateboard, 0.6, 0.035, 1.7, 0x303b3c, 0, 0.26, 0);
  [-0.31, 0.31].forEach(x => [-0.58, 0.58].forEach(z => {
    const wheel = cylinder(skateboard, 0.13, 0.13, 0.1, 0xe4dbba, x, 0.1, z, 12);
    wheel.rotation.z = Math.PI / 2;
  }));
  skateboard.visible = false;
  const people = [
    { ...person(0xb76759, 0xa96f50), x: -8, z: 5, phase: 0, walking: true },
    { ...person(0x6b789f, 0xe6bc9e), x: 7, z: 9, phase: 2, walking: true },
    { ...person(0xc79a4c, 0x80563f), x: -12, z: -3, phase: 1, walking: false },
    { ...person(0x758e6c, 0xd8a881), x: -10, z: -3, phase: 3, walking: false },
    { ...person(0xa87086, 0xb67c5e), x: 12, z: 4, phase: 4, walking: true }
  ].map(p => ({ ...p, x: p.x * campusSpacing, z: p.z * campusSpacing }));
  [
    [-32, 23], [32, 20], [-33, -27], [34, -30], [-5, 24],
    [6, -24], [-20, 18], [22, 15], [-7, -18], [8, -35],
    [-38, 6], [38, 10], [-17, 36], [19, -37]
  ].map(([x, z]) => [x * campusSpacing, z * campusSpacing])
    .filter(([x, z]) => clearOfLandmarks(x, z, 5, 2)).forEach(([x, z], index) => {
    people.push({
      ...person([0x587a97, 0xa66457, 0x7d8b63, 0xa47f54][index % 4],
        [0xd6ac8b, 0x9b684c, 0xc98e69, 0x7f5946][index % 4]),
      x, z, phase: index * 0.8, walking: index % 4 !== 0
    });
  });
  people.forEach(actor => { actor.group.name = 'campus-person'; });
  const player = { ...campusStart, y: 0, heading: 0, velocityY: 0, jumps: 0, flip: 0 };
  const courtWalls = [
    { x: -15, z: 0, w: 1, d: 42 }, { x: 15, z: 0, w: 1, d: 42 },
    { x: 0, z: -21, w: 31, d: 1 }, { x: 0, z: 21, w: 31, d: 1 }
  ];
  const cameraObstacles = outdoorObstacles.map(b => new THREE.Box3(
    new THREE.Vector3(b.x - b.w / 2 - 0.15, 0, b.z - b.d / 2 - 0.15),
    new THREE.Vector3(b.x + b.w / 2 + 0.15, b.h + (b.kind === 'cathedral' ? 7 : 4), b.z + b.d / 2 + 0.15)
  ));
  const cameraTarget = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3();
  const alternateDirection = new THREE.Vector3();
  const intersection = new THREE.Vector3();
  const cameraRay = new THREE.Ray();
  const hoverRaycaster = new THREE.Raycaster();
  const hoverPointer = new THREE.Vector2();
  const hoverHit = new THREE.Vector3();
  let frame;
  let previous;
  let elapsed = 0;
  let outdoorElapsed = 0;
  let lastUpdate = -1;
  let yaw = 0;
  let viewYaw = 0;
  let pitch = 0.32;
  let viewPitch = pitch;
  let viewDistance = 10;
  let visualHeading = player.heading;
  let movementYaw = yaw;
  let previousInput = '';
  let manualLookTime = 0;
  let focused = null;
  let found = [];
  let court = null;
  const courts = new Map();
  let inCourt = false;
  let standaloneCourt = false;
  let library = null;
  let bookstore = null;
  let coffeeShop = null;
  let genericInterior = null;
  let museumInterior = null;
  let activeBuildingInterior = null;
  let inLibrary = false;
  let inBookstore = false;
  let inCoffeeShop = false;
  let inGenericInterior = false;
  const bookstoreState = { level: 0, riding: 0 };
  let outdoorState = null;
  const shots = [];
  let shotCharge = null;
  let message = '';
  let score = 0;
  let skatePoints = 0;
  let pendingKickflip = false;
  let jetpackActive = false;
  let jetpackSoundActive = false;
  let grindSoundActive = false;
  let hasCoffee = false;
  let drinking = null;
  let skating = false;
  let skateState = '';
  let skateSlide = null;
  const skateVelocity = { x: 0, z: 0 };
  let race = null;
  let raceReported = false;

  const createCourt = (theme, standalone) => {
    const scale = standalone ? 4 / 3 : 1;
    const halfExtent = 21 * scale;
    const wallHeight = 10;
    const courtHoops = hoops.map(target => ({ ...target, z: target.z * scale }));
    const indoor = new THREE.Scene();
    indoor.background = new THREE.Color(0x263f55);
    indoor.add(new THREE.HemisphereLight(0xffffff, 0x6a6e78, 2));
    const light = new THREE.DirectionalLight(0xfff1d7, 2);
    light.position.set(-5, 15, 5);
    indoor.add(light);
    const daylight = new THREE.DirectionalLight(0xffe9c9, 0.7);
    daylight.name = 'court-daylight';
    daylight.position.set(-21, 9, -8);
    indoor.add(daylight);
    const woodCanvas = document.createElement('canvas');
    woodCanvas.width = 512;
    woodCanvas.height = 512;
    const woodContext = woodCanvas.getContext('2d');
    const plankColors = ['#c58a50', '#d09a61', '#b97e47', '#d5a26c'];
    for (let column = 0; column < 16; column++) {
      const x = column * 32;
      woodContext.fillStyle = plankColors[column % plankColors.length];
      woodContext.fillRect(x, 0, 31, 512);
      woodContext.fillStyle = 'rgba(105, 61, 30, 0.25)';
      for (let y = (column % 2) * 64; y < 512; y += 128) woodContext.fillRect(x, y, 31, 1);
      woodContext.strokeStyle = 'rgba(100, 54, 25, 0.16)';
      woodContext.lineWidth = 1;
      [7, 15, 24].forEach((offset, index) => {
        woodContext.beginPath();
        woodContext.moveTo(x + offset, 0);
        for (let y = 32; y <= 512; y += 32) {
          woodContext.lineTo(x + offset + Math.sin(y / 35 + column + index) * 2, y);
        }
        woodContext.stroke();
      });
    }
    const woodTexture = new THREE.CanvasTexture(woodCanvas);
    woodTexture.colorSpace = THREE.SRGBColorSpace;
    woodTexture.wrapS = woodTexture.wrapT = THREE.RepeatWrapping;
    woodTexture.repeat.set(4, 4);
    textures.push(woodTexture);
    const floor = box(indoor, 42 * scale, 0.2, 42 * scale, 0xffffff, 0, -0.15, 0);
    floor.name = 'court-wood-floor';
    floor.material.map = woodTexture;
    box(indoor, 28 * scale, 0.02, 0.12, 0xf6f1dc, 0, -0.03, 0);
    [-14, 14].forEach(x => box(indoor, 0.12, 0.02, 38 * scale, 0xf6f1dc, x * scale, -0.03, 0));
    [-19, 19].forEach(z => box(indoor, 28 * scale, 0.02, 0.12, 0xf6f1dc, 0, -0.03, z * scale));
    const centerCircle = new THREE.Mesh(new THREE.RingGeometry(3.5 * scale, 3.65 * scale, 48), material(theme.paint));
    centerCircle.rotation.x = -Math.PI / 2;
    centerCircle.position.y = -0.02;
    indoor.add(centerCircle);
    [-16, 16].forEach(z => {
      box(indoor, 5 * scale, 0.03, 6 * scale, theme.paint, 0, -0.02, z * scale).name = 'court-paint';
    });
    [-14.7, 14.7].forEach(x => box(indoor, 0.55, 0.025, 38 * scale, theme.accent, x * scale, -0.025, 0));
    const radius = threePointRadius * scale;
    const corner = threePointCorner * scale;
    const angle = Math.acos(corner / radius);
    courtHoops.forEach(target => {
      const side = Math.sign(target.z);
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(radius - 0.06, radius + 0.06, 64, 1, side < 0 ? Math.PI + angle : angle, Math.PI - 2 * angle),
        material(0xf6f1dc)
      );
      arc.name = 'three-point-line';
      arc.rotation.x = -Math.PI / 2;
      arc.position.set(target.x, -0.005, target.z);
      indoor.add(arc);
      const endZ = target.z - side * Math.sqrt(radius * radius - corner * corner);
      const baselineZ = side * 19 * scale;
      [-1, 1].forEach(edge => {
        box(indoor, 0.12, 0.02, Math.abs(baselineZ - endZ), 0xf6f1dc,
          edge * corner, -0.005, (baselineZ + endZ) / 2).name = 'three-point-line';
      });
    });
    const rims = [];
    courtHoops.forEach(target => {
      const side = Math.sign(target.z);
      box(indoor, 2.8, 1.8, 0.12, 0xe9f1f0, 0, 3.8, target.z + side * 0.75).name = 'basketball-backboard';
      box(indoor, 0.18, 4.8, 0.18, 0x6c7880, 0, 2.4, target.z + side);
      const front = target.z + side * 0.68;
      [[-0.6, 3.7, 0.06, 0.8], [0.6, 3.7, 0.06, 0.8],
        [0, 4.1, 1.25, 0.06], [0, 3.3, 1.25, 0.06]].forEach(([x, y, w, h]) => {
        box(indoor, w, h, 0.03, 0xd65438, x, y, front).name = 'backboard-target';
      });
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.055, 8, 24), material(0xdb6334));
      rim.name = 'basketball-rim';
      rim.rotation.x = Math.PI / 2;
      rim.position.set(target.x, target.y, target.z);
      indoor.add(rim);
      rims.push({ mesh: rim, flash: 0 });
      const net = new THREE.Group();
      net.name = 'basketball-net';
      net.position.set(target.x, target.y, target.z);
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI * 2 / 12;
        const top = new THREE.Vector3(Math.cos(angle) * 0.42, 0, Math.sin(angle) * 0.42);
        const bottom = new THREE.Vector3(Math.cos(angle + 0.2) * 0.24, -0.75, Math.sin(angle + 0.2) * 0.24);
        const strand = cylinder(net, 0.015, 0.015, top.distanceTo(bottom), 0xf1ede3, 0, 0, 0, 6);
        strand.position.copy(top).add(bottom).multiplyScalar(0.5);
        strand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.sub(bottom).normalize());
      }
      [0.26, 0.34].forEach((radius, index) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 6, 24), material(0xf1ede3));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = -0.6 + index * 0.3;
        net.add(ring);
      });
      indoor.add(net);
    });
    const brickCanvas = document.createElement('canvas');
    brickCanvas.width = 256;
    brickCanvas.height = 128;
    const brickContext = brickCanvas.getContext('2d');
    brickContext.fillStyle = '#394f5b';
    brickContext.fillRect(0, 0, 256, 128);
    for (let row = 0; row < 8; row++) {
      for (let column = -1; column < 5; column++) {
        brickContext.fillStyle = (row + column) % 3 === 0 ? '#577180' : '#4a6473';
        brickContext.fillRect(column * 64 + (row % 2) * 32 + 1, row * 16 + 1, 62, 14);
      }
    }
    const brickTexture = new THREE.CanvasTexture(brickCanvas);
    brickTexture.colorSpace = THREE.SRGBColorSpace;
    brickTexture.wrapS = brickTexture.wrapT = THREE.RepeatWrapping;
    textures.push(brickTexture);
    const brickWall = (w, d, x, z, height = wallHeight, y = height / 2) => {
      const wall = box(indoor, w, height, d, 0xffffff, x, y, z);
      wall.name = 'court-brick-wall';
      wall.material.map = brickTexture;
      const positions = wall.geometry.attributes.position;
      const normals = wall.geometry.attributes.normal;
      const uvs = wall.geometry.attributes.uv;
      for (let i = 0; i < positions.count; i++) {
        const horizontal = normals.getX(i) ? positions.getZ(i) + z : positions.getX(i) + x;
        const vertical = normals.getY(i) ? positions.getZ(i) + z : positions.getY(i) + y;
        uvs.setXY(i, horizontal * 10 / 42, vertical * (normals.getY(i) ? 10 / 42 : 4 / 10));
      }
    };
    const bleachers = [];
    const skateBenches = [];
    [-1, 1].forEach(side => {
      for (let row = 0; row < 4; row++) {
        bleachers.push({ x: side * (15.8 + row * 1.3) * scale, z: 0, w: 1.3 * scale, d: 38 * scale, y: 0.6 + row * 0.5 });
        box(indoor, 1.3 * scale, 0.6 + row * 0.5, 38 * scale, row % 2 ? theme.paint : theme.seats,
          side * (15.8 + row * 1.3) * scale, (0.6 + row * 0.5) / 2, 0);
      }
      brickWall(0.5, 42 * scale, side * halfExtent, 0);
    });
    if (standalone) {
      [-1, 1].forEach(side => [-8, 8].forEach(z => {
        const bench = { x: side * 11 * scale, z: z * scale, w: 0.8, d: 8, y: 0.8 };
        skateBenches.push(bench);
        addSkateBench(indoor, bench, side * Math.PI / 2, bench.d);
      }));
    }
    [-1, 1].forEach(side => {
      const z = side * halfExtent;
      const doorX = side * 6 * scale;
      const leftEdge = -halfExtent + 1.3;
      const rightEdge = halfExtent - 1.3;
      brickWall(doorX - 1.3 - leftEdge, 0.5, (doorX - 1.3 + leftEdge) / 2, z);
      brickWall(rightEdge - doorX - 1.3, 0.5, (rightEdge + doorX + 1.3) / 2, z);
      brickWall(2.6, 0.5, doorX, z, wallHeight - 3.3, (wallHeight + 3.3) / 2);
    });
    const windowSurface = document.createElement('canvas');
    windowSurface.width = 256;
    windowSurface.height = 256;
    const windowContext = windowSurface.getContext('2d');
    const windowGradient = windowContext.createLinearGradient(0, 0, 0, 256);
    windowGradient.addColorStop(0, '#c3dfea');
    windowGradient.addColorStop(0.58, '#edf2e8');
    windowGradient.addColorStop(0.6, '#abc99c');
    windowGradient.addColorStop(1, '#86aa7a');
    windowContext.fillStyle = windowGradient;
    windowContext.fillRect(0, 0, 256, 256);
    [25, 82, 145, 210, 255].forEach((x, index) => {
      const foliage = windowContext.createRadialGradient(x, 164 + index % 2 * 8, 0, x, 164 + index % 2 * 8, 35);
      foliage.addColorStop(0, 'rgba(80, 129, 89, 0.45)');
      foliage.addColorStop(1, 'rgba(80, 129, 89, 0)');
      windowContext.fillStyle = foliage;
      windowContext.fillRect(x - 35, 129 + index % 2 * 8, 70, 70);
    });
    const windowTexture = new THREE.CanvasTexture(windowSurface);
    windowTexture.colorSpace = THREE.SRGBColorSpace;
    textures.push(windowTexture);
    addCampusWindows(indoor, [6], halfExtent, halfExtent, false,
      { width: 6, height: 3.75, texture: windowTexture, endWindows: false });
    [-10, 10].forEach(z => {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 8),
        new THREE.MeshBasicMaterial({ color: 0xffeac1, transparent: true, opacity: 0.12, depthWrite: false }));
      patch.name = 'court-sunlight';
      patch.position.set(-14 * scale, 0.025, (z + 1) * scale);
      patch.rotation.set(-Math.PI / 2, 0, -0.2);
      indoor.add(patch);
    });
    const doors = [-1, 1].map(side => {
      const door = new THREE.Group();
      door.name = 'court-door';
      door.position.x = side * 6 * scale;
      door.position.z = side * (halfExtent - 0.25);
      [-1, 1].forEach(half => {
        const panel = new THREE.Group();
        panel.name = 'court-door-leaf';
        panel.position.x = half * 1.2;
        box(panel, 1.2, 3.2, 0.15, 0x344c56, -half * 0.6, 1.6, 0);
        box(panel, 0.72, 1.05, 0.03, 0x88a9b5, -half * 0.6, 2.25, -side * 0.09).name = 'court-door-window';
        sphere(panel, 0xd4e1d6, -half * 1.02, 1.35, -side * 0.13, 0.07, 0.07, 0.07).name = 'court-door-handle';
        door.add(panel);
      });
      [-1, 1].forEach(half => box(door, 0.12, 3.3, 0.2, 0xd4e1d6, half * 1.25, 1.65, 0));
      box(door, 2.6, 0.15, 0.2, 0xd4e1d6, 0, 3.3, 0);
      indoor.add(door);
      return door;
    });
    const ball = basketball(indoor, 0, 0, 0, 0.24);
    const seats = [-1, 1].flatMap(side => [0, 1, 2].flatMap(row =>
      [-12, -6, 0, 6, 12].map(z => [side * (17.1 + row * 1.3) * scale, z * scale, 0.2 + row * 0.5])
    ));
    const initialSeats = Array.from({ length: 5 }, (_, index) => {
      const side = index % 2 ? 1 : -1;
      const x = side * (17.1 + index % 3 * 1.3) * scale;
      const choices = seats.filter(seat => seat[0] === x);
      return choices[Math.floor(Math.random() * choices.length)];
    });
    const playSpots = [[-8, -7], [9, 7], [8, -1]].map(([x, z]) => [x * scale, z * scale]);
    const skinTones = [0xdbad8d, 0xc58a68, 0x80553e, 0xd5a481, 0x684831,
      0xb57851, 0x936448, 0xc99775, 0x73513a, 0xd3a785];
    const hairColors = [0x211c1a, 0x523a2e, 0x30231e, 0x7d593a, 0x181616, 0x9b805f];
    const players = Array.from({ length: 10 }, (_, index) => {
      const actor = person([0xa34b49, 0x6889a4, 0x7d8b63, 0x815b70, 0x668279][index % 5], skinTones[index]);
      const hairColor = hairColors[index % hairColors.length];
      actor.hair.material.color.setHex(hairColor);
      if (index % 4 === 1) actor.hair.scale.set(1.08, 0.8, 1.08);
      if (index % 4 === 2) actor.hair.scale.set(0.98, 0.65, 1.04);
      indoor.add(actor.group);
      actor.group.name = 'court-person';
      const role = index < 3 ? 'playing' : index < 8 ? 'seated' : 'outside';
      const spot = index < 3 ? playSpots[index] : initialSeats[(index - 3) % initialSeats.length];
      actor.group.userData.role = role;
      actor.group.visible = role !== 'outside';
      actor.group.position.set(spot[0], role === 'seated' ? spot[2] : 0, spot[1]);
      if (role === 'seated') {
        actor.group.rotation.y = Math.sign(spot[0]) * Math.PI / 2;
        actor.legs.forEach(leg => { leg.rotation.x = Math.PI / 2; });
      }
      const ball = basketball(indoor, 0, 0.3, 0, 0.24);
      ball.visible = role === 'playing';
      return { actor, ball, role, spot, timer: index * 0.7, shot: null, shotsTaken: index * 2,
        hoopIndex: index % 2, phase: index * 1.7 };
    });
    const arenaWalls = [
      { x: -halfExtent, z: 0, w: 0.5, d: 2 * halfExtent },
      { x: halfExtent, z: 0, w: 0.5, d: 2 * halfExtent },
      { x: 0, z: -halfExtent, w: 2 * halfExtent, d: 0.5 },
      { x: 0, z: halfExtent, w: 2 * halfExtent, d: 0.5 }
    ];
    const obstacles = arenaWalls.map(w => new THREE.Box3(
      new THREE.Vector3(w.x - w.w / 2, 0, w.z - w.d / 2),
      new THREE.Vector3(w.x + w.w / 2, wallHeight, w.z + w.d / 2)
    ));
    const bleacherObstacles = [...bleachers, ...skateBenches].map(bench => ({
      ...bench, w: bench.w - playerCollisionMargin * 2, d: bench.d - playerCollisionMargin * 2
    }));
    return { scene: indoor, ball, players, seats, bleachers, skateBenches, playerWalls: arenaWalls,
      bleacherObstacles, obstacles, rims, doors, hoops: courtHoops, halfExtent, wallHeight, scale, transitionTimer: 0, transitions: 0 };
  };

  const addCampusWindows = (indoor, levels, halfWidth = 15, halfDepth = 21, single = false,
    { width = 5, height = 2.8, texture, endWindows = true } = {}) => {
    const addWindow = (side, x, y, z, rotation) => {
      const frame = new THREE.Group();
      frame.name = 'campus-window';
      frame.userData.side = side;
      frame.position.set(x, y, z);
      frame.rotation.y = rotation;
      box(frame, width, height, 0.12, 0x6a594a, 0, 0, -0.09);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.4, height - 0.4),
        new THREE.MeshBasicMaterial({ map: texture || windowViews[side] }));
      frame.add(glass);
      box(frame, 0.08, height - 0.4, 0.1, 0xddd2bf, 0, 0, 0.06);
      indoor.add(frame);
    };
    levels.forEach(y => {
      const compact = halfWidth < 10;
      const frontColumns = single ? [0] : compact ? [-3.5, 3.5] : [-9, 9];
      const sideColumns = single ? [0] : compact ? [-4.5, 4.5] : [-10, 10];
      if (endWindows) {
        frontColumns.forEach(x => addWindow('north', x, y, -halfDepth + 0.41, 0));
        frontColumns.forEach(x => addWindow('south', x, y, halfDepth - 0.41, Math.PI));
      }
      sideColumns.forEach(z => {
        addWindow('west', -halfWidth + 0.41, y, z, Math.PI / 2);
        addWindow('east', halfWidth - 0.41, y, z, -Math.PI / 2);
      });
    });
  };
  const createLibrary = () => {
    const indoor = new THREE.Scene();
    indoor.background = new THREE.Color(0xd8c6a9);
    indoor.add(new THREE.HemisphereLight(0xffefd5, 0x8c7967, 2));
    const light = new THREE.DirectionalLight(0xffe6c6, 1.6);
    light.position.set(-5, 15, 5);
    indoor.add(light);
    box(indoor, 30, 0.2, 42, 0xb89168, 0, -0.15, 0);
    [-15, 15].forEach(x => box(indoor, 0.5, 8, 42, 0xd0c2a9, x, 4, 0));
    [-21, 21].forEach(z => box(indoor, 30, 8, 0.5, 0xd0c2a9, 0, 4, z));
    addCampusWindows(indoor, [3.7]);
    [-13.5, 13.5].forEach(x => [-17, 16].forEach(z => addPlant(indoor, x, z)));
    const shelves = [];
    const bookPositions = [[], [], [], []];
    [-10, -5, 0, 5, 10].forEach(x => [-9, 1, 11].forEach(z => {
      shelves.push({ x, z, w: 1.2, d: 7 });
      box(indoor, 0.18, 3.2, 7, 0x77523c, x - 0.5, 1.6, z);
      [-3.4, 3.4].forEach(offset => box(indoor, 1.2, 3.2, 0.18, 0x77523c, x, 1.6, z + offset));
      for (let row = 0; row < 5; row++) {
        box(indoor, 1.2, 0.12, 7, 0x77523c, x, 0.15 + row * 0.6, z);
        for (let book = 0; book < 8; book++) {
          bookPositions[(book + row) % bookPositions.length].push([x + 0.05, 0.45 + row * 0.6, z - 2.8 + book * 0.8]);
        }
      }
    }));
    const matrix = new THREE.Matrix4();
    bookPositions.forEach((positions, color) => {
      const books = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.46, 0.65),
        material([0x804d3f, 0x416279, 0x8a7950, 0x627655][color]), positions.length);
      positions.forEach(([x, y, z], index) => {
        matrix.makeTranslation(x, y, z);
        books.setMatrixAt(index, matrix);
      });
      indoor.add(books);
    });
    [-8, 8].forEach(x => {
      box(indoor, 5, 0.2, 2.4, 0x8d6648, x, 1.15, 17);
      [-2, 2].forEach(dx => [-0.8, 0.8].forEach(dz =>
        box(indoor, 0.15, 1.1, 0.15, 0x654b3a, x + dx, 0.55, 17 + dz)
      ));
      [-1.4, 1.4].forEach(dx => {
        box(indoor, 0.8, 0.08, 0.55, 0xe7dcbf, x + dx, 1.3, 16.8);
        cylinder(indoor, 0.15, 0.12, 0.3, 0xe7e2d6, x + dx + 0.6, 1.4, 17, 12);
        const reader = person(dx < 0 ? 0x698498 : 0x987367, dx < 0 ? 0xc6946b : 0x956a51);
        reader.group.name = 'library-reader';
        indoor.add(reader.group);
        reader.group.position.set(x + dx, -0.2, 18.2);
        reader.legs.forEach(leg => { leg.rotation.x = Math.PI / 2; });
        reader.arms.forEach(arm => { arm.rotation.x = 1; });
        box(indoor, 0.9, 0.12, 0.9, 0x765844, x + dx, 0.68, 18.2);
      });
    });
    const obstacles = [...courtWalls, ...shelves];
    return {
      scene: indoor,
      obstacles,
      cameraObstacles: obstacles.map(b => new THREE.Box3(
        new THREE.Vector3(b.x - b.w / 2, 0, b.z - b.d / 2),
        new THREE.Vector3(b.x + b.w / 2, b.h || 8, b.z + b.d / 2)
      ))
    };
  };

  const createGenericInterior = (museum = false) => {
    const indoor = new THREE.Scene();
    indoor.background = new THREE.Color(0xe4ddcf);
    indoor.add(new THREE.HemisphereLight(0xfff3df, 0x857a6b, 2));
    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(-5, 15, 5);
    indoor.add(light);
    box(indoor, 30, 0.2, 42, 0xc3aa8d, 0, -0.15, 0);
    [-15, 15].forEach(x => box(indoor, 0.5, 8, 42, 0xd8cbbc, x, 4, 0));
    [-21, 21].forEach(z => box(indoor, 30, 8, 0.5, 0xd8cbbc, 0, 4, z));
    addCampusWindows(indoor, [3.7], 15, 21, true);
    [-13.5, 13.5].forEach(x => [-17, 16].forEach(z => addPlant(indoor, x, z)));
    const exhibits = [];
    if (museum) {
      const rex = new THREE.Group();
      rex.name = 'museum-t-rex';
      rex.position.set(-4, 0, -6);
      box(rex, 9, 0.4, 4, 0x9c9585, 0, 0.2, 0);
      const green = 0x68795d;
      sphere(rex, green, -0.5, 3.1, 0, 2.1, 1.15, 0.9);
      const tail = cone(rex, 0.75, 4, green, -3.2, 2.9, 0);
      tail.rotation.z = Math.PI / 2;
      sphere(rex, green, 1.25, 3.55, 0, 0.8, 0.9, 0.65);
      sphere(rex, green, 2, 4.1, 0, 1.05, 0.62, 0.65);
      sphere(rex, 0x889878, 2.35, 3.85, 0, 0.85, 0.24, 0.52);
      [-1, 1].forEach(side => {
        const leg = cylinder(rex, 0.38, 0.48, 2.2, green, -0.6, 1.55, side * 0.6, 10);
        leg.rotation.z = -0.12;
        sphere(rex, green, -0.2, 0.55, side * 0.6, 0.65, 0.17, 0.4);
        const arm = cylinder(rex, 0.13, 0.18, 0.75, green, 1.15, 2.75, side * 0.7, 8);
        arm.rotation.z = 0.65;
        sphere(rex, 0x202621, 2.4, 4.28, side * 0.52, 0.09, 0.1, 0.06);
      });
      indoor.add(rex);
      const bear = new THREE.Group();
      bear.name = 'museum-bear';
      bear.position.set(8, 0, 3);
      sphere(bear, 0x85857c, 0, 0.45, 0, 2.2, 0.55, 1.7);
      const fur = 0x77513b;
      sphere(bear, fur, 0, 1.9, 0, 1.3, 0.85, 0.7);
      sphere(bear, fur, 1.1, 2.25, 0, 0.65, 0.6, 0.58);
      sphere(bear, 0xb38a69, 1.6, 2.1, 0, 0.4, 0.3, 0.38);
      sphere(bear, 0x26221f, 1.95, 2.17, 0, 0.12, 0.1, 0.15);
      [-0.48, 0.48].forEach(z => {
        sphere(bear, fur, 1.02, 2.75, z, 0.23, 0.23, 0.2);
        sphere(bear, 0x211c19, 1.52, 2.38, z, 0.07, 0.08, 0.05);
        [-0.8, 0.8].forEach(x => cylinder(bear, 0.26, 0.3, 1.1, fur, x, 1.1, z, 10));
      });
      indoor.add(bear);
      exhibits.push({ x: -4, z: -6, w: 9, d: 4 }, { x: 8, z: 3, w: 4.4, d: 3.4 });
    } else {
      box(indoor, 8, 1.2, 1.5, 0x846c57, 0, 0.6, -12);
      box(indoor, 8.2, 0.1, 1.7, 0xddd0bd, 0, 1.25, -12);
      [-9, 9].forEach(x => {
        box(indoor, 4, 0.6, 1.4, 0x687d77, x, 0.5, 3);
        box(indoor, 4, 1, 0.3, 0x687d77, x, 1, 3.6);
      });
      exhibits.push({ x: 0, z: -12, w: 8, d: 1.5 });
    }
    (museum ? [[-11, 6], [3, -13], [-5, 8], [11, 12]] : [[-9, -5], [6, -7], [-4, 5], [8, 9]]).forEach(([x, z], index) => {
      const visitor = person([0x71899a, 0xa97768, 0x718968, 0x947b9a][index], [0xd3a484, 0x996c53, 0xc28b6e, 0x805c49][index]);
      visitor.group.name = 'building-visitor';
      visitor.group.position.set(x, 0, z);
      indoor.add(visitor.group);
    });
    const obstacles = [...courtWalls, ...exhibits];
    const cameraObstacles = courtWalls.map(w => new THREE.Box3(
      new THREE.Vector3(w.x - w.w / 2, 0, w.z - w.d / 2),
      new THREE.Vector3(w.x + w.w / 2, 8, w.z + w.d / 2)
    ));
    return { scene: indoor, obstacles, cameraObstacles };
  };

  const createBookstore = () => {
    const indoor = new THREE.Scene();
    indoor.background = new THREE.Color(0xe4ddcf);
    indoor.add(new THREE.HemisphereLight(0xfff5e5, 0x81776a, 2));
    const light = new THREE.DirectionalLight(0xffffff, 1.6);
    light.position.set(-5, 15, 5);
    indoor.add(light);
    box(indoor, 30, 0.2, 42, 0xc3aa8d, 0, -0.15, 0);
    [-15, 15].forEach(x => box(indoor, 0.5, 10, 42, 0xd8d0c0, x, 5, 0));
    [-21, 21].forEach(z => box(indoor, 30, 10, 0.5, 0xd8d0c0, 0, 5, z));
    addCampusWindows(indoor, [2.5, 7.1]);
    [-13.5, 13.5].forEach(x => [17, -17].forEach(z => addPlant(indoor, x, z)));
    box(indoor, 29, 0.3, 13, 0x9d8b7b, 0, 4.35, -14.5).name = 'bookstore-upper-floor';
    box(indoor, 17, 0.12, 0.15, 0x5c6870, 0, 5.3, -8.05);
    [-8, -4, 0, 4, 8].forEach(x => box(indoor, 0.1, 0.9, 0.1, 0x5c6870, x, 4.9, -8.05));
    const steps = [];
    const railBarriers = [];
    [-1, 1].forEach(side => {
      const x = side * 11;
      const railAngle = Math.atan2(4.5, 18);
      [-1.5, 1.5].forEach(offset => {
        const rail = box(indoor, 0.15, 0.2, 18.6, 0x66757d, x + offset, 3.05, 1);
        rail.name = 'escalator-rail';
        rail.rotation.x = railAngle;
        const barrier = box(indoor, 0.12, 0.7, 18.6, 0xa2b4b8, x + offset, 2.7, 1);
        barrier.rotation.x = railAngle;
        railBarriers.push({ x: x + offset, z: 1, w: 0.2, d: 18 });
      });
      for (let i = 0; i < 18; i++) {
        const step = box(indoor, 2.7, 0.2, 1.03, 0x8c989d, x, 0, 0);
        step.name = side < 0 ? 'escalator-up-step' : 'escalator-down-step';
        steps.push({ step, side, offset: i });
      }
    });
    const lower = [...courtWalls, ...railBarriers];
    const upper = [...courtWalls, ...railBarriers, { x: 0, z: -8, w: 17, d: 0.2 }];
    const addShelf = (x, z, y, obstacles) => {
      const shelf = { x, z, w: 1.1, d: 5 };
      obstacles.push(shelf);
      box(indoor, 1.1, 2.4, 5, 0x775944, x, y + 1.2, z);
      for (let row = 0; row < 3; row++) {
        for (let book = 0; book < 7; book++) {
          box(indoor, 0.15, 0.5, 0.5, [0x9d574e, 0x4d7186, 0xc3a563, 0x687d5c][(row + book) % 4],
            x + 0.56, y + 0.4 + row * 0.7, z - 2.1 + book * 0.7);
        }
      }
    };
    [-6, -2, 2, 6].forEach(x => {
      addShelf(x, 0, 0, lower);
      addShelf(x, -14, 4.5, upper);
    });
    box(indoor, 7, 1.2, 1.3, 0x655144, 0, 5.1, -18.4);
    box(indoor, 7.2, 0.12, 1.5, 0xd7c9b2, 0, 5.75, -18.4);
    textSign(indoor, 'COFFEE', 5.8, 1.1, '#17613e', 0, 7.6, -20.42);
    const shoppers = [[-7, 13, 0], [-4, 7, 0], [3, 10, 0], [7, 5, 0], [-5, -4, 0],
      [4, -5, 0], [-7, -13, 4.5], [0, -17, 4.5], [7, -12, 4.5]].map(([x, z, y], index) => {
      const actor = person([0x6a8192, 0xa47460, 0x698067][index % 3], [0xd4a888, 0x9a6b50, 0xb78265][index % 3]);
      actor.group.name = 'bookstore-shopper';
      indoor.add(actor.group);
      return { actor, x, y, z, phase: index * 1.4 };
    });
    const cameraObstacles = courtWalls.map(w => new THREE.Box3(
      new THREE.Vector3(w.x - w.w / 2, 0, w.z - w.d / 2),
      new THREE.Vector3(w.x + w.w / 2, 10, w.z + w.d / 2)
    ));
    return { scene: indoor, lower, upper, cameraObstacles, steps, shoppers };
  };

  const createCoffeeShop = () => {
    const indoor = new THREE.Scene();
    indoor.background = new THREE.Color(0xe4ddcf);
    indoor.add(new THREE.HemisphereLight(0xfff3df, 0x857a6b, 2));
    const light = new THREE.DirectionalLight(0xffffff, 1.5);
    light.position.set(-5, 15, 5);
    indoor.add(light);
    box(indoor, 14, 0.2, 18, 0xb99d80, 0, -0.15, 0);
    [-7, 7].forEach(x => box(indoor, 0.5, 6, 18, 0xd8cbbc, x, 3, 0));
    [-9, 9].forEach(z => box(indoor, 14, 6, 0.5, 0xd8cbbc, 0, 3, z));
    addCampusWindows(indoor, [3.4], 7, 9, true);
    [-6, 6].forEach(x => addPlant(indoor, x, 8));
    box(indoor, 7, 1.3, 1.5, 0x795b49, 0, 0.65, -4.5);
    box(indoor, 7.2, 0.12, 1.7, 0xe2d1b8, 0, 1.35, -4.5);
    box(indoor, 9, 1.2, 0.9, 0x795b49, 0, 0.6, -8);
    const machine = new THREE.Group();
    machine.name = 'coffee-machine';
    machine.position.set(3.2, 1.25, -7.9);
    box(machine, 1.25, 1.2, 0.7, 0x596068, 0, 0.6, 0);
    box(machine, 0.95, 0.42, 0.08, 0x222b30, 0, 0.38, 0.39);
    cylinder(machine, 0.08, 0.08, 0.05, 0xd8ad6b, 0.38, 0.95, 0.39, 10).rotation.x = Math.PI / 2;
    indoor.add(machine);
    const shelf = new THREE.Group();
    shelf.name = 'coffee-shelf';
    shelf.position.set(-2.2, 2.2, -8.55);
    box(shelf, 3.4, 0.12, 0.6, 0x795b49, 0, 0, 0);
    [-1.15, -0.55, 0.05].forEach(x => {
      const bag = box(shelf, 0.38, 0.55, 0.2, 0xb98a5e, x, 0.34, 0.08);
      bag.name = 'coffee-bag';
      box(shelf, 0.24, 0.16, 0.02, 0x55785e, x, 0.35, 0.19);
    });
    [0.65, 1.1].forEach(x => {
      const cup = cylinder(shelf, 0.16, 0.12, 0.3, 0xf1e4d1, x, 0.21, 0.08, 12);
      cup.name = 'coffee-cup';
    });
    indoor.add(shelf);
    [-1.1, -0.55, 0].forEach(x => {
      const cup = cylinder(indoor, 0.15, 0.11, 0.27, 0xf1e4d1, x, 1.55, -4.5, 12);
      cup.name = 'coffee-cup';
    });
    const barista = person(0x456754, 0xb58165);
    barista.group.name = 'coffee-barista';
    barista.group.position.set(0.7, 0, -6.6);
    barista.group.rotation.y = Math.PI;
    indoor.add(barista.group);
    [-1, 1].forEach(side => box(indoor, 0.7, 0.12, 10, 0x92755e, side * 6.4, 1.45, 2));
    const people = [[-3.2, -1.8], [2.4, -1], [-2.5, 2.5], [2.5, 3.4]];
    people.forEach(([x, z], index) => {
      const patron = person([0x71899a, 0xa97768, 0x718968, 0x947b9a][index % 4], [0xd3a484, 0x996c53, 0xc28b6e, 0x805c49][index % 4]);
      patron.group.name = 'coffee-patron';
      patron.group.position.set(x, 0, z);
      indoor.add(patron.group);
    });
    [[-1, 1], [1, 5]].forEach(([side, z], index) => {
      const x = side * 5.2;
      cylinder(indoor, 0.42, 0.42, 0.12, 0x765844, x, 1.12, z, 12);
      cylinder(indoor, 0.07, 0.1, 1.1, 0x64574c, x, 0.55, z, 10);
      const patron = person([0x8c7669, 0x71899a, 0xa97768][index], [0xb9896d, 0xd3a484, 0x996c53][index]);
      patron.group.name = 'coffee-patron-seated';
      patron.group.position.set(x, 0.22, z);
      patron.group.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
      patron.legs.forEach(leg => { leg.rotation.x = Math.PI / 2; });
      indoor.add(patron.group);
    });
    const walls = [
      { x: -7, z: 0, w: 0.5, d: 18 }, { x: 7, z: 0, w: 0.5, d: 18 },
      { x: 0, z: -9, w: 14, d: 0.5 }, { x: 0, z: 9, w: 14, d: 0.5 }
    ];
    const obstacles = [...walls, { x: 0, z: -4.5, w: 7, d: 1.5 }];
    const cameraObstacles = walls.map(w => new THREE.Box3(
      new THREE.Vector3(w.x - w.w / 2, 0, w.z - w.d / 2),
      new THREE.Vector3(w.x + w.w / 2, 6, w.z + w.d / 2)
    ));
    return { scene: indoor, obstacles, cameraObstacles };
  };

  const coffeeAvailable = () => inCoffeeShop && Math.abs(player.x) < 3.5 && player.z < -1.7 && player.z > -4.5;
  const reportPosition = () => {
    let shotMeter = null;
    if (inCourt && shotCharge !== null) {
      camera.updateMatrixWorld();
      const position = new THREE.Vector3(player.x, player.y + 2.8, player.z).project(camera);
      shotMeter = {
        x: THREE.MathUtils.clamp((position.x + 1) * 50 + 4, 3, 83),
        y: THREE.MathUtils.clamp((1 - position.y) * 50, 5, 95)
      };
    }
    onUpdate({
      x: player.x, z: player.z, heading: player.heading, score, skatePoints, skating, skateState,
      inCourt, inLibrary, inCoffeeShop, hasCoffee, drinking: drinking !== null,
      coffeeAvailable: coffeeAvailable(),
      message, shotPower: shotCharge === null ? null : Math.min(shotCharge / 1.5, 1), shotMeter,
      landmark: inCourt || inLibrary ? null : nearbyLandmark(player, campus.buildings, []),
      nearby: inCourt || inLibrary ? null : nearbyLandmark(player, campus.buildings, found) ||
        nearbyLandmark(player, scenery.buildings, [])
    });
  };

  const launchShot = power => {
    if (onSound) onSound('shot');
    const flight = createBasketballShot({ ...player, heading: visualHeading }, power, court.hoops);
    const ball = court.ball.clone(true);
    ball.name = 'basketball-shot';
    ball.visible = true;
    ball.position.set(flight.x, flight.y, flight.z);
    court.scene.add(ball);
    shots.push({ flight, ball, x: player.x, z: player.z });
    shotCharge = null;
    message = 'Shooting...';
    reportPosition();
  };

  const lightRim = index => {
    const rim = court.rims[index];
    rim.flash = 1.5;
    rim.mesh.material.color.setHex(0x35ef70);
    rim.mesh.material.emissive.setHex(0x138c36);
  };

  const exitCourt = () => {
    if (!inCourt || standaloneCourt) return;
    shots.forEach(({ ball }) => court.scene.remove(ball));
    shots.length = 0;
    scene.add(avatar.group);
    Object.assign(player, outdoorState.player);
    yaw = outdoorState.yaw;
    viewYaw = outdoorState.viewYaw;
    pitch = outdoorState.pitch;
    viewPitch = outdoorState.viewPitch;
    visualHeading = outdoorState.visualHeading;
    viewDistance = 10;
    skating = outdoorState.skating;
    shotCharge = null;
    message = '';
    court.ball.visible = false;
    keys.current = {};
    previousInput = '';
    inCourt = false;
    reportPosition();
  };

  const addVehicleCabin = (car, width, front, rear, frontRoof, rearRoof, bottom, top, color, center) => {
    const halfWidth = width * 0.41;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([
      -halfWidth, bottom, front, halfWidth, bottom, front,
      halfWidth, bottom, rear, -halfWidth, bottom, rear,
      -halfWidth, top, frontRoof, halfWidth, top, frontRoof,
      halfWidth, top, rearRoof, -halfWidth, top, rearRoof
    ], 3));
    geometry.setIndex([0, 4, 5, 0, 5, 1, 3, 2, 6, 3, 6, 7,
      1, 5, 6, 1, 6, 2, 0, 3, 7, 0, 7, 4, 4, 7, 6, 4, 6, 5]);
    geometry.computeVertexNormals();
    const glass = prepareMesh(new THREE.Mesh(geometry, material(0x4a626c)));
    glass.name = 'vehicle-glass';
    car.add(glass);
    box(car, width * 0.84, 0.12, rearRoof - frontRoof, color, 0, top + 0.02, (frontRoof + rearRoof) / 2).name = 'vehicle-roof';
    [-1, 1].forEach(side => [center, rearRoof - 0.2].forEach(z => {
      box(car, 0.08, top - bottom, 0.12, color,
        side * width * 0.4, (bottom + top) / 2, z).name = 'vehicle-window-pillar';
    }));
  };

  const createCar = (id, transparent = false, colorOverride) => {
    const option = vehicles[id];
    if (!option) throw new Error(`Unknown vehicle: ${id}`);
    const { length, width, cabin } = option;
    const color = colorOverride === undefined ? option.color : colorOverride;
    const car = new THREE.Group();
    car.userData.vehicle = id;
    box(car, width, 0.62, length, color, 0, 0.7, 0);
    box(car, width * 0.94, 0.2, length * 0.3, color, 0, 1.05, -length * 0.32).name = 'vehicle-hood';
    const cabinZ = 0.1;
    const halfLength = length * 0.22;
    const rearExtension = halfLength * 0.67;
    addVehicleCabin(car, width, cabinZ - halfLength, cabinZ + halfLength + rearExtension,
      cabinZ - halfLength + halfLength * 0.66, cabinZ + halfLength - halfLength * 0.33 + rearExtension,
      1.02, 1.02 + cabin * 0.6, color, cabinZ);
    box(car, width * 0.72, 0.18, 0.08, 0x303638, 0, 0.55, -length / 2 - 0.04);
    [-1, 1].forEach(side => {
      box(car, 0.3, 0.14, 0.09, 0xf6e8b3, side * width * 0.33, 0.85, -length / 2 - 0.05).name = 'vehicle-headlight';
      box(car, 0.3, 0.14, 0.09, 0xb54235, side * width * 0.33, 0.85, length / 2 + 0.05).name = 'vehicle-brake-light';
      box(car, 0.2, 0.12, 0.25, 0x303638, side * width * 0.49, 1.25, -0.45);
    });
    [-1, 1].forEach(side => [-1, 1].forEach(end => {
      const x = side * width * 0.5;
      const z = end * length * 0.3;
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.4, z);
      if (end === -1) pivot.name = 'vehicle-front-wheel';
      car.add(pivot);
      const wheel = cylinder(pivot, 0.4, 0.4, 0.28, 0x20272a, 0, 0, 0, 16);
      wheel.rotation.z = Math.PI / 2;
      const hub = cylinder(pivot, 0.22, 0.22, 0.3, 0xaeb4b1, side * 0.025, 0, 0, 16);
      hub.rotation.z = Math.PI / 2;
    }));
    if (transparent) car.traverse(object => {
      if (object.isMesh) {
        object.material.transparent = true;
        object.material.opacity = 0.3;
        object.material.depthWrite = false;
      }
    });
    return car;
  };

  const createTrafficVehicle = ({ kind, color }) => {
    if (kind === 'sedan') return createCar('sedan', false, color);
    const car = new THREE.Group();
    car.userData.kind = kind;
    const length = kind === 'semi' ? 8 : kind === 'van' ? 4.4 : 4.5;
    const width = kind === 'semi' ? 2.3 : 1.95;
    box(car, width, 0.65, length, color, 0, 0.7, 0);
    if (kind === 'semi') {
      addVehicleCabin(car, width, -3.8, -1.6, -3.36, -1.82, 1.025, 2.425, color, -2.7);
      box(car, width * 0.98, 2, 5.2, 0xd7d6ca, 0, 1.9, 1.15);
    } else if (kind === 'van') {
      const front = 0.25 - length * 0.36;
      const rear = 0.25 + length * 0.36;
      const slope = (rear - front) * 0.2;
      addVehicleCabin(car, width, front, rear, front + slope, rear - slope / 2, 1.025, 2.05, color, 0.25);
    } else if (kind === 'pickup') {
      addVehicleCabin(car, width, -1.375, 0.275, -1.045, 0.11, 1.025, 1.8, color, -0.55);
      box(car, width * 0.72, 0.08, 1.35, 0x353c3d, 0, 1.05, 1.25);
      [-1, 1].forEach(side => box(car, 0.13, 0.45, 1.45, color, side * width * 0.44, 1.25, 1.25));
    } else {
      throw new Error(`Unknown traffic vehicle: ${kind}`);
    }
    [-1, 1].forEach(side => {
      box(car, 0.3, 0.16, 0.08, 0xf6e8b3, side * width * 0.32, 0.88, -length / 2 - 0.04);
      box(car, 0.3, 0.16, 0.08, 0xb54235, side * width * 0.32, 0.88, length / 2 + 0.04);
    });
    const axles = kind === 'semi' ? [-3.1, -1.65, -1.25, 2.1, 2.55] : [-1.35, 1.35];
    axles.forEach((z, index) => [-1, 1].forEach(side => {
      const positions = kind === 'semi' && index > 0 ? [0.42, 0.5] : [0.5];
      positions.forEach(offset => {
        const x = side * width * offset;
        const pivot = new THREE.Group();
        pivot.position.set(x, 0.4, z);
        if (index === 0) pivot.name = 'vehicle-front-wheel';
        car.add(pivot);
        const wheel = cylinder(pivot, 0.4, 0.4, 0.16, 0x20272a, 0, 0, 0, 16);
        wheel.name = 'traffic-wheel';
        wheel.rotation.z = Math.PI / 2;
        const hub = cylinder(pivot, 0.2, 0.2, 0.17, 0xaeb4b1, 0, 0, 0, 12);
        hub.rotation.z = Math.PI / 2;
      });
    }));
    return car;
  };

  const startRace = (previousRun, vehicle = 'sedan') => {
    const state = createRaceState();
    const root = new THREE.Group();
    root.name = 'race-track';
    const nightSurface = document.createElement('canvas');
    nightSurface.width = 2048;
    nightSurface.height = 1024;
    const nightContext = nightSurface.getContext('2d');
    const nightGradient = nightContext.createLinearGradient(0, 0, 0, 1024);
    nightGradient.addColorStop(0, '#05060e');
    nightGradient.addColorStop(0.35, '#101522');
    nightGradient.addColorStop(0.5, '#242735');
    nightGradient.addColorStop(1, '#161b25');
    nightContext.fillStyle = nightGradient;
    nightContext.fillRect(0, 0, 2048, 1024);
    let starSeed = 3197;
    const starRandom = () => {
      starSeed = starSeed * 16807 % 2147483647;
      return (starSeed - 1) / 2147483646;
    };
    const nightSky = new THREE.CanvasTexture(nightSurface);
    nightSky.mapping = THREE.EquirectangularReflectionMapping;
    nightSky.colorSpace = THREE.SRGBColorSpace;
    textures.push(nightSky);
    const starPositions = [];
    const starColors = [];
    for (let i = 0; i < 900; i++) {
      const azimuth = starRandom() * Math.PI * 2;
      const altitude = 0.02 + starRandom() * 0.98;
      const horizontal = Math.sqrt(1 - altitude * altitude);
      starPositions.push(Math.sin(azimuth) * horizontal * 450, altitude * 450, Math.cos(azimuth) * horizontal * 450);
      const brightness = 0.4 + starRandom() * 0.6;
      starColors.push(brightness * 0.9, brightness * 0.94, brightness);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({
      size: 0.6, sizeAttenuation: false, vertexColors: true, fog: false, toneMapped: false, depthWrite: false
    }));
    stars.name = 'race-stars';
    stars.visible = false;
    stars.frustumCulled = false;
    root.add(stars);
    const lake = raceLake;
    const water = cylinder(root, lake.radius, lake.radius, 0.06, 0x4c91a9, lake.x, 0, lake.z, 64);
    water.name = 'race-water';
    water.castShadow = false;
    water.receiveShadow = false;
    water.material.roughness = 0.35;
    const sailShape = new THREE.Shape();
    sailShape.moveTo(0, 0);
    sailShape.lineTo(0, 3.8);
    sailShape.lineTo(2, 0);
    sailShape.closePath();
    const sailboats = Array.from({ length: 3 }, (_, index) => {
      const boat = new THREE.Group();
      boat.name = 'sailboat';
      boat.scale.setScalar(0.65);
      root.add(boat);
      box(boat, 1.35, 0.55, 3.2, 0x795044, 0, 0.32, 0);
      box(boat, 1.15, 0.1, 2.8, 0xe7d9bb, 0, 0.64, 0);
      cylinder(boat, 0.06, 0.07, 4.6, 0x795f43, 0, 2.95, 0, 8);
      const sailMaterial = material(0xf4eee0);
      sailMaterial.side = THREE.DoubleSide;
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMaterial);
      sail.position.y = 0.85;
      boat.add(sail);
      return boat;
    });
    const strip = (left, right, color, height) => {
      const positions = [];
      const indices = [];
      for (let i = 0; i <= 720; i++) {
        const progress = i * Math.PI * 2 / 720;
        [left, right].forEach(lane => {
          const point = trackPoint(progress, lane);
          positions.push(point.x, point.y + height, point.z);
        });
        if (i < 720) {
          const n = i * 2;
          indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const surfaceMaterial = material(color);
      surfaceMaterial.side = THREE.DoubleSide;
      const surface = new THREE.Mesh(geometry, surfaceMaterial);
      root.add(surface);
      return surface;
    };
    strip(-trackHalfWidth, trackHalfWidth, 0x555d5d, 0.06).name = 'race-road';
    [-trackHalfWidth, trackHalfWidth].forEach(lane => strip(lane - 0.12, lane + 0.12, 0xeee7d6, 0.08));
    for (let i = 0; i < 180; i++) {
      const progress = i * Math.PI * 2 / 180;
      const point = trackPoint(progress);
      const dash = box(root, 0.25, 0.025, 1.6, 0xf3d786, point.x, point.y + 0.09, point.z);
      dash.name = 'race-road-marking';
      dash.rotation.set(trackPitch(progress, point.heading), point.heading, 0, 'YXZ');
      dash.castShadow = false;
    }
    for (let i = 0; i < 10; i++) {
      const point = trackPoint(0, -trackHalfWidth + 0.5 + i);
      const square = box(root, 1, 0.03, 0.8, i % 2 ? 0x252b2b : 0xf6f0df, point.x, point.y + 0.1, point.z);
      square.name = 'race-road-marking';
      square.rotation.y = point.heading;
      square.castShadow = false;
    }
    const bridge = new THREE.Group();
    bridge.name = 'yellow-bridge';
    root.add(bridge);
    const bridgeBeam = (a, b, thickness) => {
      const start = new THREE.Vector3(a.x, a.y, a.z);
      const end = new THREE.Vector3(b.x, b.y, b.z);
      const direction = end.clone().sub(start);
      const midpoint = start.clone().add(end).multiplyScalar(0.5);
      const beam = box(bridge, thickness, direction.length(), thickness, 0xe7b72b, midpoint.x, midpoint.y, midpoint.z);
      beam.castShadow = false;
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    };
    const raised = (point, height) => ({ x: point.x, y: point.y + height, z: point.z });
    for (let i = 0; i <= 12; i++) {
      const progress = Math.PI / 2 - 0.55 + i * 1.1 / 12;
      const sides = [-1, 1].map(side => trackPoint(progress, side * (trackHalfWidth + 0.5)));
      sides.forEach(point => bridgeBeam(raised(point, 0.1), raised(point, 7), 0.32));
      bridgeBeam(raised(sides[0], 7), raised(sides[1], 7), 0.3);
      if (i < 12) {
        const nextProgress = Math.PI / 2 - 0.55 + (i + 1) * 1.1 / 12;
        sides.forEach((point, index) => {
          const next = trackPoint(nextProgress, (index ? 1 : -1) * (trackHalfWidth + 0.5));
          bridgeBeam(raised(point, 1), raised(next, 1), 0.23);
          bridgeBeam(raised(point, 7), raised(next, 7), 0.25);
          bridgeBeam(raised(point, i % 2 ? 7 : 1), raised(next, i % 2 ? 1 : 7), 0.18);
        });
      }
    }
    [-0.34, 0.34].forEach(offset => [-1, 1].forEach(side => {
      const point = trackPoint(Math.PI / 2 + offset, side * (trackHalfWidth + 0.5));
      bridgeBeam({ x: point.x, y: 0.1, z: point.z }, raised(point, 0.1), 0.65);
    }));
    const raceTrees = [];
    const obstructsFountain = point => fountainViews.some(fountain => fountain.viewpoints.some(view => {
      const dx = fountain.x - view.x;
      const dz = fountain.z - view.z;
      const t = THREE.MathUtils.clamp(((point.x - view.x) * dx + (point.z - view.z) * dz) / (dx * dx + dz * dz), 0, 1);
      return Math.hypot(point.x - view.x - t * dx, point.z - view.z - t * dz) < 5.9;
    }));
    const addRaceTree = (point, museumFront = false) => {
      const tree = new THREE.Group();
      tree.name = 'race-tree';
      tree.userData.museumFront = museumFront;
      tree.position.set(point.x, 0, point.z);
      if (museumFront) {
        cylinder(tree, 0.17, 0.22, 1.8, 0x80614c, 0, 0.9, 0, 8);
        sphere(tree, 0x527d51, 0, 2.7, 0, 1.2, 1.3, 1.2);
      } else {
        cylinder(tree, 0.35, 0.45, 3, 0x80614c, 0, 1.5, 0, 8);
        sphere(tree, 0x527d51, 0, 4.8, 0, 2.6, 2.5, 2.6);
      }
      root.add(tree);
      const diameter = museumFront ? 2.4 : 5.2;
      raceTrees.push({ x: point.x, z: point.z, w: diameter, d: diameter });
    };
    const museum = campus.buildings.find(building => building.name === 'Carnegie Museum of Natural History');
    [-11.5, 4, 9].forEach(offset => {
      const point = { x: museum.x + offset, z: museum.z + museum.d / 2 + 5.4 };
      const bounds = { minX: point.x - 1.2, maxX: point.x + 1.2, minZ: point.z - 1.2, maxZ: point.z + 1.2 };
      const blocked = [...campus.buildings, ...scenery.buildings].some(building =>
        bounds.maxX >= building.x - building.w / 2 && bounds.minX <= building.x + building.w / 2 &&
        bounds.maxZ >= building.z - building.d / 2 && bounds.minZ <= building.z + building.d / 2);
      if (blocked || overlapsRaceTrack(bounds) || overlapsLake(bounds) || obstructsFountain(point)) {
        throw new Error('Unable to place a tree in front of the natural history museum');
      }
      addRaceTree(point, true);
    });
    for (let i = 0; i < 32; i++) {
      let point = null;
      for (const offset of [0, 0.03, -0.03, 0.06, -0.06, 0.09, -0.09, 0.12, -0.12]) {
        const candidate = trackPoint(i * Math.PI * 2 / 32 + offset, (i % 2 ? -1 : 1) * (trackHalfWidth + 12));
        const bounds = { minX: candidate.x - 2.6, maxX: candidate.x + 2.6, minZ: candidate.z - 2.6, maxZ: candidate.z + 2.6 };
        if (bounds.minX < -groundWidth / 2 || bounds.maxX > groundWidth / 2 ||
            bounds.minZ < campusSpacing - groundDepth / 2 || bounds.maxZ > campusSpacing + groundDepth / 2 ||
            overlapsLake(bounds) || overlapsRaceTrack(bounds) || obstructsFountain(candidate)) continue;
        const blocked = [...campus.buildings, ...scenery.buildings].some(building => {
          const overlapsBuilding = bounds.maxX >= building.x - building.w / 2 - 1 && bounds.minX <= building.x + building.w / 2 + 1 &&
            bounds.maxZ >= building.z - building.d / 2 - 1 && bounds.minZ <= building.z + building.d / 2 + 1;
          const hasDoor = !['dragon', 'dinosaur', 'garden', 'well', 'button', 'park'].includes(building.kind);
          const doorZ = building.z + building.d / 2;
          const blocksDoor = hasDoor && bounds.maxX >= building.x - 2 && bounds.minX <= building.x + 2 &&
            bounds.maxZ >= doorZ && bounds.minZ <= doorZ + 10;
          return overlapsBuilding || blocksDoor;
        });
        const nearFountain = scenery.fountains.some(fountain => Math.hypot(candidate.x - fountain.x, candidate.z - fountain.z) < 8);
        const nearTree = raceTrees.some(tree => Math.hypot(candidate.x - tree.x, candidate.z - tree.z) < 6.2);
        if (!blocked && !nearFountain && !nearTree) { point = candidate; break; }
      }
      if (!point) continue;
      addRaceTree(point);
    }
    const traffic = state.traffic.map(traffic => {
      const car = createTrafficVehicle(traffic);
      car.name = 'traffic-car';
      root.add(car);
      return car;
    });
    const car = createCar(vehicle);
    car.name = 'player-car';
    car.position.y = 0.08;
    const { width, cabin, length } = vehicles[vehicle];
    const headlights = new THREE.Group();
    headlights.name = 'headlight-beams';
    [-1, 1].forEach(side => {
      const beam = new THREE.SpotLight(0xffedc4, 0, 42, Math.PI / 5, 0.4, 2);
      beam.position.set(side * width * 0.33, 0.85, -length / 2);
      beam.target.position.set(side * width * 0.33, 0, -length / 2 - 20);
      headlights.add(beam, beam.target);
    });
    car.add(headlights);
    const eye = new THREE.Vector3(0, 1.04 + cabin * 0.6, 0.25);
    const cockpit = new THREE.Group();
    cockpit.name = 'race-cockpit';
    cockpit.visible = false;
    box(cockpit, width * 0.9, 0.1, 0.38, 0x30383a, 0, eye.y - 0.5, eye.z - 0.9).name = 'cockpit-dashboard';
    const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 48), material(0x252a2b));
    steeringWheel.name = 'steering-wheel';
    steeringWheel.position.set(-width * 0.22, eye.y - 0.51, eye.z - 1.3);
    [-1, 1].forEach(side => {
      const spoke = box(steeringWheel, 0.3, 0.03, 0.025, 0x555e60, side * 0.14, 0.06, 0);
      spoke.name = 'steering-wheel-spoke';
      spoke.rotation.z = side * 0.4;
    });
    box(steeringWheel, 0.03, 0.26, 0.025, 0x555e60, 0, -0.13, 0).name = 'steering-wheel-spoke';
    sphere(steeringWheel, 0x555e60, 0, 0, 0.01, 0.07, 0.07, 0.025);
    cockpit.add(steeringWheel);
    const windshieldZ = Math.max(-length * 0.45, eye.z - 1.65);
    const hoodFront = windshieldZ - 0.45;
    const hoodBack = eye.z - 0.12;
    const hood = box(cockpit, width * 2.5, 0.12, hoodBack - hoodFront, vehicles[vehicle].color, 0,
      eye.y - 0.74, (hoodFront + hoodBack) / 2);
    hood.name = 'cockpit-hood';
    hood.castShadow = false;
    hood.receiveShadow = false;
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.55, 1.45),
      new THREE.MeshBasicMaterial({ color: 0xb9dce6, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    windshield.name = 'windshield';
    windshield.position.set(0, eye.y + 0.18, windshieldZ);
    cockpit.add(windshield);
    car.add(cockpit);
    avatar.group.add(car);
    avatar.pivot.visible = false;
    let ghost = null;
    if (previousRun && previousRun.samples && vehicles[previousRun.vehicle]) {
      ghost = createCar(previousRun.vehicle, true);
      ghost.name = 'ghost-car';
      root.add(ghost);
    }
    people.forEach(actor => { actor.group.visible = false; });
    basketballMarkers.forEach(marker => { marker.basketball.visible = false; });
    coffeeMarkers.forEach(marker => { marker.cup.visible = false; });
    birds.forEach(({ bird }) => { bird.visible = false; });
    scene.updateMatrixWorld(true);
    scene.children.forEach(object => {
      if (object.name === 'campus-path') object.visible = false;
      if (object.geometry && object.geometry.type === 'OctahedronGeometry') object.visible = false;
      if (object.name === 'skate-ramp' || object === treeTrunks || object === treeCrowns) object.visible = false;
      if (object === ground || object === avatar.group ||
          (!object.isMesh && !object.isGroup)) return;
      const bounds = new THREE.Box3().setFromObject(object);
      if (!bounds.isEmpty()) {
        if (overlapsLake({ minX: bounds.min.x, maxX: bounds.max.x, minZ: bounds.min.z, maxZ: bounds.max.z }) || overlapsRaceTrack({
          minX: bounds.min.x, maxX: bounds.max.x, minZ: bounds.min.z, maxZ: bounds.max.z
        })) object.visible = false;
      }
    });
    const clearPedestrianArea = (bounds, ignoredBuilding) => {
      if (overlapsRaceTrack(bounds) || overlapsLake(bounds)) return false;
      return [...campus.buildings, ...scenery.buildings, ...raceTrees].every(building => {
        if (building === ignoredBuilding) return true;
        return bounds.maxX < building.x - building.w / 2 - 1 || bounds.minX > building.x + building.w / 2 + 1 ||
          bounds.maxZ < building.z - building.d / 2 - 1 || bounds.minZ > building.z + building.d / 2 + 1;
      });
    };
    const entrances = campus.buildings.filter(building => {
      if (building.raceYaw || ['dragon', 'dinosaur', 'garden', 'well', 'button', 'park', 'chapel', 'bell-tower'].includes(building.kind)) return false;
      const doorZ = building.z + building.d / 2;
      return clearPedestrianArea({ minX: building.x - 2, maxX: building.x + 2,
        minZ: doorZ - 2, maxZ: doorZ + 9 }, building);
    }).slice(0, 6);
    const pedestrianAreas = entrances.map(building => ({
      minX: building.x - 2, maxX: building.x + 2,
      minZ: building.z + building.d / 2 - 2, maxZ: building.z + building.d / 2 + 9
    }));
    const clearOfPedestrians = bounds => pedestrianAreas.every(area =>
      bounds.maxX < area.minX || bounds.minX > area.maxX ||
      bounds.maxZ < area.minZ || bounds.minZ > area.maxZ
    );
    const pedestrians = [];
    const makePedestrian = (index, mascotId, hasCoffee) => {
      let group;
      let arms;
      let legs;
      if (mascotId) {
        group = new THREE.Group();
        const pivot = new THREE.Group();
        pivot.position.y = 1.25;
        const body = mascotModels[mascotId].body.clone(true);
        body.visible = true;
        group.add(pivot);
        pivot.add(body);
        arms = body.getObjectByName('character-upper-content').children.filter(child =>
          child.isGroup && Math.abs(child.position.x) === 0.52 && child.position.y === 1.85);
        legs = body.children.filter(child => child.isGroup && Math.abs(child.position.x) === 0.21 && child.position.y === 0.95);
        [...arms, ...legs].forEach(limb => limb.rotation.set(0, 0, 0));
        const coffee = body.getObjectByName('held-coffee');
        if (coffee) coffee.visible = hasCoffee;
        group.userData.mascot = mascotId;
      } else {
        const actor = person([0x587a97, 0xa66457, 0x7d8b63, 0xa47f54][index % 4],
          [0xd6ac8b, 0x9b684c, 0xc98e69, 0x7f5946][index % 4]);
        ({ group, arms, legs } = actor);
        if (hasCoffee) {
          const cup = new THREE.Group();
          cup.name = 'held-coffee';
          cup.position.set(0, -0.9, -0.12);
          cylinder(cup, 0.12, 0.09, 0.26, 0xe7d8c0, 0, 0, 0, 12);
          cylinder(cup, 0.13, 0.13, 0.05, 0x59483c, 0, 0.15, 0, 12);
          arms[1].add(cup);
        }
      }
      group.name = 'race-pedestrian';
      group.userData.hasCoffee = hasCoffee;
      root.add(group);
      return { group, arms, legs };
    };
    entrances.forEach((building, index) => {
      const landmark = scene.children.find(child =>
        child.name === 'race-landmark' && child.userData.landmark === building.name);
      if (!landmark) throw new Error(`Missing landmark for ${building.name}`);
      const wall = landmark.getObjectByName('building-main-wall');
      const staticDoor = landmark.getObjectByName('building-front-door');
      const base = landmark.getObjectByName('building-base');
      if (!wall || !staticDoor || !base) throw new Error(`Missing entrance geometry for ${building.name}`);
      const doorWidth = raceDoorWidth;
      const doorHeight = 3.2;
      const removed = [wall, staticDoor, base];
      removed.forEach(child => {
        landmark.remove(child);
        child.geometry.dispose();
        child.material.dispose();
      });
      const sideWidth = (building.w - doorWidth) / 2;
      [-1, 1].forEach(side => {
        box(landmark, sideWidth, building.h, building.d, building.color,
          building.x + side * (doorWidth + sideWidth) / 2, building.h / 2, building.z).name = 'race-building-wall';
        const baseWidth = (building.w + 0.2 - doorWidth) / 2;
        box(landmark, baseWidth, 0.35, building.d + 0.2, 0xaea395,
          building.x + side * (doorWidth + baseWidth) / 2, 0.18, building.z).name = 'race-building-base';
      });
      const header = box(landmark, doorWidth, building.h - doorHeight, building.d, building.color,
        building.x, (building.h + doorHeight) / 2, building.z);
      header.name = 'race-building-wall';
      landmark.getObjectsByProperty('name', 'race-building-wall').forEach(part => { part.material.map = masonry; });
      const doorZ = building.z + building.d / 2;
      box(landmark, doorWidth, doorHeight, 0.1, 0x263437, building.x, doorHeight / 2, doorZ - 1.8);
      const door = new THREE.Group();
      door.name = 'race-building-door';
      door.position.set(building.x - doorWidth / 2, 0, doorZ + 0.04);
      box(door, doorWidth, doorHeight, 0.12, 0x62544b, doorWidth / 2, doorHeight / 2, 0);
      sphere(door, 0xd4c4a4, doorWidth - 0.2, 1.3, 0.09, 0.07, 0.07, 0.07);
      landmark.add(door);
      const actor = makePedestrian(index, index === 1 ? 'dragon' : index === 4 ? 'robot' : null, index % 3 === 0);
      actor.group.userData.motion = 'entrance';
      actor.group.userData.landmark = building.name;
      const outside = { x: 0, z: 6.5 };
      const nearby = { x: (index % 2 ? -1 : 1) * 0.8, z: 7.2 };
      const inside = { x: 0, z: -2.3 };
      const route = [
        { from: outside, to: nearby, duration: 1.6 },
        { from: nearby, to: nearby, duration: 2 + index % 3 },
        { from: nearby, to: outside, duration: 1.6 },
        { from: outside, to: inside, duration: 7.5 },
        { from: inside, to: inside, duration: 5 + index % 4 },
        { from: inside, to: outside, duration: 7.5 },
        { from: outside, to: outside, duration: 3 + index % 2 }
      ];
      const cycle = route.reduce((total, segment) => total + segment.duration, 0);
      pedestrians.push({ ...actor, door, x: building.x, doorZ, route, cycle, phase: Math.random() * Math.PI * 2 });
    });
    let seated = 0;
    for (const building of campus.buildings) {
      if (seated === 4) break;
      if (building.name === 'Fisher Fine Arts Library') continue;
      for (const side of [-1, 1]) {
        const x = building.x + side * (building.w / 2 + 3);
        const z = building.z + building.d / 2 + 3;
        const bounds = { minX: x - 2.5, maxX: x + 2.5, minZ: z - 2, maxZ: z + 2 };
        if (!clearPedestrianArea(bounds, building) || !clearOfPedestrians(bounds)) continue;
        pedestrianAreas.push(bounds);
        const bench = new THREE.Group();
        bench.name = 'race-bench';
        bench.position.set(x, 0, z);
        box(bench, 3.2, 0.14, 0.8, 0x805d3e, 0, 0.73, 0);
        box(bench, 3.2, 0.55, 0.12, 0x805d3e, 0, 1.08, 0.35);
        [-1.25, 1.25].forEach(dx => box(bench, 0.15, 0.7, 0.15, 0x414844, dx, 0.35, 0));
        root.add(bench);
        const actor = makePedestrian(seated, seated === 1 ? 'panther' : seated === 3 ? 'ram' : null, seated % 2 === 0);
        actor.group.userData.motion = 'seated';
        actor.group.position.set(x, -0.15, z);
        actor.legs.forEach(leg => { leg.rotation.x = Math.PI / 2; });
        seated++;
        break;
      }
    }
    for (let section = 0; section < 8; section++) {
      for (let attempt = 0; attempt < 8; attempt++) {
        const progress = (section + attempt / 8) * Math.PI * 2 / 8;
        const point = trackPoint(progress, (attempt % 2 ? -1 : 1) * (trackHalfWidth + 21));
        const bounds = { minX: point.x - 5, maxX: point.x + 5, minZ: point.z - 2, maxZ: point.z + 2 };
        if (bounds.minX < -groundWidth / 2 || bounds.maxX > groundWidth / 2 ||
            bounds.minZ < -groundDepth / 2 || bounds.maxZ > groundDepth / 2 ||
            !clearPedestrianArea(bounds) || !clearOfPedestrians(bounds)) continue;
        pedestrianAreas.push(bounds);
        const actor = makePedestrian(section + 6, section === 2 ? 'quaker' : section === 6 ? 'devil' : null,
          Math.random() < 0.4);
        actor.group.userData.motion = 'stroll';
        pedestrians.push({ ...actor, x: point.x, z: point.z, phase: Math.random() * Math.PI * 2 });
        break;
      }
    }
    const lamps = [];
    const addRaceLamp = (x, y, z, kind) => {
      const lamp = new THREE.Group();
      lamp.name = 'race-lamp';
      lamp.userData.kind = kind;
      lamp.position.set(x, y, z);
      cylinder(lamp, 0.08, 0.12, 3.2, 0x3e4942, 0, 1.6, 0, 10);
      const bulb = cylinder(lamp, 0.24, 0.13, 0.45, 0xe9d5a5, 0, 3.3, 0, 10);
      bulb.name = 'race-lamp-bulb';
      cylinder(lamp, 0, 0.3, 0.25, 0x3e4942, 0, 3.65, 0, 10);
      root.add(lamp);
      lamps.push({ lamp, bulb });
    };
    for (let i = 0; i < 40; i++) {
      const point = trackPoint(i * Math.PI * 2 / 40, (i % 2 ? -1 : 1) * (trackHalfWidth + 3));
      const bounds = { minX: point.x - 0.5, maxX: point.x + 0.5, minZ: point.z - 0.5, maxZ: point.z + 0.5 };
      if (!clearPedestrianArea(bounds) || !clearOfPedestrians(bounds)) continue;
      pedestrianAreas.push(bounds);
      addRaceLamp(point.x, point.y, point.z, 'street');
    }
    campus.buildings.forEach(building => {
      if (['dragon', 'dinosaur', 'garden', 'well', 'button', 'park'].includes(building.kind)) return;
      const x = building.x + building.w / 2 + 1.5;
      const z = building.z + building.d / 2 + 2;
      const bounds = { minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 };
      if (!clearPedestrianArea(bounds, building) || !clearOfPedestrians(bounds)) return;
      pedestrianAreas.push(bounds);
      addRaceLamp(x, 0, z, 'building');
    });
    const lampLights = Array.from({ length: 6 }, () => {
      const light = new THREE.PointLight(0xffcf80, 0, 24, 2);
      light.name = 'race-lamp-light';
      root.add(light);
      return light;
    });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 12), new THREE.MeshBasicMaterial({ color: 0xf3edcf }));
    moon.name = 'race-moon';
    moon.visible = false;
    root.add(moon);
    const cathedral = campus.buildings.find(building => building.kind === 'cathedral');
    const cathedralCrown = scene.getObjectByName('cathedral-crown');
    const cathedralLight = new THREE.SpotLight(0xff8a30, 0, 20, Math.PI / 7, 0.65, 2);
    cathedralLight.name = 'cathedral-night-light';
    const cathedralLightSource = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xff9a3e }));
    cathedralLightSource.name = 'cathedral-light-source';
    cathedralLightSource.visible = false;
    if (cathedral) {
      cathedralLight.position.set(cathedral.x, cathedral.h + 3.8, cathedral.z + cathedral.d * 0.275 + 0.45);
      cathedralLight.target.position.set(cathedral.x, cathedral.h + 6.6, cathedral.z + cathedral.d * 0.18);
      cathedralLightSource.position.copy(cathedralLight.position);
    }
    root.add(cathedralLight, cathedralLight.target, cathedralLightSource);
    const cathedralGlow = new THREE.Group();
    cathedralGlow.name = 'cathedral-light-glow';
    cathedralGlow.visible = false;
    if (cathedral) {
      const glowSurface = document.createElement('canvas');
      glowSurface.width = 256;
      glowSurface.height = 256;
      const glowContext = glowSurface.getContext('2d');
      const glow = glowContext.createRadialGradient(128, 245, 0, 128, 245, 235);
      glow.addColorStop(0, 'rgba(255, 158, 53, 0.9)');
      glow.addColorStop(0.4, 'rgba(255, 119, 18, 0.45)');
      glow.addColorStop(1, 'rgba(255, 119, 18, 0)');
      glowContext.fillStyle = glow;
      glowContext.fillRect(0, 0, 256, 256);
      const glowTexture = new THREE.CanvasTexture(glowSurface);
      glowTexture.colorSpace = THREE.SRGBColorSpace;
      textures.push(glowTexture);
      const crownWidth = cathedral.w * 0.5;
      const crownDepth = cathedral.d * 0.55;
      [-1, 1].forEach(side => {
        const front = new THREE.Mesh(new THREE.PlaneGeometry(crownWidth, 3),
          new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false }));
        front.position.set(cathedral.x, cathedral.h + 5.5, cathedral.z + side * (crownDepth / 2 + 0.02));
        front.rotation.y = side < 0 ? Math.PI : 0;
        cathedralGlow.add(front);
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(crownDepth, 3),
          new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false }));
        edge.position.set(cathedral.x + side * (crownWidth / 2 + 0.02), cathedral.h + 5.5, cathedral.z);
        edge.rotation.y = side * Math.PI / 2;
        cathedralGlow.add(edge);
      });
    }
    root.add(cathedralGlow);
    scene.add(root);
    scene.add(avatar.group);
    keys.current = {};
    Object.assign(player, { x: state.x, y: state.y, z: state.z, heading: state.heading, velocityY: 0, jumps: 0, flip: 0 });
    skating = false;
    if (grindSoundActive && onSound) onSound('grind', false);
    grindSoundActive = false;
    skateboard.visible = false;
    avatar.pivot.rotation.set(0, 0, 0);
    activeMascot.legs.forEach(leg => { leg.rotation.set(0, 0, 0); });
    activeMascot.upperBody.rotation.x = 0;
    activeMascot.headPivot.rotation.x = 0;
    activeMascot.arms.forEach(arm => { arm.rotation.set(0, 0, 0); });
    const onCollision = onSound ? (strength, x, z) => onSound('collision', {
      strength, distance: Math.hypot(state.x - x, state.z - z)
    }) : null;
    race = { state, root, car, traffic, ghost, ghostProgress: 0, previousRun, cockpit, eye, pedestrians, sailboats, onCollision,
      lamps, lampLights, moon, stars, headlights, steeringWheel, cathedralCrown, cathedralLight, cathedralLightSource, cathedralGlow, nightSky,
      night: false, firstPerson: false, viewYaw: 0, viewPitch: 0, cameraReady: false, steering: 0 };
    raceReported = false;
  };

  const resizeRenderer = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width && height) {
      if (canvas.width !== Math.floor(width * renderer.getPixelRatio()) || canvas.height !== Math.floor(height * renderer.getPixelRatio())) {
        renderer.setSize(width, height, false);
      }
      if (camera.aspect !== width / height) {
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
    }
  };

  function render(time) {
    const dt = previous === undefined ? 0 : Math.min((time - previous) / 1000, 0.05);
    previous = time;
    elapsed += dt;
    if (race) {
      advanceRace(race.state, keys.current, dt, race.onCollision);
      const state = race.state;
      if (onSound) onSound('engine', {
        speed: state.speed, throttle: !!(keys.current.forward || keys.current.back), active: !state.finished
      });
      race.sailboats.forEach((boat, index) => {
        const angle = elapsed * 0.13 + index * Math.PI * 2 / race.sailboats.length;
        boat.position.set(raceLake.x + Math.cos(angle) * 7, 0.06 + Math.sin(elapsed * 1.3 + index) * 0.025,
          raceLake.z + Math.sin(angle) * 7);
        boat.rotation.set(0, angle + Math.PI, Math.sin(elapsed * 1.1 + index) * 0.025);
      });
      fountainFlows.forEach(({ stream, drop, phase }) => {
        drop.position.copy(stream.getPoint((elapsed * 0.7 + phase) % 1));
      });
      race.moon.position.set(state.x - 65, state.y + 42, state.z - 210);
      if (race.night) {
        const nearest = race.lamps.slice().sort((a, b) =>
          Math.hypot(a.lamp.position.x - state.x, a.lamp.position.z - state.z) -
          Math.hypot(b.lamp.position.x - state.x, b.lamp.position.z - state.z));
        race.lampLights.forEach((light, index) => {
          const item = nearest[index];
          light.visible = !!item;
          if (item) light.position.set(item.lamp.position.x, item.lamp.position.y + 3.3, item.lamp.position.z);
        });
      }
      avatar.group.position.set(state.x, state.y, state.z);
      const pitch = trackPitch(state.progress, state.heading);
      avatar.group.rotation.set(pitch, state.heading, 0, 'YXZ');
      race.car.children.filter(child => child.name === 'vehicle-brake-light')
        .forEach(light => light.material.emissive.setHex(keys.current.back ? 0xff1608 : 0x000000));
      const targetSteering = ((keys.current.left ? 1 : 0) - (keys.current.right ? 1 : 0)) * 0.4;
      race.steering += (targetSteering - race.steering) * (1 - Math.exp(-10 * dt));
      race.steeringWheel.rotation.z = race.steering * 3;
      race.car.children.filter(child => child.name === 'vehicle-front-wheel')
        .forEach(wheel => { wheel.rotation.y = race.steering; });
      avatar.pivot.position.y = 1.8;
      avatar.pivot.rotation.set(0, 0, 0);
      race.traffic.forEach((car, index) => {
        const traffic = state.traffic[index];
        const point = trackPoint(traffic.angle, traffic.lane + (traffic.laneOffset || 0));
        car.position.set(point.x, point.y + 0.08, point.z);
        car.rotation.set(trackPitch(traffic.angle, point.heading, traffic.lane + (traffic.laneOffset || 0)), point.heading, 0, 'YXZ');
        const nextHeading = trackPoint(traffic.angle + 0.03, traffic.lane).heading;
        const turn = Math.atan2(Math.sin(nextHeading - point.heading), Math.cos(nextHeading - point.heading));
        car.children.filter(child => child.name === 'vehicle-front-wheel')
          .forEach(wheel => { wheel.rotation.y = THREE.MathUtils.clamp(turn * 2, -0.4, 0.4); });
      });
      race.pedestrians.forEach(actor => {
        const pace = elapsed * 0.5 + actor.phase;
        const forward = Math.cos(pace) > 0;
        let walking = true;
        if (actor.group.userData.motion === 'entrance') {
          let time = (elapsed + actor.phase / (Math.PI * 2) * actor.cycle) % actor.cycle;
          let segment = actor.route[0];
          for (const step of actor.route) {
            segment = step;
            if (time < step.duration) break;
            time -= step.duration;
          }
          const progress = time / segment.duration;
          const dx = segment.to.x - segment.from.x;
          const dz = segment.to.z - segment.from.z;
          const distance = segment.from.z + dz * progress;
          walking = dx !== 0 || dz !== 0;
          actor.door.rotation.y = Math.PI / 2 * Math.min(
            THREE.MathUtils.clamp((2.5 - distance) / 1.2, 0, 1),
            THREE.MathUtils.clamp((distance + 2.2) / 0.7, 0, 1)
          );
          actor.group.visible = distance > -1.5;
          actor.group.position.set(actor.x + segment.from.x + dx * progress, 0, actor.doorZ + distance);
          if (walking) actor.group.rotation.y = followCameraYaw(actor.group.rotation.y, Math.atan2(-dx, -dz), dt, 8);
        } else {
          actor.group.position.set(actor.x + 3 * Math.sin(pace), 0, actor.z);
          actor.group.rotation.y = forward ? -Math.PI / 2 : Math.PI / 2;
        }
        actor.legs.forEach((leg, index) => { leg.rotation.x = walking ? Math.sin(elapsed * 6 + actor.phase + index * Math.PI) * 0.4 : 0; });
        actor.arms.forEach((arm, index) => { arm.rotation.x = walking ? -Math.sin(elapsed * 6 + actor.phase + index * Math.PI) * 0.3 : 0; });
      });
      if (race.ghost) {
        const position = ghostPosition(race.previousRun.samples, state.elapsed);
        race.ghost.visible = !!position;
        if (position) {
          race.ghostProgress = nearestTrackPoint(position.x, position.z, race.ghostProgress).progress;
          race.ghost.position.set(position.x, position.y + 0.08, position.z);
          race.ghost.rotation.set(trackPitch(race.ghostProgress, position.heading), position.heading, 0, 'YXZ');
          const heading = trackPoint(race.ghostProgress).heading;
          const nextHeading = trackPoint(race.ghostProgress + 0.03).heading;
          const turn = Math.atan2(Math.sin(nextHeading - heading), Math.cos(nextHeading - heading));
          race.ghost.children.filter(child => child.name === 'vehicle-front-wheel')
            .forEach(wheel => { wheel.rotation.y = THREE.MathUtils.clamp(turn * 2, -0.4, 0.4); });
        }
      }
      const angle = state.heading + race.viewYaw;
      if (race.firstPerson) {
        const { eye } = race;
        avatar.group.updateMatrixWorld(true);
        camera.position.copy(race.car.localToWorld(eye.clone()));
        const viewPitch = pitch + race.viewPitch;
        const horizontal = Math.cos(viewPitch);
        camera.lookAt(camera.position.x - Math.sin(angle) * horizontal,
          camera.position.y + Math.sin(viewPitch),
          camera.position.z - Math.cos(angle) * horizontal);
      } else {
        const elevation = raceCameraElevation + race.viewPitch;
        const distance = raceCameraDistance * Math.cos(elevation);
        const target = new THREE.Vector3(state.x + Math.sin(angle) * distance, state.y + 1 + raceCameraDistance * Math.sin(elevation),
          state.z + Math.cos(angle) * distance);
        if (race.cameraReady) camera.position.lerp(target, 1 - Math.exp(-8 * dt));
        else camera.position.copy(target);
        race.cameraReady = true;
        camera.lookAt(state.x, state.y + (race.night ? 2.6 : 1), state.z);
      }
      race.stars.position.copy(camera.position);
      sun.position.set(state.x - 10, 25, state.z + 12);
      sun.target.position.set(state.x, 0, state.z);
      sun.target.updateMatrixWorld();
      if (elapsed - lastUpdate >= 0.12 || (state.finished && !raceReported)) {
        onUpdate({
          racing: true, lap: raceLap(state), time: state.elapsed, speed: Math.abs(state.speed),
          started: state.started, finished: state.finished,
          replay: state.finished && !raceReported ? state.samples : null
        });
        if (state.finished) raceReported = true;
        lastUpdate = elapsed;
      }
      resizeRenderer();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
      return;
    }
    manualLookTime = Math.max(0, manualLookTime - dt);
    const input = focused ? '' : ['forward', 'back', 'left', 'right'].filter(key => keys.current[key]).join(',');
    if (input !== previousInput) {
      // Keep held input in a stable direction while the camera catches up.
      movementYaw = viewYaw;
      previousInput = input;
    }
    if (skating && inCourt && standaloneCourt && !skateSlide) {
      movementYaw = followCameraYaw(movementYaw, viewYaw, dt, 1);
    }
    let oldX = player.x;
    let oldZ = player.z;
    const oldY = player.y;
    if (!keys.current.jetpack) jetpackActive = false;
    const canSkate = !inLibrary && (!inCourt || standaloneCourt);
    if (!skating || !canSkate || focused) {
      skateVelocity.x = 0;
      skateVelocity.z = 0;
    }
    let slideFinished = false;
    if (skateSlide) {
      const step = 6 * dt;
      const distance = skateSlide.end - player.z;
      player.z += Math.sign(distance) * Math.min(Math.abs(distance), step);
      player.x = skateSlide.bench.x;
      player.y = skateSlide.bench.y;
      player.velocityY = 0;
      skateVelocity.x = 0;
      skateVelocity.z = Math.sign(distance) * 6;
      slideFinished = Math.abs(distance) <= step;
    } else if (!focused) {
      const obstacles = inCourt ? (standaloneCourt ?
        court.playerWalls.concat(court.bleacherObstacles.filter(bench => player.y < bench.y - 0.01)) : courtWalls) :
        inCoffeeShop ? coffeeShop.obstacles : inGenericInterior ? activeBuildingInterior.obstacles : inBookstore ? (bookstoreState.level ? bookstore.upper : bookstore.lower) :
        inLibrary ? library.obstacles : outdoorObstacles;
      if (jetpackActive && player.jumps === 2 && player.y > 0 && player.velocityY <= 0) {
        player.velocityY = 20 * dt;
      }
      advancePlayer(player, keys.current, obstacles, dt, movementYaw, skating && canSkate, skateVelocity);
      if (inBookstore) advanceBookstoreEscalators(player, bookstoreState, dt);
    }
    if (inCourt && !standaloneCourt && player.z >= 19.3 && Math.abs(player.x - 6) < 1.4) {
      exitCourt();
      oldX = player.x;
      oldZ = player.z;
    }
    const dx = player.x - oldX;
    const dz = player.z - oldZ;
    const moving = !focused && Math.hypot(dx, dz) > 0.0001;
    if (!inCourt && !inLibrary) {
      outdoorElapsed += dt;
      sun.position.set(player.x - 10, 25, player.z + 12);
      sun.target.position.set(player.x, 0, player.z);
      sun.target.updateMatrixWorld();
      basketballMarkers.forEach(({ basketball, height }) => {
        basketball.rotation.y = outdoorElapsed;
        basketball.position.y = height + Math.sin(outdoorElapsed * 1.5) * 0.3;
      });
      coffeeMarkers.forEach(({ cup, height }) => {
        cup.rotation.y = outdoorElapsed;
        cup.position.y = height + Math.sin(outdoorElapsed * 1.5) * 0.3;
      });
      birds.forEach(({ bird, wings, x, z, phase }) => {
        const angle = outdoorElapsed * 0.6 + phase;
        bird.position.set(x + Math.cos(angle) * 4, 7.8 + Math.sin(angle * 2) * 0.35, z + Math.sin(angle) * 4);
        bird.rotation.y = Math.PI - angle;
        wings.forEach((wing, index) => { wing.rotation.z = (index ? 1 : -1) * Math.sin(outdoorElapsed * 12 + phase) * 0.6; });
      });
    }
    const previousSkateState = skateState;
    if (!inCourt && !inLibrary) {
      if (skating) skateState = applySkateTerrain(player, { x: oldX, z: oldZ }, benches, ramps, moving);
      else {
        applyBenchTerrain(player, oldY, benches);
        applyRampTerrain(player, { x: oldX, z: oldZ }, ramps, moving);
        skateState = '';
      }
    } else if (inCourt && standaloneCourt) {
      const landedBench = !skateSlide && skating && player.velocityY <= 0 && court.skateBenches.find(bench =>
        Math.abs(player.x - bench.x) < bench.w / 2 + 0.75 && Math.abs(player.z - bench.z) < bench.d / 2 &&
        oldY >= bench.y && player.y <= bench.y + 0.3
      );
      if (landedBench) {
        const end = benchSlideEnd(landedBench, player.z, player.heading);
        skateSlide = {
          bench: landedBench,
          end,
          heading: -Math.sign(end - landedBench.z) * Math.PI / 2
        };
        skateVelocity.x = 0;
        skateVelocity.z = Math.sign(end - player.z) * 6;
        player.x = landedBench.x;
        player.y = landedBench.y;
        player.velocityY = 0;
        player.jumps = 0;
        player.flip = 0;
      }
      skateState = skateSlide ? 'grinding' :
        skating ? applySkateTerrain(player, { x: oldX, z: oldZ }, court.bleachers, [], moving) : '';
      if (!skateSlide && skateState !== 'grinding') applyBenchTerrain(player, oldY, [...court.bleachers, ...court.skateBenches]);
    } else skateState = '';
    const grinding = skating && skateState === 'grinding';
    if (onSound && grinding !== grindSoundActive) onSound('grind', grinding);
    grindSoundActive = grinding;
    if (player.jumps === 0) jetpackActive = false;
    robotFlames.visible = activeMascot === mascotModels.robot && jetpackActive && player.jumps === 2;
    const jetpackSound = inCourt && robotFlames.visible;
    if (onSound && jetpackSound !== jetpackSoundActive) onSound('jetpack', jetpackSound);
    jetpackSoundActive = jetpackSound;
    if (robotFlames.visible) robotFlames.children.forEach(flame => { flame.scale.y = 0.9 + 0.1 * Math.sin(elapsed * 20); });
    if (skating && !inCourt && !inLibrary) {
      if (skateState === 'grinding' && previousSkateState !== 'grinding') {
        skatePoints += 25;
        reportPosition();
      }
      if (pendingKickflip && player.velocityY === 0 && (player.y === 0 || skateState === 'grinding')) {
        pendingKickflip = false;
        skatePoints += 100;
        reportPosition();
      }
    }
    if (Math.hypot(dx, dz) > 0.0001 && !manualLookTime) {
      yaw = followCameraYaw(yaw, Math.atan2(-dx, -dz), dt);
    }
    viewYaw = followCameraYaw(viewYaw, yaw, dt, 10);
    viewPitch += (pitch - viewPitch) * (1 - Math.exp(-10 * dt));
    visualHeading = followCameraYaw(visualHeading, player.heading, dt, 10);
    avatar.group.position.set(player.x, player.y, player.z);
    avatar.group.rotation.y = skateSlide ? skateSlide.heading : visualHeading;
    skateboard.visible = skating && canSkate;
    const skateSliding = !!skateSlide;
    const slideTwist = skateSlide ? -Math.PI / 2 : 0;
    skateboard.rotation.y = 0;
    skateboard.rotation.z = skateboard.visible ? player.flip : 0;
    if (slideFinished) skateSlide = null;
    avatar.pivot.position.y = 1.25 + (skateboard.visible ? 0.18 : 0);
    const skateFlip = inCourt && standaloneCourt && skateboard.visible && player.flip > 0;
    avatar.pivot.rotation.x = skateboard.visible ? 0 : -player.flip;
    avatar.pivot.rotation.y = skateFlip || skateSliding ? Math.PI / 2 :
      followCameraYaw(avatar.pivot.rotation.y, skateboard.visible ? Math.PI / 2 : 0, dt, 10);
    Object.values(mascotModels).forEach(model => {
      model.headPivot.rotation.y = skateFlip ? Math.PI / 2 - avatar.pivot.rotation.y :
        skateSliding ? -Math.PI / 2 :
        followCameraYaw(model.headPivot.rotation.y, skateboard.visible ? -avatar.pivot.rotation.y : 0, dt, 10);
      model.upperBody.rotation.x = skateFlip ? -Math.PI / 6 : 0;
      model.upperBody.rotation.y = slideTwist;
      model.headPivot.rotation.x = skateFlip ? -Math.PI / 12 : 0;
      model.coffee.visible = hasCoffee;
    });
    if (drinking !== null) {
      drinking += dt;
      if (drinking >= 1.2) {
        drinking = null;
        hasCoffee = false;
        Object.values(mascotModels).forEach(model => { model.coffee.visible = false; });
        reportPosition();
      }
    }
    activeMascot.legs.forEach((leg, i) => {
      leg.rotation.x = skateFlip ? Math.PI / 6 :
        moving && player.jumps === 0 && !skateboard.visible ? Math.sin(elapsed * 10 + i * Math.PI) * 0.45 : 0;
    });
    activeMascot.arms.forEach((arm, i) => {
      arm.rotation.x = skateFlip ? Math.PI / 3 :
        i === 1 && drinking !== null ? Math.sin(drinking / 1.2 * Math.PI) * 2.2 :
        inCourt && shotCharge !== null ? 2.3 :
        inCourt && !skateboard.visible && i === 1 ? 0.35 + Math.sin(elapsed * 6) * 0.25 :
        i === 1 && hasCoffee ? 0.35 :
        moving && player.jumps === 0 && !skateboard.visible ? -Math.sin(elapsed * 10 + i * Math.PI) * 0.35 : 0;
      arm.rotation.z = i === 1 && drinking !== null ? -0.5 * Math.sin(drinking / 1.2 * Math.PI) : 0;
    });
    if (!inCourt && !inLibrary) {
      people.forEach(p => {
        const offset = p.walking ? Math.sin(outdoorElapsed * 0.45 + p.phase) * 2 : 0;
        p.group.position.set(p.x + offset, 0, p.z);
        const heading = p.walking ? (Math.cos(outdoorElapsed * 0.45 + p.phase) > 0 ? -Math.PI / 2 : Math.PI / 2) : p.phase;
        p.group.rotation.y = followCameraYaw(p.group.rotation.y, heading, dt, 8);
        p.legs.forEach((leg, i) => { leg.rotation.x = p.walking ? Math.sin(outdoorElapsed * 5 + p.phase + i * Math.PI) * 0.3 : 0; });
        p.arms.forEach((arm, i) => { arm.rotation.x = p.walking ? -Math.sin(outdoorElapsed * 5 + p.phase + i * Math.PI) * 0.25 : 0; });
      });
    }
    if (inBookstore) {
      bookstore.steps.forEach(({ step, side, offset }) => {
        const progress = ((offset - side * elapsed * 3) % 18 + 18) % 18;
        step.position.z = 10 - progress;
        step.position.y = progress / 18 * 4.5;
      });
      bookstore.shoppers.forEach(({ actor, x, y, z, phase }) => {
        const pace = elapsed * 0.7 + phase;
        actor.group.position.set(x + Math.sin(pace) * 0.8, y, z);
        actor.group.rotation.y = Math.cos(pace) > 0 ? -Math.PI / 2 : Math.PI / 2;
        actor.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(pace * 6 + i * Math.PI) * 0.3; });
        actor.arms.forEach((arm, i) => { arm.rotation.x = -Math.sin(pace * 6 + i * Math.PI) * 0.25; });
      });
    }
    if (focused) {
      const point = landmarkApproach(focused);
      camera.position.set(point.x + 4, Math.min(focused.h * 0.65 + 3, 12), point.z + 7);
      camera.lookAt(focused.x, Math.min(focused.h * 0.5, 9), focused.z);
    } else {
      const distance = inCourt ? 7 : 10;
      camera.position.set(
        player.x + Math.sin(viewYaw) * Math.cos(viewPitch) * distance,
        player.y + 2 + Math.sin(viewPitch) * distance,
        player.z + Math.cos(viewYaw) * Math.cos(viewPitch) * distance
      );
      cameraTarget.set(player.x, player.y + 1.5, player.z);
      cameraDirection.subVectors(camera.position, cameraTarget);
      const desiredDistance = cameraDirection.length();
      const obstacles = inCourt ? court.obstacles : inCoffeeShop ? coffeeShop.cameraObstacles : inGenericInterior ? activeBuildingInterior.cameraObstacles : inBookstore ? bookstore.cameraObstacles : inLibrary ? library.cameraObstacles : cameraObstacles;
      const clearDistance = direction => {
        let available = desiredDistance;
        cameraRay.set(cameraTarget, direction);
        obstacles.forEach(obstacle => {
          if (cameraRay.intersectBox(obstacle, intersection)) {
            available = Math.min(available, Math.max(0.3, cameraTarget.distanceTo(intersection) - 0.2));
          }
        });
        return available;
      };
      cameraDirection.normalize();
      let cameraDistance = clearDistance(cameraDirection);
      if ((inCourt || inLibrary) && cameraDistance < 4) {
        [Math.PI / 2, -Math.PI / 2, Math.PI].forEach(offset => {
          alternateDirection.set(
            Math.sin(viewYaw + offset) * Math.cos(viewPitch) * distance,
            0.5 + Math.sin(viewPitch) * distance,
            Math.cos(viewYaw + offset) * Math.cos(viewPitch) * distance
          ).normalize();
          const available = clearDistance(alternateDirection);
          if (available > cameraDistance) {
            cameraDistance = available;
            cameraDirection.copy(alternateDirection);
          }
        });
        viewDistance = Math.max(viewDistance, Math.min(4, cameraDistance));
      }
      if (cameraDistance < viewDistance) viewDistance = cameraDistance;
      else viewDistance += (cameraDistance - viewDistance) * (1 - Math.exp(-8 * dt));
      camera.position.copy(cameraTarget).addScaledVector(cameraDirection, viewDistance);
      camera.lookAt(cameraTarget);
    }
    if (inCourt) {
      court.rims.forEach(rim => {
        if (rim.flash > 0) {
          rim.flash = Math.max(0, rim.flash - dt);
          if (!rim.flash) {
            rim.mesh.material.color.setHex(0xdb6334);
            rim.mesh.material.emissive.setHex(0);
          }
        }
      });
      if (shotCharge !== null) shotCharge = Math.min(shotCharge + dt, 1.5);
      court.transitionTimer += dt;
      if (court.transitionTimer >= 18) {
        const role = court.transitions % 2 ? 'playing' : 'seated';
        const outgoing = court.players.find(p => p.role === role && !p.shot);
        const incoming = court.players.find(p => p.role === 'outside');
        if (outgoing && incoming) {
          const side = court.transitions % 2 ? -1 : 1;
          outgoing.role = 'leaving';
          outgoing.doorSide = side;
          outgoing.actor.group.position.y = 0;
          outgoing.actor.legs.forEach(leg => { leg.rotation.x = 0; });
          incoming.role = 'entering';
          incoming.nextRole = role;
          if (role === 'seated') {
            const occupied = court.players.filter(p => p !== outgoing &&
              (p.role === 'seated' || (p.role === 'entering' && p.nextRole === 'seated'))).map(p => p.spot);
            const available = court.seats.filter(spot => spot !== outgoing.spot && !occupied.includes(spot));
            incoming.spot = available[Math.floor(Math.random() * available.length)];
          } else incoming.spot = outgoing.spot;
          incoming.doorSide = -side;
          incoming.actor.group.visible = true;
          incoming.actor.group.position.set(-side * 6 * court.scale, 0, -side * (court.halfExtent - 1));
          court.transitions++;
          court.transitionTimer = 0;
        }
      }
      court.players.forEach(p => {
        const pos = p.actor.group.position;
        p.actor.group.userData.role = p.role;
        if (p.role === 'outside') {
          p.ball.visible = false;
          return;
        }
        if (p.role === 'seated') {
          p.ball.visible = false;
          return;
        }
        if (p.role === 'entering' || p.role === 'leaving') {
          const target = p.role === 'leaving' ?
            [p.doorSide * 6 * court.scale, p.doorSide * (court.halfExtent - 1)] : p.spot;
          const dx = target[0] - pos.x;
          const dz = target[1] - pos.z;
          const distance = Math.hypot(dx, dz);
          const step = Math.min(distance, 3 * dt);
          const targetY = p.role === 'entering' && p.nextRole === 'seated' && distance < 2 ? p.spot[2] : 0;
          pos.y += (targetY - pos.y) * (1 - Math.exp(-4 * dt));
          if (distance > 0) {
            pos.x += dx / distance * step;
            pos.z += dz / distance * step;
            p.actor.group.rotation.y = Math.atan2(-dx, -dz);
          }
          p.actor.legs.forEach((leg, index) => { leg.rotation.x = Math.sin(elapsed * 7 + p.phase + index * Math.PI) * 0.4; });
          p.actor.arms.forEach((arm, index) => { arm.rotation.x = -Math.sin(elapsed * 7 + p.phase + index * Math.PI) * 0.3; });
          p.ball.visible = false;
          if (distance < 0.1) {
            if (p.role === 'leaving') {
              p.role = 'outside';
              p.actor.group.visible = false;
            } else {
              p.role = p.nextRole;
              p.timer = 0;
              if (p.role === 'seated') {
                pos.y = p.spot[2];
                p.actor.group.rotation.y = Math.sign(pos.x) * Math.PI / 2;
                p.actor.legs.forEach(leg => { leg.rotation.x = Math.PI / 2; });
                p.actor.arms.forEach(arm => { arm.rotation.x = 0; });
              }
            }
            p.actor.group.userData.role = p.role;
          }
          return;
        }
        p.ball.visible = true;
        p.timer += dt;
        if (!p.shot) {
          const targetX = p.spot[0] + Math.sin(elapsed * 0.45 + p.phase) * 1.8;
          const targetZ = p.spot[1] + Math.cos(elapsed * 0.45 + p.phase) * 1.8;
          const dx = targetX - pos.x;
          const dz = targetZ - pos.z;
          const distance = Math.hypot(dx, dz);
          const step = Math.min(distance, 1.8 * dt);
          if (distance > 0) {
            pos.x += dx / distance * step;
            pos.z += dz / distance * step;
          }
          const target = court.hoops[p.hoopIndex];
          p.actor.group.rotation.y = Math.atan2(pos.x - target.x, pos.z - target.z);
          p.actor.legs.forEach((leg, index) => { leg.rotation.x = Math.sin(elapsed * 6 + p.phase + index * Math.PI) * 0.3; });
        }
        if (!p.shot && p.timer >= 3) {
          const powers = [0.32, 0.68, 0.5, 0.28, 0.72];
          p.shot = createBasketballShot({ x: pos.x, y: pos.y, z: pos.z, heading: p.actor.group.rotation.y },
            powers[p.shotsTaken % powers.length], court.hoops);
          p.shotsTaken++;
          p.timer = 0;
        }
        if (p.shot) {
          const result = advanceBasketballShot(p.shot, dt, court.hoops, court.halfExtent - 0.5, court.wallHeight - 0.5);
          p.ball.position.set(p.shot.x, p.shot.y, p.shot.z);
          p.actor.arms.forEach(arm => { arm.rotation.x = Math.max(0, 2.3 * (1 - p.shot.elapsed / 0.5)); });
          if (result.scored) {
            lightRim(result.hoopIndex);
            if (onSound) onSound('swish');
          }
          if (result.finished) p.shot = null;
        } else {
          const heading = p.actor.group.rotation.y;
          p.ball.position.set(pos.x + 0.55 * Math.cos(heading), 0.25 + Math.abs(Math.sin(elapsed * 6 + p.timer)) * 0.9,
            pos.z - 0.55 * Math.sin(heading));
          p.actor.arms[1].rotation.x = 0.35 + Math.sin(elapsed * 6 + p.timer) * 0.25;
        }
      });
      if (player.y < 1.8) {
        court.players.filter(p => p.actor.group.visible && p.role !== 'seated').forEach(p => {
          const pos = p.actor.group.position;
          const dx = pos.x - player.x;
          const dz = pos.z - player.z;
          const distance = Math.hypot(dx, dz);
          if (distance >= 1.1) return;
          const nx = distance > 0.001 ? dx / distance : -Math.sin(visualHeading);
          const nz = distance > 0.001 ? dz / distance : -Math.cos(visualHeading);
          const push = 1.1 - distance;
          const oldX = pos.x;
          const oldZ = pos.z;
          pos.x = THREE.MathUtils.clamp(pos.x + nx * push, -court.halfExtent + 1, court.halfExtent - 1);
          pos.z = THREE.MathUtils.clamp(pos.z + nz * push, -court.halfExtent + 1, court.halfExtent - 1);
          const remaining = push - Math.hypot(pos.x - oldX, pos.z - oldZ);
          if (remaining > 0) {
            player.x -= nx * remaining;
            player.z -= nz * remaining;
            avatar.group.position.set(player.x, player.y, player.z);
          }
        });
      }
      court.doors.forEach(door => {
        const opening = court.players.some(p => ['entering', 'leaving'].includes(p.role) &&
          Math.abs(p.actor.group.position.x - door.position.x) < 3 && Math.abs(p.actor.group.position.z - door.position.z) < 3);
        door.children.slice(0, 2).forEach((panel, index) => {
          const target = opening ? (index ? 1 : -1) * Math.PI / 2 : 0;
          panel.rotation.y += (target - panel.rotation.y) * (1 - Math.exp(-5 * dt));
        });
      });
      court.ball.visible = !skating;
      for (let index = shots.length - 1; index >= 0; index--) {
        const { flight, ball, x, z } = shots[index];
        const result = advanceBasketballShot(flight, dt, court.hoops, court.halfExtent - 0.5, court.wallHeight - 0.5);
        ball.position.set(flight.x, flight.y, flight.z);
        if (result.scored) {
          if (onSound) onSound('swish');
          const points = isThreePointShot(x, z, court.hoops[result.hoopIndex], court.scale) ? 3 : 2;
          score += points;
          lightRim(result.hoopIndex);
          message = `Basket! +${points} points`;
          reportPosition();
        }
        if (result.finished) {
          if (!flight.scored) message = 'Missed. Try again!';
          court.scene.remove(ball);
          shots.splice(index, 1);
          reportPosition();
        }
      }
      if (shots.length) {
        const ball = shots[shots.length - 1].ball.position;
        const direction = cameraTarget.clone().sub(camera.position);
        const horizontalDistance = Math.hypot(direction.x, direction.z);
        const depth = ((ball.x - camera.position.x) * direction.x + (ball.z - camera.position.z) * direction.z) / horizontalDistance;
        if (depth > 0) {
          const currentPitch = Math.atan2(direction.y, horizontalDistance);
          const ballPitch = Math.atan2(ball.y - camera.position.y, depth);
          const requiredPitch = ballPitch - THREE.MathUtils.degToRad(camera.fov / 2) * 0.8;
          if (requiredPitch > currentPitch) {
            cameraTarget.y = camera.position.y + horizontalDistance * Math.tan(requiredPitch);
            camera.lookAt(cameraTarget);
          }
        }
      }
      if (!skating && shotCharge !== null) {
        court.ball.position.set(
          player.x + 0.3 * Math.cos(visualHeading) - 0.35 * Math.sin(visualHeading),
          player.y + 2.35,
          player.z - 0.3 * Math.sin(visualHeading) - 0.35 * Math.cos(visualHeading)
        );
      } else if (!skating) {
        court.ball.position.set(player.x + 0.55 * Math.cos(visualHeading) - 0.2 * Math.sin(visualHeading),
          player.y + 0.25 + Math.abs(Math.sin(elapsed * 6)) * 0.9,
          player.z - 0.55 * Math.sin(visualHeading) - 0.2 * Math.cos(visualHeading));
      }
    }
    if (elapsed - lastUpdate >= 0.12) {
      reportPosition();
      lastUpdate = elapsed;
    }
    resizeRenderer();
    renderer.render(inCourt ? court.scene : inCoffeeShop ? coffeeShop.scene : inGenericInterior ? activeBuildingInterior.scene : inBookstore ? bookstore.scene : inLibrary ? library.scene : scene, camera);
    frame = requestAnimationFrame(render);
  }

  const enterReadingSpace = type => {
    if (inCourt || inLibrary || !focused || focused.interior !== type) return;
    if (type === 'library' && !library) library = createLibrary();
    if (type === 'bookstore' && !bookstore) bookstore = createBookstore();
    if (type === 'coffee' && !coffeeShop) coffeeShop = createCoffeeShop();
    if (type === 'generic' && !genericInterior) genericInterior = createGenericInterior();
    if (type === 'museum' && !museumInterior) museumInterior = createGenericInterior(true);
    const indoor = type === 'coffee' ? coffeeShop : type === 'museum' ? museumInterior : type === 'generic' ? genericInterior : type === 'bookstore' ? bookstore : library;
    outdoorState = { player: { ...player }, yaw, viewYaw, pitch, viewPitch, visualHeading, skating };
    Object.assign(player, { x: 0, y: 0, z: type === 'coffee' ? 4 : 18, heading: 0, velocityY: 0, jumps: 0, flip: 0 });
    indoor.scene.add(avatar.group);
    keys.current = {};
    focused = null;
    inLibrary = true;
    inBookstore = type === 'bookstore';
    inCoffeeShop = type === 'coffee';
    inGenericInterior = type === 'generic' || type === 'museum';
    activeBuildingInterior = inGenericInterior ? indoor : null;
    bookstoreState.level = 0;
    bookstoreState.riding = 0;
    skating = false;
    pendingKickflip = false;
    jetpackActive = false;
    skateState = '';
    yaw = 0;
    viewYaw = 0;
    pitch = 0.32;
    viewPitch = pitch;
    visualHeading = 0;
    viewDistance = 10;
    previousInput = '';
    reportPosition();
  };
  frame = requestAnimationFrame(render);

  return {
    jump: () => {
      if (!focused && !skateSlide) {
        const robot = activeMascot === mascotModels.robot;
        if (skating && !inCourt && !inLibrary && player.jumps === 1 && !robot) pendingKickflip = true;
        if (robot && player.jumps === 1) jetpackActive = true;
        jump(player);
        if (robot) player.flip = 0;
      }
    },
    setScores: scores => {
      score = scores.basketball;
      skatePoints = scores.skate;
    },
    startRace,
    setRaceTime: mode => {
      if (!race) throw new Error('Cannot change racing time before starting a race');
      if (mode !== 'day' && mode !== 'night') throw new Error(`Unknown racing time: ${mode}`);
      const night = mode === 'night';
      race.night = night;
      scene.background = night ? race.nightSky : skyTexture;
      scene.fog.color.setHex(night ? 0x18263c : 0xdce9ed);
      ambient.intensity = night ? 0.45 : 1.8;
      sun.intensity = night ? 0.6 : 2.3;
      sun.color.setHex(night ? 0x9bbbe8 : 0xffd9a8);
      sun.castShadow = !night;
      renderer.shadowMap.needsUpdate = true;
      race.moon.visible = night;
      race.stars.visible = night;
      race.lamps.forEach(({ bulb }) => bulb.material.emissive.setHex(night ? 0xffb64a : 0));
      race.lampLights.forEach(light => { light.intensity = night ? 5 : 0; });
      race.headlights.children.filter(child => child.isSpotLight)
        .forEach(light => { light.intensity = night ? 50 : 0; });
      race.car.children.filter(child => child.name === 'vehicle-headlight')
        .forEach(light => light.material.emissive.setHex(night ? 0xffc66b : 0));
      if (race.cathedralCrown) {
        race.cathedralLight.intensity = night ? 90 : 0;
        race.cathedralLightSource.visible = night;
        race.cathedralGlow.visible = night;
      }
    },
    toggleRaceView: () => {
      if (!race) throw new Error('Cannot change racing view before starting a race');
      race.firstPerson = !race.firstPerson;
      race.cockpit.visible = race.firstPerson;
      race.car.children.forEach(child => {
        if (child !== race.cockpit && child !== race.headlights) child.visible = !race.firstPerson;
      });
      race.viewYaw = 0;
      race.viewPitch = 0;
      race.cameraReady = false;
      return race.firstPerson;
    },
    setCoffee: value => { hasCoffee = value; },
    getCoffee: () => {
      if (!coffeeAvailable() || hasCoffee) return;
      hasCoffee = true;
      reportPosition();
    },
    drinkCoffee: () => {
      if (!hasCoffee || drinking !== null) return;
      drinking = 0;
      reportPosition();
    },
    setMascot: id => {
      if (!mascotModels[id]) throw new Error(`Unknown mascot: ${id}`);
      activeMascot.body.visible = false;
      activeMascot = mascotModels[id];
      activeMascot.body.visible = true;
      if (id === 'robot') {
        player.flip = 0;
        pendingKickflip = false;
      }
      if (id !== 'robot') {
        jetpackActive = false;
        robotFlames.visible = false;
      }
    },
    toggleSkate: () => {
      if (focused || race || inLibrary || (inCourt && !standaloneCourt)) return;
      skating = !skating;
      skateSlide = null;
      skateVelocity.x = 0;
      skateVelocity.z = 0;
      if (grindSoundActive && onSound) onSound('grind', false);
      grindSoundActive = false;
      pendingKickflip = false;
      jetpackActive = false;
      skateState = '';
      if (inCourt) {
        if (skating) {
          shotCharge = null;
          shots.forEach(({ ball }) => court.scene.remove(ball));
          shots.length = 0;
          court.ball.visible = false;
        }
        message = skating ? 'Skateboard on. Press B to shoot again.' : 'Face the hoop and shoot.';
      }
      reportPosition();
    },
    rotate: (dx, dy) => {
      if (race) {
        race.viewYaw -= dx * 0.006;
        if (race.firstPerson) {
          race.viewYaw = THREE.MathUtils.clamp(race.viewYaw, -1.4, 1.4);
          race.viewPitch = THREE.MathUtils.clamp(race.viewPitch - dy * 0.004, -0.5, 0.5);
        } else {
          race.viewPitch = THREE.MathUtils.clamp(race.viewPitch + dy * 0.004, -0.3, 0.7);
        }
        return;
      }
      if (!focused) {
        const change = -dx * 0.006;
        yaw += change;
        movementYaw += change;
        manualLookTime = 1.5;
        pitch = THREE.MathUtils.clamp(pitch + dy * 0.004, 0.12, 0.9);
      }
    },
    hoverLandmark: (clientX, clientY) => {
      if (inCourt || inLibrary || focused) return null;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return null;
      hoverPointer.set((clientX - bounds.left) / bounds.width * 2 - 1, -(clientY - bounds.top) / bounds.height * 2 + 1);
      camera.updateMatrixWorld();
      hoverRaycaster.setFromCamera(hoverPointer, camera);
      let closest = null;
      let distance = camera.far;
      campus.buildings.forEach((landmark, index) => {
        if (hoverRaycaster.ray.intersectBox(cameraObstacles[index], hoverHit)) {
          const hitDistance = camera.position.distanceTo(hoverHit);
          if (hitDistance < distance) {
            distance = hitDistance;
            closest = landmark;
          }
        }
      });
      return closest;
    },
    focus: landmark => { focused = landmark; },
    setFound: landmarks => { found = landmarks; },
    enterCourt: (stayInside = false) => {
      if (inCourt || inLibrary || !focused || (focused.kind !== 'arena' && !focused.court)) return;
      const theme = courtThemes[focused.courtTheme];
      if (!theme) throw new Error(`Unknown court theme: ${focused.courtTheme}`);
      const courtKey = `${focused.courtTheme}-${stayInside ? 'standalone' : 'campus'}`;
      if (!courts.has(courtKey)) courts.set(courtKey, createCourt(theme, stayInside));
      court = courts.get(courtKey);
      if (!stayInside) outdoorState = { player: { ...player }, yaw, viewYaw, pitch, viewPitch, visualHeading, skating };
      Object.assign(player, { x: 0, y: 0, z: 7, heading: 0, velocityY: 0, jumps: 0, flip: 0 });
      court.scene.add(avatar.group);
      keys.current = {};
      focused = null;
      inCourt = true;
      standaloneCourt = stayInside;
      skating = false;
      pendingKickflip = false;
      jetpackActive = false;
      skateState = '';
      shots.length = 0;
      shotCharge = null;
      message = 'Face the hoop and shoot.';
      yaw = 0;
      viewYaw = 0;
      pitch = stayInside ? 0.12 : 0.32;
      viewPitch = pitch;
      visualHeading = 0;
      viewDistance = 7;
      previousInput = '';
      reportPosition();
    },
    exitCourt,
    enterLibrary: () => enterReadingSpace('library'),
    enterBookstore: () => enterReadingSpace('bookstore'),
    enterCoffeeShop: () => enterReadingSpace('coffee'),
    enterBuilding: () => {
      if (focused && (focused.interior === 'generic' || focused.interior === 'museum')) enterReadingSpace(focused.interior);
    },
    exitLibrary: () => {
      if (!inLibrary) return;
      scene.add(avatar.group);
      Object.assign(player, outdoorState.player);
      yaw = outdoorState.yaw;
      viewYaw = outdoorState.viewYaw;
      pitch = outdoorState.pitch;
      viewPitch = outdoorState.viewPitch;
      visualHeading = outdoorState.visualHeading;
      viewDistance = 10;
      skating = outdoorState.skating;
      keys.current = {};
      previousInput = '';
      inLibrary = false;
      inBookstore = false;
      inCoffeeShop = false;
      inGenericInterior = false;
      activeBuildingInterior = null;
      reportPosition();
    },
    startChargingShot: () => {
      if (!inCourt || skating || shotCharge !== null) return;
      shotCharge = 0;
      message = 'Hold to power up, then release to shoot.';
      reportPosition();
    },
    cancelChargingShot: () => {
      if (shotCharge === null) return;
      shotCharge = null;
      message = 'Face a hoop and shoot.';
      reportPosition();
    },
    releaseShot: () => {
      if (!inCourt || skating || shotCharge === null) return;
      launchShot(Math.min(shotCharge / 1.5, 1));
    },
    shoot: () => {
      if (!inCourt || skating) return;
      launchShot(0.5);
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      [scene, ...Array.from(courts.values(), item => item.scene), library && library.scene, bookstore && bookstore.scene, coffeeShop && coffeeShop.scene, genericInterior && genericInterior.scene, museumInterior && museumInterior.scene].filter(Boolean).forEach(activeScene => {
        activeScene.traverse(object => {
          if (object.isMesh || object.isPoints) {
            object.geometry.dispose();
            object.material.dispose();
          }
        });
      });
      textures.forEach(texture => texture.dispose());
      renderer.dispose();
    }
  };
}
