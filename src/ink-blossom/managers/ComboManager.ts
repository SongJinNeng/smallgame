/**
 * 连击管理器 - 《墨韵飞花》
 */
export class ComboManager {
    private combo: number = 0;
    private noHitTimer: number = 0;
    private noHitTimeout: number = 3; // 3秒无击中重置

    addCombo(): void {
        this.combo++;
        this.noHitTimer = 0;
    }

    resetCombo(): void {
        this.combo = 0;
        this.noHitTimer = 0;
    }

    update(dt: number): void {
        if (this.combo > 0) {
            this.noHitTimer += dt;
            if (this.noHitTimer >= this.noHitTimeout) {
                this.resetCombo();
            }
        }
    }

    getCombo(): number { return this.combo; }

    /** 获取连击倍率 */
    getMultiplier(): number {
        if (this.combo >= 100) return 3;
        if (this.combo >= 50)  return 2;
        if (this.combo >= 30)  return 1.5;
        if (this.combo >= 10)  return 1.2;
        return 1;
    }
}