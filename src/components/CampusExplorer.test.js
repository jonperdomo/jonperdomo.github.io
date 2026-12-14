import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import CampusExplorer from './CampusExplorer';
import { campuses, startCampusGame } from './campusGame';

jest.mock('three', () => ({ WebGLRenderer: jest.fn() }));
jest.mock('./campusGame', () => ({
  campusStart: { x: 0, z: 43 },
  campusBounds: { minX: -52, maxX: 52, minZ: -47, maxZ: 49 },
  mascots: {
    dragon: { name: 'Dragon' },
    quaker: { name: 'Colonial Traveler' },
    ram: { name: 'Ram' },
    devil: { name: 'Blue Horned Character' },
    robot: { name: 'AI Robot' }
  },
  campuses: {
    drexel: {
      name: 'Drexel & Penn', location: 'Philadelphia', mascot: 'dragon',
      buildings: [
        { name: 'Mario the Magnificent', hint: 'Drexel', x: -5, z: 0 },
        { name: 'The Split Button', hint: 'Penn', x: 5, z: 0 }
      ]
    },
    unc: {
      name: 'UNC Chapel Hill', location: 'Chapel Hill', mascot: 'ram',
      buildings: [
        { name: 'Dean E. Smith Center (Dean Dome)', kind: 'arena', hint: 'Play basketball', x: 10, z: 10 },
        { name: 'Old Well', x: 0, z: 0 }
      ]
    },
    duke: {
      name: 'Duke University', location: 'Durham', mascot: 'devil',
      buildings: [
        { name: 'Duke University Chapel', interior: 'generic', x: 0, z: 0 },
        { name: 'Perkins Library', interior: 'library', x: 10, z: 0 }
      ]
    },
    shop: {
      name: 'Bookstore Test Campus', location: 'Philadelphia', mascot: 'dragon',
      buildings: [
        { name: 'Penn Bookstore', interior: 'bookstore', x: 0, z: 0 },
        { name: 'Another landmark', x: 10, z: 0 }
      ]
    },
    pitt: {
      name: 'University of Pittsburgh', location: 'Pittsburgh', mascot: 'dragon',
      buildings: [
        { name: 'Carnegie Museum of Natural History', interior: 'museum', x: 0, z: 0 },
        { name: 'Another Pitt landmark', x: 10, z: 0 }
      ]
    }
  },
  startCampusGame: jest.fn()
}));

beforeEach(() => jest.clearAllMocks());

test('identifies and automatically discovers landmarks, wins, and starts a fresh game', () => {
  jest.useFakeTimers();
  const game = { dispose: jest.fn(), jump: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(), rotate: jest.fn(), hoverLandmark: jest.fn() };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  act(() => root.render(<CampusExplorer />));
  expect(container.querySelector('canvas')).toBeNull();
  act(() => button('Drexel & Penn').click());
  const canvas = container.querySelector('canvas');
  act(() => canvas.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'Space' })));
  expect(game.jump).toHaveBeenCalledTimes(1);
  const keys = startCampusGame.mock.calls[0][3];
  expect(keys.current.jetpack).toBe(true);
  act(() => canvas.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, code: 'Space' })));
  expect(keys.current.jetpack).toBe(false);
  const jumpButton = container.querySelector('[aria-label="Jump"]');
  act(() => jumpButton.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'Space' })));
  expect(keys.current.jetpack).toBe(true);
  act(() => jumpButton.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, code: 'Space' })));
  expect(keys.current.jetpack).toBe(false);
  const update = startCampusGame.mock.calls[0][4];
  const [mario, buttonLandmark] = campuses.drexel.buildings;
  const mapMarker = container.querySelector('[aria-label="Mario the Magnificent"]');
  act(() => mapMarker.focus());
  expect(container.querySelector('.campus-landmark-hover').textContent).toContain(mario.name);
  act(() => mapMarker.blur());
  game.hoverLandmark.mockReturnValue(mario);
  act(() => canvas.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 20, clientY: 30 })));
  expect(container.querySelector('.campus-landmark-hover').textContent).toContain(mario.name);
  act(() => canvas.dispatchEvent(new MouseEvent('pointerout', { bubbles: true })));
  act(() => {
    update({ x: 0, z: 0, heading: 0, nearby: mario });
    update({ x: 0, z: 0, heading: 0, nearby: mario });
  });
  expect(game.setFound).toHaveBeenLastCalledWith(['Mario the Magnificent']);
  expect(container.textContent).toContain('1 / 2 landmarks found');
  expect(container.querySelector('.campus-landmark-notice').textContent).toContain('Mario the Magnificent');
  expect(container.querySelector('.campus-landmark-notice').textContent).toContain('Drexel');
  act(() => jest.advanceTimersByTime(5000));
  expect(container.querySelector('.campus-landmark-notice')).toBeNull();
  act(() => update({ x: 0, z: 0, heading: 0, nearby: null, landmark: null }));
  act(() => update({ x: 0, z: 0, heading: 0, nearby: null, landmark: mario }));
  expect(container.querySelector('.campus-landmark-notice').textContent).toContain('Mario the Magnificent');
  expect(container.querySelector('.campus-landmark-notice').textContent).not.toContain('DISCOVERED');
  act(() => update({ x: 5, z: 0, heading: 0, nearby: buttonLandmark }));
  expect(game.setFound).toHaveBeenLastCalledWith(['Mario the Magnificent', 'The Split Button']);
  expect(container.textContent).toContain('Adventure complete!');
  expect(container.querySelector('canvas')).toBeNull();
  expect(game.dispose).toHaveBeenCalledTimes(1);
  act(() => button('Drexel & Penn').click());
  expect(container.textContent).toContain('0 / 2 landmarks found');
  expect(container.textContent).not.toContain('Adventure complete!');
  act(() => root.unmount());
  expect(game.dispose).toHaveBeenCalledTimes(2);
  container.remove();
  jest.useRealTimers();
});

