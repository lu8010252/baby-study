// 学习馆新增内容包:字母、数字、古诗、常识认物、形状颜色。
// 内容整合自 Yui6912/baby-learning-park 与 gradient30/baobei-leyuan,题目每轮现场生成。
import { bandAtLeast, type AgeBandId } from './ageBands.ts'
import { emojiKey } from './emoji.ts'
import { COMMON_ITEMS, type CommonGroup, type CommonItem } from './packs/common.ts'
import { ENGLISH_NAMES, HANZI_EXTRA, POETRY_EXTRA } from './packs/extras.ts'
import { LETTERS } from './packs/letters.ts'
import { PINYIN_ENTRIES, type PinyinEntry } from './packs/pinyin.ts'
import { POEMS } from './packs/poems.ts'
import { COLORS, SHAPES, shapeKey } from './shapes.ts'
import type { LearningQuestion } from './learningContent.ts'

export const POEM_EMOJI: Record<number, string> = {
  0: '🦢', 1: '🌕', 2: '🌾', 3: '🌸', 4: '🌄', 5: '🌿', 6: '🎨',
  7: '🛶', 8: '🌬️', 9: '🌲', 10: '❄️', 11: '🏔️', 12: '🐤', 13: '🪷',
}

const COUNT_ICONS = ['🍎', '🐟', '⭐', '🎈', '🚗', '🍓']

// 逻辑题用到的图案(整合自 Yui6912/baby-learning-park 的逻辑挑战)
const LOGIC_SETS = {
  animals: ['🐶', '🐱', '🐰', '🐼', '🦊', '🐯', '🦁', '🐸', '🐵', '🐨'],
  fruits: ['🍎', '🍌', '🍇', '🍉', '🍓', '🍊', '🍑', '🍐', '🥝', '🍒'],
  shapes: ['🔴', '🔵', '🟡', '🟢', '🟣', '🟠'],
  signs: ['⭐', '❤️', '🌙', '☀️', '❄️', '🌈'],
}
const SORT_GROUPS = [
  { name: '最大', list: ['🐜', '🐔', '🐶', '🐘'], answer: '🐘' },
  { name: '最大', list: ['🍓', '🍎', '🍐', '🍉'], answer: '🍉' },
  { name: '最小', list: ['🐘', '🐶', '🐔', '🐜'], answer: '🐜' },
  { name: '最小', list: ['🍉', '🍐', '🍎', '🍓'], answer: '🍓' },
  { name: '最长', list: ['🐍', '🐈', '🐇', '🐁'], answer: '🐍' },
  { name: '最高', list: ['🌱', '🌿', '🌳', '🌵'], answer: '🌳' },
]
const LISTEN_ICON = '🎧'

// 所有用到的 emoji,启动时据此加载 OpenMoji 图片。
export function collectPackEmoji(): string[] {
  const all = new Set<string>([LISTEN_ICON, ...COUNT_ICONS, ...Object.values(POEM_EMOJI)])
  Object.values(LOGIC_SETS).flat().forEach((emoji) => all.add(emoji))
  SORT_GROUPS.forEach((group) => group.list.forEach((emoji) => all.add(emoji)))
  LETTERS.forEach((letter) => all.add(letter.emoji))
  COMMON_ITEMS.forEach((item) => all.add(item.emoji))
  PINYIN_ENTRIES.forEach((entry) => all.add(entry.emoji))
  HANZI_EXTRA.forEach((seed) => all.add(seed.emoji))
  POETRY_EXTRA.forEach((seed) => all.add(seed.emoji))
  return [...all]
}

function shuffle<T>(values: T[]): T[] {
  const copy = [...values]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    ;[copy[index], copy[swap]] = [copy[swap], copy[index]]
  }
  return copy
}

// 答案 + 若干个不重复的干扰项,整体打乱。
function choices<T>(answer: T, pool: T[], same: (a: T, b: T) => boolean, count = 3): T[] {
  const distractors = shuffle(pool.filter((item) => !same(item, answer))).slice(0, count - 1)
  return shuffle([answer, ...distractors])
}

