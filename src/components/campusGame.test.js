import { advanceBasketballShot, advanceBookstoreEscalators, advancePlayer, applyBenchTerrain, applyRampTerrain, applySkateTerrain, benchSlideEnd, campusBounds, campusScenery, campusStart, campuses, createBasketballShot, followCameraYaw, isThreePointShot, jump, landmarkApproach, nearbyLandmark, raceCampus, startCampusGame } from './campusGame';
import { Box3, Raycaster, Vector2, Vector3 } from 'three';
import { nearestTrackPoint, overlapsRaceTrack, trackHalfWidth, trackLengthX, trackPoint } from './racing';

const makePlayer = () => ({ x: 0, y: 0, z: 0, heading: 0, velocityY: 0, jumps: 0, flip: 0 });

test('allows one jump and a flipping double jump, then resets on landing', () => {
  const player = makePlayer();
  jump(player);
  advancePlayer(player, {}, [], 0.1);
  expect(player.y).toBeGreaterThan(0);
  jump(player);
  expect(player.jumps).toBe(2);
  expect(player.flip).toBeGreaterThan(0);
  const velocity = player.velocityY;
  jump(player);
  expect(player.velocityY).toBe(velocity);
  for (let i = 0; i < 30; i++) advancePlayer(player, {}, [], 0.05);
  expect(player.y).toBe(0);
  expect(player.jumps).toBe(0);
  jump(player);
  expect(player.jumps).toBe(1);
});

test('runs faster than walking and does not walk through buildings', () => {
  const walking = makePlayer();
  const running = makePlayer();
  advancePlayer(walking, { forward: true }, [], 0.1);
  advancePlayer(running, { forward: true, run: true }, [], 0.1);
  expect(running.z).toBeLessThan(walking.z);
  const wall = [{ x: 0, z: -2, w: 4, d: 1 }];
  for (let i = 0; i < 20; i++) advancePlayer(walking, { forward: true }, wall, 0.05);
  expect(walking.z).toBeGreaterThanOrEqual(-0.9);
});

test('moves relative to the camera heading', () => {
  const player = makePlayer();
  advancePlayer(player, { forward: true }, [], 0.1, Math.PI / 2);
  expect(player.x).toBeCloseTo(-0.6);
  expect(player.z).toBeCloseTo(0);
});

test('skateboard coasts after release, slows down, and stops at obstacles', () => {
  const player = makePlayer();
  const velocity = { x: 0, z: 0 };
  advancePlayer(player, { forward: true }, [], 0.1, 0, true, velocity);
  const releasedAt = player.z;
  advancePlayer(player, {}, [], 0.1, 0, true, velocity);
  const firstStep = releasedAt - player.z;
  expect(firstStep).toBeGreaterThan(0);
  advancePlayer(player, {}, [], 0.1, 0, true, velocity);
  expect(releasedAt - firstStep - player.z).toBeLessThan(firstStep);
  for (let i = 0; i < 100; i++) advancePlayer(player, {}, [], 0.1, 0, true, velocity);
  expect(velocity.z).toBe(0);
  const stoppedAt = player.z;
  advancePlayer(player, {}, [], 0.1, 0, true, velocity);
  expect(player.z).toBe(stoppedAt);

  player.x = 0;
  player.z = 0;
  advancePlayer(player, { forward: true }, [], 0.1, 0, true, velocity);
  advancePlayer(player, {}, [{ x: 0, z: -2, w: 4, d: 1 }], 0.1, 0, true, velocity);
  expect(player.z).toBe(-1);
  expect(velocity.z).toBe(0);
  advancePlayer(player, { right: true }, [], 0.1, 0, true, velocity);
  expect(velocity.x).toBeGreaterThan(0);
  expect(velocity.z).toBe(0);
});

test('camera smoothly follows movement using the shortest turn', () => {
  const first = followCameraYaw(0, Math.PI / 2, 0.1);
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(Math.PI / 2);
  let yaw = 0;
  for (let i = 0; i < 100; i++) yaw = followCameraYaw(yaw, Math.PI / 2, 0.1);
  expect(yaw).toBeCloseTo(Math.PI / 2);
  expect(followCameraYaw(Math.PI - 0.1, -Math.PI + 0.1, 0.1)).toBeGreaterThan(Math.PI - 0.1);
});

test('holding a direction stays straight while the camera catches up', () => {
  const player = makePlayer();
  const movementYaw = 0;
  let cameraYaw = 0;
  for (let i = 0; i < 60; i++) {
    const oldX = player.x;
    const oldZ = player.z;
    advancePlayer(player, { left: true }, [], 0.016, movementYaw);
    cameraYaw = followCameraYaw(cameraYaw, Math.atan2(oldX - player.x, oldZ - player.z), 0.016);
  }
  expect(player.x).toBeLessThan(-5);
  expect(player.z).toBeCloseTo(0);
  expect(cameraYaw).toBeGreaterThan(1);
});

test('landmark check-in points are reachable and exclude already found landmarks', () => {
  Object.values(campuses).forEach(campus => {
    campus.buildings.forEach((landmark, index) => {
      campus.buildings.slice(index + 1).forEach(other => {
        const dx = Math.max(0, Math.abs(landmark.x - other.x) - (landmark.w + other.w) / 2);
        const dz = Math.max(0, Math.abs(landmark.z - other.z) - (landmark.d + other.d) / 2);
        expect(Math.hypot(dx, dz)).toBeGreaterThanOrEqual(5);
      });
      const point = landmarkApproach(landmark);
      expect(campus.buildings.some(b =>
        Math.abs(point.x - b.x) < b.w / 2 + 0.6 && Math.abs(point.z - b.z) < b.d / 2 + 0.6
      )).toBe(false);
      expect(nearbyLandmark(point, campus.buildings, [])).toBe(landmark);
      if (landmark.kind !== 'arena' && !landmark.court && !landmark.interior) expect(nearbyLandmark(point, campus.buildings, [landmark.name])).not.toBe(landmark);
      else expect(nearbyLandmark(point, campus.buildings, [landmark.name])).toBe(landmark);
      expect(nearbyLandmark({ x: point.x, z: point.z + 3.1 }, [landmark], [])).toBeNull();
    });
  });
});

test('building landmarks are enterable while outdoor monuments remain outside', () => {
  const outdoor = new Set(['dragon', 'button', 'well', 'garden', 'dinosaur']);
  Object.values(campuses).forEach(campus => campus.buildings.forEach(building => {
    if (outdoor.has(building.kind)) expect(building.interior).toBeUndefined();
    else expect(building.interior || building.kind === 'arena' || building.court).toBeTruthy();
  }));
});

test('keeps the reduced campus bounds and landmark spacing consistent', () => {
  const [mario, arena] = campuses.drexel.buildings;
  const scale = 1.55 * 2 / 3;
  expect(Math.hypot(mario.x - arena.x, mario.z - arena.z)).toBeCloseTo(scale * Math.hypot(22 - 20, -20 + 36));
  expect(campusBounds.maxX - campusBounds.minX).toBeCloseTo(scale * 104);
  expect(campusBounds.maxZ - campusBounds.minZ).toBeCloseTo(scale * 96);
  expect(campusStart.z).toBeCloseTo(scale * 43);
});

test.each(Object.values(campuses))('all $name landmarks can be reached from the starting point', campus => {
  const buildings = campus.buildings;
  const scenery = campusScenery(campus);
  const obstacles = [...buildings, ...scenery.buildings, ...scenery.fountains];
  const coffeeShops = scenery.buildings.filter(building => building.interior === 'coffee');
  expect(coffeeShops).toHaveLength(3);
  expect(scenery.buildings.length).toBeGreaterThanOrEqual(3);
  expect(scenery.fountains.length).toBeGreaterThan(1);
  expect(scenery.trees.length).toBeGreaterThan(8);
  const queue = [[campusStart.x, campusStart.z]];
  const visited = new Set([`${campusStart.x},${campusStart.z}`]);
  const found = [];
  const visitedShops = [];
  for (let index = 0; index < queue.length; index++) {
    const [x, z] = queue[index];
    buildings.forEach(landmark => {
      const point = landmarkApproach(landmark);
      if (!found.includes(landmark.name) && Math.hypot(x - point.x, z - point.z) < 3) found.push(landmark.name);
    });
    coffeeShops.forEach(shop => {
      const point = landmarkApproach(shop);
      if (!visitedShops.includes(shop.name) && Math.hypot(x - point.x, z - point.z) < 3 &&
          !nearbyLandmark({ x, z }, buildings, [])) visitedShops.push(shop.name);
    });
    if (found.length === buildings.length && visitedShops.length === coffeeShops.length) break;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nextX = x + dx;
      const nextZ = z + dz;
      const key = `${nextX},${nextZ}`;
      if (nextX < campusBounds.minX || nextX > campusBounds.maxX || nextZ < campusBounds.minZ || nextZ > campusBounds.maxZ || visited.has(key)) continue;
      if (obstacles.some(b => Math.abs(nextX - b.x) < b.w / 2 + 0.6 && Math.abs(nextZ - b.z) < b.d / 2 + 0.6)) continue;
      visited.add(key);
      queue.push([nextX, nextZ]);
    }
  }
  expect(found).toHaveLength(buildings.length);
  expect(visitedShops).toHaveLength(coffeeShops.length);
});

test('skateboard grinds require landing on a bench and ramps launch at their lip', () => {
  const player = { ...makePlayer(), y: 1, velocityY: -1, jumps: 1 };
  const bench = { x: 0, z: 0, w: 4, d: 0.8, y: 0.8 };
  expect(applySkateTerrain(player, { x: -0.5, z: 0 }, [bench], [], true)).toBe('grinding');
  expect(player.y).toBe(0.8);
  expect(player.jumps).toBe(0);
  player.velocityY = 8;
  expect(applySkateTerrain(player, { x: -0.5, z: 0 }, [bench], [], true)).toBe('');
  const ramp = { x: 0, z: 0, w: 4, d: 6, h: 1.2 };
  Object.assign(player, { x: 0, z: -2.5, y: 1.05, velocityY: -0.2, jumps: 0 });
  expect(applySkateTerrain(player, { x: 0, z: -2.3 }, [], [ramp], true)).toBe('ramp');
  expect(player.velocityY).toBeGreaterThan(0);
  expect(player.jumps).toBe(1);
});

test('walking characters stand on ramps without being launched', () => {
  const ramp = { x: 0, z: 0, w: 4, d: 6, h: 1.2 };
  const player = { ...makePlayer(), z: 2.8 };
  for (let i = 0; i < 17; i++) {
    const previous = { x: player.x, z: player.z };
    advancePlayer(player, { forward: true }, [], 0.05);
    applyRampTerrain(player, previous, [ramp], true);
  }
  expect(player.y).toBeGreaterThan(1);
  expect(player.velocityY).toBe(0);
  expect(player.jumps).toBe(0);
  jump(player);
  const height = player.y;
  advancePlayer(player, {}, [], 0.05);
  applyRampTerrain(player, { x: player.x, z: player.z }, [ramp], false);
  expect(player.y).toBeGreaterThan(height);
});

test('walking characters can jump onto benches, stand, jump again, and walk off', () => {
  const bench = { x: 0, z: 0, w: 4, d: 0.8, y: 0.8 };
  const player = makePlayer();
  applyBenchTerrain(player, player.y, [bench]);
  expect(player.y).toBe(0);
  jump(player);
  for (let i = 0; i < 30; i++) {
    const previousY = player.y;
    advancePlayer(player, {}, [], 0.05);
    applyBenchTerrain(player, previousY, [bench]);
  }
  expect(player.y).toBe(bench.y);
  expect(player.jumps).toBe(0);
  jump(player);
  const previousY = player.y;
  advancePlayer(player, {}, [], 0.05);
  applyBenchTerrain(player, previousY, [bench]);
  expect(player.y).toBeGreaterThan(bench.y);
  for (let i = 0; i < 30; i++) {
    const height = player.y;
    advancePlayer(player, {}, [], 0.05);
    applyBenchTerrain(player, height, [bench]);
  }
  player.x = 3;
  advancePlayer(player, {}, [], 0.05);
  applyBenchTerrain(player, bench.y, [bench]);
  expect(player.y).toBeLessThan(bench.y);
});

test('aimed basketball shots score once, while shots facing away miss', () => {
  const aimed = createBasketballShot({ x: 0, y: 0, z: 0, heading: 0 });
  const opposite = createBasketballShot({ x: 0, y: 0, z: 0, heading: Math.PI });
  const missed = createBasketballShot({ x: 0, y: 0, z: 0, heading: Math.PI / 2 });
  const simulate = shot => {
    let scores = 0;
    for (let i = 0; i < 250; i++) {
      const result = advanceBasketballShot(shot, 0.02);
      if (result.scored) scores++;
      if (result.finished) break;
    }
    return scores;
  };
  expect(simulate(aimed)).toBe(1);
  expect(simulate(opposite)).toBe(1);
  expect(simulate(missed)).toBe(0);
});

