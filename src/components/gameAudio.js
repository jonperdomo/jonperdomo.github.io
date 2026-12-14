export function createGameAudio(initiallyEnabled = true) {
  let enabled = initiallyEnabled;
  let context = null;
  let master = null;
  let engine = null;
  let jetpack = null;
  let jetpackState = false;
  let grind = null;
  let grindState = false;
  let noiseBuffer = null;
  let engineState = null;
  let resumePending = false;
  let unavailable = false;
  let disposed = false;
  let lastCollision = -Infinity;
  let pending = [];

  const updateEngine = () => {
    if (!context || context.state !== 'running' || !engineState || disposed) return;
    if (!engine) {
      const oscillator = context.createOscillator();
      const harmonic = context.createOscillator();
      const harmonicGain = context.createGain();
      const gain = context.createGain();
      oscillator.type = 'sine';
      harmonic.type = 'sine';
      harmonicGain.gain.setValueAtTime(0.18, context.currentTime);
      oscillator.connect(gain);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gain);
      gain.connect(master);
      gain.gain.setValueAtTime(0, context.currentTime);
      oscillator.start();
      harmonic.start();
      engine = { oscillator, harmonic, gain };
    }
    const speed = Math.min(Math.abs(engineState.speed) / 30, 1);
    const rev = engineState.throttle ? 1 : 0;
    const now = context.currentTime;
    const frequency = 70 + speed * 35 + rev * 5;
    engine.oscillator.frequency.setTargetAtTime(frequency, now, 0.12);
    engine.harmonic.frequency.setTargetAtTime(frequency * 2, now, 0.12);
    engine.gain.gain.setTargetAtTime(engineState.active ? 0.025 + speed * 0.025 + rev * 0.025 : 0, now, 0.12);
  };

  const tone = (frequency, endFrequency, duration, volume) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + duration);
  };

  const getNoiseBuffer = () => {
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 0.5), context.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  };

  const updateJetpack = () => {
    if (!context || context.state !== 'running' || disposed) return;
    if (!jetpack && jetpackState) {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      source.buffer = getNoiseBuffer();
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, context.currentTime);
      gain.gain.setValueAtTime(0, context.currentTime);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start();
      jetpack = { source, gain };
    }
    if (jetpack) jetpack.gain.gain.setTargetAtTime(jetpackState ? 0.07 : 0, context.currentTime, 0.06);
  };

  const updateGrind = () => {
    if (!context || context.state !== 'running' || disposed) return;
    if (!grind && grindState) {
      const source = context.createBufferSource();
      const filter = context.createBiquadFilter();
      const rumble = context.createOscillator();
      const rumbleGain = context.createGain();
      const gain = context.createGain();
      source.buffer = getNoiseBuffer();
      source.loop = true;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, context.currentTime);
      rumble.type = 'sine';
      rumble.frequency.setValueAtTime(65, context.currentTime);
      rumbleGain.gain.setValueAtTime(0.35, context.currentTime);
      gain.gain.setValueAtTime(0, context.currentTime);
      source.connect(filter);
      filter.connect(gain);
      rumble.connect(rumbleGain);
      rumbleGain.connect(gain);
      gain.connect(master);
      source.start();
      rumble.start();
      grind = { source, rumble, gain };
    }
    if (grind) grind.gain.gain.setTargetAtTime(grindState ? 0.045 : 0, context.currentTime, 0.05);
  };

  const noise = (frequency, endFrequency, duration, volume, attack = 0) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const now = context.currentTime;
    source.buffer = getNoiseBuffer();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, now);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    gain.gain.setValueAtTime(attack ? 0.001 : volume, now);
    if (attack) gain.gain.exponentialRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); };
    source.start(now);
    source.stop(now + duration);
  };

  const play = (event, details) => {
    if (disposed) return;
    if (event === 'engine') {
      engineState = details;
      if (enabled) updateEngine();
      return;
    }
    if (event === 'jetpack') {
      jetpackState = details;
      if (enabled) updateJetpack();
      return;
    }
    if (event === 'grind') {
      grindState = details;
      if (enabled) updateGrind();
      return;
    }
    if (!enabled || !context) return;
    if (context.state !== 'running') {
      if (resumePending && pending.length < 8) pending.push([event, details]);
      return;
    }
    if (event === 'shot') {
      tone(240, 95, 0.13, 0.13);
      noise(1100, 500, 0.11, 0.045);
    } else if (event === 'swish') {
      noise(1700, 900, 0.4, 0.08, 0.07);
    } else if (event === 'collision' && context.currentTime - lastCollision >= 0.3) {
      const volume = Math.min(details.strength / 10, 1) * Math.max(0, 1 - details.distance / 50);
      if (volume < 0.025) return;
      lastCollision = context.currentTime;
      tone(75, 35, 0.2, 0.18 * volume);
      noise(360, 100, 0.22, 0.18 * volume);
    }
  };

  const unlock = () => {
    if (!enabled || disposed || unavailable) return;
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) {
        unavailable = true;
        console.warn('Game sounds are unavailable: this browser does not support Web Audio.');
        return;
      }
      try {
        context = new AudioContext();
        master = context.createGain();
        master.gain.setValueAtTime(0.7, context.currentTime);
        master.connect(context.destination);
      } catch (error) {
        unavailable = true;
        console.warn('Unable to initialize game sounds:', error);
        return;
      }
    }
    if (context.state === 'running') {
      updateEngine();
      updateJetpack();
      updateGrind();
    } else if (context.state === 'suspended' && !resumePending) {
      resumePending = true;
      context.resume().then(() => {
        resumePending = false;
        if (disposed || !enabled) return;
        updateEngine();
        updateJetpack();
        updateGrind();
        const events = pending;
        pending = [];
        events.forEach(([event, details]) => play(event, details));
      }).catch(error => {
        resumePending = false;
        pending = [];
        console.warn('Unable to start game sounds:', error);
      });
    }
  };

  return {
    unlock,
    play,
    setEnabled(value) {
      enabled = value;
      if (!enabled) pending = [];
      if (master) master.gain.setValueAtTime(enabled ? 0.7 : 0, context.currentTime);
      if (enabled) {
        unlock();
        updateEngine();
        updateJetpack();
        updateGrind();
      }
    },
    dispose() {
      disposed = true;
      pending = [];
      if (engine) engine.oscillator.stop();
      if (engine) engine.harmonic.stop();
      if (jetpack) jetpack.source.stop();
      if (grind) grind.source.stop();
      if (grind) grind.rumble.stop();
      if (context) context.close().catch(error => console.warn('Unable to close game sounds:', error));
    }
  };
}