const eq = <T,>(a: T, b: T) => a === b

function question(partial: Omit<LearningQuestion, 'language'> & { language?: LearningQuestion['language'] }): LearningQuestion {
  return { language: 'zh-CN', ...partial }
}

// ---------- 字母 ----------
export function buildAbcQuestions(_band: AgeBandId): LearningQuestion[] {
  const letters = LETTERS.map((entry) => entry.letter)
  return LETTERS.flatMap((entry) => [
    question({
      id: `abc-img-${entry.letter}`,
      imageKey: emojiKey(entry.emoji),
      prompt: `${entry.cn}（${entry.word}）开头的字母是哪个？`,
      clue: `${entry.word} 的第一个字母是 ${entry.letter}。`,
      answer: entry.letter,
      options: choices(entry.letter, letters, eq),
      spokenText: `${entry.cn}，${entry.word}，开头的字母是哪个？`,
      successAudio: [`letter_${entry.letter}`],
    }),
    question({
      id: `abc-ear-${entry.letter}`,
      imageKey: emojiKey(LISTEN_ICON),
      prompt: '听一听，这是哪个字母？',
      clue: entry.shape,
      answer: entry.letter,
      options: choices(entry.letter, letters, eq),
      spokenText: entry.letter,
      language: 'en-US',
      audio: [`abc_${entry.letter}`],
      autoPlay: true,
    }),
  ])
}

// ---------- 数字 ----------
function maxNumber(band: AgeBandId) {
  if (bandAtLeast(band, 'senior')) return 20
  if (bandAtLeast(band, 'preschool')) return 10
  return 5
}

function numberChoices(answer: number, low: number, high: number): string[] {
  const pool: number[] = []
  for (let value = low; value <= high; value += 1) pool.push(value)
  return choices(answer, pool, eq).map(String)
}

export function buildNumberQuestions(band: AgeBandId): LearningQuestion[] {
  const max = maxNumber(band)
  const out: LearningQuestion[] = []
  for (let n = 1; n <= max; n += 1) {
    const icon = COUNT_ICONS[n % COUNT_ICONS.length]
    out.push(question({
      id: `number-count-${n}`,
      imageKey: emojiKey(icon),
      count: n,
      prompt: '数一数，有几个？',
      clue: '一个一个慢慢数，不要漏掉哦。',
      answer: String(n),
      options: numberChoices(n, 1, Math.max(max, 3)),
      spokenText: '数一数，有几个？',
      successAudio: [`num_${n}`],
    }))
    out.push(question({
      id: `number-ear-${n}`,
      imageKey: emojiKey(LISTEN_ICON),
      prompt: '听一听，这是数字几？',
      clue: `它是 ${n}，数 ${n} 下。`,
      answer: String(n),
      options: numberChoices(n, 1, Math.max(max, 3)),
      spokenText: String(n),
      audio: [`num_${n}`],
      autoPlay: true,
    }))
  }
  if (bandAtLeast(band, 'preschool')) {
    const limit = max
    for (let a = 1; a <= limit; a += 1) {
      for (let b = 1; a + b <= limit; b += 1) {
        out.push(question({
          id: `number-add-${a}-${b}`,
          imageKey: emojiKey(LISTEN_ICON),
          text: `${a} + ${b} = ?`,
          prompt: '加一加，等于几？',
          clue: `${a} 再加 ${b}，从 ${a} 往后数 ${b} 个。`,
          answer: String(a + b),
          options: numberChoices(a + b, 2, limit),
          spokenText: `${a}加${b}等于几`,
          audio: [`num_${a}`, 'op_add', `num_${b}`, 'op_eq'],
          autoPlay: true,
        }))
        if (a > b) {
          out.push(question({
            id: `number-sub-${a}-${b}`,
            imageKey: emojiKey(LISTEN_ICON),
            text: `${a} - ${b} = ?`,
            prompt: '减一减，等于几？',
            clue: `${a} 里拿走 ${b} 个，还剩几个？`,
            answer: String(a - b),
            options: numberChoices(a - b, 0, limit),
            spokenText: `${a}减${b}等于几`,
            audio: [`num_${a}`, 'op_sub', `num_${b}`, 'op_eq'],
            autoPlay: true,
          }))
        }
      }
    }
  }
  return out
}

