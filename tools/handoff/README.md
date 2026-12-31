# Working on one game at a time

`main` is the whole game and stays whole. Each game also has a branch that holds **that game alone** and runs by itself:
`game/hub`, `game/deep`, `game/skyward`, `game/irontide`, `game/grotto`, `game/rush`, `game/armada`, `game/smallworld`, `game/undertow`, `game/refraction`.

1. **Start:** a new Claude Code session on this repository, with the game's branch chosen. `CLAUDE.md` there tells it what to do; "read GAME.md and make this game as good as it can be" is enough of a first message.
2. **Finish:** in the main chat, "bring irontide home". That runs `node tools/handoff/bring.cjs irontide`, then every check, then a release.

- The branches share no history with `main` on purpose: **never merge one with git**, it would mix two different projects. Always use `bring.cjs`.
- While a game is out on its branch, leave its files alone on `main` where possible (`games.cjs` lists them). `bring.cjs` merges small changes.
- `make.cjs <folder> [game]` makes the projects again. `games.cjs` says who owns what, and what each game's brief says.
- Shared pieces (engine, drawing, save, characters) change only on `main`. A game asks for a change under "Asks" in its `GAME.md`.

Each branch also holds its own playable download, `play/<Game>.zip`: one page with that game alone.

## What is separate, and what isn't
- Every game has its own copy of any model or scene code that began in another one, in `src/realms/<game>/own/`. `node tools/handoff/fork.cjs --check` says whether a game leans on another again; run without `--check` it makes the copies.
- Common on purpose: the plug (start-up, saves, light, pearls, choices, dialogue, travel).
- The hub and the Refraction are the same city, and still use each other's code.
- Still to do: basic text, buttons and sound live inside the fish game's code (`src/realms/deep/legacy/`), so every game carries it.
