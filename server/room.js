const fs = require('fs');
const path = require('path');

const CHAR_DIR = path.join(__dirname, '..', 'characters');
const BGM_DIR = path.join(__dirname, '..', 'BGM');
const BG_DIR = path.join(__dirname, '..', 'BG');
const VIDEO_DIR = path.join(__dirname, '..', 'video');
const TUTORIAL_DIR = path.join(__dirname, '..', 'tutorials');
const SFX_DIR = path.join(__dirname, '..', 'SFX');
const DATA_DIR = path.join(__dirname, '..', 'data');

function listFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => exts.some((e) => f.toLowerCase().endsWith(e)))
    .map((f) => `/assets/${path.basename(dir)}/${encodeURIComponent(f)}`);
}

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
}

function loadPack(base) {
  return loadJson(base);
}

function code(len = 4) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const GAME_IDS = [
  'luxuryCharms',
  'fashionAgainst',
  'naturalProphecies',
  'brandDivination',
  'designMaker',
  'pressConference',
  'ministryDesign',
  'aiReporter',
  'duelAnswers',
  'percentPoll',
];

const QUI_TYPES = ['luxuryCharms', 'fashionAgainst', 'designMaker', 'ministryDesign', 'aiReporter'];

const NO_JUDGE_GAMES = new Set(['duelAnswers', 'percentPoll']);

const JUDGE_GAMES = new Set(GAME_IDS.filter((id) => !NO_JUDGE_GAMES.has(id)));

const GAME_META = {
  luxuryCharms: { id: 'luxuryCharms', title: 'Люксовые чары', subtitle: 'Quiplash-энергия. Будь безумным. Будь кутюр.' },
  fashionAgainst: { id: 'fashionAgainst', title: 'Мода против тёмных искусств', subtitle: 'Tee K.O., но проклятый.' },
  naturalProphecies: { id: 'naturalProphecies', title: 'Натуральные пророчества', subtitle: 'Ври красиво. Найди правду.' },
  brandDivination: { id: 'brandDivination', title: 'Брендовая дивинация', subtitle: 'Ответь. Угадай. Возвысься.' },
  designMaker: { id: 'designMaker', title: 'Дизайн-мейкер', subtitle: 'Ингредиенты внутрь. Хаос-зелье наружу.' },
  pressConference: { id: 'pressConference', title: 'Пресс-конференция Волан-де-Морта', subtitle: 'Спрашивай абсурдно. Отвечай смертельно серьёзно.' },
  ministryDesign: { id: 'ministryDesign', title: 'Министерство дизайна', subtitle: 'Защити нелепый закон.' },
  aiReporter: { id: 'aiReporter', title: 'Интервью у ИИ-репортёра', subtitle: 'Три вопроса от ИИ. Отвечайте все.' },
  duelAnswers: { id: 'duelAnswers', title: 'Дуэль ответов', subtitle: 'Два ответа на один вопрос. Выбери лучший.' },
  percentPoll: { id: 'percentPoll', title: 'Проценты', subtitle: 'Гугли в голове. Попади в статистику.' },
};

const ANSWER_LOCK_STAGES = new Set(['answer', 'ask', 'lie', 'reading', 'percent']);

