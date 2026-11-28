// Gobble Dash — every sound is synthesized with WebAudio at play time.
// No audio files are shipped, so the game loads nothing over the network.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, lowpass = 1200) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  // A cheerful autumn jig, one bar looped: A minor pentatonic, plucked.
  const MELODY = [440, 523, 659, 523, 587, 659, 784, 659, 587, 523, 440, 392];
  const BASS = [110, 110, 165, 110, 131, 110, 165, 147, 131, 110, 98, 110];

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    isMuted() { return muted; },

    startMusic() {
      if (musicTimer || muted) return;
      ensure();
      musicTimer = window.setInterval(() => {
        const i = musicStep % MELODY.length;
        tone(MELODY[i], 0.22, 'triangle', 0.10);
        if (i % 2 === 0) tone(BASS[i], 0.4, 'sine', 0.07);
        musicStep++;
      }, 210);
    },
    stopMusic() {
      if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
    },

    gobble() { // two-note turkey gobble
      tone(180, 0.09, 'sawtooth', 0.12, 0, 120);
      tone(150, 0.12, 'sawtooth', 0.12, 0.09, 90);
    },
    peck() { tone(880, 0.07, 'square', 0.10, 0, 1320); },
    corn() { tone(660, 0.08, 'sine', 0.14); tone(990, 0.12, 'sine', 0.14, 0.07); },
    feather() { tone(520, 0.1, 'sine', 0.12); tone(780, 0.1, 'sine', 0.12, 0.08); tone(1040, 0.16, 'sine', 0.12, 0.16); },
    dash() { noise(0.22, 0.16, 0, 3200); tone(300, 0.18, 'sine', 0.08, 0, 700); },
    hide() { noise(0.3, 0.10, 0, 700); },
    spotted() { // rising alarm: the farmer has seen you
      tone(220, 0.14, 'square', 0.16, 0, 330);
      tone(330, 0.14, 'square', 0.16, 0.13, 440);
      tone(440, 0.2, 'square', 0.16, 0.26, 660);
    },
    lostTrail() { tone(440, 0.12, 'sine', 0.10, 0, 330); tone(330, 0.18, 'sine', 0.10, 0.11, 220); },
    hurt() { tone(200, 0.25, 'sawtooth', 0.18, 0, 70); noise(0.15, 0.12, 0, 900); },
    caught() { // descending wail
      tone(392, 0.2, 'sawtooth', 0.16, 0, 196);
      tone(311, 0.2, 'sawtooth', 0.16, 0.18, 155);
      tone(233, 0.4, 'sawtooth', 0.16, 0.36, 110);
    },
    escaped() { // little fanfare
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.11));
    },
    click() { tone(700, 0.05, 'square', 0.08); },
  };
}
