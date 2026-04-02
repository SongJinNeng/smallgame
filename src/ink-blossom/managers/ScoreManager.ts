/**
 * 分数管理器 - 《墨韵飞花》
 */
export class ScoreManager {
    private score: number = 0;
    private highScore: number = 0;
    private maxCombo: number = 0;
    private storageKey: string = 'ink-blossom-scores';

    constructor() {
        this.loadFromStorage();
    }

    /** 添加分数 */
    addScore(points: number, multiplier: number = 1): void {
        this.score += Math.floor(points * multiplier);
    }

    /** 获取当前分数 */
    getScore(): number {
        return this.score;
    }

    /** 更新最高连击 */
    updateMaxCombo(combo: number): void {
        this.maxCombo = Math.max(this.maxCombo, combo);
    }

    /** 获取最高连击 */
    getMaxCombo(): number {
        return this.maxCombo;
    }

    /** 结算，更新最高分 */
    finalize(): void {
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveToStorage();
        }
    }

    /** 获取最高分 */
    getHighScore(): number {
        return this.highScore;
    }

    /** 重置当前分数 */
    reset(): void {
        this.score = 0;
        this.maxCombo = 0;
    }

    /** 计算评级 */
    getRank(): 'S' | 'A' | 'B' | 'C' {
        if (this.score >= 10000) return 'S';
        if (this.score >= 5000) return 'A';
        if (this.score >= 2000) return 'B';
        return 'C';
    }

    /** 计算星级 */
    getStars(): number {
        if (this.score >= 10000) return 3;
        if (this.score >= 5000) return 2;
        if (this.score >= 2000) return 1;
        return 0;
    }

    private loadFromStorage(): void {
        try {
            const saved = localStorage.getItem(this.storageKey);
            if (saved) {
                const data = JSON.parse(saved);
                this.highScore = data.highScore || 0;
            }
        } catch (e) {
            console.warn('加载分数失败', e);
        }
    }

    private saveToStorage(): void {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify({
                highScore: this.highScore
            }));
        } catch (e) {
            console.warn('保存分数失败', e);
        }
    }
}