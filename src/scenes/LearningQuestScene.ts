import Phaser from 'phaser'
import { audioManager } from '../audio/AudioManager'
import { getLearningModule, getQuestionBank, type LearningModuleDefinition, type LearningModuleId, type LearningQuestion } from '../config/learningContent'
import { GameAction, inputManager } from '../input/InputManager'
import { CONTROL_PROFILES } from '../input/controlProfiles'
import { useGameStore } from '../store/gameStore'
import { reportRound } from '../sync/starHouse'
import { syncAudioSettings } from './GameHud'

export class LearningQuestScene extends Phaser.Scene {
  private moduleId: LearningModuleId = 'pinyin'
  private definition!: LearningModuleDefinition
  private questionOrder: LearningQuestion[] = []
  private questionIndex = 0
  private correctCount = 0
  private currentQuestion: LearningQuestion | null = null
  private optionButtons: Phaser.GameObjects.Container[] = []
  private selectedIndex = 0
  private cleanupInput: (() => void) | null = null
  private imageDisplay!: Phaser.GameObjects.Image
  private countImages: Phaser.GameObjects.Image[] = []
  private bigText!: Phaser.GameObjects.Text
  private attempts = 0
  private promptText!: Phaser.GameObjects.Text
  private progressText!: Phaser.GameObjects.Text
  private feedbackText!: Phaser.GameObjects.Text
  private answering = false
  private hintShown = false
  private sessionComplete = false
  private focus: 'options' | 'header' = 'options'
  private headerIndex = 1
  private backButton!: Phaser.GameObjects.Text
  private listenButton!: Phaser.GameObjects.Text

  constructor() {
    super({ key: 'LearningQuestScene' })
  }

  init(data: { moduleId?: LearningModuleId }) {
    this.moduleId = data.moduleId ?? 'pinyin'
  }

  create() {
    inputManager.setControlProfile(CONTROL_PROFILES.learningQuestion)
    const { width, height } = this.scale
    this.definition = getLearningModule(this.moduleId)
    this.cameras.main.setBackgroundColor('#FFFFFF')
    syncAudioSettings()
    this.createBackground(width, height)
    this.createBackButton()

    this.add.text(width / 2, 40, this.definition.name, {
      fontSize: '31px',
      color: '#314B59',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      fontStyle: 'bold',
    }).setOrigin(0.5)
    this.progressText = this.add.text(width / 2, 77, '', {
      fontSize: '17px',
      color: '#527485',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
    }).setOrigin(0.5)
    this.listenButton = this.add.text(width - 110, 42, '听一听', {
      fontSize: '17px',
      color: '#FFFFFF',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      fontStyle: 'bold',
      backgroundColor: this.definition.accentHex,
      padding: { x: 18, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    this.listenButton.on('pointerdown', () => this.playCurrentQuestion())
    this.add.text(width / 2, height - 22, '左右键选答案 · 确认作答 · 往上可选“听一听”重听题目', {
      fontSize: '15px', color: '#8AA0AB', fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
    }).setOrigin(0.5)

    this.imageDisplay = this.add.image(width / 2, 245, 'star')
      .setDisplaySize(156, 156)
    this.bigText = this.add.text(width / 2, 245, '', {
      fontSize: '84px',
      color: this.definition.accentHex,
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      fontStyle: 'bold',
      align: 'center',
    }).setOrigin(0.5).setVisible(false)
    this.promptText = this.add.text(width / 2, 395, '', {
      fontSize: '31px',
      color: '#314B59',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: 860 },
    }).setOrigin(0.5)
    this.feedbackText = this.add.text(width / 2, 458, '', {
      fontSize: '21px',
      color: '#8B5A25',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      align: 'center',
      wordWrap: { width: 840 },
    }).setOrigin(0.5).setAlpha(0)

    this.cleanupInput = inputManager.onInput((action) => this.handleInput(action))
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      inputManager.setControlProfile(null)
      this.cleanupInput?.()
      this.cleanupInput = null
      audioManager.stop()
    })
    this.resetSession()
    this.cameras.main.fadeIn(220)
  }

  private createBackground(width: number, height: number) {
    const graphics = this.add.graphics()
    graphics.fillStyle(0xFFFFFF, 1)
    graphics.fillRect(0, 0, width, height)
    graphics.fillStyle(this.definition.accentColor, 0.12)
    graphics.fillCircle(100, 150, 110)
    graphics.fillCircle(width - 100, 150, 110)
    graphics.fillStyle(0xF7FBFD, 1)
    graphics.fillRoundedRect(width / 2 - 230, 125, 460, 235, 34)
  }

