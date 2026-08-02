/**
 * relationshipData — TypeScript port of the pure data + logic from
 * fate-ui-demo/app.js. Screens import from here to render the radar chart,
 * dimensions, match scores, scenes, example chats, and the chat unlock progress.
 *
 * Data is copied verbatim from the prototype. The only behavioural adaptation:
 * `chatUnlockState` takes `sentMessages` as an argument instead of reading a
 * module-level mutable, so it stays pure and React-friendly.
 */

// ---------- Types ----------

export type ElementName = '木' | '火' | '土' | '金' | '水'
export type UnlockKey = 'nickname' | 'interests' | 'avatar'

export interface UnlockStep {
  key: UnlockKey
  label: string
  threshold: number
}

export interface ChatMessage {
  /** true when the bubble is from "me" (right-aligned). */
  mine?: boolean
  text: string
}

/** A single radar/analysis dimension: [score 0-100, explanatory note]. */
export type Dimension = [score: number, note: string]

export interface RelationshipMode {
  /** Icon symbol name (see IconSprite): 'heart' | 'user' | 'spark'. */
  icon: string
  title: string
  /** Five-element relation label, e.g. '生我' / '同我' / '我生' / '克我' / '我克'. */
  elements: string
  description: string
  /** The counterpart's element. */
  other: ElementName
  relation: string
  explanation: string
  keywords: string[]
  /** The two heavenly-stem candidates for this mode, e.g. ['丙火', '丁火']. */
  candidates: [string, string]
  flow: string
  pace: string
  reminder: string
  score: number
  scoreLabel: string
  scoreSummary: string
  reasons: string[]
  scenes: string[]
  advice: string
  /** Exactly five dimensions, in order: 吸引力/支持力/稳定性/成长性/默契性. */
  dimensions: Dimension[]
  promptCategory: string
  promptHint: string
  followups: string[]
  prompts: string[]
  chat: ChatMessage[]
}

export interface PeerProfile {
  mbti: string
  chips: string[]
  /** May contain a <br> tag (rendered as HTML in the prototype). */
  bio: string
  recent: string
  want: string
}

export interface ChatUnlockState {
  /** Clamped 4..10 progress value shown on the unlock track. */
  progress: number
  earnedPoints: number
  nickname: boolean
  interests: boolean
  avatar: boolean
  nextLabel: string
}

// ---------- Constants ----------

/** The user's own day-master element in the prototype demo. */
export const selfElement: ElementName = '土'

export const unlockSteps: UnlockStep[] = [
  { key: 'nickname', label: '昵称', threshold: 6 },
  { key: 'interests', label: '兴趣标签', threshold: 8 },
  { key: 'avatar', label: '头像', threshold: 10 },
]

// ---------- Chat unlock scoring (pure) ----------

const normalizeChatText = (value: unknown): string =>
  String(value || '')
    .toLocaleLowerCase('zh-CN')
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')

const lowSignalMessage =
  /^(?:你好|嗨|哈喽|hi|hello|在吗|哈+|好的?|嗯+|哦+|ok|okay|test|测试|谢谢|收到|可以|行)$/i
const selfDisclosure = /(?:我|我的|自己|对我来说)/
const disclosureSignals = [
  /(?:喜欢|热爱|兴趣|习惯|常常|经常|平时|旅行|摄影|音乐|电影|阅读|读书|运动|跑步|咖啡|做饭|游戏)/,
  /(?:去过|做过|经历|曾经|后来|上周|昨天|小时候|第一次|遇到|发生|记得)/,
  /(?:觉得|感到|感觉|让我|在意|害怕|开心|难过|焦虑|期待|希望|最看重|舒服|放松|压力)/,
  /(?:想|准备|计划|正在|目标|打算|以后|未来|自律|学习|工作)/,
]
const detailSignal = /(?:因为|所以|但是|不过|每周|每天|那次|时候|之后|后来|最近|上周|昨天|周末)/

/**
 * Scores a single chat message's contribution to unlock progress (0 | 1 | 2).
 * `previous` is the list of earlier messages, used to reject duplicates.
 */
