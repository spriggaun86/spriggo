# Spriggo

A lightweight, mobile-responsive multiplayer party-games MVP built with React, TypeScript, Vite and optional Supabase Realtime.

## What's included

- Ten distinct party-game experiences.
- Guest usernames; no password or account form.
- Room codes, room lobby, player presence and room chat.
- Supabase Realtime room broadcasts and presence for cross-device testing.
- Shared drawing stroke events in Skribblo.
- Rank progression: Rookie → Bronze → Silver → Gold → Platinum → Diamond → Master → Grandmaster → Mythic → **UNEMPLOYED**.
- 100 Rank Points (RP) for each completed match. The room host finishes the match; each player receives the reward once per room on their current browser/device.
- At 10,000 RP, the special message appears: **CONGRATULATIONS. YOU'RE UNEMPLOYED. GO TOUCH GRASS.**

## Run locally

1. Install Node.js 20 or newer: https://nodejs.org/
2. Extract this folder.
3. Open a terminal in the project folder.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open the local URL printed by Vite (usually http://localhost:5173).

## Enable cross-device multiplayer for your friends

Without Supabase credentials, Spriggo runs in local preview mode. Room codes will not connect different devices. To test together, configure Supabase first.

1. Create a free project at https://supabase.com.
2. Open Project Settings → API.
3. Copy the Project URL and the public anon/publishable key.
4. In the project folder, copy `.env.example` and name the copy `.env`.
5. Put your values into `.env`:

   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```
6. In Supabase, ensure Realtime is enabled for your project.
7. Restart the dev server with `npm run dev`.
8. Share the deployed site URL with your friends. One person creates a room and shares the six-character room code; the others select the same game and enter that code.

Only use the public anon/publishable key in the frontend. **Never put a Supabase service-role key in `.env` or browser code.** Do not share private credentials in chat or screenshots.

### Rank storage limitation

For this testing MVP, RP is stored in browser local storage. That means each player's rank is saved on that browser/device, not in a global leaderboard, and clearing browser storage resets it. The room host's Finish Match button broadcasts the completion event; each participant's browser grants itself 100 RP once for that room code. This is convenient for friend testing but is not cheat-proof. A public ranked launch needs server-side match validation and database-backed player profiles.

### Multiplayer/security limitations

This is a friend-testing MVP, not a hardened public game service. Room state is synchronized through Realtime broadcasts and is not yet validated by a trusted server. Do not use it for sensitive information. Public launch should add server-authoritative scoring, private room authorization, rate limiting, moderation, room expiry and robust host migration. Some game mechanics are intentionally lightweight and still need full game-specific polish.

## Deploy free with a `*.pages.dev` address (no GitHub required)

Cloudflare Pages can host the built frontend for free and provides a free `your-project.pages.dev` subdomain with HTTPS. You do not need to buy a custom domain for friend testing.

1. Install Node.js 20+ and run the local setup above.
2. Run `npm run build`. Vite creates a `dist` folder.
3. Open https://dash.cloudflare.com/ and create a free account.
4. In the dashboard, open **Workers & Pages**.
5. Choose **Create application** → **Pages** → **Upload assets** (the wording may vary slightly).
6. Name the project, for example `spriggo-party`.
7. Upload the contents of the `dist` folder (or zip the contents of `dist` and upload that archive if the dashboard offers it). Do not upload the source folder instead of `dist`.
8. Deploy. Cloudflare gives you an address similar to `https://spriggo-party.pages.dev`.
9. Open that address on your phone and send it to your friends.

The frontend hosting and multiplayer backend are separate: Cloudflare hosts the website; Supabase provides the live rooms. Keep the Supabase project active. The free Supabase tier can pause projects after a period of inactivity, so a sleeping backend may need to be resumed before a later game night.

## Alternative quick deploy

Netlify also offers a free plan and a drag-and-drop deploy flow: https://app.netlify.com/drop. Build the project first, then upload the `dist` folder. It will give you a `*.netlify.app` address. Check current free-plan usage limits before relying on it for sustained hosting.

## Build

```bash
npm run build
```