test('a centered shot reaches the hoop at the original flight speed', () => {
  const shot = createBasketballShot({ x: 0, y: 0, z: 0, heading: 0 });
  let time = 0;
  let result;
  do {
    result = advanceBasketballShot(shot, 0.01);
    time += 0.01;
  } while (!result.scored && !result.finished && time < 2);
  expect(result.scored).toBe(true);
  expect(time).toBeGreaterThan(1.18);
  expect(time).toBeLessThan(1.26);
});

test('shots score and rebound at the enlarged court boundaries', () => {
  const targets = [{ x: 0, y: 3.05, z: -20 }, { x: 0, y: 3.05, z: 20 }];
  const shot = createBasketballShot({ x: 0, y: 0, z: 0, heading: 0 }, 0.5, targets);
  let result;
  for (let i = 0; i < 250; i++) {
    result = advanceBasketballShot(shot, 0.02, targets, 27.5);
    if (result.scored || result.finished) break;
  }
  expect(result.scored).toBe(true);
  const rebound = { x: 27.4, y: 2, z: 0, vx: 10, vy: 0, vz: 0, elapsed: 0, scored: false, bounces: 0 };
  advanceBasketballShot(rebound, 0.05, targets, 27.5);
  expect(rebound.vx).toBeLessThan(0);
});

test('three-point scoring follows the arc and corner lines', () => {
  const target = { x: 0, z: -20 };
  const scale = 4 / 3;
  expect(isThreePointShot(0, -9, target, scale)).toBe(false);
  expect(isThreePointShot(0, -8, target, scale)).toBe(true);
  expect(isThreePointShot(8 * scale, -20, target, scale)).toBe(false);
  expect(isThreePointShot(8 * scale + 0.1, -20, target, scale)).toBe(true);
});

test('shot power affects speed and the ball rebounds from walls and the floor', () => {
  const player = { x: 0, y: 0, z: 0, heading: 0 };
  const weak = createBasketballShot(player, 0);
  const strong = createBasketballShot(player, 1);
  expect(Math.hypot(strong.vx, strong.vz)).toBeGreaterThan(Math.hypot(weak.vx, weak.vz));
  const shot = { x: 20.4, y: 2, z: 0, vx: 10, vy: 0, vz: 0, elapsed: 0, scored: false, bounces: 0 };
  advanceBasketballShot(shot, 0.05);
  expect(shot.vx).toBeLessThan(0);
  shot.y = 0.25;
  shot.vy = -5;
  advanceBasketballShot(shot, 0.05);
  expect(shot.vy).toBeGreaterThan(0);
  expect(shot.bounces).toBe(1);
  shot.x = 0;
  shot.vx = 0;
  shot.z = -15.3;
  shot.vz = -4;
  shot.y = 4;
  shot.vy = 0;
  advanceBasketballShot(shot, 0.05);
  expect(shot.vz).toBeGreaterThan(0);
  shot.z = 16.2;
  shot.vz = -4;
  advanceBasketballShot(shot, 0.05);
  expect(shot.vz).toBeGreaterThan(0);
  shot.x = 3;
  shot.z = -15.3;
  shot.vz = -4;
  advanceBasketballShot(shot, 0.05);
  expect(shot.vz).toBe(-4);
  const actualShot = createBasketballShot({ x: 0, y: 0, z: -10, heading: 0 }, 0.8);
  for (let i = 0; i < 80 && actualShot.vz < 0; i++) advanceBasketballShot(actualShot, 0.02);
  expect(actualShot.vz).toBeGreaterThan(0);
  expect(actualShot.z).toBeGreaterThan(-15.75);
});

test('bookstore escalators carry players up on the left and down on the right', () => {
  const player = { ...makePlayer(), x: -11, z: 10 };
  const state = { level: 0, riding: 0 };
  advanceBookstoreEscalators(player, state, 0.05);
  player.x = -20;
  advanceBookstoreEscalators(player, state, 0.05);
  expect(player.x).toBeGreaterThanOrEqual(-12.2);
  for (let i = 0; i < 121; i++) advanceBookstoreEscalators(player, state, 0.05);
  expect(state.level).toBe(1);
  expect(player.y).toBeCloseTo(4.5);
  player.x = 11;
  for (let i = 0; i < 121; i++) advanceBookstoreEscalators(player, state, 0.05);
  expect(state.level).toBe(0);
  expect(player.y).toBeCloseTo(0);
});

