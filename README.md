# LOOT CREW

A co-op 3D stealth heist game for 3 friends (up to 4), playable in the browser.

## Play

**Live: https://rezendegc.github.io/lootcrew/** — one person clicks *Host a crew* and shares the 5-letter code; friends paste it and click *Join*.

- Run `tools/serve.ps1` and open http://localhost:8765/. Or host the folder on any static web host, such as GitHub Pages.
- One player clicks **Host a crew** and shares the 5-letter code. The others type it and click **Join**.
- The host's browser saves crew progress: cash, cleared jobs, gear and skins. The same person should host each session.
- **Practice solo** works offline.

## Controls
| Key | Action |
|---|---|
| WASD | move (walk) |
| Shift | run (loud: fills the detection meter) |
| Ctrl / C | crouch (quiet, hides behind low cover) |
| Space | jump (loud) · hold in the van = drive off |
| E | use / grab / stash loot at the van / hold to free a cuffed friend |
| Q | drop an item · while carrying a friend: balance left |
| E (carrying a friend) | balance right |
| F | whistle (lures guards; needs the Whistle; one whistle per minute for the whole crew) |
| G | climb onto / off a friend's shoulders |
| Left click | slap a friend |
| 4 | camera jammer (if owned) |
| Tab | job info: loot list, notes found, keycards |
| − / = | volume down / up (also a slider in the safehouse, with mouse sensitivity) |
| Esc | free the mouse and leave fullscreen. Clicking into the game goes fullscreen so Ctrl+W can't close the tab (Chrome/Edge; turn it off in the safehouse) |

Ctrl+W can't be blocked by a web page. Play in fullscreen (F11), which lets the game capture it, or crouch with **C**. The tab also asks before closing.

## Rules
- Get every item into the van, get everyone in, and hold Space to clear the job (+25% bonus). You can leave early with what you have, but then the job isn't cleared.
- Guards see in a cone (shown on the floor) and respect cover height: crouch behind furniture. If you're spotted, or the detection meter fills, the alarm goes off. You then have 60 s before the police arrive. Guards chase and cuff you, and they destroy whatever you carry. A friend can free you.
- If everyone is cuffed, or the police arrive, you're BUSTED and keep nothing. If time runs out, the crew bails with whatever is already in the van.

## Dev
- `?solo=<levelId>` jumps straight into a solo heist. `&tools=whistle,cutter` gives gear.
- `levels.html` validates and previews levels. `minigames.html` lets you try each minigame. `props_preview.html` and `assets_preview.html` show the assets.
- See `DESIGN.md` for the module contracts and `assets/CREDITS.md` for asset licences (all CC0).
