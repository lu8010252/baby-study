import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { AGE_BANDS } from '../src/config/ageBands.ts'
import {
  getQuestionBank,
  isKnownImageKey,
  LEARNING_IMAGE_ASSETS,
  LEARNING_MODULE_ORDER,
  LEARNING_MODULES,
} from '../src/config/learningContent.ts'
import { POEMS } from '../src/config/packs/poems.ts'

const assetKeys = new Set(LEARNING_IMAGE_ASSETS.map((asset) => asset.key))
const publicFile = (path: string) => fileURLToPath(new URL(`../public/${path}`, import.meta.url))

for (const asset of LEARNING_IMAGE_ASSETS) {
  assert.ok(existsSync(publicFile(asset.path)), `Missing local learning asset: ${asset.path}`)
}

function checkQuestion(moduleName: string, question: ReturnType<typeof getQuestionBank>[number]) {
  assert.ok(isKnownImageKey(question.imageKey, assetKeys), `${question.id} references an unknown image key`)
  assert.equal(question.options.length, 3, `${question.id} must offer three child-friendly choices`)
  assert.equal(new Set(question.options).size, 3, `${question.id} choices must be unique`)
  assert.ok(question.options.includes(question.answer), `${question.id} must include the answer`)
  assert.ok(question.spokenText.trim().length > 0, `${question.id} needs optional speech text`)
  if (question.optionImages) {
    assert.equal(question.optionImages.length, 3, `${question.id} needs one image per choice`)
    for (const key of question.optionImages) assert.ok(isKnownImageKey(key, assetKeys), `${question.id} option image ${key} is unknown`)
  }
  for (const clip of [...(question.audio ?? []), ...(question.successAudio ?? [])]) {
    assert.ok(existsSync(publicFile(`audio/${clip}.mp3`)), `${moduleName}: ${question.id} references missing clip ${clip}`)
  }
  if (question.autoPlay) assert.ok(question.audio?.length || question.spokenText.trim(), `${question.id} autoPlay needs audio clips or speech text`)
}

for (const moduleId of LEARNING_MODULE_ORDER) {
  const module = LEARNING_MODULES[moduleId]
  for (const band of AGE_BANDS) {
    const questions = getQuestionBank(module, band.id)
    assert.ok(questions.length >= module.sessionQuestions, `${module.name} (${band.label}) needs enough questions for one session`)
    const ids = new Set<string>()
    for (const question of questions) {
      assert.ok(!ids.has(question.id), `${question.id} is duplicated in ${module.name}`)
      ids.add(question.id)
      checkQuestion(module.name, question)
    }
    if (!module.buildQuestions) break // 固定题库与年龄档无关
  }
}

for (const poem of POEMS) {
  assert.equal(poem.lines.length, 4, `${poem.title} must have four lines`)
  poem.lines.forEach((_, row) => assert.ok(existsSync(publicFile(`audio/poem_${poem.index}_${row}.mp3`)), `Missing clip for ${poem.title} line ${row}`))
}

console.log(`Learning content verification passed: ${LEARNING_MODULE_ORDER.length} modules, ${LEARNING_IMAGE_ASSETS.length} local images, ${POEMS.length} poems.`)
