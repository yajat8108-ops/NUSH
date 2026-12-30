/* ---------- The Memory Cottage: 4th House (Our Path, Jar, Jigsaw, Haareya Song, Quiz, Letters) ---------- */
{
  const g = ROOMS.cottage = room(ROOM.cottage.o, (() => {
    const t = woodTex.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(4, 3);
    return t;
  })());

  // Warm cozy cottage back wall & glowing window
  M(box(12, 5.2, 0.3, 0.08), mat('#f2dfce', 0.85), [0, 2.6, -2.7], g);
  M(box(1.9, 1.5, 0.14, 0.05), mat('#6c4a35', 0.8), [-3.2, 2.6, -2.52], g);
  const cWinM = mat('#ffe4a8', 0.25, { emissive: col('#ffb44a'), emissiveIntensity: 0.3 });
  M(box(1.55, 1.15, 0.08, 0.02), cWinM, [-3.2, 2.6, -2.47], g, false);

  // Soft rug & wooden table for the Memory Jar
  M(box(5.6, 0.04, 3.6, 0.02), mat('#c8687c', 0.92), [0, 0.02, 0.4], g, false);
  M(box(2.1, 0.12, 1.2, 0.04), mat('#a97449', 0.6), [0, 0.86, -0.5], g);
  [-0.85, 0.85].forEach(x => [-0.45, 0.45].forEach(z => M(cyl(0.06, 0.08, 0.86, 8), mat('#7a4f32', 0.7), [x, 0.43, -0.5 + z], g)));

  // Glass Memory Jar with pastel folded notes inside
  M(cyl(0.28, 0.26, 0.56, 16), mat('#e6f6ff', 0.12, { transparent: true, opacity: 0.45 }), [0, 1.2, -0.5], g, false);
  M(cyl(0.2, 0.2, 0.1, 12), mat('#d9a066', 0.6), [0, 1.53, -0.5], g);
  ['#ffb3c1', '#ffe08a', '#b8e1ff', '#c9f2c7', '#e0c3fc'].forEach((nc, i) => {
    M(box(0.14, 0.07, 0.1, 0.02), mat(nc, 0.7), [Math.cos(i * 1.3) * 0.1, 1.0 + i * 0.08, -0.5 + Math.sin(i * 1.3) * 0.08], g, false);
  });

  // Our Path stepping stones curving in front of the cottage
  const stoneMeshes = [];
  COTTAGE_STONES.forEach((st, i) => {
    const sx = -2.8 + i * 0.8;
    const sz = 1.9 + Math.sin(i * 0.85) * 0.35;
    const sm = mat('#b9a892', 0.85, { emissive: col('#ffb85c'), emissiveIntensity: 0 });
    const o = M(cyl(0.28, 0.31, 0.08, 12), sm, [sx, 0.04, sz], g);
    stoneMeshes.push({ mesh: o, mat: sm, id: st.id });
  });

  // Fairy string lights overhead (brighten as cottage memories unlock)
  const stringBulbM = mat('#ffe6b0', 0.3, { emissive: col('#ffba52'), emissiveIntensity: 0.25 });
  for (let i = 0; i < 9; i++) {
    const x = -4 + i;
    M(ball(0.1, 10), stringBulbM, [x, 4.05 - Math.sin((i / 8) * Math.PI) * 0.35, -2.1], g, false);
  }
  const warmL = new T.PointLight(col('#ffc478'), 0.35, 14, 1.5);
  warmL.position.set(0, 3.0, 0.5);
  g.add(warmL);

  // Two styled couple egg characters (Yajat & Nush) sitting together
  const yajat = creature('#9ec6ff');
  yajat.position.set(-1.35, 0, -1.6);
  yajat.scale.setScalar(0.58);
  // Little dark glasses for Yajat
  [-0.24, 0.24].forEach(gx => {
    M(new T.TorusGeometry(0.18, 0.03, 6, 14), mat('#2d221c', 0.3), [gx, 1.17, 0.72], yajat.userData.body, false);
  });
  M(box(0.18, 0.035, 0.04, 0.01), mat('#2d221c', 0.3), [0, 1.17, 0.72], yajat.userData.body, false);
  // Warm cream scarf
  M(new T.TorusGeometry(0.58, 0.09, 8, 18), mat('#f2d08a', 0.8), [0, 0.52, 0], yajat.userData.body, false).rotation.x = Math.PI / 2;
  g.add(yajat);

  const nush = creature('#ffb3c6');
  nush.position.set(1.35, 0, -1.6);
  nush.scale.setScalar(0.56);
  // Cute bow for Nush
  [-0.14, 0.14].forEach(bx => {
    const lp = M(ball(0.13, 10), mat('#e04b75', 0.6), [bx, 1.72, 0.15], nush.userData.body, false);
    lp.scale.set(1.2, 0.75, 0.55);
  });
  M(ball(0.07, 8), mat('#ffd97d', 0.4), [0, 1.72, 0.19], nush.userData.body, false);
  g.add(nush);

  // Wall frames for Jigsaw previews
  COTTAGE_FRAMES.forEach((fr, i) => {
    const fx = -0.2 + i * 1.45;
    M(box(1.12, 0.88, 0.08, 0.02), mat('#6e4830', 0.7), [fx, 2.55, -2.5], g);
    M(box(0.96, 0.72, 0.05, 0.01), mat('#fff3e0', 0.8), [fx, 2.55, -2.45], g, false);
  });

  // Ensure overlay modal container exists
  let modal = $('cottageModal');
  if (!modal) {
    modal = el('div', 'cottage-modal');
    modal.id = 'cottageModal';
    modal.hidden = true;
    $('wrap').appendChild(modal);
  }

  function closeModal() {
    modal.hidden = true;
    modal.textContent = '';
    setOverlayDuck(false);
  }

  function showModal(title, bodyEls) {
    if (typeof sPaper === 'function') sPaper();
    setOverlayDuck(true);
    modal.textContent = '';
    const card = el('div', 'card cottage-card');
    const hdr = el('div', 'cottage-hdr');
    hdr.append(el('h2', null, title));
    const closeBtn = btn('Close', closeModal, 'on');
    hdr.append(closeBtn);
    card.append(hdr, ...bodyEls);
    modal.append(card);
    modal.hidden = false;
  }

  function cottageProgress() {
    const c = save.cottage;
    const total = COTTAGE_STONES.length + COTTAGE_FRAMES.length + 1 + (c.songDone ? 1 : 0);
    const done =
      Math.min(c.stonesUnlocked.length, COTTAGE_STONES.length) +
      Math.min(c.jigsawsSolved.length, COTTAGE_FRAMES.length) +
      (c.jarHistory.length > 0 ? 1 : 0) +
      (c.songDone ? 1 : 0);
    return Math.min(1, done / Math.max(1, total));
  }

  function syncCottageLights() {
    const p = cottageProgress();
    cWinM.emissiveIntensity = 0.25 + p * 1.65;
    stringBulbM.emissiveIntensity = 0.2 + p * 2.1;
    warmL.intensity = 0.35 + p * 1.15;
    stoneMeshes.forEach(s => {
      s.mat.emissiveIntensity = save.cottage.stonesUnlocked.includes(s.id) ? 0.65 : 0;
    });
    save.stats.cottageMemories =
      save.cottage.stonesUnlocked.length + save.cottage.jigsawsSolved.length + save.cottage.jarHistory.length;
    if (p >= 1) {
      finish('cottage');
      awardTrophy('all_lights_lit');
    }
    if (typeof window.syncVillageCottageGlow === 'function') {
      window.syncVillageCottageGlow(p);
    }
  }

  function renderMainTray() {
    syncCottageLights();
    const pct = Math.round(cottageProgress() * 100);
    ui(
      el('div', 'msg', `Warmth & lights: ${pct}% · Choose a corner of our cottage`),
      row(
        btn(`🪨 Our Path (${save.cottage.stonesUnlocked.length}/${COTTAGE_STONES.length})`, openPath),
        btn('🫙 Memory Jar', openJar),
        btn(`🖼️ Jigsaw (${save.cottage.jigsawsSolved.length}/${COTTAGE_FRAMES.length})`, openJigsaws),
        btn('🎹 Our Song', openSong),
        btn('💞 Know Me Quiz', openQuiz),
        btn('💌 Letters', openLetters)
      )
    );
  }

  // 1. Our Path
  function openPath() {
    const grid = el('div', 'cottage-grid');
    COTTAGE_STONES.forEach(st => {
      const seen = save.cottage.stonesUnlocked.includes(st.id);
      const b = btn(`${st.emoji} ${st.label}`, () => {
        if (typeof sStoneStep === 'function') sStoneStep();
        if (!save.cottage.stonesUnlocked.includes(st.id)) {
          save.cottage.stonesUnlocked.push(st.id);
          store();
          if (typeof sMemoryChime === 'function') sMemoryChime();
          if (typeof sSqueak === 'function') sSqueak('happy');
          syncCottageLights();
          renderMainTray();
        }
        showModal(`${st.emoji} ${st.label} · ${st.date}`, [
          el('p', 'cottage-text', st.text),
          row(btn('Back to Path', openPath, 'go')),
        ]);
      }, seen ? 'on' : '');
      grid.append(b);
    });
    showModal('🪨 Our Path — Stepping Stones', [
      el('p', 'msg', 'Tap each stone to light it up and unlock the memory inside.'),
      grid,
    ]);
  }

  // 2. Daily Memory Jar
  function openJar() {
    const today = new Date().toISOString().slice(0, 10);
    const todayEntry = save.cottage.jarHistory.find(h => h.date === today);
    let noteText = '';
    if (todayEntry) {
      const found = COTTAGE_JAR_NOTES.find(n => n.id === todayEntry.noteId);
      noteText = found ? found.text : COTTAGE_JAR_NOTES[0].text;
    }
    const pullBtn = btn(todayEntry ? 'Today’s note opened ✓' : 'Pull today’s note ✨', () => {
      if (todayEntry) return;
      const used = new Set(save.cottage.jarHistory.map(h => h.noteId));
      const pool = COTTAGE_JAR_NOTES.filter(n => !used.has(n.id));
      const picked = (pool.length ? pool : COTTAGE_JAR_NOTES)[Math.floor(Math.random() * (pool.length || COTTAGE_JAR_NOTES.length))];
      save.cottage.jarHistory.push({ date: today, noteId: picked.id });
      store();
      if (typeof sMemoryChime === 'function') sMemoryChime();
      syncCottageLights();
      renderMainTray();
      openJar();
    }, 'go');
    if (todayEntry) pullBtn.disabled = true;

    const historyList = el('div', 'cottage-notes');
    save.cottage.jarHistory.slice().reverse().forEach(h => {
      const found = COTTAGE_JAR_NOTES.find(n => n.id === h.noteId);
      if (found) historyList.append(el('div', 'cottage-note-chip', `${h.date}: “${found.text}”`));
    });

    showModal('🫙 Memory Jar', [
      todayEntry ? el('p', 'cottage-text', `“${noteText}”`) : el('p', 'msg', 'One tiny note unlocks each day.'),
      row(pullBtn),
      save.cottage.jarHistory.length ? historyList : el('p', 'msg', 'No notes pulled yet.'),
    ]);
  }

  // 3. Jigsaw Frames (3x3 tile swap using existing /photos/)
  function openJigsaws() {
    const grid = el('div', 'cottage-grid');
    COTTAGE_FRAMES.forEach(fr => {
      const solved = save.cottage.jigsawsSolved.includes(fr.id);
      grid.append(btn(`${solved ? '✅ ' : '🖼️ '}${fr.title}`, () => startJigsaw(fr), solved ? 'on' : ''));
    });
    showModal('🖼️ Jigsaw Frames', [
      el('p', 'msg', 'Swap two tiles to rebuild each photo and unlock its story.'),
      grid,
    ]);
  }

  function startJigsaw(fr) {
    let order = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.every((v, i) => v === i)) [order[0], order[1]] = [order[1], order[0]];
    let sel = -1;
    const board = el('div', 'jigsaw-board');

    function renderBoard() {
      board.textContent = '';
      order.forEach((tileIdx, pos) => {
        const d = el('button', 'jigsaw-tile' + (sel === pos ? ' selected' : ''));
        const rowI = Math.floor(tileIdx / 3), colI = tileIdx % 3;
        d.style.backgroundImage = `url(${fr.img})`;
        d.style.backgroundPosition = `${colI * 50}% ${rowI * 50}%`;
        d.onclick = () => {
          if (typeof sCardFlip === 'function') sCardFlip();
          if (sel === -1) sel = pos;
          else if (sel === pos) sel = -1;
          else {
            [order[sel], order[pos]] = [order[pos], order[sel]];
            sel = -1;
            if (order.every((v, i) => v === i)) {
              if (!save.cottage.jigsawsSolved.includes(fr.id)) {
                save.cottage.jigsawsSolved.push(fr.id);
                store();
              }
              if (typeof sMemoryChime === 'function') sMemoryChime();
              if (typeof sSqueak === 'function') sSqueak('happy');
              syncCottageLights();
              renderMainTray();
              showModal(`🎉 ${fr.title} Unlocked!`, [
                el('p', 'cottage-text', fr.story),
                row(btn('More Frames', openJigsaws, 'go')),
              ]);
              return;
            }
          }
          renderBoard();
        };
        board.append(d);
      });
    }
    renderBoard();
    showModal(`🖼️ ${fr.title}`, [board, row(btn('Back', openJigsaws))]);
  }

  // 4. Our Song (Haareya melody repeat + free play)
  const SONG_KEYS = ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'D5', 'E5'];
  function openSong() {
    let round = 0;
    let userIdx = 0;
    let freePlay = false;
    let playing = false;
    const status = el('p', 'msg', 'Tap “Play Phrase” and repeat Haareya on the little keys!');
    const keyRow = el('div', 'song-keys');
    const keyBtns = {};

    SONG_KEYS.forEach(n => {
      const b = btn(n.replace(/[45]/g, ''), () => {
        if (typeof sMusicNote === 'function') sMusicNote(n);
        b.classList.add('on');
        setTimeout(() => b.classList.remove('on'), 180);
        if (freePlay || playing) return;
        const seq = COTTAGE_SONG_ROUNDS[round];
        if (n === seq[userIdx]) {
          userIdx++;
          if (userIdx >= seq.length) {
            userIdx = 0;
            if (round + 1 >= COTTAGE_SONG_ROUNDS.length) {
              save.cottage.songDone = true;
              save.stats.songBestStreak = Math.max(save.stats.songBestStreak || 0, COTTAGE_SONG_ROUNDS.length);
              store();
              awardTrophy('haareya_virtuoso');
              syncCottageLights();
              renderMainTray();
              status.textContent = 'You played Haareya beautifully! ❤️ (Try Free Play!)';
              if (typeof sMemoryChime === 'function') sMemoryChime();
            } else {
              round++;
              save.stats.songBestStreak = Math.max(save.stats.songBestStreak || 0, round);
              store();
              status.textContent = `Nice! Round ${round + 1}/${COTTAGE_SONG_ROUNDS.length} — tap Play Phrase.`;
              if (typeof sMatch === 'function') sMatch();
            }
          }
        } else {
          userIdx = 0;
          if (typeof sMiss === 'function') sMiss();
          if (typeof sSqueak === 'function') sSqueak('confused');
          status.textContent = 'Almost! Tap Play Phrase to hear it again.';
        }
      });
      keyBtns[n] = b;
      keyRow.append(b);
    });

    function playPhrase() {
      if (playing) return;
      playing = true;
      userIdx = 0;
      const seq = COTTAGE_SONG_ROUNDS[round];
      status.textContent = 'Listen closely…';
      seq.forEach((n, i) => {
        setTimeout(() => {
          if (typeof sMusicNote === 'function') sMusicNote(n);
          const kb = keyBtns[n];
          if (kb) {
            kb.classList.add('on');
            setTimeout(() => kb.classList.remove('on'), 260);
          }
          if (i === seq.length - 1) {
            setTimeout(() => {
              playing = false;
              status.textContent = 'Your turn!';
            }, 340);
          }
        }, i * 420);
      });
    }

    const modeBtn = btn('Mode: Repeat', () => {
      freePlay = !freePlay;
      modeBtn.textContent = freePlay ? 'Mode: Free Play' : 'Mode: Repeat';
      status.textContent = freePlay ? 'Play freely — Haareya notes: E E B A G A B G' : 'Tap Play Phrase to continue!';
    });

    showModal('🎹 Our Song — Haareya', [
      status,
      keyRow,
      row(btn('▶ Play Phrase', playPhrase, 'go'), modeBtn),
    ]);
  }

  // 5. How Well Do You Know Me (Pass-the-device couple quiz)
  function openQuiz() {
    let who = 'yajat';
    let qIdx = 0;
    const picks = { yajat: [], nush: [] };
    const body = el('div', 'cottage-quiz');

    function renderStep() {
      body.textContent = '';
      if (who === 'compare') {
        let matches = 0;
        COTTAGE_QUIZ.forEach((item, i) => {
          const same = picks.yajat[i] === picks.nush[i];
          if (same) matches++;
          body.append(el('div', 'cottage-note-chip', `${same ? '💗' : '😅'} ${item.q} — Y: ${picks.yajat[i]} | N: ${picks.nush[i]}`));
        });
        body.prepend(el('p', 'cottage-text', `You matched on ${matches} / ${COTTAGE_QUIZ.length}!`));
        if (typeof sSqueak === 'function') sSqueak(matches >= 4 ? 'happy' : 'confused');
        save.cottage.quizAnswers = picks;
        store();
        return;
      }
      const item = COTTAGE_QUIZ[qIdx];
      body.append(el('p', 'msg', `${who === 'yajat' ? 'Yajat' : 'Nush'}’s turn · Q${qIdx + 1}/${COTTAGE_QUIZ.length}`));
      body.append(el('p', 'cottage-text', item.q));
      const opts = el('div', 'cottage-grid');
      item.opts.forEach(o => {
        opts.append(btn(o, () => {
          picks[who].push(o);
          if (typeof sPop === 'function') sPop();
          if (qIdx + 1 < COTTAGE_QUIZ.length) qIdx++;
          else if (who === 'yajat') { who = 'nush'; qIdx = 0; }
          else who = 'compare';
          renderStep();
        }));
      });
      body.append(opts);
    }
    renderStep();
    showModal('💞 How Well Do You Know Me', [body]);
  }

  // 6. Letters for Later (date-locked envelopes)
  function openLetters() {
    const today = new Date().toISOString().slice(0, 10);
    const grid = el('div', 'cottage-grid');
    COTTAGE_LETTERS.forEach(lt => {
      const unlocked = today >= lt.unlockDate;
      grid.append(btn(`${unlocked ? lt.emoji : '🔒'} ${lt.title}`, () => {
        if (!unlocked) {
          const daysLeft = Math.max(1, Math.ceil((new Date(lt.unlockDate) - new Date(today)) / 86400000));
          if (typeof sNo === 'function') sNo();
          if (typeof sSqueak === 'function') sSqueak('sleepy');
          showModal(`🔒 ${lt.title}`, [
            el('p', 'cottage-text', `Sealed until ${lt.unlockDate} (${daysLeft} days left).`),
            row(btn('Back', openLetters)),
          ]);
          return;
        }
        if (!save.cottage.lettersOpened.includes(lt.id)) {
          save.cottage.lettersOpened.push(lt.id);
          store();
        }
        showModal(`${lt.emoji} ${lt.title}`, [
          el('p', 'cottage-text', lt.body),
          row(btn('Back to Letters', openLetters, 'go')),
        ]);
      }, unlocked ? 'on' : ''));
    });
    showModal('💌 Letters for Later', [
      el('p', 'msg', 'Wax-sealed letters that open on special dates.'),
      grid,
    ]);
  }

  let reactT = 0;
  GAMES.cottage = {
    start() {
      syncCottageLights();
      renderMainTray();
      if (typeof sSqueak === 'function') sSqueak('happy');
    },
    point() { return false; },
    update(dt) {
      reactT += dt;
      yajat.position.y = Math.max(0, Math.sin(reactT * 2.2) * 0.04);
      nush.position.y = Math.max(0, Math.sin(reactT * 2.2 + 0.8) * 0.04);
      yajat.rotation.y = 0.45 + Math.sin(reactT * 0.7) * 0.1;
      nush.rotation.y = -0.45 - Math.sin(reactT * 0.7) * 0.1;
    },
  };
}
