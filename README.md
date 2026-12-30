# Blood Bowl board

A pixel-art Blood Bowl game for two coaches: on one screen, or online, live or a few moves at a time.

- `docs/` is the site (GitHub Pages serves this folder).
- `src/game/` is the game, `src/board.html` the assembled page, `src/host/` the sign-in door and the Firebase part.
- `firestore.rules` decides who may read and write. Only Google accounts on the guest list get in.
- `test/` runs on every push: the security rules, then two browsers playing a match on the Firebase emulators.

## How online play works

A match is one document: its card and a numbered list of steps. Steps are only added at the end and never changed.
Both devices run the same game over that list, so they always reach the same position.

- **Both online:** the devices talk directly (WebRTC). The document only introduces them, and gets a save every couple of rounds.
  Dice are half from each device, sealed before either sees the other's half.
- **Alone:** each step is one write, and its dice come from the server's clock, so reloading cannot change a roll.
- Coming back replays what you missed: one read, however much happened.

## Guest list

Admins open Online → Guest list. Someone new signs in once, then appears there under "Asking to join".
