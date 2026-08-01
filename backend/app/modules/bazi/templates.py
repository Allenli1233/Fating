PERSONALITY_NAMES = {
    ("甲", "strong"): "参天甲木",
    ("甲", "weak"): "新芽甲木",
    ("乙", "strong"): "青藤乙木",
    ("乙", "weak"): "花枝乙木",
    ("丙", "strong"): "烈阳丙火",
    ("丙", "weak"): "晨光丙火",
    ("丁", "strong"): "灯塔丁火",
    ("丁", "weak"): "烛光丁火",
    ("戊", "strong"): "高山戊土",
    ("戊", "weak"): "原野戊土",
    ("己", "strong"): "沃土己土",
    ("己", "weak"): "田园己土",
    ("庚", "strong"): "锋刃庚金",
    ("庚", "weak"): "矿石庚金",
    ("辛", "strong"): "珠玉辛金",
    ("辛", "weak"): "月光辛金",
    ("壬", "strong"): "江海壬水",
    ("壬", "weak"): "溪流壬水",
    ("癸", "strong"): "润雨癸水",
    ("癸", "weak"): "晨露癸水",
}

# 保留按 5 元素共享的旧文案，供需要粗粒度描述的场景兜底使用。
ELEMENT_SUMMARIES = {
    "木": "重视成长与方向，也愿意为关系投入持续的行动。",
    "火": "表达直接而有感染力，容易为关系带来热度与勇气。",
    "土": "看重稳定和承诺，习惯用可靠的行动建立信任。",
    "金": "边界清晰、判断敏锐，希望关系保持坦诚和品质感。",
    "水": "感受细腻、适应力强，擅长观察关系中的微妙变化。",
}

