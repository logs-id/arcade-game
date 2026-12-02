# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/logs-id/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/logs-id/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NOVA HARVEST

An original arcade game for the make.fun "best arcade game" bounty.

Pilot the harvester ship: catch falling star shards, blast the tumbling rocks,
and dodge the pink orbs fired by void orbs. Shards collected in a row build a
combo (up to ×5); let one drop and the combo breaks. Grazing a rock pays a
near-miss bonus. Waves escalate in readable patterns (stream, arc, rain), and
destroyed rocks sometimes drop power-ups: Shield, Double Shot, Slow Time.

- Move: arrow keys / WASD or mouse — Fire: Space or click
- P pause, M mute, R instant restart
- Score at the top, lives as hearts in the top-right corner, wave number
  top-left, high score saved locally
- All art is drawn in code and all sounds are synthesized with WebAudio.
  No network requests, no external assets, no build step.

Play it: serve `game/` with any static server and open `game/index.html`.

Screenshot staging (for the entry's own screenshots only):
`game/index.html?shot=start|play|danger|end` freezes a deterministic scene.
