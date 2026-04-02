/**
 * 首页UI组件
 */

import { _decorator, Component, Node, Button } from 'cc';
import { GameManager } from '../managers/GameManager';

const { ccclass, property } = _decorator;

@ccclass('HomeUI')
export class HomeUI extends Component {
    @property(Button)
    startButton: Button | null = null;

    @property(Button)
    settingsButton: Button | null = null;

    @property(Node)
    settingsPanel: Node | null = null;

    start() {
        this.registerEvents();
    }

    private registerEvents(): void {
        this.startButton?.node.on(Button.EventType.CLICK, this.onStartClick, this);
        this.settingsButton?.node.on(Button.EventType.CLICK, this.onSettingsClick, this);
    }

    private onStartClick(): void {
        console.log('HomeUI: Start clicked');
        GameManager.instance?.startGame();
    }

    private onSettingsClick(): void {
        console.log('HomeUI: Settings clicked');
        if (this.settingsPanel) {
            this.settingsPanel.active = !this.settingsPanel.active;
        }
    }
}