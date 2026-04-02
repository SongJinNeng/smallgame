You are the Manager Systems Agent for "Ink Blossom" game.

Working directory: D:\work\Open\AIGame

Create these files in src/ink-blossom/managers/:

1. BulletManager.ts - Bullet pool management
   - Object pool for bullets (reuse to avoid GC)
   - spawnBullet(type, position, velocity)
   - update(dt) - move all bullets, recycle out-of-bounds
   - getAllBullets(): Bullet[]

2. EnemyManager.ts - Enemy management
   - spawnEnemy(type, position, pattern)
   - update(dt) - update all enemies
   - checkAllEnemyHit(inkDrops) - return hit enemies

3. ComboManager.ts - Combo system
   - addCombo() - increment combo
   - resetCombo() - reset to 0 (when hit or 3 sec no hit)
   - getMultiplier() - 1x at 0-9, 1.5x at 10-29, 2x at 30-49, 3x at 50+

4. SkillManager.ts - Skill system
   - Skills: inkBlossom (clear bullets, 30s CD), inkShield (invincible 3s, 45s CD), inkSlow (50% slow, 60s CD)
   - useSkill(name): boolean
   - update(dt) - reduce cooldowns
   - getCooldown(name): number

5. ScoreManager.ts - Score tracking
   - addScore(points, comboMultiplier)
   - getScore(): number
   - getHighScore(): number
   - saveHighScore()

Use Cocos Creator 3.8+ style TypeScript.

Reference: docs/ink-blossom-game-design.md

When done, list all files created.