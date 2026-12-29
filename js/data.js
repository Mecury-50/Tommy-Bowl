/* Tommy Bowl team and roster data. Original fictional names for every school except Tennessee. */
(function (global) {
  "use strict";

  const FIRST = [
    "Jalen", "Marcus", "Tyree", "Caleb", "Devin", "Malik", "Andre", "Chris",
    "Jordan", "Isaiah", "Cameron", "Darius", "Evan", "Grant", "Hugh", "Ian",
    "Jonah", "Kyle", "Landon", "Micah", "Nolan", "Owen", "Parker", "Quinn",
    "Reid", "Seth", "Trent", "Vince", "Wes", "Xavier", "Zane", "Brett"
  ];
  const LAST = [
    "Brooks", "Hale", "Porter", "Nash", "Dalton", "Briggs", "Coleman", "Duffy",
    "Ellison", "Frost", "Gentry", "Harlow", "Ingram", "Jasper", "Keene", "Lang",
    "Maddox", "Norris", "Oakley", "Pruitt", "Redding", "Sloan", "Tatum", "Underwood",
    "Voss", "Whitaker", "York", "Zimmer", "Adler", "Boone", "Crowder", "Dunne"
  ];

  const OFFENSE_SLOTS = ["QB", "QB", "RB", "RB", "WR", "WR", "WR", "TE", "LT", "LG", "C", "RG", "RT"];
  const DEFENSE_SLOTS = ["DE", "DE", "DT", "DT", "LB", "LB", "LB", "CB", "CB", "S", "S"];
  const SPECIAL_SLOTS = ["K", "P", "KR"];

  const TENNESSEE_LEGENDS = [
    { name: "Peyton Manning", pos: "QB", unit: "offense", rating: 99, legend: true },
    { name: "Heath Shuler", pos: "QB", unit: "offense", rating: 90, legend: true },
    { name: "Tee Martin", pos: "QB", unit: "offense", rating: 88, legend: true },
    { name: "Travis Henry", pos: "RB", unit: "offense", rating: 93, legend: true },
    { name: "Jamal Lewis", pos: "RB", unit: "offense", rating: 94, legend: true },
    { name: "Alvin Kamara", pos: "RB", unit: "offense", rating: 92, legend: true },
    { name: "Johnny Majors", pos: "RB", unit: "offense", rating: 91, legend: true },
    { name: "Peerless Price", pos: "WR", unit: "offense", rating: 93, legend: true, primary: true },
    { name: "Joey Kent", pos: "WR", unit: "offense", rating: 94, legend: true },
    { name: "Carl Pickens", pos: "WR", unit: "offense", rating: 90, legend: true },
    { name: "Alvin Harper", pos: "WR", unit: "offense", rating: 89, legend: true },
    { name: "Willie Gault", pos: "WR", unit: "offense", rating: 90, legend: true },
    { name: "Jason Witten", pos: "TE", unit: "offense", rating: 92, legend: true },
    { name: "Chad Clifton", pos: "LT", unit: "offense", rating: 90, legend: true },
    { name: "Chip Kell", pos: "LG", unit: "offense", rating: 93, legend: true },
    { name: "Mike Bevans", pos: "C", unit: "offense", rating: 86, legend: true },
    { name: "Cosey Coleman", pos: "RG", unit: "offense", rating: 90, legend: true },
    { name: "Antone Davis", pos: "RT", unit: "offense", rating: 91, legend: true },
    { name: "Michael Munoz", pos: "LT", unit: "offense", rating: 91, legend: true },
    { name: "Reggie White", pos: "DE", unit: "defense", rating: 99, legend: true },
    { name: "Derek Barnett", pos: "DE", unit: "defense", rating: 93, legend: true },
    { name: "Leonard Little", pos: "DE", unit: "defense", rating: 90, legend: true },
    { name: "John Henderson", pos: "DT", unit: "defense", rating: 95, legend: true },
    { name: "Jesse Mahelona", pos: "DT", unit: "defense", rating: 88, legend: true },
    { name: "Al Wilson", pos: "LB", unit: "defense", rating: 96, legend: true },
    { name: "Steve Kiner", pos: "LB", unit: "defense", rating: 92, legend: true },
    { name: "Kevin Burnett", pos: "LB", unit: "defense", rating: 88, legend: true },
    { name: "Dale Carter", pos: "CB", unit: "defense", rating: 93, legend: true },
    { name: "Dwayne Goodrich", pos: "CB", unit: "defense", rating: 90, legend: true },
    { name: "Eric Berry", pos: "S", unit: "defense", rating: 98, legend: true },
    { name: "Deon Grant", pos: "S", unit: "defense", rating: 91, legend: true },
    { name: "Fuad Reveiz", pos: "K", unit: "special", rating: 94, legend: true },
    { name: "Dustin Colquitt", pos: "P", unit: "special", rating: 93, legend: true },
    { name: "Dale Carter", pos: "KR", unit: "special", rating: 92, legend: true }
  ];

  const TEAMS = [
    { id: "bama", name: "Alabama", short: "ALA", conf: "SEC", colors: ["#9e1b32", "#ffffff"], prestige: 94 },
    { id: "ark", name: "Arkansas", short: "ARK", conf: "SEC", colors: ["#9d2235", "#ffffff"], prestige: 78 },
    { id: "aub", name: "Auburn", short: "AUB", conf: "SEC", colors: ["#0c2340", "#e87722"], prestige: 84 },
    { id: "fla", name: "Florida", short: "FLA", conf: "SEC", colors: ["#0021a5", "#fa4616"], prestige: 86 },
    { id: "uga", name: "Georgia", short: "UGA", conf: "SEC", colors: ["#ba0c2f", "#000000"], prestige: 93 },
    { id: "uk", name: "Kentucky", short: "UK", conf: "SEC", colors: ["#0033a0", "#ffffff"], prestige: 76 },
    { id: "lsu", name: "LSU", short: "LSU", conf: "SEC", colors: ["#461d7c", "#fdd023"], prestige: 88 },
    { id: "ole", name: "Ole Miss", short: "MISS", conf: "SEC", colors: ["#ce1126", "#14213d"], prestige: 82 },
    { id: "msst", name: "Mississippi State", short: "MSST", conf: "SEC", colors: ["#5d1725", "#ffffff"], prestige: 77 },
    { id: "miz", name: "Missouri", short: "MIZ", conf: "SEC", colors: ["#f1b82d", "#000000"], prestige: 79 },
    { id: "ou", name: "Oklahoma", short: "OU", conf: "SEC", colors: ["#841617", "#fdf9d8"], prestige: 87 },
    { id: "scar", name: "South Carolina", short: "SCAR", conf: "SEC", colors: ["#73000a", "#000000"], prestige: 78 },
    { id: "tenn", name: "Tennessee", short: "TENN", conf: "SEC", colors: ["#ff8200", "#ffffff"], prestige: 90 },
    { id: "tex", name: "Texas", short: "TEX", conf: "SEC", colors: ["#bf5700", "#ffffff"], prestige: 89 },
    { id: "tamu", name: "Texas A&M", short: "TAMU", conf: "SEC", colors: ["#500000", "#ffffff"], prestige: 83 },
    { id: "van", name: "Vanderbilt", short: "VAN", conf: "SEC", colors: ["#866d4b", "#000000"], prestige: 68 },
    { id: "osu", name: "Ohio State", short: "OSU", conf: "B1G", colors: ["#bb0000", "#666666"], prestige: 95 },
    { id: "mich", name: "Michigan", short: "MICH", conf: "B1G", colors: ["#00274c", "#ffcb05"], prestige: 88 },
    { id: "psu", name: "Penn State", short: "PSU", conf: "B1G", colors: ["#041e42", "#ffffff"], prestige: 86 },
    { id: "wis", name: "Wisconsin", short: "WIS", conf: "B1G", colors: ["#c5050c", "#ffffff"], prestige: 80 },
    { id: "nd", name: "Notre Dame", short: "ND", conf: "IND", colors: ["#0c2340", "#c99700"], prestige: 87 },
    { id: "clem", name: "Clemson", short: "CLEM", conf: "ACC", colors: ["#f56600", "#522d80"], prestige: 85 },
    { id: "fsu", name: "Florida State", short: "FSU", conf: "ACC", colors: ["#782f40", "#ceb888"], prestige: 81 },
    { id: "mia", name: "Miami", short: "MIA", conf: "ACC", colors: ["#f47321", "#005030"], prestige: 82 },
    { id: "usc", name: "USC", short: "USC", conf: "B10", colors: ["#990000", "#ffc72c"], prestige: 84 },
    { id: "ore", name: "Oregon", short: "ORE", conf: "B10", colors: ["#154733", "#fee123"], prestige: 88 },
    { id: "wash", name: "Washington", short: "WASH", conf: "B10", colors: ["#4b2e83", "#b7a57a"], prestige: 80 },
    { id: "neb", name: "Nebraska", short: "NEB", conf: "B1G", colors: ["#e41c38", "#ffffff"], prestige: 79 },
    { id: "utah", name: "Utah", short: "UTAH", conf: "B12", colors: ["#cc0000", "#ffffff"], prestige: 81 },
    { id: "col", name: "Colorado", short: "COLO", conf: "B12", colors: ["#cfb87c", "#000000"], prestige: 74 },
    { id: "ncst", name: "NC State", short: "NCST", conf: "ACC", colors: ["#cc0000", "#ffffff"], prestige: 75 },
    { id: "lou", name: "Louisville", short: "LOU", conf: "ACC", colors: ["#ad0000", "#000000"], prestige: 76 }
  ];

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function pickName(rand, used) {
    for (let i = 0; i < 40; i++) {
      const name = FIRST[Math.floor(rand() * FIRST.length)] + " " + LAST[Math.floor(rand() * LAST.length)];
      if (!used.has(name)) {
        used.add(name);
        return name;
      }
    }
    const fallback = "Player " + (used.size + 1);
    used.add(fallback);
    return fallback;
  }

  function makeFictionalRoster(team, seasonSalt) {
    const rand = rng(hash(team.id + ":" + (seasonSalt || 0)));
    const used = new Set();
    const roster = [];
    const slots = OFFENSE_SLOTS.concat(DEFENSE_SLOTS, SPECIAL_SLOTS);
    slots.forEach(function (pos, idx) {
      const unit = idx < OFFENSE_SLOTS.length ? "offense" : idx < OFFENSE_SLOTS.length + DEFENSE_SLOTS.length ? "defense" : "special";
      const base = team.prestige - 8 + Math.floor(rand() * 16);
      roster.push({
        name: pickName(rand, used),
        pos: pos,
        unit: unit,
        rating: Math.max(58, Math.min(97, base)),
        legend: false,
        year: 1 + Math.floor(rand() * 4)
      });
    });
    return roster;
  }

  function tennesseeRoster() {
    return TENNESSEE_LEGENDS.map(function (p) {
      return {
        name: p.name,
        pos: p.pos,
        unit: p.unit,
        rating: p.rating,
        legend: true,
        primary: !!p.primary,
        year: 4
      };
    });
  }

  function rosterFor(teamId, seasonSalt) {
    if (teamId === "tenn") return tennesseeRoster();
    const team = TEAMS.find(function (t) { return t.id === teamId; });
    return makeFictionalRoster(team, seasonSalt);
  }

  function starters(roster) {
    function best(pos, skip) {
      const list = roster.filter(function (p) { return p.pos === pos; })
        .sort(function (a, b) { return b.rating - a.rating; });
      return list[skip || 0] || list[0];
    }
    const manning = roster.find(function (p) {
      return p.name === "Peyton Manning" && p.pos === "QB";
    });
    const wr = roster.filter(function (p) { return p.pos === "WR"; })
      .sort(function (a, b) {
        if (a.primary) return -1;
        if (b.primary) return 1;
        return b.rating - a.rating;
      });
    return {
      QB: manning || best("QB"),
      RB: best("RB"),
      WR1: wr[0],
      WR2: wr[1] || wr[0],
      WR3: wr[2] || wr[0],
      TE: best("TE"),
      LT: best("LT"),
      LG: best("LG"),
      C: best("C"),
      RG: best("RG"),
      RT: best("RT"),
      DE1: best("DE"),
      DE2: best("DE", 1) || best("DE"),
      DT1: best("DT"),
      DT2: best("DT", 1) || best("DT"),
      LB1: best("LB"),
      LB2: best("LB", 1) || best("LB"),
      LB3: best("LB", 2) || best("LB"),
      CB1: best("CB"),
      CB2: best("CB", 1) || best("CB"),
      S1: best("S"),
      S2: best("S", 1) || best("S"),
      K: best("K"),
      P: best("P"),
      KR: best("KR") || wr[0]
    };
  }

  function teamById(id) {
    return TEAMS.find(function (t) { return t.id === id; });
  }

  global.TBData = {
    TEAMS: TEAMS,
    TENNESSEE_LEGENDS: TENNESSEE_LEGENDS,
    rosterFor: rosterFor,
    tennesseeRoster: tennesseeRoster,
    starters: starters,
    teamById: teamById,
    hash: hash,
    rng: rng
  };
})(window);
