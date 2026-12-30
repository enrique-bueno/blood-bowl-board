# Blood Bowl board

A pixel-art Blood Bowl game for two coaches: on one screen, or online, live or a few moves at a time.

- `docs/` is the site (GitHub Pages serves this folder).
- `src/game/` is the game, `src/board.html` the assembled page, `src/host/` the sign-in door and the Firebase part.
- `firestore.rules` decides who may read and write. Only Google accounts on the guest list get in.
- `test/` runs on every push: the security rules, then two browsers playing a match on the Firebase emulators.

## How online play works

A match is a numbered list of steps in the database. Steps can only be added, one at a time, and never changed.
Both devices run the same game over that list, so they always reach the same position. Dice come from the time the
server stamps on each step, so reloading cannot change a roll. Closing the page and coming back later replays what you missed.

## Guest list

Admins open Online → Guest list. Someone new signs in once, then appears there under "Asking to join".