  private createBackButton() {
    const button = this.backButton = this.add.text(72, 42, '学习馆', {
      fontSize: '17px',
      color: '#314B59',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      fontStyle: 'bold',
      backgroundColor: '#FFFFFF',
      padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    button.on('pointerdown', () => this.returnToHub())
  }

  private resetSession() {
    this.questionOrder = this.shuffle([...getQuestionBank(this.definition, useGameStore.getState().ageBand)])
    this.questionIndex = 0
    this.correctCount = 0
    this.attempts = 0
    this.sessionComplete = false
    this.nextQuestion()
  }

  private nextQuestion() {
    this.answering = false
    this.hintShown = false
    this.feedbackText.setAlpha(0)
    this.optionButtons.forEach((button) => button.destroy())
    this.optionButtons = []
    this.selectedIndex = 0
    this.focus = 'options'
    this.currentQuestion = this.shuffleOptions(this.questionOrder[this.questionIndex % this.questionOrder.length])
    this.questionIndex += 1
    this.renderVisual(this.currentQuestion)
    this.promptText.setText(this.currentQuestion.prompt)
    this.progressText.setText(`学习进度 ${this.correctCount}/${this.definition.sessionQuestions}`)

    const spacing = 250
    const startX = this.scale.width / 2 - spacing
    const withImages = Boolean(this.currentQuestion.optionImages)
    this.currentQuestion.options.forEach((option, index) => {
      const image = this.currentQuestion?.optionImages?.[index]
      this.optionButtons.push(this.createOptionButton(startX + index * spacing, withImages ? 560 : 565, option, index, image))
    })
    this.updateSelection(0)
    this.updateHeaderFocus()
    if (this.currentQuestion.autoPlay) {
      const requested = this.currentQuestion
      this.time.delayedCall(420, () => {
        if (this.scene.isActive() && this.currentQuestion === requested && !this.answering) this.playCurrentQuestion(true)
      })
    }
  }

  // 一道题的主图:单张图、数数用的一排图,或者一行大字(算式 / 要找的名字)。
  private renderVisual(question: LearningQuestion) {
    this.countImages.forEach((image) => image.destroy())
    this.countImages = []
    const centerX = this.scale.width / 2
    if (question.text) {
      this.imageDisplay.setVisible(false)
      this.bigText.setText(question.text).setFontSize(question.text.length > 6 ? 68 : 84).setVisible(true)
      return
    }
    this.bigText.setVisible(false)
    if (question.visualImages && question.visualImages.length > 0) {
      this.imageDisplay.setVisible(false)
      const items = question.visualImages
      const slots = items.length + (question.visualTail ? 1 : 0)
      const size = Math.min(96, 424 / slots - 8)
      const gap = size + 8
      items.forEach((key, index) => {
        const x = centerX + (index - (slots - 1) / 2) * gap
        this.countImages.push(this.add.image(x, 245, key).setDisplaySize(size, size))
      })
      if (question.visualTail) {
        const x = centerX + (slots - 1 - (slots - 1) / 2) * gap
        const tail = this.add.text(x, 245, question.visualTail, {
          fontSize: `${Math.round(size * 0.9)}px`, color: this.definition.accentHex,
          fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif', fontStyle: 'bold',
        }).setOrigin(0.5)
        this.countImages.push(tail as unknown as Phaser.GameObjects.Image)
      }
      return
    }
    if (question.count && question.count > 1) {
      this.imageDisplay.setVisible(false)
      const total = question.count
      const columns = total <= 5 ? total : total <= 10 ? 5 : total <= 14 ? 7 : 7
      const rows = Math.ceil(total / columns)
      const size = Math.min(76, 400 / columns, 196 / rows)
      const gapX = Math.min(size + 10, 420 / columns)
      const gapY = Math.min(size + 8, 200 / rows)
      for (let index = 0; index < total; index += 1) {
        const column = index % columns
        const row = Math.floor(index / columns)
        const inRow = row === rows - 1 ? total - row * columns : columns
        const x = centerX + (column - (inRow - 1) / 2) * gapX
        const y = 245 + (row - (rows - 1) / 2) * gapY
        this.countImages.push(this.add.image(x, y, question.imageKey).setDisplaySize(size, size))
      }
      return
    }
    this.imageDisplay.setTexture(question.imageKey).setDisplaySize(156, 156).setVisible(true)
  }

  private createOptionButton(x: number, y: number, label: string, index: number, imageKey?: string) {
    const tall = Boolean(imageKey)
    const background = this.add.rectangle(0, 0, tall ? 220 : 210, tall ? 168 : 74, 0xFFFFFF, 0.96)
      .setStrokeStyle(3, this.definition.accentColor, 0.46)
      .setInteractive({ useHandCursor: true })
    const text = this.add.text(0, tall ? 62 : 0, label, {
      fontSize: tall ? '24px' : label.length > 14 ? '20px' : '27px',
      color: '#314B59',
      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
      fontStyle: 'bold',
      align: 'center',
      wordWrap: { width: 180 },
    }).setOrigin(0.5)
    const parts: Phaser.GameObjects.GameObject[] = [background, text]
    if (imageKey) parts.splice(1, 0, this.add.image(0, -20, imageKey).setDisplaySize(96, 96))
    const button = this.add.container(x, y, parts)
    background.on('pointerdown', () => {
      this.updateSelection(index)
      this.checkAnswer()
    })
    return button
  }

  private handleInput(action: GameAction) {
    if (action === GameAction.BACK) {
      this.returnToHub()
      return
    }
    if (this.sessionComplete) {
      if (action === GameAction.CONFIRM) this.resetSession()
      return
    }
    if (this.focus === 'header') {
      if (action === GameAction.LEFT || action === GameAction.RIGHT) this.headerIndex = this.headerIndex === 0 ? 1 : 0
      else if (action === GameAction.DOWN) this.focus = 'options'
      else if (action === GameAction.CONFIRM) {
        if (this.headerIndex === 0) this.returnToHub()
        else this.playCurrentQuestion()
        return
      }
      this.updateSelection(this.selectedIndex)
      this.updateHeaderFocus()
      return
    }
    if (this.answering) return
    if (action === GameAction.UP) {
      // 遥控器往上:从选项移到顶栏的“听一听”(再按左键可选“学习馆”)
      this.focus = 'header'
      this.headerIndex = 1
      this.updateSelection(this.selectedIndex)
      this.updateHeaderFocus()
      return
    }
    if (action === GameAction.LEFT) {
      this.updateSelection(Math.max(0, this.selectedIndex - 1))
    }
    if (action === GameAction.RIGHT) {
      this.updateSelection(Math.min(this.optionButtons.length - 1, this.selectedIndex + 1))
    }
    if (action === GameAction.CONFIRM) this.checkAnswer()
    const optionActions = [GameAction.OPTION_1, GameAction.OPTION_2, GameAction.OPTION_3]
    const optionIndex = optionActions.indexOf(action as typeof optionActions[number])
    if (optionIndex >= 0 && optionIndex < this.optionButtons.length) {
      this.updateSelection(optionIndex)
      this.checkAnswer()
    }
  }

  private updateSelection(index: number) {
    this.selectedIndex = index
    this.optionButtons.forEach((button, buttonIndex) => {
      const background = button.getAt(0) as Phaser.GameObjects.Rectangle
      const selected = this.focus === 'options' && buttonIndex === index
      background.setStrokeStyle(3, selected ? this.definition.accentColor : 0xB4C9D2)
      button.setScale(selected ? 1.06 : 1)
    })
  }

  private updateHeaderFocus() {
    const active = this.focus === 'header'
    const style = (button: Phaser.GameObjects.Text, on: boolean, base: string) => {
      button.setScale(on ? 1.12 : 1)
      button.setStyle({ backgroundColor: on ? '#FFD98A' : base, color: on ? '#7A4A17' : base === '#FFFFFF' ? '#314B59' : '#FFFFFF' })
    }
    style(this.backButton, active && this.headerIndex === 0, '#FFFFFF')
    style(this.listenButton, active && this.headerIndex === 1, this.definition.accentHex)
  }

  private checkAnswer() {
    if (!this.currentQuestion || this.answering) return
    this.answering = true
    this.attempts += 1
    const selected = this.currentQuestion.options[this.selectedIndex]
    const correct = selected === this.currentQuestion.answer
    const selectedButton = this.optionButtons[this.selectedIndex]
    const selectedBackground = selectedButton.getAt(0) as Phaser.GameObjects.Rectangle
    if (correct) {
      selectedBackground.setFillStyle(0xDCF4DE, 1).setStrokeStyle(3, 0x2F8751)
      this.correctCount += 1
      this.feedbackText.setText('答对啦，继续收集知识星芽！').setColor('#2F8751').setAlpha(1)
      this.showStars(selectedButton.x, selectedButton.y)
      this.playSuccessAudio(this.currentQuestion)
      this.time.delayedCall(this.currentQuestion.successAudio ? 1500 : 780, () => {
        if (!this.scene.isActive()) return
        if (this.correctCount >= this.definition.sessionQuestions) {
          this.showCompletion()
        } else {
          this.nextQuestion()
        }
      })
      return
    }

    selectedBackground.setFillStyle(0xFFE8E3, 1).setStrokeStyle(3, 0xCF624F)
    if (!this.hintShown) {
      this.hintShown = true
      this.feedbackText.setText(this.currentQuestion.clue).setColor('#8B5A25').setAlpha(1)
      this.time.delayedCall(850, () => {
        if (!this.scene.isActive()) return
        selectedBackground.setFillStyle(0xFFFFFF, 0.96).setStrokeStyle(3, this.definition.accentColor, 0.46)
        this.feedbackText.setAlpha(0)
        this.answering = false
      })
      return
    }

    const correctIndex = this.currentQuestion.options.indexOf(this.currentQuestion.answer)
    const correctButton = this.optionButtons[correctIndex]
    const correctBackground = correctButton.getAt(0) as Phaser.GameObjects.Rectangle
    correctBackground.setFillStyle(0xDCF4DE, 1).setStrokeStyle(3, 0x2F8751)
    this.feedbackText.setText(`答案是：${this.currentQuestion.answer}`).setColor('#8B5A25').setAlpha(1)
    this.time.delayedCall(1100, () => {
      if (this.scene.isActive()) this.nextQuestion()
    })
  }

  private playCurrentQuestion(automatic = false) {
    if (!this.currentQuestion) return
    if (useGameStore.getState().isMuted) {
      if (!automatic) this.feedbackText.setText('声音已关闭，可在探索地图右上角打开声音。').setColor('#8B5A25').setAlpha(1)
      return
    }
    const { audio, spokenText, language } = this.currentQuestion
    if (audio && audio.length > 0) {
      audioManager.playClips(audio, { text: spokenText, language })
      return
    }
    audioManager.speak(spokenText, 0.8, 1, language)
  }

  private playSuccessAudio(question: LearningQuestion) {
    if (useGameStore.getState().isMuted) return
    if (question.successAudio && question.successAudio.length > 0) {
      audioManager.playClips(question.successAudio)
    }
  }

  private showCompletion() {
    this.sessionComplete = true
    this.optionButtons.forEach((button) => button.destroy())
    this.optionButtons = []
    this.progressText.setText(`本轮完成 ${this.definition.sessionQuestions}/${this.definition.sessionQuestions}`)
    this.promptText.setText('知识星芽收集完成！')
    this.feedbackText.setText('按 Enter 再来一轮，或按 Esc 返回学习馆。').setColor('#2F8751').setAlpha(1)
    useGameStore.getState().addStars(2)
    reportRound({
      moduleName: this.definition.name.slice(0, 10),
      correct: this.correctCount,
      attempts: this.attempts,
    })
  }

  private showStars(x: number, y: number) {
    const particles = this.add.particles(x, y, 'star', {
      speed: { min: 90, max: 220 },
      angle: { min: 0, max: 360 },
      scale: { start: 0.65, end: 0 },
      lifespan: 650,
      quantity: 10,
      emitting: false,
      tint: [0xFFD740, this.definition.accentColor],
    })
    particles.explode()
    this.time.delayedCall(760, () => particles.destroy())
  }

  private returnToHub() {
    this.scene.start('LearningHubScene')
  }

  // 每次出题都重新打乱选项位置，避免正确答案总在固定位置被孩子记住
  private shuffleOptions(question: LearningQuestion): LearningQuestion {
    const order = this.shuffle(question.options.map((_, index) => index))
    const correct = order.indexOf(question.options.indexOf(question.answer))
    const labelled = question.options.every((option) => /^[①②③④]$/.test(option))
    const options = labelled ? question.options : order.map((index) => question.options[index])
    return {
      ...question,
      options,
      answer: labelled ? question.options[correct] : question.answer,
      optionImages: question.optionImages ? order.map((index) => question.optionImages![index]) : undefined,
    }
  }

  private shuffle<T>(values: T[]) {
    for (let index = values.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[values[index], values[swapIndex]] = [values[swapIndex], values[index]]
    }
    return values
  }
}