export const messageContribution = (value: unknown, previous: string[] = []): number => {
  const message = String(value || '').trim()
  const normalized = normalizeChatText(message)
  if (!normalized || lowSignalMessage.test(normalized)) return 0
  if (previous.some((item) => normalizeChatText(item) === normalized)) return 0

  const signalCount = disclosureSignals.filter((pattern) => pattern.test(message)).length
  const isPersonalSharing = selfDisclosure.test(message) && signalCount > 0
  const hasRichDetail = signalCount >= 2 || (normalized.length >= 14 && detailSignal.test(message))
  return isPersonalSharing || hasRichDetail ? 2 : 1
}

/**
 * Computes the unlock state from the list of messages the user has sent.
 * (Adapted from app.js, where it read a module-level `sentMessages`.)
 */
export const chatUnlockState = (sentMessages: string[] = []): ChatUnlockState => {
  const earnedPoints = sentMessages.reduce(
    (total, message, index) => total + messageContribution(message, sentMessages.slice(0, index)),
    0,
  )
  const progress = Math.min(10, 4 + earnedPoints)
  const unlocked = Object.fromEntries(
    unlockSteps.map((step) => [step.key, progress >= step.threshold]),
  ) as Record<UnlockKey, boolean>
  const next = unlockSteps.find((step) => !unlocked[step.key])
  return {
    progress,
    earnedPoints,
    ...unlocked,
    nextLabel: next ? `继续分享，解锁${next.label}` : '已解锁全部资料',
  }
}

// ---------- Relationship modes (5) ----------

