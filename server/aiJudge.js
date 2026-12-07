const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', 'config.json');

function readFileConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('[AI] failed to read config.json:', err.message);
    }
    return {};
  }
}

function loadAiConfig() {
  const file = readFileConfig();
  const ai = file.ai && typeof file.ai === 'object' ? file.ai : {};
  const url = String(process.env.LM_STUDIO_URL || ai.url || '').trim().replace(/\/+$/, '');
  const model = String(process.env.LM_STUDIO_MODEL || ai.model || '').trim();
  const timeoutRaw = Number(process.env.LM_STUDIO_TIMEOUT_MS || ai.timeoutMs || 90000);
  const timeoutMs = Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 90000;
  return { url, model, timeoutMs };
}

const cfg = loadAiConfig();
const DEFAULT_BASE = cfg.url;
const DEFAULT_MODEL = cfg.model;
const DEFAULT_TIMEOUT_MS = cfg.timeoutMs;

function isConfigured() {
  return Boolean(DEFAULT_BASE && DEFAULT_MODEL);
}

function chatCompletionsUrl(base) {
  const u = String(base || '').replace(/\/+$/, '');
  if (!u) return '';
  if (/\/chat\/completions$/i.test(u)) return u;
  if (/\/v1$/i.test(u)) return `${u}/chat/completions`;
  return `${u}/v1/chat/completions`;
}

const CHAT_URL = chatCompletionsUrl(DEFAULT_BASE);

async function chat(messages, { temperature = 0.7, max_tokens = 120 } = {}) {
  if (!isConfigured()) {
    throw new Error('AI is not configured — set ai.url and ai.model in config.json');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        messages,
        temperature,
        max_tokens,
        stream: false,
      }),
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error(`AI timeout after ${DEFAULT_TIMEOUT_MS}ms (${CHAT_URL})`);
    }
    throw new Error(`AI request failed (${CHAT_URL}): ${err.message}`);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`AI error ${res.status} (${CHAT_URL}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const msg = data.choices?.[0]?.message || data.message || {};
  const content = String(msg.content || msg.reasoning_content || data.response || '').trim();
  if (!content) throw new Error('AI returned empty content');
  return content;
}

function withCodes(items) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return items.map((item, i) => ({
    ...item,
    code: letters[i] || `X${i + 1}`,
    n: i + 1,
  }));
}

function stripMarkup(text) {
  return String(text || '').replace(/\*+/g, '');
}

function extractWinner(text, coded) {
  if (!text || !coded.length) return null;
  const raw = stripMarkup(text);
  const valid = new Map(coded.map((c) => [c.code, c]));

  const patterns = [
    /WINNER\s*[:#=\-]?\s*([A-Za-z])/i,
    /победител[ья]\s*[:#=\-]?\s*([A-Za-z])/i,
    /выбра[нл]\w*\s*[:#=\-]?\s*([A-Za-z])/i,
    /[#№]\s*([A-Za-z])/i,
    /(?:^|\n)\s*([A-Za-z])\s*$/m,
  ];

  for (const re of patterns) {
    const m = raw.match(re);
    if (m) {
      const hit = valid.get(m[1].toUpperCase());
      if (hit) return hit;
    }
  }

  let last = null;
  for (const c of coded) {
    const re = new RegExp(`\\b${c.code}\\b`, 'gi');
    let m;
    while ((m = re.exec(raw))) last = c;
  }
  if (last) return last;

  const lower = raw.toLowerCase();
  for (const c of coded) {
    if (c.nickname && lower.includes(String(c.nickname).toLowerCase())) return c;
  }
  return null;
}

function cleanVerdict(text) {
  let s = String(text || '');
  s = s.replace(/\*\*/g, '');
  s = s.replace(/WINNER\s*[:#=\-]?\s*[A-Za-z0-9]+/gi, '');
  s = s.replace(/победител[ья]\s*[:#=\-]?\s*[A-Za-z0-9]+/gi, '');
  s = s.replace(/^\s*\d+\s*[).:\-]\s*/gm, '');
  s = s.replace(/JOKE\s*:/gi, '');
  s = s.replace(/ШУТКА\s*:/gi, '');
  s = s.replace(/funny savage sentence\s*:?/gi, '');
  s = s.replace(/одна язвительная (шутка|фраза)\s*:?/gi, '');
  s = s.replace(/["«»]/g, '');
  s = s.replace(/\s+/g, ' ').trim();
  if (/^winner\b/i.test(s) || s.length < 8) return '';
  return s;
}

function funnyFallback(nickname) {
  const name = nickname || 'этот вайб';
  const lines = [
    `${name} побеждает: слишком дорого, чтобы спорить.`,
    `Корона уходит к ${name}. Остальные — на распродаже чувств.`,
    `${name} выглядит как финал Недели моды в Запретном лесу.`,
    `Судья прищурился и выбрал ${name} — остальное мимо подиума.`,
    `${name} выхватил победу, оставив всех в примерочной.`,
    `Жюри молча кивает: ${name} — больше всех похоже на Balenciaga.`,
  ];
  return lines[Math.floor(Math.random() * lines.length)];
}

function buildVerdict(raw, winner) {
  return cleanVerdict(raw) || funnyFallback(winner?.nickname);
}

async function judgeOnce({ system, user, coded }) {
  const raw = await chat([
    { role: 'system', content: system },
    { role: 'user', content: user },
  ]);
  console.log('[AI judge] raw:', raw);
  const winner = extractWinner(raw, coded) || coded[Math.floor(Math.random() * coded.length)];
  return {
    winnerId: winner.id,
    verdict: buildVerdict(raw, winner),
    raw,
  };
}

async function judgeEntries({ gameTitle, prompt, entries }) {
  const coded = withCodes(entries);
  const list = coded
    .map((e) => `${e.code}: ${e.nickname || 'player'} — ${e.text || '(drawing)'}${e.favCount ? ` (♥${e.favCount})` : ''}`)
    .join('\n');
  const codes = coded.map((c) => c.code).join(', ');

  const system = `Ты судья вечеринки Harry Balenciaga. Ответь кратко по-русски строго в формате:
