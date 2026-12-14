import { createGameAudio } from './gameAudio';

const parameter = () => ({
  setValueAtTime: jest.fn(), exponentialRampToValueAtTime: jest.fn(), setTargetAtTime: jest.fn()
});

const node = () => ({
  frequency: parameter(), gain: parameter(), connect: jest.fn(), disconnect: jest.fn(),
  start: jest.fn(), stop: jest.fn()
});

function audioContext(state = 'running') {
  const context = {
    state, currentTime: 0, sampleRate: 100, destination: {},
    createGain: jest.fn(node), createOscillator: jest.fn(node),
    createBiquadFilter: jest.fn(node), createBufferSource: jest.fn(node),
    createBuffer: jest.fn(() => ({ getChannelData: () => new Float32Array(50) })),
    close: jest.fn(() => Promise.resolve())
  };
  context.resume = jest.fn(() => Promise.resolve().then(() => { context.state = 'running'; }));
  return context;
}

afterEach(() => {
  delete window.AudioContext;
});

test('starts after interaction, plays queued shots and cleans up engine audio', async () => {
  const context = audioContext('suspended');
  window.AudioContext = jest.fn(() => context);
  const audio = createGameAudio();
  audio.play('engine', { speed: 10, throttle: true, active: true });
  expect(window.AudioContext).not.toHaveBeenCalled();
  audio.unlock();
  audio.play('shot');
  await context.resume.mock.results[0].value;
  await Promise.resolve();
  expect(context.createOscillator).toHaveBeenCalledTimes(3);
  const engine = context.createOscillator.mock.results[0].value;
  const harmonic = context.createOscillator.mock.results[1].value;
  const harmonicGain = context.createGain.mock.results[1].value;
  const engineGain = context.createGain.mock.results[2].value;
  expect(engine.type).toBe('sine');
  expect(harmonic.type).toBe('sine');
  expect(harmonic.connect).toHaveBeenCalledWith(harmonicGain);
  expect(harmonicGain.gain.setValueAtTime.mock.calls[0][0]).toBeLessThan(0.25);
  expect(engine.frequency.setTargetAtTime).toHaveBeenCalled();
  audio.play('engine', { speed: 0, throttle: false, active: true });
  const idlePitch = engine.frequency.setTargetAtTime.mock.calls.slice(-1)[0][0];
  expect(idlePitch).toBeGreaterThanOrEqual(60);
  expect(idlePitch).toBeLessThan(85);
  audio.play('engine', { speed: 30, throttle: false, active: true });
  const movingPitch = engine.frequency.setTargetAtTime.mock.calls.slice(-1)[0][0];
  expect(movingPitch).toBeGreaterThan(idlePitch);
  audio.play('engine', { speed: 30, throttle: true, active: true });
  const fullPitch = engine.frequency.setTargetAtTime.mock.calls.slice(-1)[0][0];
  expect(fullPitch).toBeGreaterThan(movingPitch);
  expect(fullPitch).toBeLessThan(132);
  expect(harmonic.frequency.setTargetAtTime.mock.calls.slice(-1)[0][0]).toBe(fullPitch * 2);
  audio.play('engine', { speed: 0, throttle: false, active: false });
  expect(engineGain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, 0.12);
  audio.dispose();
  expect(engine.stop).toHaveBeenCalled();
  expect(harmonic.stop).toHaveBeenCalled();
  expect(context.close).toHaveBeenCalledTimes(1);
});

test('mutes effects, limits repeated crashes, and starts and stops the jetpack', () => {
  const context = audioContext();
  window.AudioContext = jest.fn(() => context);
  const audio = createGameAudio();
  audio.unlock();
  audio.play('collision', { strength: 10, distance: 0 });
  audio.play('collision', { strength: 10, distance: 0 });
  expect(context.createOscillator).toHaveBeenCalledTimes(1);
  context.currentTime = 0.4;
  audio.play('collision', { strength: 10, distance: 60 });
  expect(context.createOscillator).toHaveBeenCalledTimes(1);
  audio.play('collision', { strength: 10, distance: 0 });
  expect(context.createOscillator).toHaveBeenCalledTimes(2);
  audio.play('jetpack', true);
  const jet = context.createBufferSource.mock.results[2].value;
  expect(jet.loop).toBe(true);
  audio.play('jetpack', false);
  const jetGain = context.createGain.mock.results[5].value;
  expect(jetGain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0.4, 0.06);
  audio.setEnabled(false);
  audio.play('swish');
  expect(context.createBufferSource).toHaveBeenCalledTimes(3);
  audio.dispose();
  expect(jet.stop).toHaveBeenCalled();
  expect(context.close).toHaveBeenCalledTimes(1);
});

test('swish fades in and out rather than starting with a sharp crack', () => {
  const context = audioContext();
  window.AudioContext = jest.fn(() => context);
  const audio = createGameAudio();
  audio.unlock();
  audio.play('swish');
  const source = context.createBufferSource.mock.results[0].value;
  const gain = context.createGain.mock.results[1].value;
  expect(gain.gain.setValueAtTime).toHaveBeenCalledWith(0.001, 0);
  expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenNthCalledWith(1, 0.08, 0.07);
  expect(gain.gain.exponentialRampToValueAtTime).toHaveBeenNthCalledWith(2, 0.001, 0.4);
  expect(source.stop).toHaveBeenCalledWith(0.4);
  audio.dispose();
});

test('plays a low rumbling grind only while active and stops it on disposal', () => {
  const context = audioContext();
  window.AudioContext = jest.fn(() => context);
  const audio = createGameAudio();
  audio.play('grind', true);
  audio.unlock();
  const source = context.createBufferSource.mock.results[0].value;
  const filter = context.createBiquadFilter.mock.results[0].value;
  const rumble = context.createOscillator.mock.results[0].value;
  const gain = context.createGain.mock.results[2].value;
  expect(source.loop).toBe(true);
  expect(filter.type).toBe('lowpass');
  expect(filter.frequency.setValueAtTime).toHaveBeenCalledWith(350, 0);
  expect(rumble.frequency.setValueAtTime).toHaveBeenCalledWith(65, 0);
  expect(gain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0.045, 0, 0.05);
  audio.setEnabled(false);
  audio.play('grind', false);
  audio.setEnabled(true);
  expect(gain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, 0.05);
  audio.play('grind', true);
  audio.play('grind', false);
  expect(gain.gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, 0.05);
  expect(context.createBufferSource).toHaveBeenCalledTimes(1);
  audio.dispose();
  expect(source.stop).toHaveBeenCalledTimes(1);
  expect(rumble.stop).toHaveBeenCalledTimes(1);
});

