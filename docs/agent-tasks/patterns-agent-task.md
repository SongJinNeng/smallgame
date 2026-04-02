You are the Bullet Patterns Agent for "Ink Blossom" game.

Working directory: D:\work\Open\AIGame

Create these files:

src/ink-blossom/patterns/:

1. BulletPattern.ts - Base class
   - abstract execute(position, bulletManager)
   - Properties: bulletCount, bulletSpeed, interval

2. SprayPattern.ts - Cone spray pattern
   - Extends BulletPattern
   - sprayAngle (cone width in radians)
   - execute() spawns bullets in cone shape toward player

3. RingPattern.ts - Circular ring pattern  
   - Extends BulletPattern
   - execute() spawns N bullets in a circle, expanding outward

4. WavePattern.ts - Sine wave pattern
   - Extends BulletPattern
   - amplitude, frequency
   - execute() spawns bullets that follow sine curve

src/ink-blossom/bosses/:

5. Boss.ts - Base boss class
   - Properties: name, hp, maxHp, phases (BossPhase[])
   - getCurrentPhase(): BossPhase
   - takeDamage(amount)
   - isDead(): boolean

6. InkKirin.ts - First boss "Ink Kirin"
   - 3 phases based on HP threshold
   - Phase 1 (100-50%): SprayPattern
   - Phase 2 (50-20%): SprayPattern + RingPattern  
   - Phase 3 (20-0%): RingPattern + WavePattern
   - update(dt) - attack based on current phase

Use Cocos Creator 3.8+ style TypeScript.

Reference: docs/ink-blossom-game-design.md

When done, list all files created.