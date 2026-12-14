import React, { useEffect, useRef, useState } from 'react';
import { WebGLRenderer } from 'three';
import { campuses, mascots, raceCampus, startCampusGame } from './campusGame';
import { createGameAudio } from './gameAudio';
import { maxRaceSpeed, vehicles } from './racing';
import './CampusExplorer.css';
import './ArcadeGames.css';

const storageKey = 'arcade-previous-vehicle-race-v3';
const directions = {
  KeyW: 'forward', ArrowUp: 'forward',
  KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right'
};

function readPreviousRun() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return null;
    const run = JSON.parse(saved);
    if (!run || !Object.prototype.hasOwnProperty.call(vehicles, run.vehicle) || !Array.isArray(run.samples) || run.samples.length < 2 ||
        !run.samples.every((sample, index) => sample &&
          ['time', 'x', 'y', 'z', 'heading'].every(key => Number.isFinite(sample[key])) &&
          sample.time >= 0 && (!index || sample.time > run.samples[index - 1].time))) {
      throw new Error('Invalid saved race');
    }
    return run;
  } catch (error) {
    console.warn('Unable to load the previous race:', error);
    return null;
  }
}

function ArcadeGames({ menuResetVersion }) {
  const [gameType, setGameType] = useState(null);
  const [mascot, setMascot] = useState('dragon');
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState({});
  const [error, setError] = useState(false);
  const [previousRun, setPreviousRun] = useState(readPreviousRun);
  const [racingWithGhost, setRacingWithGhost] = useState(false);
  const [firstPerson, setFirstPerson] = useState(false);
  const [raceTime, setRaceTime] = useState('day');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const previousRef = useRef(previousRun);
  const mascotRef = useRef(mascot);
  const gameRef = useRef(null);
  const audioRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const canvasRef = useRef(null);
  const keys = useRef({});
  const drag = useRef(null);
  previousRef.current = previousRun;
  mascotRef.current = mascot;
  soundEnabledRef.current = soundEnabled;

  useEffect(() => {
    setGameType(null);
  }, [menuResetVersion]);

  useEffect(() => {
    if (!gameType) return undefined;
    setError(false);
    setStatus({});
    keys.current = {};
    let renderer;
    try {
      renderer = new WebGLRenderer({ canvas: canvasRef.current, antialias: true });
    } catch (err) {
      console.error('Unable to start the game:', err);
      setError(true);
      return undefined;
    }
    let active = true;
    const audio = createGameAudio(soundEnabledRef.current);
    audioRef.current = audio;
    const campus = gameType === 'racing' ? raceCampus : campuses.drexel;
    const game = startCampusGame(renderer, canvasRef.current, campus, keys, update => {
      if (!active) return;
      setStatus(update);
      if (gameType === 'racing' && update.replay) {
        const run = { vehicle: 'sedan', samples: update.replay };
        previousRef.current = run;
        setPreviousRun(run);
        try {
          localStorage.setItem(storageKey, JSON.stringify(run));
        } catch (err) {
          console.warn('Unable to save the previous race:', err);
        }
      }
    }, audio.play);
    gameRef.current = game;
    game.setMascot(mascotRef.current);
    if (gameType === 'racing') {
      setFirstPerson(false);
      setRaceTime('day');
      setRacingWithGhost(!!previousRef.current);
      game.startRace(previousRef.current, 'sedan');
    } else {
      game.focus(campuses.drexel.buildings.find(building => building.courtTheme === 'drexel'));
      game.enterCourt(true);
    }
    canvasRef.current.focus();
    return () => {
      active = false;
      game.dispose();
      audio.dispose();
      if (gameRef.current === game) gameRef.current = null;
      if (audioRef.current === audio) audioRef.current = null;
      keys.current = {};
      drag.current = null;
    };
  }, [gameType, attempt]);

  useEffect(() => {
    if (gameRef.current) gameRef.current.setMascot(mascot);
  }, [mascot]);

  const toggleRaceView = () => {
    if (gameRef.current) setFirstPerson(gameRef.current.toggleRaceView());
  };
  const toggleSkate = () => {
    if (gameRef.current) gameRef.current.toggleSkate();
  };
  const releaseShot = () => {
    if (!gameRef.current) return;
    gameRef.current.releaseShot();
    setStatus(current => ({ ...current, shotPower: null }));
  };

  const onKeyDown = event => {
    const action = directions[event.code];
    if (action || (gameType === 'shootaround' && ['KeyB', 'KeyC', 'KeyF', 'Space'].includes(event.code)) ||
        (gameType === 'racing' && event.code === 'KeyV')) {
      event.preventDefault();
      if (action) keys.current[action] = true;
      if (gameType === 'shootaround' && event.code === 'Space') keys.current.jetpack = true;
      if (!event.repeat && gameType === 'racing' && event.code === 'KeyV') toggleRaceView();
      if (!event.repeat && gameRef.current && gameType === 'shootaround') {
        if (event.code === 'KeyF') gameRef.current.startChargingShot();
        if (event.code === 'Space') gameRef.current.jump();
        if (event.code === 'KeyB') toggleSkate();
        if (event.code === 'KeyC') {
          const choices = Object.keys(mascots);
          setMascot(current => choices[(choices.indexOf(current) + 1) % choices.length]);
        }
      }
    }
  };
  const onKeyUp = event => {
    if (gameType === 'shootaround' && event.code === 'KeyF') {
      event.preventDefault();
      releaseShot();
    }
    if (gameType === 'shootaround' && event.code === 'Space') {
      event.preventDefault();
      keys.current.jetpack = false;
    }
    const action = directions[event.code];
    if (action) {
      event.preventDefault();
      keys.current[action] = false;
    }
  };
  const pressControl = (event, action) => {
    event.preventDefault();
    canvasRef.current.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    keys.current[action] = true;
  };
  const restart = () => setAttempt(value => value + 1);
  const seconds = Number.isFinite(status.time) ? status.time.toFixed(1) : '0.0';
  const shotPower = typeof status.shotPower === 'number' ? Math.round(status.shotPower * 100) : 0;
  const maxMph = Math.round(maxRaceSpeed * 2.23694);
  const mph = Math.round((status.speed || 0) * 2.23694);

  return (
    <section className="CampusExplorer ArcadeGames"
      onPointerDownCapture={() => { if (audioRef.current) audioRef.current.unlock(); }}
      onClickCapture={() => { if (audioRef.current) audioRef.current.unlock(); }}
      onKeyDownCapture={() => { if (audioRef.current) audioRef.current.unlock(); }}>
      <div className="campus-container">
        <h2>Games</h2>
        <p className="campus-intro">Web-based games I developed with JavaScript and Three.js.</p>
        {!gameType ?
          <div className="campus-selector">
            <button type="button" onClick={() => setGameType('shootaround')}>
              <strong>Shoot Around</strong><span>Practice your shots on the court.</span>
            </button>
            <button type="button" onClick={() => setGameType('racing')}>
              <strong>Racing Game</strong><span>Race the clock, avoid traffic, and chase your previous run.</span>
            </button>
          </div> : <>
          <div className="campus-game" style={{ '--campus-accent': '#f3d288' }}>
            <div className="campus-game-heading">
              <div><span>NOW PLAYING</span><strong>{gameType === 'racing' ? 'Racing Game' : 'Shoot Around'}</strong></div>
              <div className="arcade-game-actions">
                {gameType === 'racing' && <button type="button" onClick={restart}>Restart race</button>}
                <button type="button" onClick={() => setGameType(gameType === 'racing' ? 'shootaround' : 'racing')}>
                  {gameType === 'racing' ? 'Play Shoot Around' : 'Play Racing Game'}
                </button>
                <button type="button" onClick={() => setGameType(null)}>Main menu</button>
              </div>
            </div>
            <div className="campus-game-options">
              {gameType === 'shootaround' ? <label>
                <span>Character</span>
                <select aria-label="Choose character" value={mascot} onChange={event => setMascot(event.target.value)}>
                  {Object.entries(mascots).map(([id, option]) => <option key={id} value={id}>{option.name}</option>)}
                </select>
                <span>Press C to change character.</span>
              </label> : <span className="arcade-vehicle">Vehicle: Sedan</span>}
              {gameType === 'shootaround' && <button type="button" className="arcade-view-toggle"
                aria-pressed={!!status.skating} disabled={error} onClick={() => {
                  toggleSkate();
                  canvasRef.current.focus();
                }}>Toggle Mode - B</button>}
              {gameType === 'racing' && <button type="button" className="arcade-view-toggle"
                aria-pressed={firstPerson} disabled={error} onClick={() => {
                  toggleRaceView();
                  canvasRef.current.focus();
                }}>First-person view · V</button>}
              {gameType === 'racing' && <div className="arcade-time-toggle" role="group" aria-label="Time of day">
                {['day', 'night'].map(mode => <button key={mode} type="button" disabled={error}
                  aria-pressed={raceTime === mode} onClick={() => {
                    gameRef.current.setRaceTime(mode);
                    setRaceTime(mode);
                    canvasRef.current.focus();
                  }}>{mode === 'day' ? 'Day' : 'Night'}</button>)}
              </div>}
              <button type="button" className="arcade-view-toggle" aria-pressed={!soundEnabled}
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (audioRef.current) audioRef.current.setEnabled(next);
                }}>{soundEnabled ? 'Mute sound' : 'Enable sound'}</button>
            </div>
            <div className="campus-viewport">
              <canvas key={`${gameType}-${attempt}`} ref={canvasRef} tabIndex="0"
                aria-label={gameType === 'racing' ? 'Racing time trial. Use W or up to accelerate, S or down to brake, A and D or arrows to steer, drag to look, and V to change view.' : 'Shoot Around. Use WASD or arrows to move, B to skateboard, F to shoot, and C to switch characters.'}
                onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={() => {
                  keys.current = {};
                  if (gameType === 'shootaround' && gameRef.current) gameRef.current.cancelChargingShot();
                }}
                onPointerDown={event => {
                  if (drag.current) return;
                  event.currentTarget.focus();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
                }}
                onPointerMove={event => {
                  if (drag.current && drag.current.id === event.pointerId && gameRef.current) {
                    gameRef.current.rotate(event.clientX - drag.current.x, event.clientY - drag.current.y);
                    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
                  }
                }}
                onPointerUp={event => { if (drag.current && drag.current.id === event.pointerId) drag.current = null; }}
                onPointerCancel={event => { if (drag.current && drag.current.id === event.pointerId) drag.current = null; }}
                onLostPointerCapture={event => { if (drag.current && drag.current.id === event.pointerId) drag.current = null; }} />
              {error ? <p className="campus-error" role="alert">The 3D game could not start. Please check that your browser supports WebGL and try again.</p> :
                <div className={`campus-court-hud${gameType === 'shootaround' ? ' arcade-shoot-hud' : ''}`}>
                  {gameType === 'racing' ? <>
                    <strong>{status.finished ? 'Time trial complete!' : `Lap ${status.lap || 1} / 3`}</strong>
                    <span>Time: {seconds}s</span>
                    {!status.started && !status.finished && <span>Accelerate to start the clock.</span>}
                    <span>{racingWithGhost ? 'Your previous run appears as a ghost.' : 'Complete a run to create a ghost.'}</span>
                    {status.finished && <button type="button" onClick={restart}>Race again</button>}
                  </> : <>
                    <strong>Points: {status.score || 0}</strong>
                    <span>{status.message || 'Face the hoop and shoot.'}</span>
                    {!status.skating && <button type="button"
                      onPointerDown={event => {
                        event.preventDefault();
                        canvasRef.current.focus();
                        event.currentTarget.setPointerCapture(event.pointerId);
                        gameRef.current.startChargingShot();
                      }}
                      onPointerUp={releaseShot}
                      onPointerCancel={() => gameRef.current.cancelChargingShot()}
                      onLostPointerCapture={() => gameRef.current.cancelChargingShot()}
                      onKeyDown={event => {
                        if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) {
                          event.preventDefault();
                          gameRef.current.startChargingShot();
                        }
                      }}
                      onKeyUp={event => {
                        if (event.code === 'Space' || event.code === 'Enter') {
                          event.preventDefault();
                          releaseShot();
                        }
                      }}
                      onBlur={() => { if (gameRef.current) gameRef.current.cancelChargingShot(); }}
                      onClick={event => { if (event.detail === 0) gameRef.current.shoot(); }}>Hold to shoot · F</button>}
                  </>}
                </div>}
              {!error && gameType === 'racing' &&
                <div className="arcade-speedometer" role="meter" aria-label="Speed in miles per hour"
                  aria-valuemin={0} aria-valuemax={maxMph} aria-valuenow={mph}>
                  <svg viewBox="0 0 120 95" aria-hidden="true">
                    <path d="M 20 76 A 45 45 0 1 1 100 76" />
                    <line x1="60" y1="53" x2="60" y2="15" transform={`rotate(${-125 + 250 * mph / maxMph} 60 53)`} />
                    <circle cx="60" cy="53" r="4" />
                  </svg>
                  <span>{mph}<small> MPH</small></span>
                </div>}
              {!error && gameType === 'shootaround' && typeof status.shotPower === 'number' && status.shotMeter &&
                <div className="arcade-shot-meter" role="meter" aria-label="Shot power"
                  aria-valuemin={0} aria-valuemax={100} aria-valuenow={shotPower}
                  style={{ left: `${status.shotMeter.x}%`, top: `${status.shotMeter.y}%` }}>
                  <svg viewBox="0 0 100 58" aria-hidden="true">
                    <path d="M 10 50 A 40 40 0 0 1 90 50" pathLength="100" />
                    <path className="arcade-shot-meter-fill" d="M 10 50 A 40 40 0 0 1 90 50"
                      pathLength="100" strokeDasharray="100" strokeDashoffset={100 - shotPower} />
                  </svg>
                  <span>{shotPower}%</span>
                </div>}
            </div>
            <div className="campus-game-footer">
              <div><strong>Controls</strong><span>{gameType === 'racing' ?
                'W / ↑ accelerate · S / ↓ brake or reverse · A / D or arrows steer · Drag to look · V changes view · Avoid traffic' :
                'WASD / arrows move · Drag to look · Space jumps · B toggles skateboard · Hold F and release to shoot · C switches character'}</span></div>
            </div>
          </div>
          {!error && <div className="campus-touch" aria-label="Game controls">
            {[['forward', '↑', 'Forward'], ['left', '←', 'Left'], ['back', '↓', 'Back'], ['right', '→', 'Right']].map(([action, label, name]) =>
              <button key={action} type="button" aria-label={name}
                onPointerDown={event => pressControl(event, action)}
                onPointerUp={() => { keys.current[action] = false; }}
                onPointerCancel={() => { keys.current[action] = false; }}
                onLostPointerCapture={() => { keys.current[action] = false; }}
                onKeyDown={event => {
                  if (event.code === 'Space' || event.code === 'Enter') {
                    event.preventDefault();
                    keys.current[action] = true;
                  }
                }}
                onKeyUp={event => {
                  if (event.code === 'Space' || event.code === 'Enter') {
                    event.preventDefault();
                    keys.current[action] = false;
                  }
                }}
                onBlur={() => { keys.current[action] = false; }}>{label}</button>)}
            {gameType === 'shootaround' && <button type="button"
              onPointerDown={event => {
                event.preventDefault();
                canvasRef.current.focus();
                event.currentTarget.setPointerCapture(event.pointerId);
                keys.current.jetpack = true;
                gameRef.current.jump();
              }}
              onPointerUp={() => { keys.current.jetpack = false; }}
              onPointerCancel={() => { keys.current.jetpack = false; }}
              onLostPointerCapture={() => { keys.current.jetpack = false; }}
              onKeyDown={event => {
                if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) {
                  event.preventDefault();
                  keys.current.jetpack = true;
                  gameRef.current.jump();
                }
              }}
              onKeyUp={event => {
                if (event.code === 'Space' || event.code === 'Enter') {
                  event.preventDefault();
                  keys.current.jetpack = false;
                }
              }}
              onBlur={() => { keys.current.jetpack = false; }}>Jump</button>}
          </div>}
        </>}
      </div>
    </section>
  );
}

export default ArcadeGames;
