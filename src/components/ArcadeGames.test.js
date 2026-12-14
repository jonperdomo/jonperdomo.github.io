import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import App from '../App';
import ArcadeGames from './ArcadeGames';
import { startCampusGame } from './campusGame';
import { createGameAudio } from './gameAudio';

jest.mock('three', () => ({ WebGLRenderer: jest.fn() }));
jest.mock('../main.jpg', () => 'avatar');
jest.mock('./campusGame', () => ({
  campuses: { drexel: { buildings: [{ courtTheme: 'drexel' }] } },
  raceCampus: { name: 'Campus Circuit' },
  mascots: { dragon: { name: 'Dragon' }, robot: { name: 'AI Robot' } },
  startCampusGame: jest.fn()
}));
jest.mock('./gameAudio', () => ({ createGameAudio: jest.fn() }));

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  createGameAudio.mockImplementation(() => ({
    unlock: jest.fn(), play: jest.fn(), setEnabled: jest.fn(), dispose: jest.fn()
  }));
});

test.each([
  ['Shoot Around', 'Play Racing Game', 'racing'],
  ['Racing Game', 'Play Shoot Around', 'court']
])('switches directly from %s and disposes its game and audio', (initial, switchLabel, target) => {
  const games = [];
  startCampusGame.mockImplementation(() => {
    const game = { setMascot: jest.fn(), focus: jest.fn(), enterCourt: jest.fn(), startRace: jest.fn(), dispose: jest.fn() };
    games.push(game);
    return game;
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.trim() === text);
  const selectGame = text => Array.from(container.querySelectorAll('.campus-selector button'))
    .find(item => item.querySelector('strong').textContent === text);
  act(() => root.render(<ArcadeGames />));
  expect(container.textContent).toContain('Web-based games I developed with JavaScript and Three.js.');
  act(() => selectGame(initial).click());
  const firstCanvas = container.querySelector('canvas');
  expect(startCampusGame.mock.calls[0][1]).toBe(firstCanvas);
  const audio = createGameAudio.mock.results[0].value;
  act(() => button('Mute sound').click());
  expect(audio.setEnabled).toHaveBeenCalledWith(false);
  act(() => button(switchLabel).click());
  const nextCanvas = container.querySelector('canvas');
  expect(nextCanvas).not.toBe(firstCanvas);
  expect(startCampusGame.mock.calls[1][1]).toBe(nextCanvas);
  expect(games[0].dispose).toHaveBeenCalledTimes(1);
  expect(audio.dispose).toHaveBeenCalledTimes(1);
  expect(createGameAudio).toHaveBeenLastCalledWith(false);
  if (target === 'racing') expect(games[1].startRace).toHaveBeenCalled();
  else expect(games[1].enterCourt).toHaveBeenCalledWith(true);
  act(() => root.unmount());
  expect(games[1].dispose).toHaveBeenCalledTimes(1);
  expect(createGameAudio.mock.results[1].value.dispose).toHaveBeenCalledTimes(1);
  container.remove();
});

test.each(['Shoot Around', 'Racing Game'])('Games navigation returns from %s to the menu', gameName => {
  const game = { setMascot: jest.fn(), focus: jest.fn(), enterCourt: jest.fn(), startRace: jest.fn(), dispose: jest.fn() };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent === text);
  const gameButton = text => Array.from(container.querySelectorAll('.campus-selector button'))
    .find(item => item.querySelector('strong').textContent === text);
  act(() => root.render(<App />));
  act(() => button('Games').click());
  act(() => gameButton(gameName).click());
  expect(container.querySelector('canvas')).not.toBeNull();
  act(() => button('Games').click());
  expect(game.dispose).toHaveBeenCalledTimes(1);
  expect(container.querySelector('canvas')).toBeNull();
  expect(gameButton('Shoot Around')).toBeDefined();
  expect(gameButton('Racing Game')).toBeDefined();
  act(() => root.unmount());
  container.remove();
});