test('shows the selected mascot, tapers dragon tails, and keeps the original kickflip direction', () => {
  const gradient = { addColorStop: jest.fn() };
  const context = {
    fillRect: jest.fn(), fillText: jest.fn(), beginPath: jest.fn(), moveTo: jest.fn(), lineTo: jest.fn(), stroke: jest.fn(),
    save: jest.fn(), restore: jest.fn(), translate: jest.fn(), scale: jest.fn(),
    createLinearGradient: () => gradient, createRadialGradient: () => gradient
  };
  const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  let nextFrame;
  const request = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { nextFrame = callback; return 1; });
  const cancel = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const renderer = {
    shadowMap: {}, setPixelRatio: jest.fn(), getPixelRatio: () => 1,
    setSize: jest.fn(), render: jest.fn(), dispose: jest.fn(),
    getRenderTarget: () => null, setRenderTarget: jest.fn()
  };
  const canvas = document.createElement('canvas');
  Object.defineProperties(canvas, {
    clientWidth: { value: 800 },
    clientHeight: { value: 400 }
  });
  canvas.width = 800;
  canvas.height = 400;
  const keys = { current: {} };
  const updates = [];
  const sound = jest.fn();
  const game = startCampusGame(renderer, canvas, campuses.drexel, keys, update => updates.push(update), sound);
  nextFrame(0);
  const scene = renderer.render.mock.calls[0][0];
  expect(renderer.render.mock.calls[0][1].aspect).toBe(2);
  let personHair;
  scene.traverse(object => {
    if (object.name === 'person-hair' && object.parent.children.some(child => child.material && child.material.color.getHex() === 0xfaf8f1)) personHair = object;
  });
  const eyeWhite = personHair.parent.children.find(child => child.material && child.material.color.getHex() === 0xfaf8f1);
  scene.updateMatrixWorld(true);
  expect(new Box3().setFromObject(personHair).min.y).toBeGreaterThan(new Box3().setFromObject(eyeWhite).max.y);
  const head = personHair.parent.children.find(child => child.isMesh && child.position.y === 2.3);
  const eyeParts = personHair.parent.children.filter(child => child.isMesh && child !== personHair && child !== head);
  const frontOfEyes = Math.min(...eyeParts.map(part => new Box3().setFromObject(part).min.z));
  expect(new Box3().setFromObject(head).min.z - frontOfEyes).toBeLessThan(0.04);
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 800 });
  const landmark = campuses.drexel.buildings[0];
  game.focus(landmark);
  nextFrame(1);
  game.focus(null);
  const camera = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
  camera.updateMatrixWorld();
  const point = new Vector3(landmark.x, landmark.h / 2, landmark.z).project(camera);
  expect(game.hoverLandmark((point.x + 1) * 400, (1 - point.y) * 400)).toBe(landmark);
  expect(scene.background.isCanvasTexture).toBe(true);
  expect(scene.children.filter(child => child.isGroup &&
    child.children.some(part => part.isGroup && part.position.y === 1.25)).length).toBeGreaterThan(10);
  expect(gradient.addColorStop).toHaveBeenCalledWith(1, 'rgba(255,255,255,0)');
  const statueTail = scene.children.find(object => object.geometry && object.geometry.type === 'ConeGeometry' && object.position.x === campuses.drexel.buildings[0].x - 2);
  expect(statueTail).toBeDefined();
  const markers = scene.children.filter(object => object.name === 'basketball-marker');
  expect(scene.children.filter(object => object.name === 'campus-building' || object.name === 'coffee-shop').length).toBeGreaterThanOrEqual(3);
  expect(scene.children.filter(object => object.name === 'coffee-shop')).toHaveLength(3);
  const coffeeMarker = scene.children.find(object => object.name === 'coffee-shop').getObjectByName('coffee-marker');
  expect(coffeeMarker.position.y).toBeGreaterThan(6);
  const initialCoffeeRotation = coffeeMarker.rotation.y;
  expect(scene.children.filter(object => object.name === 'fountain').length).toBeGreaterThan(1);
  expect(scene.children.find(object => object.name === 'tree-crowns').count).toBeGreaterThan(8);
  expect(scene.children.filter(object => object.name === 'squirrel')).toHaveLength(0);
  const birds = scene.children.filter(object => object.name === 'bird');
  expect(birds.length).toBeGreaterThan(1);
  const initialBirdZ = birds[0].position.z;
  const venues = campuses.drexel.buildings.filter(building => building.kind === 'arena' || building.court);
  expect(markers).toHaveLength(venues.length);
  markers.forEach((marker, index) => {
    expect(marker.position.x).toBe(venues[index].x);
    expect(marker.position.z).toBe(venues[index].z);
    expect(marker.position.y - 1.5).toBeGreaterThan(venues[index].h);
  });
  expect(markers[0].children.filter(child => child.geometry && child.geometry.type === 'TubeGeometry')).toHaveLength(2);
  const avatarTail = scene.getObjectByName('dragon-tail');
  expect(avatarTail).toBeDefined();
  const dragon = avatarTail.parent;
  const pivot = dragon.parent;
  const board = pivot.parent.children.find(child => child !== pivot);
  expect(avatarTail.children.filter(child => child.name === 'dragon-tail-spike').length).toBeGreaterThan(3);
  avatarTail.geometry.computeBoundingBox();
  expect(avatarTail.geometry.boundingBox.min.y).toBeGreaterThan(-0.02);
  expect(avatarTail.geometry.boundingBox.min.y).toBeLessThan(0.15);
  expect(avatarTail.geometry.boundingBox.max.z * avatarTail.scale.z).toBeGreaterThan(1.5);
  expect(avatarTail.geometry.boundingBox.max.z * avatarTail.scale.z).toBeLessThan(1.7);
  const firstSpike = avatarTail.children.find(child => child.name === 'dragon-tail-spike');
  expect(firstSpike.geometry.parameters.height * avatarTail.scale.y).toBeGreaterThan(0.25);
  expect(firstSpike.material.color.getHex()).toBe(0xe7d8ad);
  const headSpikes = dragon.getObjectsByProperty('name', 'dragon-head-spike');
  expect(headSpikes).toHaveLength(4);
  expect(headSpikes.every(spike => spike.position.x === 0 && spike.material.color.equals(firstSpike.material.color))).toBe(true);
  expect(headSpikes[0].position.z).toBeLessThan(headSpikes[headSpikes.length - 1].position.z);
  expect(headSpikes[0].position.z).toBeGreaterThan(-0.2);
  expect(headSpikes[0].rotation.x).toBeLessThan(0);
  expect(headSpikes[headSpikes.length - 1].rotation.x).toBeGreaterThan(0.5);
  const spikeBases = headSpikes.map(spike => spike.position.clone().sub(new Vector3(
    0, Math.cos(spike.rotation.x), Math.sin(spike.rotation.x)
  ).multiplyScalar(spike.geometry.parameters.height / 2)));
  spikeBases.slice(1).forEach((base, index) => {
    expect(base.distanceTo(spikeBases[index])).toBeGreaterThan(0.18);
  });
  expect(avatarTail.scale.x).toBeGreaterThan(avatarTail.scale.z);
  expect(avatarTail.position.y).toBeGreaterThan(0.3);
  expect(firstSpike.rotation.x).toBeGreaterThan(Math.PI / 6);
  expect(firstSpike.rotation.x).toBeLessThan(Math.PI / 3);
  expect(dragon.getObjectByName('character-upper-content').children.some(object => object.position.z === 0.4 && object.position.y === 1.5)).toBe(false);
  expect(dragon.getObjectByName('character-upper-content').children.some(object => Math.abs(object.position.x) === 0.54 && object.position.y === 1.75)).toBe(false);
  expect(dragon.visible).toBe(true);
  ['dragon', 'quaker', 'ram', 'panther', 'devil', 'robot'].forEach(id => {
    game.setMascot(id);
    const body = pivot.children.find(child => child.visible);
    expect(body.getObjectByName('character-upper-content').children.some(object => object.position.y === 1.5 &&
      [0.4, 0.29, -0.29].includes(object.position.z))).toBe(false);
  });
  game.setMascot('ram');
  expect(dragon.visible).toBe(false);
  expect(pivot.children.filter(child => child.visible)).toHaveLength(1);
  const ram = pivot.children.find(child => child.visible);
  const headPivot = ram.getObjectByName('character-head');
  const horns = headPivot.children[0].children.filter(child => child.geometry && child.geometry.type === 'TubeGeometry');
  expect(horns).toHaveLength(2);
  expect(horns[0].scale.x).toBe(-horns[1].scale.x);
  scene.updateMatrixWorld(true);
  const [leftHorn, rightHorn] = horns.map(horn => new Box3().setFromObject(horn));
  expect(leftHorn.min.x).toBeCloseTo(-rightHorn.max.x);
  expect(leftHorn.max.x).toBeCloseTo(-rightHorn.min.x);
  expect(leftHorn.min.y).toBeCloseTo(rightHorn.min.y);
  expect(leftHorn.max.y).toBeCloseTo(rightHorn.max.y);
  horns.forEach(horn => {
    horn.updateMatrix();
    const positions = horn.geometry.attributes.position;
    const ear = new Vector3(horn.scale.x * 0.34, 2.38, 0.07);
    for (let i = 0; i < positions.count; i++) {
      const point = new Vector3().fromBufferAttribute(positions, i).applyMatrix4(horn.matrix).sub(ear);
      expect(Math.hypot(point.x / 0.15, point.y / 0.1, point.z / 0.1)).toBeGreaterThan(1);
    }
  });
  expect(() => game.setMascot('unknown')).toThrow('Unknown mascot');
  game.setMascot('robot');
  expect(ram.visible).toBe(false);
  const robot = pivot.children.find(child => child.visible);
  const robotHead = robot.getObjectByName('character-head');
  expect(robotHead.children[0].children.some(child => child.geometry && child.geometry.type === 'BoxGeometry')).toBe(true);
  const jetpack = robot.getObjectByName('robot-jetpack');
  const flames = jetpack.children.find(child => child.name === 'robot-jet-flames');
  expect(flames.visible).toBe(false);
  expect(new Set(flames.children.map(flame => flame.position.x)).size).toBe(2);
  expect(new Set(flames.children.map(flame => flame.material.color.getHex()))).toEqual(new Set([0xff6a00, 0xffdf3e]));
  game.setMascot('ram');
  game.toggleSkate();
  game.jump();
  nextFrame(16);
  expect(coffeeMarker.rotation.y).not.toBe(initialCoffeeRotation);
  expect(birds[0].position.z).not.toBe(initialBirdZ);
  expect(markers[0].rotation.y).toBeGreaterThan(0);
  expect(markers[0].position.y).toBeGreaterThan(venues[0].h + 3.5);
  game.jump();
  nextFrame(32);
  expect(board.visible).toBe(true);
  expect(board.rotation.z).toBeGreaterThan(0);
  expect(updates[updates.length - 1].skatePoints).toBe(0);
  let time = 32;
  const advance = frames => {
    for (let i = 0; i < frames; i++) {
      time += 50;
      nextFrame(time);
    }
  };
  advance(60);
  expect(updates[updates.length - 1].skatePoints).toBe(100);
  expect(pivot.rotation.y).toBeCloseTo(Math.PI / 2);
  expect(pivot.rotation.y + headPivot.rotation.y).toBeCloseTo(0);
  game.setMascot('robot');
  game.jump();
  advance(5);
  keys.current.jetpack = true;
  game.jump();
  advance(10);
  const hoverHeight = pivot.parent.position.y;
  expect(board.rotation.z).toBe(0);
  expect(flames.visible).toBe(true);
  advance(40);
  expect(pivot.parent.position.y).toBeCloseTo(hoverHeight);
  expect(pivot.rotation.y + robotHead.rotation.y).toBeCloseTo(0);
  keys.current.jetpack = false;
  advance(50);
  expect(flames.visible).toBe(false);
  expect(updates[updates.length - 1].skatePoints).toBe(100);
  game.toggleSkate();
  advance(60);
  expect(pivot.rotation.y).toBeCloseTo(0);
  expect(robotHead.rotation.y).toBeCloseTo(0);
  game.jump();
  advance(5);
  expect(flames.visible).toBe(false);
  keys.current.jetpack = true;
  game.jump();
  advance(10);
  const walkingHoverHeight = pivot.parent.position.y;
  expect(pivot.rotation.x).toBeCloseTo(0);
  advance(40);
  expect(pivot.parent.position.y).toBeCloseTo(walkingHoverHeight);
  expect(flames.visible).toBe(true);
  keys.current.jetpack = false;
  advance(20);
  expect(pivot.parent.position.y).toBeLessThan(walkingHoverHeight);
  expect(flames.visible).toBe(false);
  game.setMascot('ram');
  advance(30);
  expect(pivot.parent.position.y).toBe(0);
  game.setMascot('robot');
  const outsideActors = scene.children.filter(child => child.name === 'campus-person');
  const outdoorSun = scene.children.find(child => child.isDirectionalLight);
  const outdoorObjects = [];
  [...outsideActors, ...birds, ...markers, coffeeMarker, outdoorSun, outdoorSun.target].forEach(root =>
    root.traverse(object => outdoorObjects.push(object)));
  const outsideState = outdoorObjects.map(object => ({
    object, position: object.position.clone(), rotation: object.quaternion.clone()
  }));
  const expectOutsideUnchanged = () => outsideState.forEach(({ object, position, rotation }) => {
    expect(object.position.equals(position)).toBe(true);
    expect(object.quaternion.equals(rotation)).toBe(true);
  });
  game.focus(campuses.drexel.buildings[1]);
  game.enterCourt();
  expect(updates[updates.length - 1].inCourt).toBe(true);
  advance(1);
  const court = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  expect(court.children.filter(child => child.name === 'three-point-line')).toHaveLength(6);
  expect(court.getObjectByName('court-wood-floor').material.map.isCanvasTexture).toBe(true);
  expect(court.children.find(child => child.name === 'court-paint').material.color.getHex()).toBe(0x07294d);
  expect(court.children.filter(child => child.name === 'basketball-backboard')).toHaveLength(2);
  expect(court.children.filter(child => child.name === 'basketball-rim')).toHaveLength(2);
  expect(court.children.filter(child => child.name === 'basketball-net')).toHaveLength(2);
  expect(court.children.filter(child => child.name === 'backboard-target')).toHaveLength(8);
  expect(court.children.filter(child => child.name === 'court-brick-wall').every(wall => wall.material.map)).toBe(true);
  const walls = court.children.filter(child => child.name === 'court-brick-wall');
  const wallUV = (wall, x, side) => {
    const positions = wall.geometry.attributes.position;
    const normals = wall.geometry.attributes.normal;
    const uvs = wall.geometry.attributes.uv;
    for (let i = 0; i < positions.count; i++) {
      if (normals.getZ(i) === -side && Math.abs(positions.getX(i) + wall.position.x - x) < 0.0001 &&
          Math.abs(positions.getY(i) + wall.position.y - 10) < 0.0001) return [uvs.getX(i), uvs.getY(i)];
    }
    return null;
  };
  [-1, 1].forEach(side => {
    const endWalls = walls.filter(wall => wall.position.z === side * 21);
    const lintel = endWalls.find(wall => wall.geometry.parameters.width === 2.6);
    [-1, 1].forEach(edge => {
      const x = side * 6 + edge * 1.3;
      const adjacent = endWalls.find(wall => wall !== lintel && wallUV(wall, x, side));
      const [u, v] = wallUV(lintel, x, side);
      const [neighborU, neighborV] = wallUV(adjacent, x, side);
      expect(u).toBeCloseTo(neighborU);
      expect(v).toBeCloseTo(neighborV);
    });
  });
  expect(new Set(court.children.filter(child => child.name === 'campus-window').map(child => child.userData.side)))
    .toEqual(new Set(['east', 'west']));
  const courtWindows = court.children.filter(child => child.name === 'campus-window');
  expect(courtWindows).toHaveLength(4);
  const glass = courtWindows.map(window => window.children.find(child => child.material && child.material.map));
  expect(new Set(glass.map(pane => pane.material.map)).size).toBe(1);
  glass.forEach(pane => {
    expect(pane.material.map.isCanvasTexture).toBe(true);
    expect(pane.material.transparent).toBe(false);
    expect(pane.geometry.parameters.width).toBeCloseTo(5.6);
    expect(pane.geometry.parameters.height).toBeCloseTo(3.35);
  });
  expect(courtWindows.every(window => window.position.y < 7)).toBe(true);
  expect(court.getObjectByName('court-daylight').intensity).toBeGreaterThan(0);
  expect(court.children.filter(child => child.name === 'court-sunlight')).toHaveLength(2);
  const courtBalls = court.children.filter(child => child.name === 'basketball');
  expect(courtBalls).toHaveLength(11);
  courtBalls.forEach(ball => expect(ball.children.filter(child => child.geometry && child.geometry.type === 'TubeGeometry')).toHaveLength(2));
  const courtPeople = court.children.filter(child => child.name === 'court-person');
  const spectators = courtPeople.filter(child => child.userData.role === 'seated');
  expect(courtPeople.filter(child => child.userData.role === 'playing')).toHaveLength(3);
  expect(spectators).toHaveLength(5);
  expect(new Set(spectators.map(person => `${person.position.x},${person.position.z}`)).size).toBe(5);
  expect(new Set(spectators.map(person => person.position.y)).size).toBeGreaterThan(1);
  const doors = court.children.filter(child => child.name === 'court-door');
  expect(doors).toHaveLength(2);
  expect(doors.every(door => door.position.x * door.position.z > 0)).toBe(true);
  doors.forEach(door => {
    expect(door.children.filter(child => child.name === 'court-door-leaf')).toHaveLength(2);
    expect(door.getObjectsByProperty('name', 'court-door-window')).toHaveLength(2);
    expect(door.getObjectsByProperty('name', 'court-door-handle')).toHaveLength(2);
    expect(door.children.some(child => child.material && child.material.color.getHex() === 0x4ea76a)).toBe(false);
    expect(new Box3().setFromObject(door).getSize(new Vector3()).y).toBeLessThan(4);
  });
  const playing = courtPeople.filter(child => child.userData.role === 'playing');
  expect(Math.max(...playing.map(person => person.position.x)) - Math.min(...playing.map(person => person.position.x))).toBeGreaterThan(12);
  expect(Math.max(...playing.map(person => person.position.z)) - Math.min(...playing.map(person => person.position.z))).toBeGreaterThan(10);
  spectators.forEach(spectator => {
    const facing = new Vector3(0, 0, -1).applyQuaternion(spectator.quaternion);
    expect(facing.x * spectator.position.x).toBeLessThan(0);
    const body = spectator.children[0].children[0];
    const legs = body.children.filter(child => child.isGroup && child.position.y === 0.95);
    expect(legs).toHaveLength(2);
    legs.forEach(leg => expect(leg.rotation.x).toBeCloseTo(Math.PI / 2));
  });
  const bumped = courtPeople.find(child => child.userData.role === 'playing');
  const originalPosition = bumped.position.clone();
  bumped.position.set(pivot.parent.position.x, 0, pivot.parent.position.z - 0.4);
  advance(1);
  expect(bumped.position.distanceTo(pivot.parent.position)).toBeGreaterThanOrEqual(1.09);
  bumped.position.copy(originalPosition);
  sound.mockClear();
  game.shoot();
  expect(sound).toHaveBeenCalledWith('shot');
  for (let i = 0; i < 45; i++) {
    advance(1);
    const shot = court.getObjectByName('basketball-shot');
    if (shot) {
      const camera = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
      camera.updateMatrixWorld();
      expect(shot.position.clone().project(camera).y).toBeLessThan(0.9);
    }
  }
  expect(updates[updates.length - 1].score).toBe(3);
  expect(sound).toHaveBeenCalledWith('swish');
  expect(court.children.find(child => child.name === 'basketball-rim' && child.position.z < 0).material.emissive.getHex()).toBe(0x138c36);
  advance(95);
  expect(court.children.find(child => child.name === 'basketball-rim' && child.position.z < 0).material.emissive.getHex()).toBe(0);
  game.shoot();
  advance(140);
  expect(updates[updates.length - 1].score).toBe(6);
  game.startChargingShot();
  advance(15);
  expect(updates[updates.length - 1].shotPower).toBeGreaterThan(0.4);
  expect(updates[updates.length - 1].shotPower).toBeLessThan(0.6);
  expect(updates[updates.length - 1].shotMeter).toEqual(expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
  expect(courtBalls[0].position.y).toBeCloseTo(pivot.parent.position.y + 2.35);
  const activeRobot = pivot.children.find(child => child.visible);
  const arms = activeRobot.getObjectByName('character-upper-content').children.filter(child =>
    child.isGroup && Math.abs(child.position.x) === 0.52 && child.position.y === 1.85);
  expect(arms).toHaveLength(2);
  arms.forEach(arm => expect(arm.rotation.x).toBeCloseTo(2.3));
  advance(18);
  expect(updates[updates.length - 1].shotPower).toBe(1);
  game.releaseShot();
  expect(updates[updates.length - 1].shotPower).toBeNull();
  game.startChargingShot();
  advance(1);
  game.releaseShot();
  expect(court.children.filter(child => child.name === 'basketball-shot')).toHaveLength(2);
  advance(1);
  expect(arms[0].rotation.x).toBe(0);
  advance(130);
  const scoreAfterShots = updates[updates.length - 1].score;
  const rim = court.children.find(child => child.name === 'basketball-rim' && child.position.z < 0);
  let npcFlashes = 0;
  sound.mockClear();
  let wasLit = false;
  const crowdRoles = new Set();
  for (let i = 0; i < 700; i++) {
    advance(1);
    courtPeople.forEach(person => crowdRoles.add(person.userData.role));
    const lit = rim.material.emissive.getHex() === 0x138c36;
    if (lit && !wasLit) npcFlashes++;
    wasLit = lit;
  }
  expect(npcFlashes).toBeGreaterThan(0);
  expect(sound).toHaveBeenCalledWith('swish');
  expect(npcFlashes).toBeLessThan(6);
  expect(crowdRoles.has('entering')).toBe(true);
  expect(crowdRoles.has('leaving')).toBe(true);
  expectOutsideUnchanged();
  expect(updates[updates.length - 1].score).toBe(scoreAfterShots);
  game.rotate(0, 0);
  keys.current.back = true;
  advance(38);
  expect(updates[updates.length - 1].inCourt).toBe(true);
  expect(renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1].position.distanceTo(pivot.parent.position)).toBeGreaterThan(4);
  advance(22);
  expect(updates[updates.length - 1].inCourt).toBe(true);
  game.exitCourt();
  expect(updates[updates.length - 1].inCourt).toBe(false);
  expect(updates[updates.length - 1].x).toBeCloseTo(campusStart.x);
  expect(updates[updates.length - 1].z).toBeCloseTo(campusStart.z);
  keys.current.back = false;
  const frozenMarkerRotation = markers[0].rotation.y;
  advance(1);
  expect(markers[0].rotation.y - frozenMarkerRotation).toBeCloseTo(0.05);
  const scoreBeforePennCourt = updates[updates.length - 1].score;
  game.focus(campuses.drexel.buildings.find(building => building.courtTheme === 'penn'));
  game.enterCourt();
  advance(1);
  const pennCourt = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  expect(pennCourt).not.toBe(court);
  expect(pennCourt.children.find(child => child.name === 'court-paint').material.color.getHex()).toBe(0x011f5b);
  expect(updates[updates.length - 1].score).toBe(scoreBeforePennCourt);
  game.exitCourt();
  game.focus(campuses.drexel.buildings.find(building => building.courtTheme === 'drexel'));
  game.enterCourt();
  advance(1);
  expect(renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0]).toBe(court);
  game.exitCourt();
  game.focus(campuses.drexel.buildings.find(building => building.interior === 'library'));
  const markerBeforeLibrary = markers[0].rotation.y;
  game.enterLibrary();
  advance(1);
  expect(markers[0].rotation.y).toBe(markerBeforeLibrary);
  const library = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  expect(new Set(library.children.filter(child => child.name === 'campus-window').map(child => child.userData.side)))
    .toEqual(new Set(['north', 'south', 'east', 'west']));
  const readers = library.children.filter(child => child.name === 'library-reader');
  expect(readers).toHaveLength(4);
  readers.forEach(reader => {
    const body = reader.children[0].children[0];
    const arms = body.children.filter(child => child.isGroup && Math.abs(child.position.x) === 0.52);
    expect(arms).toHaveLength(2);
    arms.forEach(arm => expect(arm.rotation.x).toBeGreaterThan(0));
  });
  game.exitLibrary();
  game.focus(campuses.drexel.buildings.find(building => building.interior === 'bookstore'));
  game.enterBookstore();
  advance(1);
  const bookstore = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  expect(bookstore.children.filter(child => child.name === 'bookstore-shopper')).toHaveLength(9);
  expect(new Set(bookstore.children.filter(child => child.name === 'campus-window').map(child => child.userData.side)))
    .toEqual(new Set(['north', 'south', 'east', 'west']));
  expect(bookstore.getObjectByName('bookstore-upper-floor')).toBeDefined();
  expect(bookstore.children.filter(child => child.name === 'escalator-up-step')).toHaveLength(18);
  expect(bookstore.children.filter(child => child.name === 'escalator-down-step')).toHaveLength(18);
  expect(context.fillText).not.toHaveBeenCalledWith('STARBUCKS', 256, 64);
  expect(bookstore.children.filter(child => child.name === 'escalator-rail')).toHaveLength(4);
  bookstore.children.filter(child => child.name === 'escalator-rail').forEach(rail => expect(rail.rotation.x).toBeGreaterThan(0));
  expect(renderer.setRenderTarget).not.toHaveBeenCalled();
  game.exitLibrary();
  expect(updates[updates.length - 1].z).toBeCloseTo(campusStart.z);
  expect(library.children.filter(child => child.name === 'interior-plant').length).toBeGreaterThan(0);
  expect(bookstore.children.filter(child => child.name === 'interior-plant').length).toBeGreaterThan(0);
  expect(court.children.filter(child => child.name === 'interior-plant')).toHaveLength(0);
  game.getCoffee();
  expect(updates[updates.length - 1].hasCoffee).toBe(false);
  game.setMascot('panther');
  game.focus(campusScenery(campuses.drexel).buildings.find(building => building.interior === 'coffee'));
  const outdoorPeople = scene.children.filter(child => child.name === 'campus-person');
  game.enterCoffeeShop();
  expect(outdoorPeople.every(person => person.visible)).toBe(true);
  advance(1);
  const coffeeShop = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  const coffeeCamera = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
  expect(coffeeCamera.position.distanceTo(pivot.parent.position)).toBeGreaterThan(4);
  coffeeShop.updateMatrixWorld(true);
  const panther = pivot.children.find(child => child.visible);
  const avatarBounds = new Box3().setFromObject(panther);
  expect(avatarBounds.max.y - avatarBounds.min.y).toBeGreaterThan(2);
  expect(avatarBounds.min.y).toBeGreaterThan(-0.2);
  coffeeCamera.updateMatrixWorld(true);
  const avatarCenter = avatarBounds.getCenter(new Vector3()).project(coffeeCamera);
  expect(Math.abs(avatarCenter.x)).toBeLessThan(0.5);
  expect(Math.abs(avatarCenter.y)).toBeLessThan(0.5);
  expect(coffeeShop.getObjectByName('coffee-barista')).toBeDefined();
  expect(coffeeShop.children.filter(child => child.name === 'coffee-patron')).toHaveLength(4);
  expect(coffeeShop.children.filter(child => child.name === 'coffee-patron-seated')).toHaveLength(2);
  expect(coffeeShop.getObjectByName('coffee-machine')).toBeDefined();
  const coffeeShelf = coffeeShop.getObjectByName('coffee-shelf');
  expect(coffeeShelf.children.filter(child => child.name === 'coffee-bag').length).toBeGreaterThan(0);
  expect(coffeeShelf.children.filter(child => child.name === 'coffee-cup').length).toBeGreaterThan(0);
  expect(coffeeShop.children.filter(child => child.name === 'interior-plant').length).toBeGreaterThan(0);
  expect(new Set(coffeeShop.children.filter(child => child.name === 'campus-window').map(child => child.userData.side)))
    .toEqual(new Set(['north', 'south', 'east', 'west']));
  expect(coffeeShop.children.filter(child => child.name === 'campus-window')).toHaveLength(4);
  expect(updates[updates.length - 1]).toMatchObject({ inCoffeeShop: true, coffeeAvailable: false, hasCoffee: false });
  game.getCoffee();
  expect(updates[updates.length - 1].hasCoffee).toBe(false);
  game.rotate(0, 0);
  keys.current.back = true;
  advance(15);
  keys.current.back = false;
  expect(coffeeCamera.position.distanceTo(pivot.parent.position)).toBeGreaterThan(4);
  game.exitLibrary();
  game.focus(campusScenery(campuses.drexel).buildings.find(building => building.interior === 'coffee'));
  game.enterCoffeeShop();
  advance(1);
  keys.current.forward = true;
  advance(90);
  keys.current.forward = false;
  expect(updates[updates.length - 1].coffeeAvailable).toBe(true);
  game.getCoffee();
  advance(1);
  expect(updates[updates.length - 1].hasCoffee).toBe(true);
  expect(panther.getObjectByName('held-coffee').visible).toBe(true);
  game.setMascot('ram');
  advance(1);
  expect(ram.getObjectByName('held-coffee').visible).toBe(true);
  game.exitLibrary();
  expect(updates[updates.length - 1]).toMatchObject({ inCoffeeShop: false, inLibrary: false, hasCoffee: true });
  game.drinkCoffee();
  expect(updates[updates.length - 1].drinking).toBe(true);
  advance(25);
  expect(updates[updates.length - 1]).toMatchObject({ hasCoffee: false, drinking: false });
  expect(ram.getObjectByName('held-coffee').visible).toBe(false);
  game.focus(campuses.pitt.buildings.find(building => building.name === 'William Pitt Union'));
  game.enterBuilding();
  advance(1);
  const genericInterior = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  expect(genericInterior.children.filter(child => child.name === 'building-visitor').length).toBeGreaterThan(0);
  expect(genericInterior.getObjectByName('museum-t-rex')).toBeUndefined();
  expect(genericInterior.children.filter(child => child.name === 'campus-window')).toHaveLength(4);
  expect(new Set(genericInterior.children.filter(child => child.name === 'campus-window').map(child => child.userData.side)))
    .toEqual(new Set(['north', 'south', 'east', 'west']));
  expect(updates[updates.length - 1].inLibrary).toBe(true);
  game.exitLibrary();
  expect(updates[updates.length - 1].inLibrary).toBe(false);
  const museum = campuses.pitt.buildings.find(building => building.name === 'Carnegie Museum of Natural History');
  game.focus(museum);
  game.enterBuilding();
  advance(1);
  const museumScene = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  expect(museumScene).not.toBe(genericInterior);
  expect(museumScene.getObjectByName('museum-t-rex')).toBeDefined();
  expect(museumScene.getObjectByName('museum-bear')).toBeDefined();
  expect(museumScene.children.filter(child => child.name === 'campus-window')).toHaveLength(4);
  expect(updates[updates.length - 1].inLibrary).toBe(true);
  game.exitLibrary();
  game.focus(museum);
  game.enterBuilding();
  advance(1);
  expect(renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0]).toBe(museumScene);
  game.exitLibrary();
  expect(updates[updates.length - 1].inLibrary).toBe(false);
  game.dispose();
  expect(renderer.dispose).toHaveBeenCalled();
  getContext.mockRestore();
  request.mockRestore();
  cancel.mockRestore();
});