// ---------- 古诗 ----------
export function buildPoemQuestions(band: AgeBandId): LearningQuestion[] {
  const limit = bandAtLeast(band, 'senior') ? 14 : bandAtLeast(band, 'preschool') ? 10 : 6
  const pool = POEMS.slice(0, limit)
  const titles = pool.map((poem) => poem.title)
  return pool.map((poem) => question({
    id: `poem-${poem.index}`,
    imageKey: emojiKey(LISTEN_ICON),
    prompt: '听一听，这是哪首古诗？',
    clue: `开头是“${poem.lines[0].text}”`,
    answer: poem.title,
    options: choices(poem.title, titles, eq),
    spokenText: poem.lines.slice(0, 2).map((line) => line.text).join('，'),
    audio: [`poem_${poem.index}_0`, `poem_${poem.index}_1`],
    autoPlay: true,
  }))
}

// ---------- 常识认物 ----------
const GROUP_HINT: Record<CommonGroup, string> = {
  fruit: '它是一种水果。',
  veg: '它是一种蔬菜。',
  animal: '它是一种动物。',
  vehicle: '它是一种交通工具。',
  sky: '它在天空里。',
  thing: '它是生活里常见的东西。',
}

export function buildCommonQuestions(band: AgeBandId): LearningQuestion[] {
  const easy = !bandAtLeast(band, 'preschool')
  const out: LearningQuestion[] = []
  for (const item of COMMON_ITEMS) {
    const others: CommonItem[] = COMMON_ITEMS.filter((other) => easy ? other.group !== item.group : true)
    const picked = choices(item, others.length >= 2 ? others : COMMON_ITEMS, (a, b) => a.key === b.key)
    out.push(question({
      id: `common-find-${item.key}`,
      imageKey: emojiKey(item.emoji),
      text: item.name,
      prompt: `找一找，哪个是“${item.name}”？`,
      clue: GROUP_HINT[item.group],
      answer: item.name,
      options: picked.map((entry) => entry.name),
      optionImages: picked.map((entry) => emojiKey(entry.emoji)),
      spokenText: `找一找，哪个是${item.name}`,
      audio: [`item_${item.key}`],
      autoPlay: true,
    }))
    if (!easy) {
      const names = choices(item, COMMON_ITEMS, (a, b) => a.key === b.key)
      out.push(question({
        id: `common-what-${item.key}`,
        imageKey: emojiKey(item.emoji),
        prompt: '这是什么？',
        clue: GROUP_HINT[item.group],
        answer: item.name,
        options: names.map((entry) => entry.name),
        spokenText: '这是什么',
        successAudio: [`item_${item.key}`],
      }))
    }
  }
  return out
}

