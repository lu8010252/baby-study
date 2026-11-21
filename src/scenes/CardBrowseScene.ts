import Phaser from 'phaser'
import { audioManager } from '../audio/AudioManager'
import { bandAtLeast, type AgeBandId } from '../config/ageBands'
import { emojiKey } from '../config/emoji'
import { getLearningModule, type LearningModuleId } from '../config/learningContent'
import { LETTERS } from '../config/packs/letters'
import { PINYIN_KIND_LABEL } from '../config/packs/pinyin'
import { pinyinEntriesFor } from '../config/learningPacks'
import { GameAction, inputManager } from '../input/InputManager'
import { CONTROL_PROFILES } from '../input/controlProfiles'
import { useGameStore } from '../store/gameStore'

export type BrowseKind = 'letters' | 'numbers' | 'pinyin'

interface BrowseCard {
  key: string
  glyph: string
  title: string
  subtitle: string
  imageKey: string
  count?: number
  audio: string[]
  fallbackText: string
  language: 'zh-CN' | 'en-US'
}

const NUMERALS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十']
const COUNT_ICONS = ['🍎', '🐟', '⭐', '🎈', '🚗', '🍓']
const FONT = 'PingFang SC, Microsoft YaHei, sans-serif'

function buildCards(kind: BrowseKind, band: AgeBandId): BrowseCard[] {
  if (kind === 'pinyin') {
    return pinyinEntriesFor(band).map((entry) => ({
      key: entry.symbol,
      glyph: entry.symbol,
      title: `${PINYIN_KIND_LABEL[entry.kind]} · ${entry.word}  ${entry.wordPinyin}`,
      subtitle: entry.tip,
      imageKey: emojiKey(entry.emoji),
      audio: [],
      fallbackText: `${entry.say}。${entry.word}`,
      language: 'zh-CN' as const,
    }))
  }
  if (kind === 'letters') {
    return LETTERS.map((entry) => ({
      key: entry.letter,
      glyph: `${entry.letter}${entry.letter.toLowerCase()}`,
      title: `${entry.word}  ${entry.cn}`,
      subtitle: entry.shape,
      imageKey: emojiKey(entry.emoji),
      audio: [`letter_${entry.letter}`],
      fallbackText: `${entry.letter}. ${entry.letter} is for ${entry.word}.`,
      language: 'en-US' as const,
    }))
  }
  const max = bandAtLeast(band, 'senior') ? 20 : bandAtLeast(band, 'preschool') ? 10 : 5
  return Array.from({ length: max }, (_, index) => {
    const n = index + 1
    return {
      key: String(n),
      glyph: String(n),
      title: `${NUMERALS[n]}`,
      subtitle: `数一数，一共 ${n} 个`,
      imageKey: emojiKey(COUNT_ICONS[n % COUNT_ICONS.length]),
      count: n,
      audio: [`num_${n}`],
      fallbackText: String(n),
      language: 'zh-CN' as const,
    }
  })
}

type Focus = 'card' | 'quiz'

// 学习页:字母/拼音先在网格页(CategoryGridScene)分类点读字母音,点进来是单词卡(读单词音);数字直接翻页。
// 遥控器:左右翻页,确认重听,下键选“去考一考”。
export class CardBrowseScene extends Phaser.Scene {
  private kind: BrowseKind = 'letters'
  private moduleId: LearningModuleId = 'abc'
  private cards: BrowseCard[] = []
  private index = 0
  private focus: Focus = 'card'
  private fromGrid = false
  private gridTab = 0
  private cleanupInput: (() => void) | null = null
  private dynamic: Phaser.GameObjects.GameObject[] = []
  private quizButton!: Phaser.GameObjects.Text
  private pageText!: Phaser.GameObjects.Text

  constructor() {
    super({ key: 'CardBrowseScene' })
  }

  private keys: string[] | undefined
  private startKey: string | undefined

  init(data: { kind?: BrowseKind; moduleId?: LearningModuleId; keys?: string[]; startKey?: string; fromGrid?: boolean; tab?: number }) {
    this.kind = data.kind ?? 'letters'
    this.moduleId = data.moduleId ?? (this.kind === 'letters' ? 'abc' : 'number')
    this.keys = data.keys
    this.startKey = data.startKey
    this.fromGrid = data.fromGrid ?? false
    this.gridTab = data.tab ?? 0
    this.index = 0
    this.focus = 'card'
  }

