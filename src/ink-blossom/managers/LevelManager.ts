/**
 * 关卡管理器 - 《墨韵飞花》
 */
export interface LevelConfig {
    id: number;
    name: string;
    chapter: number;
    difficulty: number;
    duration: number;
    enemySpawnInterval: number;
    enemyCount: number;
    enemies: { type: string; hp: number; score: number }[];
    boss: { type: string; name: string; hp: number; score: number } | null;
    unlockScore: number;
}

export class LevelManager {
    private levels: Map<number, LevelConfig> = new Map();
    private currentLevelId: number = 1;
    private unlockedLevels: Set<number> = new Set([1]); // 第一关默认解锁
    private playerHighScore: number = 0;

    /** 加载所有关卡 */
    async loadLevels(): Promise<void> {
        // 动态导入关卡数据
        for (let i = 1; i <= 7; i++) {
            try {
                const level = await import(`./data/levels/level${i}.json`);
                this.levels.set(i, level.default || level);
            } catch (e) {
                console.warn(`关卡 ${i} 加载失败`, e);
            }
        }
    }

    /** 获取关卡配置 */
    getLevel(id: number): LevelConfig | undefined {
        return this.levels.get(id);
    }

    /** 获取当前关卡 */
    getCurrentLevel(): LevelConfig | undefined {
        return this.levels.get(this.currentLevelId);
    }

    /** 设置当前关卡 */
    setCurrentLevel(id: number): boolean {
        if (this.isUnlocked(id)) {
            this.currentLevelId = id;
            return true;
        }
        return false;
    }

    /** 检查是否解锁 */
    isUnlocked(id: number): boolean {
        const level = this.levels.get(id);
        if (!level) return false;
        return this.unlockedLevels.has(id) || this.playerHighScore >= level.unlockScore;
    }

    /** 更新玩家最高分 */
    updateHighScore(score: number): void {
        this.playerHighScore = Math.max(this.playerHighScore, score);
        // 检查解锁新关卡
        this.levels.forEach((level, id) => {
            if (score >= level.unlockScore) {
                this.unlockedLevels.add(id);
            }
        });
    }

    /** 获取章节关卡列表 */
    getLevelsByChapter(chapter: number): LevelConfig[] {
        const result: LevelConfig[] = [];
        this.levels.forEach(level => {
            if (level.chapter === chapter) {
                result.push(level);
            }
        });
        return result.sort((a, b) => a.id - b.id);
    }

    /** 获取所有章节 */
    getChapters(): { id: number; name: string; levels: number }[] {
        return [
            { id: 1, name: '初入墨境', levels: 3 },
            { id: 2, name: '落花流水', levels: 2 },
            { id: 3, name: '笔走龙蛇', levels: 2 },
        ];
    }

    /** 下一关 */
    nextLevel(): LevelConfig | undefined {
        const next = this.currentLevelId + 1;
        if (this.levels.has(next)) {
            this.currentLevelId = next;
            return this.levels.get(next);
        }
        return undefined; // 游戏通关
    }

    /** 是否最后一关 */
    isLastLevel(): boolean {
        return this.currentLevelId === 7;
    }
}