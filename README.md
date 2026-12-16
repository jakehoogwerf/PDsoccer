# Recess League

Private 1v1 turn-based table soccer for desktop browsers. Select Host Match, choose a formation, press Ready, copy the invite, then drag a highlighted disc away from your target and release. First to three wins. Refresh in the same browser to resume.

Serve dist over HTTPS or localhost (python3 -m http.server 8081 -d dist). No build step. The hosted Supabase project is already configured. For another project, run game.sql once and replace the URL and publishable key in dist/config.js.

The room ID goes in the URL fragment. Each seat has a separate random token stored in localStorage. Matches expire after 24 hours and expired records are removed on the next host request. The database serializes moves and checks turn and disc ownership. Browsers replay the move log and compute scores locally. Intended for casual play between friends.
Vs Computer runs locally. Both modes use five presets and a draggable custom formation. Ready locks a lineup for the match and rematches.

## League modes
Hosts select 5 or 11 per side, arena and competition. The squad suffix on 11-player invite URLs is required. Best-of series continue through rematches. The PD Day Cup is first to five match wins with a seven-day room lifetime. Normal rooms last 24 hours. Arena changes are cosmetic. Escape toggles notes without pausing online play.

The room stores series progress, moves and the latest reaction. Rivalry totals use this browser's local storage keyed by both team names and game mode. Keep names consistent. Apply the SQL starting at the add-column statement to upgrade an existing schema.

## Version 3
Use the mode cards before hosting or practising. Match rules control the scoring target, keeper response, shot power, friction, goal size and aim guide. The first disc in each lineup reacts within its own goal area. Automatic lateral movement is capped at 24 field units per shot and 8 in shootouts. Penalties alternate for five rounds and then continue in pairs until the tie breaks. Elimination ends at the target or an empty team. In Chaos the first ball across the line ends the shot.

Rivalries and the latest 100 full match logs use localStorage. Replays begin with games completed in version 3. Clearing browser data removes this history. Cosmetic effects use the visual clock independently of shot simulation. Run node tests/engine.cjs to check the physics and modes.

## Version 4
Choose Draft directly from the lobby, or use All modes. The room host sets the rules. Pick one card per disc from a shared pool in formation order. Ratings are percentages of standard power, mass and curve. Free kicks add 25% power. Passing grants at most one consecutive bonus turn. Hold Shift while dragging to adjust the curve or set the slider before a shot. Change formation from the dropdown after conceding, before the next kick. The first player in each formation is the keeper.

Power-ups are collected by hitting the token with your shooting disc or a ball. The next turn consumes the effect. Rocket doubles power, Freeze stops the opponent closest to midfield, Magnet attracts the ball, Ghost passes through opponents, Shield protects your goal for the following shot, Bomb pushes nearby pieces on contact, Black Hole pulls pieces toward the shooter and Rewind restores the positions from before the last shot when available. Mystery changes the field rules after goals. Manual penalties require the defender to choose a dive first.

Online clocks use Supabase timestamps. The turn timer allows four extra seconds after a shot for playback. Timed matches continue at a draw until the scores differ. The bracket is a local knockout tracker with manual winner entry. Match reports are text downloads. Possession is measured using ball contacts. Highlights, badges, settings and awards are local. Fullscreen uses the same overhead view as windowed play.

Online score summaries are stored in recess_records. Each browser has a random private recovery key. Use Rivalries to copy it or switch to a previously saved record. Never post the key or use it as a match invite. Ratings are personal estimates calculated from this record against opponent names, not a verified global ladder. Results and bonus turns rely on client-side simulation for friendly play. A badge is cropped and re-encoded as a small JPEG before sharing with a match opponent. The browser keeps the latest 100 full replays subject to storage limits. Use the same team names to maintain local records.

For an existing v3 database, apply game.sql from the second ALTER TABLE block adding active_seat onward. Use the whole file only on a fresh database. No service key is used in the frontend.

## Overhead arenas
Street Football is the default. Choose Broadcast Stadium, Neon Arena, Premium Tabletop, Competitive Minimalist or Champions Arena from Arena. All matches and replays use an overhead camera. Settings → Street graffiti or the Graffiti button in Street Football setup edits the host's two name/nickname pairs. New hosted games send those labels to both players. Existing games retain their saved text. The built-in tags are visible to anyone using this public build. Use game.sql from the recess_play function declaration onward to upgrade an existing v4 database.
