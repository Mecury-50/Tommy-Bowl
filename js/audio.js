/* Original Web Audio blips and a short title loop. No sampled or copied music. */
(function (global) {
  "use strict";

  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = when || ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.05, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  const SFX = {
    menu: function () { tone(520, 0.08, "square", 0.04); },
    snap: function () { tone(180, 0.06, "square", 0.05); tone(240, 0.08, "square", 0.04); },
    hit: function () { tone(90, 0.1, "sawtooth", 0.06); },
    catch: function () { tone(660, 0.07, "square", 0.04); },
    whistle: function () { tone(880, 0.12, "triangle", 0.05); tone(1180, 0.16, "triangle", 0.04); },
    score: function () {
      tone(523, 0.1, "square", 0.05);
      tone(659, 0.1, "square", 0.05, (ctx && ctx.currentTime + 0.1) || 0);
      tone(784, 0.18, "square", 0.05, (ctx && ctx.currentTime + 0.2) || 0);
    },
    kick: function () { tone(140, 0.12, "square", 0.05); }
  };

  const MELODY = [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 440, 392, 330, 294];

  function startMusic() {
    stopMusic();
    const ac = ensure();
    if (!ac) return;
    musicStep = 0;
    musicTimer = setInterval(function () {
      if (muted) return;
      const n = MELODY[musicStep % MELODY.length];
      tone(n, 0.16, "square", 0.025);
      if (musicStep % 2 === 0) tone(n / 2, 0.18, "triangle", 0.02);
      musicStep++;
    }, 220);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  global.TBAudio = {
    unlock: ensure,
    sfx: SFX,
    startMusic: startMusic,
    stopMusic: stopMusic,
    toggleMute: function () { muted = !muted; return muted; }
  };
})(window);