  create() {
    inputManager.setControlProfile(CONTROL_PROFILES.navigation)
    const { width } = this.scale
    const module = getLearningModule(this.moduleId)
    this.cards = buildCards(this.kind, useGameStore.getState().ageBand)
    if (this.keys) {
      const byKey = new Map(this.cards.map((card) => [card.key, card]))
      const ordered = this.keys.map((key) => byKey.get(key)).filter((card): card is BrowseCard => Boolean(card))
      if (ordered.length > 0) this.cards = ordered
    }
    if (this.startKey) this.index = Math.max(0, this.cards.findIndex((card) => card.key === this.startKey))
    this.cameras.main.setBackgroundColor('#FFFFFF')
    const background = this.add.graphics()
    background.fillStyle(module.accentColor, 0.1)
    background.fillCircle(110, 150, 120)
    background.fillCircle(width - 110, 600, 150)

    this.add.text(72, 42, this.fromGrid ? '◀ 返回' : '学习馆', {
      fontSize: '17px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#FFFFFF', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.leave())
    this.add.text(width / 2, 40, `${module.name} · 认一认`, {
      fontSize: '31px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    this.pageText = this.add.text(width / 2, 78, '', { fontSize: '18px', color: '#527485', fontFamily: FONT }).setOrigin(0.5)

    this.add.rectangle(width / 2, 345, 880, 400, 0xFFFFFF, 1).setStrokeStyle(4, module.accentColor, 0.5)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.playCurrent())

    this.makeArrow(150, 345, '◀', -1)
    this.makeArrow(width - 150, 345, '▶', 1)

    this.quizButton = this.add.text(width / 2, 626, '去考一考  ▶', {
      fontSize: '28px', color: '#FFFFFF', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: module.accentHex, padding: { x: 36, y: 16 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.startQuiz())

    this.cleanupInput = inputManager.onInput((action) => this.handleInput(action))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      inputManager.setControlProfile(null)
      this.cleanupInput?.()
      this.cleanupInput = null
      audioManager.stop()
    })
    this.renderCard(true)
    this.cameras.main.fadeIn(200)
  }

  private makeArrow(x: number, y: number, label: string, step: number) {
    this.add.text(x, y, label, {
      fontSize: '54px', color: '#8AA0AB', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#F2F7F9', padding: { x: 20, y: 18 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.flip(step))
  }

  private flip(step: number) {
    this.index = (this.index + step + this.cards.length) % this.cards.length
    this.renderCard(true)
  }

  private renderCard(play: boolean) {
    this.dynamic.forEach((object) => object.destroy())
    this.dynamic = []
    const module = getLearningModule(this.moduleId)
    const card = this.cards[this.index]
    const { width } = this.scale
    this.pageText.setText(`${this.index + 1} / ${this.cards.length}`)

    this.dynamic.push(this.add.text(width / 2 - 215, 320, card.glyph, {
      fontSize: card.glyph.length > 3 ? '130px' : card.glyph.length > 1 ? '170px' : '230px', color: module.accentHex, fontFamily: 'Arial, sans-serif', fontStyle: 'bold',
    }).setOrigin(0.5))
    if (card.count && card.count > 1) {
      const total = card.count
      const columns = total <= 5 ? total : total <= 10 ? 5 : 7
      const rows = Math.ceil(total / columns)
      const size = Math.min(92, 330 / columns, 250 / rows)
      for (let item = 0; item < total; item += 1) {
        const column = item % columns
        const row = Math.floor(item / columns)
        const inRow = row === rows - 1 ? total - row * columns : columns
        const x = width / 2 + 215 + (column - (inRow - 1) / 2) * (size + 8)
        const y = 310 + (row - (rows - 1) / 2) * (size + 8)
        this.dynamic.push(this.add.image(x, y, card.imageKey).setDisplaySize(size, size))
      }
    } else {
      this.dynamic.push(this.add.image(width / 2 + 215, 300, card.imageKey).setDisplaySize(230, 230))
    }
    this.dynamic.push(this.add.text(width / 2, 478, card.title, {
      fontSize: '42px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5))
    this.dynamic.push(this.add.text(width / 2, 528, card.subtitle, {
      fontSize: '22px', color: '#6D7E87', fontFamily: FONT,
    }).setOrigin(0.5))
    this.updateFocus()
    if (play) this.time.delayedCall(260, () => this.playCurrent())
  }

  private updateFocus() {
    const module = getLearningModule(this.moduleId)
    const active = this.focus === 'quiz'
    this.quizButton.setScale(active ? 1.08 : 1)
    this.quizButton.setStyle({ backgroundColor: active ? '#2F8751' : module.accentHex })
  }

  private playCurrent() {
    if (useGameStore.getState().isMuted) return
    const card = this.cards[this.index]
    if (card.audio.length === 0) {
      audioManager.speak(card.fallbackText, 0.75, 1, card.language)
      return
    }
    void audioManager.playClips(card.audio, { text: card.fallbackText, language: card.language })
  }

  private handleInput(action: GameAction) {
    if (action === GameAction.BACK) {
      this.leave()
      return
    }
    if (this.focus === 'quiz') {
      if (action === GameAction.CONFIRM) this.startQuiz()
      if (action === GameAction.UP) {
        this.focus = 'card'
        this.updateFocus()
      }
      return
    }
    if (action === GameAction.LEFT) this.flip(-1)
    else if (action === GameAction.RIGHT) this.flip(1)
    else if (action === GameAction.CONFIRM) this.playCurrent()
    else if (action === GameAction.DOWN) {
      this.focus = 'quiz'
      this.updateFocus()
    }
  }

  private startQuiz() {
    this.scene.start('LearningQuestScene', { moduleId: this.moduleId })
  }

  private leave() {
    if (this.fromGrid) {
      this.scene.start('CategoryGridScene', { kind: this.kind, moduleId: this.moduleId, tab: this.gridTab, key: this.cards[this.index]?.key })
      return
    }
    this.scene.start('LearningHubScene')
  }
}

