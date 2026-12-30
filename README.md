# Blood Bowl board

A pixel-art Blood Bowl game for two coaches: on one screen, or online, live or a few moves at a time.

- `docs/` is the site (GitHub Pages serves this folder).
- `src/game/` is the game, `src/board.html` the assembled page, `src/host/` the sign-in door and the Firebase part.
- `firestore.rules` decides who may read and write. Only Google accounts on the guest list get in.
- `test/` runs on every push: the security rules, then two browsers playing a match on the Firebase emulators.

## How online play works

A match is one document: its card and a numbered list of steps. Steps are only added at the end and never changed.
Both devices run the same game over that list, so they always reach the same position.

The match is played and kept on the two devices. Firebase does sign-in, invitations, and one letterbox per match.

- **Both online:** the devices talk directly (WebRTC). Nothing goes through Firebase between the introduction and the result,
  unless the line drops. Dice are half from each device, sealed before either sees the other's half.
- **Taking turns:** a turn is played on the coach's own device and delivered in one write when the move passes to the other coach.
  Its dice come from the server's time stamp on the previous delivery, so they are fixed before the turn starts.
- Coming back replays what you missed: one read, however much happened.

## Guest list

Admins open Online → Guest list. Someone new signs in once, then appears there under "Asking to join".
