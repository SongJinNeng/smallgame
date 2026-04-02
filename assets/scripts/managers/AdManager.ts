/**
 * 广告管理器
 * 负责微信小游戏广告接口管理
 */

import { _decorator, Component } from 'cc';
import { GameConfig } from '../data/GameData';

const { ccclass, property } = _decorator;

/** 广告回调接口 */
export interface AdCallback {
    onLoad?: () => void;
    onError?: (err: any) => void;
    onClose?: (isEnded: boolean) => void;
}

@ccclass('AdManager')
export class AdManager extends Component {
    /** 激励视频广告实例 */
    private rewardedVideoAd: any = null;

    /** 插屏广告实例 */
    private interstitialAd: any = null;

    /** Banner广告实例 */
    private bannerAd: any = null;

    /** 广告是否已加载 */
    private isRewardedAdLoaded: boolean = false;

    /** 当前广告回调 */
    private currentCallback: AdCallback | null = null;

    /** 复活次数（每关限制） */
    private reviveCount: number = 0;

    /** 最大复活次数 */
    private readonly MAX_REVIVE_COUNT: number = 1;

    /** 单例实例 */
    private static _instance: AdManager | null = null;

    public static get instance(): AdManager {
        return AdManager._instance!;
    }

    onLoad() {
        if (AdManager._instance) {
            this.destroy();
            return;
        }
        AdManager._instance = this;
        this.initAds();
    }

    onDestroy() {
        if (AdManager._instance === this) {
            AdManager._instance = null;
        }
    }

    /**
     * 初始化广告
     */
    private initAds(): void {
        // 检查微信环境
        if (typeof wx === 'undefined') {
            console.log('Not in WeChat Mini Game environment, using mock ads');
            this.initMockAds();
            return;
        }

        try {
            // 初始化激励视频广告
            this.initRewardedVideoAd();

            // 初始化Banner广告
            this.initBannerAd();

            // 初始化插屏广告
            this.initInterstitialAd();
        } catch (e) {
            console.error('Failed to initialize ads:', e);
        }
    }

    /**
     * 初始化模拟广告（非微信环境）
     */
    private initMockAds(): void {
        this.isRewardedAdLoaded = true;
    }

    /**
     * 初始化激励视频广告
     */
    private initRewardedVideoAd(): void {
        if (!wx.createRewardedVideoAd) {
            console.warn('Rewarded video ad not supported');
            return;
        }

        this.rewardedVideoAd = wx.createRewardedVideoAd({
            adUnitId: 'adunit-xxxxxxxxxxxx', // 替换为实际广告位ID
        });

        this.rewardedVideoAd.onLoad(() => {
            this.isRewardedAdLoaded = true;
            console.log('Rewarded video ad loaded');
        });

        this.rewardedVideoAd.onError((err: any) => {
            this.isRewardedAdLoaded = false;
            console.error('Rewarded video ad error:', err);
        });

        this.rewardedVideoAd.onClose((res: any) => {
            const isEnded = res && res.isEnded;
            if (this.currentCallback && this.currentCallback.onClose) {
                this.currentCallback.onClose(isEnded);
            }
            this.currentCallback = null;

            // 重新预加载
            this.rewardedVideoAd.load();
        });
    }

    /**
     * 初始化Banner广告
     */
    private initBannerAd(): void {
        if (!wx.createBannerAd) {
            console.warn('Banner ad not supported');
            return;
        }

        const systemInfo = wx.getSystemInfoSync();
        const bannerWidth = 300;

        this.bannerAd = wx.createBannerAd({
            adUnitId: 'adunit-xxxxxxxxxxxx', // 替换为实际广告位ID
            style: {
                left: (systemInfo.windowWidth - bannerWidth) / 2,
                top: systemInfo.windowHeight - 100,
                width: bannerWidth,
            },
        });

        this.bannerAd.onResize((size: any) => {
            this.bannerAd.style.left = (systemInfo.windowWidth - size.width) / 2;
            this.bannerAd.style.top = systemInfo.windowHeight - size.height;
        });

        this.bannerAd.onError((err: any) => {
            console.error('Banner ad error:', err);
        });
    }