test('starts a new Duke landmark hunt from the campus menu', () => {
  const game = { dispose: jest.fn(), jump: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(), rotate: jest.fn() };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<CampusExplorer />));
  const duke = Array.from(container.querySelectorAll('button')).find(button => button.textContent.includes('Duke University'));
  act(() => duke.click());
  expect(startCampusGame).toHaveBeenCalledWith(expect.anything(), expect.anything(), campuses.duke, expect.anything(), expect.any(Function));
  expect(container.textContent).toContain('Duke University Chapel');
  expect(container.textContent).toContain('0 / 2 landmarks found');
  act(() => root.unmount());
  container.remove();
});

test('enters and leaves the court without losing landmark progress and can revisit it', () => {
  const game = {
    dispose: jest.fn(), jump: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(), rotate: jest.fn(),
    enterCourt: jest.fn(), exitCourt: jest.fn(), shoot: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  act(() => root.render(<CampusExplorer />));
  act(() => button('UNC Chapel Hill').click());
  const update = startCampusGame.mock.calls[0][4];
  const [arena, well] = campuses.unc.buildings;
  game.enterCourt.mockImplementation(() => update({ x: 0, z: 7, heading: 0, nearby: null, inCourt: true, inLibrary: false }));
  game.exitCourt.mockImplementation(() => update({ x: 10, z: 10, heading: 0, nearby: arena, inCourt: false, inLibrary: false }));
  act(() => update({ x: 10, z: 10, heading: 0, nearby: arena }));
  expect(container.textContent).toContain('1 / 2 landmarks found');
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyE' })));
  expect(game.enterCourt).toHaveBeenCalledTimes(1);
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(container.textContent).toContain('Points: 0');
  expect(container.textContent).not.toContain('H-O-R-S-E');
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyF' })));
  expect(game.shoot).toHaveBeenCalledTimes(1);
  act(() => update({ x: 10, z: 10, heading: 0, nearby: arena, inCourt: false, score: 2, skatePoints: 100 }));
  expect(container.textContent).not.toContain('Points:');
  act(() => update({ x: 10, z: 10, heading: 0, nearby: arena }));
  act(() => button('Enter Dean').click());
  expect(game.enterCourt).toHaveBeenCalledTimes(2);
  act(() => button('Exit to campus').click());
  act(() => update({ x: 0, z: 0, heading: 0, nearby: well, score: 2, skatePoints: 100 }));
  expect(container.textContent).toContain('Adventure complete!');
  expect(container.textContent).toContain('Basketball bonus: 2 points');
  expect(container.textContent).toContain('Skate trick bonus: 100 points');
  act(() => button('UNC Chapel Hill').click());
  expect(game.setScores).toHaveBeenLastCalledWith({ basketball: 0, skate: 0 });
  act(() => root.unmount());
  container.remove();
});

test('automatically discovers a library and uses the keyboard to enter and exit', () => {
  const game = {
    dispose: jest.fn(), jump: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(), rotate: jest.fn(),
    enterLibrary: jest.fn(), exitLibrary: jest.fn(), toggleSkate: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  const press = (element, code) => element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code }));
  act(() => root.render(<CampusExplorer />));
  act(() => button('Duke University').click());
  const canvas = container.querySelector('canvas');
  const update = startCampusGame.mock.calls[0][4];
  const landmark = campuses.duke.buildings[1];
  game.enterLibrary.mockImplementation(() => update({ x: 0, z: 18, heading: 0, nearby: null, inCourt: false, inLibrary: true }));
  game.exitLibrary.mockImplementation(() => update({ x: 10, z: 0, heading: 0, nearby: landmark, inCourt: false, inLibrary: false }));
  act(() => press(canvas, 'KeyB'));
  expect(game.toggleSkate).toHaveBeenCalledTimes(1);
  act(() => update({ x: 10, z: 0, heading: 0, nearby: landmark }));
  expect(game.setFound).toHaveBeenCalledWith(['Perkins Library']);
  act(() => press(canvas, 'Enter'));
  expect(game.enterLibrary).toHaveBeenCalledTimes(1);
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  act(() => press(canvas, 'Escape'));
  expect(game.exitLibrary).toHaveBeenCalledTimes(1);
  act(() => root.unmount());
  container.remove();
});

