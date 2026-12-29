/* Side-scrolling arcade match engine for Tommy Bowl. */
(function (global) {
  "use strict";

  const W = 480;
  const H = 270;
  const YARD = 8;
  const FIELD_W = 120 * YARD;
  const TOP = 46;
  const BOT = 236;
  const MID = (TOP + BOT) / 2;
  const QUARTER_LEN = 120;

  const OFF_PLAYS = [
    { id: "dive", label: "DIVE" },
    { id: "sweep", label: "SWEEP" },
    { id: "short", label: "SHORT PASS" },
    { id: "deep", label: "DEEP PASS" },
    { id: "pa", label: "PLAY ACTION" },
    { id: "fg", label: "FIELD GOAL" },
    { id: "punt", label: "PUNT" }
  ];
  const DEF_PLAYS = [
    { id: "run", label: "RUN STUFF" },
    { id: "pass", label: "PASS COVER" },
    { id: "blitz", label: "BLITZ" },
    { id: "prevent", label: "PREVENT" },
    { id: "block", label: "FG / PUNT BLOCK" }
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function yardToX(yardFromLeftGoal) {
    return (10 + yardFromLeftGoal) * YARD;
  }

  function xToYard(x) {
    return x / YARD - 10;
  }

  function createMatch(opts) {
    const home = opts.home;
    const away = opts.away;
    const userTeam = opts.userTeam;
    const homeRoster = opts.homeRoster;
    const awayRoster = opts.awayRoster;
    const canvas = opts.canvas;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    const state = {
      home: home,
      away: away,
      userTeam: userTeam,
      score: { home: 0, away: 0 },
      quarter: 1,
      clock: QUARTER_LEN,
      down: 1,
      toGo: 10,
      ballOn: 25,
      possession: "away",
      dir: 1,
      phase: "kickoffReady",
      message: "KICKOFF",
      messageT: 1.4,
      paused: false,
      over: false,
      play: null,
      defPlay: null,
      players: [],
      ball: { x: 0, y: MID, z: 0, vx: 0, vy: 0, vz: 0, live: false, holder: null, inAir: false },
      camX: 0,
      targetIdx: 0,
      controlId: null,
      playClock: 0,
      kickMeter: 0,
      kickDir: 1,
      kicking: false,
      afterScore: null,
      stats: {},
      result: null,
      userOnOffense: false,
      losYard: 25,
      firstDownYard: 35,
      driveStart: 25,
      snapReady: false,
      playTime: 0,
      turnoverPending: false
    };

    function teamObj(side) { return side === "home" ? home : away; }
    function rosterOf(side) {
      const team = teamObj(side);
      if (team.id === "tenn") return TBData.tennesseeRoster();
      return side === "home" ? homeRoster : awayRoster;
    }
    function other(side) { return side === "home" ? "away" : "home"; }
    function isUser(side) { return teamObj(side).id === userTeam; }

    function offenseSide() { return state.possession; }
    function defenseSide() { return other(state.possession); }

    function absYard() {
      return state.possession === "away" ? state.ballOn : 100 - state.ballOn;
    }

    function setMessage(text, t) {
      state.message = text;
      state.messageT = t == null ? 1.2 : t;
    }

    function makePlayer(side, slot, starter, x, y, role) {
      return {
        id: side + "-" + slot,
        side: side,
        slot: slot,
        name: starter ? starter.name : slot,
        rating: starter ? starter.rating : 70,
        x: x,
        y: y,
        vx: 0,
        vy: 0,
        role: role,
        stunned: 0,
        hasBall: false,
        face: 1,
        anim: Math.random() * 10,
        pose: "idle"
      };
    }

    function lineup(side) {
      const s = TBData.starters(rosterOf(side));
      const dir = state.possession === "away" ? 1 : -1;
      const losX = yardToX(absYard());
      const list = [];
      if (side === offenseSide()) {
        list.push(makePlayer(side, "QB", s.QB, losX - dir * 28, MID + 2, "qb"));
        list.push(makePlayer(side, "RB", s.RB, losX - dir * 46, MID + 4, "rb"));
        list.push(makePlayer(side, "WR1", s.WR1, losX - dir * 2, TOP + 16, "wr"));
        list.push(makePlayer(side, "WR2", s.WR2, losX - dir * 2, BOT - 16, "wr"));
        list.push(makePlayer(side, "WR3", s.WR3, losX - dir * 8, TOP + 48, "wr"));
        list.push(makePlayer(side, "TE", s.TE, losX - dir * 2, MID + 34, "te"));
        list.push(makePlayer(side, "LT", s.LT, losX - dir * 2, MID - 32, "ol"));
        list.push(makePlayer(side, "LG", s.LG, losX - dir * 2, MID - 16, "ol"));
        list.push(makePlayer(side, "C", s.C, losX - dir * 2, MID, "ol"));
        list.push(makePlayer(side, "RG", s.RG, losX - dir * 2, MID + 16, "ol"));
        list.push(makePlayer(side, "RT", s.RT, losX - dir * 2, MID + 32, "ol"));
      } else {
        list.push(makePlayer(side, "DE1", s.DE1, losX + dir * 8, MID - 32, "dl"));
        list.push(makePlayer(side, "DE2", s.DE2, losX + dir * 8, MID + 32, "dl"));
        list.push(makePlayer(side, "DT1", s.DT1, losX + dir * 8, MID - 12, "dl"));
        list.push(makePlayer(side, "DT2", s.DT2, losX + dir * 8, MID + 12, "dl"));
        list.push(makePlayer(side, "LB1", s.LB1, losX + dir * 28, MID - 22, "lb"));
        list.push(makePlayer(side, "LB2", s.LB2, losX + dir * 28, MID, "lb"));
        list.push(makePlayer(side, "LB3", s.LB3, losX + dir * 28, MID + 22, "lb"));
        list.push(makePlayer(side, "CB1", s.CB1, losX + dir * 36, TOP + 16, "db"));
        list.push(makePlayer(side, "CB2", s.CB2, losX + dir * 36, BOT - 16, "db"));
        list.push(makePlayer(side, "S1", s.S1, losX + dir * 58, MID - 28, "db"));
        list.push(makePlayer(side, "S2", s.S2, losX + dir * 58, MID + 28, "db"));
      }
      list.forEach(function (p) { p.face = dir; });
      return list;
    }

    function kickoffLineup(kickingSide) {
      const recv = other(kickingSide);
      const kickRight = kickingSide === "away";
      const kickX = kickRight ? yardToX(35) : yardToX(65);
      const recvX = kickRight ? yardToX(80) : yardToX(20);
      const ks = TBData.starters(rosterOf(kickingSide));
      const rs = TBData.starters(rosterOf(recv));
      const players = [];
      players.push(makePlayer(kickingSide, "K", ks.K, kickX - (kickRight ? 16 : -16), MID, "k"));
      for (let i = 0; i < 8; i++) {
        players.push(makePlayer(kickingSide, "COV" + i, ks.LB1, kickX + (kickRight ? 10 : -10), TOP + 14 + i * 22, "cov"));
      }
      players.push(makePlayer(recv, "KR", rs.KR, recvX, MID, "kr"));
      for (let i = 0; i < 6; i++) {
        players.push(makePlayer(recv, "BLK" + i, rs.LT, recvX - (kickRight ? 36 : -36), TOP + 22 + i * 28, "blk"));
      }
      return { players: players, kickRight: kickRight, recv: recv };
    }

    function setupKickoff(kickingSide) {
      const pack = kickoffLineup(kickingSide);
      state.players = pack.players;
      state.possession = pack.recv;
      state.dir = pack.kickRight ? -1 : 1;
      const k = state.players.find(function (p) { return p.role === "k"; });
      state.ball.holder = k.id;
      state.ball.x = k.x;
      state.ball.y = k.y;
      state.ball.inAir = false;
      state.ball.live = false;
      state.phase = "kickoffReady";
      state.userOnOffense = isUser(pack.recv);
      setMessage(teamObj(kickingSide).short + " KICKOFF", 1.1);
      hideCalls();
    }

    function setupScrimmage() {
      const offRight = state.possession === "away";
      state.dir = offRight ? 1 : -1;
      const off = lineup(offenseSide());
      const def = lineup(defenseSide());
      state.players = off.concat(def);
      const qb = state.players.find(function (p) { return p.role === "qb"; });
      state.ball.holder = qb.id;
      state.ball.x = qb.x;
      state.ball.y = qb.y;
      state.ball.z = 0;
      state.ball.inAir = false;
      state.ball.live = false;
      qb.hasBall = true;
      state.userOnOffense = isUser(offenseSide());
      state.controlId = null;
      state.phase = "playcall";
      state.snapReady = false;
      state.play = null;
      state.defPlay = null;
      state.targetIdx = 0;
      showPlayCall();
    }

    function hideCalls() {
      document.getElementById("playcall").classList.add("hidden");
      document.getElementById("choice").classList.add("hidden");
    }

    function showPlayCall() {
      const box = document.getElementById("playcall");
      const title = document.getElementById("pc-title");
      const down = document.getElementById("pc-down");
      const buttons = document.getElementById("pc-buttons");
      const userOff = state.userOnOffense;
      title.textContent = userOff ? "OFFENSE CALL" : "DEFENSE CALL";
      down.textContent = downText();
      buttons.innerHTML = "";
      const plays = userOff ? OFF_PLAYS : DEF_PLAYS;
      plays.forEach(function (p) {
        if (userOff && p.id === "fg" && yardsToGoal() > 48) return;
        if (userOff && p.id === "punt" && state.down < 4 && yardsToGoal() > 40) return;
        const b = document.createElement("button");
        b.className = "btn play-btn";
        b.textContent = p.label;
        b.addEventListener("click", function () {
          TBAudio.unlock();
          TBAudio.sfx.menu();
          choosePlay(p.id);
        });
        buttons.appendChild(b);
      });
      box.classList.remove("hidden");
      TBInput.showTouch(false);
    }

    function choosePlay(id) {
      if (state.userOnOffense) {
        state.play = id;
        state.defPlay = cpuDefenseCall();
      } else {
        state.defPlay = id;
        state.play = cpuOffenseCall();
      }
      hideCalls();
      if (state.play === "fg" || state.play === "punt") {
        startKickPlay();
      } else {
        state.phase = "presnap";
        state.snapReady = true;
        setMessage("PRESS A TO SNAP", 2);
        TBInput.showTouch(true);
      }
    }

    function cpuOffenseCall() {
      if (state.down === 4) {
        if (yardsToGoal() <= 38) return "fg";
        return "punt";
      }
      if (state.toGo >= 8) return Math.random() < 0.55 ? "short" : "deep";
      if (state.toGo <= 2) return Math.random() < 0.6 ? "dive" : "sweep";
      const r = Math.random();
      if (r < 0.28) return "dive";
      if (r < 0.48) return "sweep";
      if (r < 0.74) return "short";
      if (r < 0.88) return "pa";
      return "deep";
    }

    function cpuDefenseCall() {
      if (state.down === 4) return "block";
      if (state.toGo >= 8) return Math.random() < 0.5 ? "pass" : "prevent";
      if (state.toGo <= 2) return "run";
      const r = Math.random();
      if (r < 0.3) return "run";
      if (r < 0.55) return "pass";
      if (r < 0.8) return "blitz";
      return "prevent";
    }

    function downText() {
      const names = ["1ST", "2ND", "3RD", "4TH"];
      const shown = state.ballOn <= 50 ? state.ballOn : 100 - state.ballOn;
      return names[state.down - 1] + " & " + state.toGo + "  @" + shown;
    }

    function yardsToGoal() {
      return 100 - state.ballOn;
    }

    function startKickPlay() {
      state.phase = "kickMeter";
      state.kicking = true;
      state.kickMeter = 0;
      state.kickDir = 1;
      const kicker = TBData.starters(rosterOf(offenseSide()))[state.play === "punt" ? "P" : "K"];
      const losX = yardToX(absYard());
      const dir = state.dir;
      state.players = [
        makePlayer(offenseSide(), "K", kicker, losX - dir * 28, MID, "k"),
        makePlayer(defenseSide(), "RUSH", TBData.starters(rosterOf(defenseSide())).DE1, losX + dir * 8, MID, "dl")
      ];
      state.ball.holder = state.players[0].id;
      setMessage(state.play === "punt" ? "PUNT: PRESS A" : "KICK: PRESS A IN THE ZONE", 2);
      TBInput.showTouch(true);
    }

    function snapBall() {
      if (state.phase !== "presnap") return;
      TBAudio.sfx.snap();
      state.phase = "live";
      state.ball.live = true;
      state.playTime = 0;
      const qb = state.players.find(function (p) { return p.role === "qb"; });
      const rb = state.players.find(function (p) { return p.role === "rb"; });
      if (state.play === "dive" || state.play === "sweep") {
        giveBall(rb);
        state.controlId = rb.id;
        setMessage(rb.name.toUpperCase() + " RUN", 0.7);
      } else {
        giveBall(qb);
        qb.pose = "drop";
        state.controlId = qb.id;
        state.passTargetName = null;
        setMessage(qb.name.toUpperCase() + " DROPS BACK", 0.8);
      }
      if (!state.userOnOffense) {
        const def = nearestDefender(state.ball.x, state.ball.y);
        state.controlId = def ? def.id : null;
      }
    }

    function playLabel(id) {
      const found = OFF_PLAYS.find(function (p) { return p.id === id; });
      return found ? found.label : "";
    }

    function giveBall(p) {
      state.players.forEach(function (pl) { pl.hasBall = false; });
      if (!p) return;
      p.hasBall = true;
      state.ball.holder = p.id;
      state.ball.inAir = false;
      state.ball.x = p.x;
      state.ball.y = p.y;
    }

    function holder() {
      return state.players.find(function (p) { return p.id === state.ball.holder; });
    }

    function receivers() {
      const order = { wr: 0, te: 1, rb: 2 };
      return state.players.filter(function (p) {
        return p.side === offenseSide() && (p.role === "wr" || p.role === "te" || p.role === "rb");
      }).sort(function (a, b) {
        if (a.name === "Peerless Price") return -1;
        if (b.name === "Peerless Price") return 1;
        return (order[a.role] || 9) - (order[b.role] || 9);
      });
    }

    function nearestDefender(x, y) {
      let best = null;
      let bestD = 1e9;
      state.players.forEach(function (p) {
        if (p.side !== defenseSide() && state.phase !== "kickReturn") return;
        if (state.phase === "kickReturn" && p.side !== other(state.possession) && p.role !== "cov") return;
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = p; }
      });
      if (state.phase === "live") {
        best = null;
        bestD = 1e9;
        state.players.forEach(function (p) {
          if (p.side !== defenseSide()) return;
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < bestD) { bestD = d; best = p; }
        });
      }
      return best;
    }

    function throwBall() {
      const qb = holder();
      if (!qb || qb.role !== "qb") return;
      const recs = receivers();
      const target = recs[state.targetIdx % recs.length];
      if (!target) return;
      TBAudio.sfx.snap();
      qb.hasBall = false;
      state.ball.holder = null;
      state.ball.inAir = true;
      state.ball.x = qb.x;
      state.ball.y = qb.y;
      state.ball.z = 8;
      const t = state.play === "deep" ? 0.85 : 0.55;
      const tx = target.x + (target.vx || 0) * t + state.dir * 6;
      const ty = target.y + (target.vy || 0) * t;
      state.ball.vx = (tx - qb.x) / t;
      state.ball.vy = (ty - qb.y) / t;
      state.ball.vz = 28;
      state.ball.targetId = target.id;
      state.ball.airTime = 0;
      state.passTargetName = target.name;
      qb.pose = "throw";
      setMessage("PASS TO " + target.name.toUpperCase(), 0.7);
      if (state.userOnOffense) state.controlId = target.id;
    }

    function tryCatch() {
      if (!state.ball.inAir) return;
      if (state.ball.airTime != null && state.ball.airTime < 0.12) return;
      const target = state.players.find(function (p) { return p.id === state.ball.targetId; });
      let best = null;
      let bestD = 14;
      state.players.forEach(function (p) {
        if (p.role === "qb" || p.role === "ol") return;
        const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
        if (d < bestD && state.ball.z < 16) {
          bestD = d;
          best = p;
        }
      });
      if (target && state.ball.z < 18) {
        const td = Math.hypot(target.x - state.ball.x, target.y - state.ball.y);
        if (td < 26) {
          best = target;
          bestD = td;
        }
      }
      if (!best) return;
      if (target && best.id !== target.id && best.side === offenseSide()) return;
      if (best.side !== offenseSide()) {
        const rec = target && Math.hypot(target.x - state.ball.x, target.y - state.ball.y);
        if (rec != null && rec < bestD + 8) return;
        if (Math.random() > 0.28) return;
      }
      if (best.side === offenseSide()) {
        TBAudio.sfx.catch();
        giveBall(best);
        best.pose = "catch";
        state.passTargetName = best.name;
        if (state.userOnOffense) state.controlId = best.id;
        setMessage(best.name.toUpperCase() + " CATCH", 0.8);
      } else {
        TBAudio.sfx.hit();
        giveBall(best);
        state.turnoverPending = true;
        setMessage("INTERCEPTED BY " + best.name.toUpperCase(), 1.2);
        if (!state.userOnOffense) state.controlId = best.id;
        else {
          const d = nearestDefender(best.x, best.y);
          state.controlId = d ? d.id : null;
        }
      }
    }

    function tackle(tackler, carrier) {
      if (!carrier) return;
      TBAudio.sfx.hit();
      const fumbleChance = 0.04 + (tackler.rating - carrier.rating) * 0.001;
      if (Math.random() < fumbleChance) {
        carrier.hasBall = false;
        state.ball.holder = null;
        state.ball.inAir = false;
        state.ball.x = carrier.x;
        state.ball.y = carrier.y;
        setMessage("FUMBLE", 0.8);
        const rec = nearestAny(carrier.x, carrier.y);
        if (rec) {
          giveBall(rec);
          if (rec.side !== carrier.side) {
            state.turnoverPending = true;
            setMessage("FUMBLE LOST TO " + rec.name.toUpperCase(), 1.1);
          }
        }
      }
      endPlay("tackle");
    }

    function nearestAny(x, y) {
      let best = null;
      let bestD = 16;
      state.players.forEach(function (p) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { bestD = d; best = p; }
      });
      return best;
    }

    function endPlay(reason) {
      if (state.phase !== "live" && state.phase !== "kickReturn" && state.phase !== "kickFlight") return;
      TBAudio.sfx.whistle();
      const car = holder();
      let x = car ? car.x : state.ball.x;
      let yard = xToYard(x);
      yard = clamp(yard, -10, 110);

      if (state.phase === "kickReturn" || state.phase === "kickFlight") {
        finishReturn(yard, reason);
        return;
      }

      const scored = checkScore(yard, car);
      if (scored) return;

      if (state.turnoverPending && car) {
        changePossession(yard, car.side);
        return;
      }

      if (state.ball.inAir && reason !== "catch") {
        incomplete();
        return;
      }

      const gained = state.possession === "away" ? yard - state.ballOn : (100 - yard) - state.ballOn;
      state.ballOn = Math.round(state.possession === "away" ? clamp(yard, 1, 99) : clamp(100 - yard, 1, 99));
      if (state.ballOn >= 100) {
        touchdown();
        return;
      }
      state.toGo -= Math.round(gained);
      if (state.toGo <= 0) {
        state.down = 1;
        state.toGo = Math.min(10, 100 - state.ballOn);
        setMessage("FIRST DOWN", 1);
      } else {
        state.down += 1;
        if (state.down > 4) {
          setMessage("TURNOVER ON DOWNS", 1.1);
          flipField();
          state.phase = "whistle";
          state.messageT = 1.1;
          return;
        }
        setMessage(reason === "oob" ? "OUT OF BOUNDS" : "TACKLED", 0.8);
      }
      state.phase = "whistle";
    }

    function incomplete() {
      setMessage("INCOMPLETE", 0.8);
      state.down += 1;
      if (state.down > 4) {
        setMessage("TURNOVER ON DOWNS", 1.1);
        flipField();
      }
      state.phase = "whistle";
    }

    function checkScore(yard, car) {
      if (!car) return false;
      const off = car.side === offenseSide() || (state.turnoverPending && car.side !== offenseSide());
      if (state.turnoverPending) {
        if ((car.side === "away" && yard >= 100) || (car.side === "home" && yard <= 0)) {
          state.possession = car.side;
          touchdown();
          return true;
        }
        return false;
      }
      if (state.possession === "away" && yard >= 100) { touchdown(); return true; }
      if (state.possession === "home" && yard <= 0) { touchdown(); return true; }
      if (state.possession === "away" && yard <= 0) { safety(); return true; }
      if (state.possession === "home" && yard >= 100) { safety(); return true; }
      return false;
    }

    function touchdown() {
      state.score[state.possession] += 6;
      TBAudio.sfx.score();
      setMessage("TOUCHDOWN " + teamObj(state.possession).short, 1.4);
      state.afterScore = "pat";
      state.phase = "whistle";
    }

    function safety() {
      state.score[defenseSide()] += 2;
      TBAudio.sfx.score();
      setMessage("SAFETY", 1.2);
      state.afterScore = "freeKick";
      state.phase = "whistle";
    }

    function changePossession(yard, newSide) {
      state.possession = newSide;
      const ball = newSide === "away" ? yard : 100 - yard;
      state.ballOn = clamp(Math.round(ball), 1, 99);
      state.down = 1;
      state.toGo = Math.min(10, 100 - state.ballOn);
      state.turnoverPending = false;
      state.phase = "whistle";
    }

    function flipField() {
      state.possession = other(state.possession);
      state.ballOn = 100 - state.ballOn;
      state.ballOn = clamp(state.ballOn, 1, 99);
      state.down = 1;
      state.toGo = Math.min(10, 100 - state.ballOn);
    }

    function finishReturn(yard, reason) {
      const recv = state.possession;
      if ((recv === "away" && yard >= 100) || (recv === "home" && yard <= 0)) {
        state.score[recv] += 6;
        TBAudio.sfx.score();
        setMessage("KICK RETURN TOUCHDOWN", 1.3);
        state.afterScore = "pat";
        state.phase = "whistle";
        return;
      }
      state.ballOn = recv === "away" ? clamp(Math.round(yard), 1, 99) : clamp(Math.round(100 - yard), 1, 99);
      if (reason === "touchback" || state.ballOn < 20) state.ballOn = 25;
      state.down = 1;
      state.toGo = Math.min(10, 100 - state.ballOn);
      setMessage("BALL ON THE " + state.ballOn, 0.9);
      state.phase = "whistle";
      state.afterScore = "scrimmage";
    }

    function doKick(power) {
      TBAudio.sfx.kick();
      const k = holder() || state.players[0];
      state.ball.holder = null;
      state.ball.inAir = true;
      state.ball.x = k.x;
      state.ball.y = k.y;
      state.ball.z = 4;
      const dir = state.phase === "kickoffReady" || state.possession !== (state.players[0] && state.players[0].side)
        ? (state.players.find(function (p) { return p.role === "kr"; }) ? (state.players.find(function (p) { return p.role === "k"; }).x < 480 ? 1 : -1) : state.dir)
        : state.dir;
      if (state.play === "punt") {
        state.ball.vx = dir * (70 + power * 50);
        state.ball.vz = 36;
        state.phase = "kickFlight";
        state.kickKind = "punt";
      } else if (state.play === "fg" || state.play === "pat") {
        const good = power > 0.38 && power < 0.78;
        state.kickGood = good && Math.random() < (0.55 + power * 0.4);
        state.ball.vx = dir * 90;
        state.ball.vz = 40;
        state.phase = "kickFlight";
        state.kickKind = state.play;
      } else {
        state.ball.vx = (k.x < FIELD_W / 2 ? 1 : -1) * (110 + power * 40);
        state.ball.vz = 42;
        state.phase = "kickFlight";
        state.kickKind = "kickoff";
      }
      state.ball.vy = 0;
      state.kicking = false;
    }

    function resolveKickLand() {
      const yard = xToYard(state.ball.x);
      if (state.kickKind === "fg" || state.kickKind === "pat") {
        if (state.kickGood) {
          const pts = state.kickKind === "pat" ? 1 : 3;
          state.score[offenseSide()] += pts;
          TBAudio.sfx.score();
          setMessage(state.kickKind === "pat" ? "EXTRA POINT GOOD" : "FIELD GOAL GOOD", 1.2);
          state.afterScore = "kickoffOther";
        } else {
          setMessage(state.kickKind === "pat" ? "EXTRA POINT NO GOOD" : "FIELD GOAL NO GOOD", 1.2);
          if (state.kickKind === "pat") state.afterScore = "kickoffOther";
          else {
            flipField();
            state.afterScore = "scrimmage";
          }
        }
        state.phase = "whistle";
        return;
      }
      if (state.kickKind === "punt") {
        let land = clamp(yard, 1, 99);
        const recvBall = state.possession === "away" ? 100 - land : land;
        state.possession = defenseSide();
        state.ballOn = clamp(Math.round(recvBall < 20 ? 20 : recvBall), 1, 99);
        if (recvBall <= 0 || recvBall >= 100) state.ballOn = 20;
        state.down = 1;
        state.toGo = Math.min(10, 100 - state.ballOn);
        setMessage("PUNT DOWNED", 1);
        state.afterScore = "scrimmage";
        state.phase = "whistle";
        return;
      }
      const kr = state.players.find(function (p) { return p.role === "kr"; });
      if (kr) {
        kr.x = state.ball.x;
        kr.y = state.ball.y;
        giveBall(kr);
        state.phase = "kickReturn";
        state.userOnOffense = isUser(state.possession);
        state.controlId = state.userOnOffense ? kr.id : (nearestCover(kr) || {}).id;
        setMessage("RETURN", 0.6);
      }
    }

    function nearestCover(kr) {
      let best = null;
      let bestD = 1e9;
      state.players.forEach(function (p) {
        if (p.role !== "cov") return;
        const d = dist(p, kr);
        if (d < bestD) { bestD = d; best = p; }
      });
      return best;
    }

    function showChoice(title, options, cb) {
      const box = document.getElementById("choice");
      document.getElementById("choice-title").textContent = title;
      const buttons = document.getElementById("choice-buttons");
      buttons.innerHTML = "";
      options.forEach(function (opt) {
        const b = document.createElement("button");
        b.className = "btn";
        b.textContent = opt.label;
        b.addEventListener("click", function () {
          TBAudio.sfx.menu();
          box.classList.add("hidden");
          cb(opt.id);
        });
        buttons.appendChild(b);
      });
      box.classList.remove("hidden");
      TBInput.showTouch(false);
    }

    function afterWhistle() {
      if (state.clock <= 0 && state.quarter >= 4 && state.afterScore !== "pat") {
        endGame();
        return;
      }
      if (state.clock <= 0 && state.quarter < 4) {
        if (state.quarter === 2) {
          state.quarter = 3;
          state.clock = QUARTER_LEN;
          setMessage("SECOND HALF", 1.2);
          setupKickoff("home");
          return;
        }
        state.quarter += 1;
        state.clock = QUARTER_LEN;
        setMessage("QUARTER " + state.quarter, 1);
      }
      if (state.afterScore === "pat") {
        state.afterScore = null;
        if (isUser(state.possession)) {
          showChoice("TOUCHDOWN", [
            { id: "pat", label: "KICK EXTRA POINT" },
            { id: "two", label: "GO FOR TWO" }
          ], function (id) {
            if (id === "two") {
              state.ballOn = 97;
              state.down = 1;
              state.toGo = 3;
              state.play = "dive";
              setupScrimmage();
              state.twoPoint = true;
            } else {
              state.play = "pat";
              startKickPlay();
            }
          });
        } else {
          state.play = "pat";
          startKickPlay();
        }
        return;
      }
      if (state.afterScore === "kickoffOther") {
        const kick = state.possession;
        state.afterScore = null;
        setupKickoff(kick);
        return;
      }
      if (state.afterScore === "freeKick") {
        const kick = state.possession;
        state.afterScore = null;
        setupKickoff(kick);
        return;
      }
      if (state.afterScore === "scrimmage") {
        state.afterScore = null;
        setupScrimmage();
        return;
      }
      if (state.twoPoint) {
        state.twoPoint = false;
        state.afterScore = "kickoffOther";
        setupKickoff(state.possession);
        return;
      }
      setupScrimmage();
    }

    function endGame() {
      state.over = true;
      state.phase = "over";
      hideCalls();
      TBInput.showTouch(false);
      state.result = {
        home: home.id,
        away: away.id,
        homeScore: state.score.home,
        awayScore: state.score.away
      };
      setMessage("FINAL", 99);
      if (opts.onEnd) opts.onEnd(state.result);
    }

    function simRest() {
      const h = teamObj("home");
      const a = teamObj("away");
      const hr = h.prestige + (Math.random() * 16 - 4);
      const ar = a.prestige + (Math.random() * 16 - 4);
      while (state.score.home + state.score.away < 28 || Math.random() < 0.4) {
        if (Math.random() < hr / (hr + ar)) state.score.home += Math.random() < 0.7 ? 7 : 3;
        else state.score.away += Math.random() < 0.7 ? 7 : 3;
        if (state.score.home + state.score.away > 70) break;
      }
      if (state.score.home === state.score.away) state.score.home += 3;
      state.clock = 0;
      state.quarter = 4;
      endGame();
    }

    function updateLive(dt, input) {
      state.playTime += dt;
      const car = holder();
      const user = state.players.find(function (p) { return p.id === state.controlId; });

      if (state.userOnOffense && car && car.role === "qb" && input.bTap) {
        const recs = receivers();
        state.targetIdx = (state.targetIdx + 1) % recs.length;
        TBAudio.sfx.menu();
      }
      if (!state.userOnOffense && input.bTap) {
        const defs = state.players.filter(function (p) { return p.side === defenseSide(); });
        const idx = Math.max(0, defs.findIndex(function (p) { return p.id === state.controlId; }));
        state.controlId = defs[(idx + 1) % defs.length].id;
      }

      if (input.aTap) {
        if (state.userOnOffense && car && car.role === "qb" && (state.play === "short" || state.play === "deep" || state.play === "pa")) {
          throwBall();
        } else if (state.ball.inAir) {
          tryCatch();
        } else if (!state.userOnOffense && car) {
          const u = state.players.find(function (p) { return p.id === state.controlId; });
          if (u && dist(u, car) < 14) tackle(u, car);
        } else if (state.userOnOffense && car) {
          car.stunned = 0.05;
          car.vx += state.dir * 20;
        }
      }

      state.players.forEach(function (p) {
        if (p.stunned > 0) { p.stunned -= dt; return; }
        const controlled = user && p.id === user.id;
        let tx = p.x;
        let ty = p.y;
        let speed = 38 + p.rating * 0.18;
        if (controlled) {
          const turbo = input.turbo ? 1.35 : 1;
          p.vx = input.x * speed * turbo;
          p.vy = input.y * speed * turbo;
          if (p.hasBall && Math.abs(input.x) < 0.15 && Math.abs(input.y) < 0.15) {
            const passPlay = state.play === "short" || state.play === "deep" || state.play === "pa";
            p.vx += state.dir * (passPlay && p.role === "qb" ? -16 : 22);
          }
          if (input.bTap && state.userOnOffense && p.hasBall) {
            p.vy += (Math.random() < 0.5 ? -1 : 1) * 50;
            p.pose = "juke";
          }
        } else {
          aiMove(p, car, dt);
          return;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.x = clamp(p.x, 4, FIELD_W - 4);
        p.y = clamp(p.y, TOP + 8, BOT - 8);
        if (Math.abs(p.vx) > 4) p.face = p.vx > 0 ? 1 : -1;
        p.anim += dt * (Math.hypot(p.vx, p.vy) > 8 ? 10 : 3);
        if (p.pose !== "throw" && p.pose !== "catch" && p.pose !== "juke") {
          p.pose = Math.hypot(p.vx, p.vy) > 8 ? "run" : "idle";
        }
      });
      separatePlayers();

      if (car) {
        state.ball.x = car.x;
        state.ball.y = car.y;
        if (car.y <= TOP + 7 || car.y >= BOT - 7) endPlay("oob");
        const yard = xToYard(car.x);
        if (!state.turnoverPending) {
          if (state.possession === "away" && yard >= 100) endPlay("td");
          if (state.possession === "home" && yard <= 0) endPlay("td");
        } else {
          checkScore(yard, car) || null;
          if (state.phase !== "live") return;
        }
        state.players.forEach(function (d) {
          if (state.phase !== "live") return;
          if (d.side === car.side) return;
          const passPlay = state.play === "short" || state.play === "deep" || state.play === "pa";
          if (state.playTime < (passPlay ? 1.15 : 0.7)) return;
          if (dist(d, car) < 8 && Math.random() < 0.028 + d.rating * 0.0003) tackle(d, car);
        });
      }

      if (state.ball.inAir) {
        state.ball.airTime = (state.ball.airTime || 0) + dt;
        state.ball.x += state.ball.vx * dt;
        state.ball.y += state.ball.vy * dt;
        state.ball.z += state.ball.vz * dt;
        state.ball.vz -= 70 * dt;
        tryCatch();
        if (state.ball.z <= 0) {
          state.ball.inAir = false;
          incomplete();
        }
      }

      if (!state.userOnOffense && state.playTime > 0.7 && car && car.role === "qb" && (state.play === "short" || state.play === "deep" || state.play === "pa")) {
        throwBall();
      }
      if (state.userOnOffense && !car && !state.ball.inAir && state.playTime > 0.2 && (state.play === "dive" || state.play === "sweep")) {
        const rb = state.players.find(function (p) { return p.role === "rb"; });
        if (rb) giveBall(rb);
      }

      if (state.playTime > 9) endPlay("tackle");
    }

    function aiMove(p, car, dt) {
      let tx = p.x;
      let ty = p.y;
      const speed = 34 + p.rating * 0.16;
      const dir = p.side === offenseSide() ? state.dir : -state.dir;
      if (p.role === "wr" || p.role === "te") {
        const depth = state.play === "deep" ? 78 : state.play === "short" ? 40 : (p.role === "te" ? 18 : 24);
        const qb = state.players.find(function (q) { return q.role === "qb"; }) || p;
        tx = qb.x + dir * depth;
        ty = p.slot === "WR1" ? TOP + 18 : p.slot === "WR2" ? BOT - 18 : p.slot === "WR3" ? TOP + 52 : MID + 36;
        if (state.play === "sweep") ty = p.y;
        if (state.ball.inAir && state.ball.targetId === p.id) {
          tx = state.ball.x;
          ty = state.ball.y;
        }
      } else if (p.role === "ol") {
        const rush = state.players.find(function (d) { return d.side !== p.side && d.role === "dl" && Math.abs(d.y - p.y) < 14; });
        if (rush) { tx = rush.x; ty = rush.y; }
      } else if (p.role === "rb" && !p.hasBall) {
        tx = p.x + dir * 10;
      } else if (p.role === "qb" && !p.hasBall) {
        tx = p.x - dir * 4;
      } else if (p.side === defenseSide() || p.role === "cov") {
        const target = car || (state.ball.inAir ? state.ball : null);
        if (target) {
          tx = target.x;
          ty = target.y;
        }
        const blocker = state.players.find(function (o) {
          return o.role === "ol" && Math.hypot(o.x - p.x, o.y - p.y) < 12;
        });
        if (blocker && (p.role === "dl" || p.role === "lb")) {
          tx = p.x;
          ty = p.y;
        }
        if (state.defPlay === "prevent" && p.role === "db") tx += (p.side === "home" ? -1 : 1) * 10;
        if (state.defPlay === "blitz" && (p.role === "lb" || p.role === "db")) {
          const qb = state.players.find(function (q) { return q.role === "qb"; });
          if (qb && car && car.role === "qb") { tx = qb.x; ty = qb.y; }
        }
      } else if (p.role === "kr" && !p.hasBall) {
        tx = state.ball.x;
        ty = state.ball.y;
      } else if (p.hasBall) {
        tx = p.x + (state.possession === "away" ? 48 : -48);
        ty = MID + (p.y - MID) * 0.2;
      } else if (p.role === "blk") {
        tx = p.x + (state.possession === "away" ? -20 : 20);
      }
      const dx = tx - p.x;
      const dy = ty - p.y;
      const m = Math.hypot(dx, dy) || 1;
      p.vx = (dx / m) * speed;
      p.vy = (dy / m) * speed;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.x = clamp(p.x, 4, FIELD_W - 4);
      p.y = clamp(p.y, TOP + 8, BOT - 8);
      if (Math.abs(p.vx) > 4) p.face = p.vx > 0 ? 1 : -1;
      p.anim = (p.anim || 0) + dt * (speed > 8 ? 10 : 3);
      if (p.pose !== "throw" && p.pose !== "catch") p.pose = "run";
    }

    function separatePlayers() {
      for (let i = 0; i < state.players.length; i++) {
        for (let j = i + 1; j < state.players.length; j++) {
          const a = state.players[i];
          const b = state.players[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0 && d < 16) {
            const push = (16 - d) * 0.4;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
    }

    function updateKickReturn(dt, input) {
      state.playTime += dt;
      const car = holder();
      const user = state.players.find(function (p) { return p.id === state.controlId; });
      const userDriving = Math.abs(input.x) > 0.15 || Math.abs(input.y) > 0.15;
      state.players.forEach(function (p) {
        if (user && p.id === user.id && userDriving) {
          const turbo = input.turbo ? 1.35 : 1;
          p.x += input.x * 52 * turbo * dt;
          p.y += input.y * 52 * turbo * dt;
        } else {
          aiMove(p, car, dt);
        }
        p.x = clamp(p.x, 4, FIELD_W - 4);
        p.y = clamp(p.y, TOP + 8, BOT - 8);
        p.anim = (p.anim || 0) + dt * 10;
        p.pose = "run";
      });
      separatePlayers();
      if (car) {
        state.ball.x = car.x;
        state.ball.y = car.y;
        if (car.y <= TOP + 7 || car.y >= BOT - 7) endPlay("oob");
        const yard = xToYard(car.x);
        if ((state.possession === "away" && yard >= 100) || (state.possession === "home" && yard <= 0)) endPlay("td");
        state.players.forEach(function (d) {
          if (d.role === "cov" && dist(d, car) < 9) endPlay("tackle");
        });
      }
      if (input.aTap && !state.userOnOffense && car && user && dist(user, car) < 14) endPlay("tackle");
      if (state.playTime > 8) endPlay("tackle");
    }

    function update(dt, input) {
      if (state.paused || state.over) return;
      if (input.pauseTap && (state.phase === "live" || state.phase === "presnap" || state.phase === "kickReturn" || state.phase === "kickoffReady")) {
        state.paused = true;
        document.getElementById("screen-pause").classList.add("active");
        return;
      }
      if (state.messageT > 0) state.messageT -= dt;

      if (state.phase === "kickoffReady") {
        if (input.aTap || state.messageT <= 0) {
          state.phase = "kickMeter";
          state.play = "kickoff";
          state.kicking = true;
        }
      }

      if (state.phase === "kickMeter") {
        state.kickMeter += state.kickDir * dt * 1.3;
        if (state.kickMeter > 1) { state.kickMeter = 1; state.kickDir = -1; }
        if (state.kickMeter < 0) { state.kickMeter = 0; state.kickDir = 1; }
        const cpuKick = (state.play === "kickoff" && !isUser(state.players.find(function (p) { return p.role === "k"; }).side))
          || ((state.play === "fg" || state.play === "punt" || state.play === "pat") && !isUser(offenseSide()));
        if (cpuKick && state.kickMeter > 0.55) doKick(0.62);
        else if (input.aTap) doKick(state.kickMeter);
      }

      if (state.phase === "presnap" && input.aTap) {
        snapBall();
        input = Object.assign({}, input, { aTap: false, a: false });
      }
      if (state.phase === "live") {
        state.clock = Math.max(0, state.clock - dt);
        updateLive(dt, input);
      }
      if (state.phase === "kickFlight") {
        state.ball.x += state.ball.vx * dt;
        state.ball.z += state.ball.vz * dt;
        state.ball.vz -= 55 * dt;
        if (state.ball.z <= 0) resolveKickLand();
      }
      if (state.phase === "kickReturn") {
        state.clock = Math.max(0, state.clock - dt * 0.4);
        updateKickReturn(dt, input);
      }
      if (state.phase === "whistle" && state.messageT <= 0) afterWhistle();

      const focus = holder() || state.ball;
      state.camX = clamp(focus.x - W / 2, 0, FIELD_W - W);
    }

    function drawCrowd(y, h) {
      ctx.fillStyle = "#1a2744";
      ctx.fillRect(0, y, W, h);
      for (let i = 0; i < 80; i++) {
        const cx = (i * 17 + Math.floor(state.camX / 6)) % W;
        const cy = y + 2 + (i * 5) % Math.max(2, h - 3);
        ctx.fillStyle = i % 3 === 0 ? "#ff8200" : i % 3 === 1 ? "#f4f0e0" : "#c44536";
        ctx.fillRect(cx, cy, 2, 2);
      }
    }

    function drawField() {
      ctx.fillStyle = "#0d1a12";
      ctx.fillRect(0, 0, W, H);
      drawCrowd(28, 16);
      drawCrowd(BOT + 2, H - BOT - 2);
      const cam = state.camX;
      for (let yd = 0; yd < 120; yd++) {
        const x = yd * YARD - cam;
        if (x < -YARD || x > W) continue;
        if (yd < 10) ctx.fillStyle = home.colors[0];
        else if (yd >= 110) ctx.fillStyle = away.colors[0];
        else ctx.fillStyle = ((Math.floor((yd - 10) / 5) % 2) === 0) ? "#2f9a3c" : "#248433";
        ctx.fillRect(x, TOP, YARD + 1, BOT - TOP);
      }
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      for (let yd = 10; yd < 110; yd++) {
        const x = yd * YARD - cam;
        ctx.fillRect(x, TOP + 28, 3, 2);
        ctx.fillRect(x, BOT - 30, 3, 2);
      }
      ctx.font = "8px Courier New";
      ctx.textAlign = "center";
      for (let n = 10; n <= 50; n += 10) {
        [n, 100 - n].forEach(function (yard) {
          const x = yardToX(yard) - cam;
          if (x < -10 || x > W + 10) return;
          ctx.fillStyle = "rgba(255,255,255,0.9)";
          ctx.fillRect(yardToX(yard) - cam, TOP, 1, BOT - TOP);
          ctx.fillStyle = "rgba(10, 40, 16, 0.55)";
          ctx.fillRect(x - 8, TOP + 4, 16, 10);
          ctx.fillRect(x - 8, BOT - 14, 16, 10);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(String(n), x, TOP + 12);
          ctx.fillText(String(n), x, BOT - 6);
        });
      }
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(yardToX(0) - cam, TOP, 2, BOT - TOP);
      ctx.fillRect(yardToX(100) - cam, TOP, 2, BOT - TOP);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "8px Courier New";
      ctx.fillText(home.short, yardToX(0) - cam + 6, MID);
      ctx.fillText(away.short, yardToX(100) - cam - 28, MID);

      const los = yardToX(absYard()) - cam;
      ctx.fillStyle = "#f4e27a";
      ctx.fillRect(los, TOP, 1, BOT - TOP);
      const fdYard = state.possession === "away" ? state.ballOn + state.toGo : 100 - state.ballOn - state.toGo;
      const fd = yardToX(clamp(fdYard, 0, 100)) - cam;
      ctx.fillStyle = "#ff9f1a";
      ctx.fillRect(fd, TOP, 2, BOT - TOP);

      ctx.fillStyle = "#f7f1d8";
      ctx.fillRect(0, TOP - 3, W, 3);
      ctx.fillRect(0, BOT, W, 3);
    }

    function drawFootball(x, y, scale) {
      const s = scale || 1;
      ctx.fillStyle = "#5a2c10";
      ctx.fillRect(x - 3 * s, y - 2 * s, 7 * s, 4 * s);
      ctx.fillStyle = "#8a4518";
      ctx.fillRect(x - 2 * s, y - 1 * s, 5 * s, 2 * s);
      ctx.fillStyle = "#f4f0e0";
      ctx.fillRect(x, y - 1 * s, 1 * s, 2 * s);
    }

    function drawPlayer(p) {
      const x = Math.round(p.x - state.camX);
      const y = Math.round(p.y);
      if (x < -16 || x > W + 16) return;
      const team = teamObj(p.side);
      const face = p.face || 1;
      const step = Math.floor((p.anim || 0) % 2);
      const run = p.pose === "run" || p.pose === "drop";
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x - 5, y + 7, 11, 2);

      const leg = run ? (step ? 2 : -1) : 0;
      ctx.fillStyle = "#f2f2f2";
      ctx.fillRect(x - 3, y + 3, 3, 5 + (step ? 1 : 0));
      ctx.fillRect(x + 1, y + 3, 3, 5 + (step ? 0 : 1));
      ctx.fillStyle = "#1b1b1b";
      ctx.fillRect(x - 3 + leg, y + 7, 3, 2);
      ctx.fillRect(x + 1 - leg, y + 7, 3, 2);

      ctx.fillStyle = team.colors[1];
      ctx.fillRect(x - 4, y - 1, 9, 5);
      ctx.fillStyle = team.colors[0];
      ctx.fillRect(x - 5, y - 6, 11, 6);
      ctx.fillStyle = team.colors[1];
      ctx.fillRect(x - 1, y - 5, 3, 4);

      const armY = p.pose === "throw" ? y - 10 : y - 4;
      ctx.fillStyle = team.colors[0];
      ctx.fillRect(x - 7, y - 5, 3, 4);
      ctx.fillRect(x + 5, armY, 3, 4);
      ctx.fillStyle = "#e7c39a";
      ctx.fillRect(x - 7, y - 1, 2, 2);
      ctx.fillRect(x + 6, armY + 3, 2, 2);

      ctx.fillStyle = team.colors[0];
      ctx.fillRect(x - 4, y - 12, 9, 6);
      ctx.fillStyle = "#d9d9d9";
      ctx.fillRect(x + (face > 0 ? 3 : -5), y - 10, 3, 2);
      ctx.fillStyle = "#111";
      ctx.fillRect(x + (face > 0 ? 5 : -6), y - 10, 1, 3);
      ctx.fillStyle = "#e7c39a";
      ctx.fillRect(x - 2, y - 7, 5, 2);

      if (p.hasBall) drawFootball(x + face * 6, y - 1, 1);

      if (p.id === state.controlId) {
        ctx.fillStyle = "#ffe566";
        ctx.fillRect(x - 2, y - 18, 5, 2);
        ctx.fillRect(x - 1, y - 16, 3, 2);
        ctx.strokeStyle = "#ffe566";
        ctx.strokeRect(x - 8, y - 14, 17, 24);
      }
      if (state.ball.inAir && state.ball.targetId === p.id) {
        ctx.strokeStyle = "#ffffff";
        ctx.strokeRect(x - 7, y - 13, 15, 22);
      }
      if (p.hasBall || p.id === state.controlId) {
        ctx.font = "8px Courier New";
        ctx.textAlign = "center";
        ctx.fillStyle = "#000";
        ctx.fillText(p.name, x + 1, y - 20);
        ctx.fillStyle = p.hasBall ? "#ffe566" : "#ffffff";
        ctx.fillText(p.name, x, y - 21);
        ctx.textAlign = "left";
      }
    }

    function drawHud() {
      ctx.fillStyle = "#101820";
      ctx.fillRect(0, 0, W, 28);
      ctx.fillStyle = "#ff8200";
      ctx.fillRect(0, 26, W, 2);
      ctx.font = "10px Courier New";
      ctx.fillStyle = away.colors[0];
      ctx.fillText(away.short, 8, 14);
      ctx.fillStyle = "#fff4dc";
      ctx.fillText(String(state.score.away), 48, 14);
      ctx.fillStyle = home.colors[0];
      ctx.fillText(home.short, 8, 26);
      ctx.fillStyle = "#fff4dc";
      ctx.fillText(String(state.score.home), 48, 26);
      const mm = Math.floor(state.clock / 60);
      const ss = Math.floor(state.clock % 60).toString().padStart(2, "0");
      ctx.fillStyle = "#f4c430";
      ctx.fillText("Q" + state.quarter + " " + mm + ":" + ss, 168, 14);
      ctx.fillStyle = "#fff4dc";
      ctx.fillText(downText(), 168, 26);

      const car = holder();
      const recs = receivers();
      const target = recs[state.targetIdx % Math.max(1, recs.length)];
      ctx.fillStyle = "#fff4dc";
      ctx.textAlign = "right";
      if (car) ctx.fillText(car.name, 430, 14);
      else if (state.ball.inAir && state.passTargetName) ctx.fillText("PASS", 430, 14);
      if (state.ball.inAir && state.passTargetName) {
        ctx.fillText("TO " + state.passTargetName, 430, 26);
      } else if (car) {
        ctx.fillText(car.role === "qb" ? "QB" : "BALL", 430, 26);
      } else if (target && (state.play === "short" || state.play === "deep" || state.play === "pa") && state.phase === "presnap") {
        ctx.fillText("TO " + target.name, 430, 26);
      }
      ctx.textAlign = "left";
      if (state.messageT > 0 && state.message) {
        ctx.fillStyle = "rgba(8,12,18,0.72)";
        ctx.fillRect(100, BOT - 22, 280, 16);
        ctx.fillStyle = "#ffe566";
        ctx.textAlign = "center";
        ctx.fillText(state.message, 240, BOT - 11);
        ctx.textAlign = "left";
      }
      if (state.phase === "kickMeter") {
        ctx.fillStyle = "#000";
        ctx.fillRect(140, BOT - 36, 200, 10);
        ctx.fillStyle = "#ff8200";
        ctx.fillRect(140, BOT - 36, 200 * state.kickMeter, 10);
        ctx.fillStyle = "#7dff7d";
        ctx.fillRect(140 + 200 * 0.38, BOT - 36, 200 * 0.4, 10);
      }
    }

    function draw() {
      drawField();
      const ordered = state.players.slice().sort(function (a, b) { return a.y - b.y; });
      ordered.forEach(drawPlayer);
      if (state.ball.inAir || !state.ball.holder) {
        const x = Math.round(state.ball.x - state.camX);
        const y = Math.round(state.ball.y - state.ball.z);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(x - 2, Math.round(state.ball.y) + 6, 6, 2);
        drawFootball(x, y, 1);
      }
      drawHud();
    }

    function resume() {
      state.paused = false;
      document.getElementById("screen-pause").classList.remove("active");
    }

    setupKickoff("home");

    return {
      state: state,
      update: update,
      draw: draw,
      resume: resume,
      simRest: simRest,
      choosePlay: choosePlay,
      snapBall: snapBall
    };
  }

  global.TBMatch = {
    create: createMatch,
    OFF_PLAYS: OFF_PLAYS,
    DEF_PLAYS: DEF_PLAYS
  };
})(window);
