import Phaser from 'phaser'
import { audioManager } from '../audio/AudioManager'
import { getLearningModule, type LearningModuleId } from '../config/learningContent'
import { LETTERS } from '../config/packs/letters'
import { PINYIN_KIND_LABEL } from '../config/packs/pinyin'
import { pinyinEntriesFor } from '../config/learningPacks'
import { GameAction, inputManager } from '../input/InputManager'
import { CONTROL_PROFILES } from '../input/controlProfiles'
import { useGameStore } from '../store/gameStore'

type GridKind = 'letters' | 'pinyin'

interface GridItem {
  key: string
  glyph: string
  /** 在网格上点到时只读这一个音(字母音 / 拼音呼读音),单词音留给点进去之后 */
  audio: string[]
  spoken: string
  language: 'zh-CN' | 'en-US'
}

interface GridSection {
  id: string
  label: string
  items: GridItem[]
}

interface TileView {
  item: GridItem
  box: Phaser.GameObjects.Rectangle
  text: Phaser.GameObjects.Text
  x: number
  y: number
}

type Zone = 'tabs' | 'grid' | 'actions'

const FONT = 'PingFang SC, Microsoft YaHei, sans-serif'
const VOWELS = ['A', 'E', 'I', 'O', 'U']
const COLUMNS = 10
const TILE_W = 108
const TILE_H = 76
const GAP = 12

// 字母和拼音用同一套分类:字母 = 元音 / 辅音,拼音 = 声母 / 韵母 / 整体认读。
// 字母全部放在一页(两个分类上下排),拼音分类多、数量大,每个分类一个标签页。
function buildSections(kind: GridKind, band: ReturnType<typeof useGameStore.getState>['ageBand']): { sections: GridSection[]; tabbed: boolean } {
  if (kind === 'letters') {
    const toItem = (entry: (typeof LETTERS)[number]): GridItem => ({
      key: entry.letter,
      glyph: `${entry.letter}${entry.letter.toLowerCase()}`,
      audio: [`abc_${entry.letter}`],
      spoken: entry.letter,
      language: 'en-US',
    })
    return {
      tabbed: false,
      sections: [
        { id: 'vowel', label: '元音字母', items: LETTERS.filter((entry) => VOWELS.includes(entry.letter)).map(toItem) },
        { id: 'consonant', label: '辅音字母', items: LETTERS.filter((entry) => !VOWELS.includes(entry.letter)).map(toItem) },
      ],
    }
  }
  const entries = pinyinEntriesFor(band)
  const sections: GridSection[] = []
  for (const pinyinKind of ['initial', 'final', 'whole'] as const) {
    const items = entries.filter((entry) => entry.kind === pinyinKind).map((entry): GridItem => ({
      key: entry.symbol,
      glyph: entry.symbol,
      audio: [],
      spoken: entry.say,
      language: 'zh-CN',
    }))
    if (items.length > 0) sections.push({ id: pinyinKind, label: PINYIN_KIND_LABEL[pinyinKind], items })
  }
  return { sections, tabbed: true }
}

// 字母 / 拼音网格页:一页看全,点一下只读字母(拼音)音,再点一下(或“看单词”)进卡片读单词。
// 遥控器:方向键移动并读音,确认进入单词卡,上键到标签,下键到底部按钮。
export class CategoryGridScene extends Phaser.Scene {
  private kind: GridKind = 'letters'
  private moduleId: LearningModuleId = 'abc'
  private sections: GridSection[] = []
  private tabbed = false
  private tab = 0
  private zone: Zone = 'grid'
  private actionIndex = 0
  private focusIndex = 0
  private heardKey: string | null = null
  private startKey: string | undefined
  private tiles: TileView[] = []
  private dynamic: Phaser.GameObjects.GameObject[] = []
  private tabButtons: Phaser.GameObjects.Text[] = []
  private enterButton!: Phaser.GameObjects.Text
  private quizButton!: Phaser.GameObjects.Text
  private cleanupInput: (() => void) | null = null