    /**
     * 初始化插屏广告
     */
    private initInterstitialAd(): void {
        if (!wx.createInterstitialAd) {
            console.warn('Interstitial ad not supported');
            return;
        }

        this.interstitialAd = wx.createInterstitialAd({
            adUnitId: 'adunit-xxxxxxxxxxxx', // 替换为实际广告位ID
        });

        this.interstitialAd.onError((err: any) => {
            console.error('Interstitial ad error:', err);
        });
    }

    /**
     * 展示激励视频广告
     */
    public showRewardedVideoAd(callback: AdCallback): Promise<boolean> {
        return new Promise((resolve) => {
            this.currentCallback = callback;

            // 非微信环境模拟
            if (typeof wx === 'undefined') {
                setTimeout(() => {
                    if (callback.onClose) {
                        callback.onClose(true); // 模拟看完广告
                    }
                    resolve(true);
                }, 500);
                return;
            }

            if (!this.rewardedVideoAd) {
                if (callback.onError) {
                    callback.onError({ errMsg: 'Ad not initialized' });
                }
                resolve(false);
                return;
            }

            this.rewardedVideoAd.show()
                .then(() => {
                    resolve(true);
                })
                .catch((err: any) => {
                    console.error('Failed to show rewarded video ad:', err);
                    // 尝试重新加载
                    this.rewardedVideoAd.load()
                        .then(() => this.rewardedVideoAd.show())
                        .then(() => resolve(true))
                        .catch(() => {
                            if (callback.onError) {
                                callback.onError(err);
                            }
                            resolve(false);
                        });
                });
        });
    }

    /**
     * 展示Banner广告
     */
    public showBannerAd(): boolean {
        if (typeof wx === 'undefined') {
            console.log('Mock: Banner ad shown');
            return true;
        }

        if (!this.bannerAd) {
            console.warn('Banner ad not initialized');
            return false;
        }

        this.bannerAd.show()
            .then(() => {
                console.log('Banner ad shown');
            })
            .catch((err: any) => {
                console.error('Failed to show banner ad:', err);
            });

        return true;
    }

    /**
     * 隐藏Banner广告
     */
    public hideBannerAd(): void {
        if (typeof wx === 'undefined') {
            return;
        }

        if (this.bannerAd) {
            this.bannerAd.hide();
        }
    }

    /**
     * 展示插屏广告
     */
    public showInterstitialAd(): Promise<boolean> {
        return new Promise((resolve) => {
            // 非微信环境模拟
            if (typeof wx === 'undefined') {
                console.log('Mock: Interstitial ad shown');
                resolve(true);
                return;
            }

            if (!this.interstitialAd) {
                resolve(false);
                return;
            }

            this.interstitialAd.show()
                .then(() => resolve(true))
                .catch((err: any) => {
                    console.error('Failed to show interstitial ad:', err);
                    resolve(false);
                });
        });
    }

    /**
     * 检查是否可以复活
     */
    public canRevive(): boolean {
        return this.reviveCount < this.MAX_REVIVE_COUNT && this.isRewardedAdLoaded;
    }

    /**
     * 使用复活
     */
    public useRevive(): void {
        this.reviveCount++;
    }

    /**
     * 重置复活次数（新关卡时调用）
     */
    public resetReviveCount(): void {
        this.reviveCount = 0;
    }

    /**
     * 检查激励视频广告是否可用
     */
    public isRewardedAdReady(): boolean {
        return this.isRewardedAdLoaded;
    }

    /**
     * 预加载激励视频广告
     */
    public preloadRewardedVideoAd(): void {
        if (typeof wx === 'undefined') {
            this.isRewardedAdLoaded = true;
            return;
        }

        if (this.rewardedVideoAd && !this.isRewardedAdLoaded) {
            this.rewardedVideoAd.load();
        }
    }
}