test.each([
  ['drexel', 0x07294d],
  ['unc', 0x4b9cd3],
  ['pitt', 0x003594],
  ['duke', 0x003087]
])('uses the %s venue court colors', (campusId, paint) => {
  const gradient = { addColorStop: jest.fn() };
  const context = {
    fillRect: jest.fn(), fillText: jest.fn(), beginPath: jest.fn(), moveTo: jest.fn(), lineTo: jest.fn(), stroke: jest.fn(),
    save: jest.fn(), restore: jest.fn(), translate: jest.fn(), scale: jest.fn(),
    createLinearGradient: () => gradient, createRadialGradient: () => gradient
  };
  const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  let nextFrame;
  const request = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { nextFrame = callback; return 1; });
  const cancel = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const renderer = {
    shadowMap: {}, setPixelRatio: jest.fn(), getPixelRatio: () => 1,
    setSize: jest.fn(), render: jest.fn(), dispose: jest.fn(),
    getRenderTarget: () => null, setRenderTarget: jest.fn()
  };
  const campus = campuses[campusId];
  const sound = jest.fn();
  const keys = { current: {} };
  const updates = [];
  const game = startCampusGame(renderer, document.createElement('canvas'), campus, keys, update => updates.push(update), sound);
  game.focus(campus.buildings.find(building => building.courtTheme === campusId));
  game.enterCourt(true);
  nextFrame(0);
  const court = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  const people = court.children.filter(child => child.name === 'court-person' && child.visible);
  const faces = people.map(person => person.getObjectByName('person-hair').parent);
  const skinColors = faces.map(face => face.children.find(child => child.isMesh && child.position.y === 2.3).material.color.getHex());
  const brightness = skinColors.map(color =>
    ((color >> 16) & 255) * 0.299 + ((color >> 8) & 255) * 0.587 + (color & 255) * 0.114);
  const hairColors = people.map(person => person.getObjectByName('person-hair').material.color.getHex());
  expect(new Set(skinColors).size).toBeGreaterThanOrEqual(7);
  expect(Math.min(...brightness)).toBeGreaterThan(65);
  expect(Math.max(...brightness)).toBeLessThan(195);
  expect(new Set(hairColors).size).toBeGreaterThanOrEqual(4);
  expect(court.children.filter(child => child.name === 'court-person').some(person =>
    person.getObjectByName('person-hair').parent.children.some(child => child.isMesh && child.position.y === 2.12))).toBe(false);
  expect(court.getObjectByName('jordan-jersey')).toBeUndefined();
  faces.forEach(face => {
    const hair = face.getObjectByName('person-hair');
    const head = face.children.find(child => child.isMesh && child.position.y === 2.3);
    const headTop = head.position.y + head.scale.y;
    const hairTop = hair.position.y + hair.geometry.parameters.radius * hair.scale.y;
    expect(hairTop).toBeGreaterThan(headTop);
    [0, 0.25, 0.5, 0.75].forEach(fraction => {
      const y = hair.position.y + (headTop - hair.position.y) * fraction;
      const headRadius = head.scale.x * Math.sqrt(1 - ((y - head.position.y) / head.scale.y) ** 2);
      const hairRadius = hair.geometry.parameters.radius * hair.scale.x *
        Math.sqrt(1 - ((y - hair.position.y) / (hair.geometry.parameters.radius * hair.scale.y)) ** 2);
      expect(hairRadius).toBeGreaterThan(headRadius);
    });
  });
  const camera = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
  const initialHeight = camera.position.y;
  game.rotate(0, -1000);
  nextFrame(50);
  expect(camera.position.y).toBeCloseTo(initialHeight);
  game.toggleSkate();
  nextFrame(100);
  const skateboard = court.getObjectByName('skateboard');
  expect(skateboard.visible).toBe(true);
  expect(updates[updates.length - 1].skating).toBe(true);
  const avatar = skateboard.parent;
  const avatarPivot = avatar.children.find(child => child !== skateboard);
  const mascot = avatarPivot.children.find(child => child.visible);
  const upperBody = mascot.getObjectByName('character-upper');
  const head = mascot.getObjectByName('character-head');
  const arms = mascot.getObjectByName('character-upper-content').children.filter(child =>
    child.isGroup && Math.abs(child.position.x) === 0.52 && child.position.y === 1.85);
  const legs = mascot.children.filter(child => child.isGroup && Math.abs(child.position.x) === 0.21 && child.position.y === 0.95);
  const ball = court.children.find(child => child.name === 'basketball');
  expect(ball.visible).toBe(false);
  expect(arms[1].rotation.x).toBe(0);
  const startZ = skateboard.parent.position.z;
  keys.current.forward = true;
  nextFrame(150);
  keys.current.forward = false;
  expect(startZ - skateboard.parent.position.z).toBeCloseTo(0.5);
  game.shoot();
  game.startChargingShot();
  game.releaseShot();
  expect(sound).not.toHaveBeenCalledWith('shot');
  expect(court.getObjectByName('basketball-shot')).toBeUndefined();
  const initialHeadAngle = avatarPivot.rotation.y + head.rotation.y;
  game.jump();
  nextFrame(200);
  expect(skateboard.rotation.z).toBe(0);
  expect(upperBody.rotation.x).toBe(0);
  expect(head.rotation.x).toBe(0);
  legs.forEach(leg => expect(leg.rotation.x).toBe(0));
  arms.forEach(arm => expect(arm.rotation.x).toBe(0));
  game.jump();
  nextFrame(250);
  expect(skateboard.rotation.z).toBeGreaterThan(0);
  expect(avatarPivot.rotation.y + head.rotation.y).toBeGreaterThan(initialHeadAngle);
  expect(avatarPivot.rotation.y + head.rotation.y).toBeCloseTo(Math.PI / 2);
  expect(avatarPivot.rotation.x).toBe(0);
  expect(upperBody.rotation.x).toBeCloseTo(-Math.PI / 6);
  expect(head.rotation.x).toBeCloseTo(-Math.PI / 12);
  avatar.updateMatrixWorld(true);
  const lean = upperBody.localToWorld(new Vector3(0, 1, 0)).sub(upperBody.getWorldPosition(new Vector3()));
  const faceDirection = head.getWorldDirection(new Vector3()).negate();
  expect(faceDirection.y).toBeLessThan(-0.5);
  faceDirection.y = 0;
  faceDirection.normalize();
  expect(lean.dot(faceDirection)).toBeCloseTo(0.5);
  expect(-Math.sin(avatar.rotation.y) * lean.x - Math.cos(avatar.rotation.y) * lean.z).toBeCloseTo(0);
  legs.forEach(leg => {
    expect(leg.rotation.x).toBeCloseTo(Math.PI / 6);
    expect(leg.rotation.z).toBe(0);
    expect(new Vector3(0, -1, 0).transformDirection(leg.matrixWorld).dot(faceDirection)).toBeCloseTo(0.5);
  });
  arms.forEach(arm => {
    expect(arm.rotation.x).toBeCloseTo(Math.PI / 3);
    const direction = new Vector3(0, -1, 0).transformDirection(arm.matrixWorld);
    expect(direction.dot(faceDirection)).toBeCloseTo(0.5);
    expect(direction.y).toBeCloseTo(-Math.cos(Math.PI / 6));
  });
  game.jump();
  expect(sound.mock.calls.filter(([event]) => event === 'flip')).toHaveLength(0);
  game.toggleSkate();
  nextFrame(300);
  expect(skateboard.visible).toBe(false);
  expect(ball.visible).toBe(true);
  expect(updates[updates.length - 1].skating).toBe(false);
  expect(upperBody.rotation.x).toBe(0);
  expect(head.rotation.x).toBe(0);
  game.startChargingShot();
  nextFrame(350);
  arms.forEach(arm => expect(arm.rotation.x).toBeCloseTo(2.3));
  game.releaseShot();
  expect(sound).toHaveBeenCalledWith('shot');
  nextFrame(400);
  expect(arms[0].rotation.x).toBe(0);
  for (let i = 9; i < 60; i++) nextFrame(i * 50);
  game.setMascot('robot');
  game.toggleSkate();
  keys.current.jetpack = true;
  game.jump();
  game.jump();
  nextFrame(3000);
  expect(sound).toHaveBeenCalledWith('jetpack', true);
  const robot = avatarPivot.children.find(child => child.visible);
  expect(robot.getObjectByName('character-upper').rotation.x).toBe(0);
  expect(robot.getObjectByName('character-head').rotation.x).toBe(0);
  expect(skateboard.rotation.z).toBe(0);
  keys.current.jetpack = false;
  nextFrame(3050);
  expect(sound).toHaveBeenLastCalledWith('jetpack', false);
  game.toggleSkate();
  for (let time = 3100; time <= 5500; time += 50) nextFrame(time);
  game.setMascot('dragon');
  game.toggleSkate();
  let time = 5500;
  const advance = frames => {
    for (let i = 0; i < frames; i++) {
      time += 50;
      nextFrame(time);
    }
  };
  keys.current.forward = true;
  advance(24);
  keys.current.forward = false;
  game.toggleSkate();
  game.rotate(Math.PI / (2 * 0.006), 0);
  advance(30);
  game.toggleSkate();
  keys.current.forward = true;
  advance(27);
  expect(avatar.position.x).toBeGreaterThan(12);
  expect(avatar.position.x).toBeLessThan(14);
  advance(13);
  expect(avatar.position.x).toBeGreaterThan(19.5);
  expect(avatar.position.x).toBeLessThan(20.2);
  game.jump();
  for (let i = 0; i < 8 && avatar.position.x < 20.5; i++) advance(1);
  keys.current.forward = false;
  game.toggleSkate();
  game.toggleSkate();
  advance(30);
  expect(avatar.position.x).toBeGreaterThan(20.2);
  expect(avatar.position.x).toBeLessThan(21.94);
  expect(avatar.position.y).toBeCloseTo(0.6);
  game.jump();
  advance(1);
  expect(avatar.position.y).toBeGreaterThan(0.6);
  expect(court.children.find(child => child.name === 'court-paint').material.color.getHex()).toBe(paint);
  expect(court.children.find(child => child.name === 'court-wordmark')).toBeUndefined();
  expect(court.children.filter(child => child.name === 'interior-plant')).toHaveLength(0);
  expect(new Set(court.children.filter(child => child.name === 'campus-window').map(child => child.userData.side)))
    .toEqual(new Set(['east', 'west']));
  expect(court.children.some(child => child.geometry && child.geometry.type === 'BoxGeometry' &&
    child.geometry.parameters.width === 56 && child.geometry.parameters.height === 0.2 && child.position.y === -0.15)).toBe(true);
  game.exitCourt();
  advance(1);
  expect(renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0]).toBe(court);
  game.dispose();
  getContext.mockRestore();
  request.mockRestore();
  cancel.mockRestore();
});

