import {
  defineComponent,
  Fragment,
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  shallowRef,
} from 'vue';
import { io } from 'socket.io-client';
import { I18N } from './i18n';
import { tr, useToast } from './ui';
import { playSfx, sfxTimerLow } from './sfx';
import { cancelSpeech, speak } from './tts';
import { createHostViews } from './hostViews';
import './host.css';

export default defineComponent({
  name: 'HostPage',
  setup() {
    const socket = io({ autoConnect: false });

    const root = ref(null);

    const content = shallowRef(null);

    const controls = shallowRef(null);

    const paused = ref(false);

    const { toast, renderToast } = useToast();

    const find = (id) => root.value?.querySelector('#' + id);

    let bgm;

    let bgVideo;

    let selectorTimer;

    let state = null;
    let finale = null;
    let lastBgm = null;
    let lastRenderKey = '';
    let lastTutorialUrl = null;
    let bgmPausedForTutorial = false;
    let lastSpeakKey = '';
    let lastPhase = null;
    let lastPlayerCount = 0;
    let lastStage = null;
    let lastWinnerId = null;
    let scoreboardJoke = '';
    let scoreboardJokeKey = '';
    let waitJokeToken = 0;
    let waitJokeKey = '';
    let waitJokeIndex = 0;
    let winnerSkipEpoch = 0;
    let revealAnswerRevealed = false;
    let revealTimer = null;
    let revealWinnerKey = '';
    const bgmPanelOpen = ref(false);
    const bgmMuted = ref(false);
    let textTutorialToken = 0;
    let gamePickerOpen = false;

    function playerById(id) {
      return state?.players?.find((p) => p.id === id);
    }

    function pauseBgmForTutorial() {
      if (!bgm.src) return;
      if (!bgm.paused) {
        bgm.pause();
        bgmPausedForTutorial = true;
      }
    }

    function resumeBgmAfterTutorial() {
      if (!bgmPausedForTutorial) return;
      bgmPausedForTutorial = false;
      if (bgm.src) bgm.play().catch(() => {});
    }

    function ensureBgm(url) {
      if (!url || url === lastBgm) return;
      lastBgm = url;
      bgm.src = url;
      bgm.volume = 0.35;
      if (!bgmPausedForTutorial) bgm.play().catch(() => {});
    }

    function ensureBgVideo(url) {
      if (!url) {
        bgVideo.removeAttribute('src');
        bgVideo.pause();
        return;
      }
      if (bgVideo.getAttribute('src') === url) return;
      bgVideo.setAttribute('src', url);
      bgVideo.loop = true;
      bgVideo.muted = true;
      bgVideo.playsInline = true;
      bgVideo.autoplay = true;
      bgVideo.play().catch(() => {});
    }

    function renderKey(s, f) {
      if (f || s?.phase === 'finale') return 'finale';
      return [
        s?.phase,
        s?.currentRound,
        s?.currentGame?.id,
        s?.judgeId,
        s?.round?.stage,
        s?.round?.tutorialUrl,
        s?.round?.tutorialText
          ? JSON.stringify(s.round.tutorialText).slice(0, 100)
          : '',
        s?.round?.answersOpen,
        s?.round?.recitalIndex,
        s?.round?.nextGameId,
        s?.background,
        s?.players?.map((p) => p.id + p.nickname + p.connected).join(','),
        s?.round?.submittedCount,
        s?.round?.winnerId,
        s?.round?.aiVerdict,
        s?.round?.aiPending,
        s?.aiJudgeFreq,
        s?.aiAvailable,
        s?.aiJudge,
        s?.textTutorial,
        s?.multiJudgeRounds,
        s?.round?.entries?.map((e) => `${e.id}:${e.favCount}`).join('|'),
        s?.round?.duel?.aFav,
        s?.round?.duel?.bFav,
        s?.round?.questions?.join?.('|') || '',
        s?.gameSelection?.join(','),
        s?.roundCount,
        s?.timers?.answer,
        s?.timers?.vote,
        s?.bgm,
      ].join('~');
    }

    function handleJuice(s) {
      const players = s?.players || [];
      const connected = players.filter((p) => p.connected).length;
      if (s.phase === 'lobby' && connected > lastPlayerCount) playSfx('join');
      lastPlayerCount = connected;

      if (lastPhase === 'lobby' && s.phase === 'minigame') playSfx('start');
      if (lastPhase === 'minigame' && s.phase === 'finale') playSfx('winner');

      const stage = s.round?.stage;
      if (lastStage && stage && lastStage !== stage) {
        if (stage === 'reveal') playSfx('reveal');
        if (stage === 'vote' || stage === 'guess' || stage === 'awaitJudge')
          playSfx('advance');
        if (s.currentRound > 1 && stage === 'tutorial') playSfx('advance');
        if (stage === 'tutorial') cancelSpeech();
        if (lastStage === 'scoreboard' && stage !== 'scoreboard')
          cancelSpeech();
        if (
          ['answer', 'ask', 'lie'].includes(lastStage) &&
          !['answer', 'ask', 'lie'].includes(stage)
        ) {
          stopWaitJokes();
          cancelSpeech();
        }
      }
      if (s.round?.winnerId && s.round.winnerId !== lastWinnerId) {
        playSfx('winner');
        lastWinnerId = s.round.winnerId;
      }
      if (!s.round?.winnerId) lastWinnerId = null;

      lastPhase = s.phase;
      lastStage = stage;
    }

    // --- Socket events ---

    socket.on('connect', () => socket.emit('host:create'));
    socket.on('host:created', () => toast(tr('roomOpened')));
    socket.on('errorMsg', toast);
    socket.on('bgm:pause', () => {
      bgmMuted.value = true;
      bgm.pause();
    });
    socket.on('bgm:resume', () => {
      bgmMuted.value = false;
      bgm.play().catch(() => {});
    });

    socket.on('state', async (s) => {
      state = s;
      timeLeft.value = s.round?.timeLeft;
      finale = null;
      ensureBgm(s.bgm);
      ensureBgVideo(s.backgroundVideo);
      handleJuice(s);

      if (s.round?.stage === 'tutorial') pauseBgmForTutorial();
      else resumeBgmAfterTutorial();

      const tLeft = s.round?.timeLeft;
      if (typeof tLeft === 'number' && tLeft <= 5 && tLeft > 0) {
        sfxTimerLow(tLeft);
      }

      const key = renderKey(s, null);
      if (key === lastRenderKey) {
        paused.value = !!s.paused;
        runStageSpeech(s);
        return;
      }
      lastRenderKey = key;
      await render();
      if (state === s && root.value) runStageSpeech(s);
    });

    socket.on('finale', (f) => {
      finale = f;
      lastRenderKey = 'finale';
      playSfx('winner');
      render();
    });

    // --- BGM island ---

    // --- Lobby ---

    const pushTimers = () => {
      socket.emit('host:setTimers', {
        answer: Number(find('answerTime')?.value),
        vote: Number(find('voteTime')?.value),
      });
    };

    function showRevealAnswer() {
      if (revealAnswerRevealed) return;
      revealAnswerRevealed = true;
      if (revealTimer) {
        clearTimeout(revealTimer);
        revealTimer = null;
      }
      root.value?.querySelector('#revealHero')?.classList.add('reveal-hidden');
      root.value
        ?.querySelector('#revealAnswer')
        ?.classList.add('reveal-visible');
    }

    function setupRevealPhase() {
      if (
        !state?.round ||
        state.round.stage !== 'reveal' ||
        !state.round.winnerId
      ) {
        revealWinnerKey = '';
        return;
      }
      const key = `${state.round.winnerId}~${state.round.aiVerdict || ''}~${state.round.type}`;
      if (key !== revealWinnerKey) {
        revealWinnerKey = key;
        revealAnswerRevealed = false;
        if (revealTimer) {
          clearTimeout(revealTimer);
          revealTimer = null;
        }
        revealTimer = setTimeout(showRevealAnswer, 5000);
      } else if (revealAnswerRevealed) {
        root.value
          ?.querySelector('#revealHero')
          ?.classList.add('reveal-hidden');
        root.value
          ?.querySelector('#revealAnswer')
          ?.classList.add('reveal-visible');
      }
    }

    function bindMinigame() {
      const video = find('tutorialVideo');
      if (video) {
        pauseBgmForTutorial();
        if (lastTutorialUrl !== video.src) {
          lastTutorialUrl = video.src;
          video.play().catch(() => {});
        }
        video.onended = () => {
          resumeBgmAfterTutorial();
          socket.emit('host:tutorialDone');
        };
      }

      const tutTextEl = find('tutorialText');
      if (tutTextEl) {
        startTextTutorial(tutTextEl);
      }

      setupRevealPhase();

      const reel = find('selectorReel');
      const wrap = find('gameSelector');
      if (reel && wrap && !wrap.dataset.spun) {
        wrap.dataset.spun = '1';
        playSfx('advance');
        const target = wrap.dataset.target || '';
        const items = [...reel.querySelectorAll('.selector-item')];
        let landIdx = items.findIndex((el) => el.textContent === target);
        if (landIdx < 0)
          landIdx = Math.min(items.length - 1, Math.floor(items.length / 2));
        const second = items.findIndex(
          (el, i) => i > items.length / 2 && el.textContent === target,
        );
        if (second >= 0) landIdx = second;
        const itemH = items[0]?.offsetHeight || 72;
        const offset = landIdx * itemH;
        reel.style.transition =
          'transform 4.8s cubic-bezier(0.12, 0.75, 0.12, 1)';
        requestAnimationFrame(() => {
          reel.style.transform = `translateY(${-offset}px)`;
        });
        reel.addEventListener(
          'transitionend',
          () => {
            const fin = find('selectorFinal');
            if (fin) {
              fin.hidden = false;
              fin.classList.add('pop');
            }
            playSfx('reveal');
            selectorTimer = setTimeout(
              () => socket.emit('host:selectorDone'),
              900,
            );
          },
          { once: true },
        );
      }
    }

    // --- Main render ---

    let lastScreenId = '';

    function screenId() {
      if (!state) return 'opening';
      if (finale || state.phase === 'finale') return 'finale';
      return [
        state.phase,
        state.currentGame?.id || '',
        state.round?.stage || '',
        state.round?.type || '',
      ].join('|');
    }

    function speakKey(s) {
      return [
        s?.currentRound,
        s?.round?.type,
        s?.round?.stage,
        s?.round?.prompt,
        s?.round?.recitalIndex,
        (s?.round?.questions || []).join('|'),
      ].join('~');
    }

    function needsPromptSpeech(round) {
      if (!round) return false;
      if (round.answersOpen) return false;
      if (
        [
          'tutorial',
          'generating',
          'intro',
          'recital',
          'awaitJudge',
          'scoreboard',
          'selector',
          'vote',
          'reveal',
          'guess',
          'percentresult',
        ].includes(round.stage)
      ) {
        return false;
      }
      return ['answer', 'ask', 'lie', 'reading', 'percent'].includes(
        round.stage,
      );
    }

    function speechTexts(round) {
      if (round.type === 'aiReporter' && (round.questions || []).length) {
        return round.questions;
      }
      if (round.prompt) return [round.prompt];
      return [];
    }

    async function maybeSpeakQuestion(s) {
      const round = s?.round;
      if (!needsPromptSpeech(round)) return;
      const key = `prompt~${speakKey(s)}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;

      const h1 = root.value?.querySelector('.stage-shell h1');
      h1?.setAttribute('data-speaking', 'true');
      socket.emit('host:speechStart');

      const result = await speak(speechTexts(round), { role: 'prompt' });
      h1?.removeAttribute('data-speaking');

      if (result === 'cancelled') return;
      socket.emit('host:questionRead');
    }

    async function maybeSpeakIntro(s) {
      const round = s?.round;
      if (round?.stage !== 'intro') return;
      const key = `intro~${speakKey(s)}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;

      const title = s.currentGame?.title || round.title || '';
      const subtitle = s.currentGame?.subtitle || round.subtitle || '';
      const bits = [title, subtitle].filter(Boolean);

      const h1 = root.value?.querySelector('.stage-shell h1');
      h1?.setAttribute('data-speaking', 'true');
      const result = await speak(bits, { role: 'title' });
      h1?.removeAttribute('data-speaking');
      if (result === 'cancelled') return;
      socket.emit('host:introDone');
    }

    async function maybeSpeakRecital(s) {
      const round = s?.round;
      if (round?.stage !== 'recital') return;
      const entry = round.recitalEntry;
      if (!entry) {
        socket.emit('host:recitalNext');
        return;
      }
      const key = `recital~${speakKey(s)}~${entry.id}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;

      if ((round.recitalIndex || 0) === 0) {
        const pauseMs = 1000 + Math.floor(Math.random() * 1000);
        await new Promise((r) => setTimeout(r, pauseMs));
        if (state?.round?.stage !== 'recital') return;
        if (state.round.recitalIndex !== round.recitalIndex) return;
        if (lastSpeakKey !== key) return;
      }

      const line = entry.author ? `${entry.author}. ${entry.text}` : entry.text;
      const card = root.value?.querySelector('.recital-card');
      card?.setAttribute('data-speaking', 'true');
      socket.emit('host:speechStart');
      const result = await speak(line, { role: 'answer' });
      card?.removeAttribute('data-speaking');
      if (result === 'cancelled') return;
      await new Promise((r) => setTimeout(r, 350));
      if (
        state?.round?.stage === 'recital' &&
        state.round.recitalIndex === round.recitalIndex
      ) {
        socket.emit('host:recitalNext');
      }
    }

    async function maybeSpeakAwaitJudge(s) {
      const round = s?.round;
      if (round?.stage !== 'awaitJudge') return;
      const key = `awaitJudge~${speakKey(s)}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;

      const shell =
        root.value?.querySelector('.await-judge-card') ||
        root.value?.querySelector('.stage-shell');
      shell?.setAttribute('data-speaking', 'true');
      const result = await speak(tr('awaitJudgeAnnounce'), { role: 'title' });
      shell?.removeAttribute('data-speaking');
      if (result === 'cancelled') return;
      await new Promise((r) => setTimeout(r, 400));
      if (state?.round?.stage === 'awaitJudge') {
        socket.emit('host:awaitJudgeDone');
      }
    }

    function winnerAnswerText(round) {
      if (!round?.winnerId) return '';
      if (round.type === 'naturalProphecies') {
        const hit = (round.results || []).find((r) => r.id === round.winnerId);
        return hit?.text || '';
      }
      if (round.type === 'brandDivination') {
        const hit =
          (round.assignments || []).find(
            (a) => a.playerId === round.winnerId,
          ) ||
          (round.guessResults || []).find((r) => r.playerId === round.winnerId);
        return hit?.brand ? `Бренд: ${hit.brand}` : '';
      }
      const entry = (round.entries || []).find((e) => e.id === round.winnerId);
      if (!entry) return '';
      if (round.type === 'pressConference') {
        const q = entry.question || '';
        const a = entry.answer || '';
        if (q && a) return `${q}. ${a}`;
        return entry.text || a || q;
      }
      return entry.text || '';
    }

    function winnerSpeechChunks(s) {
      const round = s?.round;
      if (!round?.winnerId) return [];
      const name = playerById(round.winnerId)?.nickname || '';
      const chunks = [];
      if (round.aiVerdict) chunks.push(String(round.aiVerdict).trim());
      if (round.type === 'naturalProphecies') {
        chunks.push(tr('favLieIs', name));
      } else {
        chunks.push(tr('winnerIs', name));
      }
      const answer = winnerAnswerText(round);
      if (answer) chunks.push(answer);
      return chunks.filter(Boolean);
    }

    async function maybeSpeakWinner(s) {
      const round = s?.round;
      if (round?.stage !== 'reveal' || !round.winnerId) return;
      const key = `winner~${speakKey(s)}~${round.winnerId}~${round.aiVerdict || ''}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;
      const epoch = winnerSkipEpoch;

      const suspenseMs = 1200 + Math.floor(Math.random() * 800);
      await new Promise((r) => setTimeout(r, suspenseMs));
      if (epoch !== winnerSkipEpoch) return;
      if (
        state?.round?.stage !== 'reveal' ||
        state.round.winnerId !== round.winnerId
      )
        return;
      if (lastSpeakKey !== key) return;

      const chunks = winnerSpeechChunks(state);
      if (!chunks.length) {
        socket.emit('host:winnerRead');
        return;
      }

      const shell = root.value?.querySelector('.stage-shell');
      shell?.setAttribute('data-speaking', 'true');
      const result = await speak(chunks, { role: 'title' });
      shell?.removeAttribute('data-speaking');
      if (result === 'cancelled' || epoch !== winnerSkipEpoch) {
        socket.emit('host:winnerRead');
        return;
      }
      if (
        state?.round?.stage === 'reveal' &&
        state.round.winnerId === round.winnerId
      ) {
        socket.emit('host:winnerRead');
      }
    }

    function pickScoreboardJoke(s) {
      const key = `${s?.currentRound || 0}~${s?.round?.winnerId || ''}`;
      if (scoreboardJokeKey === key && scoreboardJoke) return scoreboardJoke;
      const jokes = I18N.scoreboardJokes || [];
      scoreboardJoke = jokes.length
        ? jokes[Math.floor(Math.random() * jokes.length)]
        : '';
      scoreboardJokeKey = key;
      return scoreboardJoke;
    }

    async function maybeSpeakScoreboard(s) {
      const round = s?.round;
      if (round?.stage !== 'scoreboard') return;
      const joke = pickScoreboardJoke(s);
      const key = `scoreboard~${speakKey(s)}~${joke}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;
      if (!joke) return;

      const result = await speak(joke, { role: 'answer' });
      if (result === 'cancelled') return;
    }

    function writingStageOpen(round) {
      if (!round?.answersOpen) return false;
      return ['answer', 'ask', 'lie'].includes(round.stage);
    }

    function stopWaitJokes() {
      waitJokeToken += 1;
      waitJokeKey = '';
    }

    function shuffledWaitingJokes() {
      const jokes = [...(I18N.waitingJokes || [])];
      for (let i = jokes.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [jokes[i], jokes[j]] = [jokes[j], jokes[i]];
      }
      return jokes;
    }

    async function runWaitJokesLoop(sessionKey, token) {
      await new Promise((r) => setTimeout(r, 20000));
      if (token !== waitJokeToken || waitJokeKey !== sessionKey) return;

      const jokes = shuffledWaitingJokes();
      if (!jokes.length) return;

      while (token === waitJokeToken && waitJokeKey === sessionKey) {
        if (!writingStageOpen(state?.round)) return;

        const joke = jokes[waitJokeIndex % jokes.length];
        waitJokeIndex += 1;

        const result = await speak(joke, { role: 'answer', rate: 1.05 });
        if (token !== waitJokeToken || waitJokeKey !== sessionKey) return;
        if (result === 'cancelled') return;
        if (!writingStageOpen(state?.round)) return;

        const gapMs = 14000 + Math.floor(Math.random() * 6000);
        await new Promise((r) => setTimeout(r, gapMs));
      }
    }

    function maybeStartWaitJokes(s) {
      const round = s?.round;
      if (!writingStageOpen(round)) {
        if (waitJokeKey) stopWaitJokes();
        return;
      }
      const sessionKey = [
        s.currentRound,
        round.type,
        round.stage,
        round.prompt,
      ].join('~');
      if (sessionKey === waitJokeKey) return;

      stopWaitJokes();
      waitJokeKey = sessionKey;
      waitJokeIndex = 0;
      const token = waitJokeToken;
      runWaitJokesLoop(sessionKey, token);
    }

    async function maybeSpeakPercentResult(s) {
      const round = s?.round;
      if (round?.stage !== 'percentresult') return;
      const key = `percentresult~${speakKey(s)}~${round.percentAnswer}`;
      if (key === lastSpeakKey) return;
      lastSpeakKey = key;
      const names = (round.percentWinners || [])
        .map((id) => playerById(id)?.nickname)
        .filter(Boolean);
      const chunks = [
        `Правильный ответ: ${round.percentAnswer} процентов.`,
        names.length ? `Ближе всех: ${names.join(', ')}.` : '',
      ].filter(Boolean);
      if (!chunks.length) return;
      const shell = root.value?.querySelector('.stage-shell');
      shell?.setAttribute('data-speaking', 'true');
      const result = await speak(chunks, { role: 'title' });
      shell?.removeAttribute('data-speaking');
      if (result === 'cancelled') return;
    }

    function runStageSpeech(s) {
      const stage = s?.round?.stage;
      if (stage === 'tutorial') return;
      if (stage === 'intro') maybeSpeakIntro(s);
      else if (stage === 'recital') maybeSpeakRecital(s);
      else if (stage === 'awaitJudge') maybeSpeakAwaitJudge(s);
      else if (needsPromptSpeech(s?.round)) maybeSpeakQuestion(s);
      else if (stage === 'reveal' && s?.round?.winnerId) maybeSpeakWinner(s);
      else if (stage === 'percentresult') maybeSpeakPercentResult(s);
      else if (stage === 'scoreboard') maybeSpeakScoreboard(s);

      maybeStartWaitJokes(s);
    }

    async function startTextTutorial(el) {
      const token = ++textTutorialToken;
      const words = JSON.parse(el.dataset.words || '[]');
      if (!words.length) {
        setTimeout(() => {
          if (token === textTutorialToken) {
            resumeBgmAfterTutorial();
            socket.emit('host:tutorialDone');
          }
        }, 2000);
        return;
      }

      pauseBgmForTutorial();

      for (let i = 0; i < words.length; i++) {
        if (token !== textTutorialToken) return;
        const span = document.createElement('span');
        span.className = 'word';
        span.style.animationDelay = `${i * 0.12}s`;
        span.textContent = words[i] + ' ';
        el.appendChild(span);
      }

      await new Promise((r) =>
        setTimeout(r, Math.min(words.length * 120 + 400, 4000)),
      );
      if (token !== textTutorialToken) return;

      const fullText = words.join(' ');
      const result = await speak(fullText, { role: 'prompt', rate: 0.95 });
      if (token !== textTutorialToken) return;

      if (result === 'done' || result === 'unsupported' || result === 'empty') {
        await new Promise((r) => setTimeout(r, 800));
        if (token !== textTutorialToken) return;
        resumeBgmAfterTutorial();
        socket.emit('host:tutorialDone');
      }
    }

    function bgmToggleClick(event) {
      event.stopPropagation();
      bgmPanelOpen.value = !bgmPanelOpen.value;
    }

    function bgmUrlClick(event) {
      const url = event.currentTarget.dataset.bgmUrl;
      socket.emit('host:setBgm', { url });
    }

    function bgmVolumeInput(e) {
      bgm.volume = Number(e.target.value) / 100;
      bgmMuted.value = bgm.volume === 0;
    }

    function bgmPauseBtnClick() {
      if (bgmMuted.value || bgm.paused) {
        bgmMuted.value = false;
        bgm.play().catch(() => {});
        socket.emit('host:bgmResume');
      } else {
        bgmMuted.value = true;
        bgm.pause();
        socket.emit('host:bgmPause');
      }
    }

    function gamePickerBtnClick() {
      gamePickerOpen = true;
      render();
    }

    function gamePickerDoneClick() {
      gamePickerOpen = false;
      render();
    }

    function pickClick(event) {
      const [op, id] = event.currentTarget.dataset.pick.split(':');
      const sel = [...(state.gameSelection || [])];
      const idx = sel.indexOf(id);
      if (op === 'add' && idx < 0) sel.push(id);
      else if (op === 'remove' && idx >= 0) sel.splice(idx, 1);
      else if (op === 'up' && idx > 0) {
        [sel[idx - 1], sel[idx]] = [sel[idx], sel[idx - 1]];
      } else if (op === 'down' && idx >= 0 && idx < sel.length - 1) {
        [sel[idx + 1], sel[idx]] = [sel[idx], sel[idx + 1]];
      } else {
        return;
      }
      socket.emit('host:setGameSelection', { ids: sel });
    }

    function answerTimeChange() {
      pushTimers();
    }

    function voteTimeChange() {
      pushTimers();
    }

    function aiFreqChange(e) {
      socket.emit('host:setAiJudgeFreq', { freq: e.target.value });
    }

    function textTutorialToggleChange(e) {
      socket.emit('host:setTextTutorial', {
        enabled: e.target.value === 'on',
      });
    }

    function multiRoundsToggleChange(e) {
      socket.emit('host:setMultiRounds', {
        enabled: e.target.value === 'on',
      });
    }

    function addMocksBtnClick() {
      socket.emit('host:addMocks', { count: 3 });
    }

    function removeMocksBtnClick() {
      socket.emit('host:removeMocks');
    }

    function startBtnClick() {
      socket.emit('host:start');
    }

    function skipTutorialClick() {
      cancelSpeech();
      textTutorialToken += 1;
      resumeBgmAfterTutorial();
      socket.emit('host:tutorialDone');
    }

    function skipIntroClick() {
      cancelSpeech();
      lastSpeakKey = `intro~${speakKey(state)}`;
      socket.emit('host:introDone');
    }

    function skipReadingClick() {
      cancelSpeech();
      lastSpeakKey = `prompt~${speakKey(state)}`;
      socket.emit('host:questionRead');
    }

    function skipRecitalClick() {
      cancelSpeech();
      lastSpeakKey = `recital~${speakKey(state)}~skip`;
      socket.emit('host:recitalNext');
    }

    function skipAwaitJudgeClick() {
      cancelSpeech();
      lastSpeakKey = `awaitJudge~${speakKey(state)}`;
      socket.emit('host:awaitJudgeDone');
    }
    const actions = {
      bgmToggleClick,
      bgmUrlClick,
      bgmVolumeInput,
      bgmPauseBtnClick,
      gamePickerBtnClick,
      gamePickerDoneClick,
      pickClick,
      answerTimeChange,
      voteTimeChange,
      aiFreqChange,
      textTutorialToggleChange,
      multiRoundsToggleChange,
      addMocksBtnClick,
      removeMocksBtnClick,
      startBtnClick,
      skipTutorialClick,
      skipIntroClick,
      skipReadingClick,
      skipRecitalClick,
      skipAwaitJudgeClick,
    };
    const timeLeft = ref(null);
    const RoundTimer = () => <div class="timer">{timeLeft.value ?? ''}s</div>;
    let renderVersion = 0;
    async function render() {
      const sid = screenId();
      const sameScreen = sid === lastScreenId;
      lastScreenId = sid;
      const views = createHostViews({
        state,
        finale,
        bgm,
        bgmPanelOpen,
        bgmMuted,
        gamePickerOpen,
        sameScreen,
        playerById,
        needsPromptSpeech,
        pickScoreboardJoke,
        actions,
        RoundTimer,
      });
      const phase = finale ? 'finale' : state?.phase;
      const version = ++renderVersion;
      paused.value = !!state?.paused;
      const screen =
        phase === 'lobby' ? (
          views.renderLobby()
        ) : phase === 'minigame' ? (
          views.renderMinigame()
        ) : phase === 'finale' ? (
          views.renderFinale()
        ) : (
          <div class="tv">
            <div class="stage-shell rise">
              <h1>{tr('openingRoom')}</h1>
            </div>
          </div>
        );
      content.value = (
        <Fragment key={version}>
          {screen}
          {state && phase !== 'finale' ? <views.BgmIsland /> : null}
        </Fragment>
      );
      controls.value = phase === 'minigame' ? views : null;
      await nextTick();
      if (version !== renderVersion || !root.value) return;
      if (phase === 'minigame') bindMinigame();
    }

    function onClick(event) {
      if (bgmPanelOpen.value && !event.target.closest('.bgm-island')) {
        bgmPanelOpen.value = false;
      }
    }

    function resumeAutoplay() {
      if (bgm.src && bgm.paused && !bgmPausedForTutorial && !bgmMuted.value) {
        bgm.play().catch(() => {});
      }
      if (bgVideo.src && bgVideo.paused) bgVideo.play().catch(() => {});
    }

    onMounted(() => {
      bgm = find('bgm');
      bgVideo = find('bgvideo');
      document.addEventListener('click', resumeAutoplay, {
        once: true,
        capture: true,
      });
      window.addEventListener('resize', resumeAutoplay, { once: true });
      render();
      socket.connect();
    });
    onUnmounted(() => {
      document.removeEventListener('click', resumeAutoplay, true);
      window.removeEventListener('resize', resumeAutoplay);
      renderVersion += 1;
      state = null;
      lastSpeakKey = '';
      textTutorialToken += 1;
      winnerSkipEpoch += 1;
      stopWaitJokes();
      cancelSpeech();
      clearTimeout(revealTimer);
      clearTimeout(selectorTimer);
      bgm.pause();
      bgVideo.pause();
      socket.removeAllListeners();
      socket.disconnect();
    });
    return () => (
      <div class="host-page" ref={root} onClick={onClick}>
        <audio id="bgm" loop />
        <video id="bgvideo" autoplay muted playsinline loop />
        <div class="stage">
          <div class="host-screen">
            {content.value}
            {controls.value?.renderPauseBtn(paused.value, () =>
              socket.emit('host:pauseToggle'),
            )}
            {paused.value && controls.value
              ? controls.value.renderPauseOverlay()
              : null}
          </div>
        </div>
        {renderToast()}
      </div>
    );
  },
});
