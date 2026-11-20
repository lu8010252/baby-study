import Phaser from 'phaser'
import { bandAtLeast, getAgeBand, nextAgeBand } from '../config/ageBands'
import { getLearningModule, LEARNING_MODULE_ORDER, type LearningModuleId } from '../config/learningContent'
import { GameAction, inputManager } from '../input/InputManager'
import { CONTROL_PROFILES } from '../input/controlProfiles'
import { useGameStore } from '../store/gameStore'

const FONT = 'PingFang SC, Microsoft YaHei, sans-serif'

interface LearningCard {
  moduleId: LearningModuleId
  panel: Phaser.GameObjects.Rectangle
  outline: Phaser.GameObjects.Rectangle
}

type Focus = 'cards' | 'header'

// 学习馆:按年龄档显示可玩的内容。遥控器:方向键选卡,往上到顶栏可返回或切换年龄档。
export class LearningHubScene extends Phaser.Scene {
  private cards: LearningCard[] = []
  private columns = 3
  private selectedIndex = 0
  private focus: Focus = 'cards'
  private headerIndex = 0
  private backButton!: Phaser.GameObjects.Text
  private ageButton!: Phaser.GameObjects.Text
  private cleanupInput: (() => void) | null = null

  constructor() {
    super({ key: 'LearningHubScene' })
  }

  init(data: { selected?: number; focus?: Focus; headerIndex?: number }) {
    this.selectedIndex = data.selected ?? 0
    this.focus = data.focus ?? 'cards'
    this.headerIndex = data.headerIndex ?? 0
  }

