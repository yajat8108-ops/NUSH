/* ---------- The Memory Cottage: Interactive 3D Storybook Room & Playful Mini-Games ---------- */
{
  const g = ROOMS.cottage = room(ROOM.cottage.o, (() => {
    const t = woodTex.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(4, 3);
    return t;
  })());

  // Clickable object registry for 3D raycasting
  const pickables = [];
  const registerPick = (obj, action, label) => {
    obj.userData.cottageAction = action;
    obj.userData.cottageLabel = label;
    pickables.push(obj);
    return obj;
  };

  // Back wall, wainscoting, baseboard & wooden ceiling beam
  M(box(12.6, 5.4, 0.3, 0.08), mat('#f4e2d0', 0.88), [0, 2.7, -2.75], g);
  M(box(12.6, 1.05, 0.08, 0.02), mat('#c89c75', 0.78), [0, 0.56, -2.56], g);
  M(box(12.6, 0.14, 0.12, 0.02), mat('#8a5a3c', 0.72), [0, 1.09, -2.54], g);
  M(box(12.6, 0.18, 0.14, 0.02), mat('#7a4f32', 0.72), [0, 0.09, -2.54], g);
  M(box(12.8, 0.34, 0.42, 0.04), mat('#6c442b', 0.78), [0, 4.75, -2.4], g);

  // Cozy Window with mullion frame, curtains & live sky glow
  const winGlowM = mat('#ffe0a3', 0.25, { emissive: col('#ffad4f'), emissiveIntensity: 0.4 });
  M(box(2.1, 1.72, 0.16, 0.05), mat('#6c4a35', 0.8), [-3.65, 2.75, -2.52], g);
  M(box(1.78, 1.38, 0.08, 0.02), winGlowM, [-3.65, 2.75, -2.46], g, false);
  M(box(0.08, 1.4, 0.11, 0.01), mat('#6c4a35', 0.8), [-3.65, 2.75, -2.43], g, false);
  M(box(1.8, 0.08, 0.11, 0.01), mat('#6c4a35', 0.8), [-3.65, 2.75, -2.43], g, false);
  // Windowsill + tiny flower pot
  M(box(2.3, 0.12, 0.26, 0.03), mat('#7f5438', 0.7), [-3.65, 1.88, -2.44], g);
  M(cyl(0.11, 0.09, 0.18, 10), mat('#d96b52', 0.75), [-3.2, 2.02, -2.42], g);
  M(ball(0.11, 8), mat('#4b8f4d', 0.85), [-3.2, 2.15, -2.42], g, false);
  M(ball(0.06, 8), mat('#ff7da0', 0.65), [-3.2, 2.25, -2.4], g, false);
  // Draped blush curtains
  [-4.65, -2.65].forEach(cx => {
    const c = M(cyl(0.17, 0.22, 1.95, 10), mat('#f2a7bb', 0.88), [cx, 2.72, -2.4], g, false);
    c.scale.z = 0.55;
  });

  // Cozy Brick Fireplace (left-mid corner) with flickering flames
  const fpGroup = new T.Group();
  fpGroup.position.set(-4.35, 0, -1.65);
  M(box(1.65, 1.55, 0.9, 0.05), mat('#a85d4c', 0.9), [0, 0.78, 0], fpGroup);
  M(box(1.9, 0.14, 1.05, 0.04), mat('#6c442b', 0.7), [0, 1.6, 0], fpGroup);
  M(box(0.95, 0.86, 0.45, 0.04), mat('#2b1a16', 0.95), [0, 0.45, 0.26], fpGroup, false);
  const flameOuter = M(ball(0.28, 10), mat('#ff7a2f', 0.3, { emissive: col('#ff5f1a'), emissiveIntensity: 1.5 }), [0, 0.32, 0.34], fpGroup, false);
  flameOuter.scale.set(1.1, 1.35, 0.55);
  const flameInner = M(ball(0.16, 8), mat('#ffe47a', 0.2, { emissive: col('#ffd15c'), emissiveIntensity: 1.8 }), [0, 0.28, 0.38], fpGroup, false);
  flameInner.scale.set(0.9, 1.25, 0.5);
  const fireL = new T.PointLight(col('#ff9c4a'), 0.6, 8, 1.6);
  fireL.position.set(0, 0.65, 0.65);
  fpGroup.add(fireL);
  g.add(fpGroup);
  registerPick(fpGroup, () => openStargaze(), 'Stargaze & Wishes');

  // Keepsake Bookshelf (right-mid wall): colorful books, golden Trophy & Teddy Yajat
  const shelfGroup = new T.Group();
  shelfGroup.position.set(4.35, 0, -2.0);
  M(box(1.9, 2.35, 0.55, 0.04), mat('#7a4f32', 0.75), [0, 1.18, 0], shelfGroup);
  [0.65, 1.32, 1.98].forEach(sy => {
    M(box(1.75, 0.08, 0.58, 0.02), mat('#9e6c46', 0.7), [0, sy, 0.02], shelfGroup);
  });
  const bookCols = ['#e05d7b', '#5282c8', '#56a876', '#e8b34c', '#9b6bc7', '#f08a5d'];
  for (let i = 0; i < 6; i++) {
    const h = 0.36 + (i % 3) * 0.06;
    M(box(0.14, h, 0.32, 0.02), mat(bookCols[i], 0.8), [-0.66 + i * 0.16, 0.69 + h / 2, 0.04], shelfGroup, false);
  }
  // Golden Indore Hackathon Trophy
  const trophy = new T.Group();
  trophy.position.set(0.45, 1.36, 0.06);
  M(cyl(0.12, 0.09, 0.08, 10), mat('#3a241b', 0.5), [0, 0.04, 0], trophy);
  M(cyl(0.05, 0.05, 0.12, 8), mat('#f2c14e', 0.3), [0, 0.14, 0], trophy);
  M(cyl(0.16, 0.08, 0.22, 12), mat('#ffd966', 0.25, { emissive: col('#d9a42e'), emissiveIntensity: 0.22 }), [0, 0.3, 0], trophy);
  shelfGroup.add(trophy);
  registerPick(trophy, () => showQuickBubble('🏆 Indore Hackathon Trophy! Best teammates forever.'), 'Trophy');
  // Mini Teddy Yajat on top shelf
  const teddy = new T.Group();
  teddy.position.set(-0.35, 2.04, 0.08);
  M(ball(0.19, 10), mat('#b98255', 0.88), [0, 0.16, 0], teddy);
  M(ball(0.15, 10), mat('#c89265', 0.88), [0, 0.4, 0], teddy);
  [-0.12, 0.12].forEach(ex => M(ball(0.06, 8), mat('#a97246', 0.88), [ex, 0.52, 0], teddy, false));
  [-0.05, 0.05].forEach(ex => M(ball(0.025, 6), mat('#241812', 0.3), [ex, 0.42, 0.13], teddy, false));
  shelfGroup.add(teddy);
  registerPick(teddy, () => {
    if (typeof sSqueak === 'function') sSqueak('happy');
    burstHearts(4.0, 2.4, -1.9, 6);
    showQuickBubble('🧸 Teddy Yajat sends an emergency tight hug!');
  }, 'Teddy Yajat');
  g.add(shelfGroup);

  // Soft woven rug & wooden center table
  M(box(6.0, 0.04, 3.9, 0.02), mat('#c8687c', 0.92), [0, 0.02, 0.45], g, false);
  M(box(5.4, 0.045, 3.3, 0.02), mat('#dc8799', 0.92), [0, 0.022, 0.45], g, false);
  M(box(2.5, 0.12, 1.3, 0.04), mat('#a97449', 0.6), [0, 0.86, -0.45], g);
  [-1.05, 1.05].forEach(x => [-0.46, 0.46].forEach(z => M(cyl(0.06, 0.08, 0.86, 8), mat('#7a4f32', 0.7), [x, 0.43, -0.45 + z], g)));

  // Glass Memory Jar on table (clickable!)
  const jarGroup = new T.Group();
  jarGroup.position.set(-0.48, 0.92, -0.45);
  M(cyl(0.3, 0.27, 0.58, 16), mat('#e6f6ff', 0.12, { transparent: true, opacity: 0.48 }), [0, 0.29, 0], jarGroup, false);
  M(cyl(0.22, 0.22, 0.11, 12), mat('#d9a066', 0.6), [0, 0.62, 0], jarGroup);
  ['#ffb3c1', '#ffe08a', '#b8e1ff', '#c9f2c7', '#e0c3fc', '#ffd6a5'].forEach((nc, i) => {
    M(box(0.14, 0.07, 0.1, 0.02), mat(nc, 0.7), [Math.cos(i * 1.1) * 0.1, 0.12 + i * 0.075, Math.sin(i * 1.1) * 0.09], jarGroup, false);
  });
  g.add(jarGroup);
  registerPick(jarGroup, () => openJar(), 'Memory Jar');

  // Steaming 2 AM Maggi Bowl on table (clickable!)
  const maggiGroup = new T.Group();
  maggiGroup.position.set(0.62, 0.92, -0.42);
  M(cyl(0.28, 0.18, 0.22, 14), mat('#ff6b6b', 0.5), [0, 0.11, 0], maggiGroup);
  M(cyl(0.25, 0.25, 0.05, 12), mat('#ffd166', 0.7), [0, 0.2, 0], maggiGroup, false);
  const chop1 = M(cyl(0.015, 0.015, 0.46, 6), mat('#8c5a3c', 0.7), [0.1, 0.28, 0], maggiGroup, false);
  chop1.rotation.z = 0.7;
  g.add(maggiGroup);
  registerPick(maggiGroup, () => openMaggiGame(), '2 AM Maggi');

  // Mini Wooden Piano on the right foreground (clickable!)
  const pianoGroup = new T.Group();
  pianoGroup.position.set(3.25, 0, 0.55);
  pianoGroup.rotation.y = -0.42;
  M(box(1.55, 0.85, 0.72, 0.04), mat('#4b2e22', 0.65), [0, 0.43, 0], pianoGroup);
  M(box(1.48, 0.12, 0.4, 0.02), mat('#2f1c14', 0.55), [0, 0.88, 0.28], pianoGroup);
  for (let i = 0; i < 8; i++) {
    M(box(0.15, 0.06, 0.34, 0.01), mat('#fffaf0', 0.35), [-0.56 + i * 0.16, 0.95, 0.28], pianoGroup, false);
  }
  for (let i = 0; i < 5; i++) {
    if (i === 2) continue;
    M(box(0.08, 0.09, 0.22, 0.01), mat('#221715', 0.4), [-0.48 + i * 0.16, 0.98, 0.2], pianoGroup, false);
  }
  g.add(pianoGroup);
  registerPick(pianoGroup, () => openSong(), 'Our Song Piano');

  // Our Path curved stepping stones with tiny glowing mushrooms
  const stoneMeshes = [];
  COTTAGE_STONES.forEach((st, i) => {
    const sx = -2.8 + i * 0.8;
    const sz = 2.0 + Math.sin(i * 0.85) * 0.34;
    const sm = mat('#c2af96', 0.85, { emissive: col('#ffb85c'), emissiveIntensity: 0 });
    const o = M(cyl(0.29, 0.32, 0.09, 12), sm, [sx, 0.045, sz], g);
    stoneMeshes.push({ mesh: o, mat: sm, id: st.id });
    registerPick(o, () => openStoneCard(st), st.label);
    if (i % 2 === 0) {
      M(cyl(0.04, 0.05, 0.12, 6), mat('#fff1dc', 0.8), [sx + 0.24, 0.06, sz + 0.2], g, false);
      M(ball(0.09, 8), mat(i % 4 === 0 ? '#e05d7b' : '#f2b34c', 0.7), [sx + 0.24, 0.14, sz + 0.2], g, false);
    }
  });

  // Fairy string lights overhead
  const stringBulbM = mat('#ffe6b0', 0.3, { emissive: col('#ffba52'), emissiveIntensity: 0.35 });
  const bulbs = [];
  for (let i = 0; i < 11; i++) {
    const x = -5 + i;
    const b = M(ball(0.095, 10), stringBulbM, [x, 4.1 - Math.sin((i / 10) * Math.PI) * 0.42, -2.15], g, false);
    bulbs.push(b);
  }
  const warmL = new T.PointLight(col('#ffc478'), 0.48, 15, 1.45);
  warmL.position.set(0, 3.1, 0.7);
  g.add(warmL);

  // Two clickable couple egg characters (Yajat & Nush)
  const yajat = creature('#9ec6ff');
  yajat.position.set(-1.55, 0, -1.45);
  yajat.scale.setScalar(0.6);
  [-0.24, 0.24].forEach(gx => {
    M(new T.TorusGeometry(0.18, 0.03, 6, 14), mat('#2d221c', 0.3), [gx, 1.17, 0.72], yajat.userData.body, false);
  });
  M(box(0.18, 0.035, 0.04, 0.01), mat('#2d221c', 0.3), [0, 1.17, 0.72], yajat.userData.body, false);
  M(new T.TorusGeometry(0.58, 0.09, 8, 18), mat('#f2d08a', 0.8), [0, 0.52, 0], yajat.userData.body, false).rotation.x = Math.PI / 2;
  g.add(yajat);
  let yajatHop = 0;
  registerPick(yajat, () => {
    yajatHop = 1;
    if (typeof sSqueak === 'function') sSqueak('happy');
    burstHearts(-1.55, 1.25, -1.45, 7);
    const lines = [
      'Yajat: “In boys, I trust only me!”',
      'Yajat: “2 AM Maggi? Extra cheese coming right up.”',
      'Yajat: “Deleted Spotify just for Radio Nushi FM.”',
      'Yajat: “Still grinning about the Indore trophy!”',
    ];
    showQuickBubble(lines[Math.floor(Math.random() * lines.length)]);
  }, 'Yajat');

  const nush = creature('#ffb3c6');
  nush.position.set(1.55, 0, -1.45);
  nush.scale.setScalar(0.58);
  [-0.14, 0.14].forEach(bx => {
    const lp = M(ball(0.13, 10), mat('#e04b75', 0.6), [bx, 1.72, 0.15], nush.userData.body, false);
    lp.scale.set(1.2, 0.75, 0.55);
  });
  M(ball(0.07, 8), mat('#ffd97d', 0.4), [0, 1.72, 0.19], nush.userData.body, false);
  g.add(nush);
  let nushHop = 0;
  registerPick(nush, () => {
    nushHop = 1;
    if (typeof sSqueak === 'function') sSqueak('happy');
    burstHearts(1.55, 1.25, -1.45, 7);
    const lines = [
      'Nush: “5 minutes… okay maybe 30!”',
      'Nush: “I named the teddy Yajat so I can hug him anytime.”',
      'Nush: “0% studying in Central Library, 100% smiling.”',
      'Nush: “Play Haareya on the little piano!”',
    ];
    showQuickBubble(lines[Math.floor(Math.random() * lines.length)]);
  }, 'Nush');

  // 4 Wall Frames with real photo textures (clickable -> Jigsaw!)
  const texLoader = new T.TextureLoader();
  const frameMats = [];
  COTTAGE_FRAMES.forEach((fr, i) => {
    const fx = -1.4 + i * 1.38;
    const fBorderM = mat('#6e4830', 0.7);
    const fBorder = M(box(1.16, 0.92, 0.08, 0.02), fBorderM, [fx, 2.7, -2.55], g);
    const picM = mat('#f5e5d2', 0.75);
    texLoader.load(fr.img, tex => {
      picM.map = tex;
      picM.needsUpdate = true;
    }, undefined, () => {});
    const pic = M(box(0.98, 0.74, 0.05, 0.01), picM, [fx, 2.7, -2.49], g, false);
    frameMats.push({ id: fr.id, border: fBorderM, pic: picM });
    registerPick(fBorder, () => startJigsaw(fr), fr.title);
    registerPick(pic, () => startJigsaw(fr), fr.title);
  });

  // 3D floating heart particles pool
  const heartParticles = [];
  const heartGeo = new T.OctahedronGeometry(0.11, 0);
  const heartMat = mat('#ff6b93', 0.25, { emissive: col('#ff477e'), emissiveIntensity: 0.7 });
  function burstHearts(x, y, z, count) {
    for (let i = 0; i < count; i++) {
      const m = new T.Mesh(heartGeo, heartMat);
      m.position.set(x, y, z);
      g.add(m);
      heartParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 1.4,
        vy: 1.2 + Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 1.2,
        life: 0,
        max: 1.1 + Math.random() * 0.45,
      });
    }
  }

  // Live mood toggle (Cozy Night / Golden Hour)
  let goldenMode = false;
  function applyMood() {
    if (goldenMode) {
      winGlowM.color.set('#ffe4b5');
      winGlowM.emissive.set('#ffb86c');
      winGlowM.emissiveIntensity = 0.95;
      warmL.color.set('#ffe0a8');
    } else {
      winGlowM.color.set('#a8c4ff');
      winGlowM.emissive.set('#ff9b52');
      winGlowM.emissiveIntensity = 0.35;
      warmL.color.set('#ffc478');
    }
  }

  // Quick speech bubble toast inside #wrap
  let bubbleTimer = 0;
  function showQuickBubble(text) {
    let b = $('cottageBubble');
    if (!b) {
      b = el('div', 'cottage-bubble');
      b.id = 'cottageBubble';
      $('wrap').appendChild(b);
    }
    b.textContent = text;
    b.hidden = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { b.hidden = true; }, 3200);
  }

  // Ensure overlay modal container exists
  let modal = $('cottageModal');
  if (!modal) {
    modal = el('div', 'cottage-modal');
    modal.id = 'cottageModal';
    modal.hidden = true;
    $('wrap').appendChild(modal);
  }

  let activeMiniCleanup = null;
  function closeModal() {
    if (activeMiniCleanup) { activeMiniCleanup(); activeMiniCleanup = null; }
    modal.hidden = true;
    modal.textContent = '';
    setOverlayDuck(false);
  }

  function showModal(title, bodyEls) {
    if (activeMiniCleanup) { activeMiniCleanup(); activeMiniCleanup = null; }
    if (typeof sPaper === 'function') sPaper();
    setOverlayDuck(true);
    modal.textContent = '';
    const card = el('div', 'card cottage-card');
    const hdr = el('div', 'cottage-hdr');
    hdr.append(el('h2', null, title));
    hdr.append(btn('Close', closeModal, 'on'));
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
    stringBulbM.emissiveIntensity = 0.25 + p * 2.1;
    warmL.intensity = (goldenMode ? 0.85 : 0.45) + p * 1.1;
    stoneMeshes.forEach(s => {
      s.mat.emissiveIntensity = save.cottage.stonesUnlocked.includes(s.id) ? 0.72 : 0;
    });
    frameMats.forEach(fm => {
      const solved = save.cottage.jigsawsSolved.includes(fm.id);
      fm.border.color.set(solved ? '#f2b34c' : '#6e4830');
      fm.pic.color.set(solved ? '#ffffff' : '#c8b2a2');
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
      el('div', 'msg', `Cottage Glow: ${pct}% · Tap anything in the room or pick an activity`),
      row(
        btn(`📸 Polaroids (${save.cottage.stonesUnlocked.length}/${COTTAGE_STONES.length})`, openPath),
        btn('🫙 Jar', openJar),
        btn(`🧩 Jigsaw (${save.cottage.jigsawsSolved.length}/${COTTAGE_FRAMES.length})`, openJigsaws),
        btn('🎹 Haareya', openSong),
        btn('🍜 Maggi Catch', openMaggiGame),
        btn('⭐ Stargaze', openStargaze),
        btn('💞 Quiz', openQuiz),
        btn('💌 Letters', openLetters),
        btn(goldenMode ? '🌅 Golden' : '🌙 Cozy', () => {
          goldenMode = !goldenMode;
          applyMood();
          syncCottageLights();
          renderMainTray();
        })
      )
    );
  }

  // 1. Visual Polaroid Wall (replaces plain timeline buttons!)
  function openStoneCard(st) {
    if (typeof sStoneStep === 'function') sStoneStep();
    if (!save.cottage.stonesUnlocked.includes(st.id)) {
      save.cottage.stonesUnlocked.push(st.id);
      store();
      if (typeof sMemoryChime === 'function') sMemoryChime();
      if (typeof sSqueak === 'function') sSqueak('happy');
      burstHearts(0, 1.8, 0.2, 10);
      syncCottageLights();
      renderMainTray();
    }
    const hero = el('div', 'polaroid-hero');
    const art = el('div', 'polaroid-hero-art', st.img ? '' : st.emoji);
    if (st.img) {
      art.style.backgroundImage = `url(${st.img})`;
    } else {
      art.style.background = st.bg || 'linear-gradient(135deg,#ffe5ec,#fff3d6)';
    }
    hero.append(art, el('div', 'big', `${st.label} · ${st.date}`), el('p', 'cottage-text', st.text));
    const heartBtn = btn('Send Heart ❤️', () => {
      if (typeof sMatch === 'function') sMatch();
      burstHearts(0, 1.9, 0.3, 8);
      heartBtn.textContent = 'Sent! 💕';
    }, 'go');
    showModal(`${st.emoji} ${st.mood || 'Memory'} Polaroid`, [hero, row(heartBtn, btn('Polaroid Wall', openPath))]);
  }

  function openPath() {
    const grid = el('div', 'polaroid-grid');
    COTTAGE_STONES.forEach(st => {
      const seen = save.cottage.stonesUnlocked.includes(st.id);
      const card = el('button', 'polaroid-btn' + (seen ? ' lit' : ''));
      const art = el('div', 'polaroid-art', st.img && seen ? '' : st.emoji);
      if (st.img && seen) art.style.backgroundImage = `url(${st.img})`;
      else art.style.background = st.bg || 'linear-gradient(135deg,#ffe5ec,#fff3d6)';
      card.append(art, el('div', 'polaroid-title', st.label), el('div', 'polaroid-sub', seen ? st.date : 'Tap to unwrap'));
      card.onclick = () => openStoneCard(st);
      grid.append(card);
    });
    showModal('📸 Our Polaroid Wall', [
      el('p', 'msg', 'Unwrap each tilted Polaroid to light up the cottage!'),
      grid,
    ]);
  }

  // 2. Graphical Shaking Memory Jar
  function openJar() {
    const today = new Date().toISOString().slice(0, 10);
    const todayEntry = save.cottage.jarHistory.find(h => h.date === today);
    let noteText = '';
    if (todayEntry) {
      const found = COTTAGE_JAR_NOTES.find(n => n.id === todayEntry.noteId);
      noteText = found ? found.text : COTTAGE_JAR_NOTES[0].text;
    }

    const stage = el('div', 'jar-stage');
    const jarWrap = el('div', 'jar-svg');
    const lid = el('div', 'jar-lid');
    const body = el('div', 'jar-body');
    const colors = ['#ffb3c1', '#ffe08a', '#b8e1ff', '#c9f2c7', '#e0c3fc', '#ffd6a5', '#ffc4d6'];
    colors.forEach((c, i) => {
      const slip = el('div', 'jar-slip');
      slip.style.background = c;
      slip.style.left = `${10 + (i % 3) * 23}px`;
      slip.style.bottom = `${8 + Math.floor(i / 3) * 20}px`;
      slip.style.transform = `rotate(${-18 + (i * 11) % 36}deg)`;
      body.append(slip);
    });
    jarWrap.append(lid, body);

    const pullAction = () => {
      jarWrap.classList.remove('shake');
      void jarWrap.offsetWidth;
      jarWrap.classList.add('shake');
      if (todayEntry) {
        if (typeof sSqueak === 'function') sSqueak('happy');
        return;
      }
      setTimeout(() => {
        const used = new Set(save.cottage.jarHistory.map(h => h.noteId));
        const pool = COTTAGE_JAR_NOTES.filter(n => !used.has(n.id));
        const picked = (pool.length ? pool : COTTAGE_JAR_NOTES)[Math.floor(Math.random() * (pool.length || COTTAGE_JAR_NOTES.length))];
        save.cottage.jarHistory.push({ date: today, noteId: picked.id });
        store();
        if (typeof sMemoryChime === 'function') sMemoryChime();
        burstHearts(-0.48, 1.6, -0.45, 9);
        syncCottageLights();
        renderMainTray();
        openJar();
      }, 360);
    };
    jarWrap.onclick = pullAction;

    const pullBtn = btn(todayEntry ? 'Today’s Note Opened ✓' : 'Shake & Pull Today’s Note ✨', pullAction, 'go');
    stage.append(jarWrap);
    if (todayEntry) stage.append(el('div', 'jar-note-pop', `“${noteText}”`));
    else stage.append(el('p', 'msg', 'Tap the jar to shake out one tiny note for today.'));
    stage.append(row(pullBtn));

    const historyList = el('div', 'cottage-notes');
    save.cottage.jarHistory.slice().reverse().forEach(h => {
      const found = COTTAGE_JAR_NOTES.find(n => n.id === h.noteId);
      if (found) historyList.append(el('div', 'cottage-note-chip', `${h.date}: “${found.text}”`));
    });

    showModal('🫙 Memory Jar', [
      stage,
      save.cottage.jarHistory.length ? historyList : el('p', 'msg', 'Your pulled notes will collect right here.'),
    ]);
  }

  // 3. Jigsaw Frames (3x3 swap using real /photos/)
  function openJigsaws() {
    const grid = el('div', 'polaroid-grid');
    COTTAGE_FRAMES.forEach(fr => {
      const solved = save.cottage.jigsawsSolved.includes(fr.id);
      const card = el('button', 'polaroid-btn' + (solved ? ' lit' : ''));
      const art = el('div', 'polaroid-art', solved ? '' : '🧩');
      if (solved) art.style.backgroundImage = `url(${fr.img})`;
      card.append(art, el('div', 'polaroid-title', fr.title), el('div', 'polaroid-sub', solved ? 'Framed ✓' : 'Play 3×3 puzzle'));
      card.onclick = () => startJigsaw(fr);
      grid.append(card);
    });
    showModal('🧩 Wall Photo Puzzles', [
      el('p', 'msg', 'Rebuild each photo to hang it in a glowing golden frame!'),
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
    let swaps = 0;
    const info = el('p', 'msg', 'Tap two tiles to swap them · Swaps: 0');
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
            swaps++;
            info.textContent = `Tap two tiles to swap them · Swaps: ${swaps}`;
            if (order.every((v, i) => v === i)) {
              if (!save.cottage.jigsawsSolved.includes(fr.id)) {
                save.cottage.jigsawsSolved.push(fr.id);
                store();
              }
              if (typeof sMemoryChime === 'function') sMemoryChime();
              if (typeof sSqueak === 'function') sSqueak('happy');
              burstHearts(0, 2.5, -1.6, 12);
              syncCottageLights();
              renderMainTray();
              showModal(`🎉 ${fr.title} Unlocked!`, [
                el('p', 'cottage-text', `${fr.story} (Solved in ${swaps} swaps!)`),
                row(btn('More Puzzles', openJigsaws, 'go')),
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
    showModal(`🧩 ${fr.title}`, [info, board, row(btn('Back', openJigsaws))]);
  }

  // 4. Mini Grand Piano — Our Song (Haareya)
  const SONG_KEYS = ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'D5', 'E5'];
  function openSong() {
    let round = 0;
    let userIdx = 0;
    let freePlay = false;
    let playing = false;
    const status = el('p', 'msg', 'Tap “Play Phrase” and repeat Haareya on the wooden piano!');
    const piano = el('div', 'piano-wrap');
    const keyBtns = {};

    SONG_KEYS.forEach(n => {
      const b = document.createElement('button');
      b.className = 'piano-key';
      b.textContent = n.replace(/[45]/g, '');
      b.onclick = () => {
        if (typeof sMusicNote === 'function') sMusicNote(n);
        b.classList.add('on');
        setTimeout(() => b.classList.remove('on'), 190);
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
              burstHearts(3.25, 1.4, 0.55, 10);
              syncCottageLights();
              renderMainTray();
              status.textContent = 'You played Haareya beautifully! ❤️ Try Free Play!';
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
      };
      keyBtns[n] = b;
      piano.append(b);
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
            setTimeout(() => { playing = false; status.textContent = 'Your turn!'; }, 340);
          }
        }, i * 420);
      });
    }

    const modeBtn = btn('Mode: Repeat', () => {
      freePlay = !freePlay;
      modeBtn.textContent = freePlay ? 'Mode: Free Play' : 'Mode: Repeat';
      status.textContent = freePlay ? 'Play freely — Haareya: E E B A G A B G' : 'Tap Play Phrase to continue!';
    });

    showModal('🎹 Our Song — Haareya', [
      status,
      piano,
      row(btn('▶ Play Phrase', playPhrase, 'go'), modeBtn),
    ]);
  }

  // 5. NEW Fun Mini-Game: 2 AM Maggi Catch!
  function openMaggiGame() {
    const cv = document.createElement('canvas');
    cv.width = 460;
    cv.height = 290;
    cv.className = 'mini-canvas';
    const ctx = cv.getContext('2d');
    const info = el('p', 'msg', 'Drag or tap left/right · Catch 🍜🧀💗, dodge 💤💣!');

    let bx = 230, score = 0, lives = 3, running = true, raf = 0, spT = 0;
    const items = [];
    const moveTo = clientX => {
      const r = cv.getBoundingClientRect();
      bx = Math.max(32, Math.min(428, ((clientX - r.left) / r.width) * 460));
    };
    const onMove = e => {
      if (e.touches && e.touches[0]) moveTo(e.touches[0].clientX);
      else moveTo(e.clientX);
    };
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', onMove);

    let last = performance.now();
    function loop(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      spT -= dt;
      if (spT <= 0) {
        spT = Math.max(0.32, 0.72 - score * 0.015);
        const r = Math.random();
        const kind = r < 0.42 ? 'noodle' : r < 0.65 ? 'cheese' : r < 0.78 ? 'heart' : 'sleep';
        items.push({ x: 28 + Math.random() * 404, y: -18, vy: 115 + Math.random() * 75 + score * 2.5, kind });
      }

      const bg = ctx.createLinearGradient(0, 0, 0, 290);
      bg.addColorStop(0, '#2a1829');
      bg.addColorStop(1, '#4a2634');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 460, 290);

      // Stars
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = 'rgba(255,235,190,0.45)';
        ctx.fillRect((i * 73) % 460, (i * 41) % 140, 2, 2);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy * dt;
        if (Math.abs(it.x - bx) < 38 && it.y > 224 && it.y < 268) {
          items.splice(i, 1);
          if (it.kind === 'sleep') {
            lives--;
            if (typeof sMiss === 'function') sMiss();
            if (lives <= 0) {
              running = false;
              info.textContent = `2 AM Shift Over! Score: ${score} bowls of love 🍜`;
              if (score >= 10) awardTrophy('all_lights_lit');
              break;
            }
          } else {
            score += it.kind === 'heart' ? 3 : it.kind === 'cheese' ? 2 : 1;
            if (typeof sPop === 'function') sPop();
          }
          continue;
        }
        if (it.y > 310) items.splice(i, 1);
      }

      ctx.font = '24px serif';
      ctx.textAlign = 'center';
      items.forEach(it => {
        ctx.fillText(it.kind === 'noodle' ? '🍜' : it.kind === 'cheese' ? '🧀' : it.kind === 'heart' ? '💗' : '💤', it.x, it.y);
      });

      // Bowl
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.roundRect(bx - 30, 238, 60, 28, 12);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(bx - 24, 236, 48, 7);

      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 14px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Score: ${score}`, 12, 24);
      ctx.textAlign = 'right';
      ctx.fillText(`${'❤️'.repeat(Math.max(0, lives))}`, 448, 24);

      if (running) raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    showModal('🍜 2 AM Maggi Catch', [info, cv, row(btn('Restart', openMaggiGame, 'go'))]);
    activeMiniCleanup = () => {
      running = false;
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerdown', onMove);
    };
  }

  // 6. NEW Interactive Mini-Game: Stargaze Wishing Sky
  const WISHES = [
    'Late-night stargazing blanket',
    'More solo movie dates',
    'Another hackathon win together',
    'Endless 2 AM cheese Maggi',
    'Never ending campus walks',
    'Dancing under fairy lights',
    'One day, a real cozy cottage',
    'Forever your favorite voice',
  ];
  function openStargaze() {
    const cv = document.createElement('canvas');
    cv.width = 460;
    cv.height = 290;
    cv.className = 'mini-canvas';
    const ctx = cv.getContext('2d');
    const info = el('p', 'msg', 'Tap the glowing stars to connect our heart constellation!');

    // Heart constellation coordinates
    const pts = [
      [230, 128], [178, 86], [122, 114], [134, 174],
      [230, 238], [326, 174], [338, 114], [282, 86],
    ];
    const lit = [];
    let t = 0, running = true, raf = 0;

    function draw() {
      if (!running) return;
      t += 0.03;
      const gSky = ctx.createLinearGradient(0, 0, 0, 290);
      gSky.addColorStop(0, '#0f1029');
      gSky.addColorStop(1, '#2d1c48');
      ctx.fillStyle = gSky;
      ctx.fillRect(0, 0, 460, 290);

      for (let i = 0; i < 36; i++) {
        const a = 0.25 + 0.55 * (Math.sin(t * 2 + i) * 0.5 + 0.5);
        ctx.fillStyle = `rgba(255,245,215,${a})`;
        ctx.fillRect((i * 89) % 460, (i * 53) % 280, 1.8, 1.8);
      }

      if (lit.length > 1) {
        ctx.strokeStyle = 'rgba(255,190,210,0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(pts[lit[0]][0], pts[lit[0]][1]);
        for (let i = 1; i < lit.length; i++) ctx.lineTo(pts[lit[i]][0], pts[lit[i]][1]);
        if (lit.length === pts.length) ctx.closePath();
        ctx.stroke();
      }

      pts.forEach(([x, y], i) => {
        const on = lit.includes(i);
        const r = on ? 9 : 7 + Math.sin(t * 3 + i) * 2;
        const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 2.5);
        glow.addColorStop(0, on ? 'rgba(255,220,120,1)' : 'rgba(255,160,200,0.9)');
        glow.addColorStop(1, 'rgba(255,160,200,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = on ? '#fff5c0' : '#ffd6e7';
        ctx.beginPath();
        ctx.arc(x, y, on ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
      });

      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);

    cv.onclick = e => {
      const r = cv.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width) * 460;
      const my = ((e.clientY - r.top) / r.height) * 290;
      pts.forEach(([x, y], i) => {
        if (!lit.includes(i) && Math.hypot(mx - x, my - y) < 28) {
          lit.push(i);
          if (typeof sMusicNote === 'function') sMusicNote(SONG_KEYS[lit.length % SONG_KEYS.length]);
          info.textContent = lit.length === pts.length
            ? 'Heart Constellation Complete! Every star spells Nushi ✨💗'
            : `✨ Wish ${lit.length}/8: ${WISHES[i]}`;
          if (lit.length === pts.length) {
            if (typeof sMemoryChime === 'function') sMemoryChime();
            burstHearts(0, 2.2, 0, 12);
          }
        }
      });
    };

    showModal('⭐ Stargaze Wishing Sky', [info, cv, row(btn('Reset Sky', openStargaze))]);
    activeMiniCleanup = () => { running = false; cancelAnimationFrame(raf); };
  }

  // 7. How Well Do You Know Me (Graphical Compatibility Meter)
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
        const pct = Math.round((matches / COTTAGE_QUIZ.length) * 100);
        const meter = el('div', 'meter-bar');
        const fill = el('i');
        fill.style.width = `${pct}%`;
        meter.append(fill);
        body.prepend(el('p', 'cottage-text', `${pct}% Wavelength Match! (${matches}/${COTTAGE_QUIZ.length})`), meter);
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
    showModal('💞 Couple Match Meter', [body]);
  }

  // 8. Wax-Sealed Envelope Letters
  function openLetters() {
    const today = new Date().toISOString().slice(0, 10);
    const grid = el('div', 'envelope-grid');
    COTTAGE_LETTERS.forEach(lt => {
      const unlocked = today >= lt.unlockDate;
      const card = el('div', 'envelope-card');
      const seal = el('div', 'wax-seal' + (unlocked ? '' : ' locked'), unlocked ? lt.emoji : '🔒');
      card.append(seal, el('div', 'polaroid-title', lt.title), el('div', 'polaroid-sub', unlocked ? 'Tap seal to open' : `Opens ${lt.unlockDate}`));
      card.onclick = () => {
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
        burstHearts(0, 1.8, 0, 8);
        showModal(`${lt.emoji} ${lt.title}`, [
          el('div', 'jar-note-pop', lt.body),
          row(btn('Back to Envelopes', openLetters, 'go')),
        ]);
      };
      grid.append(card);
    });
    showModal('💌 Wax-Sealed Letters', [
      el('p', 'msg', 'Tap a red wax seal to open an envelope!'),
      grid,
    ]);
  }

  let reactT = 0;
  GAMES.cottage = {
    start() {
      applyMood();
      syncCottageLights();
      renderMainTray();
      if (typeof sSqueak === 'function') sSqueak('happy');
    },
    point(obj, click) {
      let cur = obj;
      while (cur && !cur.userData.cottageAction) cur = cur.parent;
      if (cur && cur.userData.cottageAction) {
        if (click) cur.userData.cottageAction();
        return true;
      }
      return false;
    },
    update(dt) {
      reactT += dt;
      // Yajat & Nush idle + click-hop bounce
      yajatHop = Math.max(0, yajatHop - dt * 2.2);
      nushHop = Math.max(0, nushHop - dt * 2.2);
      yajat.position.y = Math.max(0, Math.sin(reactT * 2.2) * 0.04) + Math.sin(yajatHop * Math.PI) * 0.45;
      nush.position.y = Math.max(0, Math.sin(reactT * 2.2 + 0.8) * 0.04) + Math.sin(nushHop * Math.PI) * 0.45;
      yajat.rotation.y = 0.42 + Math.sin(reactT * 0.7) * 0.1 + yajatHop * Math.PI * 2;
      nush.rotation.y = -0.42 - Math.sin(reactT * 0.7) * 0.1 - nushHop * Math.PI * 2;

      // Flickering fireplace flames
      const fl = 0.92 + Math.sin(reactT * 11) * 0.08 + Math.cos(reactT * 17) * 0.05;
      flameOuter.scale.set(1.1 * fl, 1.35 * fl, 0.55);
      flameInner.scale.set(0.9 * fl, 1.25 * fl, 0.5);
      fireL.intensity = 0.55 + Math.sin(reactT * 13) * 0.14;

      // Gentle fairy-light sway
      bulbs.forEach((b, i) => {
        b.position.y = 4.1 - Math.sin((i / 10) * Math.PI) * 0.42 + Math.sin(reactT * 1.4 + i) * 0.03;
      });

      // Update floating 3D heart bursts
      for (let i = heartParticles.length - 1; i >= 0; i--) {
        const hp = heartParticles[i];
        hp.life += dt;
        if (hp.life >= hp.max) {
          g.remove(hp.mesh);
          heartParticles.splice(i, 1);
          continue;
        }
        hp.mesh.position.x += hp.vx * dt;
        hp.mesh.position.y += hp.vy * dt;
        hp.mesh.position.z += hp.vz * dt;
        hp.mesh.rotation.y += dt * 4;
        const s = 1 - hp.life / hp.max;
        hp.mesh.scale.setScalar(Math.max(0.01, s));
      }
    },
  };
}