test('bench slide follows the approach direction or chooses the nearest end from the side', () => {
  const bench = { z: 7, d: 8 };
  expect(benchSlideEnd(bench, 5, Math.PI / 4 * 3)).toBe(11);
  expect(benchSlideEnd(bench, 9, Math.PI / 4)).toBe(3);
  expect(benchSlideEnd(bench, 5, Math.PI / 2 + 0.01)).toBe(11);
  expect(benchSlideEnd(bench, 5, Math.PI / 2)).toBe(3);
  expect(benchSlideEnd(bench, 9, -Math.PI / 2)).toBe(11);
});

test.each([[-1, false], [1, false], [-1, true], [1, true]])(
  'bench slides face left when approached from side %s, positive direction %s', (side, positiveDirection) => {
  const gradient = { addColorStop: jest.fn() };
  const context = {
    fillRect: jest.fn(), fillText: jest.fn(), beginPath: jest.fn(), moveTo: jest.fn(), lineTo: jest.fn(), stroke: jest.fn(),
    save: jest.fn(), restore: jest.fn(), translate: jest.fn(), scale: jest.fn(),
    createLinearGradient: () => gradient, createRadialGradient: () => gradient
  };
  const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  let nextFrame;
  const request = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { nextFrame = callback; return 1; });
  const cancel = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const renderer = {
    shadowMap: {}, setPixelRatio: jest.fn(), getPixelRatio: () => 1,
    setSize: jest.fn(), render: jest.fn(), dispose: jest.fn(),
    getRenderTarget: () => null, setRenderTarget: jest.fn()
  };
  const keys = { current: {} };
  const sound = jest.fn();
  const game = startCampusGame(renderer, document.createElement('canvas'), campuses.drexel, keys, () => {}, sound);
  game.focus(campuses.drexel.buildings.find(building => building.courtTheme === 'drexel'));
  game.enterCourt(true);
  game.toggleSkate();
  nextFrame(0);
  const court = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  const benches = court.children.filter(child => child.name === 'skate-bench');
  const fullWalls = court.children.filter(child =>
    child.name === 'court-brick-wall' && child.geometry.parameters.height === 10);
  expect(fullWalls).toHaveLength(6);
  expect(court.background.isColor).toBe(true);
  expect(benches).toHaveLength(4);
  benches.forEach(bench => {
    expect(Math.abs(bench.position.x) + 0.4).toBeLessThan(20.2);
    expect(Math.sin(bench.rotation.y)).toBe(Math.sign(bench.position.x));
    expect(bench.children[0].geometry.parameters.width).toBe(8);
  });
  expect(court.getObjectByName('skate-area-floor')).toBeUndefined();
  const skateboard = court.getObjectByName('skateboard');
  const avatar = skateboard.parent;
  const pivot = avatar.children.find(child => child !== skateboard);
  const mascot = pivot.children.find(child => child.visible);
  const upperBody = mascot.getObjectByName('character-upper');
  const head = mascot.getObjectByName('character-head');
  const arms = mascot.getObjectByName('character-upper-content').children.filter(child =>
    child.isGroup && Math.abs(child.position.x) === 0.52 && child.position.y === 1.85);
  const legs = mascot.children.filter(child => child.isGroup && Math.abs(child.position.x) === 0.21 && child.position.y === 0.95);
  let time = 0;
  const advance = frames => {
    for (let i = 0; i < frames; i++) nextFrame(time += 50);
  };
  game.rotate(side * Math.PI / (2 * 0.006), 0);
  advance(30);
  keys.current.forward = true;
  advance(40);
  expect(avatar.position.x).toBeCloseTo(side * 14);
  if (positiveDirection) {
    const turn = side < 0 ? 'left' : 'right';
    keys.current[turn] = true;
    advance(1);
    keys.current[turn] = false;
  }
  keys.current.forward = false;
  game.jump();
  for (let i = 0; i < 25 && upperBody.rotation.y === 0; i++) advance(1);
  expect(avatar.position.x).toBeCloseTo(side * 11 * 4 / 3);
  expect(avatar.position.y).toBeCloseTo(0.8);
  expect(sound.mock.calls.filter(([event]) => event === 'grind')).toEqual([['grind', true]]);
  expect(Math.abs(Math.sin(avatar.rotation.y + skateboard.rotation.y))).toBeCloseTo(1);
  expect(skateboard.rotation.y).toBe(0);
  expect(upperBody.rotation.x).toBe(0);
  expect(upperBody.rotation.y).toBeCloseTo(-Math.PI / 2);
  expect(head.rotation.x).toBe(0);
  avatar.updateMatrixWorld(true);
  const faceDirection = head.getWorldDirection(new Vector3()).negate();
  faceDirection.y = 0;
  faceDirection.normalize();
  expect(faceDirection.x).toBeCloseTo(0);
  expect(faceDirection.z).toBeCloseTo(positiveDirection ? 1 : -1);
  const torsoDirection = upperBody.getWorldDirection(new Vector3()).negate();
  expect(torsoDirection.x).toBeCloseTo(positiveDirection ? 1 : -1);
  expect(torsoDirection.z).toBeCloseTo(0);
  arms.forEach(arm => {
    const direction = new Vector3(0, -1, 0).transformDirection(arm.matrixWorld);
    expect(direction.dot(faceDirection)).toBeCloseTo(0);
    expect(direction.y).toBeCloseTo(-1);
  });
  legs.forEach(leg => expect(leg.rotation.x).toBe(0));
  const landingZ = avatar.position.z;
  advance(2);
  if (positiveDirection) expect(avatar.position.z).toBeGreaterThan(landingZ);
  else expect(avatar.position.z).toBeLessThan(landingZ);
  for (let i = 0; i < 25 && upperBody.rotation.y !== 0; i++) advance(1);
  const slideEnd = 8 * 4 / 3 + (positiveDirection ? 4 : -4);
  expect((avatar.position.z - slideEnd) * (positiveDirection ? 1 : -1)).toBeGreaterThan(0);
  expect(Math.abs(avatar.position.z - slideEnd)).toBeLessThan(0.35);
  expect(skateboard.rotation.y).toBe(0);
  expect(avatar.position.y).toBeLessThan(0.8);
  expect(sound.mock.calls.filter(([event]) => event === 'grind')).toEqual([['grind', true], ['grind', false]]);
  expect(upperBody.rotation.x).toBe(0);
  expect(upperBody.rotation.y).toBe(0);
  expect(head.rotation.x).toBe(0);
  game.dispose();
  getContext.mockRestore();
  request.mockRestore();
  cancel.mockRestore();
});

