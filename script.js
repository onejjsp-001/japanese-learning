/*
 * 交互层：总览、分类子导图、搜索、筛选、详情与本地学习状态。
 * 知识点正文只存在 data.js 的 items 中；分类和关系图只保存知识点 ID。
 */
(function () {
  "use strict";

  const DATA = window.JP_MINDMAP_DATA;
  if (!DATA) throw new Error("学习数据未加载，请确认 data.js 位于 script.js 之前。");
  const VERB_DATA = window.JP_VERB_CONJUGATION_DATA;
  if (!VERB_DATA) throw new Error("动词变形数据未加载，请确认 conjugation-data.js 位于 script.js 之前。");
  const PARTICLE_DATA = window.JP_PARTICLE_DATA;
  if (!PARTICLE_DATA) throw new Error("助词数据未加载，请确认 particle-data.js 位于 script.js 之前。");
  const STATE_DATA = window.JP_STATE_EXPRESSION_DATA;
  if (!STATE_DATA) throw new Error("状态表达数据未加载，请确认 state-expression-data.js 位于 script.js 之前。");
  const SENTENCE_DATA = window.JP_SENTENCE_STRUCTURE_DATA;
  if (!SENTENCE_DATA) throw new Error("句子结构数据未加载，请确认 sentence-structure-data.js 位于 script.js 之前。");

  const STORAGE = {
    progress: "jp-map-progress-v1", // 沿用旧键，保证上一版记录继续可用
    theme: "jp-map-theme-v1"
  };
  const STATUS_RANK = { unlearned: 0, learning: 1, mastered: 2 };
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const itemById = new Map(DATA.items.map(item => [item.id, item]));
  const categoryById = new Map(DATA.categories.map(category => [category.id, category]));
  const verbFormById = new Map(VERB_DATA.conjugations.map(form => [form.id, form]));
  const particleById = new Map(PARTICLE_DATA.particles.map(item => [item.id, item]));
  const particleComparisonById = new Map(PARTICLE_DATA.comparisons.map(item => [item.id, item]));
  const stateTopicById = new Map(STATE_DATA.topics.map(item => [item.id, item]));
  const stateComparisonById = new Map(STATE_DATA.comparisons.map(item => [item.id, item]));
  const statePairById = new Map(STATE_DATA.transitivePairs.map(item => [item.id, item]));
  const sentenceTopicById = new Map(SENTENCE_DATA.topics.map(item => [item.id, item]));
  const sentencePatternById = new Map(SENTENCE_DATA.patterns.map(item => [item.id, item]));
  const sentenceComponentById = new Map(SENTENCE_DATA.components.map(item => [item.id, item]));
  const sentenceBuilderById = new Map(SENTENCE_DATA.builderTemplates.map(item => [item.id, item]));
  const sentenceBreakdownById = new Map(SENTENCE_DATA.breakdowns.map(item => [item.id, item]));
  const sentenceOrderById = new Map(SENTENCE_DATA.wordOrderComparisons.map(item => [item.id, item]));
  const verbLegacyNameToView = new Map(Object.entries({
    "辞書形": "dictionary-form", "ます形": "masu-form", "ない形": "nai-form", "て形": "te-form", "た形": "ta-form",
    "ば形": "ba-form", "意向形": "volitional-form", "命令形": "imperative-form", "辞書形＋な": "prohibition-form",
    "可能形": "potential-form", "受身形": "passive-form", "使役形": "causative-form", "使役受身形": "causative-passive-form",
    "～たいです": "tai-form", "ている": "teiru-form", "ておく": "teoku-form", "～てみる": "temiru-form", "てしまう": "teshimau-form",
    "～なければなりません": "nakereba-form", "～なくてもいいです": "nakutemoii-form"
  }));
  const learningItems = DATA.items.filter(item => categoryById.has(item.categoryId));
  const kanaCharacters = [...new Set([
    ...DATA.kanaTable.hiragana.flat(),
    ...DATA.kanaTable.katakana.flat()
  ].filter(Boolean))];
  const kanaSearchAliases = {
    all: ["五十音", "五十音图", "假名", "kana"],
    hiragana: ["平假名", "ひらがな", "hiragana"],
    katakana: ["片假名", "カタカナ", "katakana"]
  };

  const state = {
    viewCategoryId: null,
    expanded: new Set(),
    selectedId: null,
    verbViewId: VERB_DATA.defaultViewId,
    particleViewId: PARTICLE_DATA.defaultViewId,
    particleQuery: "",
    particleOverviewFilter: "全部",
    particleComparisonId: PARTICLE_DATA.comparisons[0]?.id || "",
    particleExerciseIndex: 0,
    particleExerciseChoice: "",
    particleExerciseSubmitted: false,
    stateViewId: STATE_DATA.defaultViewId,
    stateQuery: "",
    stateComparisonId: STATE_DATA.comparisons[0]?.id || "",
    statePairId: STATE_DATA.transitivePairs[0]?.id || "",
    stateWordTypeId: STATE_DATA.wordTypes[0]?.id || "noun",
    stateExerciseIndex: 0,
    stateExerciseChoice: "",
    stateExerciseSubmitted: false,
    sentenceViewId: SENTENCE_DATA.defaultViewId,
    sentenceQuery: "",
    sentenceOverviewFilter: "全部",
    sentenceBuilderId: SENTENCE_DATA.builderTemplates[0]?.id || "",
    sentenceBuilderSteps: new Set(),
    sentenceBuilderLastStep: "",
    sentenceBreakdownId: SENTENCE_DATA.breakdowns[0]?.id || "",
    sentenceOrderId: SENTENCE_DATA.wordOrderComparisons[0]?.id || "",
    sentenceExerciseIndex: 0,
    sentenceExerciseChoice: "",
    sentenceExerciseSubmitted: false,
    catalogCollapsed: false,
    catalogScrollTop: 0,
    filter: "全部",
    query: "",
    progress: migrateProgress(readStorage(STORAGE.progress, {}))
  };

  const els = {
    map: $("#mindMap"), detailPanel: $("#detailPanel"), detail: $("#detailContent"),
    workspace: $(".workspace"), mapPanel: $(".map-panel"),
    filters: $("#levelFilters"), search: $("#searchInput"), empty: $("#emptyState"),
    result: $("#resultCount"), moduleProgress: $("#moduleProgress"), viewTitle: $("#viewTitle"),
    breadcrumb: $("#breadcrumb"), progressText: $("#progressText"), progressPercent: $("#progressPercent"),
    progressBar: $("#progressBar"), theme: $("#themeToggle"), dialog: $("#pathDialog"), pathList: $("#pathList"),
    expandAll: $("#expandAll"), collapseAll: $("#collapseAll"), reset: $("#resetView"), closeDetail: $("#closeDetail")
  };

  function readStorage(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch (_) { return fallback; }
  }
  function writeStorage(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* 隐私模式下仍可临时使用 */ }
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  }
  function plainText(value) {
    const box = document.createElement("div"); box.innerHTML = value || ""; return box.textContent || "";
  }
  function normalizeStatus(value) {
    const aliases = { "未学习": "unlearned", "学习中": "learning", "已掌握": "mastered", todo: "unlearned", doing: "learning", done: "mastered" };
    return STATUS_RANK[value] !== undefined ? value : aliases[value] || null;
  }

  // 同时兼容旧 ID、被合并的重复 ID，以及少量可能以“分类路径/名称”为键的早期记录。
  function migrateProgress(raw) {
    const migrated = {};
    const aliases = DATA.migrationAliases || {};
    const byName = new Map(DATA.items.flatMap(item => [item.jpName, item.zhName, ...(item.aliases || [])].map(name => [name, item.id])));
    function accept(key, value) {
      const status = normalizeStatus(value);
      if (!status) return;
      let id = aliases[key] || (itemById.has(key) ? key : null);
      if (!id) {
        const finalPart = String(key).split(/[>／/|]/).map(part => part.trim()).filter(Boolean).pop();
        id = byName.get(finalPart) || null;
      }
      if (!id || !itemById.has(id)) return;
      if (!migrated[id] || STATUS_RANK[status] > STATUS_RANK[migrated[id]]) migrated[id] = status;
    }
    function walk(value, path = []) {
      if (!value || typeof value !== "object" || Array.isArray(value)) return;
      Object.entries(value).forEach(([key, child]) => {
        if (typeof child === "string") accept([...path, key].join("/"), child);
        else walk(child, [...path, key]);
      });
    }
    walk(raw);
    Object.entries(raw || {}).forEach(([key, value]) => { if (typeof value === "string") accept(key, value); });
    writeStorage(STORAGE.progress, migrated);
    return migrated;
  }

  function itemSearchText(item) {
    const detail = item.detail || {};
    const tableText = (detail.conjugationTable || []).flatMap(row => Object.values(row));
    return [item.jpName, item.zhName, item.categoryTitle, item.sectionTitle, item.level, ...(item.aliases || []),
      detail.form, detail.meaning, detail.logic, detail.scenes, detail.mistake, detail.confused, detail.memory,
      ...(detail.followUps || []), ...(detail.practice ? [detail.practice] : []), ...tableText,
      ...(detail.examples || []).flatMap(example => [example.jp, example.zh])]
      .map(plainText).join(" ").toLocaleLowerCase();
  }
  function verbFormSearchText(form) {
    return [form.name, form.category, form.meaning, ...form.usages,
      ...form.rules.flatMap(row => [row.type, row.original, row.change, row.result]),
      ...form.examples.flatMap(item => [item.jp, item.kana, item.zh]),
      ...form.mistakes.flatMap(item => [item.wrong, item.correct, item.reason])]
      .join(" ").toLocaleLowerCase();
  }
  function particleSearchText(item) {
    return [item.symbol, item.coreMeaning, item.expressionType, item.frequency, item.nounModifier,
      item.coreImage?.from, item.coreImage?.relation, item.coreImage?.to,
      ...(item.categories || []), ...(item.tags || []), ...(item.register || []), ...(item.searchTags || []), ...(item.relatedConcepts || []),
      ...item.usages.flatMap(use => [use.name, use.pattern, use.explanation, ...use.collocations,
        ...use.examples.flatMap(example => [example.jp, example.kana, example.zh, ...(example.roles || [])])]),
      ...(item.mistakes || []).flatMap(value => [value.wrong, value.correct, value.reason])]
      .join(" ").toLocaleLowerCase();
  }
  function particleComparisonSearchText(item) {
    return [item.title, item.summary, ...item.rows.flat(),
      ...item.pairs.flatMap(pair => Object.values(pair)), ...item.guide, ...item.mistakes]
      .join(" ").toLocaleLowerCase();
  }
  function particleStructureSearchText(item) {
    return [item.title, item.pattern, item.sentence, item.kana, ...item.parts.flatMap(part => [part.text, part.role])]
      .join(" ").toLocaleLowerCase();
  }
  function particleExerciseSearchText(item) {
    return [item.type, item.question, ...item.options, item.answer, item.explanation, item.otherWhy, item.registerNote]
      .join(" ").toLocaleLowerCase();
  }
  const PARTICLE_TYPE_LABELS = { particle: "助词", "compound-particle": "复合助词", "particle-expression": "助词性表达" };
  const PARTICLE_FREQUENCY_LABELS = { high: "高频", medium: "常见", low: "低频" };
  function particleTypeLabel(item) { return PARTICLE_TYPE_LABELS[item.expressionType] || "助词"; }
  function stateTopicSearchText(item) {
    const tableText = item.table ? [item.table.headers, ...item.table.rows].flat() : [];
    return [item.title, item.category, item.level, item.coreMeaning, ...item.patterns, ...item.tags,
      ...item.collocations, ...tableText, ...item.examples.flatMap(example => [example.jp, example.kana, example.zh]),
      ...item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason])]
      .join(" ").toLocaleLowerCase();
  }
  function stateComparisonSearchText(item) {
    return [item.title, item.summary, ...item.rows.flat(), ...item.examples, ...item.guide, ...item.mistakes]
      .join(" ").toLocaleLowerCase();
  }
  function sentenceTopicSearchText(item) {
    return [item.title, item.category, item.summary, ...item.structures, item.diagram, item.ordering, item.omissions,
      ...item.tags, ...item.examples.flatMap(value => [value.jp, value.kana, value.zh, ...(value.breakdown || [])]),
      ...item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason]), item.baseSentence, item.addedPart, item.resultSentence,
      item.role, item.principle, item.baseMeaning, item.takeaway, item.clauseKind, ...(item.rules || []), ...(item.placement || []),
      ...(item.connections || []), ...(item.formRules || []), item.subjectRule, item.tenseRule,
      ...((item.variants || []).flatMap(value => [value.sentence, value.focus, value.context, value.explanation])),
      ...((item.contrasts || []).flatMap(value => [value.left, value.right, value.note])),
      ...(item.boundary ? Object.values(item.boundary) : [])].join(" ").toLocaleLowerCase();
  }
  function sentencePatternSearchText(item) {
    return [item.name, item.category, item.purpose, item.pattern, item.ordering, item.omissions, ...item.tags,
      ...item.slots.flatMap(value => [value.role, value.label, value.particle, value.note]),
      ...item.examples.flatMap(value => [value.jp, value.kana, value.zh, ...(value.breakdown || [])]),
      ...item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason]), item.clauseKind, ...(item.connections || []),
      ...(item.formRules || []), item.subjectRule, item.tenseRule, ...((item.contrasts || []).flatMap(value => [value.left, value.right, value.note])),
      ...(item.boundary ? Object.values(item.boundary) : [])].join(" ").toLocaleLowerCase();
  }
  function sentenceComponentSearchText(item) {
    return [item.name, item.category, ...item.commonParticles, item.positionGuide, ...item.notes, ...item.tags,
      ...item.examples.flatMap(value => [value.jp, value.kana, value.zh]),
      ...item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason])].join(" ").toLocaleLowerCase();
  }
  function sentenceBreakdownSearchText(item) {
    return [item.sentence, item.reading, item.translation, item.mainPredicate, item.mainSkeleton,
      ...item.chunks.flatMap(value => [value.text, value.role, value.scope]), ...item.modifiers, ...item.omittedElements]
      .join(" ").toLocaleLowerCase();
  }
  function sentenceOrderSearchText(item) {
    return [item.title, item.baseMeaning, ...item.variants.flatMap(value => [value.sentence, value.naturalness, value.focus, value.context, value.explanation])]
      .join(" ").toLocaleLowerCase();
  }
  function sentenceExerciseSearchText(item) {
    return [item.type, item.question, ...item.options, item.answer, item.explanation, item.otherWhy, item.relatedTopic]
      .join(" ").toLocaleLowerCase();
  }
  function sentenceSearchCollections(query) {
    return {
      topics: SENTENCE_DATA.topics.filter(item => sentenceTopicSearchText(item).includes(query)),
      patterns: SENTENCE_DATA.patterns.filter(item => sentencePatternSearchText(item).includes(query)),
      components: SENTENCE_DATA.components.filter(item => sentenceComponentSearchText(item).includes(query)),
      breakdowns: SENTENCE_DATA.breakdowns.filter(item => sentenceBreakdownSearchText(item).includes(query)),
      orders: SENTENCE_DATA.wordOrderComparisons.filter(item => sentenceOrderSearchText(item).includes(query)),
      exercises: SENTENCE_DATA.exercises.filter(item => sentenceExerciseSearchText(item).includes(query))
    };
  }

  // 全站搜索使用结构化字段和分值；模块内搜索仍可使用上面的宽松全文匹配。
  function normalizeSearchValue(value) {
    const source = String(value ?? "");
    const normalized = typeof source.normalize === "function" ? source.normalize("NFKC") : source;
    return normalized.trim().toLocaleLowerCase();
  }
  function searchValues(values) {
    return (Array.isArray(values) ? values.flat(Infinity) : [values]).filter(value => value !== undefined && value !== null && value !== "").map(value => normalizeSearchValue(plainText(String(value))));
  }
  function scoreSearchDocument(documentData, rawQuery) {
    const query = normalizeSearchValue(rawQuery);
    if (!query) return null;
    const singleCharacter = [...query].length === 1;
    const fields = {
      titles: searchValues(documentData.titles), aliases: searchValues(documentData.aliases), keywords: searchValues(documentData.keywords),
      tags: searchValues(documentData.tags), summaries: searchValues(documentData.summaries), patterns: searchValues(documentData.patterns),
      collocations: searchValues(documentData.collocations), examples: searchValues(documentData.examples), body: searchValues(documentData.body)
    };
    let best = { score: 0, reason: "" };
    const award = (score, reason) => { if (score > best.score) best = { score, reason }; };
    const exact = (values, score, reason) => { if (values.some(value => value === query)) award(score, reason); };
    const starts = (values, score, reason) => { if (values.some(value => value.startsWith(query) && value !== query)) award(score, reason); };
    const contains = (values, score, reason) => { if (values.some(value => value.includes(query) && value !== query)) award(score, reason); };

    exact(fields.titles, 1200, "标题完全匹配");
    exact(fields.aliases, 1100, "别名完全匹配");
    exact(fields.keywords, 1000, "搜索关键词完全匹配");
    exact(fields.tags, 900, "标签完全匹配");
    starts(fields.titles, 760, "标题开头匹配");
    starts(fields.aliases, 730, "别名开头匹配");
    contains(fields.titles, 680, "标题包含");
    contains(fields.aliases, 650, "别名包含");

    // 单字符查询只查主要索引字段，禁止因正文或例句偶然出现而产生海量结果。
    if (singleCharacter) return best.score >= 650 ? best : null;

    contains(fields.keywords, 620, "搜索关键词匹配");
    contains(fields.tags, 580, "标签匹配");
    contains(fields.summaries, 520, "核心摘要匹配");
    exact(fields.patterns, 480, "句型完全匹配");
    contains(fields.patterns, 440, "句型匹配");
    exact(fields.collocations, 400, "常见搭配完全匹配");
    contains(fields.collocations, 360, "常见搭配匹配");
    contains(fields.examples, 160, "例句匹配");
    contains(fields.body, 90, "正文匹配");
    return best.score ? best : null;
  }
  function makeGlobalSearchRecord(config) {
    const matched = scoreSearchDocument(config.document, state.query);
    return matched ? { ...config, ...matched } : null;
  }
  function buildGlobalSearchResults() {
    const records = [];
    const add = config => { const record = makeGlobalSearchRecord(config); if (record) records.push(record); };
    const customCategoryIds = new Set(["structure", "verb", "particle", "noun-state"]);

    DATA.items.filter(item => categoryById.has(item.categoryId) && !customCategoryIds.has(item.categoryId)).forEach(item => {
      const detail = item.detail || {};
      add({ key: `item:${item.id}`, module: item.categoryTitle, type: "知识点", color: item.color || "#667085", action: "detail", id: item.id,
        title: item.jpName, summary: item.zhName,
        document: { titles: [item.jpName, item.zhName], aliases: item.aliases || [], keywords: [...(item.grammarFunction || []), ...(detail.followUps || [])], tags: [item.level, item.categoryTitle, item.sectionTitle], summaries: [detail.meaning], patterns: [detail.form], collocations: [], examples: (detail.examples || []).flatMap(value => [value.jp, value.zh]), body: [detail.logic, detail.scenes, detail.mistake, detail.confused, detail.memory] }
      });
    });

    VERB_DATA.conjugations.forEach(item => add({ key: `verb:${item.id}`, module: "动词变形", type: "变形", color: "#48a66a", action: "verb-view", id: item.id,
      title: item.name, summary: item.meaning,
      document: { titles: [item.name], aliases: [], keywords: [item.category], tags: item.usages || [], summaries: [item.meaning], patterns: item.rules.flatMap(value => [value.change, value.result]), collocations: item.relatedForms || [], examples: item.examples.flatMap(value => [value.jp, value.kana, value.zh]), body: item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason]) }
    }));
    VERB_DATA.specialPages.forEach(item => add({ key: `verb-tool:${item.id}`, module: "动词变形", type: "学习工具", color: "#48a66a", action: "verb-view", id: item.id, title: item.name, summary: "动词变形学习工具", document: { titles: [item.name], aliases: [], keywords: [], tags: ["动词", "变形"], summaries: [], patterns: [], collocations: [], examples: [], body: [] } }));

    PARTICLE_DATA.particles.forEach(item => add({ key: `particle:${item.id}`, module: "助词", type: particleTypeLabel(item), color: "#ed8b34", action: "particle-view", id: item.id,
      title: item.symbol, summary: item.coreMeaning,
      document: { titles: [item.symbol], aliases: [`助词${item.symbol}`, `助詞${item.symbol}`, `助词「${item.symbol}」`], keywords: [...(item.searchTags || []), item.nounModifier, ...(item.relatedConcepts || [])], tags: [...(item.categories || []), ...(item.tags || []), ...(item.register || [])], summaries: [item.coreMeaning, item.coreImage?.relation], patterns: [...(item.components || []), ...item.usages.flatMap(value => [value.name, value.pattern])], collocations: item.usages.flatMap(value => value.collocations || []), examples: item.usages.flatMap(value => value.examples.flatMap(example => [example.jp, example.kana, example.zh])), body: [...item.usages.map(value => value.explanation), ...(item.mistakes || []).flatMap(value => [value.wrong, value.correct, value.reason])] }
    }));
    PARTICLE_DATA.comparisons.forEach(item => add({ key: `particle-comparison:${item.id}`, module: "助词", type: "助词对比", color: "#ed8b34", action: "particle-comparison", id: item.id, title: item.title, summary: item.summary,
      document: { titles: [item.title], aliases: [], keywords: item.particles || [], tags: ["助词对比"], summaries: [item.summary], patterns: item.rows.flat(), collocations: [], examples: item.pairs.flatMap(value => [value.left, value.right, value.leftMeaning, value.rightMeaning]), body: [...item.guide, ...item.mistakes] }
    }));
    PARTICLE_DATA.structures.forEach(item => add({ key: `particle-structure:${item.id}`, module: "助词", type: "句子结构", color: "#ed8b34", action: "particle-view", id: "particle-structure", title: item.title, summary: item.pattern,
      document: { titles: [item.title], aliases: [], keywords: [], tags: ["助词结构"], summaries: [], patterns: [item.pattern], collocations: item.parts.flatMap(value => [value.text, value.role]), examples: [item.sentence, item.kana], body: [] }
    }));
    PARTICLE_DATA.exercises.forEach(item => add({ key: `particle-exercise:${item.id}`, module: "助词", type: "练习", color: "#ed8b34", action: "particle-view", id: "particle-exercises", title: item.question, summary: item.explanation,
      document: { titles: [], aliases: [], keywords: [], tags: ["助词练习"], summaries: [], patterns: [], collocations: [], examples: item.options || [], body: [item.question, item.answer, item.explanation, item.otherWhy, item.registerNote] }
    }));

    STATE_DATA.topics.forEach(item => add({ key: `state:${item.id}`, module: STATE_DATA.title, type: item.category, color: "#2aa6a3", action: "state-view", id: item.id, title: item.title, summary: item.coreMeaning,
      document: { titles: [item.title], aliases: [], keywords: item.collocations || [], tags: [item.category, item.level, ...(item.tags || [])], summaries: [item.coreMeaning], patterns: item.patterns || [], collocations: item.collocations || [], examples: item.examples.flatMap(value => [value.jp, value.kana, value.zh]), body: item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason]) }
    }));
    STATE_DATA.comparisons.forEach(item => add({ key: `state-comparison:${item.id}`, module: STATE_DATA.title, type: "状态对比", color: "#2aa6a3", action: "state-comparison", id: item.id, title: item.title, summary: item.summary,
      document: { titles: [item.title], aliases: [], keywords: [], tags: ["对比"], summaries: [item.summary], patterns: item.rows.flat(), collocations: [], examples: item.examples || [], body: [...item.guide, ...item.mistakes] }
    }));
    STATE_DATA.exercises.forEach(item => add({ key: `state-exercise:${item.id}`, module: STATE_DATA.title, type: "练习", color: "#2aa6a3", action: "state-view", id: "state-exercises", title: item.question, summary: item.explanation,
      document: { titles: [], aliases: [], keywords: [], tags: ["状态练习"], summaries: [], patterns: [], collocations: [], examples: item.options || [], body: [item.question, item.answer, item.explanation, item.otherWhy] }
    }));

    SENTENCE_DATA.topics.forEach(item => add({ key: `sentence-topic:${item.id}`, module: "句子结构", type: item.category, color: "#8a64d6", action: "sentence-view", id: item.id, title: item.title, summary: item.summary,
      document: { titles: [item.title], aliases: [], keywords: [item.clauseKind, item.role], tags: item.tags || [], summaries: [item.summary, item.principle, item.takeaway], patterns: [...(item.structures || []), ...(item.connections || [])], collocations: [...(item.rules || []), ...(item.formRules || [])], examples: [...(item.examples || []).flatMap(value => [value.jp, value.kana, value.zh]), ...(item.variants || []).map(value => value.sentence)], body: [item.ordering, item.omissions, item.subjectRule, item.tenseRule, item.practice, ...((item.mistakes || []).flatMap(value => [value.wrong, value.correct, value.reason]))] }
    }));
    SENTENCE_DATA.patterns.forEach(item => add({ key: `sentence-pattern:${item.id}`, module: "句子结构", type: item.lessonType === "clause" ? "复杂句" : "基础句型", color: "#8a64d6", action: "sentence-view", id: item.id, title: item.name, summary: item.purpose,
      document: { titles: [item.name], aliases: [], keywords: [item.clauseKind], tags: item.tags || [], summaries: [item.purpose], patterns: [item.pattern, ...(item.connections || [])], collocations: item.slots.flatMap(value => [value.label, value.particle]), examples: item.examples.flatMap(value => [value.jp, value.kana, value.zh]), body: [item.ordering, item.omissions, item.subjectRule, item.tenseRule, item.practice, ...item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason])] }
    }));
    SENTENCE_DATA.components.forEach(item => add({ key: `sentence-component:${item.id}`, module: "句子结构", type: "句子成分", color: "#8a64d6", action: "sentence-view", id: item.id, title: item.name, summary: item.positionGuide,
      document: { titles: [item.name], aliases: [], keywords: [], tags: item.tags || [], summaries: [item.positionGuide], patterns: item.commonParticles, collocations: item.notes || [], examples: item.examples.flatMap(value => [value.jp, value.kana, value.zh]), body: item.mistakes.flatMap(value => [value.wrong, value.correct, value.reason]) }
    }));
    SENTENCE_DATA.specialPages.forEach(item => add({ key: `sentence-tool:${item.id}`, module: "句子结构", type: "学习工具", color: "#8a64d6", action: "sentence-view", id: item.id, title: item.name, summary: "句子结构学习工具", document: { titles: [item.name], aliases: [], keywords: [], tags: ["句子结构", "工具"], summaries: [], patterns: [], collocations: [], examples: [], body: [] } }));
    SENTENCE_DATA.breakdowns.forEach(item => add({ key: `sentence-breakdown:${item.id}`, module: "句子结构", type: "句子拆解", color: "#8a64d6", action: "sentence-breakdown-choice", id: item.id, title: item.sentence, summary: item.translation,
      document: { titles: [], aliases: [], keywords: [], tags: ["句子拆解"], summaries: [item.translation], patterns: [item.mainPredicate, item.mainSkeleton], collocations: item.chunks.flatMap(value => [value.text, value.role]), examples: [item.sentence, item.reading], body: [...item.modifiers, ...item.omittedElements] }
    }));
    SENTENCE_DATA.wordOrderComparisons.forEach(item => add({ key: `sentence-order:${item.id}`, module: "句子结构", type: "语序对比", color: "#8a64d6", action: "sentence-order-choice", id: item.id, title: item.title, summary: item.baseMeaning,
      document: { titles: [item.title], aliases: [], keywords: [], tags: ["语序对比"], summaries: [item.baseMeaning], patterns: [], collocations: [], examples: item.variants.map(value => value.sentence), body: item.variants.flatMap(value => [value.focus, value.context, value.explanation]) }
    }));
    SENTENCE_DATA.exercises.forEach(item => add({ key: `sentence-exercise:${item.id}`, module: "句子结构", type: "练习", color: "#8a64d6", action: "sentence-view", id: "sentence-exercises", title: item.question, summary: item.explanation,
      document: { titles: [], aliases: [], keywords: [], tags: ["结构练习"], summaries: [], patterns: [], collocations: [], examples: item.options || [], body: [item.question, item.answer, item.explanation, item.otherWhy] }
    }));

    const modulePriority = { "助词": 0, "句子结构": 1, "动词变形": 2, [STATE_DATA.title]: 3 };
    return records.sort((left, right) => right.score - left.score || (modulePriority[left.module] ?? 9) - (modulePriority[right.module] ?? 9) || left.title.localeCompare(right.title, "ja"));
  }
  function matches(item) {
    const categoryLogic = item.categoryId === "logic";
    const levelOK = state.filter === "全部" || item.level === state.filter || (state.filter === "日语逻辑" && (item.level === "日语逻辑" || categoryLogic));
    return levelOK && (!state.query || itemSearchText(item).includes(state.query));
  }
  function kanaSearchKind(query = state.query) {
    if (!query) return null;
    // 「に」「へ」「と」等既是单个假名又是助词；全站搜索优先解释为助词知识点。
    if (PARTICLE_DATA.particles.some(item => normalizeSearchValue(item.symbol) === normalizeSearchValue(query))) return null;
    const aliasMatch = words => words.some(word => word === query || (query.length >= 2 && word.includes(query)));
    if (aliasMatch(kanaSearchAliases.hiragana)) return "hiragana";
    if (aliasMatch(kanaSearchAliases.katakana)) return "katakana";
    if (aliasMatch(kanaSearchAliases.all)) return "all";
    return kanaCharacters.includes(query) ? "character" : null;
  }
  function isKanaCellMatch(kana) {
    return Boolean(kana && state.query && kana === state.query);
  }
  function categoryItems(category) { return category.sections.flatMap(section => section.itemIds).map(id => itemById.get(id)).filter(Boolean); }
  function masteredCount(items) { return items.filter(item => state.progress[item.id] === "mastered").length; }
  function isMobileLayout() { return matchMedia("(max-width: 799px)").matches; }
  function captureCatalogScroll() {
    if (state.catalogCollapsed && !isMobileLayout()) return;
    state.catalogScrollTop = isMobileLayout() ? window.scrollY : els.mapPanel.scrollTop;
  }
  function restoreCatalogScroll() {
    requestAnimationFrame(() => {
      if (isMobileLayout()) window.scrollTo({ top: state.catalogScrollTop, behavior: "auto" });
      else els.mapPanel.scrollTop = state.catalogScrollTop;
    });
  }

  function renderFilters() {
    els.filters.innerHTML = DATA.filters.map(label => `<button type="button" data-filter="${escapeHtml(label)}" class="${label === state.filter ? "active" : ""}">${escapeHtml(label)}</button>`).join("");
  }
  function renderBreadcrumb() {
    const category = categoryById.get(state.viewCategoryId);
    els.breadcrumb.innerHTML = category
      ? `<button type="button" data-action="overview">总览</button><span>›</span><strong>${escapeHtml(category.title)}</strong>`
      : `<strong>首页 · 6 个学习分类</strong>`;
  }
  function updateToolbarState() {
    const inCategory = Boolean(state.viewCategoryId);
    const usesStageDirectory = inCategory && !["structure", "verb", "particle", "noun-state"].includes(state.viewCategoryId);
    els.expandAll.disabled = !usesStageDirectory;
    els.collapseAll.disabled = !usesStageDirectory;
  }

  function renderRankedSearchGroup(title, description, records, className) {
    if (!records.length) return "";
    return `<section class="ranked-search-group ${className}"><div class="ranked-search-heading"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div><span>${records.length} 项</span></div><div class="ranked-search-list">${records.map(record => `<button type="button" data-action="${record.action}" data-id="${escapeHtml(record.id)}" style="--result-color:${record.color}"><span class="ranked-result-meta"><b>${escapeHtml(record.module)}</b><em>${escapeHtml(record.type)}</em></span><strong>${escapeHtml(record.title)}</strong><small>${escapeHtml(record.summary || "点击查看详情")}</small><i>${escapeHtml(record.reason)}</i></button>`).join("")}</div></section>`;
  }
  function renderGlobalSearchResults() {
    const results = buildGlobalSearchResults();
    const singleCharacter = [...normalizeSearchValue(state.query)].length === 1;
    const primary = results.filter(record => record.score >= 900).slice(0, 12);
    const related = results.filter(record => record.score >= 360 && record.score < 900).slice(0, singleCharacter ? 16 : 40);
    const supplemental = singleCharacter ? [] : results.filter(record => record.score < 360).slice(0, 16);
    const visibleCount = primary.length + related.length + supplemental.length;
    const kanaMatch = kanaSearchKind();
    const kanaResult = kanaMatch ? `<section class="ranked-search-group kana-ranked-result"><div class="ranked-search-heading"><div><h2>五十音图</h2><p>该查询与假名表直接匹配。</p></div><span>基础区域</span></div><div class="ranked-search-list"><button type="button" data-action="open-category" data-id="kana-foundation" style="--result-color:#367bd6"><span class="ranked-result-meta"><b>五十音基础</b><em>假名</em></span><strong>${escapeHtml(state.query)}</strong><small>定位到首页完整五十音图</small><i>假名完全匹配</i></button></div></section>` : "";
    const groups = `${renderRankedSearchGroup("最佳匹配", "标题、符号、别名、关键词或标签与查询高度一致。", primary, "primary-results")}${renderRankedSearchGroup("相关知识", "标题、句型或核心摘要与查询相关。", related, "related-results")}${renderRankedSearchGroup("正文与例句中的补充结果", "这些结果只作为补充，不会排在主要知识点之前。", supplemental, "supplemental-results")}${kanaResult}`;
    els.viewTitle.textContent = "搜索结果";
    els.moduleProgress.textContent = singleCharacter ? "单字符模式：已关闭正文和例句匹配" : "按标题、别名、关键词、标签、摘要、句型和正文分级排序";
    els.map.innerHTML = `<div class="overview-root ranked-search-root"><header class="ranked-search-summary"><span class="eyebrow">RELEVANCE SEARCH</span><h2>“${escapeHtml(state.query)}”</h2><p>${singleCharacter ? "单字符查询只匹配主要索引字段，避免因例句偶然出现而产生无关结果。" : "结果按相关性分组；正文和例句仅作为最低优先级补充。"}</p></header>${groups || `<div class="ranked-search-empty"><h3>没有找到明确相关的知识点</h3><p>可以尝试完整名称、中文含义、句型名称或常见关键词。</p></div>`}</div>`;
    els.result.textContent = `找到 ${results.length + (kanaMatch ? 1 : 0)} 项，当前显示 ${visibleCount + (kanaMatch ? 1 : 0)} 项`;
    // 全站搜索使用自己的空状态，避免与普通总览的空状态重复。
    els.empty.hidden = true;
    els.map.hidden = false;
  }

  function renderOverview() {
    renderWelcome();
    if (state.query) { renderGlobalSearchResults(); return; }
    els.viewTitle.textContent = "六类日语学习模块";
    els.moduleProgress.textContent = "";
    const cards = DATA.categories.map((category, index) => {
      const isSentenceModule = category.id === "structure";
      const isVerbModule = category.id === "verb";
      const isParticleModule = category.id === "particle";
      const isStateModule = category.id === "noun-state";
      const all = categoryItems(category);
      const visible = all.filter(matches);
      const mastered = masteredCount(all);
      const percent = all.length ? Math.round(mastered / all.length * 100) : 0;
      const hidden = !isSentenceModule && !isVerbModule && !isParticleModule && !isStateModule && visible.length === 0;
      return `<article class="category-card ${hidden ? "filtered-out" : ""}" style="--branch-color:${category.color}">
        <button type="button" data-action="open-category" data-id="${category.id}">
          <span class="category-index">${String(index + 1).padStart(2, "0")}</span>
          <span class="category-copy"><strong>${escapeHtml(category.title)}</strong><small>${escapeHtml(category.subtitle)}</small></span>
          <span class="category-progress">${isSentenceModule ? `<b>${SENTENCE_DATA.topics.length + SENTENCE_DATA.patterns.length + SENTENCE_DATA.components.length} 项</b><small>结构学习</small>` : isVerbModule ? `<b>${VERB_DATA.conjugations.length} 项</b><small>规则学习</small>` : isParticleModule ? `<b>${PARTICLE_DATA.particles.length} 项</b><small>关系学习</small>` : isStateModule ? `<b>${STATE_DATA.topics.length} 项</b><small>状态学习</small>` : `<b>${mastered}/${all.length}</b><small>${percent}%</small>`}</span><span class="chevron">›</span>
        </button>
      </article>`;
    }).join("");
    els.map.innerHTML = `<div class="overview-root"><section class="homepage-learning-section" aria-labelledby="learningCategoriesTitle">
        <div class="homepage-section-heading"><div><span class="eyebrow">LEARNING CATEGORIES</span><h2 id="learningCategoriesTitle">学习分类</h2><p>从句子结构开始，按学习顺序进入六个正式课程模块。</p></div><strong>${DATA.categories.length} 个学习分类</strong></div>
        <div class="overview-grid">${cards}</div>
      </section>
    </div>`;
    els.result.textContent = `首页显示 ${DATA.categories.length} 个学习分类`;
    els.empty.hidden = true;
    els.map.hidden = false;
  }

  function renderKanaTable(kind, compact = false) {
    const table = DATA.kanaTable;
    const searchKind = kanaSearchKind();
    const makeTable = (title, rows, chartKind) => {
      const chartMatch = searchKind === "all" || searchKind === chartKind || (searchKind === "character" && rows.flat().includes(state.query));
      return `<div class="kana-table-wrap ${chartMatch ? "kana-search-match" : ""}" data-kana-kind="${chartKind}"><h3>${title}</h3><div class="kana-table-scroll"><table class="kana-table ${compact ? "compact" : ""}"><thead><tr><th>行</th>${table.columns.map(column => `<th>${column}</th>`).join("")}</tr></thead><tbody>${rows.map((row, index) => `<tr><th>${table.rowLabels[index]}</th>${row.map(kana => `<td class="${isKanaCellMatch(kana) ? "kana-match" : ""}" data-kana="${escapeHtml(kana)}">${kana || "·"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
    };
    if (kind === "hiragana") return makeTable("平假名五十音图", table.hiragana, "hiragana");
    if (kind === "katakana") return makeTable("片假名五十音图", table.katakana, "katakana");
    return `<div class="kana-table-pair">${makeTable("平假名表", table.hiragana, "hiragana")}${makeTable("片假名表", table.katakana, "katakana")}</div>`;
  }
  function renderHomepageKana() {
    return `<section id="homepageKana" class="homepage-kana-section" aria-labelledby="homepageKanaTitle">
      <div class="section-intro"><span class="eyebrow">FULL KANA CHART</span><h2 id="homepageKanaTitle">完整五十音图</h2><p>平假名和片假名是日语文字学习的基础，可以先从五十音表开始认读。</p></div>
      ${renderKanaTable("pair")}
    </section>`;
  }
  function renderRoute(category) {
    if (!category.route?.length) return "";
    return `<section class="learning-route" aria-label="学习路线"><span>学习路线</span><div>${category.route.map((step, index) => `<b>${escapeHtml(step)}</b>${index < category.route.length - 1 ? "<i>→</i>" : ""}`).join("")}</div></section>`;
  }
  function renderKnowledgeButton(item, reference) {
    const learned = state.progress[item.id] || "unlearned";
    const isMatch = state.query && itemSearchText(item).includes(state.query);
    return `<button class="knowledge-node ${reference ? "reference" : ""} ${isMatch ? "match" : ""} ${state.selectedId === item.id ? "selected" : ""}" type="button" data-action="detail" data-id="${item.id}" ${reference ? 'data-reference="true"' : ""}>
      <span class="status-dot ${learned}" aria-hidden="true"></span><span><b>${escapeHtml(item.jpName)}</b><small>${escapeHtml(item.zhName)}</small></span>
      <em>${escapeHtml(item.level)}</em>
    </button>`;
  }
  function renderSection(category, section, index) {
    const primary = section.itemIds.map(id => itemById.get(id)).filter(Boolean);
    const references = section.crossReferenceIds.map(id => itemById.get(id)).filter(Boolean);
    const visiblePrimary = primary.filter(matches);
    const visibleReferences = references.filter(matches);
    const visible = visiblePrimary.length + visibleReferences.length;
    const expanded = state.expanded.has(section.id);
    const sectionMastered = masteredCount(primary);
    if (!visible) return "";
    return `<article class="stage-card ${expanded ? "expanded" : ""}" data-section-id="${section.id}" style="--branch-color:${category.color}">
      <button class="stage-heading" type="button" data-action="toggle-section" data-id="${section.id}" aria-expanded="${expanded}">
        <span class="stage-number">${section.stage || index + 1}</span><span><strong>${escapeHtml(section.title)}</strong>${section.description ? `<small>${escapeHtml(section.description)}</small>` : ""}</span>
        <span class="stage-count">${sectionMastered}/${primary.length}</span><span class="chevron">›</span>
      </button>
      <div class="stage-content">
        ${section.tableKind ? renderKanaTable(section.tableKind, true) : ""}
        ${visiblePrimary.length ? `<div class="knowledge-grid">${visiblePrimary.map(item => renderKnowledgeButton(item, false)).join("")}</div>` : ""}
        ${visibleReferences.length ? `<div class="reference-block"><h4>关系引用 · 内容只保存一份</h4><div class="knowledge-grid">${visibleReferences.map(item => renderKnowledgeButton(item, true)).join("")}</div></div>` : ""}
      </div>
    </article>`;
  }

  // 动词变形模块使用独立的数据驱动界面，不再渲染旧的阶段目录。
  function renderVerbNavButton(id, name) {
    const active = state.verbViewId === id;
    return `<button type="button" data-action="verb-view" data-id="${id}" class="verb-nav-item ${active ? "active" : ""}" aria-current="${active ? "page" : "false"}">${escapeHtml(name)}</button>`;
  }
  function renderVerbNavigation() {
    const special = VERB_DATA.specialPages.map(page => renderVerbNavButton(page.id, page.name)).join("");
    const groups = VERB_DATA.navGroups.map(group => `<section class="verb-nav-group"><h3>${escapeHtml(group.title)}</h3>${group.ids.map(id => {
      const form = verbFormById.get(id);
      return form ? renderVerbNavButton(form.id, form.name) : "";
    }).join("")}</section>`).join("");
    return `<nav class="verb-navigation" aria-label="动词变形分类"><section class="verb-nav-group verb-special-nav"><h3>学习工具</h3>${special}</section>${groups}</nav>`;
  }
  function renderVerbTable(headers, rows, className = "") {
    return `<div class="verb-table-scroll"><table class="verb-table ${className}"><thead><tr>${headers.map(header => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function renderVerbPageHeader(title, description, label = "VERB CONJUGATION") {
    return `<header class="verb-content-header"><span class="eyebrow">${label}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></header>`;
  }
  function highlightVerbExample(sentence, token) {
    const safeSentence = escapeHtml(sentence);
    const safeToken = escapeHtml(token);
    return safeToken && safeSentence.includes(safeToken) ? safeSentence.replace(safeToken, `<mark>${safeToken}</mark>`) : safeSentence;
  }
  function renderVerbForm(form) {
    const ruleRows = form.rules.map(row => [
      escapeHtml(row.type), escapeHtml(row.original), escapeHtml(row.change), `<strong class="verb-result">${escapeHtml(row.result)}</strong>`
    ]);
    const examples = form.examples.map(item => `<article class="verb-example"><p class="verb-example-jp">${highlightVerbExample(item.jp, item.highlight)}</p><p class="verb-example-kana">${escapeHtml(item.kana)}</p><p class="verb-example-zh">${escapeHtml(item.zh)}</p></article>`).join("");
    const mistakes = form.mistakes.map(item => `<article class="verb-mistake"><p class="wrong-example"><span>错误</span>${escapeHtml(item.wrong)}</p><p class="right-example"><span>正确</span>${escapeHtml(item.correct)}</p><p>${escapeHtml(item.reason)}</p></article>`).join("");
    const related = form.relatedForms.map(id => verbFormById.get(id)).filter(Boolean).map(item => `<button type="button" data-action="verb-view" data-id="${item.id}">${escapeHtml(item.name)}</button>`).join("");
    return `${renderVerbPageHeader(form.name, form.meaning)}
      <section class="verb-content-card verb-meaning-card"><h3>含义与用途</h3><ul>${form.usages.map(usage => `<li>${escapeHtml(usage)}</li>`).join("")}</ul></section>
      <section class="verb-content-card"><h3>四类动词对比</h3>${renderVerbTable(["动词类型", "原形", "变形规则", "变形结果"], ruleRows, "verb-rule-table")}</section>
      <section class="verb-content-card"><h3>例句</h3><div class="verb-examples">${examples}</div></section>
      <section class="verb-content-card"><h3>常见错误</h3><div class="verb-mistakes">${mistakes}</div></section>
      <section class="verb-content-card"><h3>可以继续连接的形式</h3><div class="verb-related-list">${related || "<span>这是当前学习路线的末端形式。</span>"}</div></section>`;
  }
  function renderVerbOverview() {
    const rows = VERB_DATA.overviewIds.map(id => verbFormById.get(id)).filter(Boolean).map(form => {
      const results = form.rules.map(row => escapeHtml(row.result));
      return [`<button type="button" data-action="verb-view" data-id="${form.id}">${escapeHtml(form.name)}</button>`, escapeHtml(form.meaning), ...results];
    });
    return `${renderVerbPageHeader("变形总览", "用四个代表动词横向比较主要变形。点击变形名称可查看完整规则。", "OVERVIEW")}
      <section class="verb-content-card"><h3>主要变形一览</h3>${renderVerbTable(["变形名称", "主要作用", "書く", "食べる", "する", "来る"], rows, "verb-overview-table")}</section>`;
  }
  function renderGodanChart() {
    const rows = VERB_DATA.godanRows.map(row => row.map(cell => escapeHtml(cell)));
    return `${renderVerbPageHeader("五段变化规律", "五段动词的最后一个假名会在五个段之间移动。", "GODAN VERBS")}
      <section class="verb-content-card"><h3>五段规律表</h3>${renderVerbTable(["原形结尾", "あ段", "い段", "う段", "え段", "お段"], rows)}</section>
      <section class="verb-content-card verb-row-uses"><h3>各段的主要作用</h3><ul><li><b>あ段：</b>ない、被动、使役</li><li><b>い段：</b>ます、たい、连用形</li><li><b>う段：</b>辞书形、禁止形</li><li><b>え段：</b>ば形、命令形、可能形</li><li><b>お段：</b>意向形</li></ul></section>
      <section class="verb-content-card"><h3>用「書く」完整对照</h3><div class="verb-form-chips"><button data-action="verb-view" data-id="nai-form">書かない</button><button data-action="verb-view" data-id="masu-form">書きます</button><button data-action="verb-view" data-id="dictionary-form">書く</button><button data-action="verb-view" data-id="ba-form">書けば</button><button data-action="verb-view" data-id="volitional-form">書こう</button></div></section>`;
  }
  function renderTeTaChart() {
    const rows = VERB_DATA.teTaRows.map(row => row.map(cell => escapeHtml(cell)));
    return `${renderVerbPageHeader("て形・た形规则", "て形和た形使用同一套音便规律，只需替换最后的て／た或で／だ。", "TE / TA RULES")}
      <section class="verb-content-card"><h3>五段动词音便表</h3>${renderVerbTable(["辞书形结尾", "て形", "た形", "例子"], rows)}</section>
      <section class="verb-content-card verb-special-change"><h3>必须单独记忆</h3><p><strong>行く → 行って → 行った</strong></p><p>「行く」不使用「行いて／行いた」。</p></section>
      <section class="verb-content-card verb-memory-card"><h3>记忆口诀</h3><p>うつる促音，むぶぬ拨音，くいて，ぐいで，すして。</p><div class="verb-related-list"><button data-action="verb-view" data-id="te-form">学习て形</button><button data-action="verb-view" data-id="ta-form">学习た形</button></div></section>`;
  }
  function renderRelationNode(node) {
    const label = node.target && verbFormById.has(node.target)
      ? `<button type="button" data-action="verb-view" data-id="${node.target}">${escapeHtml(node.label)}</button>`
      : `<span>${escapeHtml(node.label)}</span>`;
    const children = node.children?.length ? `<ul>${node.children.map(child => renderRelationNode(child)).join("")}</ul>` : "";
    return `<li>${label}${children}</li>`;
  }
  function renderRelationMap() {
    return `${renderVerbPageHeader("变形关系图", "从基础变形继续连接后续语法，先看“从哪里变来”，再记具体含义。", "RELATION MAP")}
      <section class="verb-content-card"><h3>从辞书形向外展开</h3><div class="verb-relation-tree"><ul>${renderRelationNode(VERB_DATA.relationTree)}</ul></div></section>`;
  }
  function renderVerbContent() {
    const specialRenderers = { overview: renderVerbOverview, "godan-chart": renderGodanChart, "te-ta-chart": renderTeTaChart, "relation-map": renderRelationMap };
    const renderer = specialRenderers[state.verbViewId];
    const form = verbFormById.get(state.verbViewId);
    els.detail.innerHTML = renderer ? renderer() : renderVerbForm(form || verbFormById.get(VERB_DATA.defaultViewId));
    els.closeDetail.textContent = "← 返回变形目录";
    els.closeDetail.setAttribute("aria-label", "返回变形目录");
    els.detailPanel.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderVerbLearningModule(category) {
    const selectedForm = verbFormById.get(state.verbViewId);
    const selectedPage = VERB_DATA.specialPages.find(page => page.id === state.verbViewId);
    els.viewTitle.textContent = VERB_DATA.title;
    els.result.textContent = `${VERB_DATA.navGroups.length} 组 · ${VERB_DATA.conjugations.length} 项变形`;
    els.moduleProgress.textContent = `当前：${selectedForm?.name || selectedPage?.name || "辞书形"}`;
    els.map.innerHTML = `<div class="category-view verb-learning-module" style="--branch-color:${category.color}">
      <button class="catalog-toggle" type="button" data-action="toggle-catalog" aria-expanded="${!state.catalogCollapsed}" title="${state.catalogCollapsed ? "展开变形目录" : "收起变形目录"}"><span aria-hidden="true">${state.catalogCollapsed ? "›" : "‹"}</span><b>${state.catalogCollapsed ? "展开目录" : "收起目录"}</b></button>
      <button class="back-overview" type="button" data-action="overview">← 返回6类总览</button>
      <div class="verb-module-intro"><h2>${escapeHtml(VERB_DATA.title)}</h2><p>${escapeHtml(VERB_DATA.description)}</p></div>
      ${renderVerbNavigation()}
    </div>`;
    renderVerbContent();
    els.empty.hidden = true;
    els.map.hidden = false;
  }

  // 助词模块：复用动词模块的卡片、表格和左右主从布局。
  function renderParticleNavButton(id, name) {
    const active = state.particleViewId === id;
    return `<button type="button" data-action="particle-view" data-id="${id}" class="verb-nav-item particle-nav-item ${active ? "active" : ""}" aria-current="${active ? "page" : "false"}">${escapeHtml(name)}</button>`;
  }
  function renderParticleNavigation() {
    const special = PARTICLE_DATA.specialPages.map(page => renderParticleNavButton(page.id, page.name)).join("");
    const groups = PARTICLE_DATA.navGroups.map(group => `<details class="particle-nav-section" ${group.ids.includes(state.particleViewId) ? "open" : ""}><summary><span>${escapeHtml(group.title)}</span><small>${group.ids.length} 项</small></summary><div class="particle-nav-items">${group.ids.map(id => {
      const item = particleById.get(id);
      return item ? renderParticleNavButton(item.id, item.symbol) : "";
    }).join("")}</div></details>`).join("");
    return `<nav class="verb-navigation particle-navigation" aria-label="助词分类"><section class="verb-nav-group verb-special-nav particle-special-nav"><h3>学习工具</h3>${special}</section>${groups}</nav>`;
  }
  function renderParticlePageHeader(title, description, label = "PARTICLE") {
    return `<header class="verb-content-header particle-content-header"><span class="eyebrow">${escapeHtml(label)}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></header>`;
  }
  function highlightParticleExample(sentence, symbol, id) {
    const safe = escapeHtml(sentence);
    const token = escapeHtml(symbol);
    if (!token || !safe.includes(token)) return safe;
    return safe.replace(token, `<button class="particle-inline-link" type="button" data-action="particle-view" data-id="${id}">${token}</button>`);
  }
  function renderParticleExample(example, item) {
    return `<article class="verb-example particle-example"><p class="verb-example-jp">${highlightParticleExample(example.jp, item.symbol, item.id)}</p><p class="verb-example-kana">${escapeHtml(example.kana)}</p><p class="verb-example-zh">${escapeHtml(example.zh)}</p>${example.roles?.length ? `<div class="particle-role-list">${example.roles.map(role => `<span>${escapeHtml(role)}</span>`).join("")}</div>` : ""}</article>`;
  }
  function renderParticleMistakes(mistakes) {
    return `<div class="verb-mistakes">${mistakes.map(item => `<article class="verb-mistake"><p class="wrong-example"><span>错误</span>${escapeHtml(item.wrong)}</p><p class="right-example"><span>正确</span>${escapeHtml(item.correct)}</p><p>${escapeHtml(item.reason)}</p></article>`).join("")}</div>`;
  }
  function renderParticleDetail(item) {
    const image = item.coreImage;
    const usages = item.usages.map((use, index) => `<section class="verb-content-card particle-usage-card">
      <div class="particle-usage-heading"><span>${String(index + 1).padStart(2, "0")}</span><div><h3>${escapeHtml(use.name)}</h3><code>${escapeHtml(use.pattern)}</code></div></div>
      <p class="particle-explanation">${escapeHtml(use.explanation)}</p>
      <div class="verb-examples">${use.examples.map(example => renderParticleExample(example, item)).join("")}</div>
      <div class="particle-collocations"><b>常见搭配</b>${use.collocations.map(text => `<span>${escapeHtml(text)}</span>`).join("")}</div>
      ${use.confused?.length ? `<div class="particle-related-mini"><b>容易混淆</b>${use.confused.map(id => particleById.get(id)).filter(Boolean).map(target => `<button type="button" data-action="particle-view" data-id="${target.id}">${escapeHtml(target.symbol)}</button>`).join("")}</div>` : ""}
    </section>`).join("");
    const comparisons = item.comparisons.map(id => particleComparisonById.get(id)).filter(Boolean);
    const relatedIds = [...new Set([...(item.relatedParticles || []), ...(item.relatedExpressions || [])])];
    const relatedItems = relatedIds.map(id => particleById.get(id)).filter(Boolean);
    const relatedConcepts = item.relatedConcepts || [];
    const frequency = PARTICLE_FREQUENCY_LABELS[item.frequency] || "常见";
    return `${renderParticlePageHeader(item.symbol, item.coreMeaning, "PARTICLE & EXPRESSION")}
      <div class="particle-tag-list"><span class="particle-type-tag ${escapeHtml(item.expressionType || "particle")}">${escapeHtml(particleTypeLabel(item))}</span><span>${escapeHtml(frequency)}</span>${(item.register || []).map(tag => `<span>${escapeHtml(tag)}</span>`).join("")}${item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
      <section class="verb-content-card particle-core-image"><h3>${escapeHtml(item.symbol)} 的核心印象</h3><div><b>${escapeHtml(image.from)}</b><i>── ${escapeHtml(image.relation)} ──→<em>${escapeHtml(item.symbol)}</em></i><b>${escapeHtml(image.to)}</b></div><p>${escapeHtml(item.coreMeaning)}</p></section>
      <div class="particle-usage-list">${usages}</div>
      ${item.nounModifier ? `<section class="verb-content-card particle-noun-modifier"><h3>修饰名词时</h3><p><strong>${escapeHtml(item.nounModifier)}</strong></p><small>句尾表达与名词修饰形式可能不同，请把这一形式作为完整结构记忆。</small></section>` : ""}
      <section class="verb-content-card particle-mistake-card"><h3>常见错误</h3>${renderParticleMistakes(item.mistakes)}</section>
      <section class="verb-content-card"><h3>相似助词与对比</h3><div class="verb-related-list particle-related-list">${comparisons.length ? comparisons.map(group => `<button type="button" data-action="particle-comparison" data-id="${group.id}">${escapeHtml(group.title)}</button>`).join("") : `<span>当前版本暂无专门对比页，可从左侧继续查看相关助词。</span>`}</div></section>
      ${relatedItems.length || relatedConcepts.length ? `<section class="verb-content-card"><h3>关联助词与表达</h3><div class="verb-related-list particle-related-list">${relatedItems.map(target => `<button type="button" data-action="particle-view" data-id="${target.id}">${escapeHtml(target.symbol)}<small>${escapeHtml(particleTypeLabel(target))}</small></button>`).join("")}${relatedConcepts.map(text => `<span class="particle-related-concept">${escapeHtml(text)}</span>`).join("")}</div></section>` : ""}`;
  }
  function renderParticleOverview() {
    const visible = PARTICLE_DATA.particles.filter(item => state.particleOverviewFilter === "全部" || item.overviewGroups.includes(state.particleOverviewFilter));
    const rows = visible.map(item => {
      const use = item.usages[0];
      const example = use.examples[0];
      return [`<button type="button" data-action="particle-view" data-id="${item.id}">${escapeHtml(item.symbol)}</button>`, escapeHtml(particleTypeLabel(item)), escapeHtml((item.register || []).join("／")), escapeHtml(item.coreMeaning), escapeHtml(item.usages.map(value => value.name).join("、")), escapeHtml(use.pattern), escapeHtml(example.jp)];
    });
    return `${renderParticlePageHeader("助词与助词性表达总览", "先建立关系地图，再进入每个用法。类型和语体只帮助判断场景，不按 JLPT 等级限制学习顺序。", "OVERVIEW")}
      <section class="verb-content-card particle-overview-card"><div class="particle-filter-list" aria-label="助词总览筛选">${PARTICLE_DATA.overviewFilters.map(label => `<button type="button" data-action="particle-filter" data-id="${escapeHtml(label)}" class="${state.particleOverviewFilter === label ? "active" : ""}">${escapeHtml(label)}</button>`).join("")}</div>
      <p class="particle-result-note">当前显示 ${visible.length} / ${PARTICLE_DATA.particles.length} 个唯一数据对象</p>${renderVerbTable(["表达", "类型", "语体", "核心作用", "常见用法", "典型结构", "简单例句"], rows, "particle-overview-table")}</section>`;
  }
  function renderParticleStructures() {
    const cards = PARTICLE_DATA.structures.map(structure => `<article class="verb-content-card particle-structure-card"><span class="eyebrow">${escapeHtml(structure.title)}</span><h3>${escapeHtml(structure.pattern)}</h3><p class="particle-structure-sentence">${escapeHtml(structure.sentence)}</p><p class="verb-example-kana">${escapeHtml(structure.kana)}</p><div class="particle-structure-parts">${structure.parts.map(part => part.particleId ? `<button type="button" data-action="particle-view" data-id="${part.particleId}"><b>${escapeHtml(part.text)}</b><small>${escapeHtml(part.role)}</small></button>` : `<span><b>${escapeHtml(part.text)}</b><small>${escapeHtml(part.role)}</small></span>`).join("")}</div></article>`).join("");
    return `${renderParticlePageHeader("句子结构", "助词像路标一样标记各成分与句末谓语的关系。先找谓语，再看助词连接了什么。", "SENTENCE STRUCTURE")}
      <section class="verb-content-card particle-base-pattern"><h3>基础顺序</h3><p>主题 ＋ 时间 ＋ 地点 ＋ 对象 ＋ 动词</p><small>日语语序可以调整，但谓语通常位于句末，助词比位置更能说明成分角色。</small></section>${cards}`;
  }
  function renderParticleComparisonList() {
    return `${renderParticlePageHeader("相似助词对比", "相似助词不是简单互换。用核心关系、最小对比句和判断问题来选择。", "COMPARISONS")}
      <section class="verb-content-card"><h3>${PARTICLE_DATA.comparisons.length} 组常见对比</h3><div class="particle-comparison-grid">${PARTICLE_DATA.comparisons.map(item => `<button type="button" data-action="particle-comparison" data-id="${item.id}"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.summary)}</small></button>`).join("")}</div></section>`;
  }
  function renderParticleComparison(item) {
    const symbols = item.labels?.length === item.particles.length ? item.labels : item.particles.map(id => particleById.get(id)?.symbol || id);
    const headers = ["对比项目", ...symbols];
    const rows = item.rows.map(row => row.map(cell => escapeHtml(cell)));
    const pairs = item.pairs.map(pair => `<article class="particle-minimal-pair"><div><p>${escapeHtml(pair.left)}</p><small>${escapeHtml(pair.leftMeaning)}</small></div><div><p>${escapeHtml(pair.right)}</p><small>${escapeHtml(pair.rightMeaning)}</small></div></article>`).join("");
    return `${renderParticlePageHeader(item.title, item.summary, "COMPARISON")}
      <button class="particle-back-comparisons" type="button" data-action="particle-view" data-id="particle-comparisons">← 返回全部对比</button>
      <section class="verb-content-card"><h3>并排对比</h3>${renderVerbTable(headers, rows, "particle-comparison-table")}</section>
      <section class="verb-content-card"><h3>最小对比句</h3><div class="particle-pairs">${pairs}</div></section>
      <section class="verb-content-card particle-decision-card"><h3>如何选择</h3><ol>${item.guide.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ol></section>
      <section class="verb-content-card particle-mistake-card"><h3>常见错误</h3><ul>${item.mistakes.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul></section>
      <section class="verb-content-card"><h3>查看对应助词与表达</h3><div class="verb-related-list particle-related-list">${[...new Set(item.particles)].map(id => particleById.get(id)).filter(Boolean).map(target => `<button type="button" data-action="particle-view" data-id="${target.id}">${escapeHtml(target.symbol)}<small>${escapeHtml(particleTypeLabel(target))}</small></button>`).join("")}</div></section>`;
  }
  function renderParticleExercises() {
    const current = PARTICLE_DATA.exercises[state.particleExerciseIndex] || PARTICLE_DATA.exercises[0];
    const typeNames = { choice: "单句选择", binary: "相似表达二选一", error: "找错误", nuance: "语感变化", scene: "场景选择", register: "语体判断", both: "两个都正确但语感不同" };
    const options = current.options.map(option => {
      const chosen = state.particleExerciseChoice === option;
      const resultClass = state.particleExerciseSubmitted ? (option === current.answer ? "correct" : chosen ? "incorrect" : "") : "";
      return `<button type="button" data-action="particle-exercise-option" data-id="${escapeHtml(option)}" class="${chosen ? "selected" : ""} ${resultClass}" ${state.particleExerciseSubmitted ? "disabled" : ""}>${escapeHtml(option)}</button>`;
    }).join("");
    return `${renderParticlePageHeader("场景选择练习", "用场景关系选择助词。提交后会说明为什么，而不只显示对错。", "PRACTICE")}
      <section class="verb-content-card particle-exercise-card"><div class="particle-exercise-meta"><span>${escapeHtml(typeNames[current.type])}</span><b>${state.particleExerciseIndex + 1} / ${PARTICLE_DATA.exercises.length}</b></div><h3>${escapeHtml(current.question)}</h3><div class="particle-exercise-options">${options}</div>
      ${state.particleExerciseSubmitted ? `<div class="particle-exercise-answer ${state.particleExerciseChoice === current.answer ? "correct" : "incorrect"}"><b>${state.particleExerciseChoice === current.answer ? "回答正确" : `正确答案：${escapeHtml(current.answer)}`}</b><p>${escapeHtml(current.explanation)}</p>${current.otherWhy ? `<small><strong>其他选项：</strong>${escapeHtml(current.otherWhy)}</small>` : ""}${current.registerNote ? `<small><strong>场景与语体：</strong>${escapeHtml(current.registerNote)}</small>` : ""}${current.related && particleById.has(current.related) ? `<div class="particle-exercise-related"><button type="button" data-action="particle-view" data-id="${current.related}">查看 ${escapeHtml(particleById.get(current.related).symbol)}</button></div>` : ""}</div>` : ""}
      <div class="particle-exercise-actions">${!state.particleExerciseSubmitted ? `<button type="button" data-action="particle-exercise-submit" ${state.particleExerciseChoice ? "" : "disabled"}>提交答案</button>` : `<button type="button" data-action="particle-exercise-next">${state.particleExerciseIndex === PARTICLE_DATA.exercises.length - 1 ? "重新开始" : "下一题"}</button>`}</div></section>`;
  }
  function renderParticleSearchResults() {
    const query = state.particleQuery;
    const particles = PARTICLE_DATA.particles.filter(item => particleSearchText(item).includes(query));
    const comparisons = PARTICLE_DATA.comparisons.filter(item => particleComparisonSearchText(item).includes(query));
    const structures = PARTICLE_DATA.structures.filter(item => particleStructureSearchText(item).includes(query));
    const exercises = PARTICLE_DATA.exercises.filter(item => particleExerciseSearchText(item).includes(query));
    const total = particles.length + comparisons.length + structures.length + exercises.length;
    return `${renderParticlePageHeader(`搜索：${state.particleQuery}`, `找到 ${particles.length} 个表达、${comparisons.length} 组对比、${structures.length} 个句子结构和 ${exercises.length} 道相关练习。`, "SEARCH")}
      <section class="verb-content-card"><h3>搜索结果</h3><div class="particle-search-results">${particles.map(item => `<button type="button" data-action="particle-view" data-id="${item.id}"><b>${escapeHtml(item.symbol)}<em>${escapeHtml(particleTypeLabel(item))}</em></b><small>${escapeHtml(item.coreMeaning)}</small></button>`).join("")}${comparisons.map(item => `<button type="button" data-action="particle-comparison" data-id="${item.id}"><b>${escapeHtml(item.title)}<em>对比页面</em></b><small>${escapeHtml(item.summary)}</small></button>`).join("")}${structures.map(item => `<button type="button" data-action="particle-view" data-id="particle-structure"><b>${escapeHtml(item.title)}<em>句子结构</em></b><small>${escapeHtml(item.pattern)}</small></button>`).join("")}${exercises.map(item => `<button type="button" data-action="particle-view" data-id="particle-exercises"><b>${escapeHtml(item.question)}<em>练习</em></b><small>${escapeHtml(item.explanation)}</small></button>`).join("")}${!total ? `<p>没有匹配内容。可以尝试“关于”“截止时间”“立场”“作为”“信息来源”“日常口语”或“正式表达”。</p>` : ""}</div></section>`;
  }
  function renderParticleContent() {
    let html;
    if (state.particleQuery) html = renderParticleSearchResults();
    else if (particleById.has(state.particleViewId)) html = renderParticleDetail(particleById.get(state.particleViewId));
    else if (state.particleViewId === "particle-overview") html = renderParticleOverview();
    else if (state.particleViewId === "particle-structure") html = renderParticleStructures();
    else if (state.particleViewId === "particle-comparisons") html = renderParticleComparisonList();
    else if (state.particleViewId === "particle-comparison-detail") html = renderParticleComparison(particleComparisonById.get(state.particleComparisonId) || PARTICLE_DATA.comparisons[0]);
    else html = renderParticleExercises();
    els.detail.innerHTML = html;
    els.closeDetail.textContent = "← 返回助词目录";
    els.closeDetail.setAttribute("aria-label", "返回助词目录");
    els.detailPanel.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderParticleLearningModule(category) {
    const current = particleById.get(state.particleViewId);
    const special = PARTICLE_DATA.specialPages.find(page => page.id === state.particleViewId);
    els.viewTitle.textContent = PARTICLE_DATA.title;
    els.result.textContent = `${PARTICLE_DATA.navGroups.length} 组 · ${PARTICLE_DATA.particles.length} 个唯一数据对象`;
    els.moduleProgress.textContent = `当前：${current?.symbol || special?.name || (state.particleViewId === "particle-comparison-detail" ? particleComparisonById.get(state.particleComparisonId)?.title : "助词总览")}`;
    els.map.innerHTML = `<div class="category-view verb-learning-module particle-learning-module" style="--branch-color:${category.color}">
      <button class="catalog-toggle" type="button" data-action="toggle-catalog" aria-expanded="${!state.catalogCollapsed}" title="${state.catalogCollapsed ? "展开助词目录" : "收起助词目录"}"><span aria-hidden="true">${state.catalogCollapsed ? "›" : "‹"}</span><b>${state.catalogCollapsed ? "展开目录" : "收起目录"}</b></button>
      <button class="back-overview" type="button" data-action="overview">← 返回6类总览</button>
      <div class="verb-module-intro particle-module-intro"><h2>${escapeHtml(PARTICLE_DATA.title)}</h2><p>${escapeHtml(PARTICLE_DATA.description)}</p><small>${escapeHtml(PARTICLE_DATA.scopeNote || "")}</small></div>
      <label class="particle-module-search"><span>搜索表达、关系、场景、语体、搭配或例句</span><input type="search" data-action="particle-search" value="${escapeHtml(state.particleQuery)}" placeholder="例如：关于、截止时间、立场、って、正式表达"></label>
      ${renderParticleNavigation()}
    </div>`;
    renderParticleContent();
    els.empty.hidden = true;
    els.map.hidden = false;
  }

  // 句子结构模块：数据、导航、练习与工具都由 sentence-structure-data.js 驱动。
  function sentenceRefItem(ref) {
    if (ref.type === "topic") return sentenceTopicById.get(ref.id);
    if (ref.type === "pattern") return sentencePatternById.get(ref.id);
    if (ref.type === "component") return sentenceComponentById.get(ref.id);
    return null;
  }
  function sentenceItemName(item) { return item?.title || item?.name || ""; }
  function sentenceItemSummary(item) { return item?.summary || item?.purpose || item?.positionGuide || ""; }
  function renderSentenceNavButton(id, name) {
    const active = state.sentenceViewId === id;
    return `<button type="button" data-action="sentence-view" data-id="${id}" class="verb-nav-item sentence-nav-item ${active ? "active" : ""}" aria-current="${active ? "page" : "false"}">${escapeHtml(name)}</button>`;
  }
  function renderSentenceNavigation() {
    const tools = SENTENCE_DATA.specialPages.map(page => renderSentenceNavButton(page.id, page.name)).join("");
    const groups = SENTENCE_DATA.navGroups.map((group, index) => {
      const active = group.items.some(ref => ref.id === state.sentenceViewId);
      return `<details class="sentence-nav-group" ${active ? "open" : ""}><summary><span>${escapeHtml(group.title)}</span><small>${group.items.length} 项</small></summary><div>${group.items.map(ref => {
        const item = sentenceRefItem(ref);
        return item ? renderSentenceNavButton(item.id, sentenceItemName(item)) : "";
      }).join("")}</div></details>`;
    }).join("");
    return `<nav class="verb-navigation sentence-navigation" aria-label="句子结构分类"><section class="verb-nav-group verb-special-nav sentence-special-nav"><h3>学习工具</h3>${tools}</section>${groups}</nav>`;
  }
  function renderSentenceHeader(title, description, label = "SENTENCE STRUCTURE") {
    return `<header class="verb-content-header sentence-content-header"><span class="eyebrow">${escapeHtml(label)}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></header>`;
  }
  function sentenceRelatedButton(module, id, label) {
    if (!id || !label) return "";
    if (module === "sentence") return `<button type="button" data-action="sentence-view" data-id="${id}">${escapeHtml(label)}</button>`;
    return `<button type="button" data-action="sentence-module-link" data-module="${module}" data-id="${id}">${escapeHtml(label)}</button>`;
  }
  function renderSentenceExample(example) {
    const segments = (example.segments || []).length
      ? `<div class="sentence-segments">${example.segments.map(segment => sentenceRelatedButton(segment.module || "sentence", segment.target, `${segment.text}｜${segment.role}`) || `<span>${escapeHtml(segment.text)}<small>${escapeHtml(segment.role)}</small></span>`).join("")}</div>`
      : "";
    return `<article class="verb-example sentence-example"><p class="verb-example-jp">${escapeHtml(example.jp)}</p><p class="verb-example-kana">${escapeHtml(example.kana)}</p><p class="verb-example-zh">${escapeHtml(example.zh)}</p>${example.breakdown?.length ? `<ul>${example.breakdown.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul>` : ""}${segments}</article>`;
  }
  function renderSentenceMistakes(mistakes = []) {
    if (!mistakes.length) return "";
    return `<section class="verb-content-card sentence-mistake-card"><h3>常见错误</h3><div class="verb-mistakes">${mistakes.map(item => `<article class="verb-mistake"><p class="wrong-example"><span>错误</span>${escapeHtml(item.wrong)}</p><p class="right-example"><span>正确</span>${escapeHtml(item.correct)}</p><p>${escapeHtml(item.reason)}</p></article>`).join("")}</div></section>`;
  }
  function renderSentenceLinks(item) {
    const related = (item.relatedTopics || []).map(id => sentenceTopicById.get(id) || sentencePatternById.get(id) || sentenceComponentById.get(id)).filter(Boolean).map(target => sentenceRelatedButton("sentence", target.id, sentenceItemName(target))).join("");
    const particles = (item.particleLinks || []).map(id => particleById.get(id)).filter(Boolean).map(target => sentenceRelatedButton("particle", target.id, `助词 ${target.symbol}`)).join("");
    const verbs = (item.verbLinks || []).map(id => verbFormById.get(id)).filter(Boolean).map(target => sentenceRelatedButton("verb", target.id, `动词 ${target.name}`)).join("");
    const states = (item.stateLinks || []).map(id => stateTopicById.get(id)).filter(Boolean).map(target => sentenceRelatedButton("state", target.id, target.title)).join("");
    if (!related && !particles && !verbs && !states) return "";
    return `<section class="verb-content-card"><h3>关联知识与跨模块入口</h3><div class="verb-related-list sentence-related-list">${related}${particles}${verbs}${states}</div></section>`;
  }
  function renderSentenceSimilar(items = []) {
    if (!items.length) return "";
    return `<section class="verb-content-card"><h3>相似结构</h3><div class="sentence-form-list">${items.map(text => `<code>${escapeHtml(text)}</code>`).join("")}</div></section>`;
  }
  function renderPredicateChallenges() {
    const rows = SENTENCE_DATA.predicateChallenges.map(item => [escapeHtml(item.sentence), `<strong>${escapeHtml(item.predicate)}</strong>`, escapeHtml(item.explanation)]);
    return `<section class="verb-content-card"><h3>找主句谓语：10 个例子</h3>${renderVerbTable(["句子", "主句谓语", "判断理由"], rows, "sentence-predicate-table")}</section>`;
  }
  function renderSentenceTopic(item) {
    return `${renderSentenceHeader(item.title, item.summary)}
      <section class="verb-content-card sentence-principle-card"><h3>核心结构</h3><div class="sentence-diagram">${escapeHtml(item.diagram)}</div><div class="sentence-form-list">${item.structures.map(text => `<code>${escapeHtml(text)}</code>`).join("")}</div></section>
      <section class="verb-content-card"><h3>自然例句</h3><div class="verb-examples">${item.examples.map(renderSentenceExample).join("")}</div></section>
      <section class="verb-content-card sentence-guidance-grid"><div><h3>语序提示</h3><p>${escapeHtml(item.ordering)}</p></div><div><h3>省略提示</h3><p>${escapeHtml(item.omissions)}</p></div></section>
      ${renderSentenceMistakes(item.mistakes)}${renderSentenceSimilar(item.similar)}
      ${item.id === "long-predicate" ? renderPredicateChallenges() : ""}
      ${renderSentenceLinks(item)}
      <section class="verb-content-card sentence-practice-card"><h3>马上练习</h3><p>${escapeHtml(item.practice)}</p></section>`;
  }
  function renderSentenceContrasts(contrasts = []) {
    if (!contrasts.length) return "";
    return `<section class="verb-content-card"><h3>对比理解</h3><div class="sentence-contrast-grid">${contrasts.map(value => `<article><div><b>${escapeHtml(value.left)}</b><span>⇄</span><b>${escapeHtml(value.right)}</b></div><p>${escapeHtml(value.note)}</p></article>`).join("")}</div></section>`;
  }
  function renderExpansionLesson(item) {
    return `${renderSentenceHeader(item.title, item.summary, "SENTENCE EXPANSION")}
      <section class="verb-content-card expansion-flow-card"><h3>逐层扩展</h3><div class="expansion-flow"><div><small>原始句子</small><strong>${escapeHtml(item.baseSentence)}</strong></div><i>＋</i><div class="added"><small>加入：${escapeHtml(item.role)}</small><strong>${escapeHtml(item.addedPart)}</strong></div><i>→</i><div class="result"><small>扩展结果</small><strong>${escapeHtml(item.resultSentence)}</strong></div></div></section>
      <section class="verb-content-card expansion-rules-card"><h3>为什么这样添加</h3><ol>${item.rules.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ol></section>
      <section class="verb-content-card sentence-guidance-grid"><div><h3>位置变化</h3><ul>${item.placement.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul></div><div><h3>能否省略</h3><p>${escapeHtml(item.omission)}</p></div></section>
      ${renderSentenceContrasts(item.contrasts)}
      <section class="verb-content-card"><h3>更多自然例句</h3><div class="verb-examples">${item.examples.map(renderSentenceExample).join("")}</div></section>
      ${renderSentenceMistakes(item.mistakes)}${renderSentenceLinks(item)}
      <section class="verb-content-card sentence-practice-card"><h3>动手扩展</h3><p>${escapeHtml(item.practice)}</p></section>`;
  }
  function renderWordOrderLesson(item) {
    const labels = { natural: "自然", context: "需要语境", awkward: "语法可行但不自然", incorrect: "语法错误" };
    return `${renderSentenceHeader(item.title, item.summary, "WORD ORDER & FOCUS")}
      <section class="verb-content-card word-order-principle-card"><h3>判断原则</h3><p>${escapeHtml(item.principle)}</p><div class="word-order-meaning"><small>以下句子要表达的基本意思</small><strong>${escapeHtml(item.baseMeaning)}</strong></div></section>
      <section class="verb-content-card"><h3>排列、焦点和语境</h3><div class="sentence-order-variants lesson-variants">${item.variants.map((value, index) => `<article class="naturalness-${escapeHtml(value.naturalness)}"><header><b>${String(index + 1).padStart(2, "0")}</b><span>${escapeHtml(labels[value.naturalness] || value.naturalness)}</span></header><h4>${escapeHtml(value.sentence)}</h4><dl><dt>语法</dt><dd>${value.grammatical ? "成立" : "不成立"}</dd><dt>信息重点</dt><dd>${escapeHtml(value.focus)}</dd><dt>适用场景</dt><dd>${escapeHtml(value.context)}</dd></dl><p>${escapeHtml(value.explanation)}</p></article>`).join("")}</div></section>
      <section class="verb-content-card word-order-takeaway"><h3>这一页真正要记住</h3><p>${escapeHtml(item.takeaway)}</p></section>
      ${renderSentenceMistakes(item.mistakes)}${renderSentenceLinks(item)}
      <section class="verb-content-card sentence-practice-card"><h3>语序实验</h3><p>${escapeHtml(item.practice)}</p></section>`;
  }
  function renderClauseLesson(item) {
    const boundary = item.boundary;
    return `${renderSentenceHeader(sentenceItemName(item), sentenceItemSummary(item), `CLAUSE · ${item.clauseKind}`)}
      <section class="verb-content-card clause-connection-card"><h3>连接形式</h3><div class="clause-connection-list">${item.connections.map(text => `<code>${escapeHtml(text)}</code>`).join("")}</div></section>
      <section class="verb-content-card clause-boundary-card"><h3>从句边界与主句谓语</h3><p class="clause-source-sentence">${escapeHtml(boundary.sentence)}</p><div class="clause-boundary-diagram"><div><small>${escapeHtml(item.clauseKind)}从句</small><strong>${escapeHtml(boundary.subordinate)}</strong></div><i>＋</i><div><small>主句</small><strong>${escapeHtml(boundary.mainClause)}</strong></div></div><p><span>整句中心谓语</span><b>${escapeHtml(boundary.mainPredicate)}</b></p></section>
      <section class="verb-content-card clause-rules-grid"><div><h3>内部形式</h3><ol>${item.formRules.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ol></div><div><h3>主体标记</h3><p>${escapeHtml(item.subjectRule)}</p><h3>时态与句尾</h3><p>${escapeHtml(item.tenseRule)}</p></div></section>
      <section class="verb-content-card"><h3>逐步理解例句</h3><div class="verb-examples">${item.examples.map(renderSentenceExample).join("")}</div></section>
      ${renderSentenceContrasts(item.contrasts)}${renderSentenceMistakes(item.mistakes)}
      ${item.id === "long-predicate" ? renderPredicateChallenges() : ""}${renderSentenceLinks(item)}
      <section class="verb-content-card sentence-practice-card"><h3>边界练习</h3><p>${escapeHtml(item.practice)}</p></section>`;
  }
  function renderSentencePattern(item) {
    const slotCards = item.slots.map(slot => `<article class="sentence-slot role-${escapeHtml(slot.role)}"><span>${escapeHtml(slot.label)}</span><b>${escapeHtml(slot.particle || "无助词")}</b><small>${escapeHtml(slot.note)}${slot.optional ? " · 可省略" : ""}</small></article>`).join("");
    return `${renderSentenceHeader(item.name, item.purpose, "BASIC PATTERN")}
      <section class="verb-content-card sentence-principle-card"><h3>句型骨架</h3><div class="sentence-diagram">${escapeHtml(item.pattern)}</div><div class="sentence-slot-grid">${slotCards}</div></section>
      <section class="verb-content-card"><h3>自然例句</h3><div class="verb-examples">${item.examples.map(renderSentenceExample).join("")}</div></section>
      <section class="verb-content-card sentence-guidance-grid"><div><h3>语序提示</h3><p>${escapeHtml(item.ordering)}</p></div><div><h3>可省略成分</h3><p>${escapeHtml(item.omissions)}</p></div></section>
      ${renderSentenceMistakes(item.mistakes)}${renderSentenceSimilar(item.similar)}${renderSentenceLinks(item)}
      <section class="verb-content-card sentence-practice-card"><h3>替换练习</h3><p>${escapeHtml(item.practice)}</p></section>`;
  }
  function renderSentenceComponent(item) {
    const particleButtons = item.commonParticles.map(symbol => {
      const particle = PARTICLE_DATA.particles.find(value => value.symbol === symbol);
      return particle ? sentenceRelatedButton("particle", particle.id, symbol) : `<span>${escapeHtml(symbol)}</span>`;
    }).join("");
    return `${renderSentenceHeader(item.name, `${item.name}在句子中的位置、标记和省略条件。`, "SENTENCE COMPONENT")}
      <section class="verb-content-card sentence-component-card"><h3>常见标记</h3><div class="sentence-particle-chips">${particleButtons || "<span>通常没有固定助词</span>"}</div><dl><dt>位置规律</dt><dd>${escapeHtml(item.positionGuide)}</dd><dt>能否省略</dt><dd>${item.omittable ? "上下文明确时通常可以省略。" : "通常承担核心信息，不宜随意省略。"}</dd></dl></section>
      <section class="verb-content-card"><h3>自然例句</h3><div class="verb-examples">${item.examples.map(renderSentenceExample).join("")}</div></section>
      ${item.notes?.length ? `<section class="verb-content-card"><h3>理解要点</h3><ul>${item.notes.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul></section>` : ""}
      ${renderSentenceMistakes(item.mistakes)}${renderSentenceLinks({ ...item, relatedTopics: item.relatedPatterns })}
      <section class="verb-content-card sentence-practice-card"><h3>马上练习</h3><p>在一个自然例句中圈出“${escapeHtml(item.name)}”，再判断它是否能根据上下文省略。</p></section>`;
  }
  function renderSentenceOverview() {
    const filter = state.sentenceOverviewFilter;
    const visible = SENTENCE_DATA.patterns.filter(item => filter === "全部" || item.tags.includes(filter));
    const rows = visible.map(item => [`<button type="button" data-action="sentence-view" data-id="${item.id}">${escapeHtml(item.name)}</button>`, escapeHtml(item.pattern), escapeHtml(item.purpose), escapeHtml(item.examples[0]?.jp || "")]);
    return `${renderSentenceHeader("结构总览", "先理解句尾谓语和助词关系，再用基础句型逐步扩展成分。", "OVERVIEW")}
      <section class="verb-content-card sentence-principle-card"><h3>一句话原则</h3><p>${escapeHtml(SENTENCE_DATA.principle)}</p><div class="sentence-diagram">主题・时间・地点・对象・修饰语 ──助词标记──→ 句尾谓语</div></section>
      <section class="verb-content-card"><h3>12 个基础句型</h3><div class="sentence-filter-list">${SENTENCE_DATA.overviewFilters.map(label => `<button type="button" data-action="sentence-filter" data-id="${escapeHtml(label)}" class="${filter === label ? "active" : ""}">${escapeHtml(label)}</button>`).join("")}</div><p class="particle-result-note">当前显示 ${visible.length} / ${SENTENCE_DATA.patterns.length} 个句型</p>${renderVerbTable(["句型", "结构", "主要作用", "简单例句"], rows, "sentence-overview-table")}</section>`;
  }
  function renderSentenceBuilder() {
    const builder = sentenceBuilderById.get(state.sentenceBuilderId) || SENTENCE_DATA.builderTemplates[0];
    const activeSteps = builder.steps.filter(step => state.sentenceBuilderSteps.has(step.id));
    const generated = `${activeSteps.map(step => step.text).join("")}${builder.basePredicate}`;
    return `${renderSentenceHeader("句子扩展器", "从句尾谓语出发，逐步加入主题、时间、地点、对象、方式和从句。", "SENTENCE BUILDER")}
      <section class="verb-content-card"><h3>选择基础场景</h3><div class="sentence-builder-templates">${SENTENCE_DATA.builderTemplates.map(item => `<button type="button" data-action="sentence-builder-template" data-id="${item.id}" class="${item.id === builder.id ? "active" : ""}">${escapeHtml(item.name)}</button>`).join("")}</div></section>
      <section class="verb-content-card sentence-builder-card"><h3>逐层添加成分</h3><p class="sentence-builder-predicate"><small>句尾谓语</small><strong>${escapeHtml(builder.basePredicate)}</strong></p><div class="sentence-builder-steps">${builder.steps.map((step, index) => `<button type="button" data-action="sentence-builder-step" data-id="${step.id}" class="${state.sentenceBuilderSteps.has(step.id) ? "active" : ""} ${state.sentenceBuilderLastStep === step.id ? "just-added" : ""}"><span>${index + 1}</span><b>${escapeHtml(step.label)}</b><small>${escapeHtml(step.text)}</small></button>`).join("")}</div><div class="sentence-builder-output"><small>当前句子</small><p>${activeSteps.map(step => `<mark class="role-${escapeHtml(step.role)}">${escapeHtml(step.text)}</mark>`).join("")}<strong>${escapeHtml(builder.basePredicate)}</strong></p><em>${escapeHtml(builder.translation)}</em></div>${activeSteps.length ? `<div class="sentence-builder-explanations">${activeSteps.map(step => `<article><b>${escapeHtml(step.text)} · ${escapeHtml(step.role)}</b><p>${escapeHtml(step.explanation)}</p>${step.particleId ? sentenceRelatedButton("particle", step.particleId, `查看助词 ${step.particle}`) : ""}</article>`).join("")}</div>` : `<p class="sentence-builder-tip">点击上面的成分，观察句子如何从“${escapeHtml(builder.basePredicate)}”逐步扩展。</p>`}<p class="sentence-builder-alternative"><b>另一种自然顺序：</b>${escapeHtml(builder.alternative)}</p></section>`;
  }
  function renderSentenceBreakdown() {
    const item = sentenceBreakdownById.get(state.sentenceBreakdownId) || SENTENCE_DATA.breakdowns[0];
    const rows = item.chunks.map(chunk => [escapeHtml(chunk.text), escapeHtml(chunk.role), escapeHtml(chunk.scope === "main" ? "主句" : chunk.scope)]);
    return `${renderSentenceHeader("句子拆解器", "先找主句谓语和主干，再确认修饰范围、从句边界与省略成分。", "SENTENCE BREAKDOWN")}
      <section class="verb-content-card"><h3>选择例句（15 句）</h3><div class="sentence-breakdown-picker">${SENTENCE_DATA.breakdowns.map((value, index) => `<button type="button" data-action="sentence-breakdown-choice" data-id="${value.id}" class="${value.id === item.id ? "active" : ""}">${String(index + 1).padStart(2, "0")} · ${escapeHtml(value.sentence)}</button>`).join("")}</div></section>
      <section class="verb-content-card sentence-breakdown-card"><p class="sentence-breakdown-jp">${escapeHtml(item.sentence)}</p><p class="verb-example-kana">${escapeHtml(item.reading)}</p><p>${escapeHtml(item.translation)}</p><div class="sentence-breakdown-core"><span><small>主句谓语</small><b>${escapeHtml(item.mainPredicate)}</b></span><span><small>句子主干</small><b>${escapeHtml(item.mainSkeleton)}</b></span></div><div class="sentence-breakdown-chunks">${item.chunks.map(chunk => {
        const module = chunk.particleId ? "particle" : chunk.verbId ? "verb" : chunk.stateId ? "state" : "";
        const target = chunk.particleId || chunk.verbId || chunk.stateId;
        return module ? sentenceRelatedButton(module, target, `${chunk.text}｜${chunk.role}`) : `<span class="scope-${escapeHtml(chunk.scope)}"><b>${escapeHtml(chunk.text)}</b><small>${escapeHtml(chunk.role)}</small></span>`;
      }).join("")}</div>${renderVerbTable(["成分", "作用", "范围"], rows, "sentence-breakdown-table")}${item.modifiers.length ? `<p><b>修饰关系：</b>${escapeHtml(item.modifiers.join("；"))}</p>` : ""}${item.omittedElements.length ? `<p><b>省略成分：</b>${escapeHtml(item.omittedElements.join("；"))}</p>` : ""}</section>
      ${renderSentenceLinks({ relatedTopics: item.relatedTopics })}`;
  }
  function renderWordOrderComparison() {
    const item = sentenceOrderById.get(state.sentenceOrderId) || SENTENCE_DATA.wordOrderComparisons[0];
    const labels = { natural: "自然", context: "需要语境", awkward: "可行但不自然", incorrect: "语法错误" };
    return `${renderSentenceHeader("语序对比", "语序可以变化，但必须看助词关系、语境和信息重点；并非所有排列都同样自然。", "WORD ORDER")}
      <section class="verb-content-card"><h3>选择对比组（10 组）</h3><div class="sentence-order-picker">${SENTENCE_DATA.wordOrderComparisons.map((value, index) => `<button type="button" data-action="sentence-order-choice" data-id="${value.id}" class="${value.id === item.id ? "active" : ""}">${String(index + 1).padStart(2, "0")} · ${escapeHtml(value.title)}</button>`).join("")}</div></section>
      <section class="verb-content-card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.baseMeaning)}</p><div class="sentence-order-variants">${item.variants.map(value => `<article class="naturalness-${escapeHtml(value.naturalness)}"><span>${escapeHtml(labels[value.naturalness] || value.naturalness)}</span><h4>${escapeHtml(value.sentence)}</h4><dl><dt>信息重点</dt><dd>${escapeHtml(value.focus)}</dd><dt>适合语境</dt><dd>${escapeHtml(value.context)}</dd></dl><p>${escapeHtml(value.explanation)}</p></article>`).join("")}</div></section>`;
  }
  function renderSentenceExercises() {
    const current = SENTENCE_DATA.exercises[state.sentenceExerciseIndex] || SENTENCE_DATA.exercises[0];
    const typeNames = { "identify-predicate": "识别谓语", "identify-component": "识别成分", particle: "选择助词", ordering: "词语排序", expansion: "句子扩展", ellipsis: "恢复省略", "identify-main-predicate": "找中心谓语", "modifier-scope": "判断修饰范围", naturalness: "语序自然度", "find-error": "找错误", connection: "简单句连接", "main-clause": "主句与从句", time: "时间成分", "topic-focus": "主题与焦点", existence: "存在句", movement: "移动句", departure: "到达与离开", giving: "授受句", change: "变化句", quotation: "引用句", modifier: "名词修饰", comparison: "比较句" };
    const options = current.options.map(option => {
      const chosen = state.sentenceExerciseChoice === option;
      const resultClass = state.sentenceExerciseSubmitted ? (option === current.answer ? "correct" : chosen ? "incorrect" : "") : "";
      return `<button type="button" data-action="sentence-exercise-option" data-id="${escapeHtml(option)}" class="${chosen ? "selected" : ""} ${resultClass}" ${state.sentenceExerciseSubmitted ? "disabled" : ""}>${escapeHtml(option)}</button>`;
    }).join("");
    return `${renderSentenceHeader("结构练习", "25 道题覆盖谓语、成分、语序、省略、从句边界和改错。", "PRACTICE")}
      <section class="verb-content-card sentence-exercise-card"><div class="particle-exercise-meta"><span>${escapeHtml(typeNames[current.type] || current.type)}</span><b>${state.sentenceExerciseIndex + 1} / ${SENTENCE_DATA.exercises.length}</b></div><h3>${escapeHtml(current.question)}</h3><div class="particle-exercise-options">${options}</div>${state.sentenceExerciseSubmitted ? `<div class="particle-exercise-answer ${state.sentenceExerciseChoice === current.answer ? "correct" : "incorrect"}"><b>${state.sentenceExerciseChoice === current.answer ? "回答正确" : `正确答案：${escapeHtml(current.answer)}`}</b><p><strong>结构拆解：</strong>${escapeHtml(current.explanation)}</p><small><strong>其他选项：</strong>${escapeHtml(current.otherWhy || "")}</small>${sentenceRelatedButton("sentence", current.relatedTopic, "查看相关知识")}</div>` : ""}<div class="particle-exercise-actions">${!state.sentenceExerciseSubmitted ? `<button type="button" data-action="sentence-exercise-submit" ${state.sentenceExerciseChoice ? "" : "disabled"}>提交答案</button>` : `<button type="button" data-action="sentence-exercise-next">${state.sentenceExerciseIndex === SENTENCE_DATA.exercises.length - 1 ? "重新开始" : "下一题"}</button>`}</div></section>`;
  }
  function renderSentenceSearchResults() {
    const results = sentenceSearchCollections(state.sentenceQuery);
    const total = Object.values(results).reduce((sum, values) => sum + values.length, 0);
    const button = (item, type, label, action = "sentence-view") => `<button type="button" data-action="${action}" data-id="${item.id}"><b>${escapeHtml(label)}<em>${type}</em></b><small>${escapeHtml(sentenceItemSummary(item) || item.translation || item.baseMeaning || item.explanation)}</small></button>`;
    return `${renderSentenceHeader(`搜索：${state.sentenceQuery}`, `找到 ${total} 项相关内容。`, "SEARCH")}<section class="verb-content-card"><h3>搜索结果</h3><div class="particle-search-results">${results.topics.map(item => button(item, "结构知识", item.title)).join("")}${results.patterns.map(item => button(item, "句型", item.name)).join("")}${results.components.map(item => button(item, "成分", item.name)).join("")}${results.breakdowns.map(item => button(item, "拆解", item.sentence, "sentence-breakdown-choice")).join("")}${results.orders.map(item => button(item, "语序", item.title, "sentence-order-choice")).join("")}${results.exercises.map(item => button({ ...item, id: "sentence-exercises" }, "练习", item.question)).join("")}${total ? "" : "<p>没有匹配内容，可以尝试“谓语”“は”“省略”“从句”或一个日语例句。</p>"}</div></section>`;
  }
  function renderSentenceContent() {
    let html;
    const lessonItem = sentenceTopicById.get(state.sentenceViewId) || sentencePatternById.get(state.sentenceViewId);
    if (state.sentenceQuery) html = renderSentenceSearchResults();
    else if (lessonItem?.lessonType === "expansion") html = renderExpansionLesson(lessonItem);
    else if (lessonItem?.lessonType === "wordOrder") html = renderWordOrderLesson(lessonItem);
    else if (lessonItem?.lessonType === "clause") html = renderClauseLesson(lessonItem);
    else if (sentenceTopicById.has(state.sentenceViewId)) html = renderSentenceTopic(sentenceTopicById.get(state.sentenceViewId));
    else if (sentencePatternById.has(state.sentenceViewId)) html = renderSentencePattern(sentencePatternById.get(state.sentenceViewId));
    else if (sentenceComponentById.has(state.sentenceViewId)) html = renderSentenceComponent(sentenceComponentById.get(state.sentenceViewId));
    else if (state.sentenceViewId === "sentence-builder") html = renderSentenceBuilder();
    else if (state.sentenceViewId === "sentence-breakdown") html = renderSentenceBreakdown();
    else if (state.sentenceViewId === "word-order") html = renderWordOrderComparison();
    else if (state.sentenceViewId === "sentence-exercises") html = renderSentenceExercises();
    else html = renderSentenceOverview();
    els.detail.innerHTML = html;
    els.closeDetail.textContent = "← 返回句子结构目录";
    els.closeDetail.setAttribute("aria-label", "返回句子结构目录");
    els.detailPanel.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderSentenceLearningModule(category) {
    const current = sentenceTopicById.get(state.sentenceViewId) || sentencePatternById.get(state.sentenceViewId) || sentenceComponentById.get(state.sentenceViewId);
    const page = SENTENCE_DATA.specialPages.find(item => item.id === state.sentenceViewId);
    els.viewTitle.textContent = SENTENCE_DATA.title;
    els.result.textContent = `${SENTENCE_DATA.navGroups.length} 组 · ${SENTENCE_DATA.topics.length + SENTENCE_DATA.patterns.length + SENTENCE_DATA.components.length} 个知识对象`;
    els.moduleProgress.textContent = `当前：${sentenceItemName(current) || page?.name || "结构总览"}`;
    els.map.innerHTML = `<div class="category-view verb-learning-module sentence-learning-module" style="--branch-color:${category.color}"><button class="catalog-toggle" type="button" data-action="toggle-catalog" aria-expanded="${!state.catalogCollapsed}" title="${state.catalogCollapsed ? "展开目录" : "收起目录"}"><span>${state.catalogCollapsed ? "›" : "‹"}</span><b>${state.catalogCollapsed ? "展开目录" : "收起目录"}</b></button><button class="back-overview" type="button" data-action="overview">← 返回6类总览</button><div class="verb-module-intro sentence-module-intro"><h2>${escapeHtml(SENTENCE_DATA.title)}</h2><p>${escapeHtml(SENTENCE_DATA.description)}</p><small>${escapeHtml(SENTENCE_DATA.scopeNote)}</small></div><label class="particle-module-search sentence-module-search"><span>搜索结构、句型、成分、例句或练习</span><input type="search" data-action="sentence-search" value="${escapeHtml(state.sentenceQuery)}" placeholder="例如：谓语、时间句、は、从句、昨日"></label>${renderSentenceNavigation()}</div>`;
    renderSentenceContent();
    els.empty.hidden = true;
    els.map.hidden = false;
  }

  // 名词・形容词・状态表达模块：继续复用统一的卡片、表格和双栏布局。
  function renderStateNavButton(id, name, action = "state-view") {
    const active = action === "state-comparison" ? state.stateViewId === "state-comparison-detail" && state.stateComparisonId === id : state.stateViewId === id;
    return `<button type="button" data-action="${action}" data-id="${id}" class="verb-nav-item state-nav-item ${active ? "active" : ""}" aria-current="${active ? "page" : "false"}">${escapeHtml(name)}</button>`;
  }
  function renderStateNavigation() {
    const tools = STATE_DATA.specialPages.map(page => renderStateNavButton(page.id, page.name)).join("");
    const groups = STATE_DATA.navGroups.map(group => `<section class="verb-nav-group state-nav-group"><h3>${escapeHtml(group.title)}</h3>${group.ids.map(id => {
      const item = stateTopicById.get(id); return item ? renderStateNavButton(item.id, item.title) : "";
    }).join("")}</section>`).join("");
    const comparisonGroup = `<section class="verb-nav-group state-nav-group state-comparison-nav"><h3>四、重点对比</h3>${STATE_DATA.comparisons.map(item => renderStateNavButton(item.id, item.title, "state-comparison")).join("")}</section>`;
    return `<nav class="verb-navigation state-navigation" aria-label="名词形容词与状态表达导航"><section class="verb-nav-group verb-special-nav state-special-nav"><h3>功能入口</h3>${tools}</section>${groups}${comparisonGroup}</nav>`;
  }
  function renderStateHeader(title, description, label = "STATE & DESCRIPTION") {
    return `<header class="verb-content-header state-content-header"><span class="eyebrow">${escapeHtml(label)}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></header>`;
  }
  function highlightStateExample(example) {
    const safe = escapeHtml(example.jp); const token = escapeHtml(example.highlight);
    return token && safe.includes(token) ? safe.replace(token, `<mark>${token}</mark>`) : safe;
  }
  function renderStateTimeline(steps) {
    if (!steps?.length) return "";
    return `<section class="verb-content-card state-timeline-card"><h3>状态时间线</h3><div class="state-timeline">${steps.map((step, index) => `<span>${escapeHtml(step)}</span>${index < steps.length - 1 ? "<i>→</i>" : ""}`).join("")}</div></section>`;
  }
  function renderStateLinks(item) {
    const topics = (item.relatedTopics || []).map(id => stateTopicById.get(id)).filter(Boolean).map(target => `<button type="button" data-action="state-view" data-id="${target.id}">${escapeHtml(target.title)}</button>`).join("");
    const particles = (item.particleLinks || []).map(id => particleById.get(id)).filter(Boolean).map(target => `<button type="button" data-action="particle-view" data-id="${target.id}">助词 ${escapeHtml(target.symbol)}</button>`).join("");
    const verbs = (item.verbLinks || []).map(id => verbFormById.get(id)).filter(Boolean).map(target => `<button type="button" data-action="verb-view" data-id="${target.id}">动词 ${escapeHtml(target.name)}</button>`).join("");
    if (!topics && !particles && !verbs) return "";
    return `<section class="verb-content-card"><h3>关联知识与模块</h3><div class="verb-related-list state-related-list">${topics}${particles}${verbs}</div></section>`;
  }
  function renderStateTopic(item) {
    const patternCards = item.patterns.map(pattern => `<code>${escapeHtml(pattern)}</code>`).join("");
    const examples = item.examples.map(example => `<article class="verb-example state-example"><p class="verb-example-jp">${highlightStateExample(example)}</p><p class="verb-example-kana">${escapeHtml(example.kana)}</p><p class="verb-example-zh">${escapeHtml(example.zh)}</p></article>`).join("");
    const mistakes = item.mistakes.map(value => `<article class="verb-mistake"><p class="wrong-example"><span>错误</span>${escapeHtml(value.wrong)}</p><p class="right-example"><span>正确</span>${escapeHtml(value.correct)}</p><p>${escapeHtml(value.reason)}</p></article>`).join("");
    const table = item.table ? `<section class="verb-content-card"><h3>规则与对照</h3>${renderVerbTable(item.table.headers, item.table.rows.map(row => row.map(cell => escapeHtml(cell))), "state-topic-table")}</section>` : "";
    return `${renderStateHeader(item.title, item.coreMeaning)}
      <div class="state-topic-meta"><span class="state-type-tag ${item.category === "名词" ? "noun" : item.category === "形容词" ? "adjective" : "state"}">${escapeHtml(item.category)}</span><span>参考：${escapeHtml(item.level)}</span>${item.tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
      <section class="verb-content-card state-core-card"><h3>核心理解</h3><p>${escapeHtml(item.coreMeaning)}</p></section>
      <section class="verb-content-card"><h3>基本结构</h3><div class="state-pattern-list">${patternCards}</div></section>
      ${table}
      <section class="verb-content-card"><h3>自然例句</h3><div class="verb-examples">${examples}</div></section>
      ${renderStateTimeline(item.timeline)}
      ${item.collocations?.length ? `<section class="verb-content-card"><h3>常见搭配</h3><div class="state-collocations">${item.collocations.map(text => `<span>${escapeHtml(text)}</span>`).join("")}</div></section>` : ""}
      <section class="verb-content-card state-mistake-card"><h3>常见错误</h3><div class="verb-mistakes">${mistakes}</div></section>
      ${renderStateLinks(item)}`;
  }
  function renderStateOverview() {
    const rows = STATE_DATA.topics.map(item => [
      `<button type="button" data-action="state-view" data-id="${item.id}">${escapeHtml(item.title)}</button>`,
      `<span class="state-type-tag ${item.category === "名词" ? "noun" : item.category === "形容词" ? "adjective" : "state"}">${escapeHtml(item.category)}</span>`,
      escapeHtml(item.coreMeaning), escapeHtml(item.patterns[0]), escapeHtml(item.level)
    ]);
    const stateRows = STATE_DATA.stateOverview.map(item => [`<button type="button" data-action="state-view" data-id="${item.target}">${escapeHtml(item.type)}</button>`, escapeHtml(item.form), escapeHtml(item.example)]);
    return `${renderStateHeader("知识总览", "从词类到状态视角建立一张完整地图。等级只是参考，高频日常表达同样收录。", "OVERVIEW")}
      <section class="verb-content-card state-scope-note"><h3>收录范围</h3><p>${escapeHtml(STATE_DATA.scopeNote)}</p></section>
      <section class="verb-content-card"><h3>状态表达总览</h3>${renderVerbTable(["状态类型", "主要形式", "简单例句"], stateRows, "state-summary-table")}</section>
      <section class="verb-content-card"><h3>${STATE_DATA.topics.length} 个学习主题</h3>${renderVerbTable(["知识点", "类别", "核心作用", "典型结构", "参考等级"], rows, "state-overview-table")}</section>`;
  }
  function renderWordConjugationTable() {
    const selected = STATE_DATA.wordTypes.find(item => item.id === state.stateWordTypeId) || STATE_DATA.wordTypes[0];
    const allRows = STATE_DATA.wordTypes.map(item => [escapeHtml(item.name), escapeHtml(item.forms.basic), escapeHtml(item.forms.negative), escapeHtml(item.forms.past), escapeHtml(item.forms.connective), escapeHtml(item.forms.nounModifier), escapeHtml(item.forms.adverbial), escapeHtml(item.forms.change), escapeHtml(item.forms.makeChange)]);
    const formRows = Object.entries({ "基本形": selected.forms.basic, "否定": selected.forms.negative, "过去": selected.forms.past, "过去否定": selected.forms.pastNegative, "连接": selected.forms.connective, "修饰名词": selected.forms.nounModifier, "修饰动词": selected.forms.adverbial, "变化": selected.forms.change, "人为改变": selected.forms.makeChange }).map(([name, value]) => [escapeHtml(name), `<strong class="state-form-result">${escapeHtml(value)}</strong>`]);
    return `${renderStateHeader("变化总表", "用同一组功能横向比较名词、い形容词和な形容词，再选择一种词类纵向查看。", "CONJUGATION TABLE")}
      <section class="verb-content-card"><h3>选择词类</h3><div class="state-selector">${STATE_DATA.wordTypes.map(item => `<button type="button" data-action="state-word-type" data-id="${item.id}" class="${item.id === selected.id ? "active" : ""}">${escapeHtml(item.name)}<small>${escapeHtml(item.exampleWord)}</small></button>`).join("")}</div>${renderVerbTable(["功能", selected.name], formRows, "state-selected-forms")}</section>
      <section class="verb-content-card"><h3>三类统一对比</h3>${renderVerbTable(["类型", "基本形", "否定", "过去", "连接", "修饰名词", "修饰动词", "变化", "人为改变"], allRows, "state-conjugation-table")}</section>
      <section class="verb-content-card state-rule-highlight"><h3>修饰名词的关键</h3><div><button data-action="state-view" data-id="noun-modifier">名词＋の＋名词</button><button data-action="state-view" data-id="i-adjective-overview">い形容词＋名词</button><button data-action="state-view" data-id="na-adjective-overview">な形容词＋な＋名词</button></div></section>`;
  }
  function renderActionStateComparator() {
    const selected = statePairById.get(state.statePairId) || STATE_DATA.transitivePairs[0];
    const formCards = [
      ["动作", "他动词动作", selected.forms.transitiveAction, "对象を＋他动词"],
      ["变化", "自动词变化", selected.forms.intransitiveChange, "主体が＋自动词"],
      ["状态", "结果状态", selected.forms.resultState, "自动词ている"],
      ["准备结果", "人为保留", selected.forms.preparedState, "他动词てある／自然准备表达"],
      ["准备动作", "预先处理", selected.forms.preparation, "他动词ておく／自然准备表达"]
    ];
    return `${renderStateHeader("动作与状态对比器", "选择自动词／他动词组，用五种镜头观察人的动作、事物变化与留下的状态。", "INTERACTIVE COMPARATOR")}
      <section class="verb-content-card"><h3>选择词组</h3><div class="state-pair-selector">${STATE_DATA.transitivePairs.map(item => `<button type="button" data-action="state-pair" data-id="${item.id}" class="${item.id === selected.id ? "active" : ""}">${escapeHtml(item.intransitive.dictionary)}／${escapeHtml(item.transitive.dictionary)}</button>`).join("")}</div></section>
      <section class="verb-content-card state-pair-heading"><div><span>自动词</span><h3>${escapeHtml(selected.intransitive.dictionary)}<small>${escapeHtml(selected.intransitive.reading)}</small></h3></div><i>↔</i><div><span>他动词</span><h3>${escapeHtml(selected.transitive.dictionary)}<small>${escapeHtml(selected.transitive.reading)}</small></h3></div><p>${escapeHtml(selected.meaning)} · 场景对象：${escapeHtml(selected.object)}</p></section>
      <section class="state-five-views">${formCards.map(([tag, title, sentence, structure]) => `<article class="verb-content-card"><span class="state-view-tag">${escapeHtml(tag)}</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(sentence)}</p><small>${escapeHtml(structure)}</small></article>`).join("")}</section>
      ${renderStateTimeline(["人进行动作", "物体发生变化", "形成或保留状态"])}
      <section class="verb-content-card state-mistake-card"><h3>这组词的提醒</h3><p>${escapeHtml(selected.mistake)}</p></section>
      <section class="verb-content-card"><h3>关联助词与动词形式</h3><div class="verb-related-list state-related-list"><button data-action="particle-view" data-id="ga">助词 が</button><button data-action="particle-view" data-id="wo">助词 を</button><button data-action="verb-view" data-id="te-form">动词 て形</button><button data-action="verb-view" data-id="teiru-form">动词 ている</button><button data-action="verb-view" data-id="teoku-form">动词 ておく</button></div></section>`;
  }
  function renderStateComparison(item) {
    const rows = item.rows.map(row => row.map(cell => escapeHtml(cell)));
    return `${renderStateHeader(item.title, item.summary, "COMPARISON")}
      <button class="particle-back-comparisons" type="button" data-action="state-view" data-id="state-change-comparison">← 返回状态变化对比</button>
      <section class="verb-content-card"><h3>并排对比</h3>${renderVerbTable(["表达／项目", "结构或例句", "关注点"], rows, "state-comparison-table")}</section>
      <section class="verb-content-card"><h3>最小对比例句</h3><div class="state-comparison-examples">${item.examples.map(text => `<p>${escapeHtml(text)}</p>`).join("")}</div></section>
      <section class="verb-content-card particle-decision-card"><h3>判断方法</h3><ol>${item.guide.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ol></section>
      <section class="verb-content-card state-mistake-card"><h3>常见错误</h3><ul>${item.mistakes.map(text => `<li>${escapeHtml(text)}</li>`).join("")}</ul></section>
      ${renderStateLinks(item)}`;
  }
  function renderStateChangeComparison() {
    return `${renderStateHeader("状态变化对比", "先区分自然变化与人为改变，再区分当前状态、已保留结果和面向未来的准备。", "CHANGE MAP")}
      <section class="verb-content-card state-change-hero"><h3>なる 与 する</h3><div><button data-action="state-view" data-id="naru-change"><span>变化主体＋が</span><b>部屋が暖かくなる</b><small>状态发生变化</small></button><i>↔</i><button data-action="state-view" data-id="suru-change"><span>改变对象＋を</span><b>部屋を暖かくする</b><small>人主动改变</small></button></div></section>
      <section class="verb-content-card"><h3>重点对比入口</h3><div class="particle-comparison-grid state-comparison-grid">${STATE_DATA.comparisons.map(item => `<button type="button" data-action="state-comparison" data-id="${item.id}"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.summary)}</small></button>`).join("")}</div></section>`;
  }
  function renderStateExercises() {
    const current = STATE_DATA.exercises[state.stateExerciseIndex] || STATE_DATA.exercises[0];
    const options = current.options.map(option => {
      const selected = state.stateExerciseChoice === option;
      const result = state.stateExerciseSubmitted ? (option === current.answer ? "correct" : selected ? "incorrect" : "") : "";
      return `<button type="button" data-action="state-exercise-option" data-id="${escapeHtml(option)}" class="${selected ? "selected" : ""} ${result}" ${state.stateExerciseSubmitted ? "disabled" : ""}>${escapeHtml(option)}</button>`;
    }).join("");
    return `${renderStateHeader("状态表达练习", "选择答案后查看结构理由，以及其他选项为什么不合适。", "PRACTICE")}
      <section class="verb-content-card particle-exercise-card state-exercise-card"><div class="particle-exercise-meta"><span>${escapeHtml(current.type)}</span><b>${state.stateExerciseIndex + 1} / ${STATE_DATA.exercises.length}</b></div><h3>${escapeHtml(current.question)}</h3><div class="particle-exercise-options">${options}</div>
      ${state.stateExerciseSubmitted ? `<div class="particle-exercise-answer ${state.stateExerciseChoice === current.answer ? "correct" : "incorrect"}"><b>${state.stateExerciseChoice === current.answer ? "回答正确" : `正确答案：${escapeHtml(current.answer)}`}</b><p>${escapeHtml(current.explanation)}</p><small>${escapeHtml(current.otherWhy)}</small><div class="state-exercise-related"><button data-action="state-view" data-id="${current.related}">查看相关知识</button></div></div>` : ""}
      <div class="particle-exercise-actions">${!state.stateExerciseSubmitted ? `<button type="button" data-action="state-exercise-submit" ${state.stateExerciseChoice ? "" : "disabled"}>提交答案</button>` : `<button type="button" data-action="state-exercise-next">${state.stateExerciseIndex === STATE_DATA.exercises.length - 1 ? "重新开始" : "下一题"}</button>`}</div></section>`;
  }
  function renderStateSearchResults() {
    const topics = STATE_DATA.topics.filter(item => stateTopicSearchText(item).includes(state.stateQuery));
    const comparisons = STATE_DATA.comparisons.filter(item => stateComparisonSearchText(item).includes(state.stateQuery));
    const pairs = STATE_DATA.transitivePairs.filter(item => [item.intransitive.dictionary, item.intransitive.reading, item.transitive.dictionary, item.transitive.reading, item.meaning, item.object, ...Object.values(item.forms)].join(" ").toLocaleLowerCase().includes(state.stateQuery));
    return `${renderStateHeader(`搜索：${state.stateQuery}`, `找到 ${topics.length} 个知识点、${comparisons.length} 组对比和 ${pairs.length} 组自动／他动词。`, "SEARCH")}
      <section class="verb-content-card"><h3>搜索结果</h3><div class="particle-search-results state-search-results">${topics.map(item => `<button data-action="state-view" data-id="${item.id}"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.coreMeaning)}</small></button>`).join("")}${comparisons.map(item => `<button data-action="state-comparison" data-id="${item.id}"><b>${escapeHtml(item.title)}</b><small>${escapeHtml(item.summary)}</small></button>`).join("")}${pairs.map(item => `<button data-action="state-pair" data-id="${item.id}"><b>${escapeHtml(item.intransitive.dictionary)}／${escapeHtml(item.transitive.dictionary)}</b><small>${escapeHtml(item.meaning)} · ${escapeHtml(item.object)}</small></button>`).join("")}${!topics.length && !comparisons.length && !pairs.length ? "<p>没有匹配内容。可尝试“结果状态”“自动词”“てある”“心理状态”或具体例句词语。</p>" : ""}</div></section>`;
  }
  function renderStateContent() {
    let html;
    if (state.stateQuery) html = renderStateSearchResults();
    else if (stateTopicById.has(state.stateViewId)) html = renderStateTopic(stateTopicById.get(state.stateViewId));
    else if (state.stateViewId === "state-overview") html = renderStateOverview();
    else if (state.stateViewId === "word-conjugation-table") html = renderWordConjugationTable();
    else if (state.stateViewId === "action-state-comparator") html = renderActionStateComparator();
    else if (state.stateViewId === "state-change-comparison") html = renderStateChangeComparison();
    else if (state.stateViewId === "state-comparison-detail") html = renderStateComparison(stateComparisonById.get(state.stateComparisonId) || STATE_DATA.comparisons[0]);
    else html = renderStateExercises();
    els.detail.innerHTML = html;
    els.closeDetail.textContent = "← 返回状态表达目录";
    els.closeDetail.setAttribute("aria-label", "返回状态表达目录");
    els.detailPanel.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderStateLearningModule(category) {
    const topicItem = stateTopicById.get(state.stateViewId);
    const page = STATE_DATA.specialPages.find(item => item.id === state.stateViewId);
    els.viewTitle.textContent = STATE_DATA.title;
    els.result.textContent = `${STATE_DATA.topics.length} 个主题 · ${STATE_DATA.transitivePairs.length} 组自动／他动词`;
    els.moduleProgress.textContent = `当前：${topicItem?.title || page?.name || stateComparisonById.get(state.stateComparisonId)?.title || "知识总览"}`;
    els.map.innerHTML = `<div class="category-view verb-learning-module state-learning-module" style="--branch-color:${category.color}">
      <button class="catalog-toggle" type="button" data-action="toggle-catalog" aria-expanded="${!state.catalogCollapsed}" title="${state.catalogCollapsed ? "展开目录" : "收起目录"}"><span>${state.catalogCollapsed ? "›" : "‹"}</span><b>${state.catalogCollapsed ? "展开目录" : "收起目录"}</b></button>
      <button class="back-overview" type="button" data-action="overview">← 返回6类总览</button>
      <div class="verb-module-intro state-module-intro"><h2>${escapeHtml(STATE_DATA.title)}</h2><p>${escapeHtml(STATE_DATA.description)}</p><small>${escapeHtml(STATE_DATA.scopeNote)}</small></div>
      <label class="particle-module-search state-module-search"><span>搜索词类、状态、变化、例句或自动／他动词</span><input type="search" data-action="state-search" value="${escapeHtml(state.stateQuery)}" placeholder="例如：结果状态、なる、开着、っぱなし"></label>
      ${renderStateNavigation()}
    </div>`;
    renderStateContent();
    els.empty.hidden = true;
    els.map.hidden = false;
  }

  function renderCategory(category) {
    const all = categoryItems(category);
    const visible = all.filter(matches);
    const mastered = masteredCount(all);
    const percent = all.length ? Math.round(mastered / all.length * 100) : 0;
    els.viewTitle.textContent = category.title;
    els.result.textContent = state.query ? `本模块找到 ${visible.length} 个知识点` : `${category.sections.length} 个阶段 / 章节`;
    els.moduleProgress.textContent = `本模块已掌握 ${mastered} / ${all.length} · ${percent}%`;
    els.map.innerHTML = `<div class="category-view" style="--branch-color:${category.color}">
      <button class="catalog-toggle" type="button" data-action="toggle-catalog" aria-expanded="${!state.catalogCollapsed}" title="${state.catalogCollapsed ? "展开课程目录" : "收起课程目录"}"><span aria-hidden="true">${state.catalogCollapsed ? "›" : "‹"}</span><b>${state.catalogCollapsed ? "展开目录" : "收起目录"}</b></button>
      <button class="back-overview" type="button" data-action="overview">← 返回6类总览</button>
      ${renderRoute(category)}
      <div class="stage-list">${category.sections.map((section, index) => renderSection(category, section, index)).join("")}</div>
    </div>`;
    els.empty.hidden = visible.length > 0;
    els.map.hidden = visible.length === 0;
  }

  function renderMap() {
    renderBreadcrumb();
    updateToolbarState();
    const category = categoryById.get(state.viewCategoryId);
    els.workspace.classList.toggle("module-layout", Boolean(category));
    els.workspace.classList.toggle("catalog-collapsed", Boolean(category && state.catalogCollapsed));
    if (category?.id === "structure") renderSentenceLearningModule(category);
    else if (category?.id === "verb") renderVerbLearningModule(category);
    else if (category?.id === "particle") renderParticleLearningModule(category);
    else if (category?.id === "noun-state") renderStateLearningModule(category);
    else if (category) renderCategory(category);
    else renderOverview();
  }

  function renderWelcome() {
    els.detail.innerHTML = renderHomepageKana();
    els.detailPanel.classList.remove("detail-open");
  }

  function detailSection(title, content) {
    if (!content || (Array.isArray(content) && !content.length)) return "";
    const body = Array.isArray(content) ? `<ul>${content.map(value => `<li>${escapeHtml(value)}</li>`).join("")}</ul>` : `<p>${escapeHtml(content)}</p>`;
    return `<div class="detail-section"><h3>${escapeHtml(title)}</h3>${body}</div>`;
  }
  function renderConjugationTable(rows) {
    if (!rows?.length) return "";
    return `<div class="detail-section"><h3>三类动词对照表</h3><div class="table-scroll"><table class="conjugation-table"><thead><tr><th>类别</th><th>变化规则</th><th>代表动词</th></tr></thead><tbody>${rows.map(row => `<tr><td>${escapeHtml(row.type)}</td><td>${escapeHtml(row.rule)}</td><td>${escapeHtml(row.example)}</td></tr>`).join("")}</tbody></table></div></div>`;
  }
  function relationButtons(ids, title) {
    const unique = [...new Set(ids || [])].map(id => itemById.get(id)).filter(Boolean);
    if (!unique.length) return "";
    return `<div class="detail-section relation-section"><h3>${escapeHtml(title)}</h3><div class="relation-list">${unique.map(item => `<button type="button" data-action="detail" data-id="${item.id}">${escapeHtml(item.jpName)}<small>${escapeHtml(item.zhName)}</small></button>`).join("")}</div></div>`;
  }
  function detailSequence(item) {
    const group = categoryById.get(item.categoryId) || (item.categoryId === DATA.kanaFoundation.id ? DATA.kanaFoundation : null);
    if (!group) return [];
    const ids = [...new Set(group.sections.flatMap(section => section.itemIds))];
    return ids.map(id => itemById.get(id)).filter(Boolean);
  }
  function renderDetailNavigation(item, position) {
    const sequence = detailSequence(item);
    const index = sequence.findIndex(candidate => candidate.id === item.id);
    const previous = index > 0 ? sequence[index - 1] : null;
    const next = index >= 0 && index < sequence.length - 1 ? sequence[index + 1] : null;
    const button = (target, direction, label) => target
      ? `<button type="button" data-action="detail" data-id="${target.id}" class="detail-nav-${direction}"><span>${label}</span><b>${escapeHtml(target.jpName)}</b></button>`
      : `<button type="button" class="detail-nav-${direction}" disabled><span>${label}</span><b>没有了</b></button>`;
    return `<nav class="detail-navigation ${position}" aria-label="${position === "top" ? "知识点顶部导航" : "知识点底部导航"}">${button(previous, "previous", "← 上一篇")}${button(next, "next", "下一篇 →")}</nav>`;
  }
  function renderDetail(item) {
    const detail = item.detail || {};
    const status = state.progress[item.id] || "unlearned";
    const examples = (detail.examples || []).map((example, index) => `<div class="example"><div class="jp"><b>${index + 1}.</b> ${example.jp}</div><div class="zh">${escapeHtml(example.zh)}</div></div>`).join("");
    const mistake = escapeHtml(detail.mistake || "—").replace(/❌/g, '<span class="wrong">❌</span>').replace(/✅/g, '<span class="right">✅</span>').replace(/\n/g, "<br>");
    const relatedIds = [...new Set([...(item.related || []), ...(item.crossReferences || [])])];
    const sourceHtml = item.conjugationSource ? relationButtons([item.conjugationSource], "变形来源") : "";
    els.closeDetail.textContent = "← 返回课程目录";
    els.closeDetail.setAttribute("aria-label", "返回课程目录");
    els.detail.innerHTML = `${renderDetailNavigation(item, "top")}<article class="detail-article" style="--detail-color:${item.color}"><div class="detail-title"><span class="eyebrow">${escapeHtml(item.categoryTitle)} · ${escapeHtml(item.sectionTitle)}</span><h2>${escapeHtml(item.jpName)}</h2><p class="detail-lead">${escapeHtml(item.zhName)}</p><div class="tags"><span class="tag">JLPT ${escapeHtml(item.level)}</span><span class="tag">唯一ID：${escapeHtml(item.id)}</span></div></div>
      <div class="status-control" aria-label="学习状态"><button type="button" data-status="unlearned" class="${status === "unlearned" ? "active" : ""}">○ 未学习</button><button type="button" data-status="learning" class="${status === "learning" ? "active" : ""}">◐ 学习中</button><button type="button" data-status="mastered" class="${status === "mastered" ? "active" : ""}">● 已掌握</button></div>
      ${detail.tableKind ? `<div class="detail-section">${renderKanaTable(detail.tableKind)}</div>` : ""}
      ${detailSection("变化规则 / 接续形式", detail.form)}${renderConjugationTable(detail.conjugationTable)}${detailSection("特殊变化", detail.specialChanges)}
      ${detailSection("核心作用", detail.meaning)}${detailSection("日语思维逻辑", detail.logic)}${detailSection("使用场景", detail.scenes)}
      ${examples ? `<div class="detail-section"><h3>自然例句</h3><div class="examples">${examples}</div></div>` : ""}
      <div class="detail-section"><h3>常见错误</h3><div class="mistake">${mistake}</div></div>
      ${detailSection("容易混淆", detail.confused)}${detailSection("简单记忆", detail.memory)}${detailSection("可连接的后续语法", detail.followUps)}${detailSection("简单变形练习", detail.practice)}
      ${sourceHtml}${relationButtons(relatedIds, item.jpName === "て形" ? "由て形连接出的句型" : "相关知识点")}</article>${renderDetailNavigation(item, "bottom")}`;
    els.detailPanel.scrollTo({ top: 0, behavior: "smooth" });
    els.detailPanel.classList.add("detail-open");
  }

  function scrollToHomepageKana() {
    requestAnimationFrame(() => {
      $("#homepageKana")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
  function openKanaFoundation() {
    state.viewCategoryId = null;
    state.selectedId = null;
    state.catalogCollapsed = false;
    state.expanded.clear();
    renderMap();
    renderWelcome();
    scrollToHomepageKana();
  }
  function openCategory(id) {
    // 兼容旧收藏或旧内部链接：旧 kana 路由回到首页五十音区域。
    if (id === "kana" || id === DATA.kanaFoundation.id) { openKanaFoundation(); return; }
    if (!categoryById.has(id)) return;
    state.viewCategoryId = id;
    state.selectedId = null;
    if (id === "structure") {
      state.sentenceViewId = SENTENCE_DATA.defaultViewId;
      state.sentenceQuery = "";
      state.sentenceExerciseChoice = "";
      state.sentenceExerciseSubmitted = false;
    }
    if (id === "verb") state.verbViewId = VERB_DATA.defaultViewId;
    if (id === "particle") {
      state.particleViewId = PARTICLE_DATA.defaultViewId;
      state.particleQuery = "";
      state.particleExerciseChoice = "";
      state.particleExerciseSubmitted = false;
    }
    if (id === "noun-state") {
      state.stateViewId = STATE_DATA.defaultViewId;
      state.stateQuery = "";
      state.stateExerciseChoice = "";
      state.stateExerciseSubmitted = false;
    }
    state.catalogCollapsed = false;
    state.catalogScrollTop = 0;
    state.expanded.clear();
    renderMap();
    if (id === "structure") updateSentenceHash("replace");
    else if (id === "particle") updateParticleHash();
    else if (id === "noun-state") updateStateHash();
    else if (location.hash.startsWith("#sentence/") || location.hash.startsWith("#particle/") || location.hash.startsWith("#state/")) history.replaceState(null, "", "#home");
    if (isMobileLayout()) window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function showOverview() {
    const cameFromModuleHash = location.hash.startsWith("#sentence/") || location.hash.startsWith("#particle/") || location.hash.startsWith("#state/") || location.hash.startsWith("#verb/");
    state.viewCategoryId = null;
    state.expanded.clear();
    state.selectedId = null;
    state.catalogCollapsed = false;
    state.catalogScrollTop = 0;
    renderMap();
    renderWelcome();
    if (cameFromModuleHash && window.history?.pushState) history.pushState(null, "", "#home");
  }
  function toggleCatalog() {
    if (!state.viewCategoryId || isMobileLayout()) return;
    captureCatalogScroll();
    state.catalogCollapsed = !state.catalogCollapsed;
    renderMap();
    restoreCatalogScroll();
  }
  function toggleSection(id) {
    captureCatalogScroll();
    state.expanded.has(id) ? state.expanded.delete(id) : state.expanded.add(id);
    renderMap();
    restoreCatalogScroll();
  }
  function updateSentenceHash(mode = "push") {
    if (!window.history?.replaceState) return;
    let hash = `#sentence/${encodeURIComponent(state.sentenceViewId)}`;
    if (state.sentenceViewId === "sentence-breakdown") hash += `/${encodeURIComponent(state.sentenceBreakdownId)}`;
    if (state.sentenceViewId === "word-order") hash += `/${encodeURIComponent(state.sentenceOrderId)}`;
    if (location.hash === hash) return;
    if (mode === "push" && window.history.pushState) history.pushState(null, "", hash);
    else history.replaceState(null, "", hash);
  }
  function selectSentenceView(id, updateHash = true) {
    const valid = sentenceTopicById.has(id) || sentencePatternById.has(id) || sentenceComponentById.has(id) || SENTENCE_DATA.specialPages.some(page => page.id === id);
    if (!valid) return;
    captureCatalogScroll();
    state.viewCategoryId = "structure";
    state.sentenceViewId = id;
    state.sentenceQuery = "";
    state.selectedId = null;
    renderMap();
    restoreCatalogScroll();
    if (updateHash) updateSentenceHash();
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function selectSentenceBreakdown(id, updateHash = true) {
    if (!sentenceBreakdownById.has(id)) return;
    state.sentenceBreakdownId = id;
    selectSentenceView("sentence-breakdown", false);
    if (updateHash) updateSentenceHash();
  }
  function selectSentenceOrder(id, updateHash = true) {
    if (!sentenceOrderById.has(id)) return;
    state.sentenceOrderId = id;
    selectSentenceView("word-order", false);
    if (updateHash) updateSentenceHash();
  }
  function openSentenceModuleLink(module, id) {
    if (module === "particle" && particleById.has(id)) {
      if (window.history?.pushState) history.pushState(null, "", `#particle/${encodeURIComponent(id)}`);
      selectParticleView(id, false);
    } else if (module === "verb" && verbFormById.has(id)) {
      if (window.history?.pushState) history.pushState(null, "", `#verb/${encodeURIComponent(id)}`);
      selectVerbView(id);
    } else if (module === "state" && stateTopicById.has(id)) {
      if (window.history?.pushState) history.pushState(null, "", `#state/${encodeURIComponent(id)}`);
      selectStateView(id);
    }
  }
  function handleSentenceAction(button) {
    const action = button?.dataset.action;
    if (action === "sentence-view") { selectSentenceView(button.dataset.id); return true; }
    if (action === "sentence-filter") { state.sentenceOverviewFilter = button.dataset.id; renderSentenceContent(); return true; }
    if (action === "sentence-builder-template") {
      if (sentenceBuilderById.has(button.dataset.id)) state.sentenceBuilderId = button.dataset.id;
      state.sentenceBuilderSteps.clear(); state.sentenceBuilderLastStep = ""; renderSentenceContent(); return true;
    }
    if (action === "sentence-builder-step") {
      const id = button.dataset.id;
      if (state.sentenceBuilderSteps.has(id)) state.sentenceBuilderSteps.delete(id);
      else state.sentenceBuilderSteps.add(id);
      state.sentenceBuilderLastStep = id; renderSentenceContent(); return true;
    }
    if (action === "sentence-breakdown-choice") { selectSentenceBreakdown(button.dataset.id); return true; }
    if (action === "sentence-order-choice") { selectSentenceOrder(button.dataset.id); return true; }
    if (action === "sentence-exercise-option") {
      if (!state.sentenceExerciseSubmitted) state.sentenceExerciseChoice = button.dataset.id;
      renderSentenceContent(); return true;
    }
    if (action === "sentence-exercise-submit") {
      if (state.sentenceExerciseChoice) state.sentenceExerciseSubmitted = true;
      renderSentenceContent(); return true;
    }
    if (action === "sentence-exercise-next") {
      state.sentenceExerciseIndex = (state.sentenceExerciseIndex + 1) % SENTENCE_DATA.exercises.length;
      state.sentenceExerciseChoice = ""; state.sentenceExerciseSubmitted = false; renderSentenceContent(); return true;
    }
    if (action === "sentence-module-link") { openSentenceModuleLink(button.dataset.module, button.dataset.id); return true; }
    return false;
  }
  function selectVerbView(id) {
    const valid = verbFormById.has(id) || VERB_DATA.specialPages.some(page => page.id === id);
    if (!valid) return;
    captureCatalogScroll();
    state.viewCategoryId = "verb";
    state.verbViewId = id;
    state.selectedId = null;
    renderMap();
    restoreCatalogScroll();
    if (location.hash.startsWith("#state/")) history.replaceState(null, "", "#home");
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function updateParticleHash(mode = "push") {
    if (!window.history?.replaceState) return;
    const hash = state.particleViewId === "particle-comparison-detail"
      ? `#particle/comparison/${encodeURIComponent(state.particleComparisonId)}`
      : `#particle/${encodeURIComponent(state.particleViewId)}`;
    if (location.hash === hash) return;
    if (mode === "push" && window.history.pushState) history.pushState(null, "", hash);
    else history.replaceState(null, "", hash);
  }
  function selectParticleView(id, updateHash = true) {
    const valid = particleById.has(id) || PARTICLE_DATA.specialPages.some(page => page.id === id);
    if (!valid) return;
    captureCatalogScroll();
    state.viewCategoryId = "particle";
    state.particleViewId = id;
    state.particleQuery = "";
    state.selectedId = null;
    renderMap();
    restoreCatalogScroll();
    if (updateHash) updateParticleHash();
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function selectParticleComparison(id, updateHash = true) {
    if (!particleComparisonById.has(id)) return;
    captureCatalogScroll();
    state.viewCategoryId = "particle";
    state.particleViewId = "particle-comparison-detail";
    state.particleComparisonId = id;
    state.particleQuery = "";
    renderMap();
    restoreCatalogScroll();
    if (updateHash) updateParticleHash();
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function handleParticleAction(button) {
    const action = button?.dataset.action;
    if (action === "particle-view") { selectParticleView(button.dataset.id); return true; }
    if (action === "particle-comparison") { selectParticleComparison(button.dataset.id); return true; }
    if (action === "particle-filter") {
      state.particleOverviewFilter = button.dataset.id;
      renderParticleContent();
      return true;
    }
    if (action === "particle-exercise-option") {
      if (!state.particleExerciseSubmitted) state.particleExerciseChoice = button.dataset.id;
      renderParticleContent();
      return true;
    }
    if (action === "particle-exercise-submit") {
      if (state.particleExerciseChoice) state.particleExerciseSubmitted = true;
      renderParticleContent();
      return true;
    }
    if (action === "particle-exercise-next") {
      state.particleExerciseIndex = (state.particleExerciseIndex + 1) % PARTICLE_DATA.exercises.length;
      state.particleExerciseChoice = "";
      state.particleExerciseSubmitted = false;
      renderParticleContent();
      return true;
    }
    return false;
  }
  function updateStateHash() {
    if (!window.history?.replaceState) return;
    let hash = `#state/${encodeURIComponent(state.stateViewId)}`;
    if (state.stateViewId === "state-comparison-detail") hash = `#state/comparison/${encodeURIComponent(state.stateComparisonId)}`;
    if (state.stateViewId === "action-state-comparator") hash = `#state/pair/${encodeURIComponent(state.statePairId)}`;
    history.replaceState(null, "", hash);
  }
  function selectStateView(id) {
    const valid = stateTopicById.has(id) || STATE_DATA.specialPages.some(page => page.id === id);
    if (!valid) return;
    captureCatalogScroll();
    state.viewCategoryId = "noun-state";
    state.stateViewId = id;
    state.stateQuery = "";
    state.selectedId = null;
    renderMap(); restoreCatalogScroll(); updateStateHash();
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function selectStateComparison(id) {
    if (!stateComparisonById.has(id)) return;
    captureCatalogScroll();
    state.viewCategoryId = "noun-state";
    state.stateViewId = "state-comparison-detail";
    state.stateComparisonId = id;
    state.stateQuery = "";
    renderMap(); restoreCatalogScroll(); updateStateHash();
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function selectStatePair(id) {
    if (!statePairById.has(id)) return;
    state.viewCategoryId = "noun-state";
    state.stateViewId = "action-state-comparator";
    state.statePairId = id;
    state.stateQuery = "";
    renderMap(); updateStateHash();
    if (isMobileLayout()) els.detailPanel.classList.add("detail-open");
  }
  function handleStateAction(button) {
    const action = button?.dataset.action;
    if (action === "state-view") { selectStateView(button.dataset.id); return true; }
    if (action === "state-comparison") { selectStateComparison(button.dataset.id); return true; }
    if (action === "state-pair") { selectStatePair(button.dataset.id); return true; }
    if (action === "state-word-type") {
      if (STATE_DATA.wordTypes.some(item => item.id === button.dataset.id)) state.stateWordTypeId = button.dataset.id;
      renderStateContent(); return true;
    }
    if (action === "state-exercise-option") {
      if (!state.stateExerciseSubmitted) state.stateExerciseChoice = button.dataset.id;
      renderStateContent(); return true;
    }
    if (action === "state-exercise-submit") {
      if (state.stateExerciseChoice) state.stateExerciseSubmitted = true;
      renderStateContent(); return true;
    }
    if (action === "state-exercise-next") {
      state.stateExerciseIndex = (state.stateExerciseIndex + 1) % STATE_DATA.exercises.length;
      state.stateExerciseChoice = ""; state.stateExerciseSubmitted = false;
      renderStateContent(); return true;
    }
    return false;
  }
  function selectItem(id) {
    const item = itemById.get(id); if (!item) return;
    const verbViewId = verbLegacyNameToView.get(item.jpName);
    if (verbViewId) { selectVerbView(verbViewId); return; }
    if (item.categoryId === DATA.kanaFoundation.id) {
      state.viewCategoryId = null;
      state.selectedId = id;
      renderMap();
      renderDetail(item);
      scrollToHomepageKana();
      return;
    }
    const sameCategory = state.viewCategoryId === item.categoryId;
    if (sameCategory) captureCatalogScroll();
    else { state.viewCategoryId = item.categoryId; state.catalogScrollTop = 0; }
    state.selectedId = id;
    state.expanded.clear();
    state.expanded.add(item.sectionId);
    renderMap();
    restoreCatalogScroll();
    renderDetail(item);
  }
  function closeDetailPanel() {
    els.detailPanel.classList.remove("detail-open");
    if (state.viewCategoryId && isMobileLayout()) restoreCatalogScroll();
  }
  function applySearch() {
    state.query = els.search.value.trim().toLocaleLowerCase();
    // 搜索始终回到跨模块结果页，避免在当前分类里误以为“没有这个知识点”。
    if (state.query) { state.viewCategoryId = null; state.expanded.clear(); }
    renderMap();
    if (kanaSearchKind()) scrollToHomepageKana();
  }
  function setFilter(filter) {
    state.filter = filter;
    renderFilters();
    if (state.viewCategoryId && filter !== "全部") {
      const category = categoryById.get(state.viewCategoryId);
      category.sections.forEach(section => {
        const candidates = [...section.itemIds, ...section.crossReferenceIds].map(id => itemById.get(id)).filter(Boolean);
        if (candidates.some(matches)) state.expanded.add(section.id);
      });
    }
    renderMap();
  }
  function updateProgress() {
    const mastered = masteredCount(learningItems);
    const percent = learningItems.length ? Math.round(mastered / learningItems.length * 100) : 0;
    els.progressText.textContent = `已掌握 ${mastered} / ${learningItems.length}`;
    els.progressPercent.textContent = `${percent}%`;
    els.progressBar.style.width = `${percent}%`;
  }
  function setStatus(status) {
    if (!state.selectedId || STATUS_RANK[status] === undefined) return;
    state.progress[state.selectedId] = status;
    writeStorage(STORAGE.progress, state.progress);
    updateProgress();
    const item = itemById.get(state.selectedId);
    captureCatalogScroll();
    renderMap(); restoreCatalogScroll(); renderDetail(item);
  }
  function resetView() {
    state.viewCategoryId = null;
    state.expanded.clear(); state.selectedId = null; state.catalogCollapsed = false; state.catalogScrollTop = 0; state.filter = "全部"; state.query = "";
    els.search.value = ""; renderFilters(); renderMap(); renderWelcome();
    if (location.hash.startsWith("#sentence/") || location.hash.startsWith("#verb/") || location.hash.startsWith("#particle/") || location.hash.startsWith("#state/")) history.replaceState(null, "", "#home");
  }

  function initTheme() {
    const saved = readStorage(STORAGE.theme, null);
    const theme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.dataset.theme = theme; updateThemeButton();
  }
  function updateThemeButton() {
    const dark = document.documentElement.dataset.theme === "dark";
    els.theme.innerHTML = `${dark ? "☀" : "☾"} <span>${dark ? "浅色" : "深色"}</span>`;
    els.theme.setAttribute("aria-label", `切换为${dark ? "浅色" : "深色"}模式`);
  }
  function toggleTheme() {
    const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme; writeStorage(STORAGE.theme, theme); updateThemeButton();
  }
  function renderPath() {
    els.pathList.innerHTML = DATA.recommendedPath.map(label => `<li data-path="${escapeHtml(label)}">${escapeHtml(label)}</li>`).join("");
  }
  function locatePath(label) {
    state.filter = "全部"; state.query = ""; els.search.value = ""; renderFilters();
    if (label === "查看完整五十音图") { openKanaFoundation(); return; }
    const category = DATA.categories.find(candidate => candidate.title === label);
    if (category) { openCategory(category.id); return; }
    const item = DATA.items.find(candidate => candidate.jpName === label || candidate.zhName === label || candidate.title.includes(label));
    if (!item) return;
    selectItem(item.id);
  }

  function bindEvents() {
    els.map.addEventListener("click", event => {
      const button = event.target.closest("button[data-action]"); if (!button) return;
      if (button.dataset.action === "open-category") openCategory(button.dataset.id);
      if (button.dataset.action === "overview") showOverview();
      if (button.dataset.action === "toggle-catalog") toggleCatalog();
      if (button.dataset.action === "toggle-section") toggleSection(button.dataset.id);
      if (button.dataset.action === "detail") selectItem(button.dataset.id);
      if (button.dataset.action === "verb-view") selectVerbView(button.dataset.id);
      handleSentenceAction(button);
      handleParticleAction(button);
      handleStateAction(button);
    });
    let sentenceSearchTimer, particleSearchTimer, stateSearchTimer;
    els.map.addEventListener("input", event => {
      const sentenceInput = event.target.closest('input[data-action="sentence-search"]');
      if (sentenceInput) {
        clearTimeout(sentenceSearchTimer);
        sentenceSearchTimer = setTimeout(() => { state.sentenceQuery = sentenceInput.value.trim().toLocaleLowerCase(); renderSentenceContent(); }, 120);
        return;
      }
      const input = event.target.closest('input[data-action="particle-search"]');
      if (input) {
        clearTimeout(particleSearchTimer);
        particleSearchTimer = setTimeout(() => { state.particleQuery = input.value.trim().toLocaleLowerCase(); renderParticleContent(); }, 120);
        return;
      }
      const stateInput = event.target.closest('input[data-action="state-search"]');
      if (!stateInput) return;
      clearTimeout(stateSearchTimer);
      stateSearchTimer = setTimeout(() => { state.stateQuery = stateInput.value.trim().toLocaleLowerCase(); renderStateContent(); }, 120);
    });
    els.breadcrumb.addEventListener("click", event => { if (event.target.closest('[data-action="overview"]')) showOverview(); });
    els.filters.addEventListener("click", event => { const button = event.target.closest("button[data-filter]"); if (button) setFilter(button.dataset.filter); });
    let timer;
    els.search.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(applySearch, 140); });
    els.detail.addEventListener("click", event => {
      const statusButton = event.target.closest("button[data-status]"); if (statusButton) setStatus(statusButton.dataset.status);
      const detailButton = event.target.closest('button[data-action="detail"]'); if (detailButton) selectItem(detailButton.dataset.id);
      const verbButton = event.target.closest('button[data-action="verb-view"]'); if (verbButton) selectVerbView(verbButton.dataset.id);
      const sentenceButton = event.target.closest("button[data-action]"); if (sentenceButton) handleSentenceAction(sentenceButton);
      const particleButton = event.target.closest("button[data-action]"); if (particleButton) handleParticleAction(particleButton);
      const stateButton = event.target.closest("button[data-action]"); if (stateButton) handleStateAction(stateButton);
    });
    els.expandAll.addEventListener("click", () => { captureCatalogScroll(); const category = categoryById.get(state.viewCategoryId); category?.sections.forEach(section => state.expanded.add(section.id)); renderMap(); restoreCatalogScroll(); });
    els.collapseAll.addEventListener("click", () => { captureCatalogScroll(); state.expanded.clear(); renderMap(); restoreCatalogScroll(); });
    els.reset.addEventListener("click", resetView);
    els.theme.addEventListener("click", toggleTheme);
    els.closeDetail.addEventListener("click", closeDetailPanel);
    $("#showPath").addEventListener("click", () => els.dialog.showModal());
    $(".dialog-close").addEventListener("click", () => els.dialog.close());
    els.dialog.addEventListener("click", event => {
      if (event.target === els.dialog) els.dialog.close();
      const item = event.target.closest("li[data-path]"); if (item) { els.dialog.close(); locatePath(item.dataset.path); }
    });
    document.addEventListener("keydown", event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); els.search.focus(); }
      if (event.key === "Escape" && els.detailPanel.classList.contains("detail-open")) closeDetailPanel();
    });
    window.addEventListener?.("popstate", () => {
      const hash = decodeURI(location.hash);
      if (hash.startsWith("#sentence/sentence-breakdown/")) { selectSentenceBreakdown(decodeURIComponent(hash.split("/").pop()), false); return; }
      if (hash.startsWith("#sentence/word-order/")) { selectSentenceOrder(decodeURIComponent(hash.split("/").pop()), false); return; }
      if (hash.startsWith("#sentence/")) { selectSentenceView(decodeURIComponent(hash.slice("#sentence/".length)), false); return; }
      if (hash.startsWith("#verb/")) { selectVerbView(decodeURIComponent(hash.slice("#verb/".length))); return; }
      if (hash.startsWith("#particle/comparison/")) { selectParticleComparison(decodeURIComponent(hash.split("/").pop()), false); return; }
      if (hash.startsWith("#particle/")) { selectParticleView(decodeURIComponent(hash.slice("#particle/".length)), false); return; }
      if (hash.startsWith("#state/comparison/")) { selectStateComparison(decodeURIComponent(hash.split("/").pop())); return; }
      if (hash.startsWith("#state/pair/")) { selectStatePair(decodeURIComponent(hash.split("/").pop())); return; }
      if (hash.startsWith("#state/")) { selectStateView(decodeURIComponent(hash.slice("#state/".length))); return; }
      if (hash === "#home" || !hash) {
        state.viewCategoryId = null; state.selectedId = null; state.catalogCollapsed = false; state.catalogScrollTop = 0;
        renderMap(); renderWelcome(); els.detailPanel.classList.remove("detail-open");
      }
    });
  }

  function init() {
    initTheme(); renderFilters(); renderPath(); updateProgress(); renderMap(); renderWelcome(); bindEvents();
    const hash = decodeURI(location.hash);
    if (["#kana", "#kana-foundation", "#五十音图与发音"].includes(hash)) scrollToHomepageKana();
    if (hash.startsWith("#sentence/sentence-breakdown/")) selectSentenceBreakdown(decodeURIComponent(hash.split("/").pop()), false);
    else if (hash.startsWith("#sentence/word-order/")) selectSentenceOrder(decodeURIComponent(hash.split("/").pop()), false);
    else if (hash.startsWith("#sentence/")) selectSentenceView(decodeURIComponent(hash.slice("#sentence/".length)), false);
    else if (hash.startsWith("#verb/")) selectVerbView(decodeURIComponent(hash.slice("#verb/".length)));
    else if (hash.startsWith("#particle/comparison/")) selectParticleComparison(decodeURIComponent(hash.split("/").pop()), false);
    else if (hash.startsWith("#particle/")) selectParticleView(decodeURIComponent(hash.slice("#particle/".length)), false);
    else if (hash.startsWith("#state/comparison/")) selectStateComparison(decodeURIComponent(hash.split("/").pop()));
    else if (hash.startsWith("#state/pair/")) selectStatePair(decodeURIComponent(hash.split("/").pop()));
    else if (hash.startsWith("#state/")) selectStateView(decodeURIComponent(hash.slice("#state/".length)));
  }
  init();
}());
