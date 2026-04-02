/**
 * 游戏主控制器 - 《墨韵飞花》
 * 整合所有模块，控制游戏流程
 */
import { _decorator, Component, Vec2 } from 'cc';
import { Petal } from './core/Petal';
import { BulletManager } from './managers/BulletManager';
import { ComboManager } from './managers/ComboManager';
import { SkillManager } from './managers/SkillManager';
import { CollisionSystem } from './core/CollisionSystem';
import { InkDrop } from './core/InkDrop';
import { Enemy, MovePattern, ShootPattern } from './core/Enemy';
import { InkKirin } from './bosses/InkKirin';

enum GameState { MENU, PLAYING, PAUSED, BOSS, RESULT }

export class GameController {
    private petal: Petal;
    private bulletManager: BulletManager;
    private comboManager: ComboManager;
    private skillManager: SkillManager;
    private inkDrops: InkDrop[] = [];
    private enemies: Enemy[] = [];
    private state: GameState = GameState.MENU;
    private score: number = 0;
    private timeLeft: number = 60;
    private maxCombo: number = 0;
    private enemyIdCounter: number = 0;
    private currentBoss: InkKirin | null = null;

    // 回调
    public onScoreUpdate: (s: number) => void = () => {};
    public onComboUpdate: (c: number) => void = () => {};
    public onHpUpdate: (h: number, m: number) => void = () => {};
    public onGameOver: (s: number, c: number) => void = () => {};

    constructor() {
        this.petal = new Petal(375, 200);
        this.bulletManager = new BulletManager();
        this.comboManager = new ComboManager();
        this.skillManager = new SkillManager();
    }

    startGame(): void {
        this.state = GameState.PLAYING;
        this.score = 0; this.maxCombo = 0; this.timeLeft = 60;
        this.petal.reset(375, 200);
        this.bulletManager.clearAll();
        this.comboManager.resetCombo();
    }

    onTouchMove(pos: Vec2): void {
        if (this.state === GameState.PLAYING || this.state === GameState.BOSS) {
            this.petal.moveToward(pos, 1/60);
        }
    }

    shoot(targetX: number, targetY: number): void {
        const drop = new InkDrop();
        drop.init(this.petal.position.x, this.petal.position.y, targetX, targetY);
        drop.setComboBonus(this.comboManager.getMultiplier());
        this.inkDrops.push(drop);
    }

    useSkill(name: string): boolean {
        const skill = this.skillManager.useSkill(name);
        if (!skill) return false;
        if (skill.effect === 'clear') this.bulletManager.clearAll();
        if (skill.effect === 'shield') this.petal.invincibleFrames = 180;
        if (skill.effect === 'slow') this.bulletManager.slowAll(0.5);
        return true;
    }

    update(dt: number): void {
        if (this.state !== GameState.PLAYING && this.state !== GameState.BOSS) return;
        
        // 时间管理
        if (!this.updateGameTime(dt)) return;

        // 更新所有游戏对象
        this.updateGameObjects(dt);

        // 碰撞检测和处理
        this.handleCollisions();

        // 更新 UI 回调
        this.updateUICallbacks();
    }

    private updateGameTime(dt: number): boolean {
        this.timeLeft -= dt;
        if (this.timeLeft <= 0) {
            this.endGame();
            return false;
        }
        return true;
    }

    private updateGameObjects(dt: number): void {
        this.petal.update(dt);
        this.bulletManager.update(dt);
        this.comboManager.update(dt);
        this.skillManager.update(dt);

        this.updateInkDrops(dt);
        this.updateEnemies(dt);
        this.updateBoss(dt);
    }

    private updateInkDrops(dt: number): void {
        for (const drop of this.inkDrops) {
            if (drop.active) drop.update(dt);
        }
        this.inkDrops = this.inkDrops.filter(d => d.active);
    }

    private updateEnemies(dt: number): void {
        for (const enemy of this.enemies) {
            if (!enemy.active) continue;
            
            enemy.update(dt, this.petal.position);
            
            if (enemy.shouldShoot()) {
                this.enemyShoot(enemy);
            }
        }
        this.enemies = this.enemies.filter(e => e.active);
    }

    private enemyShoot(enemy: Enemy): void {
        const direction = new Vec2(
            this.petal.position.x - enemy.position.x,
            this.petal.position.y - enemy.position.y
        ).normalize();
        
        this.bulletManager.spawn(
            enemy.position.x,
            enemy.position.y,
            direction.x * 150,
            direction.y * 150
        );
    }

    private updateBoss(dt: number): void {
        if (this.currentBoss) {
            this.currentBoss.update(dt, this.petal.position, this.bulletManager);
        }
    }

    private handleCollisions(): void {
        this.handlePlayerCollisions();
        this.handleEnemyCollisions();
    }

    private handlePlayerCollisions(): void {
        const hit = CollisionSystem.checkPlayerHit(this.petal, this.bulletManager.getActiveBullets());
        if (hit) {
            this.petal.takeDamage();
            this.comboManager.resetCombo();
            hit.recycle();
            if (this.petal.isDead()) this.endGame();
        }
    }

    private handleEnemyCollisions(): void {
        const enemyHits = CollisionSystem.checkAllEnemiesHit(this.enemies, this.inkDrops);
        for (const hit of enemyHits) {
            hit.enemy.takeDamage(hit.drop.getTotalDamage());
            hit.drop.recycle();
            this.comboManager.addCombo();
            this.score += 10 * this.comboManager.getMultiplier();
        }
    }

    private updateUICallbacks(): void {
        this.onScoreUpdate(this.score);
        this.onComboUpdate(this.comboManager.getCombo());
        this.onHpUpdate(this.petal.hp, this.petal.maxHp);
    }

    spawnEnemy(): void {
        const e = new Enemy(this.enemyIdCounter++);
        e.init(100 + Math.random() * 550, 1400, 10, MovePattern.STRAIGHT, ShootPattern.AIMED, 100);
        this.enemies.push(e);
    }

    startBoss(): void {
        this.state = GameState.BOSS;
        this.currentBoss = new InkKirin();
        this.currentBoss.init(375, 1000, 500);
    }

    private endGame(): void {
        this.state = GameState.RESULT;
        this.onGameOver(this.score, this.maxCombo);
    }
}