test('held skate steering keeps turning and the camera follows', () => {
  const gradient = { addColorStop: jest.fn() };
  const context = {
    fillRect: jest.fn(), fillText: jest.fn(), beginPath: jest.fn(), moveTo: jest.fn(), lineTo: jest.fn(), stroke: jest.fn(),
    save: jest.fn(), restore: jest.fn(), translate: jest.fn(), scale: jest.fn(),
    createLinearGradient: () => gradient, createRadialGradient: () => gradient
  };
  const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  let nextFrame;
  const request = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { nextFrame = callback; return 1; });
  const cancel = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const renderer = {
    shadowMap: {}, setPixelRatio: jest.fn(), getPixelRatio: () => 1,
    setSize: jest.fn(), render: jest.fn(), dispose: jest.fn(),
    getRenderTarget: () => null, setRenderTarget: jest.fn()
  };
  const keys = { current: {} };
  const game = startCampusGame(renderer, document.createElement('canvas'), campuses.drexel, keys, () => {});
  game.focus(campuses.drexel.buildings.find(building => building.courtTheme === 'drexel'));
  game.enterCourt(true);
  nextFrame(0);
  let time = 0;
  const advance = frames => {
    for (let i = 0; i < frames; i++) nextFrame(time += 50);
  };
  game.toggleSkate();
  advance(1);
  const court = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  const avatar = court.getObjectByName('skateboard').parent;
  keys.current.right = true;
  advance(10);
  const heading = avatar.rotation.y;
  const camera = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
  const cameraAngle = Math.atan2(camera.position.x - avatar.position.x, camera.position.z - avatar.position.z);
  advance(10);
  expect(Math.abs(avatar.rotation.y - heading)).toBeGreaterThan(0.1);
  const nextCameraAngle = Math.atan2(camera.position.x - avatar.position.x, camera.position.z - avatar.position.z);
  expect(Math.abs(nextCameraAngle - cameraAngle)).toBeGreaterThan(0.1);
  keys.current.right = false;
  const released = avatar.position.clone();
  advance(1);
  expect(avatar.position.distanceTo(released)).toBeGreaterThan(0.1);
  game.toggleSkate();
  const stopped = avatar.position.clone();
  advance(2);
  expect(avatar.position.distanceTo(stopped)).toBeLessThan(0.001);
  game.dispose();
  getContext.mockRestore();
  request.mockRestore();
  cancel.mockRestore();
});