const AI_REPORTER_FALLBACK_SETS = [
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

function pickReporterFallbacks() {
  return pick(AI_REPORTER_FALLBACK_SETS);
}

const AI_JUDGE_FALLBACK_VERDICTS = [
  'ИИ подавился шампанским и ткнул наугад.',
  'ИИ утонул в магическом интернете и махнул палочкой наугад.',
  'ИИ замечтался о распродаже и выбрал наобум.',
  'ИИ перегрелся от ваших ответов и ткнул наугад.',
  'ИИ выронил хрустальный шар и выбрал наугад.',
];

const WIN_POINTS = 1000;
const FAV_POINTS = 250;
const DUEL_POINTS = 600;
const DUEL_ROUNDS = 3;
const PERCENT_ROUNDS_TARGET = 3;

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function percentPoints(diff) {
  return Math.max(50, Math.round(1000 - diff * 12));
}

function pickTutorial(gameId) {
  if (!fs.existsSync(TUTORIAL_DIR)) return null;
  const files = fs
    .readdirSync(TUTORIAL_DIR)
    .filter((f) => ['.mp4', '.webm', '.mov', '.ogg'].some((e) => f.toLowerCase().endsWith(e)));
  if (!files.length) return null;

  const lower = files.map((f) => ({ f, l: f.toLowerCase() }));
  const byGame = lower.find(
    (x) => x.l.startsWith(gameId.toLowerCase()) && !x.l.startsWith('test_tutorial')
  );
  if (byGame) return `/assets/tutorials/${encodeURIComponent(byGame.f)}`;

  const test = lower.find((x) => x.l.startsWith('test_tutorial'));
  if (test) return `/assets/tutorials/${encodeURIComponent(test.f)}`;

  return `/assets/tutorials/${encodeURIComponent(pick(files))}`;
}

class Room {
  constructor(roomCode, hostSocketId) {
    this.code = roomCode;
    this.hostSocketId = hostSocketId;
    this.players = new Map();
    this.phase = 'lobby';
    this.lang = 'ru';
    this.currentRound = 0;
    this.playedGames = [];
    this.remainingGames = shuffle([...GAME_IDS]);
    this.currentGame = null;
    this.judgeId = null;
    this.roundData = null;
    this.judgedPlayerIds = new Set();
    this.aiJudgeRound = null;
    this.aiJudgeRounds = new Set();
    // off | rare | half | often | always — only used when AI is configured in config.json
    this.aiJudgeFreq = 'often';
    this.textTutorial = false;
    // All-rounds mode: judge-based games repeat sub-rounds so everyone judges once.
    this.multiJudgeRounds = false;
    this.gameMulti = false;
    this.judgeQueue = [];
    this.multiRoundTotal = 0;
    this.subRoundsDone = 0;
    this.currentSubRound = 0;
    this._aiBusy = false;
    this._aiGenBusy = false;
    // Composed list of mini-games to play (order matters). Defaults to all.
    this.gameSelection = [...GAME_IDS];
    this.roundCount = this.gameSelection.length;
    this.timerAnswer = 60;
    this.timerVote = 45;
    this.timerReveal = 12;
    this.gamePaused = false;
    this.bgm = pick(listFiles(BGM_DIR, ['.webm', '.mp3', '.ogg', '.wav', '.m4a', '.opus']));
    this.allBgm = listFiles(BGM_DIR, ['.webm', '.mp3', '.ogg', '.wav', '.m4a', '.opus']);
    this.backgrounds = listFiles(BG_DIR, ['.png', '.jpg', '.jpeg', '.webp']);
    this.background = this.backgrounds.length ? pick(this.backgrounds) : null;
    this.videos = listFiles(VIDEO_DIR, ['.mp4', '.webm', '.mov', '.ogg', '.m4v']);
    this.backgroundVideo = this.videos.length ? pick(this.videos) : null;
    this.characters = listFiles(CHAR_DIR, ['.png', '.jpg', '.jpeg', '.webp']);
    this.usedCharacters = new Set();
    this.loadContent();
    this.chat = [];
  }

  loadContent() {
    this.prompts = loadPack('prompts.json');
    this.fibbage = loadPack('fibbage.json');
    this.brands = loadPack('brands.json');
    this.extraGames = loadPack('extraGames.json');
    this.tutorialTexts = loadPack('tutorials.json');
    this.duel = loadPack('duel.json');
    this.percent = loadPack('percent.json');
  }

  setTimers({ answer, vote, reveal } = {}) {
    if (this.phase !== 'lobby') return { error: 'Too late.' };
    if (answer != null) this.timerAnswer = clamp(Number(answer) || 60, 15, 180);
    if (vote != null) this.timerVote = clamp(Number(vote) || 45, 15, 180);
    if (reveal != null) this.timerReveal = clamp(Number(reveal) || 12, 5, 60);
    return { ok: true };
  }

  setBgm(url) {
    if (!url || !this.allBgm.includes(url)) return { error: 'Invalid BGM.' };
    this.bgm = url;
    return { ok: true };
  }

  pauseBgm() {
    this._bgmPaused = true;
    return { ok: true };
  }

  resumeBgm() {
    this._bgmPaused = false;
    return { ok: true };
  }

  togglePause() {
    if (this.phase !== 'minigame' || !this.roundData) return { error: 'Нечего ставить на паузу.' };
    this.gamePaused = !this.gamePaused;
    return { ok: true, paused: this.gamePaused };
  }

  setAiJudgeFreq(freq) {
    if (this.phase !== 'lobby') return { error: 'Too late.' };
    const allowed = ['off', 'rare', 'half', 'often', 'always'];
    this.aiJudgeFreq = allowed.includes(freq) ? freq : 'off';
    return { ok: true };
  }

  setTextTutorial(enabled) {
    if (this.phase !== 'lobby') return { error: 'Too late.' };
    this.textTutorial = Boolean(enabled);
    return { ok: true };
  }

  setGameSelection(ids) {
    if (this.phase !== 'lobby') return { error: 'Too late.' };
    if (!Array.isArray(ids) || !ids.length) return { error: 'Выбери хотя бы одну мини-игру.' };
    const clean = [...new Set(ids.map((id) => String(id)).filter((id) => GAME_IDS.includes(id)))];
    if (!clean.length) return { error: 'Выбери хотя бы одну мини-игру.' };
    this.gameSelection = clean;
    this.roundCount = clean.length;
    return { ok: true };
  }

  setMultiJudgeRounds(enabled) {
    if (this.phase !== 'lobby') return { error: 'Too late.' };
    this.multiJudgeRounds = Boolean(enabled);
    return { ok: true };
  }

  aiAvailable() {
    try {
      return require('./aiJudge').isConfigured();
    } catch {
      return false;
    }
  }

  planAiJudgeRounds() {
    this.aiJudgeRounds = new Set();
    if (!this.aiAvailable() || this.aiJudgeFreq === 'off') return;

    const n = this.roundCount;
    let count = 0;
    if (this.aiJudgeFreq === 'rare') count = Math.max(1, Math.round(n * 0.25));
    else if (this.aiJudgeFreq === 'half') count = Math.max(1, Math.round(n * 0.5));
    else if (this.aiJudgeFreq === 'often') count = Math.max(1, Math.round(n * 0.75));
    else if (this.aiJudgeFreq === 'always') count = n;

    count = Math.min(n, count);
    const rounds = shuffle([...Array(n)].map((_, i) => i + 1)).slice(0, count);
    this.aiJudgeRounds = new Set(rounds);
  }

  addPlayer(socketId, nickname) {
    if (this.players.size >= 8) return { error: 'Комната полная (макс. 8).' };
    if (this.phase !== 'lobby') return { error: 'Игра уже началась. Переподключись тем же ником.' };
    const nick = String(nickname || '').trim().slice(0, 16);
    if (!nick) return { error: 'Введи никнейм.' };
    for (const p of this.players.values()) {
      if (p.nickname.toLowerCase() === nick.toLowerCase()) {
        return { error: 'Никнейм занят.' };
      }
    }

    const available = this.characters.filter((c) => !this.usedCharacters.has(c));
    const pool = available.length ? available : this.characters;
    const character = pick(pool);
    this.usedCharacters.add(character);

    const player = {
      id: socketId,
      nickname: nick,
      character,
      score: 0,
      favouritesReceived: 0,
      connected: true,
    };
    this.players.set(socketId, player);
    return { player };
  }

  addMocks(count = 3) {
    if (this.phase !== 'lobby') return { error: 'Только в лобби.' };
    const remaining = 8 - this.players.size;
    const toAdd = Math.max(1, Math.min(count, remaining));
    if (toAdd <= 0) return { error: 'Нет места.' };
    const MOCK_NAMES = ['Моксана', 'Ботilda', 'Драко Мокс', 'Гриффинбот', 'Лунатик', 'Безбашенный', 'Тёмный Клоун', 'Золотой Ребёнок'];
    const usedNames = new Set([...this.players.values()].map((p) => p.nickname.toLowerCase()));
    const availNames = MOCK_NAMES.filter((n) => !usedNames.has(n.toLowerCase()));
    const added = [];
    for (let i = 0; i < toAdd; i++) {
      const nickname = availNames[i] || `Мок #${this.players.size + 1}`;
      const id = `mock_${Date.now()}_${i}`;
      const available = this.characters.filter((c) => !this.usedCharacters.has(c));
      const pool = available.length ? available : this.characters;
      const character = pool.length ? pick(pool) : null;
      if (character) this.usedCharacters.add(character);
      const player = { id, nickname, character, score: 0, favouritesReceived: 0, connected: true };
      this.players.set(id, player);
      added.push(player);
    }
    return { ok: true, added };
  }

  removeMocks() {
    if (this.phase !== 'lobby') return { error: 'Только в лобби.' };
    let removed = 0;
    for (const [id, p] of this.players) {
      if (id.startsWith('mock_')) {
        if (p.character) this.usedCharacters.delete(p.character);
        this.players.delete(id);
        removed++;
      }
    }
    return { ok: true, removed };
  }

  removePlayer(socketId) {
    const p = this.players.get(socketId);
    if (!p) return;
    if (this.phase === 'lobby') {
      this.usedCharacters.delete(p.character);
      this.players.delete(socketId);
    } else {
      p.connected = false;
    }
  }

  findPlayerByNickname(nickname) {
    const nick = String(nickname || '').trim().toLowerCase();
    if (!nick) return null;
    for (const p of this.players.values()) {
      if (p.nickname.toLowerCase() === nick) return p;
    }
    return null;
  }

  reconnectByNickname(socketId, nickname) {
    if (this.phase === 'lobby') {
      return { error: 'Игра ещё не началась — просто войди.' };
    }
    const nick = String(nickname || '').trim().slice(0, 16);
    if (!nick) return { error: 'Введи никнейм.' };
    const existing = this.findPlayerByNickname(nick);
    if (!existing) return { error: 'Игрок с таким ником не найден в этой комнате.' };
    if (existing.connected && existing.id !== socketId) {
      return { error: 'Этот ник уже подключён.' };
    }
    const player = this.reconnectPlayer(existing.id, socketId);
    if (!player) return { error: 'Не удалось переподключиться.' };
    return { player };
  }

  reconnectPlayer(oldId, newSocketId) {
    const p = this.players.get(oldId);
    if (!p) return null;
    this.players.delete(oldId);
    p.id = newSocketId;
    p.connected = true;
    this.players.set(newSocketId, p);
    if (this.judgeId === oldId) this.judgeId = newSocketId;
    if (this.judgedPlayerIds.has(oldId)) {
      this.judgedPlayerIds.delete(oldId);
      this.judgedPlayerIds.add(newSocketId);
    }
    this.remapRoundIds(oldId, newSocketId);
    return p;
  }

  remapRoundIds(oldId, newId) {
    const rd = this.roundData;
    if (!rd) return;
    const remapMap = (obj) => {
      if (!obj || typeof obj !== 'object' || !Object.prototype.hasOwnProperty.call(obj, oldId)) return;
      obj[newId] = obj[oldId];
      delete obj[oldId];
    };
    if (rd.answers) {
      remapMap(rd.answers);
      for (const key of Object.keys(rd.answers)) {
        const a = rd.answers[key];
        if (a.favourites) a.favourites = a.favourites.map((id) => (id === oldId ? newId : id));
      }
    }
    if (rd.lies) remapMap(rd.lies);
    if (rd.guesses) remapMap(rd.guesses);
    if (rd.brandAssignments) remapMap(rd.brandAssignments);
    if (rd.brandAnswers) remapMap(rd.brandAnswers);
    if (rd.brandGuesses) {
      remapMap(rd.brandGuesses);
      for (const key of Object.keys(rd.brandGuesses)) {
        const g = rd.brandGuesses[key];
        if (g && typeof g === 'object' && g[oldId] !== undefined) {
          g[newId] = g[oldId];
          delete g[oldId];
        }
      }
    }
    if (rd.questions) {
      remapMap(rd.questions);
      for (const key of Object.keys(rd.questions)) {
        const q = rd.questions[key];
        if (q.favourites) q.favourites = q.favourites.map((id) => (id === oldId ? newId : id));
      }
    }
    if (rd.darkAnswers) remapMap(rd.darkAnswers);
    if (rd.darkLordId === oldId) rd.darkLordId = newId;
    if (rd.winnerId === oldId) rd.winnerId = newId;
    if (rd.duelVotes) remapMap(rd.duelVotes);
    if (Array.isArray(rd.duels)) {
      for (const d of rd.duels) {
        if (d.aId === oldId) d.aId = newId;
        if (d.bId === oldId) d.bId = newId;
        if (d.winnerId === oldId) d.winnerId = newId;
        d.votesA = (d.votesA || []).map((id) => (id === oldId ? newId : id));
        d.votesB = (d.votesB || []).map((id) => (id === oldId ? newId : id));
      }
    }
    if (rd.percentGuesses) remapMap(rd.percentGuesses);
    if (Array.isArray(rd.winners)) rd.winners = rd.winners.map((id) => (id === oldId ? newId : id));
    if (rd.lastDuelResult) {
      const l = rd.lastDuelResult;
      if (l.aId === oldId) l.aId = newId;
      if (l.bId === oldId) l.bId = newId;
      if (l.winnerId === oldId) l.winnerId = newId;
    }
    if (Array.isArray(rd.shuffledOptions)) {
      for (const o of rd.shuffledOptions) {
        if (o.id === oldId) o.id = newId;
        if (o.authorId === oldId) o.authorId = newId;
      }
    }
  }

  activePlayers() {
    return [...this.players.values()].filter((p) => p.connected);
  }

  publicPlayers() {
    return [...this.players.values()].map((p) => ({
      id: p.id,
      nickname: p.nickname,
      character: p.character,
      score: p.score,
      favouritesReceived: p.favouritesReceived,
      connected: p.connected,
    }));
  }

  publicState(forPlayerId = null) {
    const base = {
      code: this.code,
      phase: this.phase,
      lang: this.lang,
      roundCount: this.roundCount,
      currentRound: this.currentRound,
      currentGame: this.currentGame,
      judgeId: this.judgeId,
      aiJudge: this.judgeId === 'AI',
      aiAvailable: this.aiAvailable(),
      aiJudgeFreq: this.aiAvailable() ? this.aiJudgeFreq : 'off',
      textTutorial: this.textTutorial,
      multiJudgeRounds: this.multiJudgeRounds,
      gameSelection: [...this.gameSelection],
      gameCatalog: [...GAME_IDS],
      players: this.publicPlayers(),
      bgm: this.bgm,
      allBgm: this.allBgm || [],
      background: this.background,
      backgroundVideo: this.backgroundVideo,
      minPlayers: 2,
      maxPlayers: 8,
      maxRounds: GAME_IDS.length,
      playedGames: this.playedGames,
      paused: this.gamePaused,
      timers: {
        answer: this.timerAnswer,
        vote: this.timerVote,
        reveal: this.timerReveal,
      },
    };

    if (!this.roundData) return base;

    const rd = this.roundData;
    const publicRound = {
      type: rd.type,
      prompt: rd.prompt,
      title: rd.title,
      subtitle: rd.subtitle,
      stage: rd.stage,
      timeLeft: rd.timeLeft,
      tutorialUrl: rd.tutorialUrl || null,
      tutorialText: rd.tutorialText || null,
      aiVerdict: rd.aiVerdict || null,
      aiPending: Boolean(rd.aiPending),
      answersOpen: rd.answersOpen !== false,
      questions: rd.type === 'aiReporter' ? (rd.questionList || null) : undefined,
      recitalIndex: rd.recitalIndex,
      recitalTotal: rd.recitalQueue?.length || 0,
      recitalEntry: rd.stage === 'recital' && rd.recitalQueue
        ? rd.recitalQueue[rd.recitalIndex || 0] || null
        : null,
      leaderboard: rd.leaderboard || null,
      nextGameId: rd.nextGameId || null,
      nextGameTitle: rd.nextGameTitle || null,
      selectorOptions: rd.selectorOptions || null,
      subRound: rd.subRound || null,
      subRoundsTotal: rd.subRoundsTotal || null,
    };

    if (QUI_TYPES.includes(rd.type)) {
      publicRound.submittedCount = Object.keys(rd.answers || {}).length;
      publicRound.needed = this.answerNeeded();
      publicRound.ingredients = rd.ingredients || null;
      if (rd.type === 'aiReporter') {
        publicRound.questions = rd.questionList || [];
      }
  // Keep full entry list off phones until voting — recital is TV-only
  if (rd.stage === 'vote' || rd.stage === 'reveal' || rd.stage === 'scoreboard') {
        publicRound.entries = Object.entries(rd.answers || {}).map(([pid, a]) => ({
          id: pid,
          text: a.text,
          drawing: a.drawing || null,
          favCount: (a.favourites || []).length,
          isWinner: rd.winnerId === pid,
          author: rd.stage === 'reveal' || rd.stage === 'scoreboard'
            ? this.players.get(pid)?.nickname
            : null,
        }));
        publicRound.winnerId = rd.winnerId || null;
      }
      if (forPlayerId && rd.answers?.[forPlayerId]) {
        publicRound.myAnswer = rd.answers[forPlayerId].text;
        publicRound.mySubmitted = true;
        if (rd.type === 'aiReporter') {
          publicRound.myAnswers = rd.answers[forPlayerId].parts || null;
        }
      }
    }

    if (rd.type === 'pressConference') {
      publicRound.darkLordId = rd.darkLordId;
      publicRound.darkLordName = this.players.get(rd.darkLordId)?.nickname || null;
      publicRound.submittedCount = Object.keys(rd.questions || {}).length;
      publicRound.needed = this.pressAskNeeded();
      publicRound.answeredCount = Object.keys(rd.darkAnswers || {}).length;
      publicRound.answerNeeded = Object.keys(rd.questions || {}).length;
      if (rd.stage === 'answer' || rd.stage === 'vote' || rd.stage === 'reveal' || rd.stage === 'recital' || rd.stage === 'scoreboard' || rd.stage === 'awaitJudge') {
        publicRound.questions = Object.entries(rd.questions || {}).map(([qid, q]) => ({
          id: qid,
          text: q.text,
          asker: rd.stage === 'reveal' || rd.stage === 'scoreboard' ? this.players.get(qid)?.nickname : null,
          // Keep Dark Lord answers secret until recital / vote
          answer: (rd.stage === 'answer' || rd.stage === 'awaitJudge')
            ? null
            : (rd.darkAnswers?.[qid] || null),
          favCount: (q.favourites || []).length,
          isWinner: rd.winnerId === qid,
        }));
      }
      if (rd.stage === 'vote' || rd.stage === 'reveal' || rd.stage === 'scoreboard') {
        publicRound.entries = Object.entries(rd.questions || {}).map(([qid, q]) => ({
          id: qid,
          text: `${q.text}\n— ${rd.darkAnswers?.[qid] || '…'}`,
          question: q.text,
          answer: rd.darkAnswers?.[qid] || '',
          drawing: null,
          favCount: (q.favourites || []).length,
          isWinner: rd.winnerId === qid,
          author: rd.stage === 'reveal' || rd.stage === 'scoreboard'
            ? this.players.get(qid)?.nickname
            : null,
        }));
        publicRound.winnerId = rd.winnerId || null;
      }
      if (forPlayerId) {
        publicRound.youAreDarkLord = forPlayerId === rd.darkLordId;
        publicRound.myQuestion = rd.questions?.[forPlayerId]?.text || null;
        if (forPlayerId === rd.darkLordId) {
          publicRound.myDarkAnswers = rd.darkAnswers;
        }
      }
    }

    if (rd.type === 'naturalProphecies') {
      publicRound.submittedCount = Object.keys(rd.lies || {}).length;
      publicRound.needed = this.lieNeeded();
      publicRound.winnerId = rd.winnerId || null;
      publicRound.judgeDone = Boolean(rd.judgeDone);
      if (rd.stage === 'guess' || rd.stage === 'reveal') {
        publicRound.options = (rd.shuffledOptions || []).map((o) => ({ id: o.id, text: o.text }));
        if (rd.stage === 'reveal') {
          publicRound.truthId = 'truth';
          publicRound.results = this.fibbageReveal();
        }
      }
      if (forPlayerId) {
        publicRound.myLie = rd.lies?.[forPlayerId] || null;
        publicRound.myGuess = rd.guesses?.[forPlayerId] || null;
      }
    }

    if (rd.type === 'brandDivination') {
      publicRound.submittedCount = Object.keys(rd.brandAnswers || {}).length;
      publicRound.needed = this.brandAnswerNeeded();
      publicRound.guessSubmitted = Object.keys(rd.brandGuesses || {}).length;
      publicRound.guessNeeded = this.brandGuessNeeded();
      publicRound.winnerId = rd.winnerId || null;
      publicRound.judgeDone = Boolean(rd.judgeDone);
      if (rd.stage === 'guess' || rd.stage === 'reveal') {
        publicRound.publicAnswers = Object.entries(rd.brandAnswers || {}).map(([pid, ans]) => {
          const brand = this.brands.brands.find((b) => b.id === rd.brandAssignments?.[pid]);
          return {
            playerId: pid,
            nickname: this.players.get(pid)?.nickname,
            answers: ans.answers,
            qa: (brand?.questions || []).map((q, i) => ({
              q: q.q,
              a: Boolean(ans.answers[i]),
            })),
            character: this.players.get(pid)?.character,
          };
        });
        publicRound.brandOptions = (rd.brandOptions || []).map((b) => ({ id: b.id, name: b.name }));
      }
      if (rd.stage === 'reveal') {
        publicRound.assignments = Object.entries(rd.brandAssignments || {}).map(([pid, brandId]) => ({
          playerId: pid,
          nickname: this.players.get(pid)?.nickname,
          brand: this.brands.brands.find((b) => b.id === brandId)?.name,
          character: this.players.get(pid)?.character,
        }));
        publicRound.guessResults = this.brandReveal();
      }
      if (forPlayerId && rd.brandAssignments?.[forPlayerId]) {
        const brand = this.brands.brands.find((b) => b.id === rd.brandAssignments[forPlayerId]);
        if (brand) {
          publicRound.myBrand = {
            id: brand.id,
            name: brand.name,
            questions: brand.questions.map((q) => q.q),
          };
          publicRound.myBrandAnswers = rd.brandAnswers?.[forPlayerId] || null;
          publicRound.myBrandGuesses = rd.brandGuesses?.[forPlayerId] || null;
        }
      }
    }

    if (rd.type === 'duelAnswers') {
      const duel = rd.duels ? rd.duels[rd.duelIndex] : null;
      publicRound.duelIndex = rd.duelIndex;
      publicRound.duelTotal = rd.duels?.length || 0;
      if (duel) {
        publicRound.duel = {
          id: duel.id,
          q: duel.q,
          aId: duel.aId,
          bId: duel.bId,
          aName: this.players.get(duel.aId)?.nickname,
          bName: this.players.get(duel.bId)?.nickname,
          aText: duel.aText || null,
          bText: duel.bText || null,
          aFav: Object.values(rd.duelVotes || {}).filter((v) => v === duel.aId).length,
          bFav: Object.values(rd.duelVotes || {}).filter((v) => v === duel.bId).length,
          winnerId: duel.winnerId || null,
          tied: Boolean(duel.tied),
        };
        publicRound.submittedCount = duel.aText && duel.bText ? 2 : 0;
        publicRound.needed = 2;
        publicRound.voteCount = Object.keys(rd.duelVotes || {}).filter(
          (id) => id && (rd.duelVotes[id] === duel.aId || rd.duelVotes[id] === duel.bId)
        ).length;
      }
      if (forPlayerId && duel && (duel.aId === forPlayerId || duel.bId === forPlayerId)) {
        publicRound.myDuelRole = duel.aId === forPlayerId ? 'a' : 'b';
        publicRound.myDuelText = duel.aId === forPlayerId ? duel.aText : duel.bText;
        publicRound.myDuelSubmitted = Boolean(
          duel.aId === forPlayerId ? duel.aText : duel.bText
        );
        publicRound.myDuelVote = rd.duelVotes?.[forPlayerId] || null;
      }
      if (rd.stage === 'scoreboard' || rd.stage === 'reveal') {
        publicRound.lastDuel = rd.lastDuelResult || null;
      }
    }

    if (rd.type === 'percentPoll') {
      const q = rd.questions ? rd.questions[rd.percentIndex] : null;
      publicRound.percentIndex = rd.percentIndex;
      publicRound.percentTotal = rd.questions?.length || 0;
      if (q) {
        publicRound.percentQ = q.q;
        publicRound.percentAnswer = rd.stage === 'percentresult' ? q.answer : null;
      }
      publicRound.submittedCount = Object.keys(rd.percentGuesses || {}).length;
      publicRound.needed = this.percentNeeded();
      publicRound.percentResults = rd.stage === 'percentresult' ? this.percentResultList() : null;
      publicRound.percentWinners = rd.winners || [];
      if (forPlayerId) {
        publicRound.myPercentGuess = rd.percentGuesses?.[forPlayerId] ?? null;
      }
    }

    base.round = publicRound;
    if (forPlayerId) {
      base.youAreJudge = this.judgeId === forPlayerId;
      base.youAreDarkLord = this.roundData?.darkLordId === forPlayerId;
      base.me = this.players.get(forPlayerId)
        ? {
            id: forPlayerId,
            nickname: this.players.get(forPlayerId).nickname,
            character: this.players.get(forPlayerId).character,
            score: this.players.get(forPlayerId).score,
          }
        : null;
    }
    return base;
  }

  answerNeeded() {
    return this.activePlayers().filter((p) => p.id !== this.judgeId).length;
  }

  pressAskNeeded() {
    const rd = this.roundData;
    return this.activePlayers().filter((p) => p.id !== rd?.darkLordId).length;
  }

  lieNeeded() {
    return this.activePlayers().filter((p) => p.id !== this.judgeId).length;
  }

  brandAnswerNeeded() {
    return this.activePlayers().length;
  }

  brandGuessNeeded() {
    return this.activePlayers().length;
  }

  duelAnswersNeeded() {
    const rd = this.roundData;
    const duel = rd?.duels?.[rd.duelIndex];
    if (!duel) return 2;
    return (duel.aText ? 0 : 1) + (duel.bText ? 0 : 1);
  }

  percentNeeded() {
    return this.activePlayers().length;
  }

  percentResultList() {
    const rd = this.roundData;
    const q = rd.questions?.[rd.percentIndex];
    if (!q) return [];
    return this.activePlayers()
      .map((p) => {
        const guess = rd.percentGuesses?.[p.id];
        const diff = guess == null ? null : Math.abs(guess - q.answer);
        return {
          playerId: p.id,
          nickname: p.nickname,
          character: p.character,
          guess: guess == null ? null : Math.round(guess),
          diff: diff == null ? null : diff,
          points: diff == null ? 0 : percentPoints(diff),
        };
      })
      .sort((a, b) => (a.diff ?? 999) - (b.diff ?? 999));
  }

  startGame() {
    if (this.phase !== 'lobby') return { error: 'Уже началось.' };
    if (this.activePlayers().length < 2) {
      return { error: 'Нужно минимум 2 игрока.' };
    }
    this.currentRound = 0;
    this.playedGames = [];
    this.remainingGames = shuffle([...this.gameSelection]);
    this.judgedPlayerIds = new Set();
    this.gameMulti = false;
    this.judgeQueue = [];
    this.multiRoundTotal = 0;
    this.subRoundsDone = 0;
    this.currentSubRound = 0;
    this.planAiJudgeRounds();
    this.beginNextRound();
    return { ok: true };
  }

  buildJudgeQueue() {
    const humans = this.activePlayers().filter((p) => !p.id.startsWith('mock_'));
    const base = humans.length ? humans : this.activePlayers();
    this.judgeQueue = shuffle(base.map((p) => p.id));
  }

  nextMultiJudge() {
    const id = this.judgeQueue.shift();
    if (id) return id;
    this.buildJudgeQueue();
    return this.judgeQueue.shift() || null;
  }

  beginNextRound() {
    if (this.currentRound >= this.roundCount || this.remainingGames.length === 0) {
      this.phase = 'finale';
      this.currentGame = null;
      this.roundData = null;
      this.judgeId = null;
      return;
    }

    this.currentRound += 1;
    if (this.backgrounds.length) this.background = pick(this.backgrounds);

    const gameId = this.remainingGames.shift();
    this.playedGames.push(gameId);
    this.currentGame = { ...GAME_META[gameId] };

    this.gameMulti = this.multiJudgeRounds && JUDGE_GAMES.has(gameId);
    this.multiRoundTotal = 0;
    this.subRoundsDone = 0;
    this.currentSubRound = 0;
    if (this.gameMulti) {
      this.multiRoundTotal = this.activePlayers().length;
      this.buildJudgeQueue();
    }

    if (NO_JUDGE_GAMES.has(gameId)) {
      this.judgeId = null;
    } else {
      this.pickJudge();
    }

    this.setupGame(gameId);
    this.patchSubRoundMeta();

    this.phase = 'minigame';
  }

  setupGame(gameId) {
    if (gameId === 'luxuryCharms') this.setupLuxuryCharms();
    else if (gameId === 'fashionAgainst') this.setupFashionAgainst();
    else if (gameId === 'naturalProphecies') this.setupNaturalProphecies();
    else if (gameId === 'brandDivination') this.setupBrandDivination();
    else if (gameId === 'designMaker') this.setupDesignMaker();
    else if (gameId === 'pressConference') this.setupPressConference();
    else if (gameId === 'ministryDesign') this.setupMinistryDesign();
    else if (gameId === 'aiReporter') this.setupAiReporter();
    else if (gameId === 'duelAnswers') this.setupDuelAnswers();
    else if (gameId === 'percentPoll') this.setupPercentPoll();
  }

  patchSubRoundMeta() {
    const rd = this.roundData;
    if (!rd) return;
    if (this.gameMulti) {
      this.currentSubRound = Math.max(1, this.currentSubRound);
      rd.subRound = this.currentSubRound;
      rd.subRoundsTotal = Math.max(1, this.multiRoundTotal);
    } else {
      rd.subRound = null;
      rd.subRoundsTotal = null;
    }
  }

  beginSubRound() {
    if (!this.gameMulti || !this.currentGame) return;
    if (this.subRoundsDone >= this.multiRoundTotal) {
      this.enterSelectorOrFinale();
      return;
    }
    this.subRoundsDone += 1;
    this.currentSubRound += 1;
    this.pickJudge();
    this.setupGame(this.currentGame.id);
    this.patchSubRoundMeta();
    this.enterPlayStage();
    this.phase = 'minigame';
  }

  multiContinue() {
    return Boolean(
      this.gameMulti &&
        this.currentGame &&
        JUDGE_GAMES.has(this.currentGame.id) &&
        this.subRoundsDone < this.multiRoundTotal - 1
    );
  }

  advanceFromReveal() {
    const rd = this.roundData;
    if (!rd) return { error: 'No round.' };
    if (rd.type === 'duelAnswers') {
      if (rd.duelIndex + 1 < (rd.duels || []).length) {
        this.startDuel(rd.duelIndex + 1);
        return { ok: true };
      }
    }
    if (rd.type === 'percentPoll') {
      if (rd.percentIndex + 1 < (rd.questions || []).length) {
        this.startPercent(rd.percentIndex + 1);
        return { ok: true };
      }
    }
    this.enterScoreboard();
    return { ok: true };
  }

  pickJudge() {
    if (this.currentGame && NO_JUDGE_GAMES.has(this.currentGame.id)) {
      this.judgeId = null;
      return;
    }
    if (this.gameMulti) {
      this.judgeId = this.nextMultiJudge() || null;
      return;
    }
    if (this.aiJudgeRounds.has(this.currentRound)) {
      this.judgeId = 'AI';
      return;
    }
    const players = this.activePlayers();
    let pool = players.filter((p) => !this.judgedPlayerIds.has(p.id));
    if (!pool.length) {
      this.judgedPlayerIds = new Set();
      pool = players;
    }
    const chosen = pick(pool);
    this.judgeId = chosen.id;
    this.judgedPlayerIds.add(chosen.id);
  }

  withTutorial(base) {
    const tutorialUrl = pickTutorial(base.type) || '/assets/tutorials/test_tutorial.mp4';
    const tutorialText = this.textTutorial ? (this.tutorialTexts[base.type] || null) : null;
    this.roundData = {
      ...base,
      stage: 'intro',
      tutorialUrl: tutorialText ? null : tutorialUrl,
      tutorialText: tutorialText ? {
        title: tutorialText.title || base.title || '',
        text: tutorialText.text || '',
        hint: tutorialText.hint || '',
        example: tutorialText.example || '',
      } : null,
      pendingStage: base.stage,
      pendingTime: base.timeLeft,
      timeLeft: 30,
      answersOpen: false,
    };
  }

  finishIntro() {
    if (!this.roundData || this.roundData.stage !== 'intro') return { error: 'Not in intro.' };
    this.roundData.stage = 'tutorial';
    this.roundData.timeLeft = 180;
    return { ok: true };
  }

  enterPlayStage(baseOrNull) {
    const rd = baseOrNull || this.roundData;
    if (!rd) return;
    const stage = rd.pendingStage || rd.stage;
    const timeLeft = rd.pendingTime != null ? rd.pendingTime : rd.timeLeft;
    const needsLock = ANSWER_LOCK_STAGES.has(stage);
    this.roundData = {
      ...rd,
      stage,
      timeLeft,
      tutorialUrl: rd.tutorialUrl || null,
      pendingStage: undefined,
      pendingTime: undefined,
      answersOpen: needsLock ? false : true,
    };
  }

  openAnswers() {
    if (!this.roundData) return { error: 'Нет раунда.' };
    if (this.roundData.stage === 'intro' || this.roundData.stage === 'tutorial') {
      return { error: 'Ещё обучение.' };
    }
    if (this.roundData.stage === 'generating') return { error: 'Вопросы ещё генерируются.' };
    this.roundData.answersOpen = true;
    this.roundData.speechActive = false;
    this.roundData.speechStall = 0;
    if (this.roundData.stage === 'reading') {
      this.roundData.stage = 'answer';
      this.roundData.timeLeft = this.timerAnswer;
    }
    this.autoFillMocks();
    return { ok: true };
  }

  autoFillMocks() {
    const rd = this.roundData;
    if (!rd) return;
    const mocks = this.activePlayers().filter((p) => p.id.startsWith('mock_'));
    if (!mocks.length) return;
    const guessWords = ['загадочное', 'тёмное', 'шикарное', 'проклятое', 'вневременное', 'роскошное', 'абсурдное', 'легендарное'];
    for (const m of mocks) {
      if (m.id === rd.darkLordId) continue;
      if (rd.type === 'pressConference' && !rd.questions?.[m.id]) {
        const qPool = ['Почему вы только в чёрном?', 'Ваши планы на хаос?', 'Это точно legal?'];
        if (!rd.questions) rd.questions = {};
        rd.questions[m.id] = { text: pick(qPool), favourites: [] };
      }
      if (rd.type === 'naturalProphecies' && !rd.lies?.[m.id]) {
        if (!rd.lies) rd.lies = {};
        rd.lies[m.id] = pick(guessWords) + ' ' + pick(guessWords);
      }
      if (QUI_TYPES.includes(rd.type) && !rd.answers?.[m.id]) {
        if (!rd.answers) rd.answers = {};
        rd.answers[m.id] = { text: pick(guessWords), drawing: null, favourites: [] };
      }
      if (rd.type === 'aiReporter' && !rd.answers?.[m.id]) {
        if (!rd.answers) rd.answers = {};
        const parts = (rd.questionList || []).map(() => pick(guessWords));
        rd.answers[m.id] = { text: parts.map((a, i) => `В${i + 1}: ${rd.questionList?.[i] || '?'} — ${a}`).join('\n'), parts, drawing: null, favourites: [] };
      }
      if (rd.type === 'brandDivination' && !rd.brandAnswers?.[m.id]) {
        const brandId = rd.brandAssignments?.[m.id];
        if (brandId) {
          const brand = this.brands.brands.find((b) => b.id === brandId);
          if (brand) {
            const answers = brand.questions.map(() => Math.random() > 0.5);
            this.submitBrandAnswers(m.id, answers);
          }
        }
      }
      if (rd.type === 'duelAnswers' && rd.stage === 'answer') {
        const duel = rd.duels?.[rd.duelIndex];
        if (duel) {
          if (duel.aId === m.id && !duel.aText) {
            duel.aText = pick(guessWords) + ' ' + pick(guessWords);
          }
          if (duel.bId === m.id && !duel.bText) {
            duel.bText = pick(guessWords) + ' ' + pick(guessWords);
          }
          if (duel.aText && duel.bText) this.openDuelVote();
        }
      }
      if (rd.type === 'percentPoll' && rd.stage === 'percent' && rd.percentGuesses?.[m.id] == null) {
        rd.percentGuesses[m.id] = Math.round(Math.random() * 100);
      }
    }
    if (
      rd.type === 'pressConference' &&
      rd.stage === 'answer' &&
      rd.darkLordId != null &&
      rd.darkLordId.startsWith('mock_') &&
      Object.keys(rd.darkAnswers || {}).length === 0 &&
      Object.keys(rd.questions || {}).length
    ) {
      const answers = {};
      for (const qid of Object.keys(rd.questions)) answers[qid] = pick(guessWords) + ' ' + pick(guessWords);
      this.submitDarkAnswers(rd.darkLordId, answers);
    }
  }

  finishTutorial() {
    if (!this.roundData || this.roundData.stage !== 'tutorial') return { error: 'Not in tutorial.' };
    this.enterPlayStage();
    return { ok: true };
  }

  buildRecitalQueue() {
    const rd = this.roundData;
    if (!rd) return [];
    if (QUI_TYPES.includes(rd.type)) {
      return Object.entries(rd.answers || {}).map(([pid, a]) => ({
        id: pid,
        text: a.text,
        drawing: a.drawing || null,
        author: this.players.get(pid)?.nickname || '',
      }));
    }
    if (rd.type === 'pressConference') {
      return Object.entries(rd.questions || {}).map(([qid, q]) => ({
        id: qid,
        text: `${q.text}\n— ${rd.darkAnswers?.[qid] || '…'}`,
        question: q.text,
        answer: rd.darkAnswers?.[qid] || '',
        drawing: null,
        author: this.players.get(qid)?.nickname || '',
      }));
    }
    if (rd.type === 'naturalProphecies') {
      return Object.entries(rd.lies || {}).map(([pid, text]) => ({
        id: pid,
        text,
        drawing: null,
        author: this.players.get(pid)?.nickname || '',
      }));
    }
    return [];
  }

  startRecital() {
    const rd = this.roundData;
    if (!rd) return;
    const queue = this.buildRecitalQueue();
    if (!queue.length) {
      this.openVoteAfterRecital();
      return;
    }
    rd.stage = 'recital';
    rd.recitalQueue = queue;
    rd.recitalIndex = 0;
    rd.timeLeft = Math.max(20, queue.length * 12);
    rd.answersOpen = true;
    rd.aiPending = false;
  }

  advanceRecital() {
    const rd = this.roundData;
    if (!rd || rd.stage !== 'recital') return { error: 'Not in recital.' };
    rd.speechActive = false;
    rd.speechStall = 0;
    rd.recitalIndex = (rd.recitalIndex || 0) + 1;
    if (rd.recitalIndex >= (rd.recitalQueue || []).length) {
      this.openVoteAfterRecital();
    } else {
      rd.timeLeft = Math.max(rd.timeLeft || 12, 12);
    }
    return { ok: true };
  }

  openVoteAfterRecital() {
    const rd = this.roundData;
    if (!rd) return;
    // Brief beat: announce "wait for the judge" before voting/judging opens
    rd.stage = 'awaitJudge';
    rd.timeLeft = 14;
    rd.recitalQueue = undefined;
    rd.recitalIndex = undefined;
    rd.aiPending = false;
    if (rd.type === 'pressConference') {
      rd.prompt = 'Чей вопрос + ответ смешнее?';
    } else if (rd.type === 'aiReporter') {
      rd.prompt = 'Чей набор ответов смешнее?';
    }
  }

  finishAwaitJudge() {
    const rd = this.roundData;
    if (!rd || rd.stage !== 'awaitJudge') return { error: 'Not awaiting judge.' };
    rd.stage = 'vote';
    rd.timeLeft = this.timerVote;
    if (this.judgeId === 'AI') rd.aiPending = true;
    return { ok: true };
  }

  enterScoreboard() {
    const rd = this.roundData;
    if (!rd) return;
    rd.stage = 'scoreboard';
    rd.timeLeft = 12;
    rd.leaderboard = [...this.players.values()]
      .sort((a, b) => b.score - a.score)
      .map((p, i) => ({
        place: i + 1,
        id: p.id,
        nickname: p.nickname,
        character: p.character,
        score: p.score,
      }));
  }

  enterSelectorOrFinale() {
    if (this.currentRound >= this.roundCount || this.remainingGames.length === 0) {
      this.phase = 'finale';
      this.currentGame = null;
      this.roundData = null;
      this.judgeId = null;
      return;
    }
    const nextId = this.remainingGames[0];
    const options = this.remainingGames.map((id) => ({
      id,
      title: GAME_META[id]?.title || id,
    }));
    // Pad with played games for a fuller spin
    const filler = this.playedGames
      .map((id) => ({ id, title: GAME_META[id]?.title || id }))
      .filter((o) => !options.some((x) => x.id === o.id));
    const selectorOptions = shuffle([...options, ...filler]).slice(0, Math.max(4, options.length));
    this.roundData = {
      type: 'selector',
      title: 'Следующая игра',
      subtitle: '',
      prompt: 'Выбираем следующую мини-игру…',
      stage: 'selector',
      timeLeft: 7,
      nextGameId: nextId,
      nextGameTitle: GAME_META[nextId]?.title || nextId,
      selectorOptions,
      answersOpen: true,
    };
  }

  finishSelector() {
    if (!this.roundData || this.roundData.stage !== 'selector') return { error: 'Not in selector.' };
    this.beginNextRound();
    return { ok: true };
  }

  setupLuxuryCharms() {
    this.withTutorial({
      type: 'luxuryCharms',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: pick(this.prompts.luxuryCharms),
      stage: 'answer',
      answers: {},
      winnerId: null,
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  setupFashionAgainst() {
    this.withTutorial({
      type: 'fashionAgainst',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: pick(this.prompts.fashionAgainst),
      stage: 'answer',
      answers: {},
      winnerId: null,
      timeLeft: Math.max(this.timerAnswer, Math.round(this.timerAnswer * 1.2)),
      answersOpen: false,
    });
  }

  setupDesignMaker() {
    const ingredients = pick(this.extraGames.designMaker || [['mystery dust', 'ambition', 'lint']]);
    this.withTutorial({
      type: 'designMaker',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      ingredients,
      prompt: `Ингредиенты: ${ingredients.join(' + ')}`,
      stage: 'answer',
      answers: {},
      winnerId: null,
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  setupMinistryDesign() {
    const law = pick(this.extraGames.ministryLaws || ['Запрещено носить хлеб.']);
    this.withTutorial({
      type: 'ministryDesign',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: law,
      stage: 'answer',
      answers: {},
      winnerId: null,
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  setupPressConference() {
    const pool = this.activePlayers().filter((p) => p.id !== this.judgeId);
    const candidates = pool.length ? pool : this.activePlayers();
    const darkLord = pick(candidates);
    this.withTutorial({
      type: 'pressConference',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: `${darkLord.nickname} — Тёмный Лорд. Задайте самый абсурдный вопрос.`,
      stage: 'ask',
      darkLordId: darkLord.id,
      questions: {},
      darkAnswers: {},
      winnerId: null,
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  setupAiReporter() {
    this.withTutorial({
      type: 'aiReporter',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: 'ИИ-репортёр готовит три абсурдных вопроса…',
      stage: 'generating',
      questionList: [],
      answers: {},
      winnerId: null,
      timeLeft: 90,
      answersOpen: false,
      aiGenPending: true,
    });
  }

  setupNaturalProphecies() {
    const item = pick(this.fibbage.prompts);
    this.withTutorial({
      type: 'naturalProphecies',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: item.prompt,
      truth: item.truth,
      stage: 'lie',
      lies: {},
      guesses: {},
      shuffledOptions: [],
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  setupBrandDivination() {
    const brands = shuffle(this.brands.brands);
    const players = this.activePlayers();
    const assignments = {};
    players.forEach((p, i) => {
      assignments[p.id] = brands[i % brands.length].id;
    });
    const usedBrandIds = [...new Set(Object.values(assignments))];
    const brandOptions = shuffle(this.brands.brands.filter((b) => usedBrandIds.includes(b.id)));
    this.withTutorial({
      type: 'brandDivination',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: 'Войди в бренд. Ответь да/нет. Потом угадай остальных.',
      stage: 'answer',
      brandAssignments: assignments,
      brandAnswers: {},
      brandGuesses: {},
      brandOptions,
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  buildDuelRoundPairs() {
    const players = this.activePlayers();
    const ids = shuffle(players.map((p) => p.id));
    const arr = [...ids];
    if (arr.length % 2 === 1) arr.push(null);
    const n = arr.length;
    const rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i];
        const b = arr[n - 1 - i];
        if (a != null && b != null) pairs.push([a, b]);
      }
      rounds.push(pairs);
      const last = arr.pop();
      arr.splice(1, 0, last);
    }
    return rounds;
  }

  duelSubject(aId, bId) {
    const others = this.activePlayers().filter((p) => p.id !== aId && p.id !== bId);
    const pool = others.length ? others : this.activePlayers();
    return pick(pool);
  }

  setupDuelAnswers() {
    const players = this.activePlayers();
    const roundPairs = this.buildDuelRoundPairs();
    const pairCount = Math.min(DUEL_ROUNDS, roundPairs.length);
    const pairs = roundPairs.slice(0, pairCount).flat();
    const prompts = (this.duel.prompts || []).length ? this.duel.prompts : ['Что бы вы сделали, если бы {player} вас укусил?'];
    const duels = pairs.map(([aId, bId], i) => {
      const subject = this.duelSubject(aId, bId);
      return {
        id: i,
        q: pick(prompts).replace(/\{player\}/g, subject.nickname),
        aId,
        bId,
        aName: this.players.get(aId)?.nickname,
        bName: this.players.get(bId)?.nickname,
        aText: null,
        bText: null,
        votesA: [],
        votesB: [],
        winnerId: null,
        tied: false,
        scored: false,
      };
    });
    const firstQ = duels[0]?.q || 'Дуэль начинается…';
    this.withTutorial({
      type: 'duelAnswers',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: firstQ,
      stage: 'answer',
      duels,
      duelIndex: 0,
      duelVotes: {},
      lastDuelResult: null,
      timeLeft: this.timerAnswer,
      answersOpen: false,
      winnerId: null,
    });
  }

  startDuel(index) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'duelAnswers') return;
    const duel = rd.duels?.[index];
    if (!duel) return;
    rd.duelIndex = index;
    rd.duelVotes = {};
    duel.aText = null;
    duel.bText = null;
    duel.votesA = [];
    duel.votesB = [];
    duel.winnerId = null;
    duel.tied = false;
    duel.scored = false;
    rd.prompt = duel.q;
    rd.stage = 'answer';
    rd.timeLeft = this.timerAnswer;
    rd.answersOpen = false;
    rd.winnerId = null;
  }

  submitDuelAnswer(playerId, text) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'duelAnswers') return { error: 'Wrong game.' };
    if (rd.stage !== 'answer') return { error: 'Too late.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    const duel = rd.duels[rd.duelIndex];
    if (playerId !== duel.aId && playerId !== duel.bId) return { error: 'Not your duel.' };
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean) return { error: 'Write something.' };
    if (playerId === duel.aId) duel.aText = clean;
    else duel.bText = clean;
    if (duel.aText && duel.bText) this.openDuelVote();
    return { ok: true };
  }

  openDuelVote() {
    const rd = this.roundData;
    if (rd.stage !== 'answer') return;
    rd.stage = 'vote';
    rd.timeLeft = this.timerVote;
  }

  castDuelVote(fromId, authorId) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'duelAnswers' || rd.stage !== 'vote') return { error: 'Not voting.' };
    const duel = rd.duels[rd.duelIndex];
    if (authorId !== duel.aId && authorId !== duel.bId) return { error: 'Invalid choice.' };
    if (fromId === authorId) return { error: 'Нельзя голосовать за свой ответ.' };
    rd.duelVotes[fromId] = authorId;
    if (Object.keys(rd.duelVotes).length >= this.activePlayers().length) {
      this.finishDuel();
    }
    return { ok: true };
  }

  finishDuel() {
    const rd = this.roundData;
    if (!rd || rd.type !== 'duelAnswers') return;
    const duel = rd.duels[rd.duelIndex];
    if (duel.winnerId) return;
    const votesA = [];
    const votesB = [];
    for (const [voterId, v] of Object.entries(rd.duelVotes)) {
      if (v === duel.aId) votesA.push(voterId);
      else if (v === duel.bId) votesB.push(voterId);
    }
    duel.votesA = votesA;
    duel.votesB = votesB;
    const award = (id) => {
      const p = this.players.get(id);
      if (p) p.score += DUEL_POINTS;
    };
    if (votesB.length > votesA.length) {
      duel.winnerId = duel.bId;
      duel.tied = false;
      award(duel.bId);
    } else if (votesA.length > votesB.length) {
      duel.winnerId = duel.aId;
      duel.tied = false;
      award(duel.aId);
    } else {
      duel.winnerId = duel.aId;
      duel.tied = true;
      award(duel.aId);
      award(duel.bId);
    }
    rd.winnerId = duel.winnerId;
    rd.lastDuelResult = {
      aId: duel.aId,
      bId: duel.bId,
      aName: duel.aName,
      bName: duel.bName,
      aVotes: votesA.length,
      bVotes: votesB.length,
      winnerId: duel.winnerId,
      tied: duel.tied,
    };
    rd.stage = 'reveal';
    rd.timeLeft = this.timerReveal;
  }

  setupPercentPoll() {
    const players = this.activePlayers();
    const count = clamp(PERCENT_ROUNDS_TARGET, 1, Math.max(1, players.length));
    const pool = shuffle(this.percent.questions || []);
    const questions = pool.slice(0, count);
    this.withTutorial({
      type: 'percentPoll',
      title: this.currentGame.title,
      subtitle: this.currentGame.subtitle,
      prompt: questions[0]?.q || 'Сколько людей ходят босиком дома?',
      stage: 'percent',
      questions,
      percentIndex: 0,
      percentGuesses: {},
      winners: [],
      timeLeft: this.timerAnswer,
      answersOpen: false,
    });
  }

  startPercent(index) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'percentPoll') return;
    const q = rd.questions?.[index];
    if (!q) return;
    rd.percentIndex = index;
    rd.percentGuesses = {};
    rd.winners = [];
    rd.prompt = q.q;
    rd.stage = 'percent';
    rd.timeLeft = this.timerAnswer;
    rd.answersOpen = false;
  }

  submitPercent(playerId, value) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'percentPoll') return { error: 'Wrong game.' };
    if (rd.stage !== 'percent') return { error: 'Too late.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    const n = Number(value);
    if (!Number.isFinite(n)) return { error: 'Введи число от 0 до 100.' };
    const clean = Math.round(clamp(n, 0, 100));
    rd.percentGuesses[playerId] = clean;
    if (Object.keys(rd.percentGuesses).length >= this.percentNeeded()) {
      this.finishPercent();
    }
    return { ok: true };
  }

  finishPercent() {
    const rd = this.roundData;
    if (!rd || rd.type !== 'percentPoll') return;
    const q = rd.questions?.[rd.percentIndex];
    if (!q) return;
    const list = this.percentResultList();
    let minDiff = Infinity;
    let winners = [];
    for (const r of list) {
      if (r.diff == null) continue;
      if (r.diff < minDiff) {
        minDiff = r.diff;
        winners = [r.playerId];
      } else if (r.diff === minDiff) {
        winners.push(r.playerId);
      }
    }
    for (const r of list) {
      if (r.points > 0) {
        const p = this.players.get(r.playerId);
        if (p) p.score += r.points;
      }
    }
    for (const id of winners) {
      const p = this.players.get(id);
      if (p) p.score += WIN_POINTS;
    }
    rd.winners = winners;
    rd.stage = 'percentresult';
    rd.timeLeft = Math.max(8, Math.round(this.timerReveal * 0.8));
  }

  submitAnswer(playerId, text, drawing = null) {
    if (this.phase !== 'minigame') return { error: 'Not in a minigame.' };
    const rd = this.roundData;
    if (!rd || !QUI_TYPES.includes(rd.type) || rd.type === 'aiReporter') return { error: 'Wrong game.' };
    if (rd.stage !== 'answer') return { error: 'Too late.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    if (playerId === this.judgeId) return { error: 'Judge sits this one out.' };
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean && !drawing) return { error: 'Write something.' };
    rd.answers[playerId] = {
      text: clean || '(рисунок)',
      drawing,
      favourites: [],
    };
    if (Object.keys(rd.answers).length >= this.answerNeeded()) {
      this.startRecital();
    }
    return { ok: true };
  }

  submitAiReporterAnswers(playerId, answers) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'aiReporter' || rd.stage !== 'answer') return { error: 'Nope.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    if (playerId === this.judgeId) return { error: 'Judge sits this one out.' };
    if (!Array.isArray(answers) || answers.length < 3) return { error: 'Ответь на все 3 вопроса.' };
    const parts = answers.slice(0, 3).map((a) => String(a || '').trim().slice(0, 120));
    if (parts.some((p) => !p)) return { error: 'Ответь на все 3 вопроса.' };
    const qs = rd.questionList || [];
    const text = parts
      .map((a, i) => `В${i + 1}: ${qs[i] || '?'} — ${a}`)
      .join('\n');
    rd.answers[playerId] = { text, parts, drawing: null, favourites: [] };
    if (Object.keys(rd.answers).length >= this.answerNeeded()) {
      this.startRecital();
    }
    return { ok: true };
  }

  applyAiReporterQuestions(questions) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'aiReporter') return;
    const fallback = pickReporterFallbacks();
    const list = (questions || []).map((q) => String(q || '').trim()).filter(Boolean).slice(0, 3);
    let i = 0;
    while (list.length < 3 && i < fallback.length) {
      const q = fallback[i++];
      if (!list.some((x) => x.toLowerCase() === q.toLowerCase())) list.push(q);
    }
    while (list.length < 3) list.push(`Вопрос ${list.length + 1} уточняется…`);
    rd.questionList = list;
    rd.prompt = list.map((q, i) => `${i + 1}. ${q}`).join('\n');
    rd.stage = 'reading';
    rd.timeLeft = 90;
    rd.answersOpen = false;
    rd.aiGenPending = false;
  }

  needsAiReporterGen() {
    const rd = this.roundData;
    return Boolean(
      rd &&
        rd.type === 'aiReporter' &&
        rd.stage === 'generating' &&
        rd.aiGenPending &&
        !this._aiGenBusy
    );
  }

  async runAiReporterGen() {
    const rd = this.roundData;
    if (!rd || rd.type !== 'aiReporter' || rd.stage !== 'generating') {
      this._aiGenBusy = false;
      return false;
    }
    const ai = require('./aiJudge');
    try {
      const questions = await ai.generateReporterQuestions();
      this.applyAiReporterQuestions(questions);
      return true;
    } catch (err) {
      console.error('AI reporter gen failed:', err.message);
      this.applyAiReporterQuestions();
      return true;
    } finally {
      this._aiGenBusy = false;
    }
  }

  submitPressQuestion(playerId, text) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'pressConference' || rd.stage !== 'ask') return { error: 'Nope.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    if (playerId === rd.darkLordId) return { error: 'Dark Lord does not ask.' };
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean) return { error: 'Ask something absurd.' };
    rd.questions[playerId] = { text: clean, favourites: [] };
    if (Object.keys(rd.questions).length >= this.pressAskNeeded()) {
      this.openPressAnswers();
    }
    return { ok: true };
  }

  openPressAnswers() {
    const rd = this.roundData;
    if (!Object.keys(rd.questions).length) {
      for (const p of this.activePlayers()) {
        if (p.id === rd.darkLordId) continue;
        rd.questions[p.id] = {
          text: 'Почему вы только в чёрном?',
          favourites: [],
        };
      }
    }
    rd.stage = 'answer';
    rd.timeLeft = Math.max(this.timerAnswer, 45);
    rd.prompt = 'Тёмный Лорд, отвечайте предельно серьёзно.';
    rd.answersOpen = false;
  }

  submitDarkAnswers(playerId, answers) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'pressConference' || rd.stage !== 'answer') return { error: 'Nope.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    if (playerId !== rd.darkLordId) return { error: 'Only the Dark Lord answers.' };
    if (!answers || typeof answers !== 'object') return { error: 'Bad answers.' };
    const clean = {};
    for (const qid of Object.keys(rd.questions)) {
      const text = String(answers[qid] || '').trim().slice(0, 160);
      if (!text) return { error: 'Ответьте на все вопросы.' };
      clean[qid] = text;
    }
    rd.darkAnswers = clean;
    this.startRecital();
    return { ok: true };
  }

  submitLie(playerId, text) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'naturalProphecies' || rd.stage !== 'lie') return { error: 'Nope.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    if (playerId === this.judgeId) return { error: 'Judge waits.' };
    const clean = String(text || '').trim().slice(0, 100);
    if (!clean) return { error: 'Write a lie.' };
    if (clean.toLowerCase() === rd.truth.toLowerCase()) {
      return { error: 'Слишком близко к правде.' };
    }
    rd.lies[playerId] = clean;
    if (Object.keys(rd.lies).length >= this.lieNeeded()) this.openFibbageGuess();
    return { ok: true };
  }

  openFibbageGuess() {
    const rd = this.roundData;
    const options = [{ id: 'truth', text: rd.truth, authorId: null }];
    for (const [pid, lie] of Object.entries(rd.lies)) {
      options.push({ id: pid, text: lie, authorId: pid });
    }
    rd.shuffledOptions = shuffle(options);
    rd.stage = 'guess';
    rd.timeLeft = this.timerVote;
    rd.answersOpen = true;
  }

  submitGuess(playerId, optionId) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'naturalProphecies' || rd.stage !== 'guess') return { error: 'Nope.' };
    if (playerId === this.judgeId) return { error: 'Judge picks a winner after.' };
    if (optionId === playerId) return { error: "Can't pick your own lie." };
    const valid = rd.shuffledOptions.some((o) => o.id === optionId);
    if (!valid) return { error: 'Invalid option.' };
    rd.guesses[playerId] = optionId;
    const needed = this.activePlayers().filter((p) => p.id !== this.judgeId).length;
    if (Object.keys(rd.guesses).length >= needed) {
      this.scoreFibbage();
      rd.stage = 'reveal';
      rd.timeLeft = this.timerReveal;
      if (this.judgeId === 'AI') rd.aiPending = true;
    }
    return { ok: true };
  }

  scoreFibbage() {
    const rd = this.roundData;
    for (const [pid, guess] of Object.entries(rd.guesses)) {
      if (guess === 'truth') {
        const p = this.players.get(pid);
        if (p) p.score += 500;
      } else {
        const author = this.players.get(guess);
        if (author) author.score += 400;
      }
    }
  }

  fibbageReveal() {
    const rd = this.roundData;
    return rd.shuffledOptions.map((o) => ({
      id: o.id,
      text: o.text,
      isTruth: o.id === 'truth',
      author: o.authorId ? this.players.get(o.authorId)?.nickname : 'ПРАВДА',
      pickedBy: Object.entries(rd.guesses)
        .filter(([, g]) => g === o.id)
        .map(([pid]) => this.players.get(pid)?.nickname)
        .filter(Boolean),
    }));
  }

  submitBrandAnswers(playerId, answers) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'brandDivination' || rd.stage !== 'answer') return { error: 'Nope.' };
    if (!rd.answersOpen) return { error: 'Слушайте вопрос.' };
    const brandId = rd.brandAssignments[playerId];
    if (!brandId) return { error: 'No brand.' };
    const brand = this.brands.brands.find((b) => b.id === brandId);
    if (!Array.isArray(answers) || answers.length !== brand.questions.length) {
      return { error: 'Answer all questions.' };
    }
    const normalized = answers.map((a) => Boolean(a));
    let correct = 0;
    brand.questions.forEach((q, i) => {
      if (normalized[i] === q.a) correct += 1;
    });
    rd.brandAnswers[playerId] = { answers: normalized, correct };
    const p = this.players.get(playerId);
    if (p) p.score += correct * 200;
    if (Object.keys(rd.brandAnswers).length >= this.brandAnswerNeeded()) {
      rd.stage = 'guess';
      rd.timeLeft = this.timerVote;
      rd.answersOpen = true;
    }
    return { ok: true };
  }

  submitBrandGuesses(playerId, guesses) {
    const rd = this.roundData;
    if (!rd || rd.type !== 'brandDivination' || rd.stage !== 'guess') return { error: 'Nope.' };
    if (!guesses || typeof guesses !== 'object') return { error: 'Bad guesses.' };
    const clean = {};
    for (const [pid, brandId] of Object.entries(guesses)) {
      if (pid === playerId) continue;
      if (!rd.brandAssignments[pid]) continue;
      clean[pid] = brandId;
    }
    rd.brandGuesses[playerId] = clean;
    if (Object.keys(rd.brandGuesses).length >= this.brandGuessNeeded()) {
      this.scoreBrandGuesses();
      rd.stage = 'reveal';
      rd.timeLeft = this.timerReveal;
      if (this.judgeId === 'AI') rd.aiPending = true;
    }
    return { ok: true };
  }

  scoreBrandGuesses() {
    const rd = this.roundData;
    for (const [guesserId, map] of Object.entries(rd.brandGuesses)) {
      let hits = 0;
      for (const [targetId, brandId] of Object.entries(map)) {
        if (rd.brandAssignments[targetId] === brandId) hits += 1;
      }
      const p = this.players.get(guesserId);
      if (p) p.score += hits * 350;
    }
  }

  brandReveal() {
    const rd = this.roundData;
    return Object.keys(rd.brandAssignments).map((pid) => {
      const correctBrand = rd.brandAssignments[pid];
      const guessedBy = [];
      for (const [guesserId, map] of Object.entries(rd.brandGuesses)) {
        if (map[pid] === correctBrand) guessedBy.push(this.players.get(guesserId)?.nickname);
      }
      return {
        playerId: pid,
        nickname: this.players.get(pid)?.nickname,
        brand: this.brands.brands.find((b) => b.id === correctBrand)?.name,
        guessedBy: guessedBy.filter(Boolean),
        answerScore: rd.brandAnswers[pid]?.correct ?? 0,
      };
    });
  }

  castFavourite(fromId, answerOwnerId) {
    const rd = this.roundData;
    if (!rd || rd.stage !== 'vote') return { error: 'Not voting.' };
    if (fromId === this.judgeId) return { error: 'Judge picks the winner instead.' };
    if (fromId === answerOwnerId) return { error: "Can't fav yourself." };

    if (rd.type === 'pressConference') {
      if (fromId === rd.darkLordId) return { error: 'Dark Lord does not favourite.' };
      const question = rd.questions[answerOwnerId];
      if (!question) return { error: 'Missing question.' };
      for (const q of Object.values(rd.questions)) {
        q.favourites = (q.favourites || []).filter((id) => id !== fromId);
      }
      question.favourites.push(fromId);
      return { ok: true };
    }

    const answer = rd.answers[answerOwnerId];
    if (!answer) return { error: 'Missing answer.' };
    for (const a of Object.values(rd.answers)) {
      a.favourites = (a.favourites || []).filter((id) => id !== fromId);
    }
    answer.favourites.push(fromId);
    return { ok: true };
  }

  setSpeechActive() {
    const rd = this.roundData;
    if (!rd) return;
    // Freeze the reading/recital timers while the host TV reads aloud,
    // so long answers don't get cut off by the wall-clock.
    rd.speechActive = true;
    rd.speechStall = 0;
  }

  markWinnerSpeechPending(rd) {
    rd.winnerSpeechPending = true;
    rd.winnerSpeechWait = 0;
  }

  finishWinnerSpeech({ skip = false } = {}) {
    const rd = this.roundData;
    if (!rd) return { error: 'No round.' };
    if (!rd.winnerSpeechPending && !skip) return { ok: true };
    rd.winnerSpeechPending = false;
    rd.winnerSpeechWait = 0;
    if (skip && rd.stage === 'reveal') {
      this.enterScoreboard();
      return { ok: true, advance: true };
    }
    if (typeof rd.timeLeft === 'number') {
      rd.timeLeft = Math.min(rd.timeLeft, Math.max(4, Math.round(this.timerReveal * 0.4)));
    }
    return { ok: true };
  }

  judgePick(judgeId, winnerId, verdict = null) {
    const rd = this.roundData;
    if (!rd) return { error: 'No round.' };
    if (judgeId !== this.judgeId) return { error: 'Not the judge.' };
    if (this.judgeId === 'AI' && judgeId !== 'AI') return { error: 'AI is judging.' };

    if (judgeId !== 'AI') {
      const clean = String(verdict || '').trim().slice(0, 280);
      if (!clean) return { error: 'Напиши, почему ты так решил.' };
      rd.aiVerdict = clean;
    }

    if (QUI_TYPES.includes(rd.type)) {
      if (rd.stage !== 'vote') return { error: 'Not voting.' };
      if (!rd.answers[winnerId]) return { error: 'Invalid winner.' };
      rd.winnerId = winnerId;
      const winner = this.players.get(winnerId);
      if (winner) winner.score += WIN_POINTS;
      for (const [pid, a] of Object.entries(rd.answers)) {
        const favs = a.favourites || [];
        const author = this.players.get(pid);
        if (author) {
          author.favouritesReceived += favs.length;
          author.score += favs.length * FAV_POINTS;
        }
      }
      rd.stage = 'reveal';
      rd.timeLeft = this.timerReveal;
      this.markWinnerSpeechPending(rd);
      return { ok: true };
    }

    if (rd.type === 'pressConference') {
      if (rd.stage !== 'vote') return { error: 'Not voting.' };
      if (!rd.questions[winnerId]) return { error: 'Invalid winner.' };
      rd.winnerId = winnerId;
      const winner = this.players.get(winnerId);
      if (winner) winner.score += WIN_POINTS;
      const dark = this.players.get(rd.darkLordId);
      if (dark) dark.score += 400;
      for (const [qid, q] of Object.entries(rd.questions)) {
        const favs = q.favourites || [];
        const author = this.players.get(qid);
        if (author) {
          author.favouritesReceived += favs.length;
          author.score += favs.length * FAV_POINTS;
        }
      }
      rd.stage = 'reveal';
      rd.timeLeft = this.timerReveal;
      this.markWinnerSpeechPending(rd);
      return { ok: true };
    }

    if (rd.type === 'naturalProphecies') {
      if (rd.stage !== 'reveal' && rd.stage !== 'guess') return { error: 'Wait for reveals.' };
      if (winnerId === 'truth') return { error: 'Pick a liar, not the truth.' };
      if (!rd.lies[winnerId]) return { error: 'Invalid.' };
      const winner = this.players.get(winnerId);
      if (winner) winner.score += WIN_POINTS;
      rd.winnerId = winnerId;
      rd.stage = 'reveal';
      rd.judgeDone = true;
      rd.timeLeft = Math.max(8, Math.round(this.timerReveal * 0.7));
      this.markWinnerSpeechPending(rd);
      return { ok: true };
    }

    if (rd.type === 'brandDivination') {
      if (rd.stage !== 'reveal' && rd.stage !== 'guess') return { error: 'Wait.' };
      const winner = this.players.get(winnerId);
      if (!winner) return { error: 'Invalid.' };
      winner.score += WIN_POINTS;
      rd.winnerId = winnerId;
      rd.judgeDone = true;
      rd.stage = 'reveal';
      rd.timeLeft = Math.max(8, Math.round(this.timerReveal * 0.7));
      this.markWinnerSpeechPending(rd);
      return { ok: true };
    }

    return { error: 'Cannot judge now.' };
  }

  needsAiJudge() {
    const rd = this.roundData;
    if (!rd || this.judgeId !== 'AI' || this._aiBusy) return false;
    if (!this.aiAvailable()) return false;
    if (rd.aiVerdict || rd.winnerId || rd.judgeDone) return false;
    if (!rd.aiPending) return false;
    if (QUI_TYPES.includes(rd.type)) {
      return rd.stage === 'vote' && Object.keys(rd.answers || {}).length > 0;
    }
    if (rd.type === 'pressConference') {
      return rd.stage === 'vote' && Object.keys(rd.questions || {}).length > 0;
    }
    if (rd.type === 'naturalProphecies') {
      return rd.stage === 'reveal' && Object.keys(rd.lies || {}).length > 0;
    }
    if (rd.type === 'brandDivination') {
      return rd.stage === 'reveal';
    }
    return false;
  }

  async runAiJudge() {
    // _aiBusy is set by the socket layer before calling
    const rd = this.roundData;
    if (!rd || this.judgeId !== 'AI') {
      this._aiBusy = false;
      return false;
    }
    if (rd.aiVerdict || rd.winnerId || rd.judgeDone) {
      this._aiBusy = false;
      return false;
    }
    rd.aiPending = true;
    const ai = require('./aiJudge');
    try {
      if (QUI_TYPES.includes(rd.type)) {
        const entries = Object.entries(rd.answers).map(([id, a]) => ({
          id,
          nickname: this.players.get(id)?.nickname,
          text: a.text,
          favCount: (a.favourites || []).length,
        }));
        const result = await ai.judgeEntries({
          lang: this.lang,
          gameTitle: rd.title,
          prompt: rd.prompt,
          entries,
        });
        rd.aiVerdict = result.verdict;
        this.judgePick('AI', result.winnerId);
        rd.aiPending = false;
        return true;
      }

      if (rd.type === 'pressConference') {
        const entries = Object.entries(rd.questions).map(([id, q]) => ({
          id,
          nickname: this.players.get(id)?.nickname,
          text: `Q: ${q.text} / A: ${rd.darkAnswers[id] || ''}`,
          favCount: (q.favourites || []).length,
        }));
        const result = await ai.judgeEntries({
          lang: this.lang,
          gameTitle: rd.title,
          prompt: rd.prompt,
          entries,
        });
        rd.aiVerdict = result.verdict;
        this.judgePick('AI', result.winnerId);
        rd.aiPending = false;
        return true;
      }

      if (rd.type === 'naturalProphecies') {
        const lies = Object.entries(rd.lies).map(([id, text]) => ({
          id,
          nickname: this.players.get(id)?.nickname,
          text,
        }));
        const result = await ai.judgeLie({
          lang: this.lang,
          prompt: rd.prompt,
          truth: rd.truth,
          lies,
        });
        rd.aiVerdict = result.verdict;
        this.judgePick('AI', result.winnerId);
        rd.aiPending = false;
        return true;
      }

      if (rd.type === 'brandDivination') {
        const players = this.activePlayers().map((p) => ({
          id: p.id,
          nickname: p.nickname,
          score: p.score,
          brand: this.brands.brands.find((b) => b.id === rd.brandAssignments[p.id])?.name,
          answerScore: rd.brandAnswers[p.id]?.correct ?? 0,
        }));
        const result = await ai.judgeBrandVibe({ lang: this.lang, players });
        rd.aiVerdict = result.verdict;
        this.judgePick('AI', result.winnerId);
        rd.aiPending = false;
        return true;
      }
    } catch (err) {
      console.error('AI judge failed:', err.message);
      rd.aiVerdict = pick(AI_JUDGE_FALLBACK_VERDICTS);
      // fallback pick
      if (QUI_TYPES.includes(rd.type)) {
        const ids = Object.keys(rd.answers);
        if (ids.length) this.judgePick('AI', ids[Math.floor(Math.random() * ids.length)]);
      } else if (rd.type === 'pressConference') {
        const ids = Object.keys(rd.questions);
        if (ids.length) this.judgePick('AI', ids[Math.floor(Math.random() * ids.length)]);
      } else if (rd.type === 'naturalProphecies') {
        const ids = Object.keys(rd.lies);
        if (ids.length) this.judgePick('AI', ids[Math.floor(Math.random() * ids.length)]);
      } else if (rd.type === 'brandDivination') {
        const ranked = this.activePlayers().sort((a, b) => b.score - a.score);
        if (ranked[0]) this.judgePick('AI', ranked[0].id);
      }
      rd.aiPending = false;
      return true;
    } finally {
      this._aiBusy = false;
    }
    return false;
  }

  tick() {
    if (!this.roundData || this.phase !== 'minigame') return null;
    const rd = this.roundData;
    if (typeof rd.timeLeft !== 'number') return null;

    if (this.gamePaused) return 'tick';

    // Freeze reveal while host TTS announces the winner (safety unlock after ~60s)
    if (rd.winnerSpeechPending) {
      rd.winnerSpeechWait = (rd.winnerSpeechWait || 0) + 1;
      if (rd.winnerSpeechWait < 60) return 'tick';
      rd.winnerSpeechPending = false;
      rd.winnerSpeechWait = 0;
    }

    // Freeze while host TTS is reading questions / reciting answers aloud,
    // so long answers are never cut off by the wall-clock. Safety cap in
    // case the host tab dies or TTS never reports done.
    if (rd.speechActive && (rd.stage === 'reading' || rd.stage === 'recital')) {
      rd.speechStall = (rd.speechStall || 0) + 1;
      if (rd.speechStall < 90) {
        rd.timeLeft = Math.max(rd.timeLeft, 8);
        return 'tick';
      }
      rd.speechActive = false;
      rd.speechStall = 0;
    }

    rd.timeLeft -= 1;
    if (rd.timeLeft > 0) return 'tick';

    if (rd.stage === 'intro') {
      this.finishIntro();
      return 'stage';
    }

    if (rd.stage === 'tutorial') {
      this.finishTutorial();
      return 'stage';
    }

    if (rd.stage === 'recital') {
      this.advanceRecital();
      return 'stage';
    }

    if (rd.stage === 'awaitJudge') {
      this.finishAwaitJudge();
      return 'stage';
    }

    if (rd.stage === 'scoreboard') {
      if (this.multiContinue()) {
        this.beginSubRound();
        return 'stage';
      }
      this.enterSelectorOrFinale();
      return 'stage';
    }

    if (rd.stage === 'selector') {
      this.finishSelector();
      return 'round';
    }

    // Auto-open answers if host TTS never fires (safety)
    if (!rd.answersOpen && ANSWER_LOCK_STAGES.has(rd.stage) && rd.stage !== 'reading') {
      // handled below per game; reading has its own timeout
    }

    if (rd.type === 'aiReporter') {
      if (rd.stage === 'generating') {
        if (this._aiGenBusy || rd.aiGenPending) {
          rd._genExtends = (rd._genExtends || 0) + 1;
          if (rd._genExtends <= 15) {
            rd.timeLeft = 8;
            return 'tick';
          }
        }
        this.applyAiReporterQuestions();
        return 'stage';
      }
      if (rd.stage === 'reading') {
        this.openAnswers();
        return 'stage';
      }
      if (rd.stage === 'answer') {
        if (!rd.answersOpen) {
          this.openAnswers();
        }
        if (Object.keys(rd.answers).length === 0) {
          for (const p of this.activePlayers()) {
            if (p.id === this.judgeId) continue;
            const parts = ['…молчание', '…но дорогое', '…стратегически'];
            rd.answers[p.id] = {
              text: parts.map((a, i) => `В${i + 1}: ${(rd.questionList || [])[i] || '?'} — ${a}`).join('\n'),
              parts,
              drawing: null,
              favourites: [],
            };
          }
        }
        this.startRecital();
        return 'stage';
      }
      if (rd.stage === 'vote') {
        if (this.judgeId === 'AI' && (rd.aiPending || this._aiBusy) && !rd.winnerId) {
          rd.timeLeft = 8;
          return 'tick';
        }
        if (!rd.winnerId) {
          const entries = Object.entries(rd.answers);
          if (entries.length) {
            const sorted = entries.sort(
              (a, b) => (b[1].favourites?.length || 0) - (a[1].favourites?.length || 0)
            );
            this.judgePick(this.judgeId, sorted[0][0], 'Время вышло — победа по фаворитам.');
          }
        }
        return 'stage';
      }
      if (rd.stage === 'reveal') {
        this.enterScoreboard();
        return 'stage';
      }
    }

    if (rd.type === 'duelAnswers') {
      if (rd.stage === 'answer') {
        if (!rd.answersOpen) {
          this.openAnswers();
        }
        const duel = rd.duels[rd.duelIndex];
        if (duel) {
          const fallback = '…молчание, но стратегическое';
          if (!duel.aText) duel.aText = fallback + ' (A)';
          if (!duel.bText) duel.bText = fallback + ' (B)';
        }
        this.openDuelVote();
        return 'stage';
      }
      if (rd.stage === 'vote') {
        const duel = rd.duels[rd.duelIndex];
        if (duel) {
          for (const p of this.activePlayers()) {
            if (!rd.duelVotes[p.id]) {
              const options = [duel.aId, duel.bId].filter((id) => id !== p.id);
              rd.duelVotes[p.id] = options.length ? pick(options) : pick([duel.aId, duel.bId]);
            }
          }
        }
        this.finishDuel();
        return 'stage';
      }
      if (rd.stage === 'reveal') {
        if (rd.duelIndex + 1 < (rd.duels || []).length) {
          this.startDuel(rd.duelIndex + 1);
          return 'stage';
        }
        this.enterScoreboard();
        return 'stage';
      }
    }

    if (rd.type === 'percentPoll') {
      if (rd.stage === 'percent') {
        if (!rd.answersOpen) {
          this.openAnswers();
        }
        for (const p of this.activePlayers()) {
          if (rd.percentGuesses[p.id] == null) {
            rd.percentGuesses[p.id] = Math.round(Math.random() * 100);
          }
        }
        this.finishPercent();
        return 'stage';
      }
      if (rd.stage === 'percentresult') {
        if (rd.percentIndex + 1 < (rd.questions || []).length) {
          this.startPercent(rd.percentIndex + 1);
          return 'stage';
        }
        this.enterScoreboard();
        return 'stage';
      }
    }

    if (QUI_TYPES.includes(rd.type)) {
      if (rd.stage === 'answer') {
        if (!rd.answersOpen) {
          this.openAnswers();
        }
        if (Object.keys(rd.answers).length === 0) {
          for (const p of this.activePlayers()) {
            if (p.id === this.judgeId) continue;
            rd.answers[p.id] = {
              text: '…молчание, но дорогое',
              drawing: null,
              favourites: [],
            };
          }
        }
        this.startRecital();
        return 'stage';
      }
      if (rd.stage === 'vote') {
        if (this.judgeId === 'AI' && (rd.aiPending || this._aiBusy) && !rd.winnerId) {
          rd.timeLeft = 8;
          return 'tick';
        }
        if (!rd.winnerId) {
          const entries = Object.entries(rd.answers);
          if (entries.length) {
            const sorted = entries.sort(
              (a, b) => (b[1].favourites?.length || 0) - (a[1].favourites?.length || 0)
            );
            this.judgePick(this.judgeId, sorted[0][0], 'Время вышло — победа по фаворитам.');
          }
        }
        return 'stage';
      }
      if (rd.stage === 'reveal') {
        this.enterScoreboard();
        return 'stage';
      }
    }

    if (rd.type === 'pressConference') {
      if (rd.stage === 'ask') {
        if (!rd.answersOpen) this.openAnswers();
        for (const p of this.activePlayers()) {
          if (p.id === rd.darkLordId) continue;
          if (!rd.questions[p.id]) {
            rd.questions[p.id] = {
              text: 'Почему вы только в чёрном?',
              favourites: [],
            };
          }
        }
        this.openPressAnswers();
        return 'stage';
      }
      if (rd.stage === 'answer') {
        if (!rd.answersOpen) this.openAnswers();
        for (const qid of Object.keys(rd.questions)) {
          if (!rd.darkAnswers[qid]) {
            rd.darkAnswers[qid] =
              'Это стратегическая необходимость.';
          }
        }
        this.startRecital();
        return 'stage';
      }
      if (rd.stage === 'vote') {
        if (this.judgeId === 'AI' && (rd.aiPending || this._aiBusy) && !rd.winnerId) {
          rd.timeLeft = 8;
          return 'tick';
        }
        if (!rd.winnerId) {
          const entries = Object.entries(rd.questions);
          if (entries.length) {
            const sorted = entries.sort(
              (a, b) => (b[1].favourites?.length || 0) - (a[1].favourites?.length || 0)
            );
            this.judgePick(this.judgeId, sorted[0][0], 'Время вышло — победа по фаворитам.');
          }
        }
        return 'stage';
      }
      if (rd.stage === 'reveal') {
        this.enterScoreboard();
        return 'stage';
      }
    }

    if (rd.type === 'naturalProphecies') {
      if (rd.stage === 'lie') {
        if (!rd.answersOpen) this.openAnswers();
        for (const p of this.activePlayers()) {
          if (p.id === this.judgeId) continue;
          if (!rd.lies[p.id]) {
            rd.lies[p.id] =
              'что-то проклятое и дорогое';
          }
        }
        this.openFibbageGuess();
        return 'stage';
      }
      if (rd.stage === 'guess') {
        for (const p of this.activePlayers()) {
          if (p.id === this.judgeId) continue;
          if (!rd.guesses[p.id]) {
            const opts = rd.shuffledOptions.filter((o) => o.id !== p.id);
            rd.guesses[p.id] = pick(opts).id;
          }
        }
        this.scoreFibbage();
        rd.stage = 'reveal';
        rd.timeLeft = Math.max(this.timerReveal, 16);
        if (this.judgeId === 'AI') rd.aiPending = true;
        return 'stage';
      }
      if (rd.stage === 'reveal') {
        if (this.judgeId === 'AI' && (rd.aiPending || this._aiBusy) && !rd.judgeDone) {
          rd.timeLeft = 8;
          return 'tick';
        }
        if (!rd.judgeDone) {
          const lieIds = Object.keys(rd.lies);
          let best = lieIds[0];
          let bestCount = -1;
          for (const id of lieIds) {
            const c = Object.values(rd.guesses).filter((g) => g === id).length;
            if (c > bestCount) {
              bestCount = c;
              best = id;
            }
          }
          if (best) this.judgePick(this.judgeId, best, 'Время вышло — самая уловистая ложь.');
        }
        this.enterScoreboard();
        return 'stage';
      }
    }

    if (rd.type === 'brandDivination') {
      if (rd.stage === 'answer') {
        if (!rd.answersOpen) this.openAnswers();
        for (const p of this.activePlayers()) {
          if (!rd.brandAnswers[p.id]) {
            const brand = this.brands.brands.find((b) => b.id === rd.brandAssignments[p.id]);
            const answers = brand.questions.map(() => Math.random() > 0.5);
            this.submitBrandAnswers(p.id, answers);
          }
        }
        if (rd.stage === 'answer') {
          rd.stage = 'guess';
          rd.timeLeft = this.timerVote;
        }
        return 'stage';
      }
      if (rd.stage === 'guess') {
        for (const p of this.activePlayers()) {
          if (!rd.brandGuesses[p.id]) {
            const guesses = {};
            for (const targetId of Object.keys(rd.brandAssignments)) {
              if (targetId === p.id) continue;
              guesses[targetId] = pick(rd.brandOptions).id;
            }
            this.submitBrandGuesses(p.id, guesses);
          }
        }
        if (rd.stage === 'guess') {
          this.scoreBrandGuesses();
          rd.stage = 'reveal';
          rd.timeLeft = Math.max(this.timerReveal, 16);
          if (this.judgeId === 'AI') rd.aiPending = true;
        }
        return 'stage';
      }
      if (rd.stage === 'reveal') {
        if (this.judgeId === 'AI' && (rd.aiPending || this._aiBusy) && !rd.judgeDone) {
          rd.timeLeft = 8;
          return 'tick';
        }
        if (!rd.judgeDone) {
          const ranked = this.activePlayers().sort((a, b) => b.score - a.score);
          if (ranked[0]) this.judgePick(this.judgeId, ranked[0].id, 'Время вышло — лучший вайб по очкам.');
        }
        this.enterScoreboard();
        return 'stage';
      }
    }

    return null;
  }

  finale() {
    const ranked = [...this.players.values()].sort((a, b) => b.score - a.score);
    const favTop = [...this.players.values()]
      .sort((a, b) => b.favouritesReceived - a.favouritesReceived)
      .slice(0, 3);
    return {
      winners: ranked.map((p, i) => ({
        place: i + 1,
        nickname: p.nickname,
        character: p.character,
        score: p.score,
        favouritesReceived: p.favouritesReceived,
      })),
      favouriteTop: favTop.map((p, i) => ({
        place: i + 1,
        nickname: p.nickname,
        character: p.character,
        favouritesReceived: p.favouritesReceived,
      })),
    };
  }
}

const rooms = new Map();

function createRoom(hostSocketId) {
  let roomCode;
  do {
    roomCode = code(4);
  } while (rooms.has(roomCode));
  const room = new Room(roomCode, hostSocketId);
  rooms.set(roomCode, room);
  return room;
}

function getRoom(roomCode) {
  return rooms.get(String(roomCode || '').toUpperCase());
}

function deleteRoom(roomCode) {
  rooms.delete(roomCode);
}

module.exports = {
  createRoom,
  getRoom,
  deleteRoom,
  rooms,
  listFiles,
  CHAR_DIR,
  BGM_DIR,
  BG_DIR,
  VIDEO_DIR,
  TUTORIAL_DIR,
  SFX_DIR,
};
