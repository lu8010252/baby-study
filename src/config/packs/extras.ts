// 扩充题库的数据:英语单词名、常用汉字、古诗填字。题目在 learningPacks.ts 里生成。

// COMMON_ITEMS 每一项对应的英文单词
export const ENGLISH_NAMES: Record<string, string> = {
  apple: 'apple', banana: 'banana', watermelon: 'watermelon', pear: 'pear', grape: 'grapes',
  cabbage: 'cabbage', carrot: 'carrot', cucumber: 'cucumber', eggplant: 'eggplant', potato: 'potato',
  dog: 'dog', cat: 'cat', cow: 'cow', rabbit: 'rabbit', bird: 'bird', butterfly: 'butterfly',
  bee: 'bee', eagle: 'eagle', fish: 'fish', dolphin: 'dolphin', turtle: 'turtle', shark: 'shark',
  daxiang: 'elephant', jingyu: 'whale', mayi: 'ant', tiger: 'tiger', horse: 'horse',
  car: 'car', plane: 'plane', ship: 'ship', train: 'train', bike: 'bike', bus: 'bus',
  kache: 'truck', balloon: 'balloon', sun: 'sun', cloud: 'cloud', rainbow: 'rainbow',
  moon: 'moon', star: 'star', fire: 'fire', ice: 'ice', snowman: 'snowman', icecream: 'ice cream',
  shoe: 'shoe', sock: 'sock', hat: 'hat', glasses: 'glasses', qiu: 'ball', book: 'book',
  door: 'door', fangzi: 'house', bed: 'bed', sofa: 'sofa', tv: 'TV', toothbrush: 'toothbrush',
  yusan: 'umbrella', kite: 'kite',
}

export interface HanziSeed {
  char: string
  emoji: string
  clue: string
}

// 看图识字:象形字和常见字
export const HANZI_EXTRA: HanziSeed[] = [
  { char: '月', emoji: '🌙', clue: '晚上挂在天上，弯弯的。' },
  { char: '水', emoji: '💧', clue: '可以喝，也可以洗手。' },
  { char: '火', emoji: '🔥', clue: '红红的，很烫，不能摸。' },
  { char: '山', emoji: '🏔️', clue: '高高的，上面有雪。' },
  { char: '木', emoji: '🌳', clue: '它长在地上，有很多叶子。' },
  { char: '口', emoji: '👄', clue: '吃东西、说话都用它。' },
  { char: '目', emoji: '👁️', clue: '用它来看东西。' },
  { char: '耳', emoji: '👂', clue: '用它来听声音。' },
  { char: '鱼', emoji: '🐟', clue: '它在水里游。' },
  { char: '鸟', emoji: '🐦', clue: '它会在天上飞。' },
  { char: '马', emoji: '🐴', clue: '它跑得很快，会“嘶嘶”叫。' },
  { char: '牛', emoji: '🐮', clue: '它“哞哞”叫，会耕田。' },
  { char: '羊', emoji: '🐑', clue: '它“咩咩”叫，毛软软的。' },
  { char: '云', emoji: '☁️', clue: '白白的，飘在天上。' },
  { char: '雨', emoji: '🌧️', clue: '从天上落下来的小水滴。' },
  { char: '花', emoji: '🌸', clue: '春天开得漂漂亮亮。' },
  { char: '草', emoji: '🌿', clue: '绿绿的，长在地上。' },
  { char: '门', emoji: '🚪', clue: '进出房间要经过它。' },
  { char: '心', emoji: '❤️', clue: '在胸口里“怦怦”跳。' },
  { char: '船', emoji: '🚢', clue: '它在水上走。' },
  { char: '鸡', emoji: '🐔', clue: '它会下蛋，早上打鸣。' },
  { char: '虫', emoji: '🐛', clue: '小小的，会爬。' },
  { char: '象', emoji: '🐘', clue: '鼻子长长的大动物。' },
  { char: '虎', emoji: '🐯', clue: '它是森林里的大王。' },
  { char: '兔', emoji: '🐰', clue: '耳朵长长，爱吃萝卜。' },
  { char: '龟', emoji: '🐢', clue: '背着硬硬的壳，爬得慢。' },
  { char: '蛇', emoji: '🐍', clue: '身体长长，没有脚。' },
  { char: '猪', emoji: '🐷', clue: '它“哼哼”叫，爱睡觉。' },
  { char: '星', emoji: '⭐', clue: '晚上一闪一闪的。' },
  { char: '雪', emoji: '❄️', clue: '冬天从天上飘下来，白白的。' },
  { char: '灯', emoji: '💡', clue: '天黑了，它能照亮屋子。' },
  { char: '床', emoji: '🛏️', clue: '晚上睡觉躺在它上面。' },
  { char: '鞋', emoji: '👟', clue: '穿在脚上。' },
  { char: '伞', emoji: '☂️', clue: '下雨时撑在头顶。' },
  { char: '风', emoji: '🌬️', clue: '看不见，但能把树叶吹动。' },
  { char: '衣', emoji: '👕', clue: '穿在身上的。' },
  { char: '帽', emoji: '🧢', clue: '戴在头上的。' },
  { char: '房', emoji: '🏠', clue: '我们住在里面。' },
  { char: '琴', emoji: '🎻', clue: '拉一拉，会唱出好听的歌。' },
  { char: '叶', emoji: '🍃', clue: '树上绿绿的，一片一片。' },
]