// ---------- 形状与颜色 ----------
export function buildShapeQuestions(band: AgeBandId): LearningQuestion[] {
  const out: LearningQuestion[] = []
  const easy = !bandAtLeast(band, 'preschool')
  for (const color of COLORS) {
    for (const shape of SHAPES) {
      if (easy) {
        if (shape.id !== 'circle') continue
        const picked = choices(color, COLORS, (a, b) => a.id === b.id)
        out.push(question({
          id: `shape-find-color-${color.id}`,
          imageKey: shapeKey('circle', color.id),
          text: color.name,
          prompt: `找一找，哪个是${color.name}的？`,
          clue: `${color.name}的那一个。`,
          answer: color.name,
          options: picked.map((entry) => entry.name),
          optionImages: picked.map((entry) => shapeKey('circle', entry.id)),
          spokenText: `找一找，哪个是${color.name}的`,
        }))
      } else {
        out.push(question({
          id: `shape-name-${shape.id}-${color.id}`,
          imageKey: shapeKey(shape.id, color.id),
          prompt: '这是什么形状？',
          clue: `${color.name}的${shape.name}。`,
          answer: shape.name,
          options: choices(shape, SHAPES, (a, b) => a.id === b.id).map((entry) => entry.name),
          spokenText: '这是什么形状',
        }))
      }
    }
  }
  const colorOfShape = COLORS.slice(0, 4)
  for (const shape of SHAPES) {
    const color = colorOfShape[SHAPES.indexOf(shape) % colorOfShape.length]
    if (easy) {
      const picked = choices(shape, SHAPES, (a, b) => a.id === b.id)
      out.push(question({
        id: `shape-find-shape-${shape.id}`,
        imageKey: shapeKey(shape.id, color.id),
        text: shape.name,
        prompt: `找一找，哪个是${shape.name}？`,
        clue: `${shape.name}长这个样子。`,
        answer: shape.name,
        options: picked.map((entry) => entry.name),
        optionImages: picked.map((entry) => shapeKey(entry.id, color.id)),
        spokenText: `找一找，哪个是${shape.name}`,
      }))
    } else {
      out.push(question({
        id: `shape-color-${shape.id}`,
        imageKey: shapeKey(shape.id, color.id),
        prompt: '这是什么颜色？',
        clue: `它是${color.name}的。`,
        answer: color.name,
        options: choices(color, COLORS, (a, b) => a.id === b.id).map((entry) => entry.name),
        spokenText: '这是什么颜色',
      }))
    }
  }
  return out
}

// ---------- 逻辑小侦探 ----------
const OPTION_LABELS = ['①', '②', '③']

// 选项是图案:按钮上画图案,文字用 ①②③ 标号。answer 是正确答案对应的标号。
function imageChoices(answer: string, pool: string[]) {
  const picked = choices(answer, pool, eq)
  return {
    options: OPTION_LABELS.slice(0, picked.length),
    optionImages: picked.map(emojiKey),
    answer: OPTION_LABELS[picked.indexOf(answer)],
  }
}

function pickOne<T>(values: T[]): T {
  return values[Math.floor(Math.random() * values.length)]
}