test('enters the bookstore directly and exits to campus', () => {
  const game = {
    dispose: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(),
    enterBookstore: jest.fn(), exitLibrary: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<CampusExplorer />));
  act(() => Array.from(container.querySelectorAll('button')).find(button => button.textContent.includes('Bookstore Test Campus')).click());
  const update = startCampusGame.mock.calls[0][4];
  game.enterBookstore.mockImplementation(() => update({ x: 0, z: 18, heading: 0, nearby: null, inCourt: false, inLibrary: true }));
  game.exitLibrary.mockImplementation(() => update({ x: 0, z: 0, heading: 0, nearby: campuses.shop.buildings[0], inCourt: false, inLibrary: false }));
  act(() => update({ x: 0, z: 0, heading: 0, nearby: campuses.shop.buildings[0] }));
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyE' })));
  expect(game.enterBookstore).toHaveBeenCalledTimes(1);
  expect(container.textContent).toContain('Explore Penn Bookstore');
  act(() => update({ x: 0, z: 0, heading: 0, nearby: campuses.shop.buildings[0], inCourt: false, inLibrary: false }));
  expect(container.textContent).not.toContain('Escape to exit');
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'KeyE' })));
  expect(game.enterBookstore).toHaveBeenCalledTimes(2);
  act(() => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code: 'Escape' })));
  expect(game.exitLibrary).toHaveBeenCalledTimes(1);
  expect(container.textContent).not.toContain('Escape to exit');
  act(() => root.unmount());
  container.remove();
});

test('visits coffee shops without affecting landmark progress and carries and drinks coffee', () => {
  const game = {
    dispose: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(),
    setCoffee: jest.fn(), enterCoffeeShop: jest.fn(), exitLibrary: jest.fn(), getCoffee: jest.fn(), drinkCoffee: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  const press = code => container.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, code }));
  act(() => root.render(<CampusExplorer />));
  act(() => button('Drexel & Penn').click());
  const update = startCampusGame.mock.calls[0][4];
  const shop = { name: 'Coffee Shop 1', interior: 'coffee', x: 0, z: 0 };
  game.enterCoffeeShop.mockImplementation(() => update({ nearby: null, inLibrary: true, inCoffeeShop: true, coffeeAvailable: false, hasCoffee: false }));
  game.getCoffee.mockImplementation(() => update({ nearby: null, inLibrary: true, inCoffeeShop: true, coffeeAvailable: true, hasCoffee: true }));
  game.exitLibrary.mockImplementation(() => update({ nearby: shop, inLibrary: false, inCoffeeShop: false, hasCoffee: true }));
  act(() => update({ nearby: shop, landmark: null }));
  expect(container.textContent).toContain('0 / 2 landmarks found');
  expect(game.setFound).toHaveBeenLastCalledWith([]);
  act(() => press('KeyE'));
  expect(game.enterCoffeeShop).toHaveBeenCalledTimes(1);
  expect(button('Get coffee').disabled).toBe(true);
  act(() => press('KeyF'));
  expect(game.getCoffee).not.toHaveBeenCalled();
  act(() => update({ nearby: null, inLibrary: true, inCoffeeShop: true, coffeeAvailable: true, hasCoffee: false }));
  act(() => press('KeyF'));
  expect(game.getCoffee).toHaveBeenCalledTimes(1);
  expect(button('Drink coffee')).toBeDefined();
  act(() => press('Escape'));
  expect(game.exitLibrary).toHaveBeenCalledTimes(1);
  act(() => {
    const select = container.querySelector('[aria-label="Switch campuses"]');
    select.value = 'unc';
    select.dispatchEvent(new Event('change', { bubbles: true }));
  });
  expect(game.setCoffee).toHaveBeenCalledWith(true);
  game.drinkCoffee.mockImplementation(() => startCampusGame.mock.calls[1][4]({ nearby: null, hasCoffee: true, drinking: true }));
  act(() => press('KeyQ'));
  expect(game.drinkCoffee).toHaveBeenCalledTimes(1);
  expect(button('Drinking').disabled).toBe(true);
  act(() => startCampusGame.mock.calls[1][4]({ nearby: null, hasCoffee: false, drinking: false }));
  expect(button('Drink coffee')).toBeUndefined();
  act(() => root.unmount());
  container.remove();
});