export const relationshipModes: RelationshipMode[] = [
  {
    icon: 'heart',
    title: '温和滋养',
    elements: '生我',
    description: '偏好相生关系，互相支持',
    other: '火',
    relation: '相生关系',
    explanation: '火能温养厚土，让你感到被理解，也更有安全感。',
    keywords: ['滋养支持', '稳定安心', '彼此照亮'],
    candidates: ['丙火', '丁火'],
    flow: '火生土',
    pace: '温暖靠近',
    reminder: '多表达感受',
    score: 86,
    scoreLabel: '温柔契合',
    scoreSummary: '对方的热度能融化你的防备，你的稳定也会让关系慢慢沉下来。',
    reasons: ['对方善于给予回应', '你让陪伴变得可靠'],
    scenes: ['分享日常', '一起散步', '互相打气'],
    advice: '别只顾着照顾对方，也把自己的需要说出来。',
    dimensions: [
      [82, '火的热情主动，恰好补上你不易开口的部分，靠近会很自然。'],
      [90, '对方善于回应情绪，你提供可靠的陪伴，彼此都接得住。'],
      [85, '火生土，相处越久越沉稳，安全感会一点点累积。'],
      [78, '关系偏舒适，偶尔一起尝试新事物，避免原地打转。'],
      [80, '你们对"被照顾"的理解相近，默契往往藏在小事里。'],
    ],
    promptCategory: '日常陪伴',
    promptHint: '从一件今天的小事开始，最容易聊出真实感受。',
    followups: ['什么时刻会让你放松？', '你最近被谁温柔对待过？'],
    prompts: ['最近哪件小事让你觉得特别被理解？', '你心里最舒服的陪伴方式是什么？'],
    chat: [
      { mine: true, text: '朋友记得我随口提过的展览，特地约我去 ✨' },
      { text: '这种"被记住"的感觉真的很戳人' },
      { text: '我是上周加班，朋友顺路送来一碗热汤 🍲' },
      { mine: true, text: '好温暖，你身边的人都好用心' },
      { text: '哈哈对，所以我也想成为这样的人' },
    ],
  },
  {
    icon: 'user',
    title: '同频共鸣',
    elements: '同我',
    description: '偏好同类共鸣，节奏接近',
    other: '土',
    relation: '同类关系',
    explanation: '同为土性，容易在价值观和生活节奏上找到共鸣。',
    keywords: ['同频默契', '踏实可靠', '共同积累'],
    candidates: ['己土', '戊土'],
    flow: '土土同气',
    pace: '慢热稳进',
    reminder: '保留新鲜感',
    score: 84,
    scoreLabel: '同频稳定',
    scoreSummary: '你们都重视踏实和积累，慢一点反而能把默契聊得更深。',
    reasons: ['生活节奏接近', '都愿意把关系做实'],
    scenes: ['一起学习', '交换书单', '规划周末'],
    advice: '固定节奏之外，偶尔留一点即兴，关系会更有新鲜感。',
    dimensions: [
      [74, '同类相处像老友，吸引不算强烈，但胜在自然舒服。'],
      [82, '你们都愿意把事情做实，答应过的事很少落空。'],
      [92, '双土同气，是五种关系里最稳的一种，少有大起大落。'],
      [72, '节奏太像容易缺少刺激，需要主动制造一点新鲜感。'],
      [90, '价值观与生活习惯接近，常常一个眼神就懂。'],
    ],
    promptCategory: '生活节奏',
    promptHint: '聊聊最近正在慢慢完成的事，很容易找到共同点。',
    followups: ['你最近在坚持什么？', '什么小事最有成就感？'],
    prompts: ['最近想慢慢完成的一件事是什么？', '你最看重关系里的哪一种默契？'],
    chat: [
      { mine: true, text: '想把书架上落灰的书一本本读完 📚' },
      { text: '好巧，我在慢慢练一套茶具的手法 🍵' },
      { mine: true, text: '感觉我们节奏很像，都不着急' },
      { text: '嗯，慢慢来反而更容易坚持下去' },
    ],
  },
  {
    icon: 'spark',
    title: '互相推动',
    elements: '我生',
    description: '接受一定冲突，彼此促进成长',
    other: '金',
    relation: '相生关系',
    explanation: '土生金，你提供稳定根基，对方带来表达与创造的光芒。',
    keywords: ['共同创造', '互相成就', '落地成长'],
    candidates: ['庚金', '辛金'],
    flow: '土生金',
    pace: '灵感落地',
    reminder: '给彼此舞台',
    score: 88,
    scoreLabel: '高度契合',
    scoreSummary: '你稳住方向，对方点亮表达，适合一起把灵感做成结果。',
    reasons: ['你提供稳定根基', '对方带来表达与创造'],
    scenes: ['一起做计划', '交换灵感', '完成小项目'],
    advice: '先确认目标，再各自推进；需要帮助时直接说出来。',
    dimensions: [
      [85, '你欣赏对方的表达与才华，对方看重你的踏实，彼此仰慕。'],
      [84, '土生金，你的支持能实打实地变成对方的底气。'],
      [80, '关系围绕共同目标展开，有事一起做时最稳固。'],
      [93, '一个稳方向、一个出创意，最容易把想法做成结果。'],
      [82, '属于配合式默契，会在一次次协作中越磨越顺。'],
    ],
    promptCategory: '共同目标',
    promptHint: '可以从最近想落地的小计划聊起。',
    followups: ['你会从哪一步开始？', '最近在坚持什么？'],
    prompts: ['最近有什么想法，特别想把它变成现实？', '如果现在可以学会一项新技能，你会选什么？'],
    chat: [
      { mine: true, text: '我想变得更自律一点 ✨' },
      { text: '我也是！我们一起加油 💪' },
      { mine: true, text: '你有什么坚持下来的小方法吗？' },
      { text: '把目标拆小，每天完成一点就打卡 ✅' },
    ],
  },
  {
    icon: 'spark',
    title: '火花碰撞',
    elements: '克我',
    description: '偏好强烈吸引，激发更多火花',
    other: '木',
    relation: '相克关系',
    explanation: '木能疏土，差异会带来张力，也会推动你打开新的可能。',
    keywords: ['差异吸引', '彼此推动', '共同成长'],
    candidates: ['甲木', '乙木'],
    flow: '木疏土',
    pace: '彼此推动',
    reminder: '留出空间',
    score: 81,
    scoreLabel: '成长互补',
    scoreSummary: '差异带来新的视角，你们适合把一个想法拆开，一起推进。',
    reasons: ['你擅长稳定节奏', '对方擅长打开可能'],
    scenes: ['共创计划', '尝试新体验', '互相打卡'],
    advice: '给建议前先问问对方需要什么，支持才不会变成安排。',
    dimensions: [
      [90, '差异带来强烈的新鲜感，是五种关系里火花最足的。'],
      [74, '视角不同，支持方式也不同，先听懂再出手更有效。'],
      [70, '张力是把双刃剑，约定好表达方式，冲突才会变成推力。'],
      [88, '木疏土，对方会不断带你打开新的可能。'],
      [72, '默契需要时间，把分歧聊透一次，理解就深一层。'],
    ],
    promptCategory: '成长计划',
    promptHint: '从一个具体目标聊起，比泛泛谈理想更容易接住话。',
    followups: ['你会先做哪一步？', '谁最能推动你行动？'],
    prompts: ['最近最想实现的一个计划是什么？', '你会怎样鼓励朋友跳出舒适区？'],
    chat: [
      { mine: true, text: '想攒一次说走就走的川西自驾 🚗' },
      { text: '这条路线我研究过！正好在学规划' },
      { mine: true, text: '那你负责路线，我负责找好吃的？' },
      { text: '成交！感觉我们会互相怂恿 哈哈' },
    ],
  },
  {
    icon: 'heart',
    title: '随缘探索',
    elements: '我克',
    description: '由系统综合推荐，不设偏好',
    other: '水',
    relation: '相克关系',
    explanation: '土能制水，你的稳定可以承接对方的流动，形成互补平衡。',
    keywords: ['互补平衡', '稳定流动', '相互调和'],
    candidates: ['壬水', '癸水'],
    flow: '土克水',
    pace: '动静平衡',
    reminder: '避免替对方决定',
    score: 78,
    scoreLabel: '互补有火花',
    scoreSummary: '你的稳定可以承接对方的流动，边界清楚时，差异会变成吸引力。',
    reasons: ['你能提供安定感', '对方带来流动与想象'],
    scenes: ['交换旅行清单', '探索新店', '分享风景'],
    advice: '给彼此选择的余地，先听完想法，再一起决定怎么走。',
    dimensions: [
      [80, '一动一静的互补感，会让彼此忍不住多看一眼。'],
      [78, '你给对方安定的岸，对方带你看流动的风景。'],
      [76, '土克水，边界清晰时最稳定，越想掌控越容易失衡。'],
      [82, '对方的灵活会松动你的固定思维，视野一起变宽。'],
      [75, '节奏不同，默契来自互相迁就出的"第三种节奏"。'],
    ],
    promptCategory: '放松去处',
    promptHint: '从喜欢的地方和生活节奏聊起，轻松又不失深度。',
    followups: ['你会选山还是海？', '什么地方最能让你放松？'],
    prompts: ['你最想去的一处能让人放松的地方是哪里？', '哪一种生活节奏会让你感到最自在？'],
    chat: [
      { mine: true, text: '海边吧，光是听海浪就很解压 🌊' },
      { text: '我喜欢山里的溪流，安静又自在' },
      { mine: true, text: '一动一静，好像还挺互补的' },
      { text: '哈哈那下次交换一份推荐清单呀' },
    ],
  },
]