export function buildLogicQuestions(band: AgeBandId): LearningQuestion[] {
  const out: LearningQuestion[] = []
  const allSets = Object.values(LOGIC_SETS)

  // 图形配对:哪一个和上面的一样?
  for (const set of allSets.slice(0, 3)) {
    for (const target of set) {
      out.push(question({
        id: `logic-match-${target}`,
        imageKey: emojiKey(target),
        prompt: '哪一个和上面的一样？',
        clue: '仔细看看颜色和样子。',
        spokenText: '哪一个和上面的一样',
        ...imageChoices(target, set),
      }))
    }
  }

  // 找不同:四个里有一个不一样
  for (let round = 0; round < 12; round += 1) {
    const set = pickOne(allSets)
    const [same, diff, other] = shuffle(set)
    out.push(question({
      id: `logic-odd-${round}-${same}-${diff}`,
      imageKey: emojiKey(same),
      visualImages: shuffle([same, same, same, diff]).map(emojiKey),
      prompt: '哪一个和其它不一样？',
      clue: '三个一样的，只有一个不同。',
      spokenText: '哪一个和其它不一样',
      ...imageChoices(diff, [diff, same, other]),
    }))
  }

  // 排排序:最大 / 最小 / 最长 / 最高
  for (const group of SORT_GROUPS) {
    const rest = shuffle(group.list.filter((emoji) => emoji !== group.answer)).slice(0, 2)
    out.push(question({
      id: `logic-sort-${group.name}-${group.answer}`,
      imageKey: emojiKey(group.answer),
      visualImages: shuffle(group.list).map(emojiKey),
      prompt: `哪一个${group.name}？`,
      clue: `比一比，${group.name}的那一个。`,
      spokenText: `哪一个${group.name}`,
      ...imageChoices(group.answer, [group.answer, ...rest]),
    }))
  }

  // 找规律:接下来是哪一个?(4 岁起)
  if (bandAtLeast(band, 'preschool')) {
    const kinds = bandAtLeast(band, 'senior') ? ['AB', 'AAB', 'ABB', 'ABC'] : ['AB', 'AAB']
    for (let round = 0; round < 14; round += 1) {
      const set = pickOne(allSets)
      const [a, b, c] = shuffle(set)
      const kind = pickOne(kinds)
      const [sequence, answer] = kind === 'AB' ? [[a, b, a, b, a], b]
        : kind === 'AAB' ? [[a, a, b, a, a], b]
          : kind === 'ABB' ? [[a, b, b, a, b], b]
            : [[a, b, c, a, b], c]
      out.push(question({
        id: `logic-pattern-${round}-${kind}-${a}${b}`,
        imageKey: emojiKey(a),
        visualImages: sequence.map(emojiKey),
        visualTail: '?',
        prompt: '找规律，接下来是哪一个？',
        clue: '看看它们是怎么重复出现的。',
        spokenText: '找规律，接下来是哪一个',
        ...imageChoices(answer, set.filter((emoji) => emoji !== a || emoji === answer)),
      }))
    }
  }

  // 数字找规律(6 岁起)
  if (bandAtLeast(band, 'senior')) {
    for (let round = 0; round < 10; round += 1) {
      const step = pickOne([1, 1, 2, 5])
      const start = step === 5 ? 0 : 1 + Math.floor(Math.random() * 3)
      const next = start + step * 3
      if (next > 20) continue
      out.push(question({
        id: `logic-number-${round}-${start}-${step}`,
        imageKey: emojiKey(LISTEN_ICON),
        text: `${start}, ${start + step}, ${start + step * 2}, ?`,
        prompt: '找规律，下一个数字是几？',
        clue: `每次都加 ${step}。`,
        answer: String(next),
        options: numberChoices(next, Math.max(0, next - 3), Math.min(20, next + 3)),
        spokenText: '找规律，下一个数字是几',
      }))
    }
  }
  return out
}


// ---------- 拼音乐园:声母 / 韵母 / 整体认读 ----------
export function pinyinLevel(band: AgeBandId): 0 | 1 | 2 {
  return bandAtLeast(band, 'senior') ? 2 : bandAtLeast(band, 'preschool') ? 1 : 0
}

export function pinyinEntriesFor(band: AgeBandId): PinyinEntry[] {
  const level = pinyinLevel(band)
  return PINYIN_ENTRIES.filter((entry) => entry.level <= level)
}

export function buildPinyinParkQuestions(band: AgeBandId): LearningQuestion[] {
  const entries = pinyinEntriesFor(band)
  const out: LearningQuestion[] = []
  for (const kind of ['initial', 'final', 'whole'] as const) {
    const pool = entries.filter((entry) => entry.kind === kind)
    if (pool.length < 3) continue
    const symbols = pool.map((entry) => entry.symbol)
    for (const entry of pool) {
      out.push(question({
        id: `pinyin-park-ear-${entry.symbol}`,
        imageKey: emojiKey(LISTEN_ICON),
        prompt: '听一听，这是哪个拼音？',
        clue: `${entry.symbol}：${entry.tip}`,
        answer: entry.symbol,
        options: choices(entry.symbol, symbols, eq),
        spokenText: entry.say,
        autoPlay: true,
      }))
      const first = entry.word.slice(0, 1)
      const prompt = kind === 'initial' ? `「${entry.word}」的第一个字，声母是哪个？`
        : kind === 'final' ? `「${entry.word}」的第一个字，韵母是哪个？`
          : `「${entry.word}」的第一个字，是哪个整体认读音节？`
      out.push(question({
        id: `pinyin-park-see-${entry.symbol}`,
        imageKey: emojiKey(entry.emoji),
        prompt,
        clue: `${entry.word} 读作 ${entry.wordPinyin}。${first} 的拼音是 ${entry.wordPinyin.split(' ')[0]}。`,
        answer: entry.symbol,
        options: choices(entry.symbol, symbols, eq),
        spokenText: entry.word,
      }))
    }
  }
  return out
}

