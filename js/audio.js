/* Some Me-Time – calm synthesized sound (Web Audio, no files).
   - Music: a slow ambient loop. Soft pad chords (8 s each, long fades) over a quiet low note, with sparse bell notes
     picked at random from a pentatonic scale, all through a generated room reverb. Never the same twice, never busy.
   - Ambience: a nature bed per chapter (`scene`): "rain" (evenings and the move: soft rain on a window, the odd drip),
     "birds" (mornings: a light breeze and birdsong), "breeze" (the long weekend: wind through trees, distant birds).
   - Effects: soft and woody (pick, place, back, a gentle low bump for a broken rule, singing-bowl chimes while a week
     plays, a sigh, a sparkle for the results).
   iPhone: Safari mutes Web Audio when the ring/silent switch is on, unless the page asks for "playback" audio. unlock()
   sets navigator.audioSession.type where supported and starts a silent looping <audio> element, which does the same
   on older iOS. Mute is remembered in localStorage smt.muted. */
(function () {
  "use strict";
  const SMT = (window.SMT = window.SMT || {});
  let ac = null, master = null, musicBus = null, fxBus = null, ambBus = null, verbIn = null, muted = false;
  const last = {};
  try { muted = localStorage.getItem("smt.muted") === "1"; } catch (e) { /* private mode */ }

  // A 1-second silent WAV, looped by an <audio> element so iOS treats the page as media playback.
  function silentWav() {
    const n = 8000, b = new ArrayBuffer(44 + n), v = new DataView(b);
    const w = function (o, s) { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  let keepAlive = null;
  function iosPlayback() {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* not supported */ }
    if (keepAlive || !/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) || !("ontouchend" in document)) return;
    try {
      keepAlive = document.createElement("audio");
      keepAlive.src = silentWav(); keepAlive.loop = true; keepAlive.setAttribute("playsinline", "");
      keepAlive.volume = 0.01;
      const p = keepAlive.play(); if (p && p.catch) p.catch(function () { keepAlive = null; });
    } catch (e) { keepAlive = null; }
  }

  function impulse(a, secs, decay) {
    const len = Math.floor(a.sampleRate * secs), buf = a.createBuffer(2, len, a.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function ctx() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain(); master.gain.value = muted ? 0 : 0.85;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
      master.connect(comp).connect(ac.destination);
      const verb = ac.createConvolver(); verb.buffer = impulse(ac, 3.2, 2.6);
      verbIn = ac.createGain(); verbIn.gain.value = 1;
      const verbOut = ac.createGain(); verbOut.gain.value = 0.55;
      verbIn.connect(verb).connect(verbOut).connect(master);
      musicBus = ac.createGain(); musicBus.gain.value = 1; musicBus.connect(master);
      const mSend = ac.createGain(); mSend.gain.value = 0.7; musicBus.connect(mSend).connect(verbIn);
      fxBus = ac.createGain(); fxBus.gain.value = 1; fxBus.connect(master);
      const fSend = ac.createGain(); fSend.gain.value = 0.35; fxBus.connect(fSend).connect(verbIn);
      ambBus = ac.createGain(); ambBus.gain.value = 1; ambBus.connect(master);
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  // One soft note. at = seconds from now (or an absolute time when abs is true).
  function tone(freq, at, dur, type, vol, opt) {
    if (!ac) return;
    opt = opt || {};
    const t = opt.abs ? at : ac.currentTime + at;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(freq, t);
    if (opt.slide) o.frequency.exponentialRampToValueAtTime(opt.slide, t + dur);
    if (opt.detune) o.detune.value = opt.detune;
    const att = opt.attack || 0.01;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    if (opt.hold) g.gain.setValueAtTime(vol, t + att + opt.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(opt.dest || fxBus);
    o.start(t); o.stop(t + dur + 0.1);
  }
  let noiseBuf = null;
  function noiseBuffer() {
    if (!noiseBuf) {
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let b = 0;
      for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = w * 0.5 + b * 3; }
    }
    return noiseBuf;
  }
  function noise(at, dur, vol, from, to, type, dest, q) {
    if (!ac) return;
    const t = ac.currentTime + at;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuffer(); src.loop = true;
    f.type = type || "lowpass"; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (q) f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.05, dur / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(dest || fxBus);
    src.start(t, Math.random() * 3); src.stop(t + dur + 0.1);
  }
  function gate(name, gap) {
    const now = performance.now() / 1000;
    if (last[name] && now - last[name] < gap) return false;
    last[name] = now; return true;
  }
  const midi = function (n) { return 440 * Math.pow(2, (n - 69) / 12); };

  // ---- Music: ambient pads and bells. All original. ----
  const CHORDS = [[48, 55, 59, 64], [45, 52, 55, 60, 64], [41, 48, 52, 57], [43, 50, 55, 57, 62]]; // Cmaj7 Am9 Fmaj7 G6sus
  const BELLS = [72, 74, 76, 79, 81, 84, 86, 88];                                                   // C pentatonic
  const CHORD_SECS = 8;
  let playing = false, chordAt = 0, chordN = 0, timer = null;
  function schedule() {
    if (!playing || !ac) return;
    const now = ac.currentTime;
    while (chordAt < now + 0.5) {
      const ch = CHORDS[chordN % CHORDS.length], t = chordAt;
      ch.forEach(function (n, i) {
        tone(midi(n + 12), t, CHORD_SECS + 3, i % 2 ? "triangle" : "sine", 0.016, { abs: true, attack: 2.2, hold: CHORD_SECS - 3, dest: musicBus, detune: (i - 2) * 4 });
      });
      tone(midi(ch[0] - 12), t, CHORD_SECS + 1, "sine", 0.05, { abs: true, attack: 1.5, hold: CHORD_SECS - 3, dest: musicBus });
      // Two to four bells in this chord, at relaxed random moments
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const bt = t + 0.6 + Math.random() * (CHORD_SECS - 1.5), note = BELLS[Math.floor(Math.random() * BELLS.length)];
        tone(midi(note), bt, 3.2, "sine", 0.022, { abs: true, attack: 0.01, dest: musicBus });
        tone(midi(note + 12), bt, 1.4, "sine", 0.006, { abs: true, attack: 0.01, dest: musicBus });
      }
      chordAt += CHORD_SECS; chordN++;
    }
  }

  // ---- Ambience beds ----
  let bed = null, bedName = null;
  function stopBed(fade) {
    if (!bed) return;
    const b = bed; bed = null;
    b.gain.gain.setTargetAtTime(0.0001, ac.currentTime, fade || 0.8);
    clearInterval(b.timer);
    setTimeout(function () { b.nodes.forEach(function (n) { try { n.stop(); } catch (e) { /* done */ } }); }, 4000);
  }
  function loopNoise(b, type, freq, q, vol, lfoRate, lfoDepth) {
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuffer(); src.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    g.gain.value = vol;
    if (lfoRate) {
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = lfoRate; lg.gain.value = lfoDepth;
      lfo.connect(lg).connect(g.gain); lfo.start(); b.nodes.push(lfo);
    }
    src.connect(f).connect(g).connect(b.gain);
    src.start(0, Math.random() * 3); b.nodes.push(src);
  }
  function chirp(at, base) {
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(), pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
    o.type = "sine";
    o.frequency.setValueAtTime(base, t);
    o.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.05);
    o.frequency.exponentialRampToValueAtTime(base * 1.1, t + 0.11);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    if (pan) { pan.pan.value = base > 3000 ? 0.5 : -0.4; o.connect(g).connect(pan).connect(bed.gain); } else o.connect(g).connect(bed.gain);
    o.start(t); o.stop(t + 0.2);
  }
  const BEDS = {
    rain: function (b) {
      loopNoise(b, "lowpass", 1400, 0.5, 0.05);
      loopNoise(b, "highpass", 5000, 0.5, 0.012, 0.13, 0.004);
      b.tick = function () {
        if (Math.random() < 0.35) tone(1300 + Math.random() * 900, Math.random() * 0.5, 0.09, "sine", 0.006, { slide: 700, dest: b.gain });
      };
    },
    birds: function (b) {
      loopNoise(b, "bandpass", 500, 0.6, 0.018, 0.08, 0.01);
      b.tick = function () {
        if (Math.random() < 0.22) {
          const base = 2600 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4);
          for (let i = 0; i < n; i++) chirp(Math.random() * 0.3 + i * (0.12 + Math.random() * 0.05), base * (1 + (i % 2) * 0.12));
        }
      };
    },
    breeze: function (b) {
      loopNoise(b, "bandpass", 700, 0.5, 0.03, 0.06, 0.02);
      loopNoise(b, "bandpass", 1800, 1.2, 0.008, 0.11, 0.006);
      b.tick = function () {
        if (Math.random() < 0.08) { const base = 3000 + Math.random() * 1200; chirp(0.1, base); chirp(0.3, base * 1.1); }
      };
    }
  };
  function startBed(name) {
    if (!ac || name === bedName && bed) return;
    stopBed(1.2);
    bedName = name;
    if (!BEDS[name]) return;
    const b = { gain: ac.createGain(), nodes: [], timer: null };
    b.gain.gain.value = 0.0001; b.gain.connect(ambBus);
    b.gain.gain.setTargetAtTime(1, ac.currentTime, 1.5);
    bed = b;
    BEDS[name](b);
    b.timer = setInterval(function () { if (bed === b && !muted && b.tick) b.tick(); }, 700);
  }

  const FX = {
    pick: function () { tone(880, 0, 0.18, "sine", 0.03, { slide: 1100 }); },
    // A soft wooden tok and a little bell
    place: function () {
      tone(330, 0, 0.12, "triangle", 0.05, { slide: 260 });
      noise(0, 0.05, 0.03, 2200, 1200, "bandpass", null, 3);
      tone(1318, 0.04, 1.2, "sine", 0.018);
    },
    back: function () { noise(0, 0.35, 0.025, 600, 2200, "bandpass", null, 0.8); tone(660, 0, 0.3, "sine", 0.015, { slide: 440 }); },
    // Gentle, low, a bit disappointed
    bonk: function () { if (gate("bonk", 0.3)) { tone(196, 0, 0.45, "sine", 0.06, { slide: 165 }); tone(233, 0.12, 0.5, "sine", 0.03, { slide: 196 }); } },
    // Singing bowl, a different pitch per block
    chime: function (n) {
      const f = [523, 587, 659, 784, 880, 1047][(n || 0) % 6];
      tone(f, 0, 2.6, "sine", 0.04, { attack: 0.02 }); tone(f * 2.76, 0, 1.2, "sine", 0.008); tone(f * 1.5, 0.01, 1.8, "sine", 0.01);
    },
    sigh: function () { noise(0, 1.1, 0.02, 900, 300, "bandpass", null, 0.7); },
    sparkle: function () { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, i * 0.09, 1.4, "sine", 0.02); }); }
  };

  SMT.sound = {
    get muted() { return muted; },
    setMuted: function (m) {
      muted = !!m;
      try { localStorage.setItem("smt.muted", muted ? "1" : "0"); } catch (e) { /* ignore */ }
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ac.currentTime, 0.05);
    },
    // Call from a tap or key press: browsers only start audio after one.
    unlock: function () { iosPlayback(); ctx(); },
    music: function (on) {
      if (!ctx()) return;
      if (on && !playing) {
        playing = true; chordAt = ac.currentTime + 0.1;
        musicBus.gain.cancelScheduledValues(ac.currentTime); musicBus.gain.setTargetAtTime(1, ac.currentTime, 0.5);
        if (!timer) timer = setInterval(schedule, 250);
        schedule();
      }
      if (!on && playing) {
        playing = false; clearInterval(timer); timer = null;
        musicBus.gain.setTargetAtTime(0.0001, ac.currentTime, 0.6);
        setTimeout(function () { if (!playing && musicBus) musicBus.gain.setTargetAtTime(1, ac.currentTime, 0.01); }, 3000);
      }
    },
    // Nature bed: "rain", "birds", "breeze", or null for none.
    scene: function (name) { if (!ctx()) return; if (name) startBed(name); else { stopBed(); bedName = null; } },
    // Everything quieter (menus), or back to normal.
    duck: function (on) {
      if (!ac) return;
      musicBus.gain.setTargetAtTime(on ? 0.35 : 1, ac.currentTime, 0.2);
      ambBus.gain.setTargetAtTime(on ? 0.35 : 1, ac.currentTime, 0.2);
    },
    // Pause everything while the tab is hidden.
    sleep: function (on) { if (!ac) return; if (on) ac.suspend(); else ac.resume(); },
    fx: function (name, arg) { if (!muted && ac && FX[name]) FX[name](arg); },
    ui: function () { if (!muted && ctx()) tone(988, 0, 0.12, "sine", 0.025); }
  };
})();