  constructor() {
    super({ key: 'CategoryGridScene' })
  }

  init(data: { kind?: GridKind; moduleId?: LearningModuleId; tab?: number; key?: string }) {
    this.kind = data.kind ?? 'letters'
    this.moduleId = data.moduleId ?? (this.kind === 'letters' ? 'abc' : 'pinyin-park')
    this.tab = data.tab ?? 0
    this.startKey = data.key
    this.zone = 'grid'
    this.actionIndex = 0
    this.focusIndex = 0
    this.heardKey = null
    // 场景可能被再次进入,上一次的标签按钮已经随场景销毁,必须清掉,否则 setStyle 会崩
    this.tabButtons = []
    this.dynamic = []
    this.tiles = []
  }

  create() {
    inputManager.setControlProfile(CONTROL_PROFILES.navigation)
    const { width } = this.scale
    const module = getLearningModule(this.moduleId)
    const built = buildSections(this.kind, useGameStore.getState().ageBand)
    this.sections = built.sections
    this.tabbed = built.tabbed
    this.tab = Math.min(Math.max(0, this.tab), this.sections.length - 1)

    // 从单词卡返回时,回到刚才看的那个字母;字母页不分标签,拼音则找到它所在的标签
    if (this.startKey) {
      const sectionIndex = this.sections.findIndex((section) => section.items.some((item) => item.key === this.startKey))
      if (sectionIndex >= 0 && this.tabbed) this.tab = sectionIndex
    }

    this.cameras.main.setBackgroundColor('#FFFFFF')
    const background = this.add.graphics()
    background.fillStyle(module.accentColor, 0.1)
    background.fillCircle(110, 150, 120)
    background.fillCircle(width - 110, 600, 150)

    this.add.text(72, 42, '学习馆', {
      fontSize: '17px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#FFFFFF', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.leave())
    this.add.text(width / 2, 40, `${module.name} · 认一认`, {
      fontSize: '31px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    this.add.text(width / 2, 78, '点一下听读音，再点一下看单词', {
      fontSize: '18px', color: '#527485', fontFamily: FONT,
    }).setOrigin(0.5)

    if (this.tabbed) this.createTabs()

    this.enterButton = this.add.text(width / 2 - 170, 650, '看单词  ▶', {
      fontSize: '26px', color: '#FFFFFF', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: module.accentHex, padding: { x: 30, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.openDetail())
    this.quizButton = this.add.text(width / 2 + 170, 650, '去考一考  ▶', {
      fontSize: '26px', color: '#FFFFFF', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#5A7A8A', padding: { x: 30, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.startQuiz())

    this.cleanupInput = inputManager.onInput((action) => this.handleInput(action))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      inputManager.setControlProfile(null)
      this.cleanupInput?.()
      this.cleanupInput = null
      audioManager.stop()
    })
    this.renderPage()
    this.cameras.main.fadeIn(200)
  }

  private createTabs() {
    const { width } = this.scale
    const count = this.sections.length
    const tabWidth = 190
    const startX = width / 2 - ((count - 1) * (tabWidth + 16)) / 2
    this.sections.forEach((section, index) => {
      const button = this.add.text(startX + index * (tabWidth + 16), 118, `${section.label}  ${section.items.length}`, {
        fontSize: '24px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
        backgroundColor: '#F2F7F9', padding: { x: 20, y: 10 }, fixedWidth: tabWidth, align: 'center',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.switchTab(index))
      this.tabButtons.push(button)
    })
  }

  private switchTab(index: number) {
    if (index === this.tab) return
    this.tab = index
    this.focusIndex = 0
    this.heardKey = null
    this.renderPage()
  }

  /** 当前页要画的分类:字母 = 全部(两段),拼音 = 当前标签。 */
  private visibleSections() {
    return this.tabbed ? [this.sections[this.tab]] : this.sections
  }

  private renderPage() {
    this.dynamic.forEach((object) => object.destroy())
    this.dynamic = []
    this.tiles = []
    const module = getLearningModule(this.moduleId)
    const { width } = this.scale
    const rowWidth = COLUMNS * TILE_W + (COLUMNS - 1) * GAP
    const left = (width - rowWidth) / 2
    let y = this.tabbed ? 168 : 112

    for (const section of this.visibleSections()) {
      if (!this.tabbed) {
        this.dynamic.push(this.add.text(left, y, `${section.label}  ${section.items.length} 个`, {
          fontSize: '22px', color: module.accentHex, fontFamily: FONT, fontStyle: 'bold',
        }).setOrigin(0, 0.5))
        y += 30
      }
      section.items.forEach((item, index) => {
        const column = index % COLUMNS
        const row = Math.floor(index / COLUMNS)
        const x = left + column * (TILE_W + GAP) + TILE_W / 2
        const tileY = y + row * (TILE_H + GAP) + TILE_H / 2
        const box = this.add.rectangle(x, tileY, TILE_W, TILE_H, 0xFFFFFF, 1)
          .setStrokeStyle(3, module.accentColor, 0.45)
          .setInteractive({ useHandCursor: true })
        const text = this.add.text(x, tileY, item.glyph, {
          fontSize: item.glyph.length > 2 ? '34px' : '42px', color: module.accentHex, fontFamily: 'Arial, sans-serif', fontStyle: 'bold',
        }).setOrigin(0.5)
        const tile: TileView = { item, box, text, x, y: tileY }
        box.on('pointerdown', () => this.tapTile(this.tiles.indexOf(tile)))
        this.tiles.push(tile)
        this.dynamic.push(box, text)
      })
      y += Math.ceil(section.items.length / COLUMNS) * (TILE_H + GAP) + 14
    }

    if (this.startKey) {
      const found = this.tiles.findIndex((tile) => tile.item.key === this.startKey)
      if (found >= 0) this.focusIndex = found
      this.startKey = undefined
    }
    this.focusIndex = Math.min(this.focusIndex, this.tiles.length - 1)
    this.updateFocus()
  }

  private updateFocus() {
    const module = getLearningModule(this.moduleId)
    this.tiles.forEach((tile, index) => {
      const active = index === this.focusIndex
      const lit = active && this.zone === 'grid'
      tile.box.setFillStyle(active ? 0xFFF1D6 : 0xFFFFFF, 1)
      tile.box.setStrokeStyle(active ? 5 : 3, module.accentColor, active ? 1 : 0.45)
      tile.box.setScale(lit ? 1.08 : 1)
      tile.text.setScale(lit ? 1.08 : 1)
    })
    this.tabButtons.forEach((button, index) => {
      const selected = index === this.tab
      const focused = this.zone === 'tabs' && selected
      button.setStyle({
        backgroundColor: selected ? module.accentHex : '#F2F7F9',
        color: selected ? '#FFFFFF' : '#314B59',
      })
      button.setScale(focused ? 1.08 : 1)
    })
    const selectedItem = this.tiles[this.focusIndex]?.item
    this.enterButton.setText(selectedItem ? `看单词  ${selectedItem.glyph}  ▶` : '看单词  ▶')
    this.enterButton.setScale(this.zone === 'actions' && this.actionIndex === 0 ? 1.08 : 1)
    this.quizButton.setScale(this.zone === 'actions' && this.actionIndex === 1 ? 1.08 : 1)
    this.enterButton.setStyle({ backgroundColor: this.zone === 'actions' && this.actionIndex === 0 ? '#2F8751' : module.accentHex })
    this.quizButton.setStyle({ backgroundColor: this.zone === 'actions' && this.actionIndex === 1 ? '#2F8751' : '#5A7A8A' })
  }

  /** 只读字母(拼音)音;单词音在详情卡里读。 */
  private playLetter(item: GridItem) {
    if (useGameStore.getState().isMuted) return
    this.heardKey = item.key
    if (item.audio.length === 0) {
      audioManager.speak(item.spoken, 0.75, 1, item.language)
      return
    }
    void audioManager.playClips(item.audio, { text: item.spoken, language: item.language })
  }

  private tapTile(index: number) {
    const tile = this.tiles[index]
    if (!tile) return
    this.zone = 'grid'
    this.focusIndex = index
    this.updateFocus()
    // 已经听过这个字母,再点一下就进去看单词
    if (this.heardKey === tile.item.key) this.openDetail()
    else this.playLetter(tile.item)
  }

  private openDetail() {
    const tile = this.tiles[this.focusIndex]
    if (!tile) return
    const keys = this.visibleSections().flatMap((section) => section.items.map((item) => item.key))
    this.scene.start('CardBrowseScene', {
      kind: this.kind,
      moduleId: this.moduleId,
      keys,
      startKey: tile.item.key,
      fromGrid: true,
      tab: this.tab,
    })
  }

  /** 在网格里朝上/下找最近的一格(按横坐标最接近)。 */
  private moveVertical(direction: -1 | 1): boolean {
    const current = this.tiles[this.focusIndex]
    if (!current) return false
    const rows = this.tiles
      .map((tile, index) => ({ tile, index }))
      .filter(({ tile }) => (direction < 0 ? tile.y < current.y - 1 : tile.y > current.y + 1))
    if (rows.length === 0) return false
    const nearestY = direction < 0 ? Math.max(...rows.map(({ tile }) => tile.y)) : Math.min(...rows.map(({ tile }) => tile.y))
    const candidates = rows.filter(({ tile }) => Math.abs(tile.y - nearestY) < 1)
    const best = candidates.reduce((a, b) => (Math.abs(a.tile.x - current.x) <= Math.abs(b.tile.x - current.x) ? a : b))
    this.focusIndex = best.index
    return true
  }

  private handleInput(action: GameAction) {
    if (action === GameAction.BACK) {
      this.leave()
      return
    }
    if (this.zone === 'tabs') {
      if (action === GameAction.LEFT) this.switchTab((this.tab - 1 + this.sections.length) % this.sections.length)
      else if (action === GameAction.RIGHT) this.switchTab((this.tab + 1) % this.sections.length)
      else if (action === GameAction.DOWN) this.zone = 'grid'
      this.updateFocus()
      return
    }
    if (this.zone === 'actions') {
      if (action === GameAction.LEFT) this.actionIndex = 0
      else if (action === GameAction.RIGHT) this.actionIndex = 1
      else if (action === GameAction.UP) this.zone = 'grid'
      else if (action === GameAction.CONFIRM) {
        if (this.actionIndex === 0) this.openDetail()
        else this.startQuiz()
        return
      }
      this.updateFocus()
      return
    }
    // grid
    if (action === GameAction.LEFT) {
      this.focusIndex = Math.max(0, this.focusIndex - 1)
      this.updateFocus()
      this.playLetter(this.tiles[this.focusIndex].item)
    } else if (action === GameAction.RIGHT) {
      this.focusIndex = Math.min(this.tiles.length - 1, this.focusIndex + 1)
      this.updateFocus()
      this.playLetter(this.tiles[this.focusIndex].item)
    } else if (action === GameAction.UP) {
      if (this.moveVertical(-1)) this.playLetter(this.tiles[this.focusIndex].item)
      else if (this.tabbed) this.zone = 'tabs'
      this.updateFocus()
    } else if (action === GameAction.DOWN) {
      if (this.moveVertical(1)) this.playLetter(this.tiles[this.focusIndex].item)
      else this.zone = 'actions'
      this.updateFocus()
    } else if (action === GameAction.CONFIRM) {
      const item = this.tiles[this.focusIndex]?.item
      if (!item) return
      // 方向键移动时已读过字母音,确认键就是“进去看单词”
      if (this.heardKey === item.key) this.openDetail()
      else this.playLetter(item)
    }
  }

  private startQuiz() {
    this.scene.start('LearningQuestScene', { moduleId: this.moduleId })
  }

  private leave() {
    this.scene.start('LearningHubScene')
  }
}