ШУТКА: <одна смешная фраза>
WINNER: <одна буква из ${codes}>
Без markdown и без других строк.`;

  const user = `Игра: ${gameTitle}
Задание: ${prompt}
Варианты:
${list}`;

  return judgeOnce({ system, user, coded });
}

async function judgeLie({ prompt, truth, lies }) {
  const coded = withCodes(lies);
  const list = coded.map((l) => `${l.code}: ${l.nickname} — ${l.text}`).join('\n');
  const codes = coded.map((c) => c.code).join('/');

  const system = `Судья лжи. Не выбирай правду. Ответь строго в формате:
ШУТКА: <одна шутка по-русски>
WINNER: <одна буква из ${codes}>
Без markdown.`;
  const user = `Вопрос: ${prompt}\nПравда: ${truth}\nЛжи:\n${list}`;

  return judgeOnce({ system, user, coded });
}

async function judgeBrandVibe({ players }) {
  const coded = withCodes(players);
  const list = coded
    .map((p) => `${p.code}: ${p.nickname} — score ${p.score}, brand ${p.brand || '?'}, hits ${p.answerScore ?? 0}`)
    .join('\n');
  const codes = coded.map((c) => c.code).join('/');

  const system = `Судья вайба. Ответь строго в формате:
ШУТКА: <одна шутка по-русски>
WINNER: <одна буква из ${codes}>
Без markdown.`;
  const user = `Игроки:\n${list}`;

  return judgeOnce({ system, user, coded });
}

const FALLBACK_QUESTION_SETS = [
  [
    'Почему ваша метла носит кроссовки Balenciaga?',
    'Что вы скажете Министерству о сумке за 14 галлеонов?',
    'Как вы объясните пятно от эльфийского латте на мантии?',
  ],
  [
    'Каков план, если квиддич запретят за чересчур дорогую форму?',
    'Правда ли, что ваши носки стоят дороже вашей совы?',
    'Что вы надеваете на отчётную встречу с Салазаром Слизерином?',
  ],
  [
    'Почему на вашей мантии открыто торчит бирка с ценой?',
    'Что бы вы купили на 14 галлеонов с распродажи в Косом переулке?',
    'Метла или сумка: что дороже и почему никто не спорит?',
  ],
  [
    'Как вы объясните Министерству, почему ваш портрет в золотой раме?',
    'Правда ли, что Волан-де-Морт боится вашего капюшона?',
    'Сколько раз вы переодевались перед одним экзаменом?',
  ],
  [
    'Почему ваш патронус выглядит как логотип Balenciaga?',
    'Что скажет мадам Хуч, если увидит вас на золотой метле?',
    'Какой тренд Запретного леса вы бы запретили первым делом?',
  ],
];

function pickQuestionFallbacks() {
  return FALLBACK_QUESTION_SETS[Math.floor(Math.random() * FALLBACK_QUESTION_SETS.length)];
}

function cleanQuestionLine(line) {
  return String(line || '')
    .replace(/^\s*[-*•]+\s*/, '')
    .replace(/^\s*\d+[).:-]\s*/, '')
    .replace(/^["«»]+|["«»]+$/g, '')
    .replace(/\*+/g, '')
    .replace(/\?\s*\?+/g, '?')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseQuestions(raw) {
  const text = String(raw || '').replace(/\r/g, '').trim();
  const fromLines = text
    .split(/\n+/)
    .map(cleanQuestionLine)
    .filter((l) => l.length > 8 && l.length < 200);

  let candidates = fromLines;
  if (fromLines.length < 3) {
    candidates = text
      .split(/(?<=[?？])\s+/)
      .map(cleanQuestionLine)
      .filter((l) => l.length > 8);
  }

  const uniq = [];
  for (const line of candidates) {
    let q = line;
    if (q.length > 180) q = `${q.slice(0, 177)}…`;
    if (!uniq.some((u) => u.toLowerCase() === q.toLowerCase())) uniq.push(q);
    if (uniq.length >= 3) break;
  }
  return uniq;
}

async function generateReporterQuestions() {
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          'Ты абсурдный модный репортёр в мире Гарри Поттера × Balenciaga. Пиши только вопросы, без пояснений.',
      },
      {
        role: 'user',
        content: `Напиши ровно 3 коротких абсурдных вопроса на русском.
