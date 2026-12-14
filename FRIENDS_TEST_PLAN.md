# Spriggo — first friend playtest

## Before inviting everyone

1. Add the Supabase Project URL and public anon/publishable key as build environment variables.
2. Ensure Supabase Realtime is enabled.
3. Run `npm install` and `npm run build`.
4. Deploy the generated `dist` folder.
5. Open the public URL. With credentials configured, the header should show **LIVE ROOMS**. Without credentials, it should show **PREVIEW MODE**.

## Preview-mode checks (no Supabase required)

1. Open the site without Supabase environment variables.
2. Save a username and confirm a success message appears.
3. Choose a game and create a room.
4. Confirm the local lobby opens and the header still says **PREVIEW MODE**.
5. Start a game, use its controls and send a chat message.
6. Finish the match as host and confirm the browser gains 100 RP.
7. Refresh the page and confirm the rank total remains saved.
8. Finish the same room again or reload it; the same room code must not award a second time on that browser.

## Cross-device playtest

1. Configure Supabase Realtime and deploy the site.
2. Player A saves a username and creates a room.
3. Player A shares the six-character room code.
4. Players B/C open the same public site, choose the same game and join with the code.
5. Check player presence, lobby state, game-state broadcasts and room chat.
6. Test Skribblo drawing and confirm strokes appear on other players' screens.
7. Host clicks **Finish match · Claim 100 RP**.
8. Each browser should show the completion notice and add 100 RP locally.

## Games checklist

Test all ten: Truth or Dare, 20 Questions, Skribblo, Would You Rather?, Word Battle, Secret Identity, Memory Mayhem, Blind Ranking, Co-op Escape Room and Chaos Arena.

## Rank checks

- Rank points persist in that browser's local storage.
- Each browser claims at most one 100 RP reward for a given room code.
- Rank thresholds: Rookie 0, Bronze 300, Silver 700, Gold 1,200, Platinum 1,900, Diamond 2,800, Master 4,000, Grandmaster 5,500, Mythic 7,500 and Unemployed 10,000 RP.
- Use a new room code for each match.

## Known prototype limitation

Rewards are not global or tamper-proof. The current Realtime broadcast is for friend playtesting only; do not attach cash prizes or paid competitions until match completion and RP awards are enforced server-side.