# 按 (日主 × 身强/身弱) = 20 型提供差异化内容：
# summary（性格倾向）、relationship_energy（适合的关系能量）、communication_tip（沟通注意事项）。
# 措辞统一使用「倾向 / 可能 / 适合探索」，不做宿命化结论，也不含攻击性表达。
PERSONALITY_CONTENT: dict[tuple[str, str], dict[str, str]] = {
    ("甲", "strong"): {
        "summary": "目标感强、内心笃定，倾向于主动承担，为在乎的人撑起方向感。",
        "relationship_energy": "适合探索能彼此欣赏、也愿意留给你成长空间的关系。",
        "communication_tip": "表达时可能偏向直接给建议，试着先多问一句对方的想法。",
    },
    ("甲", "weak"): {
        "summary": "温和向上、可塑性强，倾向于在被支持的环境里慢慢展开自己的方向。",
        "relationship_energy": "适合探索能给你稳定与鼓励、愿意陪你一起长大的关系。",
        "communication_tip": "需要时不妨主动说出期待，不必所有事都自己扛。",
    },
    ("乙", "strong"): {
        "summary": "柔韧而有耐力，倾向于用灵活的方式在关系里持续靠近。",
        "relationship_energy": "适合探索能相互借力、彼此成就的关系。",
        "communication_tip": "在意的事可以更直接说出口，避免只用暗示传达。",
    },
    ("乙", "weak"): {
        "summary": "细腻善解人意，倾向于用体贴为关系营造温柔的氛围。",
        "relationship_energy": "适合探索能珍惜你的细腻、给你安全感的关系。",
        "communication_tip": "不必过度迁就对方，也记得照顾自己的感受和需要。",
    },
    ("丙", "strong"): {
        "summary": "热情外放、能量充沛，倾向于用真诚与行动点亮关系。",
        "relationship_energy": "适合探索能接住你的热度、也愿意一起发光的关系。",
        "communication_tip": "情绪上头时先缓一拍，给对方回应的节奏。",
    },
    ("丙", "weak"): {
        "summary": "温暖含蓄、心思细腻，倾向于用一点一滴的关心慢慢升温。",
        "relationship_energy": "适合探索能耐心陪伴、让你放心表达的关系。",
        "communication_tip": "想靠近时可以更主动一些，别让善意藏得太深。",
    },
    ("丁", "strong"): {
        "summary": "专注而有洞察，倾向于在关系里做那个稳定照亮方向的人。",
        "relationship_energy": "适合探索能与你深谈、彼此照亮的关系。",
        "communication_tip": "别把心事都自己消化，也给对方一起分担的机会。",
    },
    ("丁", "weak"): {
        "summary": "温柔内敛、重视陪伴，倾向于在安静的相处中传递暖意。",
        "relationship_energy": "适合探索节奏舒缓、能安心相守的关系。",
        "communication_tip": "感到被忽略时，试着说出来，而不是默默退开。",
    },
    ("戊", "strong"): {
        "summary": "沉稳可靠、有担当，倾向于用踏实的行动为关系兜底。",
        "relationship_energy": "适合探索看重承诺、愿意共建长期的关系。",
        "communication_tip": "别只用行动表达，偶尔也把心里的感受说出来。",
    },
    ("戊", "weak"): {
        "summary": "包容平和、随和踏实，倾向于在轻松的相处中慢慢积累信任。",
        "relationship_energy": "适合探索节奏自在、彼此不设防的关系。",
        "communication_tip": "有需求时可以更明确表达，别都自己默默承受。",
    },
    ("己", "strong"): {
        "summary": "细致体贴、善于照料，倾向于用滋养式的付出经营关系。",
        "relationship_energy": "适合探索懂得感恩你的付出、也愿意回应的关系。",
        "communication_tip": "付出时也留意自己的边界，别把自己耗空。",
    },
    ("己", "weak"): {
        "summary": "温润务实、心思柔软，倾向于在细水长流中慢慢建立亲密。",
        "relationship_energy": "适合探索踏实温和、能给你安全感的关系。",
        "communication_tip": "遇到分歧时不必一味退让，把想法讲清楚更好。",
    },
    ("庚", "strong"): {
        "summary": "果断直率、重情义，倾向于用坦荡和担当去赢得信任。",
        "relationship_energy": "适合探索欣赏你直爽、能坦诚相待的关系。",
        "communication_tip": "语气可以更柔和一些，让在意藏进温度里。",
    },
    ("庚", "weak"): {
        "summary": "内在坚定、慢热务实，倾向于在被理解之后才展露真实的自己。",
        "relationship_energy": "适合探索有耐心、愿意慢慢走近你的关系。",
        "communication_tip": "别把外壳绷得太紧，适度示弱反而更容易靠近。",
    },
    ("辛", "strong"): {
        "summary": "审美敏锐、注重品质，倾向于在关系里追求默契与精致。",
        "relationship_energy": "适合探索懂得欣赏你、彼此审美契合的关系。",
        "communication_tip": "对细节的在意不妨说明缘由，避免被误读为挑剔。",
    },
    ("辛", "weak"): {
        "summary": "清雅敏感、心思细腻，倾向于用温柔而有分寸的方式相处。",
        "relationship_energy": "适合探索温柔体贴、能读懂你情绪的关系。",
        "communication_tip": "受伤时试着直接表达，而不是默默拉开距离。",
    },
    ("壬", "strong"): {
        "summary": "视野开阔、包容多变，倾向于用自由和活力带动关系。",
        "relationship_energy": "适合探索能与你一起闯、也尊重彼此空间的关系。",
        "communication_tip": "重要承诺记得给对方明确的回应，减少不确定感。",
    },
    ("壬", "weak"): {
        "summary": "灵动随和、适应力强，倾向于在自然流动的相处中慢慢靠近。",
        "relationship_energy": "适合探索轻松自在、彼此包容的关系。",
        "communication_tip": "遇到问题别急着回避，停下来聊清楚更安心。",
    },
    ("癸", "strong"): {
        "summary": "感受深细、富有共情，倾向于用细腻的体察去滋润关系。",
        "relationship_energy": "适合探索情感深度契合、能彼此走心的关系。",
        "communication_tip": "想太多时不妨直接确认，别独自揣测对方心思。",
    },
    ("癸", "weak"): {
        "summary": "纯净敏感、温柔安静，倾向于在被呵护中慢慢敞开内心。",
        "relationship_energy": "适合探索温暖稳定、能给你踏实感的关系。",
        "communication_tip": "把需要说出口，别让委屈悄悄积攒起来。",
    },
}

