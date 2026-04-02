/**
 * 微信小游戏入口 - 《墨韵飞花》
 * 集成微信特有功能：存档、广告、分享、排行榜
 */
import { WxStorage, SaveManager, WxVibrate, WxShare, WxAd, WxPerformance, WxScreen, WxRanking, WxLogin, isWechatGame } from './platform/WxAdapter';
import { InkBlossomGame, GameState, GameMode } from './index';
import { AssetConfig, assetLoader } from './config/AssetConfig';
import { BackgroundManager } from './managers/BackgroundManager';

/**
 * 微信小游戏主类
 */
export class InkBlossomMiniGame {
    private game: InkBlossomGame;
    private bgManager: BackgroundManager | null = null;

    // UI 引用
    private menuUI: any = null;
    private gameUI: any = null;
    private levelSelectUI: any = null;

    constructor() {
        this.game = new InkBlossomGame();
        this.init();
    }

    private async init(): Promise<void> {
        console.log('🎮 《墨韵飞花》初始化...');

        // 加载存档
        if (isWechatGame) {
            SaveManager.load();
            console.log('📦 存档加载完成');
        }

        // 根据设备性能调整配置
        const perfConfig = WxPerformance.getConfig();
        console.log(`⚡ 性能等级: ${perfConfig.maxBullets} 弹幕`);

        // 获取屏幕尺寸
        const screen = WxScreen.getScreenSize();
        console.log(`📱 屏幕: ${screen.width}x${screen.height}`);

        // 初始化游戏
        await this.game.init();

        // 预加载资源
        try {
            await assetLoader.preloadAll();
            console.log('✅ 资源预加载完成');
        } catch (e) {
            console.warn('⚠️ 资源预加载失败，将使用占位图');
        }

        // 初始化UI
        this.initUI();

        // 设置回调
        this.setupCallbacks();

        // 初始化微信分享
        if (isWechatGame) {
            this.initWechat();
        }

        console.log('🎮 游戏就绪！');
    }

    private initUI(): void {
        // 这里会连接到 Cocos Creator 的 UI 组件
        // 在实际项目中，需要获取 Canvas 上的 UI 节点
    }

    private setupCallbacks(): void {
        // 分数变化
        this.game.onScoreChange = (score: number) => {
            // 更新 UI
        };

        // 连击变化
        this.game.onComboChange = (combo: number, multiplier: number) => {
            if (combo > 0 && combo % 10 === 0) {
                WxVibrate.short(); // 震动反馈
            }
        };

        // 游戏结束
        this.game.onGameEnd = (result) => {
            if (result.win) {
                WxVibrate.long(); // 胜利震动
                
                // 保存成绩
                const level = this.game.getLevelManager().getCurrentLevel();
                if (level) {
                    SaveManager.saveLevelResult(level.id, result.stars, result.score);
                    
                    // 上报排行榜
                    if (isWechatGame) {
                        WxRanking.submitScore(result.score);
                    }
                }
            }
        };
    }

    private initWechat(): void {
        // 初始化广告（需要替换为实际的广告位ID）
        // WxAd.initRewardedAd('adunit-xxxxx');
        // WxAd.initBannerAd('adunit-xxxxx');

        // 设置分享
        WxShare.shareScore(0, 1);

        // 登录
        WxLogin.login();
    }

    // ============ 游戏控制方法 ============

    /**
     * 开始故事模式
     */
    startStoryLevel(levelId: number): void {
        if (isWechatGame && !SaveManager.isLevelUnlocked(levelId)) {
            console.warn('⚠️ 关卡未解锁');
            return;
        }

        this.game.startStoryMode(levelId);
        
        // 切换背景
        if (this.bgManager) {
            this.bgManager.switchByLevel(levelId);
        }
    }

    /**
     * 开始无尽模式
     */
    startEndlessMode(): void {
        this.game.startEndlessMode();
    }

    /**
     * 开始教程
     */
    startTutorial(): void {
        this.game.startTutorial();
    }

    /**
     * 玩家移动
     */
    movePlayer(x: number, y: number): void {
        this.game.movePetal(x, y);
    }

    /**
     * 玩家射击
     */
    shoot(targetX: number, targetY: number): void {
        this.game.shoot(targetX, targetY);
        WxVibrate.short();
    }

    /**
     * 使用技能
     */
    useSkill(skillName: string): boolean {
        const success = this.game.useSkill(skillName);
        if (success) {
            WxVibrate.short();
        }
        return success;
    }

    /**
     * 游戏循环更新
     */
    update(dt: number): void {
        this.game.update(dt);
    }

    // ============ UI 交互方法 ============

    /**
     * 点击开始按钮
     */
    onStartButtonClick(): void {
        this.startStoryLevel(1);
    }

    /**
     * 点击关卡选择
     */
    onLevelSelectClick(levelId: number): void {
        if (SaveManager.isLevelUnlocked(levelId)) {
            this.startStoryLevel(levelId);
        }
    }

    /**
     * 点击无尽模式
     */
    onEndlessModeClick(): void {
        this.startEndlessMode();
    }

    /**
     * 点击技能按钮
     */
    onSkillButtonClick(skillName: string): void {
        this.useSkill(skillName);
    }

    /**
     * 点击分享按钮
     */
    onShareButtonClick(): void {
        const score = this.game.getScoreManager().getScore();
        const level = this.game.getLevelManager().getCurrentLevel()?.id || 1;
        WxShare.shareScore(score, level);
    }

    /**
     * 点击广告复活
     */
    async onWatchAdForRevive(): Promise<boolean> {
        return await WxAd.showRewardedAd();
    }

    // ============ 设置相关 ============

    /**
     * 设置背景音乐音量
     */
    setBGMVolume(volume: number): void {
        const data = SaveManager.getData();
        data.settings.bgmVolume = volume;
        SaveManager.save();
    }

    /**
     * 设置音效音量
     */
    setSFXVolume(volume: number): void {
        const data = SaveManager.getData();
        data.settings.sfxVolume = volume;
        SaveManager.save();
    }

    /**
     * 设置难度
     */
    setDifficulty(difficulty: 'easy' | 'normal' | 'hard'): void {
        const data = SaveManager.getData();
        data.settings.difficulty = difficulty;
        SaveManager.save();
    }

    /**
     * 开关震动
     */
    setVibration(enabled: boolean): void {
        const data = SaveManager.getData();
        data.settings.vibration = enabled;
        SaveManager.save();
    }

    // ============ 数据获取方法 ============

    /**
     * 获取存档数据
     */
    getSaveData() {
        return SaveManager.getData();
    }

    /**
     * 获取排行榜数据
     */
    async getRankingList() {
        return await WxRanking.getFriendRanking();
    }

    /**
     * 获取当前游戏状态
     */
    getGameState(): GameState {
        return this.game.getState();
    }
}

// ============ 微信小游戏入口 ============
let gameInstance: InkBlossomMiniGame | null = null;

/**
 * 游戏启动入口（微信小游戏调用）
 */
export function wxStartGame() {
    if (!gameInstance) {
        gameInstance = new InkBlossomMiniGame();
    }
    return gameInstance;
}

// 导出供 Cocos Creator 使用
export { InkBlossomGame, SaveManager, AssetConfig, isWechatGame };