test('racing reuses campus landmarks and renders traffic and the previous car', () => {
  const gradient = { addColorStop: jest.fn() };
  const context = {
    fillRect: jest.fn(), fillText: jest.fn(), beginPath: jest.fn(), moveTo: jest.fn(), lineTo: jest.fn(), stroke: jest.fn(),
    save: jest.fn(), restore: jest.fn(), translate: jest.fn(), scale: jest.fn(),
    createLinearGradient: () => gradient, createRadialGradient: jest.fn(() => gradient)
  };
  const getContext = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  let nextFrame;
  const request = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { nextFrame = callback; return 1; });
  const cancel = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
  const renderer = {
    shadowMap: {}, setPixelRatio: jest.fn(), getPixelRatio: () => 1,
    setSize: jest.fn(), render: jest.fn(), dispose: jest.fn(),
    getRenderTarget: () => null, setRenderTarget: jest.fn()
  };
  const keys = { current: {} };
  const updates = [];
  expect(raceCampus.buildings.map(building => building.name)).toEqual(expect.arrayContaining(['Mario the Magnificent', 'Dippy the Dinosaur']));
  const canvas = document.createElement('canvas');
  Object.defineProperties(canvas, { clientWidth: { value: 800 }, clientHeight: { value: 400 } });
  const game = startCampusGame(renderer, canvas, raceCampus, keys, update => updates.push(update));
  game.setMascot('panther');
  const random = jest.spyOn(Math, 'random').mockReturnValue(0.25);
  game.startRace({ vehicle: 'sedan', samples: [
    { time: 0, x: -110, y: 0, z: 0, heading: 0 },
    { time: 5, x: -108, y: 0, z: -10, heading: 0 }
  ] }, 'sedan');
  random.mockRestore();
  nextFrame(0);
  const scene = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0];
  const track = scene.getObjectByName('race-track');
  const camera = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
  const lamps = track.children.filter(child => child.name === 'race-lamp');
  expect(lamps.filter(lamp => lamp.userData.kind === 'street').length).toBeGreaterThan(5);
  expect(lamps.filter(lamp => lamp.userData.kind === 'building').length).toBeGreaterThan(2);
  const moon = track.getObjectByName('race-moon');
  const stars = track.getObjectByName('race-stars');
  const lampLights = track.children.filter(child => child.name === 'race-lamp-light');
  const cathedralCrown = scene.getObjectByName('cathedral-crown');
  const cathedralLight = track.getObjectByName('cathedral-night-light');
  expect(cathedralCrown).toBeDefined();
  const daytimeSky = scene.background;
  expect(context.createRadialGradient).toHaveBeenCalledWith(512, 1024 * 0.445, 0, 512, 1024 * 0.445, 110);
  expect(moon.visible).toBe(false);
  expect(stars.visible).toBe(false);
  game.setRaceTime('night');
  nextFrame(0);
  expect(moon.visible).toBe(true);
  expect(scene.background.isCanvasTexture).toBe(true);
  expect(scene.background).not.toBe(daytimeSky);
  expect(stars.visible).toBe(true);
  expect(stars.geometry.attributes.position.count).toBeGreaterThan(100);
  expect(stars.material.size).toBeLessThan(1);
  expect(stars.material.sizeAttenuation).toBe(false);
  expect(lamps.every(lamp => lamp.getObjectByName('race-lamp-bulb').material.emissive.getHex() !== 0)).toBe(true);
  expect(lampLights.some(light => light.visible && light.intensity > 0)).toBe(true);
  expect(cathedralCrown.material.emissive.getHex()).toBe(0);
  expect(cathedralLight.intensity).toBeGreaterThan(0);
  expect(cathedralLight.isSpotLight).toBe(true);
  expect(cathedralLight.target.position.y).toBeGreaterThan(cathedralLight.position.y);
  expect(track.getObjectByName('cathedral-light-source').visible).toBe(true);
  const cathedralGlow = track.getObjectByName('cathedral-light-glow');
  expect(cathedralGlow.visible).toBe(true);
  expect(cathedralGlow.children).toHaveLength(4);
  expect(cathedralGlow.children.every(face => face.material.transparent)).toBe(true);
  const sun = scene.children.find(child => child.isDirectionalLight);
  expect(sun.castShadow).toBe(false);
  game.setRaceTime('day');
  expect(moon.visible).toBe(false);
  expect(stars.visible).toBe(false);
  expect(scene.background).toBe(daytimeSky);
  expect(lamps.every(lamp => lamp.getObjectByName('race-lamp-bulb').material.emissive.getHex() === 0)).toBe(true);
  expect(lampLights.every(light => light.intensity === 0)).toBe(true);
  expect(cathedralCrown.material.emissive.getHex()).toBe(0);
  expect(cathedralLight.intensity).toBe(0);
  expect(track.getObjectByName('cathedral-light-source').visible).toBe(false);
  expect(cathedralGlow.visible).toBe(false);
  expect(sun.castShadow).toBe(true);
  const traffic = track.children.filter(child => child.name === 'traffic-car');
  expect(traffic).toHaveLength(6);
  expect(new Set(traffic.map(car => car.userData.kind || car.userData.vehicle)))
    .toEqual(new Set(['sedan', 'pickup', 'van', 'semi']));
  expect(traffic.find(car => car.userData.kind === 'semi').getObjectsByProperty('name', 'traffic-wheel')).toHaveLength(18);
  expect(track.getObjectByName('ghost-car')).toBeDefined();
  expect(track.getObjectByName('ghost-car').userData.vehicle).toBe('sedan');
  const ghostMesh = track.getObjectByName('ghost-car').children.find(child => child.isMesh);
  expect(ghostMesh.material.transparent).toBe(true);
  expect(updates[updates.length - 1]).toMatchObject({ racing: true, lap: 1, finished: false });
  const playerCar = scene.getObjectByName('player-car');
  expect(playerCar.userData.vehicle).toBe('sedan');
  const headlightBeams = playerCar.getObjectByName('headlight-beams');
  const spotlights = headlightBeams.children.filter(child => child.isSpotLight);
  expect(spotlights).toHaveLength(2);
  expect(spotlights.every(light => light.intensity === 0)).toBe(true);
  game.setRaceTime('night');
  nextFrame(0);
  expect(spotlights.every(light => light.intensity > 0)).toBe(true);
  const cameraForMoon = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][1];
  const moonScreen = moon.getWorldPosition(new Vector3()).project(cameraForMoon);
  expect(moonScreen.z).toBeLessThan(1);
  expect(Math.abs(moonScreen.x)).toBeLessThan(1);
  expect(Math.abs(moonScreen.y)).toBeLessThan(1);
  game.setRaceTime('day');
  expect(spotlights.every(light => light.intensity === 0)).toBe(true);
  [playerCar, track.getObjectByName('ghost-car'), ...traffic].forEach(car =>
    expect(car.getObjectByName('license-plate')).toBeUndefined());
  const brakeLights = playerCar.children.filter(child => child.name === 'vehicle-brake-light');
  expect(brakeLights).toHaveLength(2);
  expect(brakeLights.every(light => light.material.emissive.getHex() === 0)).toBe(true);
  const playerWheels = playerCar.children.filter(child => child.name === 'vehicle-front-wheel');
  expect(playerWheels).toHaveLength(2);
  expect(traffic.every(car => car.children.filter(child => child.name === 'vehicle-front-wheel').length === 2)).toBe(true);
  traffic.forEach(car => {
    const windows = car.getObjectByName('vehicle-glass').geometry.attributes.position;
    const frontSlope = windows.getZ(4) - windows.getZ(0);
    const rearSlope = windows.getZ(2) - windows.getZ(6);
    expect(rearSlope).toBeGreaterThan(0);
    expect(frontSlope / rearSlope).toBeCloseTo(2);
  });
  const glass = playerCar.getObjectByName('vehicle-glass').geometry.attributes.position;
  expect((glass.getZ(4) - glass.getZ(0)) / (glass.getZ(2) - glass.getZ(6))).toBeCloseTo(2);
  expect(glass.getZ(6) - 0.1).toBeCloseTo((3.8 * 0.22 * 0.67) * 2);
  expect(playerCar.children.filter(child => child.name === 'vehicle-window-pillar')).toHaveLength(4);
  expect(track.getObjectByName('race-road')).toBeDefined();
  const markings = track.children.filter(child => child.name === 'race-road-marking');
  expect(markings.length).toBeGreaterThan(0);
  expect(markings.every(marking => !marking.castShadow)).toBe(true);
  scene.updateMatrixWorld(true);
  markings.slice(0, 180).forEach((marking, index) => {
    const progress = index * Math.PI * 2 / 180;
    if (Math.abs(progress - Math.PI / 2) > 0.65) return;
    [-0.125, 0.125].forEach(x => [-0.8, 0.8].forEach(z => {
      const corner = marking.localToWorld(new Vector3(x, -0.0125, z));
      const road = nearestTrackPoint(corner.x, corner.z, progress);
      expect(corner.y - road.y).toBeGreaterThan(0.06);
    }));
  });
  const bridge = track.getObjectByName('yellow-bridge');
  expect(bridge.children.length).toBeGreaterThan(50);
  expect(bridge.children.every(beam => !beam.castShadow)).toBe(true);
  for (let section = 0; section < 12; section++) {
    const progress = Math.PI / 2 - 0.55 + section * 1.1 / 12;
    const nextProgress = Math.PI / 2 - 0.55 + (section + 1) * 1.1 / 12;
    [-1, 1].forEach((side, index) => {
      const point = trackPoint(progress, side * (trackHalfWidth + 0.5));
      const next = trackPoint(nextProgress, side * (trackHalfWidth + 0.5));
      [1, 7].forEach((height, rail) => {
        const beam = bridge.children[section * 9 + 3 + index * 3 + rail];
        const halfLength = beam.geometry.parameters.height / 2;
        const start = beam.localToWorld(new Vector3(0, -halfLength, 0));
        const end = beam.localToWorld(new Vector3(0, halfLength, 0));
        expect(start.distanceTo(new Vector3(point.x, point.y + height, point.z))).toBeLessThan(0.0001);
        expect(end.distanceTo(new Vector3(next.x, next.y + height, next.z))).toBeLessThan(0.0001);
      });
    });
  }
  expect(track.getObjectByName('race-water')).toBeDefined();
  const lake = track.getObjectByName('race-water');
  expect(lake.receiveShadow).toBe(false);
  expect(overlapsRaceTrack({ minX: lake.position.x - 14, maxX: lake.position.x + 14,
    minZ: lake.position.z - 14, maxZ: lake.position.z + 14 })).toBe(false);
  expect(scene.children.filter(child => child.name === 'campus-path').every(child => !child.visible)).toBe(true);
  const sailboats = track.children.filter(child => child.name === 'sailboat');
  expect(sailboats).toHaveLength(3);
  const initialBoats = sailboats.map(boat => boat.position.clone());
  const pedestrians = track.children.filter(child => child.name === 'race-pedestrian');
  const walkers = pedestrians.filter(child => child.userData.motion === 'entrance');
  expect(walkers.some(walker => walker.userData.landmark === 'Morehead Planetarium')).toBe(false);
  const strollers = pedestrians.filter(child => child.userData.motion === 'stroll');
  const seated = pedestrians.filter(child => child.userData.motion === 'seated');
  expect(walkers.length).toBeGreaterThanOrEqual(4);
  expect(strollers.length).toBeGreaterThanOrEqual(4);
  expect(seated.length).toBeGreaterThanOrEqual(2);
  expect(pedestrians.filter(child => child.userData.mascot).length).toBeGreaterThanOrEqual(3);
  expect(pedestrians.filter(child => child.userData.hasCoffee).length).toBeGreaterThanOrEqual(2);
  pedestrians.filter(child => child.userData.hasCoffee).forEach(person =>
    expect(person.getObjectByName('held-coffee').visible).toBe(true));
  expect(track.children.filter(child => child.name === 'race-bench')).toHaveLength(seated.length);
  const fisher = raceCampus.buildings.find(building => building.name === 'Fisher Fine Arts Library');
  expect(track.children.filter(child => child.name === 'race-bench').some(bench =>
    Math.abs(Math.abs(bench.position.x - fisher.x) - (fisher.w / 2 + 3)) < 0.001 &&
    Math.abs(bench.position.z - (fisher.z + fisher.d / 2 + 3)) < 0.001)).toBe(false);
  const initialWalkerZ = walkers.map(walker => walker.position.z);
  const landmarks = scene.children.filter(child => child.name === 'race-landmark');
  expect(landmarks).toHaveLength(raceCampus.buildings.length);
  expect(landmarks.every(child => child.visible)).toBe(true);
  expect(landmarks.some(landmark => landmark.userData.landmark === 'Duke University Chapel')).toBe(false);
  const bellTower = landmarks.find(landmark => landmark.userData.landmark === 'Morehead-Patterson Bell Tower');
  expect(bellTower.getObjectByName('bell-tower')).toBeDefined();
  const clocks = bellTower.getObjectsByProperty('name', 'bell-tower-clock');
  expect(clocks).toHaveLength(4);
  clocks.forEach(clock => {
    expect(clock.children.filter(child => child.isGroup)).toHaveLength(2);
    expect(clock.position.y).toBeGreaterThan(15);
  });
  const museum = raceCampus.buildings.find(building => building.name === 'Carnegie Museum of Natural History');
  const dippy = raceCampus.buildings.find(building => building.name === 'Dippy the Dinosaur');
  expect(dippy.x).toBeLessThan(museum.x);
  expect(museum.x - dippy.x).toBeLessThan(museum.w);
  expect(dippy.z - museum.z).toBeGreaterThan(museum.d / 2 + dippy.d / 2);
  expect(dippy.z - museum.z).toBeLessThan(12);
  const museumObject = landmarks.find(landmark => landmark.userData.landmark === museum.name);
  const dippyObject = landmarks.find(landmark => landmark.userData.landmark === dippy.name);
  expect(new Box3().setFromObject(museumObject).intersectsBox(new Box3().setFromObject(dippyObject))).toBe(false);
  expect(museumObject.getObjectByName('library-pediment')).toBeDefined();
  const planetarium = landmarks.find(landmark => landmark.userData.landmark === 'Morehead Planetarium');
  const planetariumBuilding = raceCampus.buildings.find(building => building.name === 'Morehead Planetarium');
  let closestRoad = null;
  for (let i = 0; i < 720; i++) {
    const point = trackPoint(i * Math.PI * 2 / 720);
    const distance = Math.hypot(point.x - planetariumBuilding.x, point.z - planetariumBuilding.z);
    if (!closestRoad || distance < closestRoad.distance) closestRoad = { ...point, distance };
  }
  planetarium.updateMatrixWorld(true);
  const frontage = new Vector3(0, 0, 1).transformDirection(planetarium.matrixWorld);
  const towardRoad = new Vector3(closestRoad.x - planetariumBuilding.x, 0,
    closestRoad.z - planetariumBuilding.z).normalize();
  expect(frontage.dot(towardRoad)).toBeGreaterThan(0.9);
  const stadiums = landmarks.filter(landmark => landmark.getObjectByName('stadium-sign'));
  expect(stadiums.length).toBeGreaterThan(0);
  stadiums.forEach(landmark => {
    const sign = new Box3().setFromObject(landmark.getObjectByName('stadium-sign'));
    const door = landmark.getObjectByName('race-building-door') || landmark.getObjectByName('building-front-door');
    expect(sign.intersectsBox(new Box3().setFromObject(door))).toBe(false);
    landmark.getObjectsByProperty('name', 'building-front-window').forEach(window =>
      expect(sign.intersectsBox(new Box3().setFromObject(window))).toBe(false));
  });
  const cathedral = landmarks.find(landmark => landmark.getObjectByName('cathedral-facade-pillar'));
  expect(cathedral).toBeDefined();
  cathedral.getObjectsByProperty('name', 'cathedral-facade-pillar').forEach(pillar => {
    const bounds = new Box3().setFromObject(pillar);
    cathedral.getObjectsByProperty('name', 'building-front-window').forEach(window =>
      expect(bounds.intersectsBox(new Box3().setFromObject(window))).toBe(false));
  });
  const coffeeShops = scene.children.filter(child => child.name === 'coffee-shop');
  expect(coffeeShops.length).toBeGreaterThan(0);
  coffeeShops.forEach(shop => {
    const awning = new Box3().setFromObject(shop.getObjectByName('coffee-awning'));
    shop.getObjectsByProperty('name', 'scenery-front-window').forEach(window =>
      expect(awning.intersectsBox(new Box3().setFromObject(window))).toBe(false));
  });
  landmarks.forEach(landmark => {
    const door = landmark.getObjectByName('building-front-door');
    if (!door) return;
    const width = door.geometry.parameters.width;
    expect(landmark.children.some(child => child.name === 'building-front-window' &&
      Math.abs(child.position.x - door.position.x) < width / 2 + 0.425 &&
      child.position.y < 3)).toBe(false);
  });
  raceCampus.buildings.filter(building => building.kind === 'arena').forEach(building => {
    const landmark = landmarks.find(item => item.userData.landmark === building.name);
    if (landmark.getObjectByName('race-building-door')) {
      expect(landmark.getObjectsByProperty('name', 'race-building-wall')).toHaveLength(3);
    } else {
      expect(landmark.children.some(child => child.geometry && child.geometry.type === 'BoxGeometry' &&
        child.geometry.parameters.width === building.w && child.geometry.parameters.height === building.h)).toBe(true);
    }
    expect(landmark.children.some(child => child.geometry && child.geometry.type === 'CylinderGeometry')).toBe(false);
  });
  const entrances = walkers.map(walker => {
    const landmark = landmarks.find(item => item.userData.landmark === walker.userData.landmark);
    const building = raceCampus.buildings.find(item => item.name === walker.userData.landmark);
    const door = landmark.getObjectByName('race-building-door');
    expect(door).toBeDefined();
    const doorWidth = door.children[0].geometry.parameters.width;
    expect(doorWidth).toBeGreaterThan(1.34);
    expect(doorWidth).toBeLessThan(2);
    expect(landmark.getObjectByName('building-front-door')).toBeUndefined();
    expect(landmark.children.some(child => child.name === 'building-front-window' &&
      Math.abs(child.position.x - building.x) < doorWidth / 2 + 0.425 && child.position.y < 3.2)).toBe(false);
    landmark.updateMatrixWorld(true);
    const wallParts = [...landmark.getObjectsByProperty('name', 'race-building-wall'),
      ...landmark.getObjectsByProperty('name', 'race-building-base')];
    [0.2, 1.5].forEach(y => {
      const ray = new Raycaster(new Vector3(building.x, y, building.z + building.d / 2 + 1), new Vector3(0, 0, -1), 0, 2);
      expect(ray.intersectObjects(wallParts)).toHaveLength(0);
    });
    return { walker, door, x: building.x, doorZ: building.z + building.d / 2, previous: walker.position.z,
      previousX: walker.position.x, opened: false, closed: false, entered: false, exited: false,
      walkedAside: false, pausedOutside: false, pausedInside: false };
  });
  const park = landmarks.find(landmark => landmark.userData.landmark === 'Mary Schenley Memorial Fountain');
  expect(park.getObjectByName('park-lawn')).toBeDefined();
  expect(park.getObjectsByProperty('name', 'park-tree')).toHaveLength(2);
  expect(park.getObjectsByProperty('name', 'park-bench')).toHaveLength(2);
  const fountain = park.getObjectByName('memorial-fountain');
  expect(fountain.getObjectByName('fountain-figure')).toBeUndefined();
  expect(fountain.getObjectsByProperty('name', 'fountain-stream')).toHaveLength(8);
  const otherFountains = scene.children.filter(child => child.name === 'fountain' && child.visible);
  expect(otherFountains.length).toBeGreaterThan(0);
  const fountainShapes = item => item.children
    .filter(child => child.geometry && child.geometry.type === 'CylinderGeometry')
    .map(child => child.geometry.parameters);
  expect(fountainShapes(fountain)).toEqual(fountainShapes(otherFountains[0]));
  const otherDrops = otherFountains.map(other => {
    expect(other.getObjectsByProperty('name', 'fountain-stream')).toHaveLength(8);
    expect(other.getObjectsByProperty('name', 'fountain-drop')).toHaveLength(16);
    return other.getObjectByName('fountain-drop');
  });
  const otherDropStarts = otherDrops.map(drop => drop.position.clone());
  const raceTrees = track.children.filter(child => child.name === 'race-tree');
  expect(raceTrees.length).toBeGreaterThan(10);
  const museumTrees = raceTrees.filter(tree => tree.userData.museumFront);
  expect(museumTrees).toHaveLength(3);
  museumTrees.forEach(tree => {
    const bounds = new Box3().setFromObject(tree);
    expect(tree.position.z).toBeGreaterThan(museum.z + museum.d / 2);
    expect(bounds.max.y).toBeLessThan(museum.h);
    expect(bounds.intersectsBox(new Box3().setFromObject(museumObject))).toBe(false);
    expect(bounds.intersectsBox(new Box3().setFromObject(dippyObject))).toBe(false);
  });
  expect(new Set(museumTrees.map(tree => tree.position.z)).size).toBe(1);
  const trees = [...raceTrees, ...park.getObjectsByProperty('name', 'park-tree')];
  const buildingsWithDoors = [...raceCampus.buildings, ...campusScenery(raceCampus).buildings]
    .filter(building => !['dragon', 'dinosaur', 'garden', 'well', 'button', 'park'].includes(building.kind));
  trees.forEach(tree => {
    const bounds = new Box3().setFromObject(tree);
    buildingsWithDoors.forEach(building => {
      const doorZ = building.z + building.d / 2;
      const blocksDoor = bounds.max.x >= building.x - 2 && bounds.min.x <= building.x + 2 &&
        bounds.max.z >= doorZ && bounds.min.z <= doorZ + 10;
      expect(blocksDoor).toBe(false);
    });
  });
  const fountainPosition = fountain.getWorldPosition(new Vector3());
  let nearestProgress = 0;
  let nearestDistance = Infinity;
  for (let i = 0; i < 720; i++) {
    const progress = i * Math.PI * 2 / 720;
    const point = trackPoint(progress);
    const distance = Math.hypot(point.x - fountainPosition.x, point.z - fountainPosition.z);
    if (distance < nearestDistance) { nearestProgress = progress; nearestDistance = distance; }
  }
  [-0.08, -0.04, 0, 0.04, 0.08].forEach(offset => {
    const point = trackPoint(nearestProgress + offset);
    const start = new Vector2(point.x, point.z);
    const direction = new Vector2(fountainPosition.x - point.x, fountainPosition.z - point.z);
    trees.forEach(tree => {
      const position = tree.getWorldPosition(new Vector3());
      const relative = new Vector2(position.x - start.x, position.z - start.y);
      const fraction = Math.max(0, Math.min(1, relative.dot(direction) / direction.lengthSq()));
      const distance = relative.sub(direction.clone().multiplyScalar(fraction)).length();
      expect(distance).toBeGreaterThan(tree.name === 'race-tree' ? 3.2 : 1.4);
    });
  });
  const startPoint = trackPoint(0);
  const cameraDistance = Math.hypot(camera.position.x - startPoint.x, camera.position.z - startPoint.z);
  for (let offset = -0.33; offset <= 0.331; offset += 0.03) {
    [-3, 0, 3].forEach(lane => {
      const point = trackPoint(nearestProgress + offset, lane);
      const start = new Vector2(point.x + Math.sin(point.heading) * cameraDistance, point.z + Math.cos(point.heading) * cameraDistance);
      const direction = new Vector2(fountainPosition.x - start.x, fountainPosition.z - start.y);
      trees.forEach(tree => {
        const position = tree.getWorldPosition(new Vector3());
        const relative = new Vector2(position.x - start.x, position.z - start.y);
        const fraction = Math.max(0, Math.min(1, relative.dot(direction) / direction.lengthSq()));
        const distance = relative.sub(direction.clone().multiplyScalar(fraction)).length();
        expect(distance).toBeGreaterThan(tree.name === 'race-tree' ? 5.8 : 4.6);
      });
    });
  }
  const fountainBounds = new Box3().setFromObject(fountain);
  [...park.getObjectsByProperty('name', 'park-tree'), ...park.getObjectsByProperty('name', 'park-bench')].forEach(item => {
    const bounds = new Box3().setFromObject(item);
    const dx = Math.max(0, fountainBounds.min.x - bounds.max.x, bounds.min.x - fountainBounds.max.x);
    const dz = Math.max(0, fountainBounds.min.z - bounds.max.z, bounds.min.z - fountainBounds.max.z);
    expect(Math.hypot(dx, dz)).toBeGreaterThan(1);
  });
  park.getObjectsByProperty('name', 'park-tree').forEach(tree => {
    const trunkBounds = new Box3().setFromObject(tree.children[0]);
    park.getObjectsByProperty('name', 'park-bench').forEach(bench =>
      expect(trunkBounds.intersectsBox(new Box3().setFromObject(bench))).toBe(false));
  });
  const drops = fountain.getObjectsByProperty('name', 'fountain-drop');
  const dropStarts = drops.map(drop => drop.position.clone());
  const pediments = landmarks.map(landmark => landmark.getObjectByName('library-pediment')).filter(Boolean);
  expect(pediments.length).toBeGreaterThan(0);
  pediments.forEach(pediment => {
    const size = new Box3().setFromObject(pediment).getSize(new Vector3());
    expect(Math.max(size.x, size.z)).toBeLessThanOrEqual(8.01);
    expect(Math.min(size.x, size.z)).toBeLessThan(1.4);
    expect(size.y).toBeLessThan(1.3);
  });
  const buildings = scene.children.filter(child => child.visible &&
    ['race-landmark', 'campus-building', 'coffee-shop'].includes(child.name));
  buildings.forEach((building, index) => {
    const bounds = new Box3().setFromObject(building);
    buildings.slice(index + 1).forEach(other => {
      const otherBounds = new Box3().setFromObject(other);
      expect({
        first: building.userData.landmark || building.name,
        second: other.userData.landmark || other.name,
        overlap: bounds.intersectsBox(otherBounds)
      }).toEqual(expect.objectContaining({ overlap: false }));
    });
  });
  expect(scene.getObjectByName('campus-ground').geometry.parameters.width).toBeGreaterThan(trackLengthX * 2);
  expect(camera.position.y).toBeGreaterThan(2.5);
  expect(camera.position.y).toBeLessThan(3);
  const initialPosition = camera.position.clone();
  game.rotate(80, 20);
  nextFrame(50);
  drops.forEach((drop, index) => expect(drop.position.distanceTo(dropStarts[index])).toBeGreaterThan(0));
  sailboats.forEach((boat, index) => expect(boat.position.distanceTo(initialBoats[index])).toBeGreaterThan(0.02));
  otherDrops.forEach((otherDrop, index) => expect(otherDrop.position.distanceTo(otherDropStarts[index])).toBeGreaterThan(0));
  expect(camera.position.distanceTo(initialPosition)).toBeGreaterThan(1);
  expect(game.toggleRaceView()).toBe(true);
  nextFrame(100);
  const cockpit = playerCar.getObjectByName('race-cockpit');
  expect(cockpit.visible).toBe(true);
  game.setRaceTime('night');
  expect(headlightBeams.visible).toBe(true);
  expect(spotlights.every(light => light.intensity > 0)).toBe(true);
  game.setRaceTime('day');
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);
  const wheel = cockpit.getObjectByName('steering-wheel');
  const wheelScreen = wheel.getWorldPosition(new Vector3()).project(camera);
  expect(wheelScreen.x).toBeLessThan(0);
  expect(wheelScreen.y).toBeLessThan(0);
  expect(wheel.localToWorld(new Vector3(0, -0.365, 0)).project(camera).y).toBeLessThan(-1);
  expect(wheel.localToWorld(new Vector3(0, 0.365, 0)).project(camera).y).toBeGreaterThan(-1);
  expect(wheel.children.filter(child => child.name === 'steering-wheel-spoke')).toHaveLength(3);
  expect(wheelScreen.z).toBeLessThan(1);
  const raycaster = new Raycaster();
  raycaster.setFromCamera(new Vector2(0, 0), camera);
  const hits = raycaster.intersectObject(playerCar, true);
  expect(hits.some(hit => hit.object.name === 'windshield')).toBe(true);
  expect(playerCar.children.filter(child => child !== cockpit && child !== headlightBeams).every(child => !child.visible)).toBe(true);
  [-0.4, 0, 0.4].forEach(x => [-0.25, 0, 0.3].forEach(y => {
    raycaster.setFromCamera(new Vector2(x, y), camera);
    expect(raycaster.intersectObject(cockpit, true).filter(hit => !hit.object.material.transparent)).toHaveLength(0);
  }));
  const direction = camera.getWorldDirection(new Vector3());
  game.rotate(60, 15);
  nextFrame(150);
  expect(camera.getWorldDirection(new Vector3()).distanceTo(direction)).toBeGreaterThan(0.1);
  expect(game.toggleRaceView()).toBe(false);
  nextFrame(200);
  expect(cockpit.visible).toBe(false);
  expect(playerCar.children.filter(child => child !== cockpit).every(child => child.visible)).toBe(true);
  expect(playerCar.parent.children.find(child => child !== playerCar && child.name !== 'skateboard').visible).toBe(false);
  track.children.filter(child => child.name === 'traffic-car').forEach(car =>
    expect(car.getObjectByName('campus-person')).toBeUndefined());
  expect(scene.children.filter(child => child.name === 'skate-ramp').every(child => !child.visible)).toBe(true);
  scene.updateMatrixWorld(true);
  scene.children.filter(child => child.visible && (child.isMesh || child.isGroup) &&
    !['race-track', 'campus-ground', 'campus-path'].includes(child.name) && child !== playerCar.parent)
    .forEach(child => {
      const bounds = new Box3().setFromObject(child);
      if (bounds.isEmpty()) return;
      expect(overlapsRaceTrack({ minX: bounds.min.x, maxX: bounds.max.x, minZ: bounds.min.z, maxZ: bounds.max.z })).toBe(false);
    });
  const start = playerCar.parent.position.clone();
  keys.current.forward = true;
  keys.current.left = true;
  for (let i = 5; i <= 24; i++) nextFrame(i * 50);
  expect(playerCar.parent.position.distanceTo(start)).toBeGreaterThan(1);
  expect(playerWheels.every(wheel => wheel.rotation.y > 0.1)).toBe(true);
  expect(Math.abs(wheel.rotation.z)).toBeGreaterThan(0.1);
  expect(traffic.some(car => car.children.some(child => child.name === 'vehicle-front-wheel' && Math.abs(child.rotation.y) > 0.001))).toBe(true);
  const heading = playerCar.parent.rotation.y;
  const targetCamera = new Vector3(
    playerCar.parent.position.x + Math.sin(heading) * 9 * Math.cos(0.2),
    playerCar.parent.position.y + 1 + 9 * Math.sin(0.2),
    playerCar.parent.position.z + Math.cos(heading) * 9 * Math.cos(0.2)
  );
  expect(camera.position.distanceTo(targetCamera)).toBeGreaterThan(0.01);
  expect(camera.position.distanceTo(targetCamera)).toBeLessThan(3);
  keys.current.forward = false;
  keys.current.left = false;
  keys.current.back = true;
  nextFrame(1250);
  expect(brakeLights.every(light => light.material.emissive.getHex() !== 0)).toBe(true);
  keys.current.back = false;
  nextFrame(1300);
  expect(brakeLights.every(light => light.material.emissive.getHex() === 0)).toBe(true);
  const hiddenWalkers = new Set();
  let sawInclinedTraffic = false;
  for (let time = 1350; time <= 40350; time += 50) {
    nextFrame(time);
    sailboats.forEach((boat, index) => {
      expect(Math.hypot(boat.position.x - lake.position.x, boat.position.z - lake.position.z) + 1.2)
        .toBeLessThan(lake.geometry.parameters.radiusTop);
      sailboats.slice(index + 1).forEach(other =>
        expect(boat.position.distanceTo(other.position)).toBeGreaterThan(3));
    });
    if (traffic.some(car => Math.abs(car.rotation.x) > 0.05)) sawInclinedTraffic = true;
    entrances.forEach(entrance => {
      const { walker, door, doorZ, previous } = entrance;
      if (door.rotation.y > 1.4) entrance.opened = true;
      if (door.rotation.y === 0) entrance.closed = true;
      if (previous > doorZ && walker.position.z <= doorZ) entrance.entered = true;
      if (previous < doorZ && walker.position.z >= doorZ) entrance.exited = true;
      if (Math.abs(walker.position.x - entrance.x) > 0.5) entrance.walkedAside = true;
      if (walker.position.z === previous && walker.position.x === entrance.previousX) {
        if (walker.visible && walker.position.z > doorZ + 3) entrance.pausedOutside = true;
        if (!walker.visible) entrance.pausedInside = true;
      }
      if (Math.abs(walker.position.z - doorZ) < 0.5) expect(door.rotation.y).toBeGreaterThan(1.4);
      entrance.previous = walker.position.z;
      entrance.previousX = walker.position.x;
    });
    walkers.filter(walker => !walker.visible).forEach(walker => hiddenWalkers.add(walker));
    [...walkers, ...strollers].filter(walker => walker.visible).forEach(walker => {
      const bounds = new Box3().setFromObject(walker);
      expect(overlapsRaceTrack({ minX: bounds.min.x, maxX: bounds.max.x,
        minZ: bounds.min.z, maxZ: bounds.max.z })).toBe(false);
    });
  }
  expect(sawInclinedTraffic).toBe(true);
  sailboats.forEach((boat, index) => expect(boat.position.distanceTo(initialBoats[index])).toBeGreaterThan(5));
  expect(hiddenWalkers.size).toBe(walkers.length);
  entrances.forEach(entrance => {
    expect(entrance.opened && entrance.closed && entrance.entered && entrance.exited).toBe(true);
    expect(entrance.walkedAside && entrance.pausedOutside && entrance.pausedInside).toBe(true);
  });
  expect(walkers.some((walker, index) => Math.abs(walker.position.z - initialWalkerZ[index]) > 1)).toBe(true);
  game.dispose();
  const nextGame = startCampusGame(renderer, canvas, raceCampus, keys, () => {});
  const nextRandom = jest.spyOn(Math, 'random').mockReturnValue(0.75);
  nextGame.startRace(null, 'sedan');
  nextRandom.mockRestore();
  nextFrame(0);
  const nextTrack = renderer.render.mock.calls[renderer.render.mock.calls.length - 1][0].getObjectByName('race-track');
  const nextWalkers = nextTrack.children.filter(child => child.name === 'race-pedestrian' && child.userData.motion === 'entrance');
  expect(nextWalkers[0].position.z).not.toBeCloseTo(initialWalkerZ[0]);
  nextGame.dispose();
  getContext.mockRestore();
  request.mockRestore();
  cancel.mockRestore();
});
