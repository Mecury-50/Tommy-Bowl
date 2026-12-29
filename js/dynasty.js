/* Multi-season dynasty: schedule, standings, playoff, recruiting, transfers, saves. */
(function (global) {
  "use strict";

  const SAVE_KEY = "tommyBowlDynastyV1";

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function emptyRecord() {
    return { w: 0, l: 0, pf: 0, pa: 0, confW: 0, confL: 0 };
  }

  function secTeams() {
    return TBData.TEAMS.filter(function (t) { return t.conf === "SEC"; });
  }

  function buildSchedule(userId, season) {
    const user = TBData.teamById(userId);
    const pool = TBData.TEAMS.filter(function (t) { return t.id !== userId; });
    const conf = pool.filter(function (t) { return t.conf === user.conf; });
    const others = pool.filter(function (t) { return t.conf !== user.conf; });
    const rand = TBData.rng(TBData.hash(userId + "-sched-" + (season || 1)));
    function shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }
    const opps = shuffle(conf).slice(0, 6).concat(shuffle(others).slice(0, 2));
    return opps.map(function (opp, i) {
      return {
        week: i + 1,
        opp: opp.id,
        home: i % 2 === 0,
        played: false,
        userScore: null,
        oppScore: null
      };
    });
  }

  function newDynasty(teamId) {
    const records = {};
    const ratings = {};
    const rosters = {};
    TBData.TEAMS.forEach(function (t) {
      records[t.id] = emptyRecord();
      ratings[t.id] = t.prestige;
      rosters[t.id] = TBData.rosterFor(t.id, 1);
    });
    return {
      version: 1,
      teamId: teamId,
      season: 1,
      week: 1,
      phase: "regular",
      records: records,
      ratings: ratings,
      rosters: rosters,
      schedule: buildSchedule(teamId, 1),
      news: ["Dynasty started with " + TBData.teamById(teamId).name + "."],
      champion: null,
      confChamp: null,
      playoff: null,
      recruits: [],
      seasonOver: false
    };
  }

  function save(dyn) {
    localStorage.setItem(SAVE_KEY, JSON.stringify(dyn));
  }

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const dyn = JSON.parse(raw);
      if (!dyn || dyn.version !== 1) return null;
      dyn.rosters.tenn = TBData.tennesseeRoster();
      return dyn;
    } catch (e) {
      return null;
    }
  }

  function clear() {
    localStorage.removeItem(SAVE_KEY);
  }

  function currentGame(dyn) {
    if (dyn.phase === "regular") return dyn.schedule[dyn.week - 1] || null;
    if (dyn.phase === "conf" && dyn.playoff) return dyn.playoff.conf;
    if (dyn.phase === "semi" && dyn.playoff) return dyn.playoff.semi;
    if (dyn.phase === "final" && dyn.playoff) return dyn.playoff.final;
    return null;
  }

  function simScore(aId, bId, ratings) {
    const a = ratings[aId] + Math.random() * 16;
    const b = ratings[bId] + Math.random() * 16;
    let as = Math.max(7, Math.round(10 + a / 6 + Math.random() * 14));
    let bs = Math.max(7, Math.round(10 + b / 6 + Math.random() * 14));
    if (as === bs) {
      if (a >= b) as += 3;
      else bs += 3;
    }
    return { a: as, b: bs };
  }

  function applyResult(dyn, homeId, awayId, homeScore, awayScore) {
    const hr = dyn.records[homeId];
    const ar = dyn.records[awayId];
    hr.pf += homeScore; hr.pa += awayScore;
    ar.pf += awayScore; ar.pa += homeScore;
    const homeWin = homeScore > awayScore;
    if (homeWin) { hr.w++; ar.l++; } else { ar.w++; hr.l++; }
    const ht = TBData.teamById(homeId);
    const at = TBData.teamById(awayId);
    if (ht.conf === at.conf) {
      if (homeWin) { hr.confW++; ar.confL++; }
      else { ar.confW++; hr.confL++; }
    }
  }

  function simOtherGames(dyn) {
    const user = dyn.teamId;
    const ids = TBData.TEAMS.map(function (t) { return t.id; }).filter(function (id) { return id !== user; });
    const rand = TBData.rng(TBData.hash(dyn.season + "-" + dyn.week + "-cpu"));
    for (let i = 0; i < ids.length; i += 2) {
      if (!ids[i + 1]) break;
      if (rand() < 0.35) continue;
      const home = ids[i];
      const away = ids[i + 1];
      const s = simScore(home, away, dyn.ratings);
      applyResult(dyn, home, away, s.a, s.b);
    }
  }

  function recordUserGame(dyn, userScore, oppScore) {
    const g = currentGame(dyn);
    if (!g || g.played) return;
    const userHome = !!g.home;
    const homeId = userHome ? dyn.teamId : g.opp;
    const awayId = userHome ? g.opp : dyn.teamId;
    const hs = userHome ? userScore : oppScore;
    const as = userHome ? oppScore : userScore;
    applyResult(dyn, homeId, awayId, hs, as);
    g.played = true;
    g.userScore = userScore;
    g.oppScore = oppScore;
    if (dyn.phase === "regular") simOtherGames(dyn);
    const won = userScore > oppScore;
    dyn.news.unshift((won ? "Win" : "Loss") + " " + userScore + "-" + oppScore + " vs " + TBData.teamById(g.opp).name + ".");
    advanceAfterGame(dyn);
    save(dyn);
  }

  function standings(dyn, conf) {
    return TBData.TEAMS.filter(function (t) { return !conf || t.conf === conf; })
      .map(function (t) {
        const r = dyn.records[t.id];
        return { team: t, rec: r, pct: r.w + r.l ? r.w / (r.w + r.l) : 0 };
      })
      .sort(function (a, b) {
        if (b.pct !== a.pct) return b.pct - a.pct;
        if (b.rec.confW !== a.rec.confW) return b.rec.confW - a.rec.confW;
        return (b.rec.pf - b.rec.pa) - (a.rec.pf - a.rec.pa);
      });
  }

  function topTwo(dyn, conf) {
    return standings(dyn, conf).slice(0, 2).map(function (x) { return x.team.id; });
  }

  function topFour(dyn) {
    return standings(dyn, null).slice(0, 4).map(function (x) { return x.team.id; });
  }

  function makePlayoffGame(userId, a, b) {
    const userIn = a === userId || b === userId;
    if (!userIn) return { opp: null, home: true, played: false, skip: true, a: a, b: b };
    const opp = a === userId ? b : a;
    return { opp: opp, home: true, played: false, a: a, b: b, userScore: null, oppScore: null };
  }

  function simIfNeeded(dyn, game, label) {
    if (!game) return null;
    if (game.played) return game.winner || null;
    if (game.skip || (game.a !== dyn.teamId && game.b !== dyn.teamId)) {
      const s = simScore(game.a, game.b, dyn.ratings);
      game.played = true;
      game.winner = s.a > s.b ? game.a : game.b;
      dyn.news.unshift(label + ": " + TBData.teamById(game.winner).name + " advances.");
      return game.winner;
    }
    return null;
  }

  function resolvePending(dyn) {
    let guard = 0;
    while (guard++ < 8) {
      if (dyn.phase === "regular" || dyn.phase === "offseason") return dyn;
      const g = currentGame(dyn);
      if (g && !g.skip && !g.played && g.opp) return dyn;
      if (dyn.phase === "conf") {
        const winner = simIfNeeded(dyn, dyn.playoff && dyn.playoff.conf, "Conference title");
        if (!winner) return dyn;
        dyn.confChamp = winner;
        startNational(dyn);
        continue;
      }
      if (dyn.phase === "semi") {
        finishSemis(dyn);
        continue;
      }
      if (dyn.phase === "final") {
        const champ = simIfNeeded(dyn, dyn.playoff && dyn.playoff.final, "Tommy Bowl");
        if (!champ) return dyn;
        dyn.champion = champ;
        dyn.phase = "offseason";
        dyn.seasonOver = true;
        dyn.news.unshift(TBData.teamById(champ).name + " wins the Tommy Bowl.");
        prepareOffseason(dyn);
        continue;
      }
      return dyn;
    }
    return dyn;
  }

  function advanceAfterGame(dyn) {
    if (dyn.phase === "regular") {
      if (dyn.week < dyn.schedule.length) {
        dyn.week += 1;
        return;
      }
      const user = TBData.teamById(dyn.teamId);
      const pair = topTwo(dyn, user.conf);
      dyn.playoff = dyn.playoff || {};
      dyn.playoff.conf = makePlayoffGame(dyn.teamId, pair[0], pair[1]);
      dyn.phase = "conf";
      dyn.news.unshift("Conference championship: " + TBData.teamById(pair[0]).name + " vs " + TBData.teamById(pair[1]).name + ".");
      resolvePending(dyn);
      return;
    }
    if (dyn.phase === "conf") {
      const g = dyn.playoff.conf;
      g.winner = g.userScore > g.oppScore ? dyn.teamId : g.opp;
      dyn.confChamp = g.winner;
      startNational(dyn);
      return;
    }
    if (dyn.phase === "semi") {
      const g = dyn.playoff.semi;
      g.winner = g.userScore > g.oppScore ? dyn.teamId : g.opp;
      finishSemis(dyn);
      return;
    }
    if (dyn.phase === "final") {
      const g = dyn.playoff.final;
      g.winner = g.userScore > g.oppScore ? dyn.teamId : g.opp;
      dyn.champion = g.winner;
      dyn.phase = "offseason";
      dyn.seasonOver = true;
      dyn.news.unshift(TBData.teamById(dyn.champion).name + " wins the Tommy Bowl.");
      prepareOffseason(dyn);
    }
  }

  function startNational(dyn) {
    const four = topFour(dyn);
    dyn.playoff.semiA = makePlayoffGame(dyn.teamId, four[0], four[3]);
    dyn.playoff.semiB = makePlayoffGame(dyn.teamId, four[1], four[2]);
    dyn.phase = "semi";
    const w1 = simIfNeeded(dyn, dyn.playoff.semiA, "Semifinal");
    const w2 = simIfNeeded(dyn, dyn.playoff.semiB, "Semifinal");
    if (four.indexOf(dyn.teamId) >= 0) {
      dyn.playoff.semi = four[0] === dyn.teamId || four[3] === dyn.teamId ? dyn.playoff.semiA : dyn.playoff.semiB;
      dyn.news.unshift("You reached the national semifinal.");
    } else {
      dyn.news.unshift("Missed the national playoff. Simulating the bracket.");
      finishSemis(dyn);
    }
  }

  function finishSemis(dyn) {
    const w1 = dyn.playoff.semiA.winner || simIfNeeded(dyn, dyn.playoff.semiA, "Semifinal");
    const w2 = dyn.playoff.semiB.winner || simIfNeeded(dyn, dyn.playoff.semiB, "Semifinal");
    if (!w1 || !w2) return;
    dyn.playoff.final = makePlayoffGame(dyn.teamId, w1, w2);
    dyn.phase = "final";
    const champ = simIfNeeded(dyn, dyn.playoff.final, "Tommy Bowl");
    if (champ) {
      dyn.champion = champ;
      dyn.phase = "offseason";
      dyn.seasonOver = true;
      dyn.news.unshift(TBData.teamById(champ).name + " wins the Tommy Bowl.");
      prepareOffseason(dyn);
    } else {
      dyn.news.unshift("Tommy Bowl: " + TBData.teamById(w1).name + " vs " + TBData.teamById(w2).name + ".");
    }
  }

  function prepareOffseason(dyn) {
    dyn.recruits = makeRecruits(dyn);
    maybeTransfers(dyn);
  }

  function makeRecruits(dyn) {
    const rand = TBData.rng(TBData.hash("rec" + dyn.season + dyn.teamId));
    const positions = ["QB", "RB", "WR", "TE", "LB", "CB", "DE"];
    const list = [];
    for (let i = 0; i < 4; i++) {
      const pos = positions[Math.floor(rand() * positions.length)];
      list.push({
        name: "Recruit " + String.fromCharCode(65 + i) + " " + ["Hart", "Poe", "Vale", "Knox"][i],
        pos: pos,
        rating: 68 + Math.floor(rand() * 18),
        stars: 2 + Math.floor(rand() * 3)
      });
    }
    return list;
  }

  function maybeTransfers(dyn) {
    TBData.TEAMS.forEach(function (t) {
      if (t.id === "tenn") return;
      const roster = dyn.rosters[t.id];
      roster.forEach(function (p) {
        if (p.legend) return;
        if (p.rating >= 88 && Math.random() < 0.18) {
          const dest = TBData.TEAMS[Math.floor(Math.random() * TBData.TEAMS.length)];
          if (dest.id === t.id || dest.id === "tenn") return;
          dyn.news.unshift(p.name + " transferred from " + t.name + " to " + dest.name + ".");
          p.rating = Math.max(70, p.rating - 2);
        }
      });
    });
    dyn.news.unshift("Tennessee legends remain on the roster.");
  }

  function applyRecruit(dyn, recruit) {
    if (dyn.teamId === "tenn") {
      dyn.ratings.tenn = Math.min(99, dyn.ratings.tenn + 1);
      dyn.news.unshift("Tennessee added depth help. Legends stay in the lineup.");
    } else if (recruit) {
      const roster = dyn.rosters[dyn.teamId];
      const idx = roster.findIndex(function (p) { return p.pos === recruit.pos && !p.legend; });
      if (idx >= 0 && recruit.rating > roster[idx].rating) {
        roster[idx] = {
          name: recruit.name,
          pos: recruit.pos,
          unit: ["QB", "RB", "WR", "TE"].indexOf(recruit.pos) >= 0 ? "offense" : "defense",
          rating: recruit.rating,
          legend: false,
          year: 1
        };
      }
      dyn.ratings[dyn.teamId] = Math.min(99, dyn.ratings[dyn.teamId] + 1);
      dyn.news.unshift("Signed " + recruit.name + " (" + recruit.pos + ").");
    }
    nextSeason(dyn);
  }

  function nextSeason(dyn) {
    dyn.season += 1;
    dyn.week = 1;
    dyn.phase = "regular";
    dyn.seasonOver = false;
    dyn.champion = null;
    dyn.confChamp = null;
    dyn.playoff = null;
    dyn.schedule = buildSchedule(dyn.teamId, dyn.season);
    TBData.TEAMS.forEach(function (t) {
      dyn.records[t.id] = emptyRecord();
      if (t.id === "tenn") {
        dyn.rosters.tenn = TBData.tennesseeRoster();
        dyn.ratings.tenn = Math.max(dyn.ratings.tenn, 88);
      } else {
        dyn.rosters[t.id].forEach(function (p) {
          p.year = (p.year || 1) + 1;
          if (p.year > 4) {
            p.name = p.name;
            p.year = 1;
            p.rating = Math.max(62, p.rating - 6 + Math.floor(Math.random() * 8));
          } else {
            p.rating = clampRating(p.rating + Math.floor(Math.random() * 3) - 1);
          }
        });
        const rec = dyn.records[t.id];
        dyn.ratings[t.id] = clampRating(t.prestige + Math.floor(Math.random() * 5) - 2);
      }
    });
    const userRec = dyn.ratings[dyn.teamId];
    dyn.ratings[dyn.teamId] = clampRating(userRec + 1);
    dyn.news.unshift("Season " + dyn.season + " begins.");
    save(dyn);
  }

  function clampRating(n) {
    return Math.max(60, Math.min(99, n));
  }

  function simCurrent(dyn) {
    resolvePending(dyn);
    const g = currentGame(dyn);
    if (!g || g.played || !g.opp) return null;
    const userHome = !!g.home;
    const s = simScore(dyn.teamId, g.opp, dyn.ratings);
    recordUserGame(dyn, s.a, s.b);
    return { user: s.a, opp: s.b };
  }

  function simWeek(dyn) {
    if (dyn.phase !== "regular") return simCurrent(dyn);
    return simCurrent(dyn);
  }

  global.TBDynasty = {
    SAVE_KEY: SAVE_KEY,
    newDynasty: newDynasty,
    save: save,
    load: load,
    clear: clear,
    currentGame: currentGame,
    recordUserGame: recordUserGame,
    standings: standings,
    simCurrent: simCurrent,
    simWeek: simWeek,
    resolvePending: resolvePending,
    applyRecruit: applyRecruit,
    nextSeason: nextSeason
  };
})(window);