Правила: один вопрос на строку, каждый заканчивается «?», без кавычек и markdown.
1.
2.
3.`,
      },
    ],
    { temperature: 0.95, max_tokens: 220 }
  );
  console.log('[AI reporter] raw:', raw);
  const parsed = parseQuestions(raw);
  if (!parsed.length) {
    throw new Error('AI reporter returned no parseable questions');
  }
  const fallbacks = pickQuestionFallbacks();
  let j = 0;
  while (parsed.length < 3 && j < fallbacks.length) {
    const q = fallbacks[j++];
    if (!parsed.some((x) => x.toLowerCase() === q.toLowerCase())) parsed.push(q);
  }
  while (parsed.length < 3) parsed.push(`Вопрос ${parsed.length + 1} уточняется…`);
  return parsed.slice(0, 3);
}

async function ping() {
  if (!isConfigured()) {
    return { ok: false, reason: 'not configured' };
  }
  const started = Date.now();
  try {
    const sample = await chat([{ role: 'user', content: 'Ответь одним словом: ок' }], {
      temperature: 0,
      max_tokens: 8,
    });
    return { ok: true, ms: Date.now() - started, sample: sample.slice(0, 80) };
  } catch (err) {
    return { ok: false, ms: Date.now() - started, reason: err.message };
  }
}

module.exports = {
  judgeEntries,
  judgeLie,
  judgeBrandVibe,
  generateReporterQuestions,
  isConfigured,
  ping,
  FALLBACK_QUESTION_SETS,
  DEFAULT_BASE,
  DEFAULT_MODEL,
  CHAT_URL,
};
