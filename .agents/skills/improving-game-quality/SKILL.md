---
name: improving-game-quality
description: Ensures games created have a good quality user experience and follow best practices. Use when creating or modifying a game.
---

# Game Quality

Follow these steps when creating or modifying a game:

1. **UI placement:**
   Ensure the UI (text, score, lives, etc) is always rendered with a margin within the view port of the game screen – not flush to the edges.

2. **Game loop:**
   - Ensure the game loop is always running and that the game is always in a state where it can be played.
   - Ensure the game loop always contains a reachable "lose" condition.

3. **Background visuals:**
   Ensure the game always has some kind of background particle that makes sense for the game world (e.g. stars in space, rain in a city, wind in a forest, etc.)

4. **Game feel:**
   Ensure the game always has some kind of screen shake when things happen (e.g. explosions, collisions, etc.)

5. **Apply particle effects:**
   - Whenever enemies are destroyed, explosions should occur. Use the particle emitter to spawn particles at the location of the explosion. Limit the number of particles to 5-10.
   - Use smaller particles for less significant events (e.g. bullet hitting a wall, or character landing on the ground in a platformer).
   - Use larger particles for more significant events (e.g. enemies being destroyed, or character dying).

## Verification

- [ ] Game has UI layer with score and lives
- [ ] Game has a valid game loop
- [ ] Game has background particles (e.g. stars, rain, etc.)
- [ ] Game has a screen shake effect
- [ ] Game emits particles for effects (e.g. collisions, explosions, etc.)