test('opens Shoot Around, selects a character, and shoots', () => {
  const game = {
    setMascot: jest.fn(), focus: jest.fn(), enterCourt: jest.fn(), shoot: jest.fn(), jump: jest.fn(), toggleSkate: jest.fn(),
    startChargingShot: jest.fn(), releaseShot: jest.fn(), cancelChargingShot: jest.fn(),
    dispose: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  act(() => root.render(<ArcadeGames />));
  act(() => button('Shoot Around').click());
  expect(game.enterCourt).toHaveBeenCalledWith(true);
  const select = container.querySelector('[aria-label="Choose character"]');
  expect(select.value).toBe('dragon');
  expect(container.textContent).toContain('Press C to change character');
  act(() => {
    select.value = 'robot';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(game.setMascot).toHaveBeenLastCalledWith('robot');
  expect(select.value).toBe('robot');
  expect(container.textContent).toContain('Space jumps');
  expect(container.textContent).not.toContain('after the second jump');
  expect(button('Switch character')).toBeUndefined();
  const canvas = container.querySelector('canvas');
  const skateButton = button('Toggle Mode - B');
  expect(skateButton.getAttribute('aria-pressed')).toBe('false');
  expect(container.textContent).toContain('B toggles skateboard');
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyB' })));
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyB', repeat: true })));
  expect(game.toggleSkate).toHaveBeenCalledTimes(1);
  act(() => startCampusGame.mock.calls[0][4]({ inCourt: true, skating: true }));
  expect(skateButton.getAttribute('aria-pressed')).toBe('true');
  expect(skateButton.textContent).toBe('Toggle Mode - B');
  expect(button('Hold to shoot')).toBeUndefined();
  act(() => skateButton.click());
  expect(game.toggleSkate).toHaveBeenCalledTimes(2);
  expect(document.activeElement).toBe(canvas);
  act(() => startCampusGame.mock.calls[0][4]({ inCourt: true, skating: false }));
  expect(skateButton.getAttribute('aria-pressed')).toBe('false');
  expect(skateButton.textContent).toBe('Toggle Mode - B');
  expect(button('Hold to shoot').disabled).toBe(false);
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyC' })));
  expect(select.value).toBe('dragon');
  expect(game.setMascot).toHaveBeenLastCalledWith('dragon');
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyC', repeat: true })));
  expect(select.value).toBe('dragon');
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyC' })));
  expect(select.value).toBe('robot');
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyF' })));
  expect(game.startChargingShot).toHaveBeenCalledTimes(1);
  expect(game.releaseShot).not.toHaveBeenCalled();
  expect(container.querySelector('[role="meter"]')).toBeNull();
  act(() => startCampusGame.mock.calls[0][4]({ inCourt: true, shotPower: 0.6, shotMeter: { x: 58, y: 40 } }));
  const meter = container.querySelector('[role="meter"]');
  expect(meter.getAttribute('aria-valuenow')).toBe('60');
  expect(meter.style.left).toBe('58%');
  expect(meter.style.top).toBe('40%');
  expect(meter.querySelector('.arcade-shot-meter-fill').getAttribute('stroke-dashoffset')).toBe('40');
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, code: 'KeyF' })));
  expect(game.releaseShot).toHaveBeenCalledTimes(1);
  expect(container.querySelector('[role="meter"]')).toBeNull();
  const keys = startCampusGame.mock.calls[0][3];
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'ShiftLeft' })));
  expect(keys.current).not.toHaveProperty('run');
  expect(container.textContent).not.toContain('Shift runs');
  expect(container.querySelector('[aria-label="Run"]')).toBeNull();
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'Space' })));
  expect(keys.current.jetpack).toBe(true);
  expect(game.jump).toHaveBeenCalledTimes(1);
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, code: 'Space' })));
  expect(keys.current.jetpack).toBe(false);
  act(() => button('Main menu').click());
  expect(game.dispose).toHaveBeenCalled();
  expect(button('Racing Game')).toBeDefined();
  act(() => root.unmount());
  container.remove();
});