export interface PoetrySeed {
  prompt: string
  answer: string
  clue: string
  line: string
  emoji: string
}

// 古诗填字:每句只缺一个字
export const POETRY_EXTRA: PoetrySeed[] = [
  { prompt: '春种一粒 ___', answer: '粟', clue: '《悯农》李绅', line: '春种一粒粟', emoji: '🌾' },
  { prompt: '秋收万颗 ___', answer: '子', clue: '《悯农》李绅', line: '秋收万颗子', emoji: '🌾' },
  { prompt: '锄禾日当 ___', answer: '午', clue: '《悯农》李绅', line: '锄禾日当午', emoji: '🌾' },
  { prompt: '汗滴禾下 ___', answer: '土', clue: '《悯农》李绅', line: '汗滴禾下土', emoji: '🌾' },
  { prompt: '二月春风似剪 ___', answer: '刀', clue: '《咏柳》贺知章', line: '二月春风似剪刀', emoji: '🌳' },
  { prompt: '不知细叶谁裁 ___', answer: '出', clue: '《咏柳》贺知章', line: '不知细叶谁裁出', emoji: '🌳' },
  { prompt: '两个黄鹂鸣翠 ___', answer: '柳', clue: '《绝句》杜甫', line: '两个黄鹂鸣翠柳', emoji: '🐦' },
  { prompt: '一行白鹭上青 ___', answer: '天', clue: '《绝句》杜甫', line: '一行白鹭上青天', emoji: '🐦' },
  { prompt: '窗含西岭千秋 ___', answer: '雪', clue: '《绝句》杜甫', line: '窗含西岭千秋雪', emoji: '❄️' },
  { prompt: '门泊东吴万里 ___', answer: '船', clue: '《绝句》杜甫', line: '门泊东吴万里船', emoji: '🚢' },
  { prompt: '日照香炉生紫 ___', answer: '烟', clue: '《望庐山瀑布》李白', line: '日照香炉生紫烟', emoji: '🌈' },
  { prompt: '遥看瀑布挂前 ___', answer: '川', clue: '《望庐山瀑布》李白', line: '遥看瀑布挂前川', emoji: '🌈' },
  { prompt: '飞流直下三千 ___', answer: '尺', clue: '《望庐山瀑布》李白', line: '飞流直下三千尺', emoji: '🌈' },
  { prompt: '疑是银河落九 ___', answer: '天', clue: '《望庐山瀑布》李白', line: '疑是银河落九天', emoji: '🌈' },
  { prompt: '桃花潭水深千 ___', answer: '尺', clue: '《赠汪伦》李白', line: '桃花潭水深千尺', emoji: '🌸' },
  { prompt: '不及汪伦送我 ___', answer: '情', clue: '《赠汪伦》李白', line: '不及汪伦送我情', emoji: '🌸' },
  { prompt: '红豆生南 ___', answer: '国', clue: '《相思》王维', line: '红豆生南国', emoji: '❤️' },
  { prompt: '春来发几 ___', answer: '枝', clue: '《相思》王维', line: '春来发几枝', emoji: '❤️' },
  { prompt: '少小离家老大 ___', answer: '回', clue: '《回乡偶书》贺知章', line: '少小离家老大回', emoji: '🏠' },
  { prompt: '乡音无改鬓毛 ___', answer: '衰', clue: '《回乡偶书》贺知章', line: '乡音无改鬓毛衰', emoji: '🏠' },
  { prompt: '天苍苍，野茫 ___', answer: '茫', clue: '《敕勒歌》', line: '天苍苍，野茫茫', emoji: '🌿' },
  { prompt: '春风又绿江南 ___', answer: '岸', clue: '《泊船瓜洲》王安石', line: '春风又绿江南岸', emoji: '🌿' },
]