test('enters other campus buildings without counting scenery as landmarks', () => {
  const game = {
    dispose: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(),
    enterBuilding: jest.fn(), exitLibrary: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  act(() => root.render(<CampusExplorer />));
  act(() => button('Duke University').click());
  const update = startCampusGame.mock.calls[0][4];
  const building = { name: 'Campus Building 1', interior: 'generic' };
  game.enterBuilding.mockImplementation(() => update({ nearby: null, inLibrary: true }));
  game.exitLibrary.mockImplementation(() => update({ nearby: building, inLibrary: false }));
  act(() => update({ nearby: building, landmark: null }));
  act(() => button('Enter Campus Building 1').click());
  expect(game.enterBuilding).toHaveBeenCalledTimes(1);
  expect(container.textContent).toContain('Explore Campus Building 1');
  expect(container.textContent).toContain('0 / 2 landmarks found');
  act(() => button('Exit to campus').click());
  act(() => update({ nearby: campuses.duke.buildings[0] }));
  expect(container.textContent).toContain('1 / 2 landmarks found');
  act(() => button('Enter Duke University Chapel').click());
  expect(game.enterBuilding).toHaveBeenCalledTimes(2);
  act(() => root.unmount());
  container.remove();
});

test('enters the Carnegie Museum from its landmark prompt', () => {
  const game = {
    dispose: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn(),
    enterBuilding: jest.fn()
  };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  act(() => root.render(<CampusExplorer />));
  act(() => button('University of Pittsburgh').click());
  const update = startCampusGame.mock.calls[0][4];
  game.enterBuilding.mockImplementation(() => update({ nearby: null, inLibrary: true }));
  act(() => update({ nearby: campuses.pitt.buildings[0] }));
  act(() => button('Enter Carnegie Museum').click());
  expect(game.enterBuilding).toHaveBeenCalledTimes(1);
  expect(container.textContent).toContain('Explore Carnegie Museum of Natural History');
  act(() => root.unmount());
  container.remove();
});

test('switches mascots and campuses while preserving each campus hunt', () => {
  const game = { dispose: jest.fn(), focus: jest.fn(), setFound: jest.fn(), setScores: jest.fn(), setMascot: jest.fn() };
  startCampusGame.mockReturnValue(game);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const button = text => Array.from(container.querySelectorAll('button')).find(item => item.textContent.includes(text));
  const change = (selector, value) => {
    const select = container.querySelector(selector);
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
  };
  act(() => root.render(<CampusExplorer />));
  act(() => button('Drexel & Penn').click());
  expect(container.textContent).toContain('PLAYING AS Dragon');
  expect(game.setMascot).toHaveBeenLastCalledWith('dragon');
  act(() => change('[aria-label="Choose mascot"]', 'quaker'));
  expect(container.textContent).toContain('PLAYING AS Colonial Traveler');
  expect(game.setMascot).toHaveBeenLastCalledWith('quaker');
  act(() => change('[aria-label="Choose mascot"]', 'robot'));
  expect(container.textContent).toContain('PLAYING AS AI Robot');
  expect(game.setMascot).toHaveBeenLastCalledWith('robot');
  const update = startCampusGame.mock.calls[0][4];
  act(() => update({ x: 0, z: 0, heading: 0, nearby: campuses.drexel.buildings[0], score: 4, skatePoints: 125, skating: true }));
  expect(container.textContent).toContain('Basketball: 4');
  expect(container.textContent).toContain('Skate: 125');
  expect(container.textContent).not.toContain('Skateboard on');
  act(() => update({ x: 0, z: 0, heading: 0, nearby: null, skating: true, skateState: 'grinding' }));
  expect(container.textContent).toContain('Grinding!');
  act(() => change('[aria-label="Switch campuses"]', 'unc'));
  expect(game.dispose).toHaveBeenCalledTimes(1);
  expect(game.setMascot).toHaveBeenLastCalledWith('ram');
  expect(container.textContent).toContain('PLAYING AS Ram');
  expect(container.textContent).toContain('0 / 2 landmarks found');
  act(() => change('[aria-label="Switch campuses"]', 'drexel'));
  expect(game.setFound).toHaveBeenLastCalledWith(['Mario the Magnificent']);
  expect(game.setScores).toHaveBeenLastCalledWith({ basketball: 4, skate: 125 });
  expect(game.setMascot).toHaveBeenLastCalledWith('dragon');
  expect(container.textContent).toContain('1 / 2 landmarks found');
  act(() => root.unmount());
  container.remove();
});
