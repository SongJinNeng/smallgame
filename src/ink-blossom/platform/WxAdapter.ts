/**
 * 微信小游戏适配层 - 《墨韵飞花》
 * 处理微信小游戏平台特有的 API 和限制
 */

// ============ 微信小游戏环境检测 ============
export const isWechatGame = typeof wx !== 'undefined';

// ============ 类型声明 ============
declare const wx: any;

// ============ 存档系统 ============
export class WxStorage {
    /**
     * 保存数据（同步）
     */
    static set(key: string, value: any): void {
        const data = JSON.stringify(value);
        if (isWechatGame) {
            wx.setStorageSync(key, data);
        } else {
            localStorage.setItem(key, data);
        }
    }

    /**
     * 读取数据（同步）
     */
    static get<T>(key: string, defaultValue: T): T {
        try {
            let raw: string | null;
            if (isWechatGame) {
                raw = wx.getStorageSync(key);
            } else {
                raw = localStorage.getItem(key);
            }
            return raw ? JSON.parse(raw) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    /**
     * 删除数据
     */
    static remove(key: string): void {
        if (isWechatGame) {
            wx.removeStorageSync(key);
        } else {
            localStorage.removeItem(key);
        }
    }

    /**
     * 清空所有数据
     */
    static clear(): void {
        if (isWechatGame) {
            wx.clearStorageSync();
        } else {
            localStorage.clear();
        }
    }
}

// ============ 存档数据结构 ============
export interface SaveData {
    // 关卡进度
    unlockedLevels: number[];
    levelStars: Record<number, number>;
    levelHighScores: Record<number, number>;

    // 成就
    achievements: Record<string, boolean>;
    achievementProgress: Record<string, number>;

    // 设置
    settings: {
        bgmVolume: number;
        sfxVolume: number;
        difficulty: 'easy' | 'normal' | 'hard';
        vibration: boolean;
    };

    // 统计
    stats: {
        totalPlayTime: number;
        totalScore: number;
        totalKills: number;
        totalDeaths: number;
        highestCombo: number;
    };
}

const DEFAULT_SAVE: SaveData = {
    unlockedLevels: [1],
    levelStars: {},
    levelHighScores: {},
    achievements: {},
    achievementProgress: {},
    settings: {
        bgmVolume: 0.8,
        sfxVolume: 1.0,
        difficulty: 'normal',
        vibration: true
    },
    stats: {
        totalPlayTime: 0,
        totalScore: 0,
        totalKills: 0,
        totalDeaths: 0,
        highestCombo: 0
    }
};

export class SaveManager {
    private static readonly SAVE_KEY = 'ink_blossom_save';
    private static data: SaveData = DEFAULT_SAVE;

    static load(): void {
        this.data = WxStorage.get(this.SAVE_KEY, DEFAULT_SAVE);
    }

    static save(): void {
        WxStorage.set(this.SAVE_KEY, this.data);
    }

    static getData(): SaveData {
        return this.data;
    }

    static unlockLevel(levelId: number): void {
        if (!this.data.unlockedLevels.includes(levelId)) {
            this.data.unlockedLevels.push(levelId);
            this.save();
        }
    }

    static saveLevelResult(levelId: number, stars: number, score: number): void {
        const prevStars = this.data.levelStars[levelId] || 0;
        const prevScore = this.data.levelHighScores[levelId] || 0;

        this.data.levelStars[levelId] = Math.max(prevStars, stars);
        this.data.levelHighScores[levelId] = Math.max(prevScore, score);

        // 解锁下一关
        if (stars > 0) {
            this.unlockLevel(levelId + 1);
        }

        this.save();
    }

    static isLevelUnlocked(levelId: number): boolean {
        return this.data.unlockedLevels.includes(levelId);
    }
}

// ============ 震动反馈 ============
export class WxVibrate {
    static short(): void {
        if (!isWechatGame) return;
        const settings = SaveManager.getData().settings;
        if (!settings.vibration) return;
        wx.vibrateShort({ type: 'medium' });
    }

    static long(): void {
        if (!isWechatGame) return;
        const settings = SaveManager.getData().settings;
        if (!settings.vibration) return;
        wx.vibrateLong();
    }
}

// ============ 分享功能 ============
export class WxShare {
    static shareScore(score: number, level: number): void {
        if (!isWechatGame) return;

        wx.showShareMenu({
            withShareTicket: true,
            menus: ['shareAppMessage', 'shareTimeline']
        });

        wx.onShareAppMessage(() => ({
            title: `我在《墨韵飞花》第${level}关获得了${score}分！`,
            imageUrl: 'assets/share/share-cover.png',
            query: `level=${level}&score=${score}`
        }));
    }

    static shareAchievement(achievementName: string): void {
        if (!isWechatGame) return;

        wx.showShareMenu({ withShareTicket: true });
        wx.onShareAppMessage(() => ({
            title: `我在《墨韵飞花》解锁了成就：${achievementName}！`,
            imageUrl: 'assets/share/share-achievement.png'
        }));
    }
}

// ============ 广告系统 ============
export class WxAd {
    private static rewardedAd: any = null;
    private static bannerAd: any = null;

    /**
     * 初始化激励视频广告
     */
    static initRewardedAd(adUnitId: string): void {
        if (!isWechatGame) return;

        this.rewardedAd = wx.createRewardedVideoAd({ adUnitId });

        this.rewardedAd.onError((err: any) => {
            console.warn('激励广告错误:', err);
        });
    }

    /**
     * 显示激励视频广告（复活/获得道具）
     */
    static showRewardedAd(): Promise<boolean> {
        if (!isWechatGame || !this.rewardedAd) {
            return Promise.resolve(false);
        }

        return new Promise((resolve) => {
            this.rewardedAd.onClose((res: any) => {
                resolve(res?.isEnded === true);
            });

            this.rewardedAd.show().catch(() => {
                this.rewardedAd.load().then(() => {
                    this.rewardedAd.show();
                });
            });
        });
    }

    /**
     * 初始化 Banner 广告
     */
    static initBannerAd(adUnitId: string): void {
        if (!isWechatGame) return;

        this.bannerAd = wx.createBannerAd({
            adUnitId,
            style: { left: 0, top: 0, width: 300 }
        });
    }

    static showBanner(): void {
        this.bannerAd?.show();
    }

    static hideBanner(): void {
        this.bannerAd?.hide();
    }
}

// ============ 性能适配 ============
export class WxPerformance {
    /**
     * 获取设备性能等级
     * 0: 低端 1: 中端 2: 高端
     */
    static getPerformanceLevel(): number {
        if (!isWechatGame) return 2;

        const info = wx.getSystemInfoSync();
        const model = info.model?.toLowerCase() || '';

        // 低端机型判断
        if (model.includes('iphone 6') || model.includes('iphone 7')) return 0;
        if (model.includes('iphone 8') || model.includes('iphone x')) return 1;

        // 安卓根据内存判断
        const memory = info.memorySize || 2048;
        if (memory < 2048) return 0;
        if (memory < 4096) return 1;
        return 2;
    }

    /**
     * 根据性能等级获取配置
     */
    static getConfig() {
        const level = this.getPerformanceLevel();
        return {
            maxBullets: [100, 200, 400][level],
            maxParticles: [20, 50, 100][level],
            shadowEnabled: level >= 2,
            bloomEnabled: level >= 2,
            targetFPS: [30, 60, 60][level]
        };
    }
}

// ============ 屏幕适配 ============
export class WxScreen {
    static getScreenSize(): { width: number; height: number } {
        if (!isWechatGame) {
            return { width: 750, height: 1334 };
        }

        const info = wx.getSystemInfoSync();
        return {
            width: info.windowWidth,
            height: info.windowHeight
        };
    }

    /**
     * 获取安全区域（刘海屏适配）
     */
    static getSafeArea(): { top: number; bottom: number; left: number; right: number } {
        if (!isWechatGame) {
            return { top: 0, bottom: 0, left: 0, right: 0 };
        }

        const info = wx.getSystemInfoSync();
        const safeArea = info.safeArea || {};

        return {
            top: safeArea.top || 0,
            bottom: info.windowHeight - (safeArea.bottom || info.windowHeight),
            left: safeArea.left || 0,
            right: info.windowWidth - (safeArea.right || info.windowWidth)
        };
    }
}

// ============ 登录系统 ============
export class WxLogin {
    private static openid: string = '';
    private static nickname: string = '';
    private static avatarUrl: string = '';

    /**
     * 微信登录
     */
    static async login(): Promise<{ openid: string; nickname: string; avatarUrl: string } | null> {
        if (!isWechatGame) return null;

        return new Promise((resolve) => {
            wx.login({
                success: (res: any) => {
                    if (res.code) {
                        // 实际项目中需要将 code 发送到后端换取 openid
                        console.log('微信登录成功, code:', res.code);
                        resolve({ openid: '', nickname: '玩家', avatarUrl: '' });
                    } else {
                        resolve(null);
                    }
                },
                fail: () => resolve(null)
            });
        });
    }

    /**
     * 获取用户信息（需要用户授权）
     */
    static async getUserInfo(): Promise<{ nickname: string; avatarUrl: string } | null> {
        if (!isWechatGame) return null;

        return new Promise((resolve) => {
            wx.getUserProfile({
                desc: '用于显示游戏排行榜',
                success: (res: any) => {
                    const info = res.userInfo;
                    this.nickname = info.nickName;
                    this.avatarUrl = info.avatarUrl;
                    resolve({ nickname: info.nickName, avatarUrl: info.avatarUrl });
                },
                fail: () => resolve(null)
            });
        });
    }
}

// ============ 排行榜 ============
export class WxRanking {
    /**
     * 上报分数到微信关系链排行榜
     */
    static submitScore(score: number): void {
        if (!isWechatGame) return;

        wx.setUserCloudStorage({
            KVDataList: [{ key: 'score', value: String(score) }]
        });
    }

    /**
     * 获取好友排行榜
     */
    static getFriendRanking(): Promise<Array<{ nickname: string; score: number; avatarUrl: string }>> {
        if (!isWechatGame) return Promise.resolve([]);

        return new Promise((resolve) => {
            wx.getFriendCloudStorage({
                keyList: ['score'],
                success: (res: any) => {
                    const list = (res.data || []).map((item: any) => ({
                        nickname: item.nickname,
                        avatarUrl: item.avatarUrl,
                        score: parseInt(item.KVDataList?.[0]?.value || '0')
                    }));
                    list.sort((a: any, b: any) => b.score - a.score);
                    resolve(list);
                },
                fail: () => resolve([])
            });
        });
    }
}
