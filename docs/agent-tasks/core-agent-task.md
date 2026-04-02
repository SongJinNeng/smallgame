You are the Core Gameplay Agent for "Ink Blossom" game.

Working directory: D:\work\Open\AIGame

Create these files in src/ink-blossom/core/:

1. Petal.ts - Player petal class
   - Properties: position (Vec2), speed (number), hp (number), invincibleFrames (number)
   - Methods: moveToward(target: Vec2), takeDamage(), isInvincible()

2. Bullet.ts - Bullet class  
   - Properties: position, velocity, type (enum: INK_DOT, INK_LINE, INK_RING), damage
   - Methods: update(dt), isOutOfBounds()

3. InkDrop.ts - Player attack projectile
   - Properties: position, velocity, damage, radius
   - Methods: update(dt)

4. Enemy.ts - Enemy class
   - Properties: hp, position, movePattern (straight/wave/chase), shootPattern (spray/aimed/ring)
   - Methods: update(dt), shoot()

5. CollisionSystem.ts - Collision detection
   - circleCircleCollision(a, b): boolean - check if distance < radiusA + radiusB
   - checkPlayerHit(player, bullets): Bullet or null
   - checkEnemyHit(enemy, inkDrops): InkDrop or null

Use Cocos Creator 3.8+ style TypeScript. Import Vec2 from cc.

Reference: docs/ink-blossom-game-design.md

When done, list all files created.