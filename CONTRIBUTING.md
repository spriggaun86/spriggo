# Contributing to Spriggo

Thanks for helping improve Spriggo.

## Get started

Read the README first so you understand the available games, preview mode, and optional Supabase Realtime setup.

```sh
npm install
npm run dev
npm run build
```

Keep pull requests focused. For a bug report, include the game or screen, steps to reproduce, expected behavior, actual behavior, browser/device, and whether the app is in preview or connected mode.

## Testing multiplayer behavior

Preview mode is local to one browser and does not connect different devices. To validate cross-device behavior, configure the documented Supabase URL and public client key, enable Realtime, deploy the build, and test with at least two separate browser sessions or devices.

Check both normal and failure paths:

- Creating and joining rooms with valid and invalid codes.
- Players joining, leaving, and reconnecting.
- Presence updates and chat/drawing broadcasts.
- Host ending a match and clients receiving the state update.
- Mobile layout and touch interactions.

## Prototype and reward boundaries

Room state and the current rank-point completion claim are client-side prototype behavior. They are not tamper-proof, globally authoritative, or suitable for prizes or payments. Do not describe them as secure competitive rewards. A production leaderboard requires authenticated identities and server-side, idempotent match completion.

## Privacy and security

- Never commit credentials or private user data.
- Use only the public Supabase client key in browser configuration.
- Do not put privileged database operations in client code.
- Ask for clear consent before collecting or broadcasting personal information.

## Pull request checklist

- [ ] The change has a clear purpose and stays focused.
- [ ] `npm run build` passes, or any failure is explained.
- [ ] Relevant games and mobile layouts have been tested.
- [ ] Preview and connected-mode behavior are distinguished accurately.
- [ ] No secrets or personal data are included.
- [ ] Documentation reflects the actual implementation.

Be kind and specific in issues and reviews. Thank you for contributing.