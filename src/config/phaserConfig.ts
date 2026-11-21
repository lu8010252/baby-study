import Phaser from 'phaser'
import { BootScene } from '../scenes/BootScene'
import { AdventureMapScene } from '../scenes/AdventureMapScene'
import { MathGardenScene } from '../scenes/MathGardenScene'
import { ForestCompareScene } from '../scenes/ForestCompareScene'
import { SoundHarborScene } from '../scenes/SoundHarborScene'
import { RewardScene } from '../scenes/RewardScene'
import { CompanionScene } from '../scenes/CompanionScene'
import { CardBrowseScene } from '../scenes/CardBrowseScene'
import { CategoryGridScene } from '../scenes/CategoryGridScene'
import { LearningHubScene } from '../scenes/LearningHubScene'
import { PoemReaderScene } from '../scenes/PoemReaderScene'
import { LearningQuestScene } from '../scenes/LearningQuestScene'
import { RelaxationHubScene } from '../scenes/RelaxationHubScene'
import { ThunderFlightScene } from '../scenes/ThunderFlightScene'
import { TinyRaceScene } from '../scenes/TinyRaceScene'
import { RainbowBlocksScene } from '../scenes/RainbowBlocksScene'
import { WhackAMoleScene } from '../scenes/WhackAMoleScene'

export function createPhaserConfig(parent: string | HTMLElement): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#FFF8E1',
    transparent: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 720,
    },
    scene: [BootScene, AdventureMapScene, MathGardenScene, ForestCompareScene, SoundHarborScene, RewardScene, CompanionScene, LearningHubScene, CategoryGridScene, CardBrowseScene, PoemReaderScene, LearningQuestScene, RelaxationHubScene, ThunderFlightScene, WhackAMoleScene, RainbowBlocksScene, TinyRaceScene],
    input: {
      gamepad: true,
      keyboard: true,
      mouse: true,
      touch: true,
      activePointers: 2,
      windowEvents: true,
    },
    // 124 张 SVG 一起栅格化会把旧 WebView(Chrome 62)主线程堵死,限制同时加载的数量
    loader: {
      maxParallelDownloads: 4,
    },
    render: {
      pixelArt: false,
      antialias: true,
    },
  }
}