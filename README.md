# Lanternfall Tactics

An original turn-based tactics skirmish for the desktop browser. Four Lantern
Guard heroes — a knight, a longshot archer, a splash-damage ember mage and a
healing cleric — face five Gloom Court units led by Captain Vargh on a 10×7
grid. Activations interleave by speed, so the turn-order rail is the heart of
the game: move on blue tiles (forest and hills cost extra), strike red-ringed
foes, heal green-ringed allies, flank for +2 damage, and hold the lanterns.

- 3 maps (Ember Ford, Thorn Hollow, Sunken Court) × 3 difficulties
- Terrain: forest +2 DEF, hill +2 ATK, ruin +1 DEF, river blocks, bridges cross
- Damage forecasts, undo-move, battle log, score, victory/defeat banners
- Mouse + keyboard (arrows/WASD, Space, E wait, U undo, R restart)
- Original canvas art and WebAudio synth sounds; no network, no dependencies

Open `game/index.html` in Chrome, or serve the folder statically.
Entry program: `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22).
