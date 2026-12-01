// Music and sound effects made by this code: no sound files. The music starts by
// itself where the browser allows it, otherwise with the first click, tap or key.
// A visitor who turns it off is remembered.
(function () {
  'use strict';
  let ctx = null, master = null, music = null, echo = null, noise = null;
  let on = false, timer = 0, nextBeat = 0, beat = 0, lastChalk = 0;
  const watchers = [];

  // Four slow chords, and the notes the little melody may use over each.
  const CHORDS = [
    { bass: 130.81, pad: [261.63, 329.63, 392.0], tune: [523.25, 659.25, 783.99, 1046.5] },
    { bass: 110.0, pad: [220.0, 261.63, 329.63], tune: [440.0, 523.25, 659.25, 880.0] },
    { bass: 87.31, pad: [220.0, 261.63, 349.23], tune: [523.25, 698.46, 880.0, 1046.5] },
    { bass: 98.0, pad: [196.0, 246.94, 293.66], tune: [493.88, 587.33, 783.99, 987.77] }
  ];
  const TUNE = [0, null, 2, 1, null, 3, 2, null, 1, null, 0, 2, null, 1, null, null];
  const BEAT = 0.34;

  function build() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = 0;
    const squash = ctx.createDynamicsCompressor();
    master.connect(squash);
    squash.connect(ctx.destination);
    music = ctx.createGain();
    music.gain.value = 0.55;
    music.connect(master);
    echo = ctx.createDelay(1);
    echo.delayTime.value = BEAT * 1.5;
    const feedback = ctx.createGain(), soft = ctx.createBiquadFilter();
    feedback.gain.value = 0.32;
    soft.type = 'lowpass';
    soft.frequency.value = 2200;
    echo.connect(soft);
    soft.connect(feedback);
    feedback.connect(echo);
    soft.connect(music);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // a very quiet breeze under everything
    const wind = ctx.createBufferSource(), band = ctx.createBiquadFilter(), quiet = ctx.createGain();
    wind.buffer = noise;
    wind.loop = true;
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.6;
    quiet.gain.value = 0.018;
    const sway = ctx.createOscillator(), depth = ctx.createGain();
    sway.frequency.value = 0.09;
    depth.gain.value = 160;
    sway.connect(depth);
    depth.connect(band.frequency);
    wind.connect(band);
    band.connect(quiet);
    quiet.connect(music);
    wind.start();
    sway.start();
    return true;
  }

  // One note: rises quickly (or slowly) and fades away.
  function note(freq, when, length, loud, { type = 'sine', rise = 0.008, to = music, wet = false, slide = 0 } = {}) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (slide) osc.frequency.exponentialRampToValueAtTime(freq * slide, when + length);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain);
    gain.connect(to);
    if (wet) gain.connect(echo);
    osc.start(when);
    osc.stop(when + length + 0.05);
  }
  // A short wooden "marimba" tap: the note and a quieter overtone.
  function mallet(freq, when, loud) {
    note(freq, when, 0.9, loud, { wet: true });
    note(freq * 3.99, when, 0.12, loud * 0.25);
  }
  function hiss(when, length, loud, from, to, q = 1.2) {
    const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise;
    band.type = 'bandpass';
    band.Q.value = q;
    band.frequency.setValueAtTime(from, when);
    band.frequency.exponentialRampToValueAtTime(to, when + length);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(loud, when + length * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    source.connect(band);
    band.connect(gain);
    gain.connect(master);
    source.start(when, Math.random());
    source.stop(when + length + 0.05);
  }

  function schedule() {
    while (nextBeat < ctx.currentTime + 0.25) {
      const bar = Math.floor(beat / 16) % CHORDS.length, step = beat % 16, chord = CHORDS[bar];
      if (step === 0) {
        for (const f of chord.pad) {
          note(f, nextBeat, BEAT * 17, 0.045, { type: 'triangle', rise: 1.4 });
          note(f * 1.004, nextBeat, BEAT * 17, 0.03, { rise: 1.8 });
        }
      }
      if (step % 8 === 0) note(chord.bass, nextBeat, BEAT * 5, 0.13, { rise: 0.04 });
      const pick = TUNE[(step + bar * 3) % TUNE.length];
      if (pick !== null) mallet(chord.tune[pick], nextBeat, 0.07 + Math.random() * 0.03);
      nextBeat += BEAT;
      beat++;
    }
  }

  // The short has its own soundtrack. Keep the visitor's music preference,
  // but fade page audio away while a video is playing.
  const filmPlaying = () => Array.from(document.querySelectorAll('video')).some(film => !film.paused && !film.ended);
  const playing = () => on && ctx && ctx.state === 'running' && !filmPlaying();
  function syncFilmAudio() {
    if (!ctx || !master) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(on && !filmPlaying() ? 0.75 : 0, ctx.currentTime, 0.035);
  }
  document.querySelectorAll('video').forEach(film => {
    for (const event of ['play', 'pause', 'ended', 'emptied']) film.addEventListener(event, syncFilmAudio);
  });
  function tell() { for (const fn of watchers) fn(on); }

  function start() {
    if (!ctx && !build()) return;
    on = true;
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(filmPlaying() ? 0 : 0.75, ctx.currentTime, 0.4);
    nextBeat = ctx.currentTime + 0.1;
    clearInterval(timer);
    timer = setInterval(schedule, 80);
    tell();
  }
  function stop() {
    on = false;
    clearInterval(timer);
    if (ctx) master.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    tell();
  }
  /* ---------- starting by itself ---------- */
  const KEY = 'bh-sound';
  const declined = () => { try { return localStorage.getItem(KEY) === 'off'; } catch (e) { return false; } };
  const remember = (value) => { try { localStorage.setItem(KEY, value); } catch (e) { /* storage blocked */ } };
  const FIRST = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
  const OWN = '#begin, #begin-quiet, #sound-toggle'; // these buttons decide for themselves
  function stopWaiting() { for (const type of FIRST) window.removeEventListener(type, attempt, true); }
  // Starts only once the browser really lets sound play, so the button never
  // shows "on" while the page is silent.
  function attempt(event) {
    if (event && event.target && event.target.closest && event.target.closest(OWN)) return;
    if (declined() || on) { stopWaiting(); return; }
    if (!ctx && !build()) { stopWaiting(); return; }
    ctx.resume().then(() => {
      if (on || declined() || ctx.state !== 'running') return;
      stopWaiting();
      start();
    }).catch(() => {});
  }
  function auto() {
    if (declined()) return;
    for (const type of FIRST) window.addEventListener(type, attempt, true);
    attempt();
  }
  // The visitor's own choice, which is kept for next time.
  function choose(wanted) {
    stopWaiting();
    remember(wanted ? 'on' : 'off');
    if (wanted) start(); else stop();
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) { clearInterval(timer); ctx.suspend(); }
    else { ctx.resume(); nextBeat = ctx.currentTime + 0.1; clearInterval(timer); timer = setInterval(schedule, 80); }
  });

  window.BHSound = {
    start, stop, auto, choose,
    toggle() { choose(!on); },
    isOn: () => on,
    onChange: (fn) => watchers.push(fn),
    // flying from one place to the next
    whoosh() {
      if (!playing()) return;
      const t = ctx.currentTime;
      hiss(t, 0.9, 0.22, 240, 2600, 0.9);
      note(180, t, 0.7, 0.08, { to: master, slide: 2.4, rise: 0.2 });
    },
    // arriving: a little rising chord
    arrive(step) {
      if (!playing()) return;
      const t = ctx.currentTime + 0.05;
      [0, 1, 2, 3].forEach((i) => mallet(CHORDS[step % CHORDS.length].tune[i], t + i * 0.07, 0.11));
    },
    chalk() {
      if (!playing() || ctx.currentTime - lastChalk < 0.07) return;
      lastChalk = ctx.currentTime;
      hiss(ctx.currentTime, 0.055 + Math.random() * 0.04, 0.05, 2600 + Math.random() * 1600, 3400, 3);
    },
    pop(high) {
      if (!playing()) return;
      note(high ? 620 : 420, ctx.currentTime, 0.12, 0.16, { to: master, slide: 1.8 });
    },
    begin() {
      if (!ctx) return;
      // right after the first click the browser may need a moment to wake up
      ctx.resume().then(() => {
        if (!playing()) return;
        const t = ctx.currentTime + 0.02;
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => mallet(f, t + i * 0.085, 0.16));
        hiss(t, 1.2, 0.16, 300, 4200, 0.8);
      }).catch(() => {});
    }
  };
})();
