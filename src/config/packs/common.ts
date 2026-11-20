// 常识认物:每项配有预录名称朗读 audio/item_<key>.mp3。
// 名称与朗读来自 gradient30/baobei-leyuan 的「常识停车场」。
export type CommonGroup = 'fruit' | 'veg' | 'animal' | 'vehicle' | 'sky' | 'thing'

export interface CommonItem {
  key: string
  name: string
  emoji: string
  group: CommonGroup
}

export const COMMON_ITEMS: CommonItem[] = [
  {
    "key": "apple",
    "name": "苹果",
    "emoji": "🍎",
    "group": "fruit"
  },
  {
    "key": "banana",
    "name": "香蕉",
    "emoji": "🍌",
    "group": "fruit"
  },
  {
    "key": "watermelon",
    "name": "西瓜",
    "emoji": "🍉",
    "group": "fruit"
  },
  {
    "key": "pear",
    "name": "梨",
    "emoji": "🍐",
    "group": "fruit"
  },
  {
    "key": "grape",
    "name": "葡萄",
    "emoji": "🍇",
    "group": "fruit"
  },
  {
    "key": "cabbage",
    "name": "白菜",
    "emoji": "🥬",
    "group": "veg"
  },
  {
    "key": "carrot",
    "name": "萝卜",
    "emoji": "🥕",
    "group": "veg"
  },
  {
    "key": "cucumber",
    "name": "黄瓜",
    "emoji": "🥒",
    "group": "veg"
  },
  {
    "key": "eggplant",
    "name": "茄子",
    "emoji": "🍆",
    "group": "veg"
  },
  {
    "key": "potato",
    "name": "土豆",
    "emoji": "🥔",
    "group": "veg"
  },
  {
    "key": "dog",
    "name": "小狗",
    "emoji": "🐶",
    "group": "animal"
  },
  {
    "key": "cat",
    "name": "小猫",
    "emoji": "🐱",
    "group": "animal"
  },
  {
    "key": "cow",
    "name": "小牛",
    "emoji": "🐮",
    "group": "animal"
  },
  {
    "key": "rabbit",
    "name": "兔子",
    "emoji": "🐰",
    "group": "animal"
  },
  {
    "key": "bird",
    "name": "小鸟",
    "emoji": "🐦",
    "group": "animal"
  },
  {
    "key": "butterfly",
    "name": "蝴蝶",
    "emoji": "🦋",
    "group": "animal"
  },
  {
    "key": "bee",
    "name": "蜜蜂",
    "emoji": "🐝",
    "group": "animal"
  },
  {
    "key": "eagle",
    "name": "老鹰",
    "emoji": "🦅",
    "group": "animal"
  },
  {
    "key": "fish",
    "name": "小鱼",
    "emoji": "🐟",
    "group": "animal"
  },
  {
    "key": "dolphin",
    "name": "海豚",
    "emoji": "🐬",
    "group": "animal"
  },
  {
    "key": "turtle",
    "name": "乌龟",
    "emoji": "🐢",
    "group": "animal"
  },
  {
    "key": "shark",
    "name": "鲨鱼",
    "emoji": "🦈",
    "group": "animal"
  },
  {
    "key": "daxiang",
    "name": "大象",
    "emoji": "🐘",
    "group": "animal"
  },
  {
    "key": "jingyu",
    "name": "鲸鱼",
    "emoji": "🐳",
    "group": "animal"
  },
  {
    "key": "mayi",
    "name": "蚂蚁",
    "emoji": "🐜",
    "group": "animal"
  },
  {
    "key": "tiger",
    "name": "老虎",
    "emoji": "🐯",
    "group": "animal"
  },
  {
    "key": "horse",
    "name": "小马",
    "emoji": "🐴",
    "group": "animal"
  },
  {
    "key": "car",
    "name": "汽车",
    "emoji": "🚗",
    "group": "vehicle"
  },
  {
    "key": "plane",
    "name": "飞机",
    "emoji": "✈️",
    "group": "vehicle"
  },
  {
    "key": "ship",
    "name": "轮船",
    "emoji": "🚢",
    "group": "vehicle"
  },
  {
    "key": "train",
    "name": "火车",
    "emoji": "🚆",
    "group": "vehicle"
  },
  {
    "key": "bike",
    "name": "自行车",
    "emoji": "🚲",
    "group": "vehicle"
  },
  {
    "key": "bus",
    "name": "公交车",
    "emoji": "🚌",
    "group": "vehicle"
  },
  {
    "key": "kache",
    "name": "卡车",
    "emoji": "🚚",
    "group": "vehicle"
  },
  {
    "key": "balloon",
    "name": "热气球",
    "emoji": "🎈",
    "group": "vehicle"
  },
  {
    "key": "sun",
    "name": "太阳",
    "emoji": "☀️",
    "group": "sky"
  },
  {
    "key": "cloud",
    "name": "云朵",
    "emoji": "☁️",
    "group": "sky"
  },
  {
    "key": "rainbow",
    "name": "彩虹",
    "emoji": "🌈",
    "group": "sky"
  },
  {
    "key": "moon",
    "name": "月亮",
    "emoji": "🌙",
    "group": "sky"
  },
  {
    "key": "star",
    "name": "星星",
    "emoji": "⭐",
    "group": "sky"
  },
  {
    "key": "fire",
    "name": "火",
    "emoji": "🔥",
    "group": "thing"
  },
  {
    "key": "ice",
    "name": "冰块",
    "emoji": "🧊",
    "group": "thing"
  },
  {
    "key": "snowman",
    "name": "雪人",
    "emoji": "⛄",
    "group": "thing"
  },
  {
    "key": "icecream",
    "name": "冰淇淋",
    "emoji": "🍦",
    "group": "thing"
  },
  {
    "key": "shoe",
    "name": "鞋子",
    "emoji": "👟",
    "group": "thing"
  },
  {
    "key": "sock",
    "name": "袜子",
    "emoji": "🧦",
    "group": "thing"
  },
  {
    "key": "hat",
    "name": "帽子",
    "emoji": "🧢",
    "group": "thing"
  },
  {
    "key": "glasses",
    "name": "眼镜",
    "emoji": "👓",
    "group": "thing"
  },
  {
    "key": "qiu",
    "name": "皮球",
    "emoji": "⚽",
    "group": "thing"
  },
  {
    "key": "book",
    "name": "书",
    "emoji": "📕",
    "group": "thing"
  },
  {
    "key": "door",
    "name": "门",
    "emoji": "🚪",
    "group": "thing"
  },
  {
    "key": "fangzi",
    "name": "房子",
    "emoji": "🏠",
    "group": "thing"
  },
  {
    "key": "bed",
    "name": "床",
    "emoji": "🛏️",
    "group": "thing"
  },
  {
    "key": "sofa",
    "name": "沙发",
    "emoji": "🛋️",
    "group": "thing"
  },
  {
    "key": "tv",
    "name": "电视",
    "emoji": "📺",
    "group": "thing"
  },
  {
    "key": "toothbrush",
    "name": "牙刷",
    "emoji": "🪥",
    "group": "thing"
  },
  {
    "key": "yusan",
    "name": "雨伞",
    "emoji": "☂️",
    "group": "thing"
  },
  {
    "key": "kite",
    "name": "风筝",
    "emoji": "🪁",
    "group": "thing"
  }
]
