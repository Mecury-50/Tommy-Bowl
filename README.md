# Tommy Bowl

Tommy Bowl is an original, free, unofficial fan-made retro college football game that runs in the browser. It is a static site: open `index.html`, with no build step.

This is an unofficial fan game. It is not affiliated with the NCAA, any conference, or any school. It uses team colors and original pixel art only. It does not use official logos, photos, or fight songs.

The live site is meant to be hosted on GitHub Pages at:

https://mecury-50.github.io/Tommy-Bowl/

## Play

1. Open the GitHub Pages URL, or open `index.html` in a browser.
2. Press Start.
3. Choose **Exhibition** for a single game, or **New Dynasty** for a multi-season career.
4. Tennessee is highlighted and has a **Play as Tennessee** shortcut.

On a phone, rotate to landscape. iOS Safari uses the on-screen stick and buttons.

## Controls

| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD or arrows | Left stick or D-pad | Left stick |
| Snap, throw, tackle, dive, kick | Z, Space, or Enter | A | A |
| Juke, switch defender, cycle receivers | X or K | B | B |
| Turbo | C or Shift | X or right trigger | TURBO |
| Pause | Esc or P | Start | II |

Menus are clickable and tappable.

## Features

- Side-scrolling 8-bit style games with play calling on offense and defense
- Running, passing with receiver selection, tackling, fumbles, interceptions, punts, field goals, extra points, and two-point tries
- Downs, clock, quarters, and scoring
- Player names shown for the ball carrier and targeted receiver
- Roster screen for every team
- Quick exhibition mode
- Dynasty mode with schedule, standings, conference championship, national playoff, recruiting, player progression, transfers, simulated games, and browser saves
- 32 college teams, with the full SEC included

## Tennessee roster

Tennessee uses verified Vols legends at the positions they played. These players stay on the Tennessee roster in every dynasty season. They do not graduate or transfer.

**Offense**
- QB: Peyton Manning, Heath Shuler, Tee Martin
- RB: Travis Henry, Jamal Lewis, Alvin Kamara, Johnny Majors
- WR: Peerless Price (primary), Joey Kent, Carl Pickens, Alvin Harper, Willie Gault
- TE: Jason Witten
- LT: Chad Clifton, Michael Munoz
- LG: Chip Kell
- C: Mike Bevans
- RG: Cosey Coleman
- RT: Antone Davis

**Defense**
- DE: Reggie White, Derek Barnett, Leonard Little
- DT: John Henderson, Jesse Mahelona
- LB: Al Wilson, Steve Kiner, Kevin Burnett
- CB: Dale Carter, Dwayne Goodrich
- S: Eric Berry, Deon Grant

**Special teams**
- K: Fuad Reveiz
- P: Dustin Colquitt
- KR: Dale Carter

Every other school uses fictional player names.

## Saves

Dynasty progress is stored in the browser with `localStorage`. Clearing site data removes the save.

## Enable GitHub Pages

The game is static and uses relative paths, so it works from a project site URL.

1. Merge or push this project to the `main` branch.
2. On GitHub, open the repository **Settings**.
3. Open **Pages**.
4. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
5. Set **Branch** to `main` and the folder to `/ (root)`.
6. Save. After GitHub finishes publishing, open https://mecury-50.github.io/Tommy-Bowl/

If Pages is already enabled for `main` and the root folder, a push to `main` updates the site.

## Local check

From the repository root:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080/
