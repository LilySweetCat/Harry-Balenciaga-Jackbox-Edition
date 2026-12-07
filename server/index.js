const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const {
  createRoom,
  getRoom,
  deleteRoom,
  CHAR_DIR,
  BGM_DIR,
  BG_DIR,
  VIDEO_DIR,
  TUTORIAL_DIR,
  SFX_DIR,
} = require('./room');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;
const CLIENT_DIR = path.join(__dirname, '..', 'dist');

app.use('/assets/characters', express.static(CHAR_DIR));
app.use('/assets/BGM', express.static(BGM_DIR));
app.use('/assets/BG', express.static(BG_DIR));
app.use('/assets/video', express.static(VIDEO_DIR));
app.use('/assets/tutorials', express.static(TUTORIAL_DIR));
app.use('/assets/SFX', express.static(SFX_DIR));

app.use(express.static(CLIENT_DIR, { index: false }));
app.get(['/', '/host', '/join', '/index.html', '/host.html', '/join.html'], (_req, res) => {
  res.sendFile(path.join(CLIENT_DIR, 'index.html'));
});

function emitRoom(room) {
  if (!room) return;
  io.to(`host:${room.code}`).emit('state', room.publicState());
  for (const p of room.players.values()) {
    io.to(p.id).emit('state', room.publicState(p.id));
  }
  maybeAiJudge(room);
  maybeAiReporter(room);
}

function maybeAiJudge(room) {
  if (!room || room._aiBusy || !room.needsAiJudge()) return;
  room._aiBusy = true;
  room
    .runAiJudge()
    .then((changed) => {
      if (changed) emitRoom(room);
    })
    .catch((err) => {
      console.error('AI judge hook failed:', err.message);
      room._aiBusy = false;
    });
}

function maybeAiReporter(room) {
  if (!room || room._aiGenBusy || !room.needsAiReporterGen()) return;
  room._aiGenBusy = true;
  room
    .runAiReporterGen()
    .then((changed) => {
      if (changed) emitRoom(room);
    })
    .catch((err) => {
      console.error('AI reporter hook failed:', err.message);
      room._aiGenBusy = false;
      if (room.roundData?.type === 'aiReporter') {
        room.applyAiReporterQuestions();
        emitRoom(room);
      }
    });
}

