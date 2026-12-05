# Spriggo — first friend playtest

## Before inviting everyone

1. Set up Supabase and put the project URL + public anon/publishable key in `.env`.
2. Run `npm install` and `npm run build`.
3. Deploy the `dist` folder to Netlify Drop or Cloudflare Pages.
4. Open the public URL once yourself. Confirm the header says `LIVE ROOMS`, not `PREVIEW MODE`.

## Match 1 — Truth or Dare (2–4 players)

1. Player A chooses a username and creates a Truth or Dare room.
2. Player A shares the six-character room code.
3. Players B/C open the same public site, choose Truth or Dare, enter the code and join.
4. Check that everyone appears in the lobby.
5. Host starts. Try Truth, Dare and room chat.
6. Host clicks **Finish match · Claim 100 RP**.
7. Each player's browser should show `+100 RP` and the rank total should increase by 100.

## Match 2 — Skribblo (2–4 players)

1. Create a Skribblo room and invite the others with the room code.
2. Start the game.
3. Select a colour and draw on the canvas.
4. Check whether strokes appear on the other players' screens.
5. Try chat guesses and clear canvas.
6. Host finishes the match; each browser should receive another 100 RP.

## Match 3 — Chaos Arena (2–4 players)

1. Create and join a Chaos Arena room.
2. Start and try the challenge rounds.
3. Compare the shared round/score state.
4. Host finishes the match and award 100 RP.

## Rank checks

- RP is stored per browser/device in local storage.
- A player should only receive one 100 RP reward for a given room code on that device.
- The current MVP thresholds are Rookie 0, Bronze 300, Silver 700, Gold 1,200, Platinum 1,900, Diamond 2,800, Master 4,000, Grandmaster 5,500, Mythic 7,500 and Unemployed 10,000 RP.
- Use a new room for each match because a completed room can only award RP once per player/device.

## Report a problem

Record the game, device/browser, whether the header showed LIVE ROOMS, the room code (do not post it publicly), and what each player saw. Never send your Supabase service-role key or `.env` file.
