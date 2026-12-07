import {
  defineComponent,
  Fragment,
  onMounted,
  onUnmounted,
  ref,
  watch,
} from 'vue';
import { io } from 'socket.io-client';
import { tr, useToast } from './ui';
import { playSfx } from './sfx';
import { createJoinViews } from './joinViews';
import './join.css';

export default defineComponent({
  name: 'JoinPage',
  setup() {
    const socket = io({ autoConnect: false });
    const root = ref(null);
    const drawingCanvas = ref(null);
    const { toast, renderToast } = useToast();
    const find = (id) => root.value?.querySelector('#' + id);
    const SESSION_KEY = 'hb-session';

    const state = ref(null);
    const joined = ref(false);
    const me = ref(null);
    const finale = ref(null);
    const saved = loadSession();
    const form = ref({
      code: saved?.code || '',
      nickname: saved?.nickname || '',
    });
    const draft = ref({
      text: '',
      lie: '',
      bools: [],
      brandGuesses: {},
      reporterAnswers: ['', '', ''],
      fav: null,
      drawing: null,
      percent: null,
      roundStamp: '',
    });

    function saveSession(code, nickname) {
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ code, nickname }));
      } catch {
        /* ignore */
      }
    }

    function loadSession() {
      try {
        return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
      } catch {
        return null;
      }
    }

    function stampFor(s) {
      return `${s?.currentRound}|${s?.round?.type}|${s?.round?.stage}|${s?.round?.duelIndex ?? ''}|${s?.round?.percentIndex ?? ''}`;
    }

    function resetDraftIfNeeded(s) {
      const stamp = stampFor(s);
      if (draft.value.roundStamp !== stamp) {
        draft.value = {
          text: '',
          lie: '',
          bools: [],
          brandGuesses: {},
          reporterAnswers: ['', '', ''],
          fav: null,
          drawing: null,
          percent: null,
          win: null,
          verdict: '',
          roundStamp: stamp,
        };
      }
    }

    function currentMe(s = state.value) {
      return s?.me || me.value;
    }

    function tryAutoReconnect() {
      const session = loadSession();
      if (!session?.code || !session?.nickname) return;
      if (joined.value) {
        socket.emit('player:reconnect', {
          code: session.code,
          nickname: session.nickname,
        });
      } else {
        socket.emit('player:join', {
          code: session.code,
          nickname: session.nickname,
        });
      }
    }

    socket.on('errorMsg', (msg) => {
      // Suppress noisy lobby auto-join failures on fresh open
      if (!joined.value && /ещё не началась|просто войди/i.test(String(msg)))
        return;
      toast(msg);
    });
    socket.on('connect', () => {
      if (joined.value) {
        tryAutoReconnect();
      }
    });
    socket.on('player:joined', (payload) => {
      joined.value = true;
      if (payload?.player) me.value = payload.player;
      if (payload?.code && payload?.player?.nickname) {
        saveSession(payload.code, payload.player.nickname);
      }
      // Prefer personal lobby state immediately so we don't flash the join form
      if (!state.value || !state.value.me) {
        state.value = {
          ...(state.value || {}),
          code: payload?.code || state.value?.code,
          phase: state.value?.phase || 'lobby',
          players:
            state.value?.players || (payload?.player ? [payload.player] : []),
          me: payload?.player || me.value,
        };
      }
      playSfx('join');
    });
    socket.on('state', (s) => {
      state.value = s;
      if (s?.me) me.value = s.me;
      if (s.phase !== 'finale') finale.value = null;
      resetDraftIfNeeded(s);
    });
    socket.on('finale', (f) => {
      finale.value = f;
      playSfx('winner');
    });

    function joinFormSubmit(e) {
      e.preventDefault();
      const code = form.value.code.trim().toUpperCase();
      const nickname = form.value.nickname.trim();
      saveSession(code, nickname);
      socket.emit('player:join', { code, nickname });
    }

    function answerInput(e) {
      draft.value.text = e.target.value;
    }

    function lieInput(e) {
      draft.value.lie = e.target.value;
    }

    function submitAnswerClick() {
      let drawing = draft.value.drawing;
      const canvas = find('draw');
      if (canvas) drawing = canvas.toDataURL('image/png');
      socket.emit('player:answer', { text: draft.value.text, drawing });
      playSfx('submit');
      draft.value.text = '';
      draft.value.drawing = null;
    }

    function submitLieClick() {
      socket.emit('player:lie', { text: draft.value.lie });
      playSfx('submit');
      draft.value.lie = '';
    }

    function pressQInput(e) {
      draft.value.lie = e.target.value;
    }

    function submitPressQClick() {
      socket.emit('player:pressQuestion', { text: draft.value.lie });
      playSfx('submit');
      draft.value.lie = '';
    }

    function darkqInput(e) {
      draft.value.brandGuesses[e.currentTarget.dataset.darkq] =
        e.currentTarget.value;
    }

    function submitDarkAnswersClick() {
      socket.emit('player:darkAnswers', { answers: draft.value.brandGuesses });
      playSfx('submit');
    }

    function reporterInput(e) {
      draft.value.reporterAnswers[Number(e.currentTarget.dataset.reporter)] =
        e.currentTarget.value;
    }

    function submitReporterClick() {
      socket.emit('player:aiReporterAnswers', {
        answers: draft.value.reporterAnswers,
      });
      playSfx('submit');
    }

    function guessClick(e) {
      socket.emit('player:guess', { optionId: e.currentTarget.dataset.guess });
    }

    function favClick(e) {
      draft.value.fav = e.currentTarget.dataset.fav;
      socket.emit('player:favourite', { answerOwnerId: draft.value.fav });
      playSfx('favourite');
    }

    function pickClick(e) {
      e.preventDefault();
      e.stopPropagation();
      draft.value.win = e.currentTarget.dataset.pick;
    }

    function judgeVerdictInput(e) {
      draft.value.verdict = e.target.value;
    }

    function submitJudgeClick(e) {
      e.preventDefault();
      e.stopPropagation();
      if (!draft.value.win) {
        toast(tr('pickWinner'));
        return;
      }
      const verdict = String(draft.value.verdict || '').trim();
      if (!verdict) {
        toast(tr('needJudgeExplain'));
        find('judgeVerdict')?.focus();
        return;
      }
      socket.emit('player:judge', { winnerId: draft.value.win, verdict });
      playSfx('winner');
    }

    function boolClick(e) {
      const i = Number(e.currentTarget.dataset.bool);
      draft.value.bools[i] = e.currentTarget.dataset.val === 'true';
    }

    function submitBrandAnswersClick() {
      if (draft.value.bools.some((v) => v === null || v === undefined)) {
        toast(tr('answerEvery'));
        return;
      }
      socket.emit('player:brandAnswers', { answers: draft.value.bools });
      playSfx('submit');
    }

    function targetChange(e) {
      draft.value.brandGuesses[e.currentTarget.dataset.target] =
        e.currentTarget.value;
    }

    function submitBrandGuessesClick() {
      socket.emit('player:brandGuesses', { guesses: draft.value.brandGuesses });
      playSfx('submit');
    }

    function duelAnswerInput(e) {
      draft.value.text = e.target.value;
    }

    function submitDuelAnswerClick() {
      socket.emit('player:duelAnswer', { text: draft.value.text });
      playSfx('submit');
      draft.value.text = '';
    }

    function duelvoteClick(e) {
      socket.emit('player:duelVote', {
        authorId: e.currentTarget.dataset.duelvote,
      });
      playSfx('favourite');
    }

    function percentSliderInput(e) {
      draft.value.percent = Number(e.target.value);
    }

    function submitPercentClick() {
      socket.emit('player:percent', {
        value: draft.value.percent != null ? draft.value.percent : 50,
      });
      playSfx('submit');
    }
    function setupCanvas(canvas, _previous, onCleanup) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const listeners = new AbortController();
      const options = { signal: listeners.signal };
      onCleanup(() => listeners.abort());
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (draft.value.drawing) {
        const img = new Image();
        img.onload = () => {
          if (!listeners.signal.aborted) ctx.drawImage(img, 0, 0);
        };
        img.src = draft.value.drawing;
      }
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';

      let drawing = false;
      const save = () => {
        draft.value.drawing = canvas.toDataURL('image/png');
      };
      const pos = (e) => {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        return {
          x: x * (canvas.width / r.width),
          y: y * (canvas.height / r.height),
        };
      };
      const start = (e) => {
        e.preventDefault();
        drawing = true;
        const p = pos(e);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      };
      const move = (e) => {
        if (!drawing) return;
        e.preventDefault();
        const p = pos(e);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };
      const end = () => {
        if (!drawing) return;
        drawing = false;
        save();
      };

      canvas.addEventListener(
        'pointerdown',
        (event) => {
          canvas.setPointerCapture(event.pointerId);
          start(event);
        },
        options,
      );
      canvas.addEventListener('pointermove', move, options);
      canvas.addEventListener('pointerup', end, options);
      canvas.addEventListener('pointercancel', end, options);
      find('clearDraw')?.addEventListener(
        'click',
        () => {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          draft.value.drawing = null;
        },
        options,
      );
    }
    const actions = {
      joinFormSubmit,
      answerInput,
      lieInput,
      submitAnswerClick,
      submitLieClick,
      pressQInput,
      submitPressQClick,
      darkqInput,
      submitDarkAnswersClick,
      reporterInput,
      submitReporterClick,
      guessClick,
      favClick,
      pickClick,
      judgeVerdictInput,
      submitJudgeClick,
      boolClick,
      submitBrandAnswersClick,
      targetChange,
      submitBrandGuessesClick,
      duelAnswerInput,
      submitDuelAnswerClick,
      duelvoteClick,
      percentSliderInput,
      submitPercentClick,
    };
    watch(drawingCanvas, setupCanvas, { flush: 'post' });
    onMounted(() => socket.connect());
    onUnmounted(() => {
      socket.removeAllListeners();
      socket.disconnect();
    });
    return () => {
      const views = createJoinViews({
        state: state.value,
        finale: finale.value,
        draft: draft.value,
        currentMe,
        loadSession,
        form: form.value,
        actions,
        drawingCanvas,
      });
      const screen =
        !joined.value || !currentMe() ? (
          views.renderJoinForm()
        ) : finale.value || state.value?.phase === 'finale' ? (
          views.renderFinale()
        ) : !state.value?.phase || state.value.phase === 'lobby' ? (
          views.renderLobbyWait()
        ) : (
          <Fragment key={draft.value.roundStamp}>{views.renderGame()}</Fragment>
        );
      return (
        <div class="join-page" ref={root}>
          {screen}
          {renderToast()}
        </div>
      );
    };
  },
});
