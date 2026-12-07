import { renderList, tr } from './ui';

export function createHostViews({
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
}) {
  function bgStyle() {
    if (!state?.background) return '';
    return { backgroundImage: 'url(' + JSON.stringify(state.background) + ')' };
  }

  function bgStyleIfNeeded() {
    if (!state?.background) return '';
    const stage = state.round?.stage;
    const phase = state.phase;
    if (phase === 'lobby' || phase === 'finale') return bgStyle();
    if (stage === 'intro' || stage === 'scoreboard' || stage === 'selector')
      return bgStyle();
    return '';
  }

  function renderPauseBtn(paused, onClick) {
    return (
      <button
        class={'pause-btn ' + (paused ? 'active' : '')}
        id="pauseBtn"
        onClick={onClick}
        title={paused ? 'Продолжить' : 'Пауза'}
      >
        {paused ? '▶' : '⏸'}
      </button>
    );
  }

  function renderPauseOverlay() {
    return (
      <div class="pause-overlay">
        <div class="pause-badge">⏸ ПАУЗА</div>
      </div>
    );
  }

  function BgmIsland() {
    const tracks = state?.allBgm || [];
    const current = state?.bgm || '';
    const trackName = (url) => {
      const m = decodeURIComponent(url).match(/\/([^/]+)$/);
      return m ? m[1].replace(/\.[^.]+$/, '') : url;
    };
    return (
      <div class="bgm-island">
        <button
          class="bgm-toggle"
          id="bgmToggle"
          onClick={actions.bgmToggleClick}
          title="Фоновая музыка"
        >
          ♫
        </button>{' '}
        <div
          class={'bgm-panel ' + (bgmPanelOpen.value ? '' : 'hidden')}
          id="bgmPanel"
        >
          <div class="bgm-title">Музыка</div>
          {tracks.map((t) => (
            <div
              class={'bgm-item ' + (t === current ? 'active' : '')}
              onClick={actions.bgmUrlClick}
              data-bgm-url={t ?? ''}
            >
              {trackName(t) ?? ''}
            </div>
          ))}
          <input
            type="range"
            class="bgm-volume"
            id="bgmVolume"
            onInput={actions.bgmVolumeInput}
            min="0"
            max="100"
            value={Math.round((bgm.volume || 0.35) * 100)}
          />{' '}
          <div class="bgm-controls">
            <button
              class="ghost"
              id="bgmPauseBtn"
              onClick={actions.bgmPauseBtnClick}
            >
              {bgmMuted.value ? '▶' : '⏸'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderLobby() {
    const players = state.players || [];
    const connected = players.filter((p) => p.connected).length;
    const canStart = connected >= (state.minPlayers || 2);
    const timers = state.timers || { answer: 60, vote: 45 };
    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyle()}>
        <div class="topbar">
          <div>
            <div class="brand-line brand">Harry Balenciaga</div>{' '}
            <div class="muted">
              {tr('joinPhone') ?? ''} <span class="accent">/join</span>
            </div>
          </div>{' '}
          <div class="room-pill">
            <div class="muted">{tr('room') ?? ''}</div>{' '}
            <div class="code">{state.code ?? ''}</div>
          </div>
        </div>{' '}
        <div class="lobby-grid">
          <section class="panel">
            <h2 style="margin-bottom:1rem">
              {tr('players') ?? ''} ({players.length}/8)
            </h2>{' '}
            <div class="players">
              {players.length ? (
                players.map((p) => (
                  <div class="player-card">
                    <img src={p.character ?? ''} alt="" />{' '}
                    <div class="name">{p.nickname ?? ''}</div>
                  </div>
                ))
              ) : (
                <div class="muted">{tr('waitingLobby') ?? ''}</div>
              )}
            </div>
            {connected >= 1 ? (
              <p class="gold" style="margin-top:1rem">
                {tr('playersConnected', connected) ?? ''}
              </p>
            ) : (
              ''
            )}
          </section>{' '}
          <section class="panel controls">
            <div>
              <label for="gamePickerBtn">{tr('roundsLabel') ?? ''}</label>{' '}
              <button
                id="gamePickerBtn"
                onClick={actions.gamePickerBtnClick}
                class="ghost"
              >
                {tr('gamesConfigure', (state.gameSelection || []).length) ?? ''}
              </button>
            </div>{' '}
            <div>
              <label for="answerTime">{tr('answerTimeLabel') ?? ''}</label>{' '}
              <input
                id="answerTime"
                onChange={actions.answerTimeChange}
                type="number"
                min="15"
                max="180"
                value={timers.answer}
              />
            </div>{' '}
            <div>
              <label for="voteTime">{tr('voteTimeLabel') ?? ''}</label>{' '}
              <input
                id="voteTime"
                onChange={actions.voteTimeChange}
                type="number"
                min="15"
                max="180"
                value={timers.vote}
              />
            </div>
            {state.aiAvailable ? (
              <div>
                <label for="aiFreq">{tr('aiJudgeFreqLabel') ?? ''}</label>{' '}
                <select id="aiFreq" onChange={actions.aiFreqChange}>
                  <option value="off" selected={state.aiJudgeFreq === 'off'}>
                    {tr('aiFreqOff') ?? ''}
                  </option>{' '}
                  <option value="rare" selected={state.aiJudgeFreq === 'rare'}>
                    {tr('aiFreqRare') ?? ''}
                  </option>{' '}
                  <option value="half" selected={state.aiJudgeFreq === 'half'}>
                    {tr('aiFreqHalf') ?? ''}
                  </option>{' '}
                  <option
                    value="often"
                    selected={
                      !state.aiJudgeFreq || state.aiJudgeFreq === 'often'
                    }
                  >
                    {tr('aiFreqOften') ?? ''}
                  </option>{' '}
                  <option
                    value="always"
                    selected={state.aiJudgeFreq === 'always'}
                  >
                    {tr('aiFreqAlways') ?? ''}
                  </option>
                </select>
              </div>
            ) : (
              <p class="muted">{tr('aiUnavailable') ?? ''}</p>
            )}
            <div>
              <label for="textTutorialToggle">
                {tr('textTutorialLabel') ?? ''}
              </label>{' '}
              <select
                id="textTutorialToggle"
                onChange={actions.textTutorialToggleChange}
              >
                <option value="on" selected={state.textTutorial}>
                  {tr('textTutorialOn') ?? ''}
                </option>{' '}
                <option value="off" selected={!state.textTutorial}>
                  {tr('textTutorialOff') ?? ''}
                </option>
              </select>
            </div>{' '}
            <div>
              <label for="multiRoundsToggle">
                {tr('multiRoundsLabel') ?? ''}
              </label>{' '}
              <select
                id="multiRoundsToggle"
                onChange={actions.multiRoundsToggleChange}
              >
                <option value="off" selected={!state.multiJudgeRounds}>
                  {tr('multiRoundsOff') ?? ''}
                </option>{' '}
                <option value="on" selected={state.multiJudgeRounds}>
                  {tr('multiRoundsOn') ?? ''}
                </option>
              </select>
            </div>{' '}
            <div class="debug-row">
              <button
                id="addMocksBtn"
                onClick={actions.addMocksBtnClick}
                class="ghost"
              >
                {tr('addMocks') ?? ''}
              </button>{' '}
              <button
                id="removeMocksBtn"
                onClick={actions.removeMocksBtnClick}
                class="ghost"
              >
                {tr('removeMocks') ?? ''}
              </button>
            </div>{' '}
            <button
              id="startBtn"
              onClick={actions.startBtnClick}
              disabled={!(canStart && (state.gameSelection || []).length)}
            >
              {canStart && (state.gameSelection || []).length
                ? (tr('startRunway') ?? '')
                : (tr('needPlayers', state.minPlayers || 2) ?? '')}
            </button>{' '}
            <p class="muted">{tr('lobbyHint') ?? ''}</p>
          </section>
        </div>
        {gamePickerOpen ? renderGamePicker() : ''}
      </div>
    );
  }

  function renderGamePicker() {
    const selected = state.gameSelection || [];
    const selectedIds = new Set(selected);
    const catalog = state.gameCatalog || [];
    const available = catalog.filter((id) => !selectedIds.has(id));
    const gameTitle = (id) => tr(`games.${id}.title`) || id;
    const pickRow = (id, buttons) => (
      <div class="pick-row">
        <span>{gameTitle(id) ?? ''}</span>{' '}
        <span class="pick-actions">{buttons}</span>
      </div>
    );
    return (
      <div class="gamepicker-overlay">
        <div class="gamepicker panel">
          <div class="gamepicker-head">
            <h2>{tr('roundsLabel') ?? ''}</h2>{' '}
            <p class="muted">{tr('gamePickerHint') ?? ''}</p>
          </div>{' '}
          <div class="gamepicker-cols">
            <div class="gamepicker-col">
              <div class="muted" style="margin-bottom:0.6rem">
                {tr('gameIn') ?? ''} ({selected.length})
              </div>
              {selected.length ? (
                selected.map((id, i) =>
                  pickRow(
                    id,
                    <>
                      <button
                        class="mini"
                        onClick={actions.pickClick}
                        data-pick={'up:' + id}
                        disabled={i === 0}
                      >
                        ↑
                      </button>{' '}
                      <button
                        class="mini"
                        onClick={actions.pickClick}
                        data-pick={'down:' + id}
                        disabled={i === selected.length - 1}
                      >
                        ↓
                      </button>{' '}
                      <button
                        class="mini danger"
                        onClick={actions.pickClick}
                        data-pick={'remove:' + id}
                      >
                        ✕
                      </button>
                    </>,
                  ),
                )
              ) : (
                <div class="muted">—</div>
              )}
            </div>{' '}
            <div class="gamepicker-col">
              <div class="muted" style="margin-bottom:0.6rem">
                {tr('gameOut') ?? ''}
              </div>
              {available.length ? (
                available.map((id) =>
                  pickRow(
                    id,
                    <button
                      class="mini"
                      onClick={actions.pickClick}
                      data-pick={'add:' + id}
                    >
                      +
                    </button>,
                  ),
                )
              ) : (
                <div class="muted">Все игры в списке.</div>
              )}
            </div>
          </div>{' '}
          <div class="gamepicker-foot">
            <button
              id="gamePickerDone"
              onClick={actions.gamePickerDoneClick}
              class="ghost"
            >
              {tr('gameDone') ?? ''}
            </button>
          </div>
        </div>
      </div>
    );
  }

  function renderIntro(round, game) {
    return (
      <div class="intro-wrap">
        <p class="muted">{tr('introTitle') ?? ''}</p>{' '}
        <p class="gold" style="font-size:1.35rem;margin-top:0.6rem">
          {(game.subtitle || round.subtitle || '') ?? ''}
        </p>{' '}
        <div style="margin-top:1.2rem">
          <button
            id="skipIntro"
            onClick={actions.skipIntroClick}
            class="skip-btn"
          >
            {tr('skipIntro') ?? ''}
          </button>
        </div>
      </div>
    );
  }

  function renderTutorial(round) {
    if (round.tutorialText) {
      return renderTextTutorial(round);
    }
    const url = round.tutorialUrl || '/assets/tutorials/test_tutorial.mp4';
    return (
      <div class="tutorial-wrap">
        <video
          id="tutorialVideo"
          src={url ?? ''}
          autoplay
          playsinline
          controls
        />{' '}
        <div style="margin-top:0.9rem">
          <button
            id="skipTutorial"
            onClick={actions.skipTutorialClick}
            class="skip-btn"
          >
            {tr('tutorialSkip') ?? ''}
          </button>
        </div>
      </div>
    );
  }

  function renderTextTutorial(round) {
    const tt = round.tutorialText;
    const words = (tt.text || '').split(/\s+/).filter(Boolean);
    return (
      <div class="tutorial-wrap text-mode">
        <div class="eyebrow gold" style="font-size:1rem;margin-bottom:0.3rem">
          {(tt.title || '') ?? ''}
        </div>{' '}
        <div
          class="tutorial-text"
          id="tutorialText"
          data-words={JSON.stringify(words) ?? ''}
        />
        {tt.hint ? <div class="tutorial-hint">{tt.hint ?? ''}</div> : ''}
        {tt.example ? (
          <div class="tutorial-example">
            <div class="muted" style="margin-bottom:0.3rem">
              {tr('textTutorialExample') ?? ''}
            </div>
            {tt.example.split('\n').map((line, i) => (
              <>
                {i > 0 && <br />}
                {line}
              </>
            ))}
          </div>
        ) : (
          ''
        )}
        <div style="margin-top:1rem">
          <button
            id="skipTutorial"
            onClick={actions.skipTutorialClick}
            class="skip-btn"
          >
            {tr('tutorialSkip') ?? ''}
          </button>
        </div>
      </div>
    );
  }

  function renderRecital(round) {
    const entry = round.recitalEntry;
    if (!entry) return <p class="muted">{tr('listenAnswers') ?? ''}</p>;
    return (
      <div class="recital-stage">
        <div class="recital-card" data-speaking="true">
          {entry.drawing ? (
            <img class="drawing" src={entry.drawing ?? ''} alt="" />
          ) : (
            ''
          )}
          <div class="recital-author gold">{(entry.author || '') ?? ''}</div>{' '}
          <div class="recital-text">{(entry.text || '') ?? ''}</div>
        </div>{' '}
        <div style="margin-top:1rem">
          <button
            id="skipRecital"
            onClick={actions.skipRecitalClick}
            class="ghost"
          >
            {tr('skipRecital') ?? ''}
          </button>
        </div>
      </div>
    );
  }

  function renderAwaitJudge() {
    return (
      <div class="recital-stage">
        <div class="await-judge-card recital-card" data-speaking="true">
          <div class="recital-author gold">{tr('judge') ?? ''}</div>{' '}
          <div class="recital-text">{tr('awaitJudgeAnnounce') ?? ''}</div>
        </div>{' '}
        <div style="margin-top:1rem">
          <button
            id="skipAwaitJudge"
            onClick={actions.skipAwaitJudgeClick}
            class="ghost"
          >
            {tr('skipAwaitJudge') ?? ''}
          </button>
        </div>
      </div>
    );
  }

  function winnerRevealAnswer(round) {
    if (!round?.winnerId) return '';
    if (round.type === 'naturalProphecies') {
      const hit = (round.results || []).find((r) => r.id === round.winnerId);
      return hit?.text || '';
    }
    if (round.type === 'brandDivination') {
      const hit =
        (round.assignments || []).find((a) => a.playerId === round.winnerId) ||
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

  function renderReveal(round) {
    const winner = playerById(round.winnerId);
    if (!winner) return '';
    const title =
      round.type === 'naturalProphecies'
        ? tr('favLieIs', winner.nickname)
        : tr('winnerIs', winner.nickname);
    const answer = winnerRevealAnswer(round);
    const joke = pickScoreboardJoke(state);
    const isAi = state.aiJudge || state.judgeId === 'AI';
    const judge = playerById(state.judgeId);
    const judgeName = isAi ? tr('aiJudgeName') : judge?.nickname || '…';
    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyleIfNeeded()}>
        <div class="topbar">
          <div>
            <div class="brand-line brand">Harry Balenciaga</div>{' '}
            <div class="muted">
              {tr('round') ?? ''} {state.currentRound}/{state.roundCount}
            </div>
          </div>{' '}
          <div class="room-pill">
            <div class="muted">{tr('judge') ?? ''}</div>{' '}
            <div style="display:flex;align-items:center;gap:0.6rem">
              {judge ? (
                <img class="char" src={judge.character ?? ''} alt="" />
              ) : (
                <div
                  class="char"
                  style="display:grid;place-items:center;font-size:1.4rem"
                >
                  ✦
                </div>
              )}
              <div class="code" style="font-size:1.6rem;letter-spacing:0">
                {judgeName ?? ''}
              </div>{' '}
              <RoundTimer />
            </div>
          </div>
        </div>{' '}
        <div class="reveal-wrap" data-speaking="true">
          <div class="reveal-hero" id="revealHero">
            <div class="winner-bust">
              {winner.character ? (
                <img src={winner.character ?? ''} alt="" />
              ) : (
                ''
              )}
              {round.aiVerdict ? (
                <div class="ai-verdict reveal-verdict">
                  <div class="muted" style="margin-bottom:0.35rem">
                    {tr('aiSays') ?? ''}
                  </div>
                  {round.aiVerdict ?? ''}
                </div>
              ) : (
                ''
              )}
            </div>{' '}
            <div class="winner-name gold" id="revealName">
              {winner.nickname ?? ''}
            </div>{' '}
            <div class="muted reveal-title">{title ?? ''}</div>
            {joke ? (
              <div class="reveal-joke" data-speaking="true">
                {joke ?? ''}
              </div>
            ) : (
              ''
            )}
          </div>{' '}
          <div class="reveal-answer" id="revealAnswer">
            <div class="eyebrow">{tr('winnerAnswer') ?? ''}</div>{' '}
            <div class="reveal-answer-card">
              {round.type === 'naturalProphecies' ? (
                <div class="recital-author gold">{tr('truth') ?? ''}</div>
              ) : (
                ''
              )}
              <div class="reveal-answer-text">{answer ?? ''}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function renderWinnerHero(round) {
    const winner = playerById(round.winnerId);
    if (!winner) return '';
    const title =
      round.type === 'naturalProphecies'
        ? tr('favLieIs', winner.nickname)
        : tr('winnerIs', winner.nickname);
    return (
      <div class="winner-hero" data-speaking="true">
        <div class="eyebrow">{tr('roundWinner') ?? ''}</div>
        {winner.character ? <img src={winner.character ?? ''} alt="" /> : ''}
        <h2 class="gold">{winner.nickname ?? ''}</h2>{' '}
        <div class="muted">{title ?? ''}</div>
      </div>
    );
  }

  function renderScoreboard(round) {
    const rows =
      round.leaderboard ||
      [...(state.players || [])]
        .sort((a, b) => b.score - a.score)
        .map((p, i) => ({ ...p, place: i + 1 }));
    const joke = pickScoreboardJoke(state);
    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyleIfNeeded()}>
        <div class="stage-shell scoreboard-shell">
          <div class="eyebrow">
            {tr('round') ?? ''} {state.currentRound}/{state.roundCount}
          </div>{' '}
          <h1 class="prompt-speak">{tr('stages.scoreboard') ?? ''}</h1>{' '}
          <div class="meta-row">
            <RoundTimer />
          </div>
          {round.winnerId ? renderWinnerHero(round) : ''}
          {joke ? (
            <p class="scoreboard-joke" data-speaking="true">
              {joke ?? ''}
            </p>
          ) : (
            ''
          )}
          <div class="scores scoreboard-pop">
            {rows.map((p) => (
              <div
                class={
                  'score-row ' +
                  (p.place <= 3 ? 'goldish' : '') +
                  ' ' +
                  (p.id === round.winnerId ? 'winner' : '')
                }
              >
                <img src={p.character ?? ''} alt="" />{' '}
                <div>
                  <strong>
                    #{p.place} {p.nickname ?? ''}
                  </strong>
                </div>{' '}
                <div
                  class="gold"
                  style="font-family:var(--display);font-size:1.4rem"
                >
                  {p.score}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  function renderSelector(round) {
    const options = round.selectorOptions || [];
    const target = round.nextGameTitle || '';
    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyleIfNeeded()}>
        <div class="stage-shell">
          <div class="eyebrow">{tr('nextGame') ?? ''}</div>{' '}
          <div
            class="selector-wrap"
            id="gameSelector"
            data-target={target ?? ''}
          >
            <div class="selector-window">
              <div class="selector-reel" id="selectorReel">
                {options.concat(options).map((o) => (
                  <div class="selector-item">{o.title ?? ''}</div>
                ))}
              </div>
            </div>{' '}
            <div class="selector-final gold" id="selectorFinal" hidden>
              {target ?? ''}
            </div>
          </div>{' '}
          <div class="meta-row">
            <RoundTimer />
          </div>
        </div>
      </div>
    );
  }

  function renderAnswerGame(round) {
    if (round.stage === 'answer' || round.stage === 'awaitJudge') {
      if (round.stage === 'awaitJudge') return '';
      const wait = !round.answersOpen
        ? tr('listenQuestion')
        : round.type === 'designMaker'
          ? tr('inventPotion')
          : round.type === 'ministryDesign'
            ? tr('explainLaw')
            : tr('writing');
      return (
        <>
          {round.ingredients ? (
            <div class="entries" style="margin-top:1rem">
              {round.ingredients.map((ing) => (
                <div class="entry">
                  <div class="text">{ing ?? ''}</div>
                </div>
              ))}
            </div>
          ) : (
            ''
          )}
          <p class="muted" style="margin-top:1.5rem">
            {wait ?? ''}
          </p>
        </>
      );
    }
    const entries = round.entries || [];
    return (
      <div class="entries">
        {entries.map((e) => (
          <div class={'entry ' + (e.isWinner ? 'winner' : '')}>
            {e.drawing ? (
              <img class="drawing" src={e.drawing ?? ''} alt="" />
            ) : (
              ''
            )}
            <div class="text" style="white-space:pre-wrap">
              {e.text ?? ''}
            </div>{' '}
            <div class="muted" style="margin-top:0.6rem">
              ♥ {e.favCount || 0}
              {e.author ? ` · ${e.author ?? ''}` : ''}
              {e.isWinner ? ` · ${tr('winner') ?? ''}` : ''}
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderAiReporter(round) {
    if (round.stage === 'generating') {
      return (
        <p class="muted" style="margin-top:1.5rem">
          {tr('aiReporterGenerating') ?? ''}
        </p>
      );
    }
    if (
      round.stage === 'reading' ||
      (round.stage === 'answer' && !round.answersOpen)
    ) {
      return (
        <>
          <div class="entries">
            {(round.questions || []).map((q, i) => (
              <div class="entry">
                <div class="text">
                  {i + 1}. {q ?? ''}
                </div>
              </div>
            ))}
          </div>{' '}
          <p class="muted" style="margin-top:1rem">
            {tr('listenQuestion') ?? ''}
          </p>
        </>
      );
    }
    if (round.stage === 'answer') {
      return (
        <>
          <div class="entries">
            {(round.questions || []).map((q, i) => (
              <div class="entry">
                <div class="text">
                  {i + 1}. {q ?? ''}
                </div>
              </div>
            ))}
          </div>{' '}
          <p class="muted" style="margin-top:1rem">
            {tr('writing') ?? ''}
          </p>
        </>
      );
    }
    if (
      (round.stage === 'vote' || round.stage === 'reveal') &&
      (round.questions || []).length
    ) {
      return (
        <>
          <div class="entries" style="margin-bottom:1rem">
            {(round.questions || []).map((q, i) => (
              <div class="entry">
                <div class="text">
                  {i + 1}. {q ?? ''}
                </div>
              </div>
            ))}
          </div>
          {renderAnswerGame(round)}
        </>
      );
    }
    if (round.stage === 'awaitJudge') return '';
    return renderAnswerGame(round);
  }

  function renderPress(round) {
    if (round.stage === 'ask') {
      return (
        <p class="muted" style="margin-top:1.5rem">
          {(!round.answersOpen
            ? tr('listenQuestion')
            : tr('reportersAsking')) ?? ''}
          <br />
          <span class="gold">
            {tr('darkLord') ?? ''}: {(round.darkLordName || '') ?? ''}
          </span>
        </p>
      );
    }
    if (round.stage === 'answer' || round.stage === 'awaitJudge') {
      if (round.stage === 'awaitJudge') return '';
      return (
        <>
          <div class="entries">
            {(round.questions || []).map((q) => (
              <div class="entry">
                <div class="text">{q.text ?? ''}</div>
              </div>
            ))}
          </div>{' '}
          <p class="muted" style="margin-top:1rem">
            {(!round.answersOpen
              ? tr('listenQuestion')
              : tr('darkLordAnswering')) ?? ''}
          </p>
        </>
      );
    }
    return (
      <div class="entries">
        {(round.entries || []).map((e) => (
          <div class={'entry ' + (e.isWinner ? 'winner' : '')}>
            <div class="muted">{(e.question || '') ?? ''}</div>{' '}
            <div class="text" style="margin-top:0.45rem">
              {(e.answer || e.text || '') ?? ''}
            </div>{' '}
            <div class="muted" style="margin-top:0.6rem">
              ♥ {e.favCount || 0}
              {e.author ? ` · ${e.author ?? ''}` : ''}
              {e.isWinner ? ` · ${tr('winner') ?? ''}` : ''}
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderFibbage(round) {
    if (round.stage === 'lie') {
      return (
        <p class="muted" style="margin-top:1.5rem">
          {(!round.answersOpen ? tr('listenQuestion') : tr('forging')) ?? ''}
        </p>
      );
    }
    if (round.stage === 'guess') {
      return (
        <div class="entries">
          {(round.options || []).map((o) => (
            <div class="entry">
              <div class="text">{o.text ?? ''}</div>
            </div>
          ))}
        </div>
      );
    }
    return (
      <>
        <div class="entries">
          {(round.results || []).map((o) => (
            <div class={'entry ' + (o.isTruth ? 'winner' : '')}>
              <div class="text">{o.text ?? ''}</div>{' '}
              <div class="muted" style="margin-top:0.55rem">
                {o.isTruth ? (tr('truth') ?? '') : (o.author ?? '')}
                {o.pickedBy?.length
                  ? ` · ${tr('fooled') ?? ''}: ${o.pickedBy.join(', ') ?? ''}`
                  : ''}
              </div>
            </div>
          ))}
        </div>
        {round.winnerId ? (
          <p class="gold" style="margin-top:1rem">
            {tr('judgeFavLie') ?? ''}{' '}
            {(playerById(round.winnerId)?.nickname || '') ?? ''}
          </p>
        ) : (
          <p class="muted" style="margin-top:1rem">
            {tr('judgeLie') ?? ''}
          </p>
        )}
      </>
    );
  }

  function formatBrandQA(qa) {
    return (qa || []).map((item) => (
      <div>
        <span>{item.q ?? ''}</span>:{' '}
        <strong>{item.a ? (tr('yes') ?? '') : (tr('no') ?? '')}</strong>
      </div>
    ));
  }

  function renderBrand(round) {
    if (round.stage === 'answer') {
      return (
        <p class="muted" style="margin-top:1.5rem">
          {(!round.answersOpen ? tr('listenQuestion') : tr('brandCommune')) ??
            ''}
        </p>
      );
    }
    if (round.stage === 'guess') {
      return (
        <>
          <div class="entries">
            {(round.publicAnswers || []).map((a) => (
              <div class="entry">
                <div class="muted">{a.nickname ?? ''}</div>{' '}
                <div class="brand-qa">{formatBrandQA(a.qa)}</div>
              </div>
            ))}
          </div>{' '}
          <p class="muted" style="margin-top:1rem">
            {tr('guessBrandsTv') ?? ''}
          </p>
        </>
      );
    }
    return (
      <div class="scores">
        {(round.guessResults || []).map((r) => (
          <div class="score-row">
            <img src={(playerById(r.playerId)?.character || '') ?? ''} alt="" />{' '}
            <div>
              <strong>{r.nickname ?? ''}</strong>{' '}
              <div class="muted">
                {r.brand ?? ''} · {tr('answerHits') ?? ''} {r.answerScore}
              </div>
            </div>{' '}
            <div class="muted">
              {((r.guessedBy || []).join(', ') || tr('nobodyGuessed')) ?? ''}
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderDuel(round) {
    const duel = round.duel;
    if (!duel) return '';
    if (round.stage === 'answer') {
      return (
        <>
          <div class="duel-versus">
            <div class="duel-athlete">{(duel.aName || '…') ?? ''}</div>{' '}
            <div class="duel-vs">VS</div>{' '}
            <div class="duel-athlete">{(duel.bName || '…') ?? ''}</div>
          </div>{' '}
          <p class="muted" style="margin-top:1rem">
            {(!round.answersOpen ? tr('listenQuestion') : tr('duelWar')) ?? ''}
          </p>
        </>
      );
    }
    if (round.stage === 'vote') {
      return (
        <>
          <div class="duel-bracket">
            {duelCard(duel.aId, duel.aName, duel.aText, duel.aFav, false)}
            <div class="duel-vs">VS</div>
            {duelCard(duel.bId, duel.bName, duel.bText, duel.bFav, false)}
          </div>{' '}
          <p class="muted" style="margin-top:1rem">
            {tr('duelPickHint') ?? ''}
          </p>
        </>
      );
    }
    return '';
  }

  function duelCard(id, name, text, votes, isWinner) {
    return (
      <div class={'duel-card ' + (isWinner ? 'winner' : '')}>
        <div class="duel-athlete gold">
          {(name || '…') ?? ''}
          {isWinner ? ` · ${tr('winner') ?? ''}` : ''}
        </div>{' '}
        <div class="duel-text">{(text || '…') ?? ''}</div>
        {votes != null ? <div class="duel-count">♥ {votes}</div> : ''}
      </div>
    );
  }

  function renderDuelReveal(round) {
    const duel = round.duel;
    const judge = playerById(state.judgeId);
    if (!duel) return '';
    const aWinner = duel.aId === round.winnerId;
    const bWinner = duel.bId === round.winnerId;
    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyleIfNeeded()}>
        <div class="topbar">
          <div>
            <div class="brand-line brand">Harry Balenciaga</div>{' '}
            <div class="muted">
              {tr('round') ?? ''} {state.currentRound}/{state.roundCount}
            </div>
          </div>{' '}
          <div class="room-pill">
            <div class="muted">{tr('duelWar') ?? ''}</div>{' '}
            <div class="code" style="font-size:1.6rem;letter-spacing:0">
              VS
            </div>{' '}
            <RoundTimer />
          </div>
        </div>{' '}
        <div class="reveal-wrap" data-speaking="true">
          <div class="duel-bracket reveal">
            {duelCard(
              duel.aId,
              duel.aName,
              duel.aText,
              duel.aFav,
              !duel.tied && aWinner,
            )}
            <div class="duel-vs">{duel.tied ? 'TIE' : 'VS'}</div>
            {duelCard(
              duel.bId,
              duel.bName,
              duel.bText,
              duel.bFav,
              !duel.tied && bWinner,
            )}
          </div>
          {duel.tied
            ? renderWinnerHero(round)
            : renderDuelWinnerHero(round, duel)}
        </div>
      </div>
    );
  }

  function renderDuelWinnerHero(round, duel) {
    const winner = playerById(round.winnerId);
    if (!winner) return '';
    return (
      <div class="winner-hero" data-speaking="true">
        <div class="eyebrow">{tr('roundWinner') ?? ''}</div>
        {winner.character ? <img src={winner.character ?? ''} alt="" /> : ''}
        <h2 class="gold">{winner.nickname ?? ''}</h2>{' '}
        <div class="muted">{tr('duelRewardTip') ?? ''}</div>
      </div>
    );
  }

  function renderPercent(round) {
    if (round.stage === 'percent') {
      return (
        <p class="muted" style="margin-top:1.5rem">
          {(!round.answersOpen ? tr('listenQuestion') : tr('percentHint')) ??
            ''}
        </p>
      );
    }
    if (round.stage === 'percentresult') {
      const rows = round.percentResults || [];
      const winners = round.percentWinners || [];
      return (
        <>
          <div class="percent-big">
            <div class="eyebrow">{tr('percentAnswerIs') ?? ''}</div>{' '}
            <div class="percent-correct">{round.percentAnswer}%</div>
          </div>{' '}
          <div class="scores">
            {rows.map((r) => (
              <div
                class={
                  'score-row ' +
                  (winners.includes(r.playerId) ? 'winner goldish' : '')
                }
              >
                <img src={(r.character || '') ?? ''} alt="" />{' '}
                <div>
                  <strong>{r.nickname ?? ''}</strong>{' '}
                  <div class="muted">{r.guess}%</div>
                </div>{' '}
                <div class="muted">
                  {tr('percentDiff') ?? ''} {r.diff}%
                </div>{' '}
                <div
                  class="gold"
                  style="font-family:var(--display);font-size:1.3rem"
                >
                  {r.points} ♥
                </div>
              </div>
            ))}
          </div>
        </>
      );
    }
    return '';
  }

  function renderFinale() {
    const data = finale || {
      winners: [...(state.players || [])]
        .sort((a, b) => b.score - a.score)
        .map((p, i) => ({ ...p, place: i + 1 })),
      favouriteTop: [],
    };
    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyle()}>
        <div class="stage-shell">
          <div class="eyebrow">{tr('finaleEyebrow') ?? ''}</div>{' '}
          <h1>{tr('finaleTitle') ?? ''}</h1>{' '}
          <div class="scores">
            {(data.winners || []).map((p) => (
              <div class={'score-row ' + (p.place <= 3 ? 'goldish' : '')}>
                <img src={p.character ?? ''} alt="" />{' '}
                <div>
                  <strong>
                    #{p.place} {p.nickname ?? ''}
                  </strong>{' '}
                  <div class="muted">
                    {p.favouritesReceived || 0} {tr('favourites') ?? ''}
                  </div>
                </div>{' '}
                <div
                  class="gold"
                  style="font-family:var(--display);font-size:1.4rem"
                >
                  {p.score}
                </div>
              </div>
            ))}
          </div>{' '}
          <h2 style="margin-top:2rem" class="gold">
            {tr('topFavourites') ?? ''}
          </h2>{' '}
          <div class="scores">
            {renderList(data.favouriteTop || [], (p) => (
              <div class="score-row">
                <img src={p.character ?? ''} alt="" />{' '}
                <div>
                  <strong>
                    #{p.place} {p.nickname ?? ''}
                  </strong>
                </div>{' '}
                <div>♥ {p.favouritesReceived}</div>
              </div>
            )) || <p class="muted">{tr('noFavourites') ?? ''}</p>}
          </div>
        </div>
      </div>
    );
  }

  function renderMinigame() {
    const round = state.round || {};
    const judge = playerById(state.judgeId);
    const game = state.currentGame || {};
    const stageLabel = tr(`stages.${round.stage}`) || round.stage;
    const isAi = state.aiJudge || state.judgeId === 'AI';
    const judgeName = isAi ? tr('aiJudgeName') : judge?.nickname || '…';
    const darkLord = round.darkLordId ? playerById(round.darkLordId) : null;
    const speakingPrompt = needsPromptSpeech(round);

    if (round.stage === 'scoreboard') return renderScoreboard(round);
    if (round.stage === 'selector') return renderSelector(round);
    if (round.stage === 'reveal' && round.winnerId) {
      if (round.type === 'duelAnswers') return renderDuelReveal(round);
      return renderReveal(round);
    }

    let body = '';
    if (round.stage === 'intro') body = renderIntro(round, game);
    else if (round.stage === 'tutorial') body = renderTutorial(round);
    else if (round.stage === 'recital') body = renderRecital(round);
    else if (round.stage === 'awaitJudge') body = renderAwaitJudge(round);
    else if (round.type === 'aiReporter') body = renderAiReporter(round);
    else if (
      round.type === 'luxuryCharms' ||
      round.type === 'fashionAgainst' ||
      round.type === 'designMaker' ||
      round.type === 'ministryDesign'
    )
      body = renderAnswerGame(round);
    else if (round.type === 'pressConference') body = renderPress(round);
    else if (round.type === 'naturalProphecies') body = renderFibbage(round);
    else if (round.type === 'brandDivination') body = renderBrand(round);
    else if (round.type === 'duelAnswers') body = renderDuel(round);
    else if (round.type === 'percentPoll') body = renderPercent(round);

    const headline =
      round.stage === 'intro' || round.stage === 'tutorial'
        ? game.title || round.title || ''
        : round.stage === 'recital'
          ? tr('listenAnswers')
          : round.stage === 'awaitJudge'
            ? round.prompt || game.subtitle || tr('awaitJudgeAnnounce')
            : round.prompt || game.subtitle || '';

    const verdictLabel = isAi ? tr('aiSays') : tr('judgeSays');
    const hideProgress = [
      'tutorial',
      'intro',
      'generating',
      'reading',
      'recital',
      'awaitJudge',
      'scoreboard',
      'selector',
      'answer',
      'ask',
      'lie',
    ].includes(round.stage);

    return (
      <div class={sameScreen ? 'tv' : 'tv rise'} style={bgStyleIfNeeded()}>
        <div class="topbar">
          <div>
            <div class="brand-line brand">Harry Balenciaga</div>{' '}
            <div class="muted">
              {tr('round') ?? ''} {state.currentRound}/{state.roundCount} ·{' '}
              {tr('room') ?? ''} {state.code ?? ''}
              {state.round?.subRound
                ? ` · ${tr('subRoundLabel', state.round.subRound, state.round.subRoundsTotal) ?? ''}`
                : ''}
            </div>
            {isAi ? (
              <div class="gold" style="margin-top:0.35rem">
                {tr('aiTwist') ?? ''}
              </div>
            ) : (
              ''
            )}
            {darkLord ? (
              <div class="gold" style="margin-top:0.35rem">
                {tr('darkLord') ?? ''}: {darkLord.nickname ?? ''}
              </div>
            ) : (
              ''
            )}
          </div>{' '}
          <div class="room-pill">
            <div class="muted">{tr('judge') ?? ''}</div>{' '}
            <div style="display:flex;align-items:center;gap:0.6rem">
              {judge ? (
                <img class="char" src={judge.character ?? ''} alt="" />
              ) : (
                <div
                  class="char"
                  style="display:grid;place-items:center;font-size:1.4rem"
                >
                  ✦
                </div>
              )}
              <div class="code" style="font-size:1.6rem;letter-spacing:0">
                {judgeName ?? ''}
              </div>
            </div>
          </div>
        </div>{' '}
        <section
          class={
            'stage-shell ' +
            (round.stage === 'tutorial' || round.stage === 'intro'
              ? 'tutorial-mode'
              : '')
          }
        >
          <div class="eyebrow">{(game.title || round.title || '') ?? ''}</div>{' '}
          <h1
            data-speaking={
              speakingPrompt || round.stage === 'intro' ? 'true' : undefined
            }
            class="prompt-speak"
          >
            {headline ?? ''}
          </h1>{' '}
          <div class="meta-row">
            <RoundTimer /> <div>{stageLabel ?? ''}</div>
            {round.stage === 'recital' ? (
              <div>
                {(round.recitalIndex || 0) + 1}/{round.recitalTotal || 0}
              </div>
            ) : (
              ''
            )}
            {round.submittedCount != null && !hideProgress ? (
              <div>
                {round.submittedCount}/{round.needed}
              </div>
            ) : (
              ''
            )}
          </div>
          {speakingPrompt ? (
            <div style="margin-top:0.75rem">
              <button
                id="skipReading"
                onClick={actions.skipReadingClick}
                class="ghost"
              >
                {tr('skipReading') ?? ''}
              </button>
            </div>
          ) : (
            ''
          )}
          {round.aiPending && !round.aiVerdict ? (
            <p class="gold" style="margin-top:1rem">
              {tr('aiThinking') ?? ''}
            </p>
          ) : (
            ''
          )}
          {round.aiVerdict ? (
            <div class="ai-verdict">
              <div class="muted" style="margin-bottom:0.35rem">
                {verdictLabel ?? ''}
              </div>
              {round.aiVerdict ?? ''}
            </div>
          ) : (
            ''
          )}
          {body}
        </section>
      </div>
    );
  }

  return {
    renderPauseBtn,
    renderPauseOverlay,
    BgmIsland,
    renderLobby,
    renderMinigame,
    renderFinale,
  };
}
