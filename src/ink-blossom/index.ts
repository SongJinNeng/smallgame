/**
 * 《墨韵飞花》游戏入口 v2.0
 * 新增：道具系统、成就系统、无尽模式、教程系统
 */
import { Vec2 } from 'cc';
import { Petal } from './core/Petal';
import { BulletManager } from './managers/BulletManager';
import { InkDrop } from './core/InkDrop';
import { CollisionSystem } from './core/CollisionSystem';
import { ComboManager } from './managers/ComboManager';
import { SkillManager } from './managers/SkillManager';
import { LevelManager, LevelConfig } from './managers/LevelManager';
import { ScoreManager } from './managers/ScoreManager';
import { EnemyManager } from './managers/EnemyManager';
import { ItemManager, Item, ItemType, ITEM_CONFIGS } from './core/Item';
import { AchievementManager, Achievement } from './managers/AchievementManager';
import { EndlessMode } from './managers/EndlessMode';
import { TutorialManager, TutorialStep } from './managers/TutorialManager';
import { Boss } from './bosses/Boss';
import { InkKirin } from './bosses/InkKirin';
import { InkPhoenix } from './bosses/InkPhoenix';
import { InkDragon } from './bosses/InkDragon';

// ============ 游戏模式 ============
enum GameMode { STORY, ENDLESS, TUTORIAL }
enum GameState { MENU, PLAYING, BOSS_FIGHT, PAUSED, VICTORY, DEFEAT }

// ============ 主游戏类 ============
export class InkBlossomGame {
    // 核心组件
    private petal: Petal;
    private bulletManager: BulletManager;
    private inkDrops: InkDrop[] = [];
    
    // 管理器
    private comboManager: ComboManager;
    private skillManager: SkillManager;
    private levelManager: LevelManager;
    private scoreManager: ScoreManager;
    private enemyManager: EnemyManager;
    private itemManager: ItemManager;
    private achievementManager: AchievementManager;
    private endlessMode: EndlessMode;
    private tutorialManager: TutorialManager;
    
    // Boss
    private currentBoss: Boss | null = null;
    
    // 游戏状态
    private mode: GameMode = GameMode.STORY;
    private state: GameState = GameState.MENU;
    private timeLeft: number = 60;
    private noDamageTaken: boolean = true;
    private noSkillUsed: boolean = true;
    
    // 屏幕尺寸
    private screenWidth: number = 750;
    private screenHeight: number = 1334;

    // ============ 回调 ============
    public onScoreChange: (score: number) => void = () => {};
    public onComboChange: (combo: number, multiplier: number) => void = () => {};
    public onHpChange: (hp: number, maxHp: number) => void = () => {};
    public onTimeChange: (time: number) => void = () => {};
    public onWaveChange: (wave: number, progress: number) => void = () => {};
    public onItemCollect: (item: Item) => void = () => {};
    public onAchievementUnlock: (achievement: Achievement) => void = () => {};
    public onTutorialStep: (step: TutorialStep) => void = () => {};
    public onGameEnd: (result: {win: boolean; score: number; rank: string; stars: number}) => void = () => {};

    // ============ 初始化 ============
    constructor() {
        this.petal = new Petal(this.screenWidth / 2, 200);
        this.bulletManager = new BulletManager();
        this.comboManager = new ComboManager();
        this.skillManager = new SkillManager();
        this.levelManager = new LevelManager();
        this.scoreManager = new ScoreManager();
        this.enemyManager = new EnemyManager();
        this.itemManager = new ItemManager();
        this.achievementManager = new AchievementManager();
        this.endlessMode = new EndlessMode();
        this.tutorialManager = new TutorialManager();

        this.setupCallbacks();
    }

    private setupCallbacks(): void {
        this.achievementManager.setOnUnlock((a) => {
            this.scoreManager.addScore(a.reward);
            this.onAchievementUnlock(a);
        });

        this.tutorialManager.setOnStepChange((step) => {
            this.onTutorialStep(step);
        });

        this.tutorialManager.setOnComplete(() => {
            this.state = GameState.PLAYING;
        });
    }

    async init(): Promise<void> {
        await this.levelManager.loadLevels();
    }

    // ============ 游戏控制 ============
    startStoryMode(levelId: number): void {
        this.mode = GameMode.STORY;
        const level = this.levelManager.getLevel(levelId);
        if (!level) return;
        
        this.levelManager.setCurrentLevel(levelId);
        this.startGame(level);
    }

    startEndlessMode(): void {
        this.mode = GameMode.ENDLESS;
        this.endlessMode.start();
        this.timeLeft = 9999; // 无时间限制
        this.startGame(null);
    }

    startTutorial(): void {
        this.mode = GameMode.TUTORIAL;
        this.tutorialManager.start();
        this.startGame(null);
    }

