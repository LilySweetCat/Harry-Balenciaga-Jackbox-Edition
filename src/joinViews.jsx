import { renderList, tr } from './ui';

export function createJoinViews({
  state,
  finale,
  draft,
  loadSession,
  form,
  currentMe,
  actions,
  drawingCanvas,
}) {
  function verdictTip(round) {
    if (!round?.aiVerdict) return '';
    const label = state.aiJudge ? tr('aiSays') : tr('judgeSays');
    return (
      <div class="tip">
        {label}: {round.aiVerdict}
      </div>
    );
  }

  function renderJoinForm() {
    return (
      <div class="join-wrap rise">
        <div class="brand">
          Harry
          <br />
          Balenciaga
        </div>{' '}
        <p class="muted">{tr('enterCode') ?? ''}</p>{' '}
        <form class="form" id="joinForm" onSubmit={actions.joinFormSubmit}>
          <input
            id="code"
            maxlength="4"
            placeholder={tr('roomCode') ?? ''}
            v-model={form.code}
            autocomplete="off"
            required
          />{' '}
          <input
            id="nick"
            maxlength="16"
            placeholder={tr('nickname') ?? ''}
            v-model={form.nickname}
            autocomplete="off"
            required
          />{' '}
          <button type="submit">{tr('join') ?? ''}</button>
        </form>
      </div>
    );
  }

  function renderLobbyWait() {
    const self = currentMe();
    const code = state?.code || loadSession()?.code || '';
    const count = state?.players?.length || 1;
    return (
      <div class="join-wrap rise">
        <div class="badge">
          {tr('room') ?? ''} {code ?? ''}
        </div>{' '}
        <div class="me-card panel">
          <img class="char lg" src={self.character ?? ''} alt="" />{' '}
          <div>
            <div class="brand" style="font-size:1.5rem">
              {self.nickname ?? ''}
            </div>{' '}
            <div class="muted">{tr('characterAssigned') ?? ''}</div>
          </div>
        </div>{' '}
        <div class="waiting gold">{tr('gameAboutToStart') ?? ''}</div>{' '}
        <div class="muted" style="text-align:center;margin-top:0.5rem">
          {count}/8
        </div>
      </div>
    );
  }

  function lockedAnswerBody() {
    return <div class="waiting">{tr('listenQuestion') ?? ''}</div>;
  }

  function renderGame() {
    const round = state.round || {};
    const self = currentMe();
    const stageLabel = tr(`stages.${round.stage}`) || round.stage || '';
    const judgeNote = state.youAreJudge ? (
      <div class="judge-banner">{tr('youAreJudge') ?? ''}</div>
    ) : state.youAreDarkLord ? (
      <div class="judge-banner">{tr('youAreDarkLord') ?? ''}</div>
    ) : state.aiJudge ? (
      <div class="judge-banner">{tr('aiTwist') ?? ''}</div>
    ) : (
      ''
    );

    let body = <div class="waiting">{tr('standBy') ?? ''}</div>;
    if (round.stage === 'intro')
      body = <div class="waiting">{tr('introTitle') ?? ''}</div>;
    else if (round.stage === 'tutorial')
      body = <div class="waiting">{tr('tutorialWatch') ?? ''}</div>;
    else if (round.stage === 'recital')
      body = <div class="waiting">{tr('recitalWatch') ?? ''}</div>;
    else if (round.stage === 'awaitJudge')
      body = <div class="waiting">{tr('awaitJudgeWatch') ?? ''}</div>;
    else if (round.stage === 'scoreboard')
      body = <div class="waiting">{tr('scoreboardWatch') ?? ''}</div>;
    else if (round.stage === 'selector')
      body = <div class="waiting">{tr('selectorWatch') ?? ''}</div>;
    else if (round.stage === 'generating' || round.stage === 'reading')
      body = lockedAnswerBody();
    else if (round.type === 'luxuryCharms') body = renderQuiplash(round);
    else if (round.type === 'fashionAgainst') body = renderFashion(round);
    else if (round.type === 'designMaker') body = renderDesignMaker(round);
    else if (round.type === 'ministryDesign') body = renderMinistry(round);
    else if (round.type === 'aiReporter') body = renderAiReporter(round);
    else if (round.type === 'pressConference') body = renderPress(round);
    else if (round.type === 'naturalProphecies') body = renderFibbage(round);
    else if (round.type === 'brandDivination') body = renderBrand(round);
    else if (round.type === 'duelAnswers') body = renderDuel(round);
    else if (round.type === 'percentPoll') body = renderPercent(round);

    return (
      <div class="join-wrap rise">
        <div class="badge">
          {tr('round') ?? ''} {state.currentRound}/{state.roundCount} ·{' '}
          {stageLabel ?? ''} · {round.timeLeft ?? ''}s
        </div>
        {state.paused ? (
          <div class="pause-indicator">{tr('gamePaused') ?? ''}</div>
        ) : (
          ''
        )}
        {judgeNote}
        <div class="me-card">
          <img class="char" src={self.character ?? ''} alt="" />{' '}
          <div>
            <strong>{self.nickname ?? ''}</strong>{' '}
            <div class="muted">
              {self.score || 0} {tr('pts') ?? ''}
            </div>
          </div>
        </div>{' '}
        <div class="prompt">
          {(round.stage === 'tutorial'
            ? state.currentGame?.title || ''
            : round.prompt || '') ?? ''}
        </div>
        {body}
      </div>
    );
  }

  function renderQuiplash(round) {
    if (state.youAreJudge) {
      if (round.stage === 'vote') return renderJudgeVote(round);
      if (round.stage === 'answer')
        return <div class="waiting">{tr('sipTea') ?? ''}</div>;
      return <div class="waiting">{tr('revealTv') ?? ''}</div>;
    }
    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.mySubmitted)
        return <div class="waiting">{tr('submitted') ?? ''}</div>;
      return (
        <div class="stack">
          <textarea
            id="answer"
            onInput={actions.answerInput}
            rows="3"
            maxlength="120"
            placeholder={tr('cursedCharm') ?? ''}
            value={draft.text ?? ''}
          />{' '}
          <button id="submitAnswer" onClick={actions.submitAnswerClick}>
            {tr('submit') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'vote') return renderFavouriteVote(round);
    if (round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    if (round.aiPending)
      return <div class="waiting">{tr('aiThinking') ?? ''}</div>;
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderFashion(round) {
    if (state.youAreJudge) {
      if (round.stage === 'vote') return renderJudgeVote(round);
      if (round.stage === 'answer')
        return <div class="waiting">{tr('admireDisasters') ?? ''}</div>;
      return <div class="waiting">{tr('revealTv') ?? ''}</div>;
    }
    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.mySubmitted)
        return <div class="waiting">{tr('designSubmitted') ?? ''}</div>;
      return (
        <div class="stack">
          <div class="tip">{tr('drawTip') ?? ''}</div>{' '}
          <textarea
            id="answer"
            onInput={actions.answerInput}
            rows="2"
            maxlength="120"
            placeholder={tr('slogan') ?? ''}
            value={draft.text ?? ''}
          />{' '}
          <div class="draw-wrap">
            <canvas ref={drawingCanvas} id="draw" width="360" height="360" />{' '}
            <div class="draw-tools">
              <button type="button" class="ghost" id="clearDraw">
                {tr('clear') ?? ''}
              </button>
            </div>
          </div>{' '}
          <button id="submitAnswer" onClick={actions.submitAnswerClick}>
            {tr('submitLook') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'vote') return renderFavouriteVote(round);
    if (round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    if (round.aiPending)
      return <div class="waiting">{tr('aiThinking') ?? ''}</div>;
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderDesignMaker(round) {
    if (state.youAreJudge) {
      if (round.stage === 'vote') return renderJudgeVote(round);
      if (round.stage === 'answer')
        return <div class="waiting">{tr('sipTea') ?? ''}</div>;
      return <div class="waiting">{tr('revealTv') ?? ''}</div>;
    }
    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.mySubmitted)
        return <div class="waiting">{tr('submitted') ?? ''}</div>;
      return (
        <div class="stack">
          <div class="tip">{tr('inventPotion') ?? ''}</div>
          {(round.ingredients || []).map((ing) => (
            <div class="panel">{ing ?? ''}</div>
          ))}
          <textarea
            id="answer"
            onInput={actions.answerInput}
            rows="3"
            maxlength="120"
            placeholder={tr('inventPotionPh') ?? ''}
            value={draft.text ?? ''}
          />{' '}
          <button id="submitAnswer" onClick={actions.submitAnswerClick}>
            {tr('submit') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'vote') return renderFavouriteVote(round);
    if (round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderMinistry(round) {
    if (state.youAreJudge) {
      if (round.stage === 'vote') return renderJudgeVote(round);
      if (round.stage === 'answer')
        return <div class="waiting">{tr('sipTea') ?? ''}</div>;
      return <div class="waiting">{tr('revealTv') ?? ''}</div>;
    }
    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.mySubmitted)
        return <div class="waiting">{tr('submitted') ?? ''}</div>;
      return (
        <div class="stack">
          <div class="tip">{tr('explainLaw') ?? ''}</div>{' '}
          <textarea
            id="answer"
            onInput={actions.answerInput}
            rows="3"
            maxlength="120"
            placeholder={tr('explainLawPh') ?? ''}
            value={draft.text ?? ''}
          />{' '}
          <button id="submitAnswer" onClick={actions.submitAnswerClick}>
            {tr('submit') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'vote') return renderFavouriteVote(round);
    if (round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderAiReporter(round) {
    const qs = round.questions || [];
    const questionsBlock = qs.length ? (
      <div class="stack">
        <div class="muted">{tr('aiReporterQuestions') ?? ''}</div>
        {qs.map((q, i) => (
          <div class="panel">
            {i + 1}. {q ?? ''}
          </div>
        ))}
      </div>
    ) : (
      ''
    );

    if (state.youAreJudge) {
      if (round.stage === 'vote') {
        return (
          <>
            {questionsBlock}
            {renderJudgeVote(round)}
          </>
        );
      }
      if (
        round.stage === 'answer' ||
        round.stage === 'reading' ||
        round.stage === 'generating'
      ) {
        return (
          <>
            {questionsBlock}
            <div class="waiting">{tr('sipTea') ?? ''}</div>
          </>
        );
      }
      if (round.stage === 'reveal' && !round.winnerId) {
        return (
          <>
            {questionsBlock}
            <div class="waiting">{tr('revealTv') ?? ''}</div>
          </>
        );
      }
      return <div class="waiting">{tr('revealTv') ?? ''}</div>;
    }
    if (
      round.stage === 'generating' ||
      round.stage === 'reading' ||
      (round.stage === 'answer' && !round.answersOpen)
    ) {
      return lockedAnswerBody();
    }
    if (round.stage === 'answer') {
      if (round.mySubmitted)
        return <div class="waiting">{tr('submitted') ?? ''}</div>;
      return (
        <div class="stack">
          <div class="tip">{tr('aiReporterAnswerHint') ?? ''}</div>
          {qs.map((q, i) => (
            <div class="panel">
              <div style="margin-bottom:0.45rem">
                {i + 1}. {q ?? ''}
              </div>{' '}
              <textarea
                onInput={actions.reporterInput}
                data-reporter={i}
                rows="2"
                maxlength="120"
                placeholder={tr('aiReporterPh') ?? ''}
                value={(draft.reporterAnswers[i] || '') ?? ''}
              />
            </div>
          ))}
          <button id="submitReporter" onClick={actions.submitReporterClick}>
            {tr('submitAnswers') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'vote') return renderFavouriteVote(round);
    if (round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderPress(round) {
    if (round.stage === 'ask') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (state.youAreDarkLord) {
        return <div class="waiting">{tr('waitDarkLord') ?? ''}</div>;
      }
      if (round.myQuestion)
        return <div class="waiting">{tr('questionLocked') ?? ''}</div>;
      return (
        <div class="stack">
          <textarea
            id="pressQ"
            onInput={actions.pressQInput}
            rows="3"
            maxlength="140"
            placeholder={tr('askAbsurd') ?? ''}
            value={draft.lie ?? ''}
          />{' '}
          <button id="submitPressQ" onClick={actions.submitPressQClick}>
            {tr('submitQuestion') ?? ''}
          </button>
        </div>
      );
    }

    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (!state.youAreDarkLord) {
        return <div class="waiting">{tr('darkLordAnswering') ?? ''}</div>;
      }
      const qs = round.questions || [];
      return (
        <div class="stack">
          <div class="tip">{tr('answerSeriously') ?? ''}</div>
          {qs.map((q) => (
            <div class="panel">
              <div style="margin-bottom:0.45rem">{q.text ?? ''}</div>{' '}
              <textarea
                onInput={actions.darkqInput}
                data-darkq={q.id ?? ''}
                rows="2"
                maxlength="160"
                placeholder="…"
                value={(draft.brandGuesses[q.id] || '') ?? ''}
              />
            </div>
          ))}
          <button
            id="submitDarkAnswers"
            onClick={actions.submitDarkAnswersClick}
          >
            {tr('submitDarkAnswers') ?? ''}
          </button>
        </div>
      );
    }

    if (round.stage === 'vote') {
      if (state.youAreJudge) return renderJudgeVote(round);
      if (state.youAreDarkLord)
        return <div class="waiting">{tr('watchTv') ?? ''}</div>;
      return renderFavouriteVote(round);
    }

    if (round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    return <div class="waiting">{tr('revealTv') ?? ''}</div>;
  }

  function renderFavouriteVote(round) {
    const entries = (round.entries || []).filter(
      (e) => e.id !== currentMe()?.id,
    );
    return (
      <div class="stack">
        <div class="muted">{tr('giveFav') ?? ''}</div>
        {renderList(entries, (e) => (
          <button
            class={'fav-card ' + (draft.fav === e.id ? 'selected' : '')}
            onClick={actions.favClick}
            data-fav={e.id ?? ''}
          >
            {e.drawing ? <img src={e.drawing ?? ''} alt="" /> : ''}
            <span style="white-space:pre-wrap">{e.text ?? ''}</span>
          </button>
        )) || <div class="waiting">{tr('noOtherAnswers') ?? ''}</div>}
      </div>
    );
  }

  function renderJudgeVote(round) {
    const entries = round.entries || [];
    return (
      <div class="stack judge-vote">
        <div class="judge-action panel">
          <div class="muted">{tr('judgeExplain') ?? ''}</div>{' '}
          <textarea
            id="judgeVerdict"
            onInput={actions.judgeVerdictInput}
            rows="3"
            maxlength="280"
            placeholder={tr('judgeExplainPh') ?? ''}
            value={draft.verdict ?? ''}
          />{' '}
          <button
            type="button"
            id="submitJudge"
            onClick={actions.submitJudgeClick}
          >
            {tr('judgeLock') ?? ''}
          </button>
        </div>{' '}
        <div class="muted">{tr('pickWinner') ?? ''}</div>
        {renderList(entries, (e) => (
          <button
            type="button"
            class={'option ' + (draft.win === e.id ? 'selected' : '')}
            onClick={actions.pickClick}
            data-pick={e.id ?? ''}
          >
            {e.drawing ? <img src={e.drawing ?? ''} alt="" /> : ''}
            <span style="white-space:pre-wrap">
              {(e.text || '—') ?? ''}
            </span>{' '}
            <div class="muted" style="font-weight:400;margin-top:0.35rem">
              ♥ {e.favCount || 0}
            </div>
          </button>
        )) || <div class="waiting">{tr('noOtherAnswers') ?? ''}</div>}
      </div>
    );
  }

  function renderFibbage(round) {
    if (state.youAreJudge) {
      if (round.stage === 'reveal' && !round.judgeDone) {
        const lies = (round.results || []).filter((r) => !r.isTruth);
        return (
          <div class="stack">
            <div class="judge-action panel">
              <div class="muted">{tr('judgeExplain') ?? ''}</div>{' '}
              <textarea
                id="judgeVerdict"
                onInput={actions.judgeVerdictInput}
                rows="3"
                maxlength="280"
                placeholder={tr('judgeExplainPh') ?? ''}
                value={draft.verdict ?? ''}
              />{' '}
              <button
                type="button"
                id="submitJudge"
                onClick={actions.submitJudgeClick}
              >
                {tr('judgeLock') ?? ''}
              </button>
            </div>{' '}
            <div class="muted">{tr('crownLie') ?? ''}</div>
            {lies.map((r) => (
              <button
                type="button"
                class={'option ' + (draft.win === r.id ? 'selected' : '')}
                onClick={actions.pickClick}
                data-pick={r.id ?? ''}
              >
                {r.text ?? ''}
                <div class="muted">{r.author ?? ''}</div>
              </button>
            ))}
          </div>
        );
      }
      return <div class="waiting">{tr('judgeLounge') ?? ''}</div>;
    }
    if (round.stage === 'lie') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.myLie)
        return <div class="waiting">{tr('lieLocked') ?? ''}</div>;
      return (
        <div class="stack">
          <textarea
            id="lie"
            onInput={actions.lieInput}
            rows="3"
            maxlength="100"
            placeholder={tr('falseProphecy') ?? ''}
            value={draft.lie ?? ''}
          />{' '}
          <button id="submitLie" onClick={actions.submitLieClick}>
            {tr('submitLie') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'guess') {
      if (round.myGuess)
        return <div class="waiting">{tr('guessLocked') ?? ''}</div>;
      return (
        <div class="stack">
          <div class="muted">{tr('findTruth') ?? ''}</div>
          {(round.options || [])
            .filter((o) => o.id !== currentMe()?.id)
            .map((o) => (
              <button
                class="option"
                onClick={actions.guessClick}
                data-guess={o.id ?? ''}
              >
                {o.text ?? ''}
              </button>
            ))}
        </div>
      );
    }
    return <div class="waiting">{tr('revealTv') ?? ''}</div>;
  }

  function renderBrand(round) {
    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.myBrandAnswers)
        return <div class="waiting">{tr('answersSent') ?? ''}</div>;
      if (!round.myBrand)
        return <div class="waiting">{tr('assigningBrand') ?? ''}</div>;
      const qs = round.myBrand.questions || [];
      if (!draft.bools.length) draft.bools = qs.map(() => null);
      return (
        <div class="stack">
          <div class="panel">
            <div class="muted">{tr('yourSecretBrand') ?? ''}</div>{' '}
            <div class="brand" style="font-size:1.6rem">
              {round.myBrand.name ?? ''}
            </div>
          </div>
          {qs.map((q, i) => (
            <div class="panel">
              <div style="margin-bottom:0.55rem">{q ?? ''}</div>{' '}
              <div class="bool-row">
                <button
                  type="button"
                  onClick={actions.boolClick}
                  data-bool={i}
                  data-val="true"
                  class={draft.bools[i] === true ? 'on' : ''}
                >
                  {tr('yes') ?? ''}
                </button>{' '}
                <button
                  type="button"
                  class={'ghost ' + (draft.bools[i] === false ? 'on' : '')}
                  onClick={actions.boolClick}
                  data-bool={i}
                  data-val="false"
                >
                  {tr('no') ?? ''}
                </button>
              </div>
            </div>
          ))}
          <button
            id="submitBrandAnswers"
            onClick={actions.submitBrandAnswersClick}
          >
            {tr('submitAnswers') ?? ''}
          </button>
        </div>
      );
    }

    if (round.stage === 'guess') {
      if (round.myBrandGuesses)
        return <div class="waiting">{tr('divinationDone') ?? ''}</div>;
      const targets = (round.publicAnswers || []).filter(
        (a) => a.playerId !== currentMe()?.id,
      );
      const options = round.brandOptions || [];
      const yes = tr('yes');
      const no = tr('no');
      return (
        <div class="stack">
          <div class="muted">{tr('matchBrands') ?? ''}</div>
          {targets.map((item) => (
            <div class="panel">
              <strong>{item.nickname ?? ''}</strong>{' '}
              <div class="brand-qa">
                {renderList(item.qa || [], (row) => (
                  <div>
                    {row.q ?? ''}:{' '}
                    <strong>{row.a ? (yes ?? '') : (no ?? '')}</strong>
                  </div>
                )) ||
                  (item.answers || []).map((v, i) => (
                    <div>
                      Q{i + 1}: {v ? (yes ?? '') : (no ?? '')}
                    </div>
                  ))}
              </div>{' '}
              <select
                onChange={actions.targetChange}
                data-target={item.playerId ?? ''}
                style="margin-top:0.55rem"
              >
                <option value="">{tr('selectBrand') ?? ''}</option>
                {options.map((b) => (
                  <option
                    value={b.id ?? ''}
                    selected={draft.brandGuesses[item.playerId] === b.id}
                  >
                    {b.name ?? ''}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <button
            id="submitBrandGuesses"
            onClick={actions.submitBrandGuessesClick}
          >
            {tr('lockGuesses') ?? ''}
          </button>
          {state.youAreJudge ? (
            <div class="muted">{tr('afterRevealJudge') ?? ''}</div>
          ) : (
            ''
          )}
          {round.aiPending ? (
            <div class="muted">{tr('aiThinking') ?? ''}</div>
          ) : (
            ''
          )}
          {verdictTip(round)}
        </div>
      );
    }

    if (round.stage === 'reveal') {
      const bits = [];
      if (round.aiPending)
        bits.push(<div class="waiting">{tr('aiThinking') ?? ''}</div>);
      if (round.aiVerdict) bits.push(verdictTip(round));
      if (state.youAreJudge && !round.winnerId && !state.aiJudge) {
        bits.push(
          <div class="stack">
            <div class="judge-action panel">
              <div class="muted">{tr('judgeExplain') ?? ''}</div>{' '}
              <textarea
                id="judgeVerdict"
                onInput={actions.judgeVerdictInput}
                rows="3"
                maxlength="280"
                placeholder={tr('judgeExplainPh') ?? ''}
                value={draft.verdict ?? ''}
              />{' '}
              <button
                type="button"
                id="submitJudge"
                onClick={actions.submitJudgeClick}
              >
                {tr('judgeLock') ?? ''}
              </button>
            </div>{' '}
            <div class="muted">{tr('judgeBest') ?? ''}</div>
            {(state.players || []).map((p) => (
              <button
                type="button"
                class={'option ' + (draft.win === p.id ? 'selected' : '')}
                onClick={actions.pickClick}
                data-pick={p.id ?? ''}
              >
                {p.nickname ?? ''} · {p.score} {tr('pts') ?? ''}
              </button>
            ))}
          </div>,
        );
      } else if (!bits.length) {
        bits.push(<div class="waiting">{tr('watchReveal') ?? ''}</div>);
      }
      return bits;
    }

    return <div class="waiting">{tr('watchReveal') ?? ''}</div>;
  }

  function renderDuel(round) {
    const role = round.myDuelRole;
    const duel = round.duel;
    if (round.stage === 'answer') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (role) {
        if (round.myDuelSubmitted)
          return <div class="waiting">{tr('submitted') ?? ''}</div>;
        return (
          <div class="stack">
            <div class="tip">{tr('duelYouAnswer') ?? ''}</div>{' '}
            <div class="panel">{(duel?.q || round.prompt || '') ?? ''}</div>{' '}
            <div class="muted">
              {tr('duelWar') ?? ''}: {duel?.aName ?? ''} vs {duel?.bName ?? ''}
            </div>{' '}
            <textarea
              id="duelAnswer"
              onInput={actions.duelAnswerInput}
              rows="3"
              maxlength="120"
              placeholder={tr('duelAnswerSlot') ?? ''}
              value={draft.text ?? ''}
            />{' '}
            <button
              id="submitDuelAnswer"
              onClick={actions.submitDuelAnswerClick}
            >
              {tr('duelSubmitSlot') ?? ''}
            </button>
          </div>
        );
      }
      return <div class="waiting">{tr('duelWaiting') ?? ''}</div>;
    }
    if (round.stage === 'vote') {
      if (round.myDuelVote)
        return <div class="waiting">{tr('duelVoteLocked') ?? ''}</div>;
      if (!duel) return <div class="waiting">{tr('duelWaiting') ?? ''}</div>;
      const meId = currentMe()?.id;
      const own = (id) => ({
        disabled: meId === id,
        title: meId === id ? tr('duelOwnAnswer') : undefined,
      });
      return (
        <div class="stack">
          <div class="muted">{tr('duelVote') ?? ''}</div>{' '}
          <div class="panel">{(duel.q || '') ?? ''}</div>{' '}
          <button
            class="option"
            onClick={actions.duelvoteClick}
            data-duelvote={duel.aId ?? ''}
            {...own(duel.aId)}
          >
            <div class="muted" style="margin-bottom:0.35rem">
              {duel.aName ?? ''}
              {meId === duel.aId ? ' · ' + (tr('duelOwnAnswer') ?? '') : ''}
            </div>{' '}
            <span style="white-space:pre-wrap">
              {(duel.aText || '…') ?? ''}
            </span>
          </button>{' '}
          <button
            class="option"
            onClick={actions.duelvoteClick}
            data-duelvote={duel.bId ?? ''}
            {...own(duel.bId)}
          >
            <div class="muted" style="margin-bottom:0.35rem">
              {duel.bName ?? ''}
              {meId === duel.bId ? ' · ' + (tr('duelOwnAnswer') ?? '') : ''}
            </div>{' '}
            <span style="white-space:pre-wrap">
              {(duel.bText || '…') ?? ''}
            </span>
          </button>
        </div>
      );
    }
    if (round.stage === 'reveal' && round.aiVerdict) {
      return (
        <div class="stack">
          {verdictTip(round)}
          <div class="waiting">{tr('watchTv') ?? ''}</div>
        </div>
      );
    }
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderPercent(round) {
    if (round.stage === 'percent') {
      if (!round.answersOpen) return lockedAnswerBody();
      if (round.myPercentGuess != null)
        return <div class="waiting">{tr('percentLocked') ?? ''}</div>;
      const val = draft.percent != null ? draft.percent : 50;
      return (
        <div class="stack">
          <div class="tip">{tr('percentHint') ?? ''}</div>{' '}
          <div class="percent-slider-wrap">
            <input
              type="range"
              id="percentSlider"
              onInput={actions.percentSliderInput}
              min="0"
              max="100"
              value={val}
              step="1"
            />{' '}
            <div class="percent-value" id="percentValue">
              {val}%
            </div>
          </div>{' '}
          <button id="submitPercent" onClick={actions.submitPercentClick}>
            {tr('percentSubmit') ?? ''}
          </button>
        </div>
      );
    }
    if (round.stage === 'percentresult') {
      const my = round.myPercentGuess;
      return (
        <div class="stack">
          <div class="waiting">{tr('percentWatch') ?? ''}</div>
          {my != null ? (
            <div class="muted">
              {tr('percentOf') ?? ''}: {my}%
            </div>
          ) : (
            ''
          )}
        </div>
      );
    }
    return <div class="waiting">{tr('watchTv') ?? ''}</div>;
  }

  function renderFinale() {
    const data = finale || { winners: [], favouriteTop: [] };
    return (
      <div class="join-wrap rise">
        <div class="brand">{tr('finaleEyebrow') ?? ''}</div>{' '}
        <div class="stack" style="margin-top:1rem">
          {(data.winners || []).slice(0, 5).map((p) => (
            <div
              class="panel"
              style="display:flex;gap:0.75rem;align-items:center"
            >
              <img class="char" src={p.character ?? ''} alt="" />{' '}
              <div style="flex:1">
                <strong>
                  #{p.place} {p.nickname ?? ''}
                </strong>{' '}
                <div class="muted">
                  {p.score} {tr('pts') ?? ''}
                </div>
              </div>
            </div>
          ))}
        </div>{' '}
        <h3 class="gold" style="margin:1.25rem 0 0.6rem">
          {tr('topFavourites') ?? ''}
        </h3>{' '}
        <div class="stack">
          {renderList(data.favouriteTop || [], (p) => (
            <div class="panel">
              ♥ {p.nickname ?? ''} · {p.favouritesReceived}
            </div>
          )) || <div class="muted">{tr('noneYet') ?? ''}</div>}
        </div>
      </div>
    );
  }

  return { renderJoinForm, renderLobbyWait, renderGame, renderFinale };
}
