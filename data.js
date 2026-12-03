const DEFAULT_PRESETS = [
  { id: "p1", name: "鶏むね肉(皮なし) 150g", category: "protein", p: 35.0, f: 2.3, c: 0.0, favorite: true },
  { id: "p2", name: "サラダチキン 1個(110g)", category: "protein", p: 24.0, f: 1.5, c: 1.0, favorite: true },
  { id: "p3", name: "ホエイプロテイン 1杯(30g)", category: "protein", p: 22.0, f: 1.5, c: 3.0, favorite: true },
  { id: "p4", name: "全卵 2個", category: "protein", p: 12.4, f: 10.2, c: 0.4, favorite: false },
  { id: "p5", name: "牛赤身モモ肉 150g", category: "protein", p: 31.8, f: 6.0, c: 0.5, favorite: false },
  { id: "p6", name: "サバ水煮缶 1缶(190g)", category: "protein", p: 35.0, f: 20.0, c: 0.2, favorite: false },
  { id: "p7", name: "無脂肪ギリシャヨーグルト 1個", category: "protein", p: 12.0, f: 0.0, c: 4.5, favorite: false },
  { id: "p8", name: "納豆 1パック", category: "protein", p: 8.3, f: 5.0, c: 6.1, favorite: false },
  { id: "c1", name: "白米 200g (茶碗大盛)", category: "carb", p: 5.0, f: 0.6, c: 74.2, favorite: true },
  { id: "c2", name: "塩おにぎり 1個", category: "carb", p: 2.7, f: 0.4, c: 39.0, favorite: true },
  { id: "c3", name: "切り餅 2個 (100g)", category: "carb", p: 4.0, f: 0.6, c: 50.8, favorite: true },
  { id: "c4", name: "オートミール 60g", category: "carb", p: 8.2, f: 3.4, c: 41.5, favorite: false },
  { id: "c5", name: "バナナ 1本 (可食部100g)", category: "carb", p: 1.1, f: 0.2, c: 22.5, favorite: false },
  { id: "c6", name: "和菓子・大福 1個", category: "carb", p: 3.5, f: 0.5, c: 45.0, favorite: false },
  { id: "b1", name: "鶏むね定食(ご飯200g+味噌汁)", category: "balance", p: 42.0, f: 5.5, c: 78.0, favorite: false },
  { id: "b2", name: "海鮮丼 (並盛)", category: "balance", p: 32.0, f: 8.0, c: 88.0, favorite: false },
  { id: "b3", name: "牛丼 (並盛)", category: "balance", p: 20.0, f: 25.0, c: 92.0, favorite: false },
  { id: "b4", name: "ざるそば 1人前", category: "balance", p: 14.0, f: 2.0, c: 58.0, favorite: false }
];

// APIキー未設定時でも即座に使えるローカル栄養辞書
const LOCAL_FOOD_DICTIONARY = [
  { keywords: ["サラダチキン"], name: "サラダチキン", p: 24.0, f: 1.5, c: 1.0 },
  { keywords: ["鶏むね", "鶏胸"], name: "鶏むね肉(150g)", p: 35.0, f: 2.3, c: 0.0 },
  { keywords: ["鶏もも", "鶏腿"], name: "鶏もも肉(150g)", p: 28.0, f: 14.0, c: 0.0 },
  { keywords: ["おにぎり", "おむすび"], name: "おにぎり1個", p: 3.0, f: 0.5, c: 39.0 },
  { keywords: ["白米", "ご飯", "ごはん"], name: "白米(200g)", p: 5.0, f: 0.6, c: 74.0 },
  { keywords: ["ゆで卵", "卵", "たまご"], name: "卵1個", p: 6.2, f: 5.1, c: 0.2 },
  { keywords: ["プロテイン"], name: "プロテイン1杯", p: 22.0, f: 1.5, c: 3.0 },
  { keywords: ["餅", "もち"], name: "切り餅1個", p: 2.0, f: 0.3, c: 25.4 },
  { keywords: ["牛丼"], name: "牛丼並盛", p: 20.0, f: 25.0, c: 92.0 },
  { keywords: ["ラーメン"], name: "ラーメン1杯", p: 22.0, f: 24.0, c: 75.0 },
  { keywords: ["ブロッコリー"], name: "ブロッコリー(100g)", p: 4.3, f: 0.5, c: 5.2 },
  { keywords: ["バナナ"], name: "バナナ1本", p: 1.1, f: 0.2, c: 22.5 },
  { keywords: ["味噌汁"], name: "味噌汁1杯", p: 2.2, f: 0.8, c: 4.0 }
];