    private startGame(level: LevelConfig | null): void {
        this.state = GameState.PLAYING;
        this.scoreManager.reset();
        this.comboManager.resetCombo();
        this.petal.reset(this.screenWidth / 2, 200);
        this.bulletManager.clearAll();
        this.inkDrops = [];
        this.currentBoss = null;
        this.itemManager.clearAll();
        this.noDamageTaken = true;
        this.noSkillUsed = true;

        if (level) {
            this.timeLeft = level.duration;
            if (level.enemyCount > 0) {
                this.enemyManager.init(level.enemySpawnInterval, level.enemyCount);
            }
        }
    }

    // ============ 玩家输入 ============
    movePetal(targetX: number, targetY: number): void {
        if (this.state !== GameState.PLAYING && this.state !== GameState.BOSS_FIGHT) return;
        
        this.petal.moveToward(new Vec2(targetX, targetY), 1/60);
        
        // 教程动作检测
        if (this.mode === GameMode.TUTORIAL) {
            this.tutorialManager.onPlayerAction('move');
        }
    }

    shoot(targetX: number, targetY: number): void {
        if (this.state !== GameState.PLAYING && this.state !== GameState.BOSS_FIGHT) return;
        
        const drop = new InkDrop();
        drop.init(this.petal.position.x, this.petal.position.y, targetX, targetY);
        drop.setComboBonus(this.comboManager.getMultiplier());
        this.inkDrops.push(drop);
        
        // 教程动作检测
        if (this.mode === GameMode.TUTORIAL) {
            this.tutorialManager.onPlayerAction('shoot');
        }
    }

    useSkill(skillName: string): boolean {
        const skill = this.skillManager.useSkill(skillName);
        if (!skill) return false;
        
        this.noSkillUsed = false;
        
        switch (skill.effect) {
            case 'clear': this.bulletManager.clearAll(); break;
            case 'shield': this.petal.invincibleFrames = 180; break;
            case 'slow': this.bulletManager.slowAll(0.5); break;
        }

        // 教程动作检测
        if (this.mode === GameMode.TUTORIAL) {
            this.tutorialManager.onPlayerAction(`skill_${skillName}`);
        }
        
        return true;
    }

    // ============ 游戏循环 ============
    update(dt: number): void {
        if (this.state !== GameState.PLAYING && this.state !== GameState.BOSS_FIGHT) return;
        
        // 教程模式
        if (this.mode === GameMode.TUTORIAL) {
            this.tutorialManager.update(dt);
        }

        // 更新时间
        if (this.mode === GameMode.STORY) {
            this.timeLeft -= dt;
            this.onTimeChange(Math.max(0, this.timeLeft));
            if (this.timeLeft <= 0) { this.endGame(false); return; }
        }

        // 无尽模式
        if (this.mode === GameMode.ENDLESS) {
            const endlessUpdate = this.endlessMode.update(dt);
            this.onWaveChange(this.endlessMode.getWave(), this.endlessMode.getWaveProgress());
            
            if (endlessUpdate.spawn) {
                this.spawnEndlessEnemy();
            }
            if (endlessUpdate.waveComplete) {
                this.achievementManager.addProgress('endless_10', 1);
                this.achievementManager.addProgress('endless_20', 1);
            }
        }
        
        // 更新各组件
        this.petal.update(dt);
        this.bulletManager.update(dt);
        this.comboManager.update(dt);
        this.skillManager.update(dt);
        this.itemManager.update(dt);
        this.updateInkDrops(dt);
        
        // 更新敌人或Boss
        if (this.state === GameState.BOSS_FIGHT && this.currentBoss) {
            this.currentBoss.update(dt, this.petal.position, this.bulletManager);
        } else {
            this.enemyManager.update(dt, this.petal.position);
        }
        
        // 碰撞检测
        this.checkCollisions();
        
        // 检查关卡进度
        if (this.mode === GameMode.STORY) {
            this.checkLevelProgress();
        }
        
        // 更新UI
        this.onScoreChange(this.scoreManager.getScore());
        this.onComboChange(this.comboManager.getCombo(), this.comboManager.getMultiplier());
        this.onHpChange(this.petal.hp, this.petal.maxHp);
    }

    private updateInkDrops(dt: number): void {
        for (const drop of this.inkDrops) {
            if (!drop.active) continue;
            drop.update(dt);
            if (drop.isOutOfBounds(this.screenWidth, this.screenHeight)) {
                drop.recycle();
            }
        }
        this.inkDrops = this.inkDrops.filter(d => d.active);
    }

    private spawnEndlessEnemy(): void {
        const config = this.endlessMode.getEnemyConfig();
        const x = 80 + Math.random() * 590;
        const enemy = this.enemyManager.spawnEnemy({
            type: 'ink_block',
            hp: config.hp,
            score: config.score,
        });
    }

