import Phaser from 'phaser'
import { audioManager } from '../audio/AudioManager'
import { bandAtLeast } from '../config/ageBands'
import { emojiKey } from '../config/emoji'
import { getLearningModule } from '../config/learningContent'
import { POEM_EMOJI } from '../config/learningPacks'
import { POEMS, type Poem } from '../config/packs/poems'
import { GameAction, inputManager } from '../input/InputManager'
import { CONTROL_PROFILES } from '../input/controlProfiles'
import { useGameStore } from '../store/gameStore'

const FONT = 'PingFang SC, Microsoft YaHei, sans-serif'
const ACCENT = 0x7C5CBF

type Focus = 'poem' | 'quiz'

// 古诗朗读页:四行诗配拼音,逐句朗读并高亮。左右键换诗,确认键朗读/停止,下键选“去考一考”。
export class PoemReaderScene extends Phaser.Scene {
  private poems: Poem[] = []
  private index = 0
  private focus: Focus = 'poem'
  private cleanupInput: (() => void) | null = null
  private dynamic: Phaser.GameObjects.GameObject[] = []
  private lineBackgrounds: Phaser.GameObjects.Rectangle[] = []
  private quizButton!: Phaser.GameObjects.Text
  private pageText!: Phaser.GameObjects.Text
  private hintText!: Phaser.GameObjects.Text
  private playToken = 0
  private playing = false

  constructor() {
    super({ key: 'PoemReaderScene' })
  }

  init() {
    this.index = 0
    this.focus = 'poem'
    this.playing = false
  }