  create() {
    inputManager.setControlProfile(CONTROL_PROFILES.navigation)
    const { width, height } = this.scale
    const band = useGameStore.getState().ageBand
    const modules = LEARNING_MODULE_ORDER.filter((id) => bandAtLeast(band, getLearningModule(id).minBand))
    this.cards = []
    this.cameras.main.setBackgroundColor('#FFF9EC')
    this.createBackground(width, height)

    this.backButton = this.add.text(72, 48, '返回地图', {
      fontSize: '17px', color: '#7A4A17', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#FFFFFF', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    this.backButton.on('pointerdown', () => this.returnToMap())

    this.ageButton = this.add.text(width - 118, 48, '', {
      fontSize: '17px', color: '#7A4A17', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#FFFFFF', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    this.ageButton.on('pointerdown', () => this.cycleBand())
    this.ageButton.setText(`年龄 ${getAgeBand(band).label} ▸`)

    this.add.text(width / 2, 60, '学习馆', {
      fontSize: '48px', color: '#7A4A17', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    this.add.text(width / 2, 105, `选一张学习卡 · ${getAgeBand(band).hint}`, {
      fontSize: '21px', color: '#8B6B48', fontFamily: FONT,
    }).setOrigin(0.5)

    const count = modules.length
    this.columns = count <= 3 ? Math.max(1, count) : count <= 6 ? 3 : count <= 8 ? 4 : 5
    const rows = Math.ceil(count / this.columns)
    const cardWidth = this.columns <= 3 ? 330 : this.columns === 4 ? 280 : 226
    const cardHeight = this.columns === 5 ? 196 : 204
    const gapX = cardWidth + 22
    const gapY = cardHeight + 26
    modules.forEach((moduleId, index) => {
      const column = index % this.columns
      const row = Math.floor(index / this.columns)
      const inRow = row === rows - 1 ? count - row * this.columns : this.columns
      const x = width / 2 + (column - (inRow - 1) / 2) * gapX
      const y = 400 + (row - (rows - 1) / 2) * gapY
      this.cards.push(this.createCard(x, y, moduleId, index, cardWidth, cardHeight))
    })
    this.selectedIndex = Math.min(this.selectedIndex, Math.max(0, this.cards.length - 1))

    this.add.text(width / 2, height - 22, '方向键选择 · 确认进入 · 往上可切换年龄档', {
      fontSize: '15px', color: '#A58B6B', fontFamily: FONT,
    }).setOrigin(0.5)

    this.cleanupInput = inputManager.onInput((action) => this.handleInput(action))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      inputManager.setControlProfile(null)
      this.cleanupInput?.()
      this.cleanupInput = null
    })
    this.updateFocus()
    this.cameras.main.fadeIn(220)
  }

  private createBackground(width: number, height: number) {
    const graphics = this.add.graphics()
    graphics.fillStyle(0xFFF9EC, 1)
    graphics.fillRect(0, 0, width, height)
    graphics.fillStyle(0xFFE6AE, 0.58)
    graphics.fillCircle(120, 180, 90)
    graphics.fillCircle(width - 110, 160, 100)
    graphics.fillStyle(0xE1F3C3, 0.72)
    graphics.fillEllipse(width / 2, height + 60, width * 1.2, 220)
  }

  private createCard(x: number, y: number, moduleId: LearningModuleId, index: number, cardWidth: number, cardHeight: number): LearningCard {
    const module = getLearningModule(moduleId)
    const compact = cardWidth < 260
    const panel = this.add.rectangle(x, y, cardWidth, cardHeight, 0xFFFFFF, 0.96)
      .setStrokeStyle(3, module.accentColor, 0.5)
      .setInteractive({ useHandCursor: true })
    const outline = this.add.rectangle(x, y, cardWidth + 12, cardHeight + 12, module.accentColor, 0)
      .setStrokeStyle(5, module.accentColor, 0)
    this.add.circle(x, y - cardHeight * 0.26, compact ? 27 : 31, module.accentColor, 1)
    this.add.text(x, y - cardHeight * 0.26, module.shortName, {
      fontSize: compact ? '22px' : '24px', color: '#FFFFFF', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    this.add.text(x, y + 2, module.name, {
      fontSize: compact ? '23px' : '25px', color: '#394E5B', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    this.add.text(x, y + 42, module.description, {
      fontSize: compact ? '14px' : '15px', color: '#6D7E87', fontFamily: FONT,
      wordWrap: { width: cardWidth - 40 }, align: 'center',
    }).setOrigin(0.5)
    const label = module.bankLabel ?? `每轮随机 ${module.sessionQuestions} 题 · 题库 ${module.questions.length}+`
    this.add.text(x, y + cardHeight / 2 - 24, label, {
      fontSize: '15px', color: module.accentHex, fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    panel.on('pointerdown', () => {
      this.focus = 'cards'
      this.updateSelection(index)
      this.startModule(moduleId)
    })
    return { moduleId, panel, outline }
  }

  private handleInput(action: GameAction) {
    if (action === GameAction.BACK) {
      this.returnToMap()
      return
    }
    if (this.focus === 'header') {
      if (action === GameAction.LEFT || action === GameAction.RIGHT) this.headerIndex = this.headerIndex === 0 ? 1 : 0
      else if (action === GameAction.DOWN) this.focus = 'cards'
      else if (action === GameAction.CONFIRM) {
        if (this.headerIndex === 0) this.returnToMap()
        else this.cycleBand()
        return
      }
      this.updateFocus()
      return
    }
    if (action === GameAction.CONFIRM) {
      this.startModule(this.cards[this.selectedIndex].moduleId)
      return
    }
    const last = this.cards.length - 1
    if (action === GameAction.LEFT) this.updateSelection(this.selectedIndex === 0 ? last : this.selectedIndex - 1)
    else if (action === GameAction.RIGHT) this.updateSelection(this.selectedIndex === last ? 0 : this.selectedIndex + 1)
    else if (action === GameAction.UP) {
      if (this.selectedIndex - this.columns >= 0) this.updateSelection(this.selectedIndex - this.columns)
      else {
        this.focus = 'header'
        this.updateFocus()
      }
    } else if (action === GameAction.DOWN) {
      if (this.selectedIndex + this.columns <= last) this.updateSelection(this.selectedIndex + this.columns)
      else if (this.selectedIndex < last && Math.floor(this.selectedIndex / this.columns) < Math.floor(last / this.columns)) this.updateSelection(last)
    }
  }

  private updateSelection(index: number) {
    this.selectedIndex = index
    this.updateFocus()
  }

  private updateFocus() {
    const cardsFocused = this.focus === 'cards'
    this.cards.forEach((card, cardIndex) => {
      const module = getLearningModule(card.moduleId)
      const selected = cardsFocused && cardIndex === this.selectedIndex
      card.panel.setScale(selected ? 1.025 : 1)
      card.outline.setAlpha(selected ? 1 : 0)
      card.outline.setStrokeStyle(5, module.accentColor, selected ? 1 : 0)
    })
    const headerFocused = this.focus === 'header'
    const styleButton = (button: Phaser.GameObjects.Text, active: boolean) => {
      button.setScale(active ? 1.1 : 1)
      button.setStyle({ backgroundColor: active ? '#FFD98A' : '#FFFFFF' })
    }
    styleButton(this.backButton, headerFocused && this.headerIndex === 0)
    styleButton(this.ageButton, headerFocused && this.headerIndex === 1)
  }

  private cycleBand() {
    const store = useGameStore.getState()
    store.setAgeBand(nextAgeBand(store.ageBand))
    this.scene.restart({ selected: 0, focus: 'header', headerIndex: 1 })
  }

  private startModule(moduleId: LearningModuleId) {
    const module = getLearningModule(moduleId)
    if (module.browse === 'poems') this.scene.start('PoemReaderScene')
    else if (module.browse) this.scene.start('CardBrowseScene', { kind: module.browse, moduleId })
    else this.scene.start('LearningQuestScene', { moduleId })
  }

  private returnToMap() {
    this.scene.start('AdventureMapScene')
  }
}
