// Synthesized sound: engine hum, drift hiss, item chimes and a harbor music loop.
// Everything is WebAudio oscillators/noise — no audio files, no network.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let driftSource = null;
  let driftGain = null;
  let muted = false;
  let musicTimer = 0;
  let beat = 0;

  function ensureStarted() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 900;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master);
    engineOsc.start();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    driftSource = ctx.createBufferSource();
    driftSource.buffer = noiseBuffer;
    driftSource.loop = true;
    const driftFilter = ctx.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.value = 2400;
    driftGain = ctx.createGain();
    driftGain.gain.value = 0;
    driftSource.connect(driftFilter).connect(driftGain).connect(master);
    driftSource.start();
  }

  function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function update(dt, speedPercent, drifting, racing) {
    if (!ctx) return;
    const targetGain = racing ? 0.028 + speedPercent * 0.05 : 0;
    engineGain.gain.setTargetAtTime(targetGain, ctx.currentTime, 0.08);
    engineOsc.frequency.setTargetAtTime(70 + speedPercent * 260, ctx.currentTime, 0.05);
    driftGain.gain.setTargetAtTime(drifting ? 0.05 : 0, ctx.currentTime, 0.06);

    if (!racing) return;
    musicTimer -= dt;
    if (musicTimer <= 0) {
      musicTimer = 0.24;
      const bassLine = [110, 110, 131, 98, 110, 110, 165, 147];
      const pluckLine = [440, 0, 523, 659, 0, 587, 523, 0, 440, 0, 659, 784, 659, 587, 523, 0];
      tone(bassLine[beat % bassLine.length], 0.22, 'triangle', 0.10);
      const pluck = pluckLine[beat % pluckLine.length];
      if (pluck) tone(pluck, 0.18, 'square', 0.035);
      beat++;
    }
  }

  return {
    ensureStarted,
    update,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    countdown(final) { tone(final ? 880 : 440, final ? 0.5 : 0.22, 'square', 0.14); },
    pickup() { tone(784, 0.12, 'sine', 0.16); tone(1175, 0.2, 'sine', 0.16, null, 0.09); },
    boost() { tone(220, 0.55, 'sawtooth', 0.10, 990); },
    shield() { tone(523, 0.35, 'sine', 0.14, 784); },
    launch() { tone(660, 0.3, 'square', 0.08, 1320); },
    hit() { tone(160, 0.35, 'square', 0.18, 60); },
    lap() { tone(659, 0.16, 'square', 0.12); tone(988, 0.3, 'square', 0.12, null, 0.14); },
    finish() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'square', 0.13, null, i * 0.16)); },
  };
}