test('saves a completed time trial and uses it as the next ghost', () => {
  const games = [];
  startCampusGame.mockImplementation(() => {
    const game = { setMascot: jest.fn(), startRace: jest.fn(), setRaceTime: jest.fn(), dispose: jest.fn() };
    games.push(game);
    return game;
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  act(() => root.render(<ArcadeGames />));
  act(() => button('Racing Game').click());
  expect(games[0].startRace).toHaveBeenCalledWith(null, 'sedan');
  expect(container.querySelector('[aria-label="Choose character"]')).toBeNull();
  expect(container.querySelector('[aria-label="Choose vehicle"]')).toBeNull();
  expect(container.textContent).toContain('Vehicle: Sedan');
  const night = button('Night');
  const day = button('Day');
  expect(day.getAttribute('aria-pressed')).toBe('true');
  act(() => night.click());
  expect(games[0].setRaceTime).toHaveBeenLastCalledWith('night');
  expect(night.getAttribute('aria-pressed')).toBe('true');
  expect(day.getAttribute('aria-pressed')).toBe('false');
  const samples = [
    { time: 0, x: -110, y: 0, z: 0, heading: 0 },
    { time: 60, x: -110, y: 0, z: 0, heading: 0 }
  ];
  act(() => startCampusGame.mock.calls[0][4]({ racing: true, lap: 3, time: 60, finished: true, replay: samples }));
  expect(JSON.parse(localStorage.getItem('arcade-previous-vehicle-race-v3'))).toEqual({ vehicle: 'sedan', samples });
  const firstCanvas = container.querySelector('canvas');
  act(() => button('Race again').click());
  expect(container.querySelector('canvas')).not.toBe(firstCanvas);
  expect(startCampusGame.mock.calls[1][1]).toBe(container.querySelector('canvas'));
  expect(games[0].dispose).toHaveBeenCalled();
  expect(games[1].startRace).toHaveBeenCalledWith({ vehicle: 'sedan', samples }, 'sedan');
  expect(games[1].setRaceTime).not.toHaveBeenCalled();
  expect(button('Day').getAttribute('aria-pressed')).toBe('true');
  expect(container.textContent).toContain('previous run appears as a ghost');
  act(() => root.unmount());
  container.remove();
});

test('restarts an unfinished race without replacing the saved ghost', () => {
  const saved = { vehicle: 'sedan', samples: [
    { time: 0, x: -110, y: 0, z: 0, heading: 0 },
    { time: 60, x: -110, y: 0, z: 0, heading: 0 }
  ] };
  localStorage.setItem('arcade-previous-vehicle-race-v3', JSON.stringify(saved));
  const games = [];
  startCampusGame.mockImplementation(() => {
    const game = { setMascot: jest.fn(), startRace: jest.fn(), dispose: jest.fn() };
    games.push(game);
    return game;
  });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.trim() === text);
  act(() => root.render(<ArcadeGames />));
  act(() => Array.from(container.querySelectorAll('.campus-selector button'))
    .find(item => item.querySelector('strong').textContent === 'Racing Game').click());
  const firstCanvas = container.querySelector('canvas');
  const keys = startCampusGame.mock.calls[0][3];
  act(() => firstCanvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyW' })));
  act(() => startCampusGame.mock.calls[0][4]({ racing: true, lap: 2, time: 20, speed: 10, started: true }));
  expect(container.textContent).toContain('Lap 2 / 3');
  act(() => button('Restart race').click());
  expect(games[0].dispose).toHaveBeenCalledTimes(1);
  expect(createGameAudio.mock.results[0].value.dispose).toHaveBeenCalledTimes(1);
  expect(games[1].startRace).toHaveBeenCalledWith(saved, 'sedan');
  expect(container.querySelector('canvas')).not.toBe(firstCanvas);
  expect(document.activeElement).toBe(container.querySelector('canvas'));
  expect(keys.current).toEqual({});
  expect(container.textContent).toContain('Lap 1 / 3');
  expect(container.textContent).toContain('Time: 0.0s');
  expect(JSON.parse(localStorage.getItem('arcade-previous-vehicle-race-v3'))).toEqual(saved);
  act(() => root.unmount());
  container.remove();
});

test('racing supports drag to look and toggles first-person view', () => {
  const game = {
    setMascot: jest.fn(), startRace: jest.fn(), rotate: jest.fn(), dispose: jest.fn(),
    toggleRaceView: jest.fn().mockReturnValueOnce(true).mockReturnValueOnce(false)
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<ArcadeGames />));
  act(() => Array.from(container.querySelectorAll('button')).find(button => button.textContent.includes('Racing Game')).click());
  const canvas = container.querySelector('canvas');
  const keys = startCampusGame.mock.calls[0][3];
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'Space' })));
  expect(keys.current).not.toHaveProperty('drift');
  act(() => canvas.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, code: 'Space' })));
  expect(keys.current).not.toHaveProperty('drift');
  expect(container.textContent).not.toContain('Drift');
  act(() => startCampusGame.mock.calls[0][4]({ racing: true, speed: 10 }));
  expect(container.querySelector('[aria-label="Speed in miles per hour"]').getAttribute('aria-valuenow')).toBe('22');
  canvas.setPointerCapture = jest.fn();
  const pointer = (type, x, y, id) => {
    const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
    Object.defineProperty(event, 'pointerId', { value: id });
    canvas.dispatchEvent(event);
  };
  act(() => {
    pointer('pointerdown', 10, 20, 1);
    pointer('pointermove', 30, 25, 1);
    pointer('pointerdown', 100, 100, 2);
    pointer('pointerup', 100, 100, 2);
    pointer('pointermove', 32, 30, 1);
    pointer('pointerup', 32, 30, 1);
    pointer('pointermove', 40, 35, 1);
  });
  expect(game.rotate).toHaveBeenCalledTimes(2);
  expect(game.rotate).toHaveBeenNthCalledWith(1, 20, 5);
  expect(game.rotate).toHaveBeenNthCalledWith(2, 2, 5);
  const toggle = container.querySelector('.arcade-view-toggle');
  act(() => toggle.click());
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyV', repeat: true })));
  expect(game.toggleRaceView).toHaveBeenCalledTimes(1);
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyV' })));
  expect(game.toggleRaceView).toHaveBeenCalledTimes(2);
  expect(toggle.getAttribute('aria-pressed')).toBe('false');
  act(() => root.unmount());
  container.remove();
});

