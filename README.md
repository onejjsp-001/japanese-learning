# 日语学习地图：五十音基础与六类学习模块

这是一个使用原生 HTML、CSS 和 JavaScript 编写的日语学习网站，无后端、无第三方依赖。可以在线访问，也可以直接双击根目录的 `index.html` 本地运行。

## 在线访问

[打开日语学习网站](https://onejjsp-001.github.io/japanese-learning/)

## 项目文件

- `index.html`：页面语义结构与唯一网页入口。
- `style.css`：首页五十音表、六类总览、阶段子导图、详情抽屉、深色模式及响应式布局。
- `script.js`：导航、搜索、等级筛选、详情、关系跳转、学习状态迁移与 `localStorage`。
- `data.js`：通用知识点、六类导航引用、唯一假名表和关系数据。
- `conjugation-data.js`：新版“动词变形”模块的统一数据，包含22项变形、总览、规律表和关系图。
- `particle-data.js`：新版“助词”模块的唯一数据源，包含助词、对比、句子结构和练习题。
- `state-expression-data.js`：新版“名词・形容词・状态表达”模块的唯一数据源，包含词类变化、状态表达、自动词／他动词对比、日常扩展和练习题。
- `sentence-structure-data.js`：新版“句子结构”模块的唯一数据源，包含结构主题、基础句型、句子成分、扩展器、拆解句、语序对比和练习题。
- `README.md`：结构、迁移与扩展说明。

## 首页结构与六类体系

首页先直接渲染完整平假名表和片假名表，然后依次显示：

1. 句子结构
2. 动词变形
3. 助词
4. 名词・形容词・状态表达
5. 基础语法功能
6. 日语逻辑与实际表达

“五十音图与发音”不再是一级课程分类。旧 `kana` 入口会兼容返回首页并定位五十音区域；假名数据和相关知识点仍只保存一份。

## 旧 23 类到当前首页结构的映射

| 旧分类 | 新分类 |
|---|---|
| 五十音与发音 | 首页完整五十音基础区（非课程分类） |
| 日语句子的基本结构 | 日语语序与句子结构 |
| 判断句与名词句 | 名词、形容词与状态表达 |
| 助词系统 | 助词（独立数据驱动模块） |
| 指示词系统 | 名词、形容词与状态表达 |
| 动词基础 | 动词变形 |
| 动词重要逻辑 | 名词、形容词与状态表达 |
| 形容词 | 名词、形容词与状态表达 |
| 存在与所有 | 名词、形容词与状态表达 |
| 数量、时间与日期 | 基础语法功能 |
| 疑问词 | 基础语法功能 |
| 常用基础句型 | 基础语法功能 |
| 原因与理由 | 基础语法功能 |
| 比较表达 | 基础语法功能 |
| 条件表达基础 | 基础语法功能 |
| 推测与样态基础 | 基础语法功能 |
| 目的与变化 | 基础语法功能 |
| 授受表达 | 基础语法功能 |
| 普通体与礼貌体 | 日语逻辑与实际表达 |
| 名词修饰与从句 | 日语语序与句子结构 |
| 敬语与礼貌意识基础 | 日语逻辑与实际表达 |
| 日语特有思维 | 日语逻辑与实际表达 |
| N3前必须掌握的连接表达 | 基础语法功能 |

## 数据模型

`data.js` 最终输出 `window.JP_MINDMAP_DATA`：

```js
{
  categories: [], // 六类正式课程及其章节；章节仅保存 itemIds / crossReferenceIds
  kanaFoundation: {}, // 首页五十音基础内容的唯一归属，不计入六类编号
  items: [],      // 知识点唯一正文表
  migrationAliases: {},
  kanaTable: {}
}
```

每个知识点包含：

```js
{
  id: "全局唯一且永久稳定的ID",
  categoryId: "verb",
  sectionId: "verb-basic",
  stage: 2,
  order: 4,
  prerequisites: [],
  related: [],
  crossReferences: [],
  grammarFunction: [],
  conjugationSource: ""
}
```

同一知识点可以出现在其他章节的 `crossReferenceIds` 中，但正文仍只存在 `items` 一次。例如「～てください」主归“基础语法功能”，通过 `conjugationSource` 指向「て形」。

## 学习状态迁移

- 继续使用旧键 `jp-map-progress-v1`，原有 ID 的状态无需变化。
- 合并重复知识点时，`migrationAliases` 把旧 ID 映射到保留的主 ID。
- `script.js` 的 `migrateProgress()` 还会兼容“分类路径/知识点名称”形式的早期记录。
- 若两个旧记录合并，保留学习程度更高的状态：`已掌握 > 学习中 > 未学习`。

## 全站搜索相关性

全站搜索在 `script.js` 中为不同模块建立轻量字段索引，不再把整个知识对象或全部正文作为同一优先级进行 `includes()` 判断。匹配顺序为：标题／符号、别名、搜索关键词、标签、标题前缀与包含、核心摘要、句型、常见搭配、例句、正文。

结果分为“最佳匹配”“相关知识”“正文与例句中的补充结果”。正文和例句只能进入最后一组，不能排在主要知识点之前。单字符查询会关闭摘要、句型、搭配、例句和正文匹配，只检查标题、别名、关键词与标签；因此搜索「に」时，助词「に」会成为第一结果，不会返回所有偶然含有「に」的例句。「に」「へ」「と」等既是单个假名又是助词的字符，在全站搜索中优先按助词处理；纯假名查询如「あ」仍会定位五十音图。

各模块自己的搜索框仍保持较宽松的模块内全文检索，便于已经进入课程后查找例句或说明。新增数据时，应把同义名称放入别名、明确检索词放入关键词或 `searchTags`、分类概念放入标签，不要依赖正文偶然出现某个词。

## 添加新知识点

1. 在 `data.js` 使用 `addItem()` 增加一条唯一正文，ID 发布后不要修改。
2. 设置 `preferredCategory`，并在 `chooseSection()` 中指定 `sectionId`。
3. 需要跨模块展示时，只在对应章节加入 `crossReferenceIds`，不要再创建一份正文。
4. 若依赖某种动词变形，设置 `conjugationSource`；一般关系写入 `related`。
5. 动词变形详情可增加：

```js
detail: {
  conjugationTable: [
    { type: "一类", rule: "变化规则", example: "代表动词" },
    { type: "二类", rule: "变化规则", example: "代表动词" },
    { type: "三类", rule: "变化规则", example: "代表动词" }
  ],
  specialChanges: "特殊变化",
  followUps: ["可连接语法"],
  practice: "简单练习"
}
```

完成后直接刷新 `index.html`，不需要编译或启动服务器。

## 添加新的动词变形

1. 打开 `conjugation-data.js`，在 `conjugations` 数组中按现有格式增加一项。
2. 每项填写 `id`、名称、分类、含义、用途、四类规则、例句、错误和 `relatedForms`。
3. 把新 ID 加入 `navGroups` 的对应分组；需要出现在总览时，再加入 `overviewIds`。
4. `relatedForms` 只填写已经存在的变形 ID，页面会自动生成可点击关联按钮。

保存后刷新根目录 `index.html` 即可，不需要修改 HTML 页面结构。

## 添加新的助词

助词模块不以 JLPT 等级作为收录边界，而以日常使用频率、基础重要性和实际学习价值为准。当前包含 50 个唯一表达、38 组对比、14 种句子结构和 24 道场景练习。

1. 打开 `particle-data.js`。单助词可以继续使用 `particle(...)`；复合助词和助词性表达使用 `expression(...)`，并明确填写 `expressionType`：`particle`、`compound-particle` 或 `particle-expression`。
2. 为新内容设置一个稳定且唯一的 `id`。发布后不要修改 ID，也不要为不同导航路径复制正文对象，否则会破坏学习记录和关联关系。
3. 除核心含义、核心印象、用法、例句和常见错误外，补充 `register`、`frequency`、`dailyPriority`、`components`、`nounModifier`、`relatedParticles`、`relatedExpressions` 和 `searchTags`。可修饰名词的表达要填写对应形式，例如 `についての`、`に関する`、`における`。尚未建立独立课程、只需建立轻量关联的句型可以写入 `relatedConcepts`，不要为此复制一份正文。
4. 在六个关系型 `navGroups` 中为这个 ID 选择一个最主要的导航分组。跨分组关系使用 `categories`、关联表达和对比页表示，不要让同一 ID 在左侧目录重复出现。
5. 新辨析加入 `comparisons`，新结构加入 `structures`，新场景题加入 `exercises`。对比、结构和练习中的助词 ID 必须已经存在；表达对象的 `comparisons` 会自动补充反向关联。
6. 总览筛选依赖 `overviewGroups`；搜索还会读取语域、名词修饰形式、关联表达和 `searchTags`，因此请补充“日常口语”“正式表达”“截止时间”等用户可能输入的中文关键词。

保存后刷新根目录 `index.html` 即可，不需要修改 HTML 页面结构。新增内容应同时检查详情页、对比页、场景练习、模块内搜索和全站搜索。

旧“助词系统”的阶段目录已从正式分类中删除。旧知识点 ID 仅作为兼容数据保留，不再进入首页计数、课程导航或搜索，避免破坏已有本地记录。

## 添加新的名词、形容词或状态表达

新版模块的正文统一放在 `state-expression-data.js`，不要在 `data.js` 复制同一个知识点。

1. 在 `topics` 数组中增加一个 `topic(...)`，并使用发布后保持不变的唯一 `id`。
2. 填写类别、标题、参考等级、核心含义、基本结构、至少两个例句和至少两个常见错误。
3. 在 `navGroups` 的对应分组引用新 ID；跨知识点关系写入 `relatedTopics`。
4. 与助词或动词变形关联时，分别填写 `particleLinks` 或 `verbLinks`，页面会自动生成跨模块按钮。
5. 自动词／他动词组加入 `transitivePairs`；重点辨析加入 `comparisons`；场景题加入 `exercises`。
6. `level` 只是学习难度参考，不是收录上限。只要属于高频日常基础表达，即使通常标为 N2 或更高，也可以放入“日常扩展（不限等级）”。

目前该模块包含 33 个主题、10 组自动词／他动词、10 组重点对比和 12 道场景练习。旧名词状态阶段数据仍保留作本地学习记录兼容，但不会进入正式导航、首页计数或全站搜索。

## 句子结构模块

“句子结构”不按 JLPT 等级切割，而是按实际理解顺序组织：先找句尾谓语和助词关系，再学习基础句型、句子成分、扩展方式、语序重点和复杂句骨架。语序对比会分别标出语法是否正确、自然度、信息重点和适用语境；“语法正确”不代表在所有场景都同样自然。

模块正文统一保存在 `sentence-structure-data.js`：

- `topics`：结构知识主题。
- `patterns`：12 个基础句型。
- `components`：13 个句子成分。
- `builderTemplates`：句子扩展器场景。
- `breakdowns`：句子拆解器例句。
- `wordOrderComparisons`：语序对比组。
- `predicateChallenges`：找主句谓语的专项例子。
- `exercises`：结构练习。

### 扩展句子结构内容

1. 新基础句型加入 `patterns`；新成分加入 `components`；普通结构知识加入 `topics`。每项都使用稳定且唯一的 `id`，发布后不要改名或复制对象。
2. 把新知识点的 ID 引用到 `navGroups` 的一个主要分组。跨分组关系写入 `relatedTopics`，不要再创建另一份正文。
3. 扩展器场景加入 `builderTemplates`，每个 `steps` 项填写显示文本、成分角色、助词、解释和是否可省略。
4. 拆解句加入 `breakdowns`，明确 `mainPredicate`、`mainSkeleton`、`chunks`、修饰关系和省略成分。
5. 语序辨析加入 `wordOrderComparisons`。每个变体分别填写 `correct`、`naturalness`、`focus`、`context` 和 `explanation`。
6. 新练习加入 `exercises`，并用 `relatedTopic` 指向已经存在的稳定知识点 ID。
7. 跨模块跳转分别使用 `particleLinks`、`verbLinks`、`stateLinks`；例句局部链接使用 `segments` 的 `module` 和 `target`。目标 ID 必须已存在。
8. 搜索会自动读取标题、说明、结构、例句、错误和 `tags`；为同义搜索词补充 `tags` 即可，不需要维护第二份搜索数据。

第4到第6组使用三种专用课程模型，不能用通用默认正文批量补齐：

- `lessonType: "expansion"`：填写 `baseSentence`、`addedPart`、`resultSentence`、`role`、`rules`、`placement`、`omission`、对比和独立练习。页面展示句子逐层扩展过程。
- `lessonType: "wordOrder"`：填写 `baseMeaning`、`principle` 和至少三个 `variants`；每个变体分别说明语法成立与否、自然度、焦点、语境和原因。
- `lessonType: "clause"`：填写 `connections`、`formRules`、`subjectRule`、`tenseRule`、`boundary`、至少三个例句和该从句独有错误。页面突出从句边界与主句谓语。

通用帮助函数只能补充技术字段和空数组，不能为不同知识点统一生成例句、错误、语序说明或练习。自动化检查会验证三组课程的关键字段、例句数量和重复内容。

模块地址使用 `#sentence/稳定ID`。拆解器和语序对比分别使用 `#sentence/sentence-breakdown/例句ID` 与 `#sentence/word-order/对比ID`，因此可以直接收藏并通过浏览器前进、后退恢复。旧句子结构知识点仍保留在 `data.js` 供原有 `localStorage` 记录迁移使用，但旧阶段目录不会渲染或参与搜索。
