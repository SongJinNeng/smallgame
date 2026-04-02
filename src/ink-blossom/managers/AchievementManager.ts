/**
 * 成就系统 - 《墨韵飞花》
 */

export interface Achievement {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlocked: boolean;
    progress: number;
    target: number;
    reward: number;  // 奖励分数
}

/** 成就定义 */
export const ACHIEVEMENTS: Achievement[] = [
    // 连击成就
    { id: 'combo_10', name: '初露锋芒', description: '达成10连击', icon: '🎯', unlocked: false, progress: 0, target: 10, reward: 100 },
    { id: 'combo_50', name: '墨韵连绵', description: '达成50连击', icon: '💫', unlocked: false, progress: 0, target: 50, reward: 300 },
    { id: 'combo_100', name: '笔走龙蛇', description: '达成100连击', icon: '🌟', unlocked: false, progress: 0, target: 100, reward: 500 },
    { id: 'combo_200', name: '神乎其技', description: '达成200连击', icon: '👑', unlocked: false, progress: 0, target: 200, reward: 1000 },

    // 分数成就
    { id: 'score_5000', name: '小有所成', description: '单局获得5000分', icon: '📊', unlocked: false, progress: 0, target: 5000, reward: 200 },
    { id: 'score_10000', name: '声名鹊起', description: '单局获得10000分', icon: '📈', unlocked: false, progress: 0, target: 10000, reward: 500 },
    { id: 'score_20000', name: '名震一方', description: '单局获得20000分', icon: '🏆', unlocked: false, progress: 0, target: 20000, reward: 1000 },

    // Boss成就
    { id: 'boss_kirin', name: '麒麟降伏', description: '击败墨麒麟', icon: '🦄', unlocked: false, progress: 0, target: 1, reward: 300 },
    { id: 'boss_phoenix', name: '凤凰涅槃', description: '击败墨凤凰', icon: '🔥', unlocked: false, progress: 0, target: 1, reward: 500 },
    { id: 'boss_dragon', name: '真龙归顺', description: '击败墨龙', icon: '🐉', unlocked: false, progress: 0, target: 1, reward: 1000 },

    // 通关成就
    { id: 'chapter1', name: '初入墨境', description: '完成第一章', icon: '📖', unlocked: false, progress: 0, target: 1, reward: 200 },
    { id: 'chapter2', name: '落花流水', description: '完成第二章', icon: '🌸', unlocked: false, progress: 0, target: 1, reward: 400 },
    { id: 'chapter3', name: '笔走龙蛇', description: '完成第三章', icon: '🎨', unlocked: false, progress: 0, target: 1, reward: 800 },

    // 特殊成就
    { id: 'no_damage', name: '毫发无伤', description: '无伤通关任意关卡', icon: '🛡️', unlocked: false, progress: 0, target: 1, reward: 500 },
    { id: 'no_skill', name: '纯凭实力', description: '不使用技能通关', icon: '💪', unlocked: false, progress: 0, target: 1, reward: 300 },
    { id: 'endless_10', name: '持久战', description: '无尽模式存活10波', icon: '⏱️', unlocked: false, progress: 0, target: 10, reward: 400 },
    { id: 'endless_20', name: '屹立不倒', description: '无尽模式存活20波', icon: '⚡', unlocked: false, progress: 0, target: 20, reward: 800 },
];

/** 成就管理器 */
export class AchievementManager {
    private achievements: Map<string, Achievement> = new Map();
    private storageKey: string = 'ink-blossom-achievements';
    private onUnlockCallback: (achievement: Achievement) => void = () => {};

    constructor() {
        this.loadAchievements();
    }

    private loadAchievements(): void {
        // 初始化成就
        for (const a of ACHIEVEMENTS) {
            this.achievements.set(a.id, { ...a });
        }

        // 从存储加载已解锁状态
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                const data = JSON.parse(saved);
                for (const [id, unlocked] of Object.entries(data)) {
                    const a = this.achievements.get(id);
                    if (a && unlocked) {
                        a.unlocked = true;
                        a.progress = a.target;
                    }
                }
            }
        } catch (e) {
            console.warn('加载成就失败', e);
        }
    }

    private saveAchievements(): void {
        const data: Record<string, boolean> = {};
        this.achievements.forEach((a, id) => {
            data[id] = a.unlocked;
        });
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    setOnUnlock(callback: (achievement: Achievement) => void): void {
        this.onUnlockCallback = callback;
    }

    /** 更新成就进度 */
    updateProgress(id: string, value: number): boolean {
        const a = this.achievements.get(id);
        if (!a || a.unlocked) return false;

        a.progress = Math.max(a.progress, value);

        if (a.progress >= a.target && !a.unlocked) {
            a.unlocked = true;
            this.saveAchievements();
            this.onUnlockCallback(a);
            return true;
        }
        return false;
    }

    /** 增加成就进度 */
    addProgress(id: string, delta: number = 1): boolean {
        const a = this.achievements.get(id);
        if (!a || a.unlocked) return false;
        return this.updateProgress(id, a.progress + delta);
    }

    /** 检查并更新连击成就 */
    checkComboAchievement(combo: number): Achievement | null {
        const targets = [10, 50, 100, 200];
        for (const target of targets) {
            if (combo >= target) {
                const id = `combo_${target}`;
                const a = this.achievements.get(id);
                if (a && !a.unlocked) {
                    this.updateProgress(id, target);
                    return a;
                }
            }
        }
        return null;
    }

    /** 检查并更新分数成就 */
    checkScoreAchievement(score: number): Achievement | null {
        const targets = [5000, 10000, 20000];
        for (const target of targets) {
            if (score >= target) {
                const id = `score_${target}`;
                const a = this.achievements.get(id);
                if (a && !a.unlocked) {
                    this.updateProgress(id, target);
                    return a;
                }
            }
        }
        return null;
    }

    /** 解锁Boss成就 */
    unlockBossAchievement(bossType: string): Achievement | null {
        const id = `boss_${bossType}`;
        const a = this.achievements.get(id);
        if (a && !a.unlocked) {
            this.updateProgress(id, 1);
            return a;
        }
        return null;
    }

    /** 解锁章节成就 */
    unlockChapterAchievement(chapter: number): Achievement | null {
        const id = `chapter${chapter}`;
        const a = this.achievements.get(id);
        if (a && !a.unlocked) {
            this.updateProgress(id, 1);
            return a;
        }
        return null;
    }

    /** 获取所有成就 */
    getAllAchievements(): Achievement[] {
        return Array.from(this.achievements.values());
    }

    /** 获取已解锁数量 */
    getUnlockedCount(): number {
        let count = 0;
        this.achievements.forEach(a => { if (a.unlocked) count++; });
        return count;
    }

    /** 获取总奖励分数 */
    getTotalReward(): number {
        let total = 0;
        this.achievements.forEach(a => { if (a.unlocked) total += a.reward; });
        return total;
    }
}