// ---------- Peer profiles (shown after unlock, keyed by the peer's element) ----------

export const peerProfiles: Record<ElementName, PeerProfile> = {
  '木': {
    mbti: 'INFP',
    chips: ['喜欢旅行', '摄影', '自然'],
    bio: '喜欢旅行、咖啡、摄影和自然～<br>希望遇到能一起探索世界的人 ✨',
    recent: '在计划一次山野徒步',
    want: '能一起探索世界、也聊得来的人',
  },
  '火': {
    mbti: 'ENFP',
    chips: ['现场音乐', 'Citywalk', '美食探店'],
    bio: '热爱现场音乐和一切热闹的小事～<br>相信好的关系会互相点亮 ✨',
    recent: '在筹备朋友的生日惊喜',
    want: '能一起把日子过得热气腾腾的人',
  },
  '土': {
    mbti: 'ISFJ',
    chips: ['烘焙', '阅读', '养植物'],
    bio: '喜欢烘焙、读书和阳台上的植物～<br>慢热，但认定了就很长情 ✨',
    recent: '在慢慢读完一套喜欢的书',
    want: '愿意把关系经营得踏实的人',
  },
  '金': {
    mbti: 'INTJ',
    chips: ['设计', '手账', '极简生活'],
    bio: '做设计的，喜欢把想法变成作品～<br>欣赏认真生活、说到做到的人 ✨',
    recent: '在打磨一个自己的小作品',
    want: '能互相成就、一起变好的人',
  },
  '水': {
    mbti: 'INFJ',
    chips: ['游泳', '旅行 Vlog', '散文'],
    bio: '喜欢水边的一切，安静又爱想象～<br>希望被理解，也愿意慢慢靠近 ✨',
    recent: '在整理旅行拍下的照片',
    want: '聊得来、也留得住的人',
  },
}
