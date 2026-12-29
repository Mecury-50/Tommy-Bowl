/* Keyboard, gamepad, and iPhone landscape touch controls. */
(function (global) {
  "use strict";

  const keys = Object.create(null);
  const pressed = Object.create(null);
  const touch = {
    active: false,
    dx: 0,
    dy: 0,
    a: false,
    b: false,
    turbo: false,
    pause: false,
    aTap: false,
    bTap: false,
    pauseTap: false
  };

  let stickId = null;
  let stickOrigin = { x: 0, y: 0 };

  function setKey(code, down) {
    if (down && !keys[code]) pressed[code] = true;
    keys[code] = down;
  }

  window.addEventListener("keydown", function (e) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Spacebar"].indexOf(e.key) >= 0) {
      e.preventDefault();
    }
    setKey(e.code, true);
  });
  window.addEventListener("keyup", function (e) {
    setKey(e.code, false);
  });

  function bindHold(el, on, off) {
    if (!el) return;
    const start = function (e) {
      e.preventDefault();
      on();
    };
    const end = function (e) {
      e.preventDefault();
      off();
    };
    el.addEventListener("touchstart", start, { passive: false });
    el.addEventListener("touchend", end, { passive: false });
    el.addEventListener("touchcancel", end, { passive: false });
    el.addEventListener("mousedown", start);
    el.addEventListener("mouseup", end);
    el.addEventListener("mouseleave", end);
  }

  function initTouch() {
    const stick = document.getElementById("stick");
    const knob = document.getElementById("stick-knob");
    const btnA = document.getElementById("btn-a");
    const btnB = document.getElementById("btn-b");
    const btnT = document.getElementById("btn-turbo");
    const btnP = document.getElementById("btn-pause");

    function moveKnob(dx, dy) {
      const max = 34;
      const m = Math.hypot(dx, dy) || 1;
      const k = Math.min(max, m);
      knob.style.transform = "translate(" + (dx / m) * k + "px," + (dy / m) * k + "px)";
    }

    function resetStick() {
      stickId = null;
      touch.dx = 0;
      touch.dy = 0;
      knob.style.transform = "translate(0,0)";
    }

    stick.addEventListener("touchstart", function (e) {
      e.preventDefault();
      const t = e.changedTouches[0];
      stickId = t.identifier;
      const r = stick.getBoundingClientRect();
      stickOrigin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      touch.active = true;
    }, { passive: false });

    window.addEventListener("touchmove", function (e) {
      if (stickId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier !== stickId) continue;
        e.preventDefault();
        let dx = t.clientX - stickOrigin.x;
        let dy = t.clientY - stickOrigin.y;
        const m = Math.hypot(dx, dy);
        if (m > 40) {
          dx = dx / m * 40;
          dy = dy / m * 40;
        }
        touch.dx = dx / 40;
        touch.dy = dy / 40;
        moveKnob(dx, dy);
      }
    }, { passive: false });

    window.addEventListener("touchend", function (e) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === stickId) resetStick();
      }
    });
    window.addEventListener("touchcancel", resetStick);

    bindHold(btnA, function () { if (!touch.a) touch.aTap = true; touch.a = true; }, function () { touch.a = false; });
    bindHold(btnB, function () { if (!touch.b) touch.bTap = true; touch.b = true; }, function () { touch.b = false; });
    bindHold(btnT, function () { touch.turbo = true; }, function () { touch.turbo = false; });
    bindHold(btnP, function () { touch.pauseTap = true; touch.pause = true; }, function () { touch.pause = false; });
  }

  function axisFromKeys() {
    let x = 0;
    let y = 0;
    if (keys.ArrowLeft || keys.KeyA) x -= 1;
    if (keys.ArrowRight || keys.KeyD) x += 1;
    if (keys.ArrowUp || keys.KeyW) y -= 1;
    if (keys.ArrowDown || keys.KeyS) y += 1;
    return { x: x, y: y };
  }

  function gamepadState() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && pads[0];
    if (!gp) return null;
    const ax = Math.abs(gp.axes[0]) > 0.25 ? gp.axes[0] : 0;
    const ay = Math.abs(gp.axes[1]) > 0.25 ? gp.axes[1] : 0;
    const hatX = (gp.buttons[14] && gp.buttons[14].pressed ? -1 : 0) + (gp.buttons[15] && gp.buttons[15].pressed ? 1 : 0);
    const hatY = (gp.buttons[12] && gp.buttons[12].pressed ? -1 : 0) + (gp.buttons[13] && gp.buttons[13].pressed ? 1 : 0);
    return {
      x: ax || hatX,
      y: ay || hatY,
      a: !!(gp.buttons[0] && gp.buttons[0].pressed),
      b: !!(gp.buttons[1] && gp.buttons[1].pressed),
      turbo: !!(gp.buttons[2] && gp.buttons[2].pressed) || !!(gp.buttons[7] && gp.buttons[7].value > 0.4),
      pause: !!(gp.buttons[9] && gp.buttons[9].pressed)
    };
  }

  let prevPadA = false;
  let prevPadB = false;
  let prevPadPause = false;

  function poll() {
    const keyAxis = axisFromKeys();
    const pad = gamepadState();
    let x = keyAxis.x || touch.dx;
    let y = keyAxis.y || touch.dy;
    if (pad && (pad.x || pad.y)) {
      x = pad.x;
      y = pad.y;
    }
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }

    const aDown = !!(keys.Space || keys.KeyZ || keys.Enter || touch.a || (pad && pad.a));
    const bDown = !!(keys.KeyX || keys.KeyK || touch.b || (pad && pad.b));
    const turbo = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyC || touch.turbo || (pad && pad.turbo));
    const pauseDown = !!(keys.Escape || keys.KeyP || (pad && pad.pause));

    const aTap = !!(pressed.Space || pressed.KeyZ || pressed.Enter || touch.aTap || (pad && pad.a && !prevPadA));
    const bTap = !!(pressed.KeyX || pressed.KeyK || touch.bTap || (pad && pad.b && !prevPadB));
    const pauseTap = !!(pressed.Escape || pressed.KeyP || touch.pauseTap || (pad && pad.pause && !prevPadPause));

    prevPadA = !!(pad && pad.a);
    prevPadB = !!(pad && pad.b);
    prevPadPause = !!(pad && pad.pause);

    Object.keys(pressed).forEach(function (k) { pressed[k] = false; });
    touch.aTap = false;
    touch.bTap = false;
    touch.pauseTap = false;

    return { x: x, y: y, a: aDown, b: bDown, turbo: turbo, aTap: aTap, bTap: bTap, pauseTap: pauseTap, pause: pauseDown };
  }

  global.TBInput = {
    initTouch: initTouch,
    poll: poll,
    showTouch: function (on) {
      const el = document.getElementById("touch");
      if (!el) return;
      const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
      el.classList.toggle("hidden", !(on && (coarse || "ontouchstart" in window)));
    }
  };
})(window);
