// 古诗数据:前 14 首配有预录朗读 audio/poem_<序号>_<行号>.mp3。
// 内容与朗读来自 gradient30/baobei-leyuan,序号必须与音频文件名保持一致。
export interface PoemLine {
  text: string
  pinyin: string
}

export interface Poem {
  index: number
  title: string
  pinyin: string
  author: string
  tip: string
  lines: PoemLine[]
}

export const POEMS: Poem[] = [
  {
    "index": 0,
    "title": "咏鹅",
    "pinyin": "yǒng é",
    "author": "骆宾王",
    "tip": "诗人小时候在池塘边看到大白鹅，写下了这首可爱的诗。小朋友也可以观察小动物，说说它像什么。",
    "lines": [
      {
        "text": "鹅鹅鹅",
        "pinyin": "é é é"
      },
      {
        "text": "曲项向天歌",
        "pinyin": "qū xiàng xiàng tiān gē"
      },
      {
        "text": "白毛浮绿水",
        "pinyin": "bái máo fú lǜ shuǐ"
      },
      {
        "text": "红掌拨清波",
        "pinyin": "hóng zhǎng bō qīng bō"
      }
    ]
  },
  {
    "index": 1,
    "title": "静夜思",
    "pinyin": "jìng yè sī",
    "author": "李白",
    "tip": "李白在安静的夜晚看到明亮的月光，以为是地上的白霜，于是想家了。你有想家的时候吗？",
    "lines": [
      {
        "text": "床前明月光",
        "pinyin": "chuáng qián míng yuè guāng"
      },
      {
        "text": "疑是地上霜",
        "pinyin": "yí shì dì shàng shuāng"
      },
      {
        "text": "举头望明月",
        "pinyin": "jǔ tóu wàng míng yuè"
      },
      {
        "text": "低头思故乡",
        "pinyin": "dī tóu sī gù xiāng"
      }
    ]
  },
  {
    "index": 2,
    "title": "悯农",
    "pinyin": "mǐn nóng",
    "author": "李绅",
    "tip": "农民伯伯种粮食很辛苦，每一粒米饭都来之不易。所以我们要珍惜粮食，不挑食、不浪费。",
    "lines": [
      {
        "text": "锄禾日当午",
        "pinyin": "chú hé rì dāng wǔ"
      },
      {
        "text": "汗滴禾下土",
        "pinyin": "hàn dī hé xià tǔ"
      },
      {
        "text": "谁知盘中餐",
        "pinyin": "shuí zhī pán zhōng cān"
      },
      {
        "text": "粒粒皆辛苦",
        "pinyin": "lì lì jiē xīn kǔ"
      }
    ]
  },
  {
    "index": 3,
    "title": "春晓",
    "pinyin": "chūn xiǎo",
    "author": "孟浩然",
    "tip": "春天早晨醒来，到处都能听到小鸟唱歌。诗人用耳朵\"画\"出了春天的热闹。",
    "lines": [
      {
        "text": "春眠不觉晓",
        "pinyin": "chūn mián bù jué xiǎo"
      },
      {
        "text": "处处闻啼鸟",
        "pinyin": "chù chù wén tí niǎo"
      },
      {
        "text": "夜来风雨声",
        "pinyin": "yè lái fēng yǔ shēng"
      },
      {
        "text": "花落知多少",
        "pinyin": "huā luò zhī duō shǎo"
      }
    ]
  },
  {
    "index": 4,
    "title": "登鹳雀楼",
    "pinyin": "dēng guàn què lóu",
    "author": "王之涣",
    "tip": "站得越高，看得越远。学习也是一样，每天进步一点点，就能看到更大的世界。",
    "lines": [
      {
        "text": "白日依山尽",
        "pinyin": "bái rì yī shān jìn"
      },
      {
        "text": "黄河入海流",
        "pinyin": "huáng hé rù hǎi liú"
      },
      {
        "text": "欲穷千里目",
        "pinyin": "yù qióng qiān lǐ mù"
      },
      {
        "text": "更上一层楼",
        "pinyin": "gèng shàng yì céng lóu"
      }
    ]
  },
  {
    "index": 5,
    "title": "咏柳",
    "pinyin": "yǒng liǔ",
    "author": "贺知章",
    "tip": "春风像一把剪刀，把柳树叶剪得又细又长。这是诗人用想象力在玩游戏呢！",
    "lines": [
      {
        "text": "碧玉妆成一树高",
        "pinyin": "bì yù zhuāng chéng yí shù gāo"
      },
      {
        "text": "万条垂下绿丝绦",
        "pinyin": "wàn tiáo chuí xià lǜ sī tāo"
      },
      {
        "text": "不知细叶谁裁出",
        "pinyin": "bù zhī xì yè shuí cái chū"
      },
      {
        "text": "二月春风似剪刀",
        "pinyin": "èr yuè chūn fēng sì jiǎn dāo"
      }
    ]
  },
  {
    "index": 6,
    "title": "画",
    "pinyin": "huà",
    "author": "王维",
    "tip": "这首诗像一道谜语：画里的山不会走，水不会响，春天过了花还在。你能猜出谜底吗？",
    "lines": [
      {
        "text": "远看山有色",
        "pinyin": "yuǎn kàn shān yǒu sè"
      },
      {
        "text": "近听水无声",
        "pinyin": "jìn tīng shuǐ wú shēng"
      },
      {
        "text": "春去花还在",
        "pinyin": "chūn qù huā hái zài"
      },
      {
        "text": "人来鸟不惊",
        "pinyin": "rén lái niǎo bù jīng"
      }
    ]
  },
  {
    "index": 7,
    "title": "池上",
    "pinyin": "chí shàng",
    "author": "白居易",
    "tip": "一个小娃娃偷偷采了白莲，划着小船回来，水面上的浮萍被划开一道水路，露出了他的小秘密。",
    "lines": [
      {
        "text": "小娃撑小艇",
        "pinyin": "xiǎo wá chēng xiǎo tǐng"
      },
      {
        "text": "偷采白莲回",
        "pinyin": "tōu cǎi bái lián huí"
      },
      {
        "text": "不解藏踪迹",
        "pinyin": "bù jiě cáng zōng jì"
      },
      {
        "text": "浮萍一道开",
        "pinyin": "fú píng yí dào kāi"
      }
    ]
  },
  {
    "index": 8,
    "title": "风",
    "pinyin": "fēng",
    "author": "李峤",
    "tip": "风看不见摸不着，但它能吹落秋天的叶子，也能让春天的花开。诗人用眼睛发现了风的脚印。",
    "lines": [
      {
        "text": "解落三秋叶",
        "pinyin": "jiě luò sān qiū yè"
      },
      {
        "text": "能开二月花",
        "pinyin": "néng kāi èr yuè huā"
      },
      {
        "text": "过江千尺浪",
        "pinyin": "guò jiāng qiān chǐ làng"
      },
      {
        "text": "入竹万竿斜",
        "pinyin": "rù zhú wàn gān xié"
      }
    ]
  },
  {
    "index": 9,
    "title": "寻隐者不遇",
    "pinyin": "xún yǐn zhě bù yù",
    "author": "贾岛",
    "tip": "诗人去山里拜访一位隐士，却只遇到了他的小徒弟。虽然没见到人，但山林、白云、采药，已经让诗很美了。",
    "lines": [
      {
        "text": "松下问童子",
        "pinyin": "sōng xià wèn tóng zǐ"
      },
      {
        "text": "言师采药去",
        "pinyin": "yán shī cǎi yào qù"
      },
      {
        "text": "只在此山中",
        "pinyin": "zhǐ zài cǐ shān zhōng"
      },
      {
        "text": "云深不知处",
        "pinyin": "yún shēn bù zhī chù"
      }
    ]
  },
  {
    "index": 10,
    "title": "江雪",
    "pinyin": "jiāng xuě",
    "author": "柳宗元",
    "tip": "冬天大雪纷飞，山上没有鸟，路上没有人，只有一位老爷爷在江上钓鱼。诗里藏着一幅安静的画。",
    "lines": [
      {
        "text": "千山鸟飞绝",
        "pinyin": "qiān shān niǎo fēi jué"
      },
      {
        "text": "万径人踪灭",
        "pinyin": "wàn jìng rén zōng miè"
      },
      {
        "text": "孤舟蓑笠翁",
        "pinyin": "gū zhōu suō lì wēng"
      },
      {
        "text": "独钓寒江雪",
        "pinyin": "dú diào hán jiāng xuě"
      }
    ]
  },
  {
    "index": 11,
    "title": "望庐山瀑布",
    "pinyin": "wàng lú shān pù bù",
    "author": "李白",
    "tip": "庐山瀑布非常高、非常壮观，李白说它像银河从天上掉下来。你见过最大的瀑布有多高？",
    "lines": [
      {
        "text": "日照香炉生紫烟",
        "pinyin": "rì zhào xiāng lú shēng zǐ yān"
      },
      {
        "text": "遥看瀑布挂前川",
        "pinyin": "yáo kàn pù bù guà qián chuān"
      },
      {
        "text": "飞流直下三千尺",
        "pinyin": "fēi liú zhí xià sān qiān chǐ"
      },
      {
        "text": "疑是银河落九天",
        "pinyin": "yí shì yín hé luò jiǔ tiān"
      }
    ]
  },
  {
    "index": 12,
    "title": "绝句",
    "pinyin": "jué jù",
    "author": "杜甫",
    "tip": "春天到了，黄鹂在柳树上唱歌，白鹭飞上蓝天。诗人坐在窗前，看到雪山和船只，心情很好。",
    "lines": [
      {
        "text": "两个黄鹂鸣翠柳",
        "pinyin": "liǎng gè huáng lí míng cuì liǔ"
      },
      {
        "text": "一行白鹭上青天",
        "pinyin": "yī háng bái lù shàng qīng tiān"
      },
      {
        "text": "窗含西岭千秋雪",
        "pinyin": "chuāng hán xī lǐng qiān qiū xuě"
      },
      {
        "text": "门泊东吴万里船",
        "pinyin": "mén bó dōng wú wàn lǐ chuán"
      }
    ]
  },
  {
    "index": 13,
    "title": "小池",
    "pinyin": "xiǎo chí",
    "author": "杨万里",
    "tip": "初夏的小池塘里，泉水静静流淌，嫩嫩的荷叶刚刚露出水面，小蜻蜓就站在上面了。",
    "lines": [
      {
        "text": "泉眼无声惜细流",
        "pinyin": "quán yǎn wú shēng xī xì liú"
      },
      {
        "text": "树阴照水爱晴柔",
        "pinyin": "shù yīn zhào shuǐ ài qíng róu"
      },
      {
        "text": "小荷才露尖尖角",
        "pinyin": "xiǎo hé cái lù jiān jiān jiǎo"
      },
      {
        "text": "早有蜻蜓立上头",
        "pinyin": "zǎo yǒu qīng tíng lì shàng tóu"
      }
    ]
  }
]
