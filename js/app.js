/* Tommy Bowl front end: menus, rosters, exhibition, dynasty, match loop. */
(function () {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  let screen = "title";
  let match = null;
  let last = 0;
  let mode = null;
  let pickMode = null;
  let userTeam = "tenn";
  let oppTeam = "bama";
  let rosterIndex = TBData.TEAMS.findIndex(function (t) { return t.id === "tenn"; });
  let dynasty = TBDynasty.load();
  let lastResult = null;
  let attractT = 0;

  function $(id) { return document.getElementById(id); }

  function showScreen(id) {
    document.querySelectorAll(".screen").forEach(function (el) { el.classList.remove("active"); });
    const el = $("screen-" + id);
    if (el) el.classList.add("active");
    screen = id;
    const playing = id === "gameplay";
    $("ui").style.pointerEvents = playing ? "none" : "auto";
    if (!playing) {
      $("playcall").classList.add("hidden");
      $("choice").classList.add("hidden");
    }
    TBInput.showTouch(playing);
    $("btn-continue").disabled = !TBDynasty.load();
  }

  function drawAttract(dt) {
    attractT += dt;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#102033";
    ctx.fillRect(0, 0, 480, 270);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 ? "#ff8200" : "#f4f0e0";
      ctx.fillRect((i * 19) % 480, 8 + (i * 7) % 28, 2, 2);
    }
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? "#2f9a3c" : "#248433";
      ctx.fillRect(i * 40, 42, 40, 190);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      ctx.fillRect(i * 40, 42, 1, 190);
    }
    ctx.fillStyle = "#ff8200";
    ctx.fillRect(0, 42, 40, 190);
    ctx.fillStyle = "#9e1b32";
    ctx.fillRect(440, 42, 40, 190);
    ctx.fillStyle = "#fff";
    ctx.font = "8px Courier New";
    ctx.fillText("50", 232, 56);
    const x = 90 + (Math.sin(attractT) * 0.5 + 0.5) * 260;
    const bob = Math.floor(attractT * 8) % 2;
    ctx.fillStyle = "#ff8200";
    ctx.fillRect(x - 4, 128, 9, 6);
    ctx.fillRect(x - 3, 120, 8, 6);
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - 3, 134, 3, 6 + bob);
    ctx.fillRect(x + 1, 134, 3, 7 - bob);
    ctx.fillStyle = "#8a4518";
    ctx.fillRect(x + 6, 130, 6, 3);
  }

  function renderTeams(container, onPick, exclude) {
    container.innerHTML = "";
    TBData.TEAMS.forEach(function (t) {
      if (exclude && t.id === exclude) return;
      const b = document.createElement("button");
      b.className = "team-chip" + (t.id === "tenn" ? " tenn" : "");
      b.style.background = t.colors[0];
      b.style.color = t.colors[1] === "#000000" ? "#111" : t.colors[1];
      if (t.colors[0] === "#f1b82d" || t.colors[0] === "#cfb87c") b.style.color = "#111";
      b.textContent = t.short + "  " + t.name;
      b.addEventListener("click", function () {
        TBAudio.unlock();
        TBAudio.sfx.menu();
        onPick(t.id);
      });
      container.appendChild(b);
    });
  }

  function renderRoster(teamId) {
    const team = TBData.teamById(teamId);
    $("roster-team-label").textContent = team.name.toUpperCase();
    const roster = (dynasty && dynasty.teamId === teamId && dynasty.rosters[teamId]) ? dynasty.rosters[teamId] : TBData.rosterFor(teamId, dynasty ? dynasty.season : 1);
    const locked = teamId === "tenn" ? TBData.tennesseeRoster() : roster;
    const groups = [
      { title: "OFFENSE", unit: "offense" },
      { title: "DEFENSE", unit: "defense" },
      { title: "SPECIAL TEAMS", unit: "special" }
    ];
    const box = $("roster-list");
    box.innerHTML = "";
    groups.forEach(function (g) {
      const wrap = document.createElement("div");
      wrap.className = "roster-group";
      wrap.innerHTML = "<h3>" + g.title + "</h3>";
      locked.filter(function (p) { return p.unit === g.unit; }).forEach(function (p) {
        const row = document.createElement("div");
        row.className = "roster-row";
        row.innerHTML = "<span>" + p.pos + "</span><span>" + p.name + (p.legend ? " *" : "") + "</span><span>" + p.rating + "</span>";
        wrap.appendChild(row);
      });
      box.appendChild(wrap);
    });
  }

  function startMatch(homeId, awayId, userId, onEnd) {
    TBAudio.stopMusic();
    match = TBMatch.create({
      home: TBData.teamById(homeId),
      away: TBData.teamById(awayId),
      userTeam: userId,
      homeRoster: (dynasty && dynasty.rosters[homeId]) || TBData.rosterFor(homeId, 1),
      awayRoster: (dynasty && dynasty.rosters[awayId]) || TBData.rosterFor(awayId, 1),
      canvas: canvas,
      onEnd: onEnd
    });
    showScreen("gameplay");
    $("ui").style.pointerEvents = "none";
    document.querySelectorAll(".screen").forEach(function (el) { el.classList.remove("active"); });
    TBInput.showTouch(true);
  }

  function finishExhibition(result) {
    lastResult = result;
    const home = TBData.teamById(result.home);
    const away = TBData.teamById(result.away);
    $("post-title").textContent = "FINAL";
    $("post-score").textContent = away.short + " " + result.awayScore + "  -  " + home.short + " " + result.homeScore;
    $("post-note").textContent = "Exhibition complete.";
    match = null;
    showScreen("post");
  }

  function finishDynastyGame(result) {
    const g = TBDynasty.currentGame(dynasty);
    const userHome = g && g.home;
    const userScore = userHome ? result.homeScore : result.awayScore;
    const oppScore = userHome ? result.awayScore : result.homeScore;
    TBDynasty.recordUserGame(dynasty, userScore, oppScore);
    lastResult = result;
    $("post-title").textContent = userScore > oppScore ? "VICTORY" : "DEFEAT";
    $("post-score").textContent = TBData.teamById(dynasty.teamId).short + " " + userScore + "  -  " + oppScore + " " + TBData.teamById(g.opp).short;
    $("post-note").textContent = dynasty.news[0] || "";
    match = null;
    showScreen("post");
  }

  function openDynastyHub() {
    if (!dynasty) return;
    TBDynasty.resolvePending(dynasty);
    TBDynasty.save(dynasty);
    const team = TBData.teamById(dynasty.teamId);
    const rec = dynasty.records[dynasty.teamId];
    $("dyn-season").textContent = "SEASON " + dynasty.season + "  ·  " + dynasty.phase.toUpperCase();
    $("dyn-team").textContent = team.name.toUpperCase();
    $("dyn-record").textContent = rec.w + "-" + rec.l;
    const g = TBDynasty.currentGame(dynasty);
    if (dynasty.phase === "offseason") {
      $("dyn-status").textContent = (dynasty.champion === dynasty.teamId ? "National champions. " : "") + "Season complete. Recruit, then start the next year.";
      showRecruit();
      return;
    }
    if (!g || g.played) {
      $("dyn-status").textContent = dynasty.news[0] || "No game this week.";
    } else {
      const opp = TBData.teamById(g.opp);
      $("dyn-status").textContent = (g.home ? "Home vs " : "Away at ") + opp.name;
    }
    $("dyn-news").innerHTML = dynasty.news.slice(0, 6).map(function (n) { return "<div>" + n + "</div>"; }).join("");
    showScreen("dynasty");
  }

  function showRecruit() {
    const box = $("recruit-list");
    box.innerHTML = "";
    (dynasty.recruits || []).forEach(function (r, i) {
      const card = document.createElement("button");
      card.className = "btn";
      card.textContent = r.stars + "★  " + r.name + "  " + r.pos + "  OVR " + r.rating;
      card.addEventListener("click", function () {
        TBDynasty.applyRecruit(dynasty, r);
        openDynastyHub();
      });
      box.appendChild(card);
    });
    showScreen("recruit");
  }

  function playDynastyGame() {
    const g = TBDynasty.currentGame(dynasty);
    if (!g || g.played || !g.opp) {
      openDynastyHub();
      return;
    }
    const home = g.home ? dynasty.teamId : g.opp;
    const away = g.home ? g.opp : dynasty.teamId;
    mode = "dynasty";
    startMatch(home, away, dynasty.teamId, finishDynastyGame);
  }

  function handleAction(action) {
    TBAudio.unlock();
    TBAudio.sfx.menu();
    if (action === "menu") {
      TBAudio.startMusic();
      showScreen("menu");
    } else if (action === "title") {
      showScreen("title");
    } else if (action === "howto") {
      showScreen("howto");
    } else if (action === "roster") {
      rosterIndex = TBData.TEAMS.findIndex(function (t) { return t.id === "tenn"; });
      renderRoster("tenn");
      showScreen("roster");
    } else if (action === "roster-prev" || action === "roster-next") {
      rosterIndex = (rosterIndex + (action === "roster-next" ? 1 : TBData.TEAMS.length - 1)) % TBData.TEAMS.length;
      renderRoster(TBData.TEAMS[rosterIndex].id);
    } else if (action === "roster-tenn") {
      rosterIndex = TBData.TEAMS.findIndex(function (t) { return t.id === "tenn"; });
      renderRoster("tenn");
    } else if (action === "exhibition") {
      pickMode = "exhibition";
      $("pick-title").textContent = "PICK YOUR TEAM";
      $("pick-sub").textContent = "Tennessee is highlighted and ready.";
      renderTeams($("team-grid"), function (id) {
        userTeam = id;
        $("opp-grid").innerHTML = "";
        renderTeams($("opp-grid"), function (oid) {
          oppTeam = oid;
          mode = "exhibition";
          startMatch(oid, id, id, finishExhibition);
        }, id);
        showScreen("opp");
      });
      showScreen("pick");
    } else if (action === "pick-tenn") {
      if (pickMode === "dynasty") {
        dynasty = TBDynasty.newDynasty("tenn");
        TBDynasty.save(dynasty);
        openDynastyHub();
      } else {
        userTeam = "tenn";
        renderTeams($("opp-grid"), function (oid) {
          oppTeam = oid;
          mode = "exhibition";
          startMatch(oid, "tenn", "tenn", finishExhibition);
        }, "tenn");
        showScreen("opp");
      }
    } else if (action === "dynasty-new") {
      pickMode = "dynasty";
      $("pick-title").textContent = "DYNASTY SCHOOL";
      $("pick-sub").textContent = "Smaller schools can rise. Tennessee legends stay put.";
      renderTeams($("team-grid"), function (id) {
        dynasty = TBDynasty.newDynasty(id);
        TBDynasty.save(dynasty);
        openDynastyHub();
      });
      showScreen("pick");
    } else if (action === "dynasty-continue") {
      dynasty = TBDynasty.load();
      if (dynasty) openDynastyHub();
    } else if (action === "dynasty-hub") {
      openDynastyHub();
    } else if (action === "dyn-play") {
      playDynastyGame();
    } else if (action === "dyn-sim" || action === "dyn-sim-week") {
      const res = TBDynasty.simCurrent(dynasty);
      if (res) {
        $("post-title").textContent = res.user > res.opp ? "SIM WIN" : "SIM LOSS";
        $("post-score").textContent = res.user + " - " + res.opp;
        $("post-note").textContent = dynasty.news[0] || "";
        mode = "dynasty";
        showScreen("post");
      } else {
        openDynastyHub();
      }
    } else if (action === "roster-dyn") {
      rosterIndex = TBData.TEAMS.findIndex(function (t) { return t.id === dynasty.teamId; });
      renderRoster(dynasty.teamId);
      showScreen("roster");
    } else if (action === "dyn-standings") {
      const conf = TBData.teamById(dynasty.teamId).conf;
      const rows = TBDynasty.standings(dynasty, conf);
      $("standings-body").innerHTML = rows.map(function (r, i) {
        return "<div class='stand-row'><span>" + (i + 1) + "</span><span>" + r.team.name + "</span><span>" + r.rec.w + "-" + r.rec.l + "</span><span>" + r.rec.pf + "/" + r.rec.pa + "</span></div>";
      }).join("");
      showScreen("standings");
    } else if (action === "dyn-schedule") {
      $("schedule-body").innerHTML = dynasty.schedule.map(function (g) {
        const opp = TBData.teamById(g.opp);
        const score = g.played ? (g.userScore + "-" + g.oppScore) : "—";
        return "<div class='sched-row'><span>W" + g.week + "</span><span>" + (g.home ? "vs " : "@ ") + opp.name + "</span><span>" + score + "</span></div>";
      }).join("");
      showScreen("schedule");
    } else if (action === "recruit-skip") {
      TBDynasty.applyRecruit(dynasty, null);
      openDynastyHub();
    } else if (action === "post-continue") {
      if (mode === "dynasty") openDynastyHub();
      else showScreen("menu");
    } else if (action === "resume") {
      if (match) match.resume();
    } else if (action === "sim-rest") {
      $("screen-pause").classList.remove("active");
      if (match) match.simRest();
    } else if (action === "quit-game") {
      match = null;
      $("screen-pause").classList.remove("active");
      TBInput.showTouch(false);
      showScreen("menu");
    }
  }

  document.getElementById("ui").addEventListener("click", function (e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    handleAction(btn.getAttribute("data-action"));
  });

  window.addEventListener("pointerdown", function () { TBAudio.unlock(); }, { once: true });

  function loop(ts) {
    const dt = Math.min(0.033, (ts - last) / 1000 || 0.016);
    last = ts;
    const input = TBInput.poll();
    if (match) {
      match.update(dt, input);
      match.draw();
    } else {
      drawAttract(dt);
    }
    requestAnimationFrame(loop);
  }

  TBInput.initTouch();
  $("btn-continue").disabled = !dynasty;
  showScreen("title");
  requestAnimationFrame(loop);

  window.TommyBowl = {
    getScreen: function () { return screen; },
    getMatch: function () { return match; },
    getDynasty: function () { return dynasty; },
    startExhibition: function (user, opp) {
      mode = "exhibition";
      startMatch(opp, user, user, finishExhibition);
    },
    startDynasty: function (team) {
      dynasty = TBDynasty.newDynasty(team || "tenn");
      TBDynasty.save(dynasty);
      openDynastyHub();
    },
    simDynastyGame: function () {
      TBDynasty.resolvePending(dynasty);
      const res = TBDynasty.simCurrent(dynasty);
      TBDynasty.resolvePending(dynasty);
      TBDynasty.save(dynasty);
      return res;
    },
    handleAction: handleAction
  };
})();
