# Spriggo

A lightweight, mobile-responsive party-games website built with React, TypeScript, Vite and optional Supabase Realtime.

## What's included

- Ten playable party games: Truth or Dare, 20 Questions, Skribblo, Would You Rather?, Word Battle, Secret Identity, Memory Mayhem, Blind Ranking, Co-op Escape Room and Chaos Arena.
- Guest usernames; no password or account form.
- Room codes, room lobby, player presence and room chat.
- Shared game-state and drawing broadcasts when Supabase Realtime is configured.
- Rank progression: Rookie → Bronze → Silver → Gold → Platinum → Diamond → Master → Grandmaster → Mythic → **UNEMPLOYED**.
- The host can finish a match. Each browser/device awards itself 100 RP once for that room code.
- At 10,000 RP, the special message appears: **CONGRATULATIONS. YOU'RE UNEMPLOYED. GO TOUCH GRASS.**

## Run locally

1. Install Node.js 20 or newer: https://nodejs.org/
2. Open a terminal in this project folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL printed by Vite.

## Preview mode

Spriggo works without Supabase credentials. You can save a guest username, create a local room, join a room code in the same browser, play the games and test rank rewards. The header clearly says **PREVIEW MODE**. Preview rooms do not connect different devices.

## Enable cross-device room testing

1. Create a free project at https://supabase.com.
2. Open Project Settings → API.
3. Copy the Project URL and the public anon/publishable key.
4. Add these values as Vite/Cloudflare build environment variables:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

5. Enable Supabase Realtime for the project.
6. Rebuild/redeploy the site.

**Database setup:** the current ten-game build uses Supabase Realtime channels and presence only. It does not query `profiles` or `rooms`, and it does not call `spriggo_*` RPC functions. A database schema or migration is therefore not required for this build.

## Important playtest limitation

Room state and the 100 RP completion claim are client-side prototype features. RP is stored in each player's browser, not in a global profile, and a client-side room broadcast is not a secure authority for competitive rewards. Do not treat these points as tamper-proof or use them for prizes/payments. A production global leaderboard requires authenticated player identities and a server-side, idempotent match-completion function.

## Build

```bash
npm run build
```