test.each(['Shoot Around', 'Racing Game'])('%s supports simultaneous touch controls', gameName => {
  const game = {
    setMascot: jest.fn(), focus: jest.fn(), enterCourt: jest.fn(), startRace: jest.fn(), jump: jest.fn(),
    startChargingShot: jest.fn(), releaseShot: jest.fn(), cancelChargingShot: jest.fn(), dispose: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<ArcadeGames />));
  act(() => Array.from(container.querySelectorAll('.campus-selector button'))
    .find(item => item.querySelector('strong').textContent === gameName).click());
  const keys = startCampusGame.mock.calls[0][3];
  const forward = container.querySelector('[aria-label="Forward"]');
  const right = container.querySelector('[aria-label="Right"]');
  const pointer = (element, type, id) => {
    element.setPointerCapture = jest.fn();
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'pointerId', { value: id });
    act(() => element.dispatchEvent(event));
  };
  pointer(forward, 'pointerdown', 1);
  pointer(right, 'pointerdown', 2);
  expect(keys.current.forward).toBe(true);
  expect(keys.current.right).toBe(true);
  pointer(right, 'pointerup', 2);
  expect(keys.current.right).toBe(false);
  expect(keys.current.forward).toBe(true);
  if (gameName === 'Shoot Around') {
    const jump = Array.from(container.querySelectorAll('.campus-touch button')).find(button => button.textContent === 'Jump');
    pointer(jump, 'pointerdown', 3);
    expect(game.jump).toHaveBeenCalledTimes(1);
    expect(keys.current.jetpack).toBe(true);
    pointer(jump, 'pointercancel', 3);
    expect(keys.current.jetpack).toBe(false);
    const shoot = Array.from(container.querySelectorAll('button')).find(button => button.textContent.includes('Hold to shoot'));
    pointer(shoot, 'pointerdown', 4);
    expect(game.startChargingShot).toHaveBeenCalledTimes(1);
    expect(keys.current.forward).toBe(true);
    pointer(shoot, 'pointerup', 4);
    expect(game.releaseShot).toHaveBeenCalledTimes(1);
  }
  pointer(forward, 'pointercancel', 1);
  expect(keys.current.forward).toBe(false);
  act(() => root.unmount());
  container.remove();
});