// ---------- 扩充题库(叠加在各模块原有题库之后) ----------
function buildEnglishWordExtra(): LearningQuestion[] {
  const items = COMMON_ITEMS.filter((item) => ENGLISH_NAMES[item.key])
  const words = items.map((item) => ENGLISH_NAMES[item.key])
  const out: LearningQuestion[] = []
  for (const item of items) {
    const word = ENGLISH_NAMES[item.key]
    out.push(question({
      id: `word-see-${item.key}`,
      imageKey: emojiKey(item.emoji),
      prompt: 'Which word means this?',
      clue: `它是“${item.name}”。`,
      answer: word,
      options: choices(word, words, eq),
      spokenText: word,
      language: 'en-US',
    }))
    const picked = choices(item, items, (a, b) => a.key === b.key)
    out.push(question({
      id: `word-find-${item.key}`,
      imageKey: emojiKey(item.emoji),
      text: word,
      prompt: `Find the ${word}!`,
      clue: `${word} 就是“${item.name}”。`,
      answer: word,
      options: picked.map((entry) => ENGLISH_NAMES[entry.key]),
      optionImages: picked.map((entry) => emojiKey(entry.emoji)),
      spokenText: word,
      language: 'en-US',
      autoPlay: true,
    }))
  }
  return out
}

function buildHanziExtra(): LearningQuestion[] {
  const chars = HANZI_EXTRA.map((seed) => seed.char)
  const out: LearningQuestion[] = []
  for (const seed of HANZI_EXTRA) {
    out.push(question({
      id: `hanzi-see-${seed.char}`,
      imageKey: emojiKey(seed.emoji),
      prompt: '看图选汉字',
      clue: seed.clue,
      answer: seed.char,
      options: choices(seed.char, chars, eq),
      spokenText: seed.char,
    }))
    out.push(question({
      id: `hanzi-ear-${seed.char}`,
      imageKey: emojiKey(LISTEN_ICON),
      prompt: '听一听，这是哪个字？',
      clue: seed.clue,
      answer: seed.char,
      options: choices(seed.char, chars, eq),
      spokenText: seed.char,
      autoPlay: true,
    }))
  }
  return out
}

function buildPinyinEarExtra(): LearningQuestion[] {
  const seen = new Set<string>()
  const unique = PINYIN_ENTRIES.filter((entry) => {
    if (seen.has(entry.word)) return false
    seen.add(entry.word)
    return true
  })
  const spellings = unique.map((entry) => entry.wordPinyin)
  return unique.map((entry) => question({
    id: `pinyin-word-${entry.symbol}-${entry.word}`,
    imageKey: emojiKey(entry.emoji),
    prompt: '这是什么？选出它的拼音',
    clue: `它的名字有 ${entry.word.length} 个字。`,
    answer: entry.wordPinyin,
    options: choices(entry.wordPinyin, spellings, eq),
    spokenText: entry.word,
  }))
}

function buildPoetryExtra(): LearningQuestion[] {
  const answers = [...new Set(POETRY_EXTRA.map((seed) => seed.answer))]
  return POETRY_EXTRA.map((seed, index) => question({
    id: `poetry-line-${index + 1}`,
    imageKey: emojiKey(seed.emoji),
    prompt: seed.prompt,
    clue: seed.clue,
    answer: seed.answer,
    options: choices(seed.answer, answers, eq),
    spokenText: seed.line,
  }))
}

export const EXTRA_BANKS: Partial<Record<string, () => LearningQuestion[]>> = {
  'english-word': buildEnglishWordExtra,
  hanzi: buildHanziExtra,
  pinyin: buildPinyinEarExtra,
  poetry: buildPoetryExtra,
}
