# Recess League

Private 1v1 turn-based table soccer for desktop browsers. Select Host Match, choose a formation, press Ready, copy the invite, then drag a highlighted disc away from your target and release. First to three wins. Refresh in the same browser to resume.

Serve dist over HTTPS or localhost (python3 -m http.server 8081 -d dist). No build step. The hosted Supabase project is already configured. For another project, run game.sql once and replace the URL and publishable key in dist/config.js.

The room ID goes in the URL fragment. Each seat has a separate random token stored in localStorage. Matches expire after 24 hours and expired records are removed on the next host request. The database serializes moves and checks turn and disc ownership. Browsers replay the move log and compute scores locally. Intended for casual play between friends.
Vs Computer runs locally. Both modes use five presets and a draggable custom formation. Ready locks a lineup for the match and rematches.

## League modes
Hosts select 5 or 11 per side, arena and competition. The squad suffix on 11-player invite URLs is required. Best-of series continue through rematches. The PD Day Cup is first to five match wins with a seven-day room lifetime. Normal rooms last 24 hours. Arena changes are cosmetic. Escape toggles notes without pausing online play.

The room stores series progress, moves and the latest reaction. Rivalry totals use this browser's local storage keyed by both team names and game mode. Keep names consistent. Apply the SQL starting at the add-column statement to upgrade an existing schema.