  create() {
    inputManager.setControlProfile(CONTROL_PROFILES.navigation)
    const { width, height } = this.scale
    const band = useGameStore.getState().ageBand
    this.poems = POEMS.slice(0, bandAtLeast(band, 'senior') ? 14 : bandAtLeast(band, 'preschool') ? 10 : 6)
    this.cameras.main.setBackgroundColor('#FFFFFF')
    const background = this.add.graphics()
    background.fillStyle(ACCENT, 0.1)
    background.fillCircle(110, 150, 120)
    background.fillCircle(width - 110, 600, 150)

    this.add.text(72, 42, '学习馆', {
      fontSize: '17px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#FFFFFF', padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.leave())
    this.add.text(width / 2, 40, `${getLearningModule('poem').name} · 听一听`, {
      fontSize: '31px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0.5)
    this.pageText = this.add.text(width / 2, 78, '', { fontSize: '18px', color: '#527485', fontFamily: FONT }).setOrigin(0.5)

    this.makeArrow(80, 360, '◀', -1)
    this.makeArrow(width - 80, 360, '▶', 1)

    this.hintText = this.add.text(width / 2, 574, '', { fontSize: '19px', color: '#6D7E87', fontFamily: FONT, align: 'center', wordWrap: { width: 900 } }).setOrigin(0.5)
    this.quizButton = this.add.text(width / 2, 648, '去考一考  ▶', {
      fontSize: '26px', color: '#FFFFFF', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#7C5CBF', padding: { x: 32, y: 12 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.startQuiz())
    this.add.text(width / 2, height - 14, '左右键换诗 · 确认键朗读 · 下键去考一考', {
      fontSize: '14px', color: '#8AA0AB', fontFamily: FONT,
    }).setOrigin(0.5)

    this.cleanupInput = inputManager.onInput((action) => this.handleInput(action))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.playToken += 1
      inputManager.setControlProfile(null)
      this.cleanupInput?.()
      this.cleanupInput = null
      audioManager.stop()
    })
    this.renderPoem()
    this.cameras.main.fadeIn(200)
  }

  private makeArrow(x: number, y: number, label: string, step: number) {
    this.add.text(x, y, label, {
      fontSize: '48px', color: '#8AA0AB', fontFamily: FONT, fontStyle: 'bold',
      backgroundColor: '#F2F7F9', padding: { x: 18, y: 16 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.flip(step))
  }

  private flip(step: number) {
    this.stopPlaying()
    this.index = (this.index + step + this.poems.length) % this.poems.length
    this.renderPoem()
  }

  private renderPoem() {
    this.dynamic.forEach((object) => object.destroy())
    this.dynamic = []
    this.lineBackgrounds = []
    const poem = this.poems[this.index]
    const { width } = this.scale
    this.pageText.setText(`${this.index + 1} / ${this.poems.length}`)

    this.dynamic.push(this.add.image(width / 2 - 330, 130, emojiKey(POEM_EMOJI[poem.index])).setDisplaySize(84, 84))
    this.dynamic.push(this.add.text(width / 2 - 250, 118, poem.title, {
      fontSize: '54px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
    }).setOrigin(0, 0.5))
    this.dynamic.push(this.add.text(width / 2 - 250, 166, `${poem.author}  ·  ${poem.pinyin}`, {
      fontSize: '21px', color: '#6D7E87', fontFamily: FONT,
    }).setOrigin(0, 0.5))

    poem.lines.forEach((line, row) => {
      const y = 262 + row * 74
      const rect = this.add.rectangle(width / 2, y, 760, 68, ACCENT, 0).setStrokeStyle(0, ACCENT)
      this.lineBackgrounds.push(rect)
      this.dynamic.push(rect)
      this.dynamic.push(this.add.text(width / 2, y - 18, line.pinyin, {
        fontSize: '19px', color: '#7C5CBF', fontFamily: 'Arial, sans-serif',
      }).setOrigin(0.5))
      this.dynamic.push(this.add.text(width / 2, y + 8, line.text, {
        fontSize: '36px', color: '#314B59', fontFamily: FONT, fontStyle: 'bold',
      }).setOrigin(0.5))
    })
    this.hintText.setText(poem.tip)
    this.updateFocus()
    this.dynamic.forEach((object) => {
      if (object instanceof Phaser.GameObjects.Rectangle) object.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.togglePlay())
    })
  }

  private highlight(row: number) {
    this.lineBackgrounds.forEach((rect, index) => {
      const active = index === row
      rect.setFillStyle(ACCENT, active ? 0.14 : 0)
      rect.setStrokeStyle(active ? 3 : 0, ACCENT, 1)
    })
  }

  private togglePlay() {
    if (this.playing) {
      this.stopPlaying()
      return
    }
    void this.playPoem()
  }

  private stopPlaying() {
    this.playToken += 1
    this.playing = false
    audioManager.stop()
    this.highlight(-1)
  }

  private async playPoem() {
    if (useGameStore.getState().isMuted) {
      this.hintText.setText('声音已关闭，可在探索地图右上角打开声音。')
      return
    }
    const poem = this.poems[this.index]
    const token = ++this.playToken
    this.playing = true
    for (let row = 0; row < poem.lines.length; row += 1) {
      if (token !== this.playToken || !this.scene.isActive()) return
      this.highlight(row)
      await audioManager.playClips([`poem_${poem.index}_${row}`], { text: poem.lines[row].text, language: 'zh-CN' })
      if (token !== this.playToken) return
      await new Promise<void>((resolve) => this.time.delayedCall(280, () => resolve()))
    }
    if (token === this.playToken) {
      this.playing = false
      this.highlight(-1)
    }
  }

  private updateFocus() {
    const active = this.focus === 'quiz'
    this.quizButton.setScale(active ? 1.08 : 1)
    this.quizButton.setStyle({ backgroundColor: active ? '#2F8751' : '#7C5CBF' })
  }

  private handleInput(action: GameAction) {
    if (action === GameAction.BACK) {
      this.leave()
      return
    }
    if (this.focus === 'quiz') {
      if (action === GameAction.CONFIRM) this.startQuiz()
      if (action === GameAction.UP) {
        this.focus = 'poem'
        this.updateFocus()
      }
      return
    }
    if (action === GameAction.LEFT) this.flip(-1)
    else if (action === GameAction.RIGHT) this.flip(1)
    else if (action === GameAction.CONFIRM) this.togglePlay()
    else if (action === GameAction.DOWN) {
      this.focus = 'quiz'
      this.updateFocus()
    }
  }

  private startQuiz() {
    this.scene.start('LearningQuestScene', { moduleId: 'poem' })
  }

  private leave() {
    this.scene.start('LearningHubScene')
  }
}
