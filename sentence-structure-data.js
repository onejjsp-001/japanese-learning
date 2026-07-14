/*
 * “句子结构”模块的唯一数据源。
 * 页面只保存 ID 引用；主题、句型、成分、拆解句和练习均只定义一次。
 */
(function () {
  "use strict";

  const example = (jp, kana, zh, breakdown = [], segments = []) => ({ jp, kana, zh, breakdown, segments });
  const segment = (text, role, module = "", target = "") => ({ text, role, module, target });
  const mistake = (wrong, correct, reason) => ({ wrong, correct, reason });
  const topic = (id, category, title, summary, structures, diagram, examples, options = {}) => ({
    id, category, title, summary, structures, diagram, examples,
    ordering: options.ordering || "先找句尾谓语，再根据助词判断前面各成分的关系。",
    omissions: options.omissions || "上下文明确的主题、主体或对象可以省略，但谓语承担的判断仍然存在。",
    mistakes: options.mistakes || [],
    similar: options.similar || [],
    relatedTopics: options.relatedTopics || [],
    particleLinks: options.particleLinks || [],
    verbLinks: options.verbLinks || [],
    stateLinks: options.stateLinks || [],
    tags: options.tags || [],
    practice: options.practice || "先圈出句尾谓语，再给其余成分标上角色。"
  });
  const slot = (role, label, particle, optional, note) => ({ role, label, particle, optional, note });
  const pattern = (id, name, purpose, structure, slots, examples, options = {}) => ({
    id, name, category: "基础句型", purpose, pattern: structure, slots, examples,
    ordering: options.ordering || "成分可因语境调整，但基础学习时让谓语位于句尾。",
    omissions: options.omissions || "已经明确的主题等成分可以省略。",
    mistakes: options.mistakes || [], similar: options.similar || [],
    relatedTopics: options.relatedTopics || [], particleLinks: options.particleLinks || [],
    verbLinks: options.verbLinks || [], stateLinks: options.stateLinks || [],
    tags: options.tags || ["基础", "日常高频"], practice: options.practice || "替换一个成分，保持助词关系和句尾谓语不变。"
  });
  const component = (id, name, particles, guide, omittable, examples, notes, mistakes, options = {}) => ({
    id, name, category: "句子成分", commonParticles: particles, positionGuide: guide, omittable,
    examples, notes, mistakes, relatedPatterns: options.relatedPatterns || [], particleLinks: options.particleLinks || [],
    relatedTopics: options.relatedTopics || [], tags: options.tags || []
  });

  const coreTopics = [
    topic("predicate-core", "句子的核心", "什么是谓语", "日语句子的中心通常位于句尾，谓语承担动作、性质、状态或判断。",
      ["补充成分＋谓语", "谓语＝动词／い形容词／な形容词＋だ・です／名词＋だ・です"], "前面的成分 ──关系──→ 句尾谓语", [
        example("私は本を読みます。", "わたしは ほんを よみます。", "我读书。", ["本を：对象", "読みます：动词谓语"]),
        example("この部屋は広いです。", "この へやは ひろいです。", "这个房间很宽敞。", ["この部屋は：主题", "広いです：い形容词谓语"]),
        example("この町は静かです。", "この まちは しずかです。", "这座城市很安静。", ["静かです：な形容词谓语"]),
        example("私は学生です。", "わたしは がくせいです。", "我是学生。", ["学生です：名词谓语"])
      ], { mistakes: [mistake("只找句首的‘主语’", "先找句尾谓语", "日语常省略主语，句尾更能决定整句含义。"), mistake("听到前半句就判断肯定或否定", "听到句尾再确定", "否定、过去和礼貌通常由词尾表达。")], relatedTopics: ["sentence-ending", "long-predicate"], verbLinks: ["dictionary-form", "masu-form"], stateLinks: ["i-adjective-overview", "na-adjective-overview", "noun-predicate"], tags: ["谓语", "句尾", "动词", "形容词", "判断"] }),
    topic("basic-skeleton", "句子的核心", "日语句子的基本骨架", "日语不是机械的固定 SOV，而是由助词标记关系、由句尾谓语收束。",
      ["补充成分＋补充成分＋谓语", "主题＋时间＋地点＋对象＋谓语"], "主题 → 时间 → 地点 → 对象 → 谓语", [
        example("私は毎日図書館で日本語を勉強します。", "わたしは まいにち としょかんで にほんごを べんきょうします。", "我每天在图书馆学习日语。", ["私は：主题", "毎日：时间", "図書館で：动作地点", "日本語を：对象", "勉強します：谓语"]),
        example("明日、学校へ行きます。", "あした、がっこうへ いきます。", "明天去学校。", ["明日：时间背景", "学校へ：方向", "行きます：谓语"])
      ], { ordering: "常见顺序帮助组织信息，但时间、地点等可根据重点前置；谓语通常留在句尾。", mistakes: [mistake("把骨架当作唯一词序", "把它当作中性参考顺序", "助词使部分成分可以移动。"), mistake("私は勉強します日本語を。", "私は日本語を勉強します。", "基础完整句中把对象放在谓语前。")], relatedTopics: ["components-particles", "basic-word-order"], particleLinks: ["wa", "de", "wo"], tags: ["基本骨架", "SOV", "语序", "助词"] }),
    topic("topic-vs-subject", "句子的核心", "主题与主体", "は先设定谈论范围，が把与谓语直接相关的主体放到焦点；二者不能简单都叫主语。",
      ["主题＋は＋说明", "主体＋が＋谓语"], "Aは：关于A　／　Aが：是A做、A存在或A呈现状态", [
        example("私は学生です。", "わたしは がくせいです。", "说到我，我是学生。"),
        example("私が学生です。", "わたしが がくせいです。", "（回答谁是学生）是我。"),
        example("誰が来ましたか。田中さんが来ました。", "だれが きましたか。たなかさんが きました。", "谁来了？田中来了。")
      ], { ordering: "主题常在较前位置建立范围；疑问词主体及其回答通常用が。", omissions: "话题已经明确时，は短语常被省略。", mistakes: [mistake("把は永远翻译成‘是’", "先判断它是否在设定主题或对比", "は不是汉语系词。"), mistake("誰は来ましたか。", "誰が来ましたか。", "未知主体处于焦点时使用が。")], similar: ["は与が"], particleLinks: ["wa", "ga"], relatedTopics: ["known-new", "wa-contrast-order"], tags: ["主题", "主体", "は和が", "焦点"] }),
    topic("components-particles", "句子的核心", "句子成分与助词", "助词像关系标签，告诉听者名词与句尾谓语之间是什么关系。",
      ["名词＋助词＋……＋谓语", "同一个助词可能标记多种关系"], "名词［助词］ ──角色──→ 谓语", [
        example("七時に家を出て、電車で学校へ行きます。", "しちじに いえを でて、でんしゃで がっこうへ いきます。", "七点离家，坐电车去学校。", ["七時に：时间点", "家を：离开点", "電車で：手段", "学校へ：方向"]),
        example("図書館で本を読みます。", "としょかんで ほんを よみます。", "在图书馆读书。", ["図書館で：动作地点", "本を：动作对象"])
      ], { mistakes: [mistake("只靠中文介词选择助词", "观察谓语与名词的关系", "同一个中文‘在’可能对应に或で。"), mistake("认为一个助词只有一种意思", "按地点、对象、方向等关系分类", "に、で、を等都有多种功能。")], relatedTopics: ["basic-skeleton"], particleLinks: ["wa", "ga", "wo", "ni", "de", "e", "to", "kara", "made", "yori"], tags: ["句子成分", "助词", "关系"] }),
    topic("sentence-ending", "句子的核心", "日语的句尾原则", "谓语及其词尾通常在句尾决定动作、时间、肯否和礼貌程度。",
      ["前置信息＋谓语词干＋时态／否定／礼貌词尾", "読みませんでした＝读＋否定＋过去＋礼貌"], "先听前面条件 → 最后由句尾确定判断", [
        example("昨日は行きませんでした。", "きのうは いきませんでした。", "昨天没有去。"),
        example("田中さんも来るかもしれません。", "たなかさんも くるかもしれません。", "田中可能也会来。")
      ], { ordering: "基础完整句让中心谓语位于句尾；口语追加说明和倒装不是初学阶段的标准模板。", mistakes: [mistake("私は行きます明日学校に。", "私は明日学校に行きます。", "把时间、目标放在中心谓语前更符合基础中性语序。"), mistake("听到来る就断定一定来", "听完かもしれません", "句尾可能把判断变为推测。")], verbLinks: ["masu-form", "nai-form", "ta-form"], relatedTopics: ["predicate-core", "near-predicate"], tags: ["句尾", "肯定", "否定", "时态", "礼貌"] }),
    topic("ellipsis-context", "句子的核心", "省略与上下文", "日语经常省略上下文已经明确的主题、主体和对象；省略不等于这些关系不存在。",
      ["（私は）（朝ご飯を）もう食べました。", "问：行きますか。答：行きます。"], "上下文中的已知成分 → 隐藏　／　新判断 → 保留", [
        example("今日学校に行きます。", "きょう がっこうに いきます。", "今天去学校。（谁去由上下文判断）"),
        example("もう食べました。", "もう たべました。", "已经吃了。（谁、吃什么需从上下文恢复）")
      ], { omissions: "主题、主体、对象都可能省略；脱离上下文时不一定能补出唯一答案。", mistakes: [mistake("私は朝起きます。私は朝ご飯を食べます。私は学校に行きます。", "朝起きて、朝ご飯を食べて、学校に行きます。", "同一人物持续行动时无需每句重复私は。"), mistake("看到无主语句就认为语法不完整", "结合前后文恢复隐藏成分", "日语依赖共享语境。")], relatedTopics: ["known-new", "main-subordinate"], particleLinks: ["wa", "ga", "wo"], tags: ["省略", "上下文", "主语省略", "隐藏成分"] })
  ];

  const expansionSpecs = [
    ["add-topic", "添加主题", "先说明接下来谈论谁或什么。", "主题＋は＋其余句子", "私はパンを食べます。", "わたしは パンを たべます。", "说到我，我吃面包。", ["wa"]],
    ["add-time", "添加时间", "把动作放进某个时间背景；并非所有时间词都使用に。", "时间（＋に）＋句子", "私は毎朝七時に起きます。", "わたしは まいあさ しちじに おきます。", "我每天早上七点起床。", ["ni"]],
    ["add-place", "添加地点", "动作地点用で，存在地点用に。", "地点で＋动作／地点に＋存在", "図書館で勉強します。", "としょかんで べんきょうします。", "在图书馆学习。", ["de", "ni"]],
    ["add-object", "添加对象", "把动作直接作用的对象放在を前。", "对象＋を＋他动词", "日本語の本を読みます。", "にほんごの ほんを よみます。", "读日语书。", ["wo"]],
    ["add-manner", "添加方式", "用で标工具、交通或语言，也可用副词说明动作方式。", "手段＋で／副词＋谓语", "電車で学校へ行きます。", "でんしゃで がっこうへ いきます。", "坐电车去学校。", ["de"]],
    ["add-reason", "添加原因", "把原因从句放在主句之前，再由主句谓语作最终判断。", "原因＋から／ので＋主句", "雨が降っているので、出かけません。", "あめが ふっているので、でかけません。", "因为下雨，所以不出门。", ["node", "kara"]],
    ["add-purpose", "添加目的", "移动目的常用に，意志性目标可用ために。", "目的＋に＋移动／目的从句＋ために＋主句", "本を買いに駅前へ行きます。", "ほんを かいに えきまえへ いきます。", "去车站前买书。", ["ni", "e"]],
    ["add-modifier", "添加修饰语", "修饰语放在被修饰名词前，动词修饰名词时通常使用普通形。", "修饰语＋名词", "昨日買った本を読みます。", "きのう かった ほんを よみます。", "读昨天买的书。", ["no"]],
    ["add-clause", "添加从句", "先完成从句内部关系，再用连接形式接到主句。", "从句＋连接形式＋主句", "時間があれば、いっしょに行きましょう。", "じかんが あれば、いっしょに いきましょう。", "如果有时间，一起去吧。", ["ga"]],
    ["simple-to-complex", "简单句到复杂句", "从最小谓语开始，逐步加入对象、主题、时间、地点和修饰从句。", "谓语 → 对象＋谓语 → 完整句 → 从句＋完整句", "私は毎朝、学校へ行く前に家でパンを食べます。", "わたしは まいあさ、がっこうへ いく まえに いえで パンを たべます。", "我每天早上去学校前在家吃面包。", ["wa", "e", "ni", "de", "wo"]]
  ];
  const expansionTopics = expansionSpecs.map(([id, title, summary, structure, jp, kana, zh, particleLinks]) => topic(
    id, "句子扩展", title, summary, [structure], "基础谓语 → 添加一个有明确作用的成分 → 检查助词与位置", [
      example(jp, kana, zh)
    ], { mistakes: [mistake("新增成分但不标关系", "为名词选择合适助词", "位置可以调整，关系必须清楚。")], relatedTopics: ["basic-skeleton", "simple-to-complex"].filter(value => value !== id), particleLinks, tags: [title, "扩展", "句子成分"] }
  ));

  // 第四组不是十篇同模板说明，而是十种不同的“从短句到长句”操作。
  const expansionLessonDetails = {
    "add-topic": {
      baseSentence: "パンを食べます。", addedPart: "私は", resultSentence: "私はパンを食べます。", role: "设定谈论范围",
      rules: ["は先告诉听者接下来在谈论什么，不等于每次都在强调动作主体。", "同一话题延续时，主题通常不重复。", "需要回答‘谁做’时，主体焦点更可能使用が。"],
      placement: ["中性顺序通常把主题放在句首。", "对比对象也可以用は前置，例如パンは食べます。"], omission: "上下文已经知道说话人在谈自己时，可以只说パンを食べます。",
      contrasts: [{ left: "私は学生です。", right: "私が学生です。", note: "前者设定主题；后者回答‘谁是学生’。" }],
      examples: [example("今日は家で勉強します。", "きょうは いえで べんきょうします。", "说到今天，我在家学习。"), example("この本はもう読みました。", "この ほんは もう よみました。", "这本书我已经读过了。")],
      mistakes: [mistake("私は朝起きます。私は朝ご飯を食べます。", "朝起きて、朝ご飯を食べます。", "同一话题持续时不必重复私は。")], practice: "把「七時に起きます」分别扩展成谈自己、谈弟弟的句子。"
    },
    "add-time": {
      baseSentence: "起きます。", addedPart: "毎朝七時に", resultSentence: "毎朝七時に起きます。", role: "建立发生时间",
      rules: ["七時、三月三日等具体时间点通常使用に。", "今日、明日、毎日、来週等相对时间或频率词通常不加に。", "时间可以放在主题前，也可以放在主题后。"],
      placement: ["昨日、私は学校へ行きました：先建立时间背景。", "私は昨日学校へ行きました：中性说明。"], omission: "问句已经限定时间时，回答可以省略时间成分。",
      contrasts: [{ left: "七時に起きます。", right: "毎日起きます。", note: "具体钟点用に；毎日通常不用に。" }],
      examples: [example("来週、京都へ行きます。", "らいしゅう、きょうとへ いきます。", "下周去京都。"), example("授業は九時に始まります。", "じゅぎょうは くじに はじまります。", "课九点开始。")],
      mistakes: [mistake("毎日に勉強します。", "毎日勉強します。", "频率词毎日通常不加に。")], practice: "判断「明日、八時、来年、毎週」哪些通常需要に。"
    },
    "add-place": {
      baseSentence: "本を読みます。", addedPart: "図書館で", resultSentence: "図書館で本を読みます。", role: "标记动作发生地点",
      rules: ["读、学习、吃饭等动作展开的地点使用で。", "人或物存在的位置使用に。", "移动的到达点使用に／へ，不能只按中文的‘在’选择。"],
      placement: ["地点通常位于对象和谓语之前。", "地点前置可以先建立场景：図書館では静かにしてください。"], omission: "地点已经由问句或现场语境确定时可以省略。",
      contrasts: [{ left: "図書館で勉強します。", right: "図書館に本があります。", note: "で是动作地点；に是存在地点。" }],
      examples: [example("公園で子どもが遊んでいます。", "こうえんで こどもが あそんでいます。", "孩子们正在公园玩。"), example("机の上に辞書があります。", "つくえの うえに じしょが あります。", "桌上有词典。")],
      mistakes: [mistake("学校に日本語を勉強します。", "学校で日本語を勉強します。", "勉強する是动作，场所用で。")], practice: "给「食べます」「います」「行きます」分别选择で、に或へ。"
    },
    "add-object": {
      baseSentence: "読みます。", addedPart: "日本語の本を", resultSentence: "日本語の本を読みます。", role: "标记动作直接作用的对象",
      rules: ["他动词的直接对象通常使用を。", "好き、分かる、できる等状态或能力表达常用が。", "を还可以标记经过或离开的场所。"],
      placement: ["对象通常靠近它所对应的动作谓语。", "对象用は前置时常带对比：魚は食べます。"], omission: "问句已给出对象或双方都知道对象时，可以省略。",
      contrasts: [{ left: "日本語を勉強します。", right: "日本語が分かります。", note: "动作对象用を；理解状态的对象常用が。" }],
      examples: [example("音楽を聞きながら歩きます。", "おんがくを ききながら あるきます。", "边听音乐边走路。"), example("この漢字が分かりません。", "この かんじが わかりません。", "我不懂这个汉字。")],
      mistakes: [mistake("日本語を分かります。", "日本語が分かります。", "分かる通常把理解对象标为が。")], practice: "判断「本＿読む」「日本語＿分かる」「道＿歩く」应使用什么助词。"
    },
    "add-manner": {
      baseSentence: "学校へ行きます。", addedPart: "電車で", resultSentence: "電車で学校へ行きます。", role: "说明手段或动作方式",
      rules: ["交通工具、工具、语言等手段常用で。", "ゆっくり、静かに等副词直接修饰谓语。", "一人で表示独自完成，也属于动作方式。"],
      placement: ["方式成分通常放在谓语前。", "方式前置时更突出方法：電車では行きません。"], omission: "方式不是句子成立所必需的成分，不重要时可以不说。",
      contrasts: [{ left: "電車で行きます。", right: "電車に乗ります。", note: "で表示交通手段；に标记乘上的对象。" }],
      examples: [example("箸でご飯を食べます。", "はしで ごはんを たべます。", "用筷子吃饭。"), example("先生はゆっくり話しました。", "せんせいは ゆっくり はなしました。", "老师慢慢地说了。")],
      mistakes: [mistake("日本語に話します。", "日本語で話します。", "使用某种语言说话时，语言是手段，用で。")], practice: "用「自転車」「日本語」「静かに」各扩展一个动作句。"
    },
    "add-reason": {
      baseSentence: "出かけません。", addedPart: "雨が降っているので、", resultSentence: "雨が降っているので、出かけません。", role: "给出主句判断的原因背景",
      rules: ["から较直接地表达说话人的理由。", "ので更像解释背景，通常较柔和。", "原因从句位于主句前，最终判断由主句句尾决定。"],
      placement: ["原因在前、结果在后是最清楚的基础结构。", "结果先说、之后补充原因属于会话中的追加说明。"], omission: "双方已经知道原因时，可以只保留主句；需要解释时再补原因。",
      contrasts: [{ left: "疲れたから、帰ります。", right: "体調が悪いので、休みます。", note: "から较直接；ので较像客观背景。" }],
      examples: [example("電車が遅れたので、授業に間に合いませんでした。", "でんしゃが おくれたので、じゅぎょうに まにあいませんでした。", "因为电车晚点，没赶上课。"), example("明日は早いから、もう寝ます。", "あしたは はやいから、もう ねます。", "因为明天要早起，我要睡了。")],
      mistakes: [mistake("雨ですので、行きませんから。", "雨なので、行きません。", "不要在一个简单原因结果句中无目的地叠加两个原因标记。")], practice: "分别用から和ので说明“今天不去”的理由，并比较语气。"
    },
    "add-purpose": {
      baseSentence: "駅前へ行きます。", addedPart: "本を買いに", resultSentence: "本を買いに駅前へ行きます。", role: "说明移动或行动的目的",
      rules: ["移动目的常用动词ます词干＋に＋移动动词。", "能够由说话人控制的目标常使用ために。", "能力、习惯或非意志状态的目标常使用ように。"],
      placement: ["目的短语放在实现它的移动或行动谓语之前。", "较长的目的从句可以置于句首建立行动目标。"], omission: "目的不是核心动作必须成分，不需要说明动机时可以省略。",
      contrasts: [{ left: "本を買いに行きます。", right: "日本で働くために勉強します。", note: "前者是移动目的；后者是意志性长期目标。" }],
      examples: [example("日本語が話せるように、毎日練習しています。", "にほんごが はなせるように、まいにち れんしゅうしています。", "为了能说日语，每天练习。"), example("友達に会いに東京へ来ました。", "ともだちに あいに とうきょうへ きました。", "为了见朋友来到了东京。")],
      mistakes: [mistake("日本語を話すに勉強します。", "日本語を話すために勉強します。", "普通目的从句不能直接用辞书形＋に。")], practice: "用「見ます」「働きます」「忘れません」分别选择に、ために或ように扩展句子。"
    },
    "add-modifier": {
      baseSentence: "本を読みます。", addedPart: "昨日買った", resultSentence: "昨日買った本を読みます。", role: "限定或描述后面的名词",
      rules: ["所有修饰语都位于被修饰名词之前。", "动词修饰名词时使用普通体，不使用ます形。", "从句内部的主体通常用が，也可以在部分场景用の。"],
      placement: ["修饰语必须紧靠它修饰的名词。", "先确定被修饰名词，再向前划出修饰范围。"], omission: "修饰语可以删除，但删除后名词指代范围会变宽。",
      contrasts: [{ left: "昨日買った本", right: "昨日買いました本", note: "名词前的动词修饰从句使用普通体。" }],
      examples: [example("日本に住んでいる友達から手紙が来ました。", "にほんに すんでいる ともだちから てがみが きました。", "住在日本的朋友来信了。"), example("母が作った料理はおいしかったです。", "ははが つくった りょうりは おいしかったです。", "妈妈做的饭很好吃。")],
      mistakes: [mistake("本、昨日買った", "昨日買った本", "日语修饰语必须放在名词前。")], practice: "把「人」「店」「映画」分别加上一个动词修饰从句。"
    },
    "add-clause": {
      baseSentence: "いっしょに行きましょう。", addedPart: "時間があれば、", resultSentence: "時間があれば、いっしょに行きましょう。", role: "设置主句成立的条件",
      rules: ["从句先形成自己的小句骨架，再用连接形式连接主句。", "从句内部通常使用普通体。", "整句最终时态、礼貌和态度主要由主句谓语承担。"],
      placement: ["条件、原因和时间从句通常位于主句前。", "引用从句和名词修饰从句会紧贴引用谓语或被修饰名词。"], omission: "从句提供的条件或背景已共享时，可以只说主句。",
      contrasts: [{ left: "時間があれば、行きます。", right: "時間があります。行きます。", note: "ば把两个独立判断组成条件关系。" }],
      examples: [example("駅に着いたら、電話してください。", "えきに ついたら、でんわして ください。", "到了车站请打电话。"), example("雨が降っても、試合はあります。", "あめが ふっても、しあいは あります。", "即使下雨也有比赛。")],
      mistakes: [mistake("時間があれば。行きます。", "時間があれば、行きます。", "条件从句不是独立句，应与主句连在一起。")], practice: "给「早く寝ます」分别添加原因、条件和时间从句。"
    },
    "simple-to-complex": {
      baseSentence: "食べます。", addedPart: "对象→地点→时间→主题→时间从句", resultSentence: "私は毎朝、学校へ行く前に家でパンを食べます。", role: "逐层建立完整信息结构",
      rules: ["先确定句尾谓语，再添加谓语需要的核心成分。", "随后添加时间、地点和方式等背景。", "最后加入修饰从句，并再次确认从句和主句边界。"],
      placement: ["食べます → パンを食べます → 家でパンを食べます。", "→ 毎朝家でパンを食べます → 学校へ行く前に……。"], omission: "删去背景成分后句子仍可成立，但信息会减少；谓语不能被无目的地删掉。",
      contrasts: [{ left: "家でパンを食べます。", right: "学校へ行く前に家でパンを食べます。", note: "后者加入时间从句，形成更完整的事件背景。" }],
      examples: [example("田中さんは昨日、仕事が終わってから駅前で友達と食事をしました。", "たなかさんは きのう、しごとが おわってから えきまえで ともだちと しょくじを しました。", "田中昨天工作结束后在车站前和朋友吃了饭。"), example("私は先生が勧めてくれた本を図書館で借りました。", "わたしは せんせいが すすめてくれた ほんを としょかんで かりました。", "我在图书馆借了老师推荐的书。")],
      mistakes: [mistake("想到什么就直接堆在谓语后面", "先搭骨架，再逐层放到谓语前", "扩展句子要维持助词关系和修饰边界。")], practice: "从「勉強します」开始，依次加入对象、地点、时间、原因和主题。"
    }
  };
  expansionTopics.forEach(item => Object.assign(item, expansionLessonDetails[item.id], { lessonType: "expansion", diagram: "", ordering: "", omissions: "" }));

  const orderSpecs = [
    ["basic-word-order", "基本语序", "常见中性骨架是主题、时间、同行者、地点、对象、方式、谓语，但不是唯一顺序。", "私は昨日、友達と図書館で日本語の本を静かに読みました。", "中性叙述"],
    ["time-position", "时间的位置", "时间常放在句首建立背景，也可位于主题后；具体时间点常用に。", "昨日、私は学校で先生に会いました。", "先建立时间背景"],
    ["place-position", "地点的位置", "地点前置可形成场景或对比，普通动作地点仍用で。", "学校で、私は昨日先生に会いました。", "先呈现地点"],
    ["known-new", "已知信息与新信息", "已知话题常在前，新信息通常由后面的谓语说明或通过が进入焦点。", "誰が来ましたか。田中さんが来ました。", "田中さん是新信息"],
    ["fronting", "成分前置", "时间、地点、对象可为对比或场景而前置，但需要语境支持。", "この本は、私は昨日読みました。", "对比‘这本书’"],
    ["near-predicate", "靠近谓语的成分", "靠近谓语的成分有时更容易得到焦点，但这不是无例外规则。", "私は昨日田中さんに会いました。", "田中さん靠近会う"],
    ["wa-contrast-order", "は的对比作用", "被は标记的成分可前置并形成对比范围。", "東京では働きますが、大阪では働きません。", "对比两个地点范围"],
    ["order-nuance", "语序变化与语感", "语法正确的多种语序可能分别突出时间、地点或对象。", "昨日、学校で先生に会いました。", "时间背景后进入事件"],
    ["unnatural-order", "不自然的语序", "助词让成分有弹性，但随意把补充成分放到完整谓语之后会使基础叙述生硬。", "私は明日学校に行きます。", "中性基础语序"]
  ];
  const orderTopics = orderSpecs.map(([id, title, summary, jp, focus]) => topic(id, "语序与重点", title, summary,
    ["信息背景＋核心成分＋句尾谓语"], "已知／背景 → 新信息 → 谓语", [
      example(jp, "", focus, [focus]),
      example("私は昨日学校で先生に会いました。", "わたしは きのう がっこうで せんせいに あいました。", "我昨天在学校见到了老师。")
    ], { ordering: summary, mistakes: id === "unnatural-order" ? [
      mistake("私は食べますパンを。", "私はパンを食べます。", "基础完整句中对象放在谓语前。"),
      mistake("私は行きます明日学校に。", "私は明日学校に行きます。", "口语追加说明不作为初学者的中性标准语序。"),
      mistake("学校に勉強します。", "学校で勉強します。", "动作发生地点使用で。"),
      mistake("教室で先生があります。", "教室に先生がいます。", "存在地点用に，人用います。"),
      mistake("本、昨日買った。", "昨日買った本。", "修饰语位于名词前。"),
      mistake("修饰从句里机械使用は", "从句主体通常使用が／の", "先确认是否真的需要对比主题。"),
      mistake("私は朝起きます。私は朝ご飯を食べます。私は学校に行きます。", "朝起きて、朝ご飯を食べて、学校に行きます。", "同一个人物持续行动时，不必每句话都重复私は。"),
      mistake("省略了主语，所以句子不完整。", "结合前后文恢复已经共享的人物和对象。", "日语依赖上下文，省略不代表关系不存在。")
    ] : [mistake("把所有可调整语序都判为错误", "区分语法、自然度、焦点和语境", "可行不等于在所有场景都自然。")], relatedTopics: ["basic-word-order", "known-new"].filter(value => value !== id), particleLinks: ["wa", "ga", "de", "ni"], tags: ["词序", "语序", focus, "自然度"] }
  ));

  // 第五组围绕“同一个意思怎样因排列而改变焦点”，每项使用独立变体，不再复用同一例句。
  const wordOrderLessonDetails = {
    "basic-word-order": {
      baseMeaning: "我昨天和朋友在图书馆安静地读了日语书。", principle: "中性叙述通常先给背景，再把与谓语关系紧密的对象和方式放在谓语前。",
      variants: [
        { sentence: "私は昨日、友達と図書館で日本語の本を静かに読みました。", grammatical: true, naturalness: "natural", focus: "事件整体", context: "普通叙述", explanation: "主题、时间、同行者、地点、对象、方式、谓语构成容易理解的中性顺序。" },
        { sentence: "昨日、私は図書館で友達と日本語の本を読みました。", grammatical: true, naturalness: "natural", focus: "昨天这一背景", context: "开始讲昨天的事情", explanation: "时间前置后先建立故事背景，其他助词关系不变。" },
        { sentence: "私は読みました日本語の本を図書館で。", grammatical: false, naturalness: "incorrect", focus: "不明确", context: "不作为基础完整句", explanation: "把完整谓语说完后再堆核心对象和地点，破坏基础句的收束方式。" }
      ], takeaway: "常见顺序是理解起点，不是唯一合法顺序；判断时同时看助词、焦点和语境。", practice: "把时间和地点分别前置，说明听者会先接收到什么背景。"
    },
    "time-position": {
      baseMeaning: "我昨天在学校见到了老师。", principle: "时间可以位于主题前或主题后；前置更像先搭建舞台。",
      variants: [
        { sentence: "私は昨日学校で先生に会いました。", grammatical: true, naturalness: "natural", focus: "见到老师这件事", context: "中性回答", explanation: "主题后补充时间，顺序平稳。" },
        { sentence: "昨日、私は学校で先生に会いました。", grammatical: true, naturalness: "natural", focus: "昨天", context: "讲述昨天发生的事", explanation: "句首时间带停顿，建立全句时间范围。" },
        { sentence: "私は学校で先生に昨日会いました。", grammatical: true, naturalness: "context", focus: "见面的时间是昨天", context: "纠正‘今天见的’", explanation: "昨日靠近谓语会突出时间对比，普通叙述中不如前两句自然。" }
      ], takeaway: "时间的位置改变信息组织，不改变に、で等成分关系。", practice: "用「来週、京都へ行きます」写出背景前置和中性两种顺序。"
    },
    "place-position": {
      baseMeaning: "我在车站遇到了田中。", principle: "地点前置可以建立场景或形成地点对比；中性句中地点通常位于主题后。",
      variants: [
        { sentence: "私は駅で田中さんに会いました。", grammatical: true, naturalness: "natural", focus: "遇见事件", context: "普通说明", explanation: "主题后给出动作地点，再进入对象和谓语。" },
        { sentence: "駅で、私は田中さんに会いました。", grammatical: true, naturalness: "natural", focus: "车站场景", context: "从车站发生的事情讲起", explanation: "地点前置并停顿，形成事件舞台。" },
        { sentence: "駅では田中さんに会いましたが、学校では会いませんでした。", grammatical: true, naturalness: "natural", focus: "地点对比", context: "比较车站和学校", explanation: "地点＋では把地点提升为对比范围。" }
      ], takeaway: "地点前置不是错误，但必须判断它是在设场景还是做对比。", practice: "比较「家で勉強します」和「家では勉強します」的语气。"
    },
    "known-new": {
      baseMeaning: "谁来了？田中来了。", principle: "已知话题通常位于前部；未知主体和对疑问词的回答常用が进入焦点。",
      variants: [
        { sentence: "誰が来ましたか。田中さんが来ました。", grammatical: true, naturalness: "natural", focus: "来的人是田中", context: "询问未知主体", explanation: "疑问词和回答都处于新信息焦点，使用が。" },
        { sentence: "田中さんは来ましたか。はい、来ました。", grammatical: true, naturalness: "natural", focus: "田中是否来了", context: "田中已经是谈论对象", explanation: "田中是已知话题，回答省略话题只保留判断。" },
        { sentence: "誰は来ましたか。", grammatical: false, naturalness: "incorrect", focus: "不成立", context: "普通未知主体疑问", explanation: "没有对比语境时，未知的誰不能直接作为已知主题。" }
      ], takeaway: "は和が的选择与‘旧信息／新焦点’有关，不只是句法主语。", practice: "分别回答「誰が作りましたか」和「田中さんは作りましたか」。"
    },
    "fronting": {
      baseMeaning: "这本书我昨天读了。", principle: "把某成分移到句首通常是为了对比、承接前文或先指定谈论范围。",
      variants: [
        { sentence: "私は昨日この本を読みました。", grammatical: true, naturalness: "natural", focus: "读书事件", context: "中性叙述", explanation: "对象保持在谓语前，没有额外对比。" },
        { sentence: "この本は、私は昨日読みました。", grammatical: true, naturalness: "context", focus: "这本书", context: "与其他书对比", explanation: "对象原本的を被は替代并前置，需要书籍对比语境。" },
        { sentence: "この本を、昨日私は読みました。", grammatical: true, naturalness: "awkward", focus: "强烈突出对象", context: "书面或刻意强调", explanation: "保留を并前置并非必然错误，但日常中性会话显得刻意。" }
      ], takeaway: "前置必须有信息目的；不能把所有可移动成分都当作随意排列。", practice: "将「私はコーヒーを飲みます」改成对比咖啡与茶的表达。"
    },
    "near-predicate": {
      baseMeaning: "我昨天见到了田中。", principle: "靠近谓语的成分容易被理解为与动作结合紧密，但助词和上下文仍比位置更重要。",
      variants: [
        { sentence: "私は昨日田中さんに会いました。", grammatical: true, naturalness: "natural", focus: "见到田中", context: "中性叙述", explanation: "对象紧邻会いました，关系清晰。" },
        { sentence: "私は田中さんに昨日会いました。", grammatical: true, naturalness: "context", focus: "见面时间是昨天", context: "纠正时间", explanation: "昨日靠近谓语后，时间获得对比性。" },
        { sentence: "昨日会いました、田中さんに。", grammatical: true, naturalness: "context", focus: "后补对象", context: "口语追加说明", explanation: "这是说完谓语后的补充，不应作为初学者组织基础句的标准顺序。" }
      ], takeaway: "‘靠近谓语＝焦点’只是倾向，不是可以脱离语境使用的硬规则。", practice: "移动「昨日」和「田中さんに」，分别制造时间对比和对象对比。"
    },
    "wa-contrast-order": {
      baseMeaning: "在东京工作，但在大阪不工作。", principle: "は可以替代或叠加在其他助词后，把某个成分变成对比范围。",
      variants: [
        { sentence: "東京で働きます。", grammatical: true, naturalness: "natural", focus: "在东京工作", context: "单纯事实", explanation: "で只标动作地点。" },
        { sentence: "東京では働きます。", grammatical: true, naturalness: "context", focus: "东京这个地点范围", context: "暗示别处可能不同", explanation: "では在地点关系之外加入对比。" },
        { sentence: "東京では働きますが、大阪では働きません。", grammatical: true, naturalness: "natural", focus: "两个地点的对比", context: "明确比较", explanation: "两个では建立平行对比，肯定和否定在句尾分别确定。" }
      ], takeaway: "对比は改变信息结构，不等于简单把名词搬到句首。", practice: "用朝は／夜は表达早晚不同的学习习惯。"
    },
    "order-nuance": {
      baseMeaning: "昨天在学校见到了老师。", principle: "多个语法正确的顺序可以分别突出时间、地点或对象；自然度取决于前文。",
      variants: [
        { sentence: "昨日、学校で先生に会いました。", grammatical: true, naturalness: "natural", focus: "昨天发生的事件", context: "回答昨天做了什么", explanation: "时间先建立背景，后面是完整事件。" },
        { sentence: "学校で、昨日先生に会いました。", grammatical: true, naturalness: "context", focus: "学校这一地点", context: "说明在学校发生什么", explanation: "地点成为谈话入口，时间留在事件内部。" },
        { sentence: "先生には昨日学校で会いました。", grammatical: true, naturalness: "context", focus: "老师这个对象", context: "与其他人作对比", explanation: "には突出见面对象，普通无对比叙述不使用。" }
      ], takeaway: "不要只问‘这句对不对’，还要问‘前面在谈什么、现在想突出什么’。", practice: "给同一个事件分别写出时间、地点、对象为重点的三个版本。"
    },
    "unnatural-order": {
      baseMeaning: "识别助词正确但排列仍不自然，以及助词本身已经错误的句子。", principle: "助词提供弹性，不代表谓语之后可以任意追加核心成分，也不代表助词可以互换。",
      variants: [
        { sentence: "私は明日学校に行きます。", grammatical: true, naturalness: "natural", focus: "明天去学校", context: "基础中性叙述", explanation: "时间、目标都在句尾谓语之前。" },
        { sentence: "私は行きます明日学校に。", grammatical: false, naturalness: "incorrect", focus: "断裂", context: "不作为基础完整句", explanation: "完整谓语结束后才补时间和目标，基础结构不完整。" },
        { sentence: "学校に日本語を勉強します。", grammatical: false, naturalness: "incorrect", focus: "助词错误", context: "任何普通动作地点", explanation: "勉強する的动作地点使用で，不是に。" },
        { sentence: "本、昨日買った。", grammatical: false, naturalness: "incorrect", focus: "修饰范围错误", context: "表达‘昨天买的书’", explanation: "修饰从句必须位于被修饰名词前：昨日買った本。" }
      ], takeaway: "错误可能来自谓语位置、助词关系或修饰范围，三者要分别检查。", practice: "先判断错误类型，再改正「教室で先生があります」。"
    }
  };
  const wordOrderLessonMistakes = {
    "basic-word-order": [mistake("把主题＋时间＋地点＋对象＋谓语当成唯一顺序", "把它作为中性起点", "助词允许有目的的前置和调整。")],
    "time-position": [mistake("明日に学校へ行きます。", "明日、学校へ行きます。", "明日等相对时间通常不加に。")],
    "place-position": [mistake("地点放句首就必须用は", "保留原关系：学校で、……", "前置与助词替换是两件事。")],
    "known-new": [mistake("誰は来ましたか。", "誰が来ましたか。", "普通疑问中的未知主体用が进入焦点。")],
    "fronting": [mistake("为了变化而随意前置每个成分", "只前置需要承接或对比的成分", "没有语境目的的前置容易显得刻意。")],
    "near-predicate": [mistake("离谓语最近的成分永远是焦点", "同时判断助词、重音和前文", "靠近谓语只是倾向，不是硬规则。")],
    "wa-contrast-order": [mistake("東京は働きます。", "東京では働きます。", "把地点变为对比范围时，で通常保留为では。")],
    "order-nuance": [mistake("多个句子语法正确，所以语感完全相同", "说明各自焦点和适用上下文", "自然度不是单纯的对错判断。")],
    "unnatural-order": orderTopics.find(item => item.id === "unnatural-order")?.mistakes || []
  };
  orderTopics.forEach(item => Object.assign(item, wordOrderLessonDetails[item.id], { lessonType: "wordOrder", mistakes: wordOrderLessonMistakes[item.id] || [], diagram: "", ordering: "", omissions: "" }));

  const complexSpecs = [
    ["reason-clause", "原因句", "原因从句先交代背景，主句给出最终结果。", "原因从句＋から／ので＋主句", "雨が降っているので、出かけません。", "あめが ふっているので、でかけません。", "因为下雨，所以不出门。", ["node", "kara"], ["teiru-form"]],
    ["condition-clause", "条件句", "条件从句先设定成立范围，再看主句结果。", "条件从句＋ば／たら／なら＋主句", "時間があれば、行きます。", "じかんが あれば、いきます。", "如果有时间就去。", [], ["ba-form", "tara-form", "nara-form"]],
    ["time-clause", "时间句", "用とき等从句说明主句动作发生的时间背景。", "普通形＋とき＋主句", "日本へ来たとき、写真を撮りました。", "にほんへ きた とき、しゃしんを とりました。", "来日本时拍了照片。", ["e", "wo"], ["ta-form"]],
    ["contrast-clause", "转折句", "前后判断形成对照，但最终态度由主句句尾决定。", "从句＋が／けれど／のに＋主句", "日本語は難しいですが、面白いです。", "にほんごは むずかしいですが、おもしろいです。", "日语虽然难，但很有意思。", ["ga", "keredo", "noni"], []],
    ["purpose-clause", "目的句", "目的从句说明主句行动所追求的目标。", "意志性目的＋ために＋主句", "日本で働くために、日本語を勉強しています。", "にほんで はたらく ために、にほんごを べんきょうしています。", "为了在日本工作而学习日语。", ["de", "wo"], ["dictionary-form", "teiru-form"]],
    ["quotation-content", "引用内容", "引用从句作为言う、思う、聞く等谓语的内容。", "普通形内容＋と／って＋引用谓语", "田中さんは明日行くと言いました。", "たなかさんは あした いくと いいました。", "田中说明天去。", ["to", "tte"], ["dictionary-form", "ta-form"]],
    ["parallel-actions", "并列动作", "前一个动作变为て形，与后一个动作按顺序连接。", "动作Aて、动作B", "朝ご飯を食べて、学校へ行きます。", "あさごはんを たべて、がっこうへ いきます。", "吃完早饭去学校。", ["wo", "e"], ["te-form"]],
    ["main-subordinate", "主句与从句", "复杂句只有一个中心谓语承担整句最终时态、礼貌和判断，其他从句服务于它。", "从句＋连接／名词＋主句", "雨が降っているので、今日は出かけません。", "あめが ふっているので、きょうは でかけません。", "因为下雨，今天不出门。", ["ga", "node", "wa"], ["teiru-form", "masu-form"]],
    ["long-predicate", "长句的中心谓语", "面对长句先看最后一个谓语，再向前寻找对象、修饰范围和从句边界。", "［修饰从句］名词＋助词＋主句谓语", "昨日先生が授業で紹介してくれた本を図書館で借りました。", "きのう せんせいが じゅぎょうで しょうかいしてくれた ほんを としょかんで かりました。", "昨天在图书馆借了老师上课介绍给我们的书。", ["ga", "de", "wo"], ["ta-form"]]
  ];
  const complexTopics = complexSpecs.map(([id, title, summary, structure, jp, kana, zh, particles, verbs]) => topic(
    id, "复杂句基础", title, summary, [structure], "［从句］ → 边界／被修饰名词 → 主句中心谓语", [example(jp, kana, zh)],
    { ordering: "先找主句句尾谓语，再向前划分从句和修饰范围。", mistakes: [mistake("把从句谓语当作整句中心", "检查最后承担最终判断的谓语", "从句谓语只结束局部关系。")], relatedTopics: ["main-subordinate", "long-predicate"].filter(value => value !== id), particleLinks: particles, verbLinks: verbs, tags: [title, "从句", "复杂句", "中心谓语"] }
  ));

  const topics = [...coreTopics, ...expansionTopics, ...orderTopics, ...complexTopics];

  const patterns = [
    pattern("judgment-sentence", "判断句", "说明身份、类别或当前状态。", "AはBです／だ", [slot("topic", "主题", "は", true, "谈论范围"), slot("complement", "身份或状态", "", false, "判断内容"), slot("predicate", "判断谓语", "です／だ", false, "礼貌或普通体")], [
      example("私は留学生です。", "わたしは りゅうがくせいです。", "我是留学生。", [], [segment("私は", "主题", "particle", "wa"), segment("留学生です", "名词谓语", "state", "noun-predicate")]),
      example("今日は休みです。", "きょうは やすみです。", "今天休息。")
    ], { mistakes: [mistake("私は学生があります。", "私は学生です。", "身份判断不使用あります。")], particleLinks: ["wa"], stateLinks: ["noun-predicate", "noun-polarity", "noun-tense"], tags: ["基础", "判断", "身份", "状态"] }),
    pattern("quality-sentence", "性质描写句", "用形容词或状态名词描写主题的性质。", "主题は＋い形容词／な形容词＋です", [slot("topic", "主题", "は", true, "被描写对象"), slot("quality", "性质／状态", "", false, "谓语核心")], [
      example("この部屋は広いです。", "この へやは ひろいです。", "这个房间很宽敞。"), example("この町は静かです。", "この まちは しずかです。", "这座城市很安静。")
    ], { mistakes: [mistake("静かいです。", "静かです。", "静か是な形容词，不加い。")], particleLinks: ["wa"], stateLinks: ["i-adjective-overview", "na-adjective-overview", "quality-identity"], tags: ["性质", "い形容词", "な形容词"] }),
    pattern("action-sentence", "动作句", "说明某人在某地对某个对象进行动作。", "主题＋时间＋地点で＋对象を＋动词", [slot("topic", "主题", "は", true, "上下文明确时可省略"), slot("place", "动作地点", "で", true, "动作展开场所"), slot("object", "动作对象", "を", false, "动作直接作用对象"), slot("predicate", "动作谓语", "", false, "通常位于句尾")], [
      example("私は図書館で本を読みました。", "わたしは としょかんで ほんを よみました。", "我在图书馆读了书。", [], [segment("私は", "主题", "particle", "wa"), segment("図書館で", "动作地点", "particle", "de"), segment("本を", "对象", "particle", "wo"), segment("読みました", "谓语", "verb", "masu-form")]),
      example("田中さんがドアを開けました。", "たなかさんが ドアを あけました。", "田中打开了门。")
    ], { mistakes: [mistake("学校に勉強します。", "学校で勉強します。", "学习是动作，场所用で。")], particleLinks: ["wa", "ga", "de", "wo"], verbLinks: ["masu-form", "ta-form"], relatedTopics: ["add-object", "add-place"], tags: ["动作", "对象", "地点", "日常高频"] }),
    pattern("existence-sentence", "存在句", "说明某处存在某人或某物，或说明某人某物在哪里。", "地点に＋主体が＋いる／ある", [slot("place", "存在地点", "に", false, "存在位置"), slot("subject", "存在主体", "が", false, "出现的人或物"), slot("predicate", "存在谓语", "いる／ある", false, "人和动物用いる")], [
      example("教室に学生がいます。", "きょうしつに がくせいが います。", "教室里有学生。", [], [segment("教室に", "存在地点", "particle", "ni"), segment("学生が", "存在主体", "particle", "ga"), segment("います", "存在谓语", "state", "existence-state")]),
      example("机の上に本があります。", "つくえの うえに ほんが あります。", "桌上有书。")
    ], { omissions: "问答中地点或主体可省略，但需要上下文。", mistakes: [mistake("教室で先生があります。", "教室に先生がいます。", "存在地点用に，人用います。")], particleLinks: ["ni", "ga", "wa"], stateLinks: ["existence-state"], tags: ["存在", "いる", "ある", "地点"] }),
    pattern("possession-sentence", "所有句", "日语常用存在关系或持有状态表达‘有’。", "人には＋物／家人が＋ある／いる", [slot("owner", "拥有者范围", "には", true, "有时用は"), slot("possessed", "拥有的对象", "が", false, "存在主体"), slot("predicate", "存在／持有", "いる／ある／持っている", false, "按对象和含义选择")], [
      example("私には兄がいます。", "わたしには あにが います。", "我有哥哥。"), example("私は車を持っています。", "わたしは くるまを もっています。", "我有车。")
    ], { mistakes: [mistake("把私は車があります作为唯一主要表达", "需要强调持有时说私は車を持っています", "ある可表达存在关系，持っている更直接表达持有。")], particleLinks: ["wa", "ni", "ga", "wo"], stateLinks: ["existence-state", "result-state"], verbLinks: ["teiru-form"], tags: ["所有", "拥有", "家人"] }),
    pattern("movement-sentence", "移动句", "说明主体朝目的地移动。", "主题＋时间＋同行者と＋手段で＋目的地に／へ＋移动动词", [slot("topic", "主题", "は", true, "移动者"), slot("companion", "同行者", "と", true, "一起移动的人"), slot("means", "交通手段", "で", true, "使用方式"), slot("destination", "目的地", "に／へ", false, "到达点或方向"), slot("predicate", "移动谓语", "", false, "行く、来る、帰る")], [
      example("私は明日、友達と電車で学校へ行きます。", "わたしは あした、ともだちと でんしゃで がっこうへ いきます。", "我明天和朋友坐电车去学校。", [], [segment("私は", "主题", "particle", "wa"), segment("友達と", "同行者", "particle", "to"), segment("電車で", "手段", "particle", "de"), segment("学校へ", "方向", "particle", "e"), segment("行きます", "谓语", "verb", "masu-form")]),
      example("毎日家に帰ります。", "まいにち いえに かえります。", "每天回家。")
    ], { mistakes: [mistake("学校で行きます。", "学校に／へ行きます。", "移动目标使用に或へ。")], particleLinks: ["wa", "to", "de", "ni", "e"], verbLinks: ["masu-form"], tags: ["移动", "目的地", "方向", "交通"] }),
    pattern("arrival-departure", "到达与离开", "を不仅标动作对象，也能标离开点和经过空间。", "地点に着く／地点を出る・离れる・经过", [slot("goal", "到达点", "に", true, "着く的目标"), slot("source", "离开点／经过空间", "を", true, "出る、降りる、歩く等"), slot("predicate", "移动谓语", "", false, "决定助词关系")], [
      example("電車を降ります。", "でんしゃを おります。", "下电车。"), example("公園を歩きます。", "こうえんを あるきます。", "走过公园／在公园中行走。")
    ], { mistakes: [mistake("を只解释为宾语", "同时记住离开点和经过空间", "助词关系由谓语决定。")], particleLinks: ["ni", "wo"], tags: ["到达", "离开", "经过", "を"] }),
    pattern("giving-sentence", "授受句", "用助词和动词方向说明物品在人物之间如何移动。", "给予者が＋接受者に＋物を＋あげる／くれる；接受者が＋给予者に／から＋物を＋もらう", [slot("giver", "给予者", "が", false, "动作起点人物"), slot("receiver", "接受者", "に", false, "动作指向人物"), slot("thing", "物品", "を", false, "授受对象"), slot("predicate", "授受谓语", "", false, "决定叙述视角")], [
      example("私は友達に本をあげました。", "わたしは ともだちに ほんを あげました。", "我给了朋友一本书。"),
      example("友達が私に本をくれました。", "ともだちが わたしに ほんを くれました。", "朋友给了我一本书。"),
      example("私は友達から本をもらいました。", "わたしは ともだちから ほんを もらいました。", "我从朋友那里收到了书。")
    ], { mistakes: [mistake("忽略あげる／くれる的视角", "先画人物方向箭头", "同一事件会因我方视角选择不同动词。")], particleLinks: ["ga", "ni", "kara", "wo"], tags: ["授受", "人物关系", "方向"] }),
    pattern("comparison-sentence", "比较句", "设置比较基准或范围，再说明差异和最高项。", "AはBより＋评价／范围でAがいちばん＋评价", [slot("topic", "评价主题", "は", true, "被评价项"), slot("standard", "比较基准", "より", true, "对照项"), slot("scope", "比较范围", "で", true, "最高级范围"), slot("focus", "焦点项", "が", true, "范围内被选出的项"), slot("predicate", "评价谓语", "", false, "多い、好き等")], [
      example("東京は大阪より人口が多いです。", "とうきょうは おおさかより じんこうが おおいです。", "东京人口比大阪多。"),
      example("日本料理の中で、寿司がいちばん好きです。", "にほんりょうりの なかで、すしが いちばん すきです。", "日本料理中最喜欢寿司。")
    ], { mistakes: [mistake("比较项位置混乱", "先确定谁是评价主题、谁是比较基准", "より后面是比较基准。")], particleLinks: ["wa", "yori", "de", "ga"], tags: ["比较", "より", "一番"] }),
    pattern("change-sentence", "变化句", "区分状态自然变化与人主动改变对象。", "主体が＋新状态に／く＋なる；对象を＋新状态に／く＋する", [slot("subject", "变化主体", "が", false, "自然变化"), slot("object", "改变对象", "を", true, "人为改变"), slot("result", "新状态", "に／く", false, "な形／名词用に，い形用く"), slot("predicate", "变化谓语", "なる／する", false, "视角核心")], [
      example("部屋が暖かくなりました。", "へやが あたたかく なりました。", "房间变暖了。", [], [segment("部屋が", "变化主体", "particle", "ga"), segment("暖かく", "新状态", "state", "i-adjective-conjugation"), segment("なりました", "变化谓语", "state", "naru-change")]),
      example("部屋を暖かくしました。", "へやを あたたかく しました。", "把房间弄暖了。")
    ], { mistakes: [mistake("部屋を暖かくなりました。", "部屋が暖かくなりました。", "自然变化主体用が。")], particleLinks: ["ga", "wo", "ni"], stateLinks: ["naru-change", "suru-change", "i-adjective-conjugation", "na-adjective-conjugation"], tags: ["变化", "なる", "する", "状态"] }),
    pattern("quotation-sentence", "引用句", "把直接或间接内容作为言う、思う、聞く等谓语的对象。", "引用内容＋と／って＋言う・思う・聞く", [slot("content", "引用内容", "と／って", false, "间接引用通常使用普通形"), slot("predicate", "引用谓语", "", false, "言う、思う、聞く")], [
      example("田中さんは明日行くと言いました。", "たなかさんは あした いくと いいました。", "田中说明天去。", [], [segment("田中さんは", "话题", "particle", "wa"), segment("明日行くと", "引用内容", "particle", "to"), segment("言いました", "引用谓语", "verb", "masu-form")]),
      example("明日行くって言っていました。", "あした いくって いっていました。", "他说了明天去。")
    ], { mistakes: [mistake("礼貌体内容机械接と思います", "间接引用通常使用普通形＋と思います", "礼貌主要由主句谓语承担。")], particleLinks: ["to", "tte"], verbLinks: ["dictionary-form", "masu-form"], tags: ["引用", "と", "って", "普通形"] }),
    pattern("relative-clause", "名词修饰句", "名词、形容词和普通形动词从句都放在被修饰名词前。", "［修饰语／普通形从句］＋名词", [slot("modifier", "修饰语或从句", "", false, "位于名词前"), slot("noun", "被修饰名词", "", false, "从句不需要关系代词"), slot("main", "主句助词和谓语", "", true, "名词进入主句后的关系")], [
      example("昨日駅前の本屋で買った日本語の本を読みました。", "きのう えきまえの ほんやで かった にほんごの ほんを よみました。", "读了昨天在车站前书店买的日语书。", ["［昨日駅前の本屋で買った］修饰本", "［日本語の］也修饰本", "本を読みました：主句骨架"]),
      example("料理が上手な人を知っています。", "りょうりが じょうずな ひとを しっています。", "认识擅长做饭的人。")
    ], { ordering: "修饰范围整体放在名词之前；先找到被修饰名词，再向前划范围。", mistakes: [mistake("本、昨日買った", "昨日買った本", "日语修饰语位于名词前。"), mistake("私が昨日買いました本", "私が昨日買った本", "动词修饰名词时使用普通形。")], particleLinks: ["no", "ga", "wo", "de"], verbLinks: ["dictionary-form", "ta-form"], stateLinks: ["adjective-noun-modifier", "noun-modifier"], relatedTopics: ["main-subordinate", "long-predicate"], tags: ["修饰", "名词", "从句", "普通形", "复杂句"] })
  ];

  // 第六组使用从句专用字段：连接、边界、内部形式、主体标记和主句谓语都逐项填写。
  const clauseLessonDetails = {
    "relative-clause": {
      clauseKind: "名词修饰", connections: ["动词普通体＋名词", "い形容词＋名词", "な形容词＋な＋名词", "名词＋の＋名词"],
      formRules: ["修饰从句位于被修饰名词前。", "从句中的动词使用普通体，不使用ます形。", "被修饰名词在从句内部通常占据一个没有明说的位置。"], subjectRule: "修饰从句的主体通常用が；部分自然表达中可以用の。", tenseRule: "从句时态按从句事件与参照时间的关系选择，不必机械跟随主句。",
      boundary: { sentence: "昨日駅で会った人は先生です。", subordinate: "昨日駅で会った", mainClause: "人は先生です", mainPredicate: "先生です" },
      examples: [example("母が作った料理はおいしかったです。", "ははが つくった りょうりは おいしかったです。", "妈妈做的饭很好吃。"), example("日本に住んでいる友達から手紙が来ました。", "にほんに すんでいる ともだちから てがみが きました。", "住在日本的朋友来信了。"), example("料理が上手な人を知っています。", "りょうりが じょうずな ひとを しっています。", "我认识擅长做饭的人。")],
      contrasts: [{ left: "昨日買った本", right: "昨日買いました本", note: "名词前的动词从句使用普通体。" }], mistakes: [mistake("本、昨日買った", "昨日買った本", "修饰语必须位于名词前。"), mistake("私が昨日買いました本", "私が昨日買った本", "从句不用ます形修饰名词。")], practice: "在「先生が紹介した店に行きました」中划出修饰范围和主句。"
    },
    "reason-clause": {
      clauseKind: "原因", connections: ["普通体＋から", "普通体＋ので", "动词て形／形容词くて／名词で＋结果"],
      formRules: ["から表达说话人直接提出的理由。", "ので把原因作为背景，通常较柔和。", "て连接的原因常用于自然发生的结果，不适合强烈意志命令。"], subjectRule: "原因从句内部的主体通常用が；整句主题可以在外层用は。", tenseRule: "原因从句和主句分别按各自事件时间变化，最终肯否与礼貌由主句句尾确定。",
      boundary: { sentence: "電車が遅れたので、授業に間に合いませんでした。", subordinate: "電車が遅れたので", mainClause: "授業に間に合いませんでした", mainPredicate: "間に合いませんでした" },
      examples: [example("明日は早いから、もう寝ます。", "あしたは はやいから、もう ねます。", "因为明天要早起，我要睡了。"), example("道が込んでいたので、少し遅れました。", "みちが こんでいたので、すこし おくれました。", "因为路上拥堵，晚到了一点。"), example("風邪をひいて、学校を休みました。", "かぜを ひいて、がっこうを やすみました。", "因为感冒，请假没去学校。")],
      contrasts: [{ left: "疲れたから、帰ります。", right: "体調が悪いので、休ませてください。", note: "から较直接，ので在请求和说明中更柔和。" }], mistakes: [mistake("雨なのでから、行きません。", "雨なので、行きません。", "一个原因关系不要叠加ので和から。"), mistake("忙しいので、手伝って！只能永远柔和", "语气还受主句形式影响", "ので本身较柔和，但命令主句仍然直接。")], practice: "用から和ので分别解释迟到，并比较对老师说话时的自然度。"
    },
    "condition-clause": {
      clauseKind: "条件", connections: ["辞书形／ない形＋と", "た形＋ら", "普通体＋なら", "ば形"],
      formRules: ["と适合规律、设备操作和自然结果。", "たら适合具体条件，也表示前项完成之后。", "なら根据对方信息提出判断或建议；ば表达一般条件。"], subjectRule: "条件从句内部的主体常用が；需要对比条件范围时才使用は。", tenseRule: "たら中的た不一定表示过去，它构成条件形式；主句时态仍由主句决定。",
      boundary: { sentence: "時間があれば、いっしょに行きましょう。", subordinate: "時間があれば", mainClause: "いっしょに行きましょう", mainPredicate: "行きましょう" },
      examples: [example("このボタンを押すと、ドアが開きます。", "この ボタンを おすと、ドアが あきます。", "一按这个按钮，门就会开。"), example("駅に着いたら、電話してください。", "えきに ついたら、でんわして ください。", "到了车站请打电话。"), example("京都へ行くなら、秋がおすすめです。", "きょうとへ いくなら、あきが おすすめです。", "如果要去京都，推荐秋天。")],
      contrasts: [{ left: "春になると暖かくなります。", right: "時間があったら映画を見ましょう。", note: "前者是规律；后者是具体条件和邀请。" }], mistakes: [mistake("春になると、旅行しましょう。", "春になったら、旅行しましょう。", "と的规律结果通常不接说话人的邀请。"), mistake("行くば", "行けば", "ば形需要正确动词变形。")], practice: "为“有时间就去”“按下按钮就启动”“如果是东京的话”选择不同条件形式。"
    },
    "time-clause": {
      clauseKind: "时间", connections: ["普通体＋とき", "辞书形＋前に", "た形＋後で", "て形＋から", "普通体＋間／間に"],
      formRules: ["とき前的形式反映从句动作相对主句是否完成。", "前に通常接辞书形，後で通常接た形。", "間表示整个持续期间，間に表示期间内某个时点发生。"], subjectRule: "时间从句有独立主体时通常用が；主体相同且明确时常省略。", tenseRule: "主句过去不要求とき前必然用过去形，要看从句动作先后。",
      boundary: { sentence: "日本へ来たとき、写真を撮りました。", subordinate: "日本へ来たとき", mainClause: "写真を撮りました", mainPredicate: "撮りました" },
      examples: [example("寝る前に、歯を磨きます。", "ねる まえに、はを みがきます。", "睡觉前刷牙。"), example("宿題が終わった後で、ゲームをしました。", "しゅくだいが おわった あとで、ゲームを しました。", "作业做完后玩了游戏。"), example("母が料理している間に、私は部屋を掃除しました。", "ははが りょうりしている あいだに、わたしは へやを そうじしました。", "妈妈做饭期间，我打扫了房间。")],
      contrasts: [{ left: "日本へ行くとき、かばんを買いました。", right: "日本へ行ったとき、写真を撮りました。", note: "前者买包发生在去之前；后者拍照发生在到达之后。" }], mistakes: [mistake("寝た前に", "寝る前に", "前に通常接尚未完成动作的辞书形。"), mistake("主句是过去，所以从句都必须过去", "按事件先后选择从句形式", "从句和主句时态不是机械一致。")], practice: "用とき表达“去日本时”和“到了日本时”，说明动作先后差别。"
    },
    "contrast-clause": {
      clauseKind: "转折", connections: ["普通体／礼貌体＋が", "普通体＋けれど／けど", "普通体＋のに"],
      formRules: ["が和けれど可以柔和连接两个相反判断，也常作为铺垫。", "けど更常见于口语。", "のに包含与预期相反、遗憾或不满的语感。"], subjectRule: "前后主语相同且明确时常省略；主语不同则分别标记。", tenseRule: "前后从句分别变化；整句最终态度要听到主句句尾才能确定。",
      boundary: { sentence: "日本語は難しいですが、面白いです。", subordinate: "日本語は難しいですが", mainClause: "面白いです", mainPredicate: "面白いです" },
      examples: [example("この店は安いけど、少し遠いです。", "この みせは やすいけど、すこし とおいです。", "这家店便宜，但有点远。"), example("薬を飲んだのに、まだ熱があります。", "くすりを のんだのに、まだ ねつが あります。", "明明吃了药，还是发烧。"), example("すみませんが、もう一度お願いします。", "すみませんが、もう いちど おねがいします。", "不好意思，请再说一次。")],
      contrasts: [{ left: "雨ですが、行きます。", right: "雨なのに、行きました。", note: "が是中性转折；のに更突出违反预期。" }], mistakes: [mistake("安いのに、買いません只是普通转折", "注意其中‘按理说会买’的预期", "のに自带出乎预期的语感。"), mistake("礼貌场合所有转折都只用けど", "按语体选择が／けれど／けど", "けど偏口语。")], practice: "分别用が和のに表达“便宜但没买”，比较隐含情绪。"
    },
    "purpose-clause": {
      clauseKind: "目的", connections: ["意志动词辞书形＋ために", "名词＋のために", "可能形／ない形＋ように", "动词ます词干＋に＋移动动词"],
      formRules: ["ために适合主体能够控制的意志性目标。", "ように适合能力、状态、习惯和避免发生某事。", "移动目的用ます词干＋に，后接行く、来る、帰る等。"], subjectRule: "ために前后动作的执行者通常相同；主体不同时需要重新检查表达。", tenseRule: "目的通常面向尚未实现的结果，主句说明为此采取的行动。",
      boundary: { sentence: "日本で働くために、日本語を勉強しています。", subordinate: "日本で働くために", mainClause: "日本語を勉強しています", mainPredicate: "勉強しています" },
      examples: [example("忘れないように、メモしてください。", "わすれないように、メモして ください。", "为了不忘记，请做笔记。"), example("友達に会いに東京へ来ました。", "ともだちに あいに とうきょうへ きました。", "为了见朋友来到了东京。"), example("健康のために、毎日歩いています。", "けんこうの ために、まいにち あるいています。", "为了健康每天走路。")],
      contrasts: [{ left: "留学するために貯金します。", right: "日本語が話せるように練習します。", note: "留学是意志目标；会说是能力状态。" }], mistakes: [mistake("日本語が話せるために練習します。", "日本語が話せるように練習します。", "能力目标通常使用ように。"), mistake("本を買うに行きます。", "本を買いに行きます。", "移动目的使用ます词干。")], practice: "为“留学”“能听懂”“买菜”分别选择ために、ように或に行く。"
    },
    "quotation-content": {
      clauseKind: "引用", connections: ["普通体＋と＋言う／思う／聞く", "引用内容＋って＋口语引用谓语"],
      formRules: ["间接引用内部使用普通体。", "整句的礼貌程度由外层引用谓语决定。", "直接引用保留原话并使用括号。"], subjectRule: "引用内容内部可以有自己的主体；外层说话者和引用内人物要分开判断。", tenseRule: "引用内容的时态表达原内容中的时间关系；外层言いました等表达说话行为时间。",
      boundary: { sentence: "田中さんは明日行くと言いました。", subordinate: "明日行くと", mainClause: "田中さんは言いました", mainPredicate: "言いました" },
      examples: [example("明日は雨だと思います。", "あしたは あめだと おもいます。", "我觉得明天会下雨。"), example("先生は試験があると言っていました。", "せんせいは しけんが あると いっていました。", "老师说过会有考试。"), example("田中さんが来るかどうか聞きました。", "たなかさんが くるか どうか ききました。", "我问了田中来不来。")],
      contrasts: [{ left: "行くと言いました。", right: "「行きます」と言いました。", note: "前者是间接引用普通体；后者保留直接原话。" }], mistakes: [mistake("明日行きますと思います。", "明日行くと思います。", "间接引用内容使用普通体。"), mistake("引用里的主语自动等于说话人", "根据内容和人物关系判断", "日语省略主语时尤其要注意视角。")], practice: "把「先生：明日は休みです」分别改成直接引用和间接引用。"
    },
    "parallel-actions": {
      clauseKind: "并列动作", connections: ["动词て形、动词", "动词たり、动词たりする", "动词ます词干＋ながら"],
      formRules: ["て形常按时间顺序或自然联系连接动作。", "たり列举代表性动作，不表示全部。", "ながら表示同一主体同时进行两个动作，后项通常是主要动作。"], subjectRule: "ながら前后通常必须是同一主体；主体变化时应改用其他连接方式。", tenseRule: "前项て形本身不承担最终时态，整组动作的时态通常由最后谓语表达。",
      boundary: { sentence: "朝ご飯を食べて、学校へ行きました。", subordinate: "朝ご飯を食べて", mainClause: "学校へ行きました", mainPredicate: "行きました" },
      examples: [example("日曜日は掃除したり、買い物したりします。", "にちようびは そうじしたり、かいものしたり します。", "星期天会打扫、购物等。"), example("音楽を聞きながら勉強しています。", "おんがくを ききながら べんきょうしています。", "边听音乐边学习。"), example("窓を開けて、部屋を掃除しました。", "まどを あけて、へやを そうじしました。", "打开窗户后打扫了房间。")],
      contrasts: [{ left: "朝ご飯を食べて学校へ行きます。", right: "日曜日は本を読んだり散歩したりします。", note: "前者连接实际顺序；后者列举活动。" }], mistakes: [mistake("音楽を聞きながら、弟が勉強します。", "弟は音楽を聞きながら勉強します。", "ながら的两个动作通常由同一主体完成。"), mistake("食べて中的て表示过去", "最后谓语决定整体时态", "て形负责连接，不单独确定过去。")], practice: "分别用て、たり和ながら描述一个周末。"
    },
    "main-subordinate": {
      clauseKind: "主句与从句", connections: ["连接助词结束从句", "被修饰名词结束修饰从句", "引用助词と标记引用边界"],
      formRules: ["先从句尾找承担整句最终判断的主句谓语。", "再向前找连接词、被修饰名词和引用标记。", "从句内部也有谓语，但它只结束局部关系。"], subjectRule: "主句和从句可能有不同主体；不要把最先出现的人物自动套到所有动作。", tenseRule: "每个从句可有自己的相对时态，但最终肯否、礼貌和说话态度由主句决定。",
      boundary: { sentence: "雨が降っているので、今日は出かけません。", subordinate: "雨が降っているので", mainClause: "今日は出かけません", mainPredicate: "出かけません" },
      examples: [example("母が作った料理を弟が食べました。", "ははが つくった りょうりを おとうとが たべました。", "弟弟吃了妈妈做的饭。"), example("先生は田中さんが休むと言いました。", "せんせいは たなかさんが やすむと いいました。", "老师说田中要请假。"), example("仕事が終わったら、私に電話してください。", "しごとが おわったら、わたしに でんわして ください。", "工作结束后请给我打电话。")],
      contrasts: [{ left: "母が作った／料理を弟が食べた", right: "母が／作った料理を弟が食べた", note: "边界必须落在被修饰名词料理之前，不能只按助词机械切。" }], mistakes: [mistake("看到作った就结束整句理解", "继续寻找主句谓语食べました", "从句谓语不是全句中心。"), mistake("所有动作主体都理解为句首人物", "分别确认每个小句的主体", "复杂句可能存在多个人物视角。")], practice: "给三个复杂句分别标出从句谓语和主句谓语。"
    },
    "long-predicate": {
      clauseKind: "长句中心", connections: ["从最后一个谓语向前分析", "助词确定主句核心成分", "连接词和名词确定从句边界"],
      formRules: ["第一步只找句尾中心谓语，不急着逐词翻译。", "第二步找与中心谓语直接搭配的を、に、で等。", "第三步把名词前的长串内容作为修饰范围分析。"], subjectRule: "每个从句的主体分别判断；共享主体可能省略，不能凭中文语序猜测。", tenseRule: "先由主句谓语确定整句时态，再分析从句内部的相对时间。",
      boundary: { sentence: "昨日先生が授業で紹介してくれた本を図書館で借りました。", subordinate: "昨日先生が授業で紹介してくれた", mainClause: "本を図書館で借りました", mainPredicate: "借りました" },
      examples: [example("駅で会った人が以前私が働いていた会社の社長でした。", "えきで あった ひとが いぜん わたしが はたらいていた かいしゃの しゃちょうでした。", "在车站遇到的人，是我以前工作过的公司的社长。"), example("友達が旅行先で撮った写真を昨日初めて見ました。", "ともだちが りょこうさきで とった しゃしんを きのう はじめて みました。", "昨天第一次看了朋友在旅行地拍的照片。"), example("日本に来てから毎日書いている日記を先生に見せました。", "にほんに きてから まいにち かいている にっきを せんせいに みせました。", "把来日本后每天写的日记给老师看了。")],
      contrasts: [{ left: "先生が紹介してくれた本／を借りました", right: "先生が紹介してくれた／本を借りました", note: "两种斜线是同一正确边界的不同标记角度：修饰从句结束后出现被修饰名词本。" }], mistakes: [mistake("从句一长就从句首逐词翻译", "先锁定借りました等主句谓语", "句尾提供整句骨架。"), mistake("把介绍书理解为借老师", "根据本を与借りました确认对象", "助词比线性位置更可靠。")], practice: "按“句尾谓语→助词→被修饰名词→从句主体”的顺序拆解一个长句。"
    }
  };
  const clauseItems = [...complexTopics, patterns.find(item => item.id === "relative-clause")].filter(Boolean);
  clauseItems.forEach(item => Object.assign(item, clauseLessonDetails[item.id], { lessonType: "clause", diagram: "", ordering: "", omissions: "" }));

  const components = [
    component("topic-component", "主题", ["は"], "通常位于较前位置，先建立谈论范围；对比时也可标记其他成分。", true, [example("私は学生です。", "わたしは がくせいです。", "说到我，我是学生。")], ["は不一定是语法主语。", "上下文明确时常省略。"], [mistake("每句话重复私は", "同一话题持续时省略", "避免生硬重复。")], { particleLinks: ["wa"], relatedPatterns: ["judgment-sentence", "action-sentence"] }),
    component("subject-component", "主体", ["が", "の"], "通常靠近所描述的谓语；疑问词主体、存在主体和从句主体常用が。", true, [example("猫がいます。", "ねこが います。", "有一只猫。"), example("私が買った本です。", "わたしが かった ほんです。", "是我买的书。")], ["从句主体也可在部分场合使用の。"], [mistake("誰は来ましたか。", "誰が来ましたか。", "未知主体用が。")], { particleLinks: ["ga", "no"], relatedPatterns: ["existence-sentence", "relative-clause"] }),
    component("object-component", "对象", ["を"], "通常位于他动词前，标记动作直接作用的对象。", true, [example("本を読みます。", "ほんを よみます。", "读书。")], ["在问答中对象明确时可以省略。", "を还可标离开点和经过空间。"], [mistake("日本語が勉強します。", "日本語を勉強します。", "勉強する的学习对象用を。")], { particleLinks: ["wo"], relatedPatterns: ["action-sentence", "arrival-departure"] }),
    component("time-component", "时间", ["に", "から", "まで", "までに"], "可位于主题后或句首；具体时间点常用に，相对时间和频率词常不加に。", true, [example("七時に起きます。", "しちじに おきます。", "七点起床。"), example("毎日勉強します。", "まいにち べんきょうします。", "每天学习。")], ["今日、明日、毎日、来週等常不加に。", "期限与持续终点要区分までに和まで。"], [mistake("毎日に勉強します。", "毎日勉強します。", "频率词毎日通常不加に。")], { particleLinks: ["ni", "kara", "made", "made-ni"], relatedTopics: ["time-position"] }),
    component("action-place-component", "动作地点", ["で"], "通常位于对象和谓语之前，也可前置形成地点背景。", true, [example("図書館で本を読みます。", "としょかんで ほんを よみます。", "在图书馆读书。")], ["で标动作展开的场所。"], [mistake("図書館に勉強します。", "図書館で勉強します。", "动作地点使用で。")], { particleLinks: ["de"], relatedPatterns: ["action-sentence"] }),
    component("existence-place-component", "存在地点", ["に"], "位于存在主体前，构成地点に主体がいる／ある。", false, [example("部屋に猫がいます。", "へやに ねこが います。", "房间里有猫。")], ["与动作地点で对比记忆。"], [mistake("部屋で猫がいます。", "部屋に猫がいます。", "存在位置用に。")], { particleLinks: ["ni", "de"], relatedPatterns: ["existence-sentence"] }),
    component("direction-component", "方向与到达点", ["に", "へ"], "通常位于移动谓语前；に较突出到达点，へ较突出方向。", true, [example("学校に行きます。", "がっこうに いきます。", "去学校。"), example("日本へ来ました。", "にほんへ きました。", "来日本了。")], ["へ作助词时读え。"], [mistake("学校で行きます。", "学校に／へ行きます。", "目标不是动作地点。")], { particleLinks: ["ni", "e"], relatedPatterns: ["movement-sentence"] }),
    component("person-target-component", "动作对象与对方", ["に", "と", "から"], "通常位于相关谓语前；に偏单向指向、と偏共同互动、から标来源。", true, [example("先生に聞きます。", "せんせいに ききます。", "问老师。"), example("友達と話します。", "ともだちと はなします。", "和朋友交谈。")], ["同一中文‘和／向’不能直接决定助词。"], [mistake("先生と質問します。", "先生に質問します。", "提问动作单向指向老师。")], { particleLinks: ["ni", "to", "kara"], relatedPatterns: ["giving-sentence"] }),
    component("means-component", "手段与方法", ["で", "によって"], "通常放在动作对象或谓语前；日常具体工具和交通多用で。", true, [example("電車で行きます。", "でんしゃで いきます。", "坐电车去。"), example("日本語で話します。", "にほんごで はなします。", "用日语说。")], ["正式方法、机制等可用によって。"], [mistake("電車に行きます。", "電車で行きます。", "交通手段用で。")], { particleLinks: ["de", "ni-yotte"], relatedPatterns: ["movement-sentence"] }),
    component("reason-component", "原因与理由", ["から", "ので", "によって"], "原因从句通常位于结果主句之前。", true, [example("雨なので、行きません。", "あめなので、いきません。", "因为下雨，所以不去。")], ["から较直接，ので常作为较柔和背景。", "によって常接名词原因并偏说明。"], [mistake("寒いによって帰ります。", "寒いから帰ります。", "形容词理由不能这样接によって。")], { particleLinks: ["kara", "node", "ni-yotte"], relatedTopics: ["reason-clause"] }),
    component("range-component", "起点与终点", ["から", "まで", "までに"], "通常位于谓语前；から是起点，まで是持续终点，までに是完成期限。", true, [example("九時から五時まで働きます。", "くじから ごじまで はたらきます。", "从九点工作到五点。"), example("五時までに来てください。", "ごじまでに きてください。", "请五点前来。")], ["持续终点和截止期限不同。"], [mistake("五時まで来てください。", "五時までに来てください。", "来る是需要在期限前完成的动作。")], { particleLinks: ["kara", "made", "made-ni"] }),
    component("quantity-component", "数量与频率", ["无助词", "に", "で"], "数量词常放在相关谓语前；频率表达依结构选择助词或不加助词。", true, [example("一日に三回薬を飲みます。", "いちにちに さんかい くすりを のみます。", "一天吃三次药。"), example("本を三冊買いました。", "ほんを さんさつ かいました。", "买了三本书。")], ["数量词不一定紧贴名词。"], [mistake("三冊の本を買いました只能这样说", "本を三冊買いました也自然", "数量可在对象后、谓语前。")], { particleLinks: ["ni", "de"] }),
    component("predicate-component", "谓语", ["词尾变化"], "通常位于句尾，决定动作或状态以及整句时态、肯否和礼貌。", false, [example("昨日は行きませんでした。", "きのうは いきませんでした。", "昨天没去。")], ["谓语可以是动词、形容词或名词判断。"], [mistake("忽略句尾否定", "完整听到词尾", "句意常在最后确定。")], { relatedTopics: ["predicate-core", "sentence-ending"], relatedPatterns: ["judgment-sentence", "action-sentence"] })
  ];

  const builderTemplates = [
    { id: "eat-builder", name: "吃饭", basePredicate: "食べます。", translation: "吃。", alternative: "毎朝、私は家でパンを食べます。时间放句首会先建立背景。", steps: [
      { id: "topic", label: "谁", text: "私は", role: "主题", particle: "は", particleId: "wa", explanation: "设定接下来谈论‘我’。", omittable: true },
      { id: "time", label: "什么时候", text: "毎朝、", role: "时间", particle: "无", explanation: "频率词毎朝通常不加に。", omittable: true },
      { id: "clause", label: "在什么条件下", text: "学校へ行く前に", role: "时间从句", particle: "前に", explanation: "把‘去学校前’作为吃饭的时间背景。", omittable: true },
      { id: "place", label: "在哪里", text: "家で", role: "动作地点", particle: "で", particleId: "de", explanation: "吃这一动作发生在家里。", omittable: true },
      { id: "object", label: "吃什么", text: "パンを", role: "动作对象", particle: "を", particleId: "wo", explanation: "面包是食べる直接作用的对象。", omittable: false },
      { id: "manner", label: "怎样吃", text: "ゆっくり", role: "方式", particle: "无", explanation: "副词直接修饰谓语。", omittable: true }
    ] },
    { id: "study-builder", name: "学习", basePredicate: "勉強します。", translation: "学习。", alternative: "図書館で、私は毎晩日本語を勉強します。地点前置会突出学习场景。", steps: [
      { id: "topic", label: "谁", text: "私は", role: "主题", particle: "は", particleId: "wa", explanation: "学习者是当前话题。", omittable: true },
      { id: "time", label: "什么时候", text: "毎晩", role: "时间", particle: "无", explanation: "频率时间通常不加に。", omittable: true },
      { id: "place", label: "在哪里", text: "図書館で", role: "动作地点", particle: "で", particleId: "de", explanation: "学习发生的场所。", omittable: true },
      { id: "object", label: "学什么", text: "日本語を", role: "对象", particle: "を", particleId: "wo", explanation: "日本语是学习对象。", omittable: false },
      { id: "duration", label: "多长时间", text: "一時間", role: "时长", particle: "无", explanation: "时长可直接放在谓语前。", omittable: true }
    ] },
    { id: "school-builder", name: "去学校", basePredicate: "行きます。", translation: "去。", alternative: "毎朝、私は友達と電車で学校へ行きます。时间前置更像日程说明。", steps: [
      { id: "topic", label: "谁", text: "私は", role: "主题", particle: "は", particleId: "wa", explanation: "移动者作为话题。", omittable: true },
      { id: "time", label: "什么时候", text: "毎朝", role: "时间", particle: "无", explanation: "每天早上是频率背景。", omittable: true },
      { id: "companion", label: "和谁", text: "友達と", role: "同行者", particle: "と", particleId: "to", explanation: "共同移动使用と。", omittable: true },
      { id: "means", label: "怎么去", text: "電車で", role: "交通手段", particle: "で", particleId: "de", explanation: "交通手段使用で。", omittable: true },
      { id: "destination", label: "去哪里", text: "学校へ", role: "方向", particle: "へ", particleId: "e", explanation: "へ突出移动方向。", omittable: false }
    ] },
    { id: "buy-builder", name: "买东西", basePredicate: "買いました。", translation: "买了。", alternative: "昨日、私は日本語の辞書を駅前の店で買いました。对象靠近谓语时会更显眼。", steps: [
      { id: "topic", label: "谁", text: "私は", role: "主题", particle: "は", particleId: "wa", explanation: "购买者是话题。", omittable: true },
      { id: "time", label: "什么时候", text: "昨日、", role: "时间", particle: "无", explanation: "相对时间昨日不加に。", omittable: true },
      { id: "place", label: "在哪里", text: "駅前の店で", role: "动作地点", particle: "で", particleId: "de", explanation: "购买动作发生地点。", omittable: true },
      { id: "object", label: "买什么", text: "日本語の辞書を", role: "对象", particle: "を", particleId: "wo", explanation: "辞书是购买对象。", omittable: false }
    ] },
    { id: "meet-builder", name: "遇见某人", basePredicate: "会いました。", translation: "见到了。", alternative: "学校で、私は昨日田中さんに会いました。地点前置用于先建立场景。", steps: [
      { id: "topic", label: "谁", text: "私は", role: "主题", particle: "は", particleId: "wa", explanation: "叙述者是话题。", omittable: true },
      { id: "time", label: "什么时候", text: "昨日", role: "时间", particle: "无", explanation: "昨日不使用に。", omittable: true },
      { id: "place", label: "在哪里", text: "学校で", role: "动作地点", particle: "で", particleId: "de", explanation: "见面发生在学校。", omittable: true },
      { id: "person", label: "遇见谁", text: "田中さんに", role: "相遇对象", particle: "に", particleId: "ni", explanation: "会う的对象可用に。", omittable: false }
    ] },
    { id: "work-builder", name: "工作", basePredicate: "働いています。", translation: "正在／一直从事工作。", alternative: "東京の会社では、兄がエンジニアとして働いています。地点加は可形成对比范围。", steps: [
      { id: "topic", label: "谁", text: "兄は", role: "主题", particle: "は", particleId: "wa", explanation: "哥哥是谈论话题。", omittable: true },
      { id: "time", label: "什么时候", text: "平日", role: "时间", particle: "无", explanation: "工作日作为频率背景。", omittable: true },
      { id: "place", label: "在哪里", text: "東京の会社で", role: "动作地点", particle: "で", particleId: "de", explanation: "工作发生的场所。", omittable: true },
      { id: "role", label: "以什么身份", text: "エンジニアとして", role: "身份", particle: "として", particleId: "to-shite", explanation: "として说明工作身份。", omittable: true }
    ] },
    { id: "opinion-builder", name: "说明意见", basePredicate: "と思います。", translation: "我认为……。", alternative: "初めての人には、この方法がいちばん分かりやすいと思います。评价立场前置会先限定对象。", steps: [
      { id: "topic", label: "谁认为", text: "私は", role: "主题", particle: "は", particleId: "wa", explanation: "说话者可省略，明确对比时保留。", omittable: true },
      { id: "viewpoint", label: "对谁而言", text: "初めての人には", role: "评价范围", particle: "には", particleId: "ni", explanation: "限定评价适用对象。", omittable: true },
      { id: "quote", label: "意见内容", text: "この方法がいちばん分かりやすい", role: "引用内容", particle: "と", particleId: "to", explanation: "普通形内容接と，再接思います。", omittable: false }
    ] }
  ];

  const breakdowns = [
    { id: "breakdown-001", sentence: "私は学生です。", reading: "わたしは がくせいです。", translation: "我是学生。", mainPredicate: "学生です", mainSkeleton: "私は学生です", chunks: [{ text: "私は", role: "主题", scope: "main", particleId: "wa" }, { text: "学生です", role: "名词谓语", scope: "main", stateId: "noun-predicate" }], modifiers: [], omittedElements: [], relatedTopics: ["predicate-core", "judgment-sentence"] },
    { id: "breakdown-002", sentence: "この部屋は広いです。", reading: "この へやは ひろいです。", translation: "这个房间很宽敞。", mainPredicate: "広いです", mainSkeleton: "この部屋は広いです", chunks: [{ text: "この部屋は", role: "主题", scope: "main", particleId: "wa" }, { text: "広いです", role: "性质谓语", scope: "main", stateId: "i-adjective-overview" }], modifiers: ["この修饰部屋"], omittedElements: [], relatedTopics: ["quality-sentence"] },
    { id: "breakdown-003", sentence: "私は本を読みます。", reading: "わたしは ほんを よみます。", translation: "我读书。", mainPredicate: "読みます", mainSkeleton: "本を読みます", chunks: [{ text: "私は", role: "主题", scope: "main", particleId: "wa" }, { text: "本を", role: "对象", scope: "main", particleId: "wo" }, { text: "読みます", role: "中心谓语", scope: "main", verbId: "masu-form" }], modifiers: [], omittedElements: [], relatedTopics: ["action-sentence"] },
    { id: "breakdown-004", sentence: "教室に学生がいます。", reading: "きょうしつに がくせいが います。", translation: "教室里有学生。", mainPredicate: "います", mainSkeleton: "学生がいます", chunks: [{ text: "教室に", role: "存在地点", scope: "main", particleId: "ni" }, { text: "学生が", role: "存在主体", scope: "main", particleId: "ga" }, { text: "います", role: "中心谓语", scope: "main", stateId: "existence-state" }], modifiers: [], omittedElements: [], relatedTopics: ["existence-sentence"] },
    { id: "breakdown-005", sentence: "明日友達と学校へ行きます。", reading: "あした ともだちと がっこうへ いきます。", translation: "明天和朋友去学校。", mainPredicate: "行きます", mainSkeleton: "学校へ行きます", chunks: [{ text: "明日", role: "时间", scope: "main" }, { text: "友達と", role: "同行者", scope: "main", particleId: "to" }, { text: "学校へ", role: "方向", scope: "main", particleId: "e" }, { text: "行きます", role: "中心谓语", scope: "main", verbId: "masu-form" }], modifiers: [], omittedElements: ["移动主体由上下文补充"], relatedTopics: ["movement-sentence", "ellipsis-context"] },
    { id: "breakdown-006", sentence: "私は友達に本をあげました。", reading: "わたしは ともだちに ほんを あげました。", translation: "我给了朋友一本书。", mainPredicate: "あげました", mainSkeleton: "本をあげました", chunks: [{ text: "私は", role: "给予者／主题", scope: "main", particleId: "wa" }, { text: "友達に", role: "接受者", scope: "main", particleId: "ni" }, { text: "本を", role: "物品", scope: "main", particleId: "wo" }, { text: "あげました", role: "中心谓语", scope: "main", verbId: "ta-form" }], modifiers: [], omittedElements: [], relatedTopics: ["giving-sentence"] },
    { id: "breakdown-007", sentence: "東京は大阪より人口が多いです。", reading: "とうきょうは おおさかより じんこうが おおいです。", translation: "东京人口比大阪多。", mainPredicate: "多いです", mainSkeleton: "人口が多いです", chunks: [{ text: "東京は", role: "评价主题", scope: "main", particleId: "wa" }, { text: "大阪より", role: "比较基准", scope: "main", particleId: "yori" }, { text: "人口が", role: "性质主体", scope: "main", particleId: "ga" }, { text: "多いです", role: "中心谓语", scope: "main", stateId: "i-adjective-overview" }], modifiers: [], omittedElements: [], relatedTopics: ["comparison-sentence"] },
    { id: "breakdown-008", sentence: "部屋が静かになりました。", reading: "へやが しずかに なりました。", translation: "房间变安静了。", mainPredicate: "なりました", mainSkeleton: "部屋が静かになりました", chunks: [{ text: "部屋が", role: "变化主体", scope: "main", particleId: "ga" }, { text: "静かに", role: "新状态", scope: "main", stateId: "na-adjective-conjugation" }, { text: "なりました", role: "中心谓语", scope: "main", stateId: "naru-change" }], modifiers: [], omittedElements: [], relatedTopics: ["change-sentence"] },
    { id: "breakdown-009", sentence: "田中さんは明日行くと言いました。", reading: "たなかさんは あした いくと いいました。", translation: "田中说明天去。", mainPredicate: "言いました", mainSkeleton: "田中さんは言いました", chunks: [{ text: "田中さんは", role: "主句主题", scope: "main", particleId: "wa" }, { text: "明日", role: "引用内时间", scope: "sub" }, { text: "行くと", role: "引用内容", scope: "sub", particleId: "to" }, { text: "言いました", role: "中心谓语", scope: "main", verbId: "ta-form" }], modifiers: ["明日行く是言う的内容"], omittedElements: ["行く的主体通常理解为田中"], relatedTopics: ["quotation-sentence", "main-subordinate"] },
    { id: "breakdown-010", sentence: "昨日買った本を読みました。", reading: "きのう かった ほんを よみました。", translation: "读了昨天买的书。", mainPredicate: "読みました", mainSkeleton: "本を読みました", chunks: [{ text: "昨日", role: "修饰从句时间", scope: "modifier" }, { text: "買った", role: "修饰谓语", scope: "modifier", verbId: "ta-form" }, { text: "本を", role: "主句对象", scope: "main", particleId: "wo" }, { text: "読みました", role: "中心谓语", scope: "main", verbId: "ta-form" }], modifiers: ["［昨日買った］修饰本"], omittedElements: ["买书和读书的人由上下文判断"], relatedTopics: ["relative-clause", "long-predicate"] },
    { id: "breakdown-011", sentence: "雨が降っているので、今日は出かけません。", reading: "あめが ふっているので、きょうは でかけません。", translation: "因为下雨，今天不出门。", mainPredicate: "出かけません", mainSkeleton: "今日は出かけません", chunks: [{ text: "雨が", role: "原因从句主体", scope: "sub", particleId: "ga" }, { text: "降っているので", role: "原因与边界", scope: "sub", particleId: "node" }, { text: "今日は", role: "主句时间主题", scope: "main", particleId: "wa" }, { text: "出かけません", role: "中心谓语", scope: "main", verbId: "nai-form" }], modifiers: ["雨が降っているので是原因从句"], omittedElements: ["外出的主体由上下文判断"], relatedTopics: ["reason-clause", "main-subordinate"] },
    { id: "breakdown-012", sentence: "日本へ来たとき、写真を撮りました。", reading: "にほんへ きた とき、しゃしんを とりました。", translation: "来日本时拍了照片。", mainPredicate: "撮りました", mainSkeleton: "写真を撮りました", chunks: [{ text: "日本へ", role: "时间从句方向", scope: "sub", particleId: "e" }, { text: "来たとき", role: "时间从句边界", scope: "sub", verbId: "ta-form" }, { text: "写真を", role: "主句对象", scope: "main", particleId: "wo" }, { text: "撮りました", role: "中心谓语", scope: "main", verbId: "ta-form" }], modifiers: ["日本へ来たとき说明拍照时间"], omittedElements: ["两个动作的主体由上下文判断"], relatedTopics: ["time-clause", "main-subordinate"] },
    { id: "breakdown-013", sentence: "昨日駅で会った人は先生です。", reading: "きのう えきで あった ひとは せんせいです。", translation: "昨天在车站遇到的人是老师。", mainPredicate: "先生です", mainSkeleton: "人は先生です", chunks: [{ text: "昨日", role: "修饰从句时间", scope: "modifier" }, { text: "駅で", role: "修饰从句地点", scope: "modifier", particleId: "de" }, { text: "会った", role: "修饰谓语", scope: "modifier", verbId: "ta-form" }, { text: "人は", role: "主句主题", scope: "main", particleId: "wa" }, { text: "先生です", role: "中心谓语", scope: "main", stateId: "noun-predicate" }], modifiers: ["［昨日駅で会った］修饰人"], omittedElements: ["会った主体由上下文判断"], relatedTopics: ["relative-clause", "judgment-sentence"] },
    { id: "breakdown-014", sentence: "昨日学校で先生からもらった資料を家で読みました。", reading: "きのう がっこうで せんせいから もらった しりょうを いえで よみました。", translation: "昨天在家读了在学校从老师那里拿到的资料。", mainPredicate: "読みました", mainSkeleton: "資料を家で読みました", chunks: [{ text: "昨日", role: "主句时间", scope: "main" }, { text: "学校で", role: "修饰从句地点", scope: "modifier", particleId: "de" }, { text: "先生から", role: "资料来源", scope: "modifier", particleId: "kara" }, { text: "もらった", role: "修饰谓语", scope: "modifier", verbId: "ta-form" }, { text: "資料を", role: "主句对象", scope: "main", particleId: "wo" }, { text: "家で", role: "主句动作地点", scope: "main", particleId: "de" }, { text: "読みました", role: "中心谓语", scope: "main", verbId: "ta-form" }], modifiers: ["［学校で先生からもらった］修饰資料"], omittedElements: ["得到和阅读的主体由上下文判断"], relatedTopics: ["relative-clause", "long-predicate"] },
    { id: "breakdown-015", sentence: "昨日先生が授業で紹介してくれた本を図書館で借りました。", reading: "きのう せんせいが じゅぎょうで しょうかいしてくれた ほんを としょかんで かりました。", translation: "昨天在图书馆借了老师上课介绍给我们的书。", mainPredicate: "借りました", mainSkeleton: "本を図書館で借りました", chunks: [{ text: "昨日", role: "主句时间", scope: "main" }, { text: "先生が", role: "修饰从句主体", scope: "modifier", particleId: "ga" }, { text: "授業で", role: "介绍地点", scope: "modifier", particleId: "de" }, { text: "紹介してくれた", role: "修饰谓语", scope: "modifier", verbId: "te-form" }, { text: "本を", role: "主句对象", scope: "main", particleId: "wo" }, { text: "図書館で", role: "借书地点", scope: "main", particleId: "de" }, { text: "借りました", role: "中心谓语", scope: "main", verbId: "ta-form" }], modifiers: ["［先生が授業で紹介してくれた］修饰本"], omittedElements: ["借书者和くれる的受益者从上下文理解"], relatedTopics: ["relative-clause", "long-predicate", "main-subordinate"] }
  ];

  const wordOrderComparisons = [
    { id: "order-001", title: "时间背景的位置", baseMeaning: "我昨天在学校见到了老师。", variants: [
      { sentence: "私は昨日学校で先生に会いました。", correct: true, naturalness: "natural", focus: "中性叙述", context: "普通回答发生了什么", explanation: "主题后依次交代时间、地点和对象。" },
      { sentence: "昨日、私は学校で先生に会いました。", correct: true, naturalness: "natural", focus: "时间背景", context: "开始讲昨天的事情", explanation: "先建立昨天这一背景，很自然。" },
      { sentence: "先生に私は昨日学校で会いました。", correct: true, naturalness: "context", focus: "对比见面对象", context: "需要与其他人对比", explanation: "特定对比语境可成立，普通叙述不够自然。" }
    ] },
    { id: "order-002", title: "地点前置", baseMeaning: "我在图书馆读了这本书。", variants: [
      { sentence: "私は図書館でこの本を読みました。", correct: true, naturalness: "natural", focus: "中性叙述", context: "普通说明", explanation: "地点位于对象前。" },
      { sentence: "図書館で、私はこの本を読みました。", correct: true, naturalness: "natural", focus: "地点背景", context: "先说图书馆发生的事", explanation: "地点前置形成场景。" },
      { sentence: "私はこの本を読みました図書館で。", correct: false, naturalness: "incorrect", focus: "口语追加", context: "基础标准句不采用", explanation: "完整谓语后追加地点不作为基础中性语序。" }
    ] },
    { id: "order-003", title: "对象靠近谓语", baseMeaning: "我昨天见了田中。", variants: [
      { sentence: "私は昨日田中さんに会いました。", correct: true, naturalness: "natural", focus: "见面对象", context: "中性叙述", explanation: "对象自然靠近会う。" },
      { sentence: "私は田中さんに昨日会いました。", correct: true, naturalness: "context", focus: "时间或对象对比", context: "对比不是今天", explanation: "可成立，但需要语境支持。" },
      { sentence: "私は会いました昨日田中さんに。", correct: false, naturalness: "incorrect", focus: "无", context: "基础标准句", explanation: "谓语过早结束整句。" }
    ] },
    { id: "order-004", title: "主题省略", baseMeaning: "今天去学校。", variants: [
      { sentence: "私は今日学校に行きます。", correct: true, naturalness: "natural", focus: "明确或对比我", context: "首次说明主体", explanation: "主体不明确时保留主题。" },
      { sentence: "今日学校に行きます。", correct: true, naturalness: "natural", focus: "时间与行动", context: "谁去已明确", explanation: "日常语境中很自然。" },
      { sentence: "私は今日学校に私は行きます。", correct: false, naturalness: "incorrect", focus: "重复", context: "无", explanation: "重复主题标记不自然。" }
    ] },
    { id: "order-005", title: "は的地点对比", baseMeaning: "在东京工作，在大阪不工作。", variants: [
      { sentence: "東京では働きますが、大阪では働きません。", correct: true, naturalness: "natural", focus: "地点对比", context: "比较两地", explanation: "で＋は把动作地点设为对比范围。" },
      { sentence: "東京で働きます。", correct: true, naturalness: "natural", focus: "普通地点", context: "单纯说明工作地点", explanation: "没有明确对比。" },
      { sentence: "東京には働きます。", correct: false, naturalness: "incorrect", focus: "无", context: "动作地点", explanation: "働く的动作地点用で。" }
    ] },
    { id: "order-006", title: "存在句的信息重点", baseMeaning: "老师在教室里。", variants: [
      { sentence: "教室に先生がいます。", correct: true, naturalness: "natural", focus: "教室里有什么人", context: "引入新存在者", explanation: "地点在前，先生が是新信息。" },
      { sentence: "先生は教室にいます。", correct: true, naturalness: "natural", focus: "老师在哪里", context: "老师已是话题", explanation: "主题在前，地点是新说明。" },
      { sentence: "教室で先生があります。", correct: false, naturalness: "incorrect", focus: "无", context: "存在句", explanation: "存在地点用に，人用います。" }
    ] },
    { id: "order-007", title: "比较句的焦点", baseMeaning: "东京比大阪大。", variants: [
      { sentence: "東京は大阪より大きいです。", correct: true, naturalness: "natural", focus: "东京的评价", context: "简单比较", explanation: "东京是主题，大阪是基准。" },
      { sentence: "大阪より東京のほうが大きいです。", correct: true, naturalness: "natural", focus: "东京这一方", context: "明确选择较大一方", explanation: "のほうが加强所选一方。" },
      { sentence: "東京より大阪は大きいです。", correct: true, naturalness: "context", focus: "大阪", context: "想表达大阪比东京大", explanation: "语法成立，但意思与原句相反。" }
    ] },
    { id: "order-008", title: "修饰范围", baseMeaning: "昨天在车站遇到的人。", variants: [
      { sentence: "昨日駅で会った人", correct: true, naturalness: "natural", focus: "人及其修饰", context: "名词修饰", explanation: "整个从句位于人之前。" },
      { sentence: "人、昨日駅で会った", correct: false, naturalness: "incorrect", focus: "无", context: "基础名词修饰", explanation: "日语修饰语通常不放在名词后。" },
      { sentence: "昨日会った駅の人", correct: true, naturalness: "context", focus: "车站所属的人", context: "可能产生不同修饰关系", explanation: "语法可行，但结构和原意不同。" }
    ] },
    { id: "order-009", title: "原因从句的位置", baseMeaning: "因为下雨，所以不去。", variants: [
      { sentence: "雨が降っているので、行きません。", correct: true, naturalness: "natural", focus: "先原因后结果", context: "中性说明", explanation: "原因从句在主句前。" },
      { sentence: "行きません。雨が降っているので。", correct: true, naturalness: "context", focus: "先结论后补充", context: "口语追加说明", explanation: "会话中可能出现，但不作为基础复杂句模板。" },
      { sentence: "雨が降っている、ので行きません。", correct: false, naturalness: "incorrect", focus: "无", context: "连接结构", explanation: "ので与前句普通形直接连接，不能这样任意切开。" }
    ] },
    { id: "order-010", title: "从句主体", baseMeaning: "我昨天买的书。", variants: [
      { sentence: "私が昨日買った本", correct: true, naturalness: "natural", focus: "买书的人", context: "普通修饰从句", explanation: "从句主体使用が。" },
      { sentence: "私の昨日買った本", correct: true, naturalness: "context", focus: "口语或特定结构", context: "の替代が存在限制", explanation: "部分名词修饰从句可用の，但不能机械替换所有が。" },
      { sentence: "私は昨日買った本", correct: false, naturalness: "incorrect", focus: "边界不清", context: "想表达‘我买的书’", explanation: "从句内普通主体通常不用は；该形式还可能被理解为主句主题未完。" }
    ] }
  ];

  const predicateChallenges = [
    ["predicate-01", "私は毎日日本語を勉強しています。", "勉強しています", "ている整体是主句谓语。"],
    ["predicate-02", "昨日買った本を読みました。", "読みました", "買った修饰本，中心谓语是句尾的読みました。"],
    ["predicate-03", "雨が降っているので、今日は出かけません。", "出かけません", "前半是原因从句。"],
    ["predicate-04", "田中さんは明日来ると言いました。", "言いました", "来る位于引用内容内。"],
    ["predicate-05", "時間があれば、いっしょに行きましょう。", "行きましょう", "あれば结束条件从句。"],
    ["predicate-06", "日本へ来たとき、写真を撮りました。", "撮りました", "来た位于时间从句。"],
    ["predicate-07", "駅で会った人は先生です。", "先生です", "会った修饰人。"],
    ["predicate-08", "先生が紹介してくれた店に行きました。", "行きました", "紹介してくれた修饰店。"],
    ["predicate-09", "仕事が終わってから、友達と食事をしました。", "食事をしました", "終わってから是时间先后从句。"],
    ["predicate-10", "昨日先生が授業で紹介してくれた本を図書館で借りました。", "借りました", "最后的借りました承担整句时态和判断。"]
  ].map(([id, sentenceText, predicateText, explanation]) => ({ id, sentence: sentenceText, predicate: predicateText, explanation }));

  const exercises = [
    ["sentence-exercise-001", "identify-predicate", "「私は昨日図書館で本を読みました」的中心谓语是什么？", ["私は", "図書館で", "本を", "読みました"], "読みました", "句尾的読みました承担动作、过去和礼貌。", "其他部分都是围绕谓语补充的成分。", "predicate-core"],
    ["sentence-exercise-002", "identify-component", "「図書館で本を読みます」中的「図書館で」是什么成分？", ["存在地点", "动作地点", "动作对象", "方向"], "动作地点", "読む是动作，图书馆是动作发生的场所。", "存在地点会与いる／ある等搭配并使用に。", "action-place-component"],
    ["sentence-exercise-003", "particle", "教室（　）学生がいます。", ["に", "で", "を", "へ"], "に", "存在地点用に。", "で标动作地点；を标对象或路径；へ标方向。", "existence-sentence"],
    ["sentence-exercise-004", "ordering", "请选择最自然的中性顺序。", ["私は昨日図書館で本を読みました。", "私は読みました昨日図書館で本を。", "本を私は読みました図書館で昨日。"], "私は昨日図書館で本を読みました。", "主题、时间、地点、对象位于句尾谓语前。", "其他选项把补充成分放到完整谓语之后，不适合作为基础中性叙述。", "basic-word-order"],
    ["sentence-exercise-005", "expansion", "从「勉強します」扩展为‘每天在图书馆学习日语’，选择正确句子。", ["毎日図書館で日本語を勉強します。", "毎日に図書館に日本語が勉強します。", "日本語で図書館を勉強します。"], "毎日図書館で日本語を勉強します。", "毎日通常不加に，动作地点用で，对象用を。", "其他选项混淆时间、地点和对象助词。", "sentence-builder"],
    ["sentence-exercise-006", "ellipsis", "问：「もう昼ご飯を食べましたか。」答：「はい、食べました。」回答省略了什么？", ["吃饭的人和昼ご飯を", "谓语", "过去时", "礼貌形式"], "吃饭的人和昼ご飯を", "问句已经提供人物语境和对象，回答只保留新判断。", "省略不等于这些成分不存在。", "ellipsis-context"],
    ["sentence-exercise-007", "identify-main-predicate", "「昨日買った本を読みました」的主句谓语是？", ["買った", "本を", "読みました", "昨日"], "読みました", "買った修饰本，句尾読みました是主句中心。", "不要把修饰从句里的过去形当作整句谓语。", "long-predicate"],
    ["sentence-exercise-008", "modifier-scope", "「昨日駅で会った人」中修饰「人」的是哪一部分？", ["昨日駅で会った", "駅で", "会った人", "昨日"], "昨日駅で会った", "时间、地点和会った共同组成修饰从句。", "只取駅で或昨日会漏掉从句的其他成分。", "relative-clause"],
    ["sentence-exercise-009", "naturalness", "普通中性叙述‘我昨天在学校见到田中’，最自然的是？", ["私は昨日学校で田中さんに会いました。", "田中さんに私は昨日学校で会いました。", "私は会いました田中さんに昨日学校で。"], "私は昨日学校で田中さんに会いました。", "成分按常见信息顺序位于句尾谓语前。", "第二句特定对比语境可成立；第三句不适合作为基础中性语序。", "word-order"],
    ["sentence-exercise-010", "find-error", "「学校に日本語を勉強します」的问题在哪里？", ["动作地点助词", "对象助词", "谓语时态", "主题省略"], "动作地点助词", "学习发生的地点应使用で。", "日本語を和勉強します本身正确。", "action-place-component"],
    ["sentence-exercise-011", "connection", "连接‘吃早饭’和‘去学校’，最自然的是？", ["朝ご飯を食べて、学校へ行きます。", "朝ご飯を食べるので学校へ。", "朝ご飯を食べます学校へ行きます。"], "朝ご飯を食べて、学校へ行きます。", "て形可以顺序连接两个动作。", "ので表示原因；两个完整句不能无连接直接相接。", "parallel-actions"],
    ["sentence-exercise-012", "main-clause", "「雨が降っているので、今日は出かけません」的主句是哪部分？", ["雨が降っているので", "今日は出かけません", "雨が", "降っている"], "今日は出かけません", "主句承担整句最终否定判断。", "前半是原因从句。", "main-subordinate"],
    ["sentence-exercise-013", "particle", "図書館（　）本を読みます。", ["で", "に", "へ", "から"], "で", "读书是动作，图书馆是动作场所。", "に用于存在或到达点。", "action-sentence"],
    ["sentence-exercise-014", "particle", "先生は教室（　）います。", ["に", "で", "を", "より"], "に", "老师存在于教室，存在地点用に。", "で用于动作场所。", "existence-place-component"],
    ["sentence-exercise-015", "time", "哪一句的时间助词最自然？", ["七時に起きます。", "毎日に起きます。", "明日に行きます。", "来週に毎日勉強します。"], "七時に起きます。", "具体钟点常使用に。", "毎日、明日、来週等通常不加に。", "time-component"],
    ["sentence-exercise-016", "topic-focus", "回答「誰が来ましたか」最自然的是？", ["田中さんが来ました。", "田中さんは来ました。", "田中さんを来ました。"], "田中さんが来ました。", "回答疑问词主体时，田中是新焦点，用が。", "は可用于已有话题或对比，不是此处最直接回答。", "topic-vs-subject"],
    ["sentence-exercise-017", "existence", "‘桌上有一本书’的正确结构是？", ["机の上に本があります。", "机の上で本をあります。", "机の上へ本がいます。"], "机の上に本があります。", "无生命物存在用あります，地点に、主体が。", "います用于人或动物；で不是存在地点。", "existence-sentence"],
    ["sentence-exercise-018", "movement", "‘坐电车去学校’应选择？", ["電車で学校へ行きます。", "電車に学校で行きます。", "電車を学校に行きます。"], "電車で学校へ行きます。", "交通手段用で，方向用へ。", "其他选项错配手段和目标关系。", "movement-sentence"],
    ["sentence-exercise-019", "departure", "「家を出ます」中的を表示什么？", ["离开的地点", "动作对象", "存在地点", "比较基准"], "离开的地点", "出る与を搭配时，を标离开的空间。", "を不只标普通动作对象。", "arrival-departure"],
    ["sentence-exercise-020", "giving", "‘朋友给了我一本书’最自然的是？", ["友達が私に本をくれました。", "私が友達に本をくれました。", "友達を私が本にくれました。"], "友達が私に本をくれました。", "くれる表示他人向我方给予。", "第二句人物方向与くれる冲突。", "giving-sentence"],
    ["sentence-exercise-021", "change", "表示‘房间自然变安静了’的是？", ["部屋が静かになりました。", "部屋を静かにしました。", "部屋で静かをなりました。"], "部屋が静かになりました。", "自然变化主体用が，な形容词变为に再接なる。", "第二句表示人为把房间弄安静。", "change-sentence"],
    ["sentence-exercise-022", "quotation", "间接引用‘田中说明天去’最自然的是？", ["田中さんは明日行くと言いました。", "田中さんは明日行きますと思いました。", "田中さんを明日行くで言いました。"], "田中さんは明日行くと言いました。", "间接引用内容使用普通形＋と。", "引用主句的礼貌由言いました承担。", "quotation-sentence"],
    ["sentence-exercise-023", "modifier", "哪一个是‘昨天买的书’？", ["昨日買った本", "本昨日買った", "昨日買いました本"], "昨日買った本", "普通形修饰从句位于名词前。", "修饰名词时不用礼貌形買いました。", "relative-clause"],
    ["sentence-exercise-024", "comparison", "‘东京比大阪大’的正确句子是？", ["東京は大阪より大きいです。", "東京より大阪は大きいです。", "東京で大阪が大きいです。"], "東京は大阪より大きいです。", "东京是评价主题，大阪是比较基准。", "第二句表达大阪比东京大，意思相反。", "comparison-sentence"],
    ["sentence-exercise-025", "identify-main-predicate", "长句「昨日先生が授業で紹介してくれた本を図書館で借りました」的中心谓语是？", ["紹介してくれた", "本を", "図書館で", "借りました"], "借りました", "最后的借りました承担主句过去和礼貌判断。", "紹介してくれた位于修饰本的从句内。", "long-predicate"]
  ].map(([id, type, question, options, answer, explanation, otherWhy, relatedTopic]) => ({ id, type, question, options, answer, explanation, otherWhy, relatedTopic }));

  const navGroups = [
    { title: "一、句子的核心", items: coreTopics.map(item => ({ type: "topic", id: item.id })) },
    { title: "二、基础句型", items: patterns.filter(item => item.id !== "relative-clause").map(item => ({ type: "pattern", id: item.id })) },
    { title: "三、句子成分", items: components.map(item => ({ type: "component", id: item.id })) },
    { title: "四、句子扩展", items: expansionTopics.map(item => ({ type: "topic", id: item.id })) },
    { title: "五、语序与重点", items: orderTopics.map(item => ({ type: "topic", id: item.id })) },
    { title: "六、复杂句基础", items: [{ type: "pattern", id: "relative-clause" }, ...complexTopics.map(item => ({ type: "topic", id: item.id }))] }
  ];

  window.JP_SENTENCE_STRUCTURE_DATA = {
    title: "句子结构",
    description: "从简单句到复杂句，理解日语句子如何由主题、时间、地点、对象、修饰语和谓语逐层组成。",
    scopeNote: "不按 JLPT 等级划线；以日常会话、生活、学校、工作和基础阅读中的常见结构为收录标准。",
    principle: "日语句子不是按照固定单词顺序机械排列，而是由助词标记关系，并以句尾谓语作为句子中心。",
    defaultViewId: "sentence-overview",
    specialPages: [
      { id: "sentence-overview", name: "结构总览" },
      { id: "sentence-builder", name: "句子扩展器" },
      { id: "sentence-breakdown", name: "句子拆解器" },
      { id: "word-order", name: "语序对比" },
      { id: "sentence-exercises", name: "结构练习" }
    ],
    overviewFilters: ["全部", "基础", "动作", "状态", "存在", "移动", "比较", "变化", "修饰", "复杂句", "日常高频"],
    navGroups, topics, patterns, components, builderTemplates, breakdowns, wordOrderComparisons, predicateChallenges, exercises
  };
}());
