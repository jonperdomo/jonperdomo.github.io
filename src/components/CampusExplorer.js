import React, { useEffect, useRef, useState } from 'react';
import { WebGLRenderer } from 'three';
import { campusBounds, campusStart, campuses, mascots, startCampusGame } from './campusGame';
import './CampusExplorer.css';

const keyActions = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'run', ShiftRight: 'run'
};

function CampusExplorer() {
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState(false);
  const [found, setFound] = useState([]);
  const [progress, setProgress] = useState({});
  const [scores, setScores] = useState({ basketball: 0, skate: 0 });
  const [mascot, setMascot] = useState('dragon');
  const [inCourt, setInCourt] = useState(false);
  const [inLibrary, setInLibrary] = useState(false);
  const [inCoffeeShop, setInCoffeeShop] = useState(false);
  const [hasCoffee, setHasCoffee] = useState(false);
  const [drinking, setDrinking] = useState(false);
  const [interiorName, setInteriorName] = useState('');
  const [position, setPosition] = useState({ ...campusStart, heading: 0, nearby: null });
  const [notice, setNotice] = useState(null);
  const [hoveredLandmark, setHoveredLandmark] = useState(null);
  const [victory, setVictory] = useState('');
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const foundRef = useRef(found);
  const scoresRef = useRef(scores);
  const selectedRef = useRef(selected);
  const coffeeRef = useRef(hasCoffee);
  const nearbyRef = useRef(null);
  const drag = useRef(null);
  const keys = useRef({});
  const campus = selected ? campuses[selected] : null;
  foundRef.current = found;
  scoresRef.current = scores;
  selectedRef.current = selected;
  coffeeRef.current = hasCoffee;

  useEffect(() => {
    if (!campus) return undefined;
    keys.current = {};
    setError(false);
    let renderer;
    try {
      renderer = new WebGLRenderer({ canvas: canvasRef.current, antialias: true });
    } catch (err) {
      console.error('Unable to start Campus Landmarks Game:', err);
      setError(true);
      return undefined;
    }
    const campusId = selectedRef.current;
    let active = true;
    gameRef.current = startCampusGame(renderer, canvasRef.current, campus, keys, update => {
      if (!active) return;
      setPosition(update);
      const landmark = update.landmark === undefined ? update.nearby : update.landmark;
      if ((landmark ? landmark.name : null) !== nearbyRef.current) {
        nearbyRef.current = landmark ? landmark.name : null;
        if (landmark) setNotice({ ...landmark, discovered: !foundRef.current.includes(landmark.name) });
      }
      if (typeof update.inCourt === 'boolean') setInCourt(update.inCourt);
      if (typeof update.inLibrary === 'boolean') setInLibrary(update.inLibrary);
      if (typeof update.inCoffeeShop === 'boolean') setInCoffeeShop(update.inCoffeeShop);
      if (typeof update.hasCoffee === 'boolean') {
        coffeeRef.current = update.hasCoffee;
        setHasCoffee(update.hasCoffee);
      }
      if (typeof update.drinking === 'boolean') setDrinking(update.drinking);
      if (typeof update.score === 'number' && typeof update.skatePoints === 'number') {
        const nextScores = { basketball: update.score, skate: update.skatePoints };
        scoresRef.current = nextScores;
        setScores(current => current.basketball === nextScores.basketball && current.skate === nextScores.skate ? current : nextScores);
        setProgress(current => {
          const previous = current[campusId] || { found: [], basketball: 0, skate: 0 };
          if (previous.basketball === nextScores.basketball && previous.skate === nextScores.skate) return current;
          return { ...current, [campusId]: { ...previous, ...nextScores } };
        });
      }
      if (update.nearby && campus.buildings.some(building => building.name === update.nearby.name) && !foundRef.current.includes(update.nearby.name)) {
        const next = [...foundRef.current, update.nearby.name];
        foundRef.current = next;
        gameRef.current.setFound(next);
        setFound(next);
        if (update.nearby.kind !== 'arena' && !update.nearby.court && !update.nearby.interior) {
          setPosition(current => ({ ...current, nearby: null }));
        }
        if (next.length === campus.buildings.length) {
          active = false;
          setProgress(current => {
            const remaining = { ...current };
            delete remaining[campusId];
            return remaining;
          });
          setVictory(`You found ${update.nearby.name} and every landmark at ${campus.name}! Basketball bonus: ${scoresRef.current.basketball} points · Skate trick bonus: ${scoresRef.current.skate} points.`);
          setSelected(null);
        } else {
          setProgress(current => ({ ...current, [campusId]: { ...scoresRef.current, ...current[campusId], found: next } }));
        }
      }
    });
    gameRef.current.setFound(foundRef.current);
    gameRef.current.setScores(scoresRef.current);
    if (coffeeRef.current) gameRef.current.setCoffee(true);
    return () => {
      active = false;
      if (gameRef.current) gameRef.current.dispose();
      gameRef.current = null;
      keys.current = {};
      drag.current = null;
    };
  }, [campus]);

  useEffect(() => {
    if (gameRef.current) gameRef.current.setMascot(mascot);
  }, [campus, mascot]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const start = id => {
    const saved = progress[id] || { found: [], basketball: 0, skate: 0 };
    setFound(saved.found);
    setScores({ basketball: saved.basketball, skate: saved.skate });
    setMascot(campuses[id].mascot);
    setInCourt(false);
    setInLibrary(false);
    setInCoffeeShop(false);
    setDrinking(false);
    setInteriorName('');
    setNotice(null);
    setHoveredLandmark(null);
    nearbyRef.current = null;
    setPosition({ ...campusStart, heading: 0, nearby: null });
    setVictory('');
    setSelected(id);
  };
  const openLandmark = () => {
    const landmark = position.nearby;
    if (!landmark || !gameRef.current || inCourt || inLibrary) return;
    keys.current = {};
    setNotice(null);
    setHoveredLandmark(null);
    gameRef.current.focus(landmark);
    setInteriorName(landmark.name);
    if (landmark.kind === 'arena' || landmark.court) {
      gameRef.current.enterCourt();
    } else if (landmark.interior) {
      if (landmark.interior === 'coffee') gameRef.current.enterCoffeeShop();
      else if (landmark.interior === 'bookstore') gameRef.current.enterBookstore();
      else if (landmark.interior === 'generic' || landmark.interior === 'museum') gameRef.current.enterBuilding();
      else gameRef.current.enterLibrary();
    } else {
      gameRef.current.focus(null);
    }
    canvasRef.current.focus();
  };
  const exitCourt = () => {
    gameRef.current.exitCourt();
    canvasRef.current.focus();
  };
  const exitLibrary = () => {
    gameRef.current.exitLibrary();
    canvasRef.current.focus();
  };
  const toggleSkate = () => {
    gameRef.current.toggleSkate();
    canvasRef.current.focus();
  };
  const onKeyDown = event => {
    const action = keyActions[event.code];
    if (action || ['Space', 'KeyE', 'Enter', 'Escape'].includes(event.code) ||
        (!inCourt && !inLibrary && event.code === 'KeyB') ||
        ((inCourt || inCoffeeShop) && event.code === 'KeyF') || (hasCoffee && event.code === 'KeyQ')) {
      event.preventDefault();
      if (action) keys.current[action] = true;
      if (event.code === 'Space') {
        keys.current.jetpack = true;
        if (!event.repeat && gameRef.current) gameRef.current.jump();
      }
      if ((event.code === 'KeyE' || event.code === 'Enter') && !event.repeat && !inCourt && !inLibrary) openLandmark();
      if (event.code === 'KeyB' && !event.repeat && !inCourt && !inLibrary) toggleSkate();
      if (event.code === 'KeyF' && !event.repeat && inCourt && gameRef.current) gameRef.current.shoot();
      if (event.code === 'KeyF' && !event.repeat && inCoffeeShop && position.coffeeAvailable && !hasCoffee && gameRef.current) gameRef.current.getCoffee();
      if (event.code === 'KeyQ' && !event.repeat && hasCoffee && !drinking && gameRef.current) gameRef.current.drinkCoffee();
      if (event.code === 'Escape' && !event.repeat && inCourt) exitCourt();
      if (event.code === 'Escape' && !event.repeat && inLibrary) exitLibrary();
    }
  };
  const onKeyUp = event => {
    if (event.code === 'Space') {
      event.preventDefault();
      keys.current.jetpack = false;
    }
    const action = keyActions[event.code];
    if (action) {
      event.preventDefault();
      keys.current[action] = false;
    }
  };
  const pressControl = (event, action) => {
    event.preventDefault();
    canvasRef.current.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (action === 'jump') {
      keys.current.jetpack = true;
      if (gameRef.current) gameRef.current.jump();
    } else {
      keys.current[action] = true;
    }
  };
  const releaseControl = action => {
    if (action === 'jump') keys.current.jetpack = false;
    else keys.current[action] = false;
  };
  const pointStyle = (x, z) => ({
    left: `${10 + (x - campusBounds.minX) / (campusBounds.maxX - campusBounds.minX) * 80}%`,
    top: `${10 + (z - campusBounds.minZ) / (campusBounds.maxZ - campusBounds.minZ) * 80}%`
  });

  return (
    <section className="CampusExplorer">
      <div className="campus-container">
        <p className="campus-eyebrow">A LITTLE ADVENTURE</p>
        <h2>Campus Landmarks Game</h2>
        <p className="campus-intro">Find the landmarks to complete your campus adventure. They are discovered automatically as you approach.</p>
        {!campus ? (
          <div className="campus-menu">
            {victory && <p className="campus-victory" role="status">Adventure complete! {victory}</p>}
            <h3>Choose your campus</h3>
            <div className="campus-selector">
              {Object.entries(campuses).map(([id, option]) => (
                <button key={id} type="button" onClick={() => start(id)}>
                  <strong>{option.name}</strong><span>{option.location} · {option.buildings.length} landmarks</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="campus-game" style={{ '--campus-accent': campus.accent }}>
              <div className="campus-game-heading">
                <div><span>NOW EXPLORING</span><strong>{inCourt || inLibrary ? interiorName : campus.name}</strong><span>PLAYING AS {mascots[mascot].name}</span></div>
                <p>{found.length} / {campus.buildings.length} landmarks found · Basketball: {scores.basketball} · Skate: {scores.skate}</p>
                <button type="button" onClick={() => setSelected(null)}>Main menu</button>
              </div>
              <div className="campus-game-options">
                <label>Campus
                  <select aria-label="Switch campuses" value={selected} onChange={event => start(event.target.value)}>
                    {Object.entries(campuses).map(([id, option]) => <option key={id} value={id}>{option.name}</option>)}
                  </select>
                </label>
                <label>Mascot
                  <select aria-label="Choose mascot" value={mascot} onChange={event => setMascot(event.target.value)}>
                    {Object.entries(mascots).map(([id, option]) => <option key={id} value={id}>{option.name}</option>)}
                  </select>
                </label>
              </div>
              <div className="campus-viewport">
                <canvas ref={canvasRef} tabIndex="0"
                  aria-label={inCourt ? 'Basketball court. Press F to shoot, or walk to the door to exit.' :
                    inLibrary ? `${interiorName}. Use WASD or arrow keys to explore and Escape to exit.` :
                      `${campus.name} game. Use WASD or arrow keys to move, B to skateboard, Space to jump, and Enter to visit a building.`}
                  onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={() => { keys.current = {}; }}
                  onPointerDown={event => {
                    setHoveredLandmark(null);
                    event.currentTarget.focus();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
                  }}
                  onPointerMove={event => {
                    if (drag.current && drag.current.id === event.pointerId && gameRef.current) {
                      gameRef.current.rotate(event.clientX - drag.current.x, event.clientY - drag.current.y);
                      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
                    } else if (!drag.current && gameRef.current) {
                      setHoveredLandmark(gameRef.current.hoverLandmark(event.clientX, event.clientY));
                    }
                  }}
                  onPointerLeave={() => setHoveredLandmark(null)}
                  onPointerUp={() => { drag.current = null; }}
                  onPointerCancel={() => { drag.current = null; }}
                  onLostPointerCapture={() => { drag.current = null; }} />
                {error ? <p className="campus-error" role="alert">The 3D game could not start. Please check that your browser supports WebGL and try again.</p> : (
                  <>
                    {!inCourt && !inLibrary && <div className="campus-map" aria-label="North-up campus map">
                      <span className="campus-map-north">N</span>
                      {campus.buildings.map(landmark => (
                        <button key={landmark.name} type="button" title={landmark.name} aria-label={landmark.name}
                          className={`campus-map-dot${found.includes(landmark.name) ? ' found' : ''}`}
                          style={pointStyle(landmark.x, landmark.z)}
                          onMouseEnter={() => setHoveredLandmark(landmark)}
                          onMouseLeave={() => setHoveredLandmark(null)}
                          onFocus={() => setHoveredLandmark(landmark)}
                          onBlur={() => setHoveredLandmark(null)}
                          onClick={() => setHoveredLandmark(landmark)} />
                      ))}
                      <span className="campus-map-player" style={{ ...pointStyle(position.x, position.z), transform: `translate(-50%, -50%) rotate(${-position.heading}rad)` }}>▲</span>
                    </div>}
                    {!inCourt && !inLibrary && hoveredLandmark && <div className="campus-landmark-hover">
                      <strong>{hoveredLandmark.name}</strong>{hoveredLandmark.hint && <span>{hoveredLandmark.hint}</span>}
                    </div>}
                    {!inCourt && !inLibrary && notice && <div className="campus-landmark-notice" role="status">
                      <span>{notice.discovered ? 'LANDMARK DISCOVERED' : 'LANDMARK'}</span>
                      <strong>{notice.name}</strong>
                      {notice.hint && <span>{notice.hint}</span>}
                    </div>}
                    {inCourt && <div className="campus-court-hud">
                      <strong>Points: {scores.basketball}</strong>
                      <span>{position.message || 'Face the hoop and shoot.'}</span>
                      <span>F to shoot · Walk to the door behind you to exit</span>
                      <div>
                        <button type="button" onClick={() => { gameRef.current.shoot(); canvasRef.current.focus(); }}>Shoot · F</button>
                        <button type="button" onClick={exitCourt}>Exit to campus · Esc</button>
                      </div>
                    </div>}
                    {inCoffeeShop && <div className="campus-court-hud">
                      <strong>Visit the coffee counter</strong>
                      <span>{hasCoffee ? 'You have a coffee.' : position.coffeeAvailable ? 'Free coffee is ready.' : 'Walk to the counter to get coffee.'}</span>
                      <div>
                        <button type="button" disabled={!position.coffeeAvailable || hasCoffee} onClick={() => { gameRef.current.getCoffee(); canvasRef.current.focus(); }}>Get coffee · F</button>
                        <button type="button" onClick={exitLibrary}>Exit to campus · Esc</button>
                      </div>
                    </div>}
                    {inLibrary && !inCoffeeShop && <div className="campus-court-hud">
                      <strong>Explore {interiorName}</strong>
                      <span>Explore inside · Escape to exit</span>
                      <div><button type="button" onClick={exitLibrary}>Exit to campus · Esc</button></div>
                    </div>}
                    {!inCourt && !inLibrary && (position.skateState === 'grinding' || position.skateState === 'ramp') &&
                      <p className="campus-skate-hud">{position.skateState === 'grinding' ? 'Grinding!' : 'Ramp launch!'}</p>}
                    {!inCourt && !inLibrary && position.nearby &&
                      (position.nearby.kind === 'arena' || position.nearby.court || position.nearby.interior) &&
                      <button className="campus-prompt" type="button" onClick={openLandmark}>Enter {position.nearby.name} · Enter / E</button>}
                    {hasCoffee && <button className="campus-coffee-button" type="button" disabled={drinking}
                      onClick={() => { gameRef.current.drinkCoffee(); canvasRef.current.focus(); }}>
                      {drinking ? 'Drinking…' : 'Drink coffee · Q'}
                    </button>}
                  </>
                )}
              </div>
              <div className="campus-game-footer">
                <div><strong>{inCourt ? 'Basketball' : inLibrary ? 'Inside' : 'Explore'}</strong><span>{inCourt ? 'F to shoot · Walk through the door or press Escape to exit' : inLibrary ? 'WASD / arrows to explore · Escape to exit' : 'WASD / arrows to move · Drag to look · Shift to run · B to skate · Space to jump / flip · Enter to go inside'}</span></div>
                <div><strong>Landmarks</strong><span>{campus.buildings.map(landmark => `${found.includes(landmark.name) ? '✓ ' : ''}${landmark.name}`).join(' · ')}</span></div>
              </div>
            </div>
            {!error && <div className="campus-touch" aria-label="Game controls">
              {!inCourt && !inLibrary && <button type="button" onClick={toggleSkate} aria-pressed={!!position.skating}>{position.skating ? 'Walk' : 'Skate'} · B</button>}
              {[
                ['forward', '↑', 'Move forward'], ['left', '←', 'Move left'],
                ['back', '↓', 'Move backward'], ['right', '→', 'Move right'],
                ['run', 'Run', 'Run'], ['jump', 'Jump', 'Jump']
              ].map(([action, label, name]) => (
                <button key={action} type="button" aria-label={name}
                  onPointerDown={event => pressControl(event, action)}
                  onPointerUp={() => releaseControl(action)}
                  onPointerCancel={() => releaseControl(action)}
                  onLostPointerCapture={() => releaseControl(action)}
                  onKeyDown={event => {
                    if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) {
                      event.preventDefault();
                      if (action === 'jump') {
                        keys.current.jetpack = true;
                        if (gameRef.current) gameRef.current.jump();
                      } else {
                        keys.current[action] = true;
                      }
                    }
                  }}
                  onKeyUp={event => {
                    if (event.code === 'Space' || event.code === 'Enter') {
                      event.preventDefault();
                      releaseControl(action);
                    }
                  }}
                  onBlur={() => releaseControl(action)}>{label}</button>
              ))}
            </div>}
          </>
        )}
        <p className="campus-note">These stylized scenes are inspired by each campus, not exact maps. Gold markers show where to find landmarks.</p>
      </div>
    </section>
  );
}

export default CampusExplorer;