    private checkCollisions(): void {
        // 玩家被弹幕击中
        const hitBullet = CollisionSystem.checkPlayerHit(this.petal, this.bulletManager.getActiveBullets());
        if (hitBullet) {
            this.petal.takeDamage();
            this.comboManager.resetCombo();
            this.noDamageTaken = false;
            hitBullet.recycle();
            
            if (this.petal.isDead()) {
                this.endGame(false);
                return;
            }
        }
        
        // 玩家收集道具
        const items = this.itemManager.getItems();
        for (const item of items) {
            if (CollisionSystem.circleCircleCollision(this.petal, item)) {
                this.applyItem(item);
                this.itemManager.removeItem(item);
                this.onItemCollect(item);
            }
        }
        
        // 敌人被墨滴击中
        const enemies = this.enemyManager.getEnemies();
        const enemyHits = CollisionSystem.checkAllEnemiesHit(enemies, this.inkDrops);
        for (const hit of enemyHits) {
            hit.enemy.takeDamage(hit.drop.getTotalDamage());
            hit.drop.recycle();
            this.comboManager.addCombo();
            this.scoreManager.addScore(hit.enemy.score, this.comboManager.getMultiplier());
            this.scoreManager.updateMaxCombo(this.comboManager.getCombo());
            
            // 检查连击成就
            const comboAch = this.achievementManager.checkComboAchievement(this.comboManager.getCombo());
            if (comboAch) this.scoreManager.addScore(comboAch.reward);
            
            if (hit.enemy.isDead()) {
                // 掉落道具
                this.itemManager.tryDropItem(hit.enemy.position.x, hit.enemy.position.y);
            }
        }
        
        // Boss被墨滴击中
        if (this.currentBoss && this.currentBoss.active) {
            for (const drop of this.inkDrops) {
                if (!drop.active) continue;
                if (CollisionSystem.circleCircleCollision(this.currentBoss, drop)) {
                    this.currentBoss.takeDamage(drop.getTotalDamage());
                    drop.recycle();
                    this.comboManager.addCombo();
                    this.scoreManager.addScore(20, this.comboManager.getMultiplier());
                    
                    if (this.currentBoss.isDead()) {
                        this.scoreManager.addScore(1000);
                        const bossType = this.currentBoss instanceof InkKirin ? 'kirin' :
                                        this.currentBoss instanceof InkPhoenix ? 'phoenix' : 'dragon';
                        this.achievementManager.unlockBossAchievement(bossType);
                    }
                    break;
                }
            }
        }
    }

    private applyItem(item: Item): void {
        const config = item.config;
        
        switch (config.type) {
            case ItemType.HP_RESTORE:
                this.petal.hp = Math.min(this.petal.maxHp, this.petal.hp + config.value);
                break;
            case ItemType.SHIELD:
                this.petal.invincibleFrames = config.duration * 60;
                break;
            case ItemType.CLEAR_SCREEN:
                this.bulletManager.clearAll();
                break;
            case ItemType.SCORE_BONUS:
                this.scoreManager.addScore(config.value);
                break;
            case ItemType.SPEED_UP:
                this.petal.speed *= config.value;
                setTimeout(() => { this.petal.speed /= config.value; }, config.duration * 1000);
                break;
        }
        
        this.scoreManager.addScore(config.score);
        
        // 检查分数成就
        this.achievementManager.checkScoreAchievement(this.scoreManager.getScore());
    }

    private checkLevelProgress(): void {
        const level = this.levelManager.getCurrentLevel();
        if (!level) return;
        
        if (level.boss && !this.currentBoss) {
            if (this.enemyManager.allCleared() || level.enemyCount === 0) {
                this.startBossFight(level.boss);
            }
        }
        
        if (!level.boss && this.enemyManager.allCleared()) {
            this.endGame(true);
        }
    }

    private startBossFight(bossConfig: NonNullable<LevelConfig['boss']>): void {
        this.state = GameState.BOSS_FIGHT;
        
        switch (bossConfig.type) {
            case 'ink_kirin': this.currentBoss = new InkKirin(); break;
            case 'ink_phoenix': this.currentBoss = new InkPhoenix(); break;
            case 'ink_dragon': this.currentBoss = new InkDragon(); break;
        }
        
        if (this.currentBoss) {
            this.currentBoss.init(this.screenWidth / 2, 1100, bossConfig.hp);
        }
    }

    private endGame(win: boolean): void {
        this.state = win ? GameState.VICTORY : GameState.DEFEAT;
        this.scoreManager.finalize();
        
        // 无伤成就
        if (win && this.noDamageTaken) {
            this.achievementManager.updateProgress('no_damage', 1);
        }
        // 不使用技能成就
        if (win && this.noSkillUsed) {
            this.achievementManager.updateProgress('no_skill', 1);
        }
        
        this.onGameEnd({
            win,
            score: this.scoreManager.getScore(),
            rank: this.scoreManager.getRank(),
            stars: this.scoreManager.getStars()
        });
    }

    // ============ Getter ============
    getScoreManager(): ScoreManager { return this.scoreManager; }
    getLevelManager(): LevelManager { return this.levelManager; }
    getAchievementManager(): AchievementManager { return this.achievementManager; }
    getState(): GameState { return this.state; }
    getMode(): GameMode { return this.mode; }
}

export { GameState, GameMode };
export type { LevelConfig };