io.on('connection', (socket) => {
  socket.data.role = null;
  socket.data.roomCode = null;

  socket.on('host:create', () => {
    const room = createRoom(socket.id);
    socket.data.role = 'host';
    socket.data.roomCode = room.code;
    socket.join(`host:${room.code}`);
    socket.join(`room:${room.code}`);
    socket.emit('host:created', { code: room.code });
    emitRoom(room);
  });

  socket.on('host:setGameSelection', ({ ids }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.setGameSelection(ids);
    if (result.error) {
      socket.emit('errorMsg', result.error);
      return;
    }
    emitRoom(room);
  });

  socket.on('host:setTimers', (payload) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.setTimers(payload || {});
    emitRoom(room);
  });

  socket.on('host:setBgm', ({ url }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.setBgm(url);
    emitRoom(room);
  });

  socket.on('host:bgmPause', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.pauseBgm();
    io.to(`host:${room.code}`).emit('bgm:pause');
  });

  socket.on('host:bgmResume', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.resumeBgm();
    io.to(`host:${room.code}`).emit('bgm:resume');
  });

  socket.on('host:pauseToggle', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.togglePause();
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:setAiJudgeFreq', ({ freq }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.setAiJudgeFreq(freq);
    emitRoom(room);
  });

  socket.on('host:setTextTutorial', ({ enabled }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.setTextTutorial(enabled);
    emitRoom(room);
  });

  socket.on('host:setMultiRounds', ({ enabled }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.setMultiJudgeRounds(enabled);
    emitRoom(room);
  });

  socket.on('host:addMocks', ({ count } = {}) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.addMocks(count);
    if (result.error) {
      socket.emit('errorMsg', result.error);
      return;
    }
    emitRoom(room);
  });

  socket.on('host:removeMocks', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.removeMocks();
    if (result.error) {
      socket.emit('errorMsg', result.error);
      return;
    }
    emitRoom(room);
  });

  socket.on('host:start', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.startGame();
    if (result.error) {
      socket.emit('errorMsg', result.error);
      return;
    }
    emitRoom(room);
  });

  socket.on('host:tutorialDone', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.finishTutorial();
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:introDone', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.finishIntro();
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:recitalNext', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.advanceRecital();
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:awaitJudgeDone', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.finishAwaitJudge();
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:selectorDone', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.finishSelector();
    if (result.error) return;
    emitRoom(room);
    if (room.phase === 'finale' && !room._finaleSent) {
      room._finaleSent = true;
      const payload = room.finale();
      io.to(`room:${room.code}`).emit('finale', payload);
      io.to(`host:${room.code}`).emit('finale', payload);
    }
  });

  socket.on('host:speechStart', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    room.setSpeechActive();
  });

  socket.on('host:questionRead', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.openAnswers();
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:winnerRead', (payload = {}) => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    const result = room.finishWinnerSpeech({ skip: Boolean(payload?.skip) });
    if (result.error) return;
    emitRoom(room);
  });

  socket.on('host:next', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room || room.hostSocketId !== socket.id) return;
    if (room.phase === 'minigame' && room.roundData?.stage === 'reveal') {
      room.advanceFromReveal();
      emitRoom(room);
      if (room.phase === 'finale' && !room._finaleSent) {
        room._finaleSent = true;
        const payload = room.finale();
        io.to(`room:${room.code}`).emit('finale', payload);
        io.to(`host:${room.code}`).emit('finale', payload);
      }
    }
  });

  socket.on('player:join', ({ code, nickname }) => {
    const room = getRoom(code);
    if (!room) {
      socket.emit('errorMsg', 'Комната не найдена.');
      return;
    }
    if (room.phase !== 'lobby') {
      const result = room.reconnectByNickname(socket.id, nickname);
      if (result.error) {
        socket.emit('errorMsg', result.error);
        return;
      }
    socket.data.role = 'player';
    socket.data.roomCode = room.code;
    socket.join(`room:${room.code}`);
    socket.emit('player:joined', {
      code: room.code,
      player: result.player,
      reconnected: true,
    });
    socket.emit('state', room.publicState(socket.id));
    emitRoom(room);
    return;
  }
  const result = room.addPlayer(socket.id, nickname);
  if (result.error) {
    socket.emit('errorMsg', result.error);
    return;
  }
  socket.data.role = 'player';
  socket.data.roomCode = room.code;
  socket.join(`room:${room.code}`);
  socket.emit('player:joined', {
    code: room.code,
    player: result.player,
  });
  socket.emit('state', room.publicState(socket.id));
  emitRoom(room);
});

  socket.on('player:reconnect', ({ code, nickname }) => {
    const room = getRoom(code);
    if (!room) {
      socket.emit('errorMsg', 'Комната не найдена.');
      return;
    }
    const result = room.reconnectByNickname(socket.id, nickname);
    if (result.error) {
      socket.emit('errorMsg', result.error);
      return;
    }
    socket.data.role = 'player';
    socket.data.roomCode = room.code;
    socket.join(`room:${room.code}`);
    socket.emit('player:joined', {
      code: room.code,
      player: result.player,
      reconnected: true,
    });
    socket.emit('state', room.publicState(socket.id));
    emitRoom(room);
  });

  socket.on('player:answer', ({ text, drawing }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitAnswer(socket.id, text, drawing);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:aiReporterAnswers', ({ answers }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitAiReporterAnswers(socket.id, answers);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:pressQuestion', ({ text }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitPressQuestion(socket.id, text);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:darkAnswers', ({ answers }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitDarkAnswers(socket.id, answers);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:lie', ({ text }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitLie(socket.id, text);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:guess', ({ optionId }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitGuess(socket.id, optionId);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:brandAnswers', ({ answers }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitBrandAnswers(socket.id, answers);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:brandGuesses', ({ guesses }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitBrandGuesses(socket.id, guesses);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:favourite', ({ answerOwnerId }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.castFavourite(socket.id, answerOwnerId);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:judge', ({ winnerId, verdict }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.judgePick(socket.id, winnerId, verdict);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:duelAnswer', ({ text }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitDuelAnswer(socket.id, text);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:duelVote', ({ authorId }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.castDuelVote(socket.id, authorId);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('player:percent', ({ value }) => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;
    const result = room.submitPercent(socket.id, value);
    if (result.error) socket.emit('errorMsg', result.error);
    emitRoom(room);
  });

  socket.on('disconnect', () => {
    const room = getRoom(socket.data.roomCode);
    if (!room) return;

    if (socket.data.role === 'host' && room.hostSocketId === socket.id) {
      io.to(`room:${room.code}`).emit('errorMsg', 'Хост вышел. Комната закрыта.');
      deleteRoom(room.code);
      return;
    }

    if (socket.data.role === 'player') {
      room.removePlayer(socket.id);
      emitRoom(room);
    }
  });
});

setInterval(() => {
  for (const room of require('./room').rooms.values()) {
    const prevPhase = room.phase;
    const changed = room.tick();
    if (changed) emitRoom(room);
    if (room.phase === 'finale' && (changed === 'round' || prevPhase !== 'finale') && !room._finaleSent) {
      room._finaleSent = true;
      const payload = room.finale();
      io.to(`room:${room.code}`).emit('finale', payload);
      io.to(`host:${room.code}`).emit('finale', payload);
      emitRoom(room);
    }
  }
}, 1000);

server.listen(PORT, () => {
  const ai = require('./aiJudge');
  console.log(`Harry Balenciaga listening on http://localhost:${PORT}`);
  console.log(`TV host:  http://localhost:${PORT}/host`);
  console.log(`Players:  http://localhost:${PORT}/join`);
  if (ai.isConfigured()) {
    console.log(`AI: ON  ${ai.CHAT_URL}  model=${ai.DEFAULT_MODEL}`);
    ai.ping().then((r) => {
      if (r.ok) console.log(`AI ping: ok in ${r.ms}ms — ${r.sample}`);
      else console.error(`AI ping: FAILED (${r.ms}ms) — ${r.reason}`);
    });
  } else {
    console.log('AI: OFF (set ai.url and ai.model in config.json)');
  }
});
