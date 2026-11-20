// 把学习馆新内容用到的图片和朗读素材拷进 public/。
//   OPENMOJI_DIR  OpenMoji 彩色 SVG 目录(npm pack openmoji 解开后的 package/color/svg)
//   AUDIO_SRC     预录朗读目录(gradient30/baobei-leyuan 的 audio/)
// 用法:
//   OPENMOJI_DIR=... AUDIO_SRC=... node --experimental-strip-types --experimental-specifier-resolution=node scripts/sync-pack-assets.ts
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGE_BANDS } from '../src/config/ageBands.ts'
import { emojiHex } from '../src/config/emoji.ts'
import { LEARNING_MODULES } from '../src/config/learningContent.ts'
import { collectPackEmoji } from '../src/config/learningPacks.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const emojiDir = process.env.OPENMOJI_DIR
const audioDir = process.env.AUDIO_SRC
if (!emojiDir || !audioDir) {
  console.error('需要设置 OPENMOJI_DIR 和 AUDIO_SRC。')
  process.exit(1)
}

const svgTarget = join(root, 'public/assets/openmoji')
const audioTarget = join(root, 'public/audio')
mkdirSync(svgTarget, { recursive: true })
mkdirSync(audioTarget, { recursive: true })

let svgCount = 0
const missingSvg: string[] = []
for (const emoji of collectPackEmoji()) {
  const hex = emojiHex(emoji)
  const candidates = [`${hex}.svg`, ...[...emoji].length > 0 ? [`${[...emoji].map((c) => c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')).join('-')}.svg`] : []]
  const found = candidates.find((name) => existsSync(join(emojiDir, name)))
  if (!found) {
    missingSvg.push(`${emoji} (${hex})`)
    continue
  }
  copyFileSync(join(emojiDir, found), join(svgTarget, `${hex}.svg`))
  svgCount += 1
}

const clips = new Set<string>()
for (const band of AGE_BANDS) {
  for (const module of Object.values(LEARNING_MODULES)) {
    if (!module.buildQuestions) continue
    for (const question of module.buildQuestions(band.id)) {
      question.audio?.forEach((key) => clips.add(key))
      question.successAudio?.forEach((key) => clips.add(key))
    }
  }
}
// 古诗朗读页逐行播放
const poemSource = readFileSync(join(root, 'src/config/packs/poems.ts'), 'utf8')
for (const match of poemSource.matchAll(/"index": (\d+)/g)) {
  for (let line = 0; line < 4; line += 1) clips.add(`poem_${match[1]}_${line}`)
}
// 字母卡片读字母名
for (let code = 65; code <= 90; code += 1) clips.add(`abc_${String.fromCharCode(code)}`)
for (let n = 0; n <= 20; n += 1) clips.add(`num_${n}`)

let audioCount = 0
const missingAudio: string[] = []
for (const key of [...clips].sort()) {
  const source = join(audioDir, `${key}.mp3`)
  if (!existsSync(source)) {
    missingAudio.push(key)
    continue
  }
  copyFileSync(source, join(audioTarget, `${key}.mp3`))
  audioCount += 1
}

console.log(`SVG ${svgCount} 个,朗读 ${audioCount} 个。`)
if (missingSvg.length) console.error('缺少 OpenMoji 图片:', missingSvg.join(', '))
if (missingAudio.length) console.error('缺少朗读文件:', missingAudio.join(', '))
if (missingSvg.length || missingAudio.length) process.exit(1)
