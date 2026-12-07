let speakingToken = 0;

function cancelSpeech() {
  speakingToken += 1;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

function listRuVoices() {
  try {
    return (window.speechSynthesis?.getVoices?.() || []).filter((v) =>
      /^ru/i.test(v.lang),
    );
  } catch {
    return [];
  }
}

/**
 * @param {'title'|'answer'|'prompt'|string} [role]
 */
function pickRuVoice(role = 'prompt') {
  const voices = listRuVoices();
  if (!voices.length) return null;

  const prefer = (re) => voices.find((v) => re.test(v.name));

  if (role === 'title') {
    return (
      prefer(/dmitri|alexander|yuri|paul|male|муж/i) ||
      prefer(/google|yandex/i) ||
      voices[voices.length - 1] ||
      voices[0]
    );
  }
  if (role === 'answer') {
    return (
      prefer(/milena|irina|elena|female|жен|katya|tanya/i) ||
      prefer(/google.*ru|yandex/i) ||
      voices[0]
    );
  }
  return prefer(/google|yandex|milena|irina|elena/i) || voices[0];
}

/**
 * Speak Russian text on the host TV. Resolves when finished or on failure/skip.
 * @param {string|string[]} text
 * @param {{ lang?: string, role?: string, rate?: number, pitch?: number }} [opts]
 * @returns {Promise<'done'|'unsupported'|'empty'|'cancelled'>}
 */
function speak(text, opts = {}) {
  const chunks = (Array.isArray(text) ? text : [text])
    .map((t) => String(t || '').trim())
    .filter(Boolean);
  if (!chunks.length) return Promise.resolve('empty');
  if (
    !window.speechSynthesis ||
    typeof SpeechSynthesisUtterance === 'undefined'
  ) {
    return Promise.resolve('unsupported');
  }

  speakingToken += 1;
  const token = speakingToken;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }

  const lang = opts.lang || 'ru-RU';
  const role = opts.role || 'prompt';
  const rate =
    opts.rate != null
      ? opts.rate
      : role === 'title'
        ? 0.92
        : role === 'answer'
          ? 1.0
          : 1.02;
  const pitch =
    opts.pitch != null
      ? opts.pitch
      : role === 'title'
        ? 0.85
        : role === 'answer'
          ? 1.1
          : 1;

  return new Promise((resolve) => {
    let settled = false;
    const done = (value) => {
      if (settled) return;
      settled = true;
      if (watchdogs) watchdogs.forEach((w) => clearTimeout(w));
      resolve(value);
    };

    let watchdogs = [];
    const totalTimeout = setTimeout(() => done('done'), 180000);

    const start = () => {
      if (token !== speakingToken) {
        done('cancelled');
        return;
      }
      const voice = pickRuVoice(role);
      let i = 0;

      const next = () => {
        if (token !== speakingToken) {
          done('cancelled');
          return;
        }
        if (i >= chunks.length) {
          done('done');
          return;
        }
        const text = chunks[i++];
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        if (voice) u.voice = voice;
        u.rate = rate;
        u.pitch = pitch;

        // Watchdog: Chrome's speechSynthesis sometimes never fires onend,
        // leaving the promise hanging forever. Cap each utterance and the
        // whole sequence so the game never locks up waiting on TTS.
        const watchMs = Math.max(30000, Math.ceil(text.length * 1400));
        const watchdog = setTimeout(() => next(), watchMs);
        watchdogs.push(watchdog);

        let utterDone = false;
        const finishUtter = () => {
          if (utterDone) return;
          utterDone = true;
          clearTimeout(watchdog);
          next();
        };
        u.onend = finishUtter;
        u.onerror = () => {
          if (utterDone) return;
          utterDone = true;
          clearTimeout(watchdog);
          done('unsupported');
        };
        try {
          window.speechSynthesis.speak(u);
        } catch {
          if (utterDone) return;
          utterDone = true;
          clearTimeout(watchdog);
          done('unsupported');
        }
      };
      next();
    };

    const voices = window.speechSynthesis.getVoices();
    if (voices && voices.length) start();
    else {
      const onVoices = () => {
        window.speechSynthesis.removeEventListener('voiceschanged', onVoices);
        start();
      };
      window.speechSynthesis.addEventListener('voiceschanged', onVoices);
      setTimeout(() => {
        if (!settled) start();
      }, 400);
    }
  });
}

export { cancelSpeech, speak };
