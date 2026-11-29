'use strict';
/* LIVE WEIGHT (Hanging Weight, part two) — the prequel. Five nights as Wes Halloran, foreman, and the thing in the render line. */
(function () {
  const T = HW.T, W = HW.W, H = HW.H, c = HW.c, A = HW.A, U = HW.U, B = HW.B;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let M, PU;
  HW.D = { see: 1, susp: 1, spd: 1, wind: 1, stun: 1, pit: 8, mercy: 1 };
  const P = HW.P = { x: 0, z: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, eye: 1.62, vx: 0, vz: 0, stam: 100, exhaust: false, regenT: 0, flash: true, bob: 0, speed: 0, stepAcc: 0, fd: new THREE.Vector3(0, 0, -1), hidden: false };
  const S = HW.S = { mode: 'load', night: 1, step: 0, pw: 1, F: {}, timers: [], subQ: [], subT: 0, hintT: 0, objT: 0, holdT: 0, cur: null, t: 0, fade: 0, nolock: false, sens: 1, mx: 0, mIn: false, nv: false, nvB: 100, target: null, crT: 0, trail: [], line: false, white: 0 };
  const Hn = { x: 0, z: 0, yaw: 0, mode: 'idle', rig: null, on: false };          // Hans
  const Cr = { x: 0, z: 0, yaw: 0, on: false, mesh: null, nx: 0, nz: 0, thinkT: 0, grace: 0, t: 0 };   // the crawler (night three)
  const K = {};
  const tileOf = v => Math.floor(v / T);
  function zoneAt(x, z) { const k = M.zat(tileOf(x), tileOf(z)); return k ? HW.ZONES[k] : null; }
  const after = (s, fn) => S.timers.push({ t: s, fn });
  function look(y, p) { P.yaw = P.tyaw = y; if (p !== undefined) P.pitch = P.tpitch = p; }
  function pan(x, z) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return { pan: clamp((dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / (d + 0.6), -1, 1), gain: clamp(1 - d / 20, 0, 1), d }; }
  HW.pan = (x, z) => pan(x, z); HW.beamOn = () => false; HW.game = { onSpotted() { }, onLost() { }, hurt() { }, pulledOut() { }, guardUp() { return false; }, onPit() { }, onClimb() { } };
  const store = { set(k, v) { try { localStorage.setItem('hw.' + k, v); } catch (e) { } }, get(k) { try { return localStorage.getItem('hw.' + k); } catch (e) { return null; } } };

  // ---------- UI ----------
  const COL = { HANS: '#8fb4d8', 'THE LINE': '#c83a30', RADIO: '#9aa68a' };
  function say(lines, who) { (Array.isArray(lines) ? lines : [lines]).forEach(l => S.subQ.push({ who: who || '', text: l })); }
  function hint(t, s) { const h = $('hint'); h.textContent = t; h.style.opacity = 1; S.hintT = s || 7; }
  function objective(t) { const o = $('obj'); o.children[1].textContent = t; o.style.opacity = 1; S.objT = 9; }
  function updSubs(dt) {
    if (S.subT > 0) { S.subT -= dt; if (S.subT <= 0) $('sub').innerHTML = ''; }
    else if (S.subQ.length) { const s = S.subQ.shift(); S.subT = (1.9 + s.text.length * 0.05) * (S.subQ.length > 2 ? 0.7 : 1); $('sub').innerHTML = (s.who ? '<i style="color:' + (COL[s.who] || '#9aa68a') + '">' + s.who + ':</i> ' : '') + s.text; const n = Math.min(24, 4 + (s.text.length >> 2)); if (s.who === 'HANS' || s.who === 'RADIO') A.radio(n); else if (s.who === 'THE LINE') { A.whisper(0, 0.6); A.squelch(0.3); } }
    if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) $('hint').style.opacity = 0; }
    if (S.objT > 0) { S.objT -= dt; if (S.objT <= 0) $('obj').style.opacity = 0.5; }
  }
  function showPaper(html, cls, done) { const sh = $('sheet'); sh.className = 'sheet' + (cls ? ' ' + cls : ''); sh.innerHTML = html; $('paper').classList.add('show'); S.mode = 'paper'; S.paperDone = done || null; A.paper(); }
  function closePaper() { $('paper').classList.remove('show'); S.mode = 'play'; A.paper(); const f = S.paperDone; S.paperDone = null; if (f) f(); }
  function card(title, sub, done) { $('cardT').textContent = title; $('cardS').textContent = sub; $('card').classList.add('show'); S.mode = 'card'; S.cardDone = done; A.punch(); unlockPtr(); }
  function closeCard() { $('card').classList.remove('show'); S.mode = 'play'; lockPtr(); const f = S.cardDone; S.cardDone = null; if (f) f(); }

  // ---------- world ----------
  let crumbs = [], grinder, furnaceMesh, cart, barrel, carc, mass, nodes = [], tendrils = [], fires = [];
  function mkRig(model) {
    const md = HW.MODELS[model], mat = HW.dynMat('m_' + model), root = new THREE.Group(), R = {};
    const pv = n => md.parts[n].pivot;
    const add = (n, par) => { const o = new THREE.Mesh(HW.partGeo(model, n), mat); o.frustumCulled = false; const a = pv(n), b = par ? pv(par) : [0, 0, 0]; o.position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (par ? R[par] : root).add(o); R[n] = o; };
    add('hips'); add('torso', 'hips'); add('head', 'torso'); for (const s of ['R', 'L']) { add('uarm' + s, 'torso'); add('farm' + s, 'uarm' + s); add('thigh' + s, 'hips'); add('shin' + s, 'thigh' + s); }
    const hy = pv('hips')[1]; let ph = 0;
    return { root, mat, pose(dt, speed, mode, t) {
      const sw = Math.min(1, speed / 1.6); ph += dt * (1.6 + speed * 1.7); const s = Math.sin(ph), co = Math.cos(ph);
      R.thighR.rotation.x = -s * 0.7 * sw; R.thighL.rotation.x = s * 0.7 * sw; R.shinR.rotation.x = Math.max(0, co) * 0.9 * sw; R.shinL.rotation.x = Math.max(0, -co) * 0.9 * sw;
      R.hips.position.y = hy + Math.abs(co) * 0.04 * sw; R.torso.rotation.x = mode === 'mop' ? 0.35 : mode === 'scared' ? 0.18 : 0.05;
      const mop = mode === 'mop' ? Math.sin(t * 3) * 0.3 : 0;
      R.uarmR.rotation.x = mode === 'mop' ? -0.9 + mop : s * 0.7 * sw; R.uarmL.rotation.x = mode === 'mop' ? -0.9 - mop : -s * 0.7 * sw; R.farmR.rotation.x = R.farmL.rotation.x = mode === 'mop' ? -0.5 : mode === 'scared' ? -1.3 : -0.15;
      R.head.rotation.y = mode === 'scared' ? Math.sin(t * 4) * 0.5 : Math.sin(t * 0.7) * 0.15;
    } };
  }
  function shr(part, sc) { const m = new THREE.Mesh(HW.partGeo('shrink', part), HW.dynMat('m_shrink')); m.frustumCulled = false; m.scale.setScalar(sc || 1); m.visible = false; HW.scene.add(m); return m; }
  const NODE_AT = [[30.3, 18.2, 'n0'], [28.6, 27.4, 'n1'], [35.6, 17.2, 'n2']];
  function inter(id, x, y, z, label, hold, r) { const o = { id, x, y, z, label, hold: hold || 0, r: r || 2.0, on: false }; M.INT.push(o); return o; }
  function buildDynamic() {
    const sc = HW.scene;
    for (const d of M.doors) {
      d.ns = !!(M.zat(d.x, d.z - 1) && M.zat(d.x, d.z + 1));
      const tex = d.kind === 'gate' ? 'gate' : d.kind === 'cold' ? 'doorcold' : 'door';
      const g = HW.dynGroup(() => { if (d.ns) B.box(tex, T / 2, 1.1, 0, T - 0.04, 2.2, 0.07, 0, 'fit'); else B.box(tex, 0, 1.1, T / 2, 0.07, 2.2, T - 0.04, 0, 'fit'); });
      g.position.set(d.ns ? d.wx - T / 2 : d.wx, 0, d.ns ? d.wz : d.wz - T / 2); sc.add(g); d.mesh = g;
      d.locked = (d.id === 'exit' || d.id === 'knock') ? 'Bolted. Stock comes in this way. Nothing goes out.' : null;
      d.int = { id: 'door', x: d.wx, y: 1.1, z: d.wz, r: 1.75, label: 'OPEN', hold: 0, on: true, door: d }; M.INT.push(d.int);
    }
    for (let i = 0; i < 8; i++) { const g = HW.dynGroup(() => B.decal('crumb', 0, 0, 0.34, i * 1.3, 0.02), { emis: 0.7 }); g.visible = false; sc.add(g); crumbs.push(g); }
    Hn.rig = mkRig('cleaner'); Hn.rig.root.visible = false; sc.add(Hn.rig.root);
    const hp = M.hopper; grinder = new THREE.Group(); grinder.position.set(hp.x, -1.02, hp.z); const gm = HW.dynMat('m_grinder'); grinder.userData.m = gm;
    for (const n of ['augerA', 'augerB', 'bed']) { const me = new THREE.Mesh(HW.partGeo('grinder', n), gm), pv = HW.MODELS.grinder.parts[n].pivot; me.position.set(pv[0], pv[1], pv[2]); me.frustumCulled = false; grinder.add(me); grinder.userData[n] = me; }
    sc.add(grinder);
    const pl = HW.dynGroup(() => B.box('hazard', 0, 0, 0, 2 * T - 0.04, 0.05, 2 * T - 0.04, 0, 0.8)); pl.position.set(M.plate.x0 + T, 0.03, hp.z); sc.add(pl); S.plateMesh = pl;
    furnaceMesh = HW.dynGroup(() => B.card('fire', 0, -0.5, 0, 1.3, 1.0, -1.571), { emis: 0 }); furnaceMesh.position.set(M.furnace.x - 0.04, M.furnace.y, M.furnace.z); sc.add(furnaceMesh);
    // the three things he records on Monday, and where they are by Tuesday
    cart = HW.dynGroup(() => B.model('cart', 0, 0, 0, 0.4, 1)); sc.add(cart);
    barrel = HW.dynGroup(() => B.model('barrel', 0, 0, 0, 0, 1)); sc.add(barrel);
    carc = HW.dynGroup(() => HW.carcassGeo(0, 0, 0, 0, 1)); sc.add(carc);
    // the Shrink
    NODE_AT.forEach((n, i) => { const m = shr('node', 1); m.position.set(c(n[0]), 0, c(n[1])); m.rotation.y = i * 2.1; nodes.push(m); const hot = new THREE.Mesh(m.geometry, HW.dynMat('paper', { emis: 1.1 })); hot.frustumCulled = false; hot.scale.setScalar(1.03); m.add(hot); m.userData.hot = hot; const f = HW.dynGroup(() => B.card('fire', 0, 0, 0, 1.1, 1.3, 0), { emis: 1.6 }); f.position.set(c(n[0]), 0, c(n[1])); f.visible = false; sc.add(f); fires.push(f); });
    mass = shr('mass', 1.05); mass.position.set(hp.x - 0.15, -0.25, hp.z); mass.rotation.y = -1.571;
    Cr.mesh = shr('mass', 0.42);
    [[36.5, 33.5, 0], [36.5, 30.2, 0.4], [33, 32.5, 1.6], [27, 32.5, 1.5], [18.5, 30, 0.2], [39.5, 36.4, 1.2], [40.6, 37.8, 1.9]].forEach(t => { const m = shr('tendril', 1.25); m.position.set(c(t[0]), 0.05, c(t[1])); m.rotation.set(Math.PI / 2, 0, t[2]); tendrils.push(m); });
    // interactables
    for (const o of M.INT) if (!o.door) o.on = false;
    inter('absence', c(40.3), 1.4, 32 * T - 0.3, 'READ THE ABSENCE SHEET', 0, 1.8);
    inter('f_cool', c(26), 1.5, c(13.5), 'RECORD THE COOLER RAIL', 1.0, 2.4);
    inter('f_kill', c(35), 0.9, c(21.6), 'RECORD THE KILL FLOOR', 1.0, 2.4);
    inter('f_rend', c(39.6), 0.9, c(34.6), 'RECORD THE RENDER LINE', 1.0, 2.4);
    inter('m_cart', c(22), 0.9, c(10.5), 'RECORD IT. THAT WAS ON THE KILL FLOOR.', 1.0, 2.4);
    inter('m_barrel', c(38.7), 0.9, c(30.3), 'RECORD IT. THAT WAS IN RENDERING.', 1.0, 2.2);
    inter('m_carc', c(28.2), 0.5, c(27.2), 'RECORD IT. THAT WAS ON THE RAIL.', 1.0, 2.4);
    inter('scale2', c(39.2), 1.6, c(11.9), 'READ THE SCALE', 0, 1.9);
    NODE_AT.forEach(n => inter(n[2], c(n[0]), 0.4, c(n[1]), 'CUT A SAMPLE', 1.4, 1.9));
    inter('glass', c(42), 1.0, c(28.2), 'PUT IT UNDER THE GLASS', 1.2, 1.9);
    inter('oil', c(40), 1.4, 42 * T - 0.3, 'DRAW A CAN OF RENDER OIL', 1.6, 1.9);
    inter('tapes', c(41.6), 1.0, c(28.2), 'PLAY BACK THE RECORDINGS', 0.8, 1.9);
    Hn.int = inter('hans', 0, 1.3, 0, 'TALK TO HANS', 0, 2.2);
    const k = M.INT.find(o => o.id === 'clock'); k.hold = 0.8; k.r = 1.9;
  }
  const intr = id => M.INT.find(o => o.id === id);

  // ---------- the five nights ----------
  const HANS_AT = { 1: [24.5, 26, 2.2, 'mop'], 2: [7, 26.2, 0, 'idle'], 3: [8.2, 33.2, 2.6, 'idle'], 4: [18.3, 22.5, 3.1, 'scared'], 5: [0, 0, 0, 'idle'] };
  const HANS_SAYS = {
    1: ['Evening, Mr Halloran. Hans. Agency sent me for the night clean, starting properly next week.', 'Food science, two years of it. This is to pay for the third.', 'The day lot say it’s the drains making them ill. Drains don’t do that. Something growing in them might.'],
    2: ['It was in the cutting room when I came on. Dragged, not dropped. Look at the floor.', 'There’s a noise in the drain like somebody chewing with their mouth shut.', 'I stood on the scale for a laugh. Sixty-one point two. Then I got off and it didn’t change.'],
    3: ['Half the card rack’s empty. They’re not sick, Mr Halloran. They’re scared.', 'If you get a piece of it, put it under the glass in your office. Cells don’t lie.', 'Use the camera. It shows up in the green.'],
    4: ['It’s in the lockers. There’s a tag on mine. It has my weight on it.', 'You can’t burn it. I watched it close up behind you.', 'It doesn’t want the hogs. It never wanted the hogs.']
  };
  const NIGHTS = {
    1: { day: 'MONDAY', sub: 'NIGHT ONE. NINE MEN OFF SICK.', pw: 1, steps: [
      { o: 'Clock in.', i: ['clock'] },
      { o: 'Nine off sick in a week. Read the absence sheet in your office.', i: ['absence'] },
      { o: 'There is a new night cleaner in the cutting room. Have a word.', i: ['hans'] },
      { o: 'Record the plant tonight, so you know what it looks like. Cooler rail, kill floor, render line.', i: ['f_cool', 'f_kill', 'f_rend'] },
      { o: 'Clock out.', i: ['clock'] }] },
    2: { day: 'TUESDAY', sub: 'NIGHT TWO. ELEVEN OFF.', pw: 1, steps: [
      { o: 'Clock in.', i: ['clock'] },
      { o: 'Walk last night’s recording again. Find the three things that are not where you filmed them.', i: ['m_cart', 'm_barrel', 'm_carc'] },
      { o: 'Hans said something about the scale. Kill floor.', i: ['scale2'] },
      { o: 'Find Hans. Locker room.', i: ['hans'] },
      { o: 'Clock out.', i: ['clock'] }] },
    3: { day: 'WEDNESDAY', sub: 'NIGHT THREE. HALF THE RACK IS EMPTY.', pw: 0.6, steps: [
      { o: 'Clock in.', i: ['clock'] },
      { o: 'It shows in night vision. Find the growths and cut a sample from each. Three of them.', i: ['n0', 'n1', 'n2'] },
      { o: 'Put the samples under the glass. Your office.', i: ['glass'] },
      { o: 'RUN. Clock out.', i: ['clock'] }] },
    4: { day: 'THURSDAY', sub: 'NIGHT FOUR. ONLY HANS TURNED UP.', pw: 0.4, steps: [
      { o: 'Clock in.', i: ['clock'] },
      { o: 'Fat renders. Draw a can of render oil. Rendering room, far wall.', i: ['oil'] },
      { o: 'Burn it out. All three growths.', i: ['n0', 'n1', 'n2'] },
      { o: 'Play back your recordings. Base station, your office.', i: ['tapes'] },
      { o: 'Clock out.', i: ['clock'] }] },
    5: { day: 'FRIDAY', sub: 'NIGHT FIVE. BRING 61.2 KG.', pw: 0.12, steps: [
      { o: 'Clock in.', i: ['clock'] },
      { o: 'It is in the rendering room. Go and hear what it wants.', i: [], t: [39, 36] }] }
  };
  function place() {
    const n = S.night;
    cart.position.set(n === 1 ? c(35) : c(22), 0, n === 1 ? c(22.2) : c(10)); barrel.position.set(n === 1 ? c(39.6) : c(38.9), 0, n === 1 ? c(34) : c(30.6));
    carc.visible = n >= 2; carc.position.set(c(28.6), 0.32, c(27.5)); carc.rotation.set(0, 0.6, Math.PI / 2);
    nodes.forEach((m, i) => { m.visible = false; m.scale.setScalar(n >= 5 ? 2.2 : n === 4 ? 1.8 : 1.5); S.F['got' + i] = false; }); fires.forEach(f => f.visible = false);
    mass.visible = n === 5; tendrils.forEach((m, i) => m.visible = n === 5 || (n === 4 && i < 3));
    const h = HANS_AT[n]; Hn.on = n < 5; Hn.x = c(h[0]); Hn.z = c(h[1]); Hn.yaw = h[2]; Hn.mode = h[3]; Hn.int.x = Hn.x; Hn.int.z = Hn.z; S.F.talk = 0;
    Cr.on = false; Cr.mesh.visible = false; S.pw = NIGHTS[n].pw; S.line = n === 5; A.grind(n === 5 ? 0.18 : 0);
    for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = n === 5 ? 1.6 : 0;
  }
  function startNight(n) {
    S.night = n; S.F = {}; S.timers = []; S.subQ = []; S.subT = 0; $('sub').innerHTML = ''; S.hintT = 0; $('hint').style.opacity = 0; S.nvB = 100; setNVq(false); place();
    for (const d of M.doors) { d.open = 0; d.want = 0; }
    P.x = c(7.5); P.z = c(34.2); look(0.5, 0); P.vx = P.vz = 0; P.stam = 100; S.fade = 0; go(0);
    const L = { 1: ['Twenty-two years on this rail. Nine men off sick since the first of the month.', 'Head office wants it in writing by Friday.'], 2: ['Eleven now. Two more rang in before I’d got my coat off.'], 3: ['I filmed it and it moved. Tonight I find what moved it.'], 4: ['It is a growth. Growths burn.'], 5: ['Nobody else is coming in. I told them not to.', 'The card said bring sixty-one point two. I weigh ninety-four.'] }[n];
    after(1.2, () => say(L, ''));
    if (n === 1) hint('MOUSE — look.  WASD — move.  E — use.  CLICK — camcorder night vision.  F — torch.', 10);
  }
  function tileFor(o) { let tx = tileOf(o.x), tz = tileOf(o.z); if (HW.aiPass(tx, tz)) return [tx, tz]; for (const [ax, az] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (M.inb(tx + ax, tz + az) && HW.aiPass(tx + ax, tz + az)) return [tx + ax, tz + az]; return [tx, tz]; }
  function retarget() { const st = NIGHTS[S.night].steps[S.step]; const o = st.i.map(intr).find(o => o && o.on); S.target = o ? tileFor(o) : st.t || null; S.crT = 0; }
  function go(n) {
    S.step = n; const st = NIGHTS[S.night].steps[n]; objective(st.o);
    for (const o of M.INT) if (!o.door) o.on = false; st.i.forEach(id => { const o = intr(id); if (o) o.on = true; });
    const k = intr('clock'); k.label = n === 0 ? 'CLOCK IN' : 'CLOCK OUT';
    if (S.night === 4 && n === 2) NODE_AT.forEach(a => { intr(a[2]).label = 'POUR AND LIGHT'; intr(a[2]).hold = 1.8; });
    if (S.night === 3 && n === 1) { NODE_AT.forEach(a => { intr(a[2]).label = 'CUT A SAMPLE'; intr(a[2]).hold = 1.4; }); hint('CLICK — night vision. The growths only show in the green.', 9); }
    if (Hn.on && S.night < 5 && st.i.indexOf('hans') < 0) Hn.int.on = true;      // he will always talk
    retarget();
  }
  function done(o) { o.on = false; const st = NIGHTS[S.night].steps[S.step]; if (st.i.some(id => intr(id).on)) return retarget(); advance(); }
  function advance() {
    const N = NIGHTS[S.night];
    if (S.step + 1 < N.steps.length) return go(S.step + 1);
    const nx = NIGHTS[S.night + 1]; unlockPtr(); card(nx.day, nx.sub, () => startNight(S.night + 1));
  }
  function snap() { A.click(); S.white = 1; }
  function useInt(o) {
    if (o.door) { const d = o.door; if (d.locked) { say(d.locked, ''); A.rattle(0); return; } d.want = d.want ? 0 : 1; A.latch(0); if (d.want) A.creak(0, 0.08); return; }
    const id = o.id, n = S.night;
    if (id === 'hans') { const L = HANS_SAYS[n]; say(L[Math.min(S.F.talk, L.length - 1)], 'HANS'); S.F.talk++; if (NIGHTS[n].steps[S.step].i.indexOf('hans') >= 0 && S.F.talk >= (n === 1 ? 3 : 2)) { done(o); Hn.int.on = true; } return; }
    if (id === 'clock') {
      A.punch();
      if (n === 4 && S.step === 4) return showPaper('<h3>DUNMORE PROVISIONS<br>TIME CARD</h3><div class="row"><span>NAME</span><span>HALLORAN, W.</span></div><div class="row"><span>THU</span><span>IN 22:00</span><span>OUT 05:10</span></div><div class="row now"><span>FRI</span><span>BRING</span><span>61.2 KG</span></div><div style="margin-top:1em;font-size:0.8em">The clock printed the last line by itself.<br><br>You weigh ninety-four kilos. You know one man in this building who does not.</div>', 'card', () => done(o));
      if (S.step === 0 && n === 5) after(1, () => say(['short', 'short', 'short'], 'THE LINE'));
      return done(o);
    }
    if (id === 'absence') return showPaper('DUNMORE PROVISIONS — ABSENCE, NIGHT SHIFT\n\nPRICE, D.      sick     "stomach"\nOKAFOR, J.     sick     "can’t keep meat down"\nLLEWELLYN, T.  leave    "a disturbance in rendering"\nBRANDT, K.     sick     "lump, left forearm. doctor Tues"\nMORRIS, A.     sick     —\n(four more)\n\nNote from days: every one of them worked the render line the week before. Is it the drains?\n\nNote, yours: It is not the drains.', '', () => done(o));
    if (id.charAt(0) === 'f') { snap(); say(['Cooler rail. Eleven on it, hooks all full.', 'Kill floor. Cart by the pit, where it lives.', 'Render line. Barrel by the feed, line running clean.'][['f_cool', 'f_kill', 'f_rend'].indexOf(id)], ''); return done(o); }
    if (id.charAt(0) === 'm') { snap(); A.sting(false); say({ m_cart: ['The cart. Kill floor to the cooler, through two shut doors.', 'Nobody was in.'], m_barrel: ['The render barrel, in my office. Lid’s off. It’s been licked clean.'], m_carc: ['Number eleven, off the rail and dragged to the drain.', 'There’s a piece out of it the size of a man.'] }[id], ''); return done(o); }
    if (id === 'scale2') return showPaper('The hanging scale, kill floor. Nothing on the hook.\n\nThe needle sits at 61.2 kg.\n\nYou lift the hook. You let it go. 61.2.\n\nThe line has come up short every night this month. You have the dockets. You never added them up.\n\nShort by sixty-one point two. Every night.', '', () => { say(['sixty-one point two'], 'THE LINE'); done(o); });
    if (id.charAt(0) === 'n') {
      const i = +id.charAt(1);
      if (n === 3) { A.chop(); A.squelch(0.7); S.F['got' + i] = true; after(0.4, () => A.scream(0.25, 0)); S.F.cut = (S.F.cut || 0) + 1; say(['It pulled back from the knife.', 'It’s warm. Nothing in a cooler should be warm.', 'That one moved before I touched it.'][S.F.cut - 1], ''); return done(o); }
      A.steam(0, 0.8); A.scream(0.5, 0); fires[i].visible = true; S.F['burn' + i] = S.t; S.F.burnt = (S.F.burnt || 0) + 1; o.on = false; retarget();
      if (S.F.burnt === 3) { after(3.5, () => { fires.forEach(f => f.visible = false); nodes.forEach(m => m.scale.setScalar(2.4)); S.F.regrown = true; A.sting(true); say(['short'], 'THE LINE'); say(['It’s back. All three. Bigger.'], ''); }); after(7, () => say(['Mr Halloran, don’t. It’s in the lockers now. It closes up behind you.'], 'HANS')); after(7.5, advance); }
      return;
    }
    if (id === 'glass') return showPaper('UNDER THE GLASS\n\nCattle cells. Muscle, fat, something that was nerve.\n\nThey are dividing while you watch. A tumour does that. A tumour does not do the rest.\n\nThey turn toward the lamp. All of them, together.\n\nYears of sick stock through one line, and what was wrong with them has pooled in it and learned to keep itself.\n\nThe butchers have a word for the weight a carcass loses on the hook.\n\nShrink.', '', () => { S.pw = 0; A.powerDown(); after(1.5, () => { A.sting(true); say(['short'], 'THE LINE'); }); startCrawler(); done(o); });
    if (id === 'oil') { A.steam(0, 0.4); say(['One can. Enough for three, if I’m mean with it.'], ''); return done(o); }
    if (id === 'tapes') return showPaper('PLAYBACK\n\nMonday. Cooler rail. Kill floor. Render line.\n\nYou filmed three rooms. You are in all three recordings, which is right.\n\nIt is in all three as well. Behind the rail. Under the cart. Inside the barrel. It did not move while you were looking.\n\nIt moved everything else so that you would come and look.\n\nIt has been weighing you since Monday.', '', () => done(o));
  }

  // ---------- night three: the crawler ----------
  function startCrawler() { Cr.on = true; Cr.x = c(36.5); Cr.z = c(24.4); Cr.grace = 3.2; Cr.mesh.visible = true; hint('SHIFT — run. Get to the time clock.', 6); }
  const dP = new Int16Array(W * H), q = new Int32Array(W * H), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function bfs(tx, tz, d) { d.fill(-1); if (!M.inb(tx, tz)) return; let h = 0, t = 0; const s = tz * W + tx; d[s] = 0; q[t++] = s; while (h < t) { const i = q[h++], x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const nx = x + ax, nz = z + az; if (!M.inb(nx, nz)) continue; const j = nz * W + nx; if (d[j] < 0 && HW.aiPass(nx, nz)) { d[j] = d[i] + 1; q[t++] = j; } } } }
  const dC = new Int16Array(W * H);
  function updCrawler(dt) {
    if (!Cr.on) return; Cr.t += dt; const dx = P.x - Cr.x, dz = P.z - Cr.z, d = Math.hypot(dx, dz);
    if (d < 1.0) return caught();
    if ((Cr.grace -= dt) <= 0) {
      Cr.thinkT -= dt; if (Cr.thinkT <= 0) { Cr.thinkT = 0.25; bfs(tileOf(P.x), tileOf(P.z), dC); const tx = tileOf(Cr.x), tz = tileOf(Cr.z), here = dC[tz * W + tx]; let b = null; for (const [ax, az] of N4) { const j = (tz + az) * W + tx + ax; if (M.inb(tx + ax, tz + az) && dC[j] >= 0 && (here < 0 || dC[j] < here)) { b = [tx + ax, tz + az]; break; } } if (here === 0) { Cr.nx = P.x; Cr.nz = P.z; } else if (b) { Cr.nx = c(b[0]); Cr.nz = c(b[1]); } }
      const mx = Cr.nx - Cr.x, mz = Cr.nz - Cr.z, ml = Math.hypot(mx, mz); if (ml > 0.05) { const st = Math.min(ml, 4.25 * dt); Cr.x += mx / ml * st; Cr.z += mz / ml * st; Cr.yaw = Math.atan2(mx, mz); }
      const dr = M.doorAt[M.idx(tileOf(Cr.nx), tileOf(Cr.nz))]; if (dr && dr.open < 1) dr.open = dr.want = 1;
      Cr.sT = (Cr.sT || 0) - dt; if (Cr.sT <= 0) { Cr.sT = 0.3; const pn = pan(Cr.x, Cr.z); A.squelch(0.5 * pn.gain * pn.gain); }
    }
    const m = Cr.mesh, w = Math.sin(Cr.t * 9); m.position.set(Cr.x, Math.abs(w) * 0.06, Cr.z); m.rotation.y = Cr.yaw + Math.PI; m.scale.set(0.42 + w * 0.04, 0.42 - w * 0.05, 0.42);
    const a = HW.ambAt(Cr.x, Cr.z); m.material.uniforms.uAmb.value.set(0.05 + a[0], 0.02 + a[1], 0.02 + a[2]);
  }
  function caught() {
    S.mode = 'dead'; A.squelch(1); A.scream(0.8, 0); unlockPtr();
    card('NOT YET', 'IT ONLY WANTED TO KNOW WHAT YOU WEIGH. NINETY-FOUR. TOO MUCH.', () => { P.x = c(39.5); P.z = c(29.2); look(1.57, 0); P.stam = 100; startCrawler(); });
  }

  // ---------- night five ----------
  function confront() {
    S.F.conf = true; S.mode = 'scene'; for (const k in K) K[k] = false; setNVq(false); A.grind(0.3); A.sting(true); look(Math.atan2(-(mass.position.x - P.x), -(mass.position.z - P.z)), 0.05);
    say(['short', 'Twenty-two years you fed me what was sick and called it waste.', 'I kept it. I kept all of it. I am what it adds up to.', 'I am short sixty-one point two. I have always been short sixty-one point two.', 'Make weight, foreman. You, or one that fits.'], 'THE LINE');
    after(17, () => { Hn.on = true; Hn.x = M.plate.x0 + T; Hn.z = M.hopper.z; Hn.yaw = -1.571; Hn.mode = 'scared'; A.step('metal', 0.4, 0.5); say(['Mr Halloran? You radioed. You said come to rendering.', 'That wasn’t you on the radio, was it.'], 'HANS'); });
    after(27, () => { say(['He is standing on the plate. He weighs sixty-one point two.'], ''); });
    after(31, () => { S.mode = 'choice'; $('choice').classList.add('show'); unlockPtr(); });
  }
  function choose(self) {
    if (S.mode !== 'choice') return; $('choice').classList.remove('show'); S.mode = 'scene'; store.set('live.ending', self ? 'self' : 'hans');
    if (self) { say(['Get off the plate, Hans. Go home. Don’t come back to this building.', 'You wanted a foreman. Twenty-two years. Weigh that.'], ''); after(6, () => { Hn.on = false; A.step('metal', 0.5, 0); A.squelch(1); A.grind(0.6); S.white = 0.6; }); after(8.5, () => { $('mask').style.display = 'block'; A.paper(); say(['It does not grind me. It has no use for meat it can wear.'], ''); }); after(14, () => ending(true)); }
    else { say(['I’m sorry, son. It’s the number.'], ''); after(3, () => { A.lift(); A.scream(1, 0.4); Hn.on = false; A.grind(0.7); A.chop(); S.white = 0.8; }); after(6, () => say(['made weight'], 'THE LINE')); after(10, () => ending(false)); }
  }
  function ending(self) {
    S.mode = 'end'; A.grind(0); unlockPtr(); $('mask').style.display = 'none';
    $('endH').textContent = self ? 'MAKE WEIGHT' : 'THE LINE IS FED';
    $('endTxt').innerHTML = self
      ? 'It takes all of you at once, almost kindly, like a coat being put on. The butcher paper is so that nobody has to see.<br><br>Hans goes home. On Monday night he comes back, because the agency sends him, and somebody is waiting to weigh him.<br><br>You are still in there. You are just not the one grading.<br><br><span style="color:#c83a30">THE GOOD TIMELINE. Hans lives. Continues in HANGING WEIGHT.</span>'
      : 'Hans weighed 61.2 kg. For one night the line makes weight, and the plant shuts on schedule.<br><br>You stay on. Something has started under the skin of your jaw. By spring it has reached your eye. You cover it with butcher paper and you tell yourself it is so nobody has to see.<br><br>It was never going to stop at one.<br><br><span style="color:#c83a30">THE DECLINE TIMELINE. Continues in DEAD WEIGHT.</span>';
    $('end').classList.add('show');
  }

  // ---------- player ----------
  function pickInt() {
    let best = null, bs = 1e9; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const o of M.INT) { if (!o.on) continue; const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > o.r) continue; const dot = (dx * fx + dz * fz) / (d + 1e-4); if (d > 0.55 && dot < 0.5) continue; if (!o.door && !M.losTiles(P.x, P.z, o.x, o.z)) continue; if (S.night === 3 && o.id.length === 2 && o.id.charAt(0) === 'n' && !S.nv) continue; const sc = d - dot * 0.9 + (o.door ? 0.35 : 0); if (sc < bs) { bs = sc; best = o; } }
    return best;
  }
  function updInteract(dt) {
    const pr = $('prompt'), o = pickInt(); if (o !== S.cur) { S.cur = o; S.holdT = 0; }
    if (!o) { pr.style.display = 'none'; return; }
    if (o.door) o.label = o.door.locked ? 'TRY DOOR' : o.door.want ? 'CLOSE' : 'OPEN';
    pr.style.display = 'block'; pr.children[1].textContent = (o.hold ? 'HOLD — ' : '') + o.label; const bar = pr.children[2];
    if (o.hold) { bar.style.display = 'block'; if (K.KeyE) { S.holdT += dt; if (S.holdT >= o.hold) { S.holdT = 0; K.KeyE = false; useInt(o); return; } } else S.holdT = Math.max(0, S.holdT - dt * 2); bar.firstChild.style.width = (100 * S.holdT / o.hold) + '%'; } else bar.style.display = 'none';
  }
  function updPlayer(dt) {
    if (K.ArrowLeft) P.tyaw += dt * 2.2; if (K.ArrowRight) P.tyaw -= dt * 2.2;
    if (S.nolock && S.mIn && Math.abs(S.mx) > 0.8 && document.pointerLockElement !== $('view')) P.tyaw -= Math.sign(S.mx) * (Math.abs(S.mx) - 0.8) / 0.2 * 2.6 * dt;
    const k = Math.min(1, dt * 20); P.yaw += (P.tyaw - P.yaw) * k; P.pitch += (P.tpitch - P.pitch) * k;
    let mx = 0, mz = 0; if (K.KeyW) mz += 1; if (K.KeyS) mz -= 1; if (K.KeyD) mx += 1; if (K.KeyA) mx -= 1;
    const run = !!(K.ShiftLeft || K.ShiftRight) && mz > 0 && !P.exhaust; const sp = run ? 4.7 : 3.1;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let tx = fx * mz + rx * mx, tz = fz * mz + rz * mx; const tl = Math.hypot(tx, tz); if (tl > 0) { tx = tx / tl * sp; tz = tz / tl * sp; }
    P.vx += (tx - P.vx) * Math.min(1, dt * 10); P.vz += (tz - P.vz) * Math.min(1, dt * 10);
    const ox = P.x, oz = P.z, r = HW.collide(P.x + P.vx * dt, P.z + P.vz * dt, 0.27); P.x = r[0]; P.z = r[1];
    const moved = Math.hypot(P.x - ox, P.z - oz); P.speed = moved / dt;
    if (run && P.speed > 2) { P.stam -= 13 * dt; P.regenT = 1.1; if (P.stam <= 0) { P.stam = 0; P.exhaust = true; } } else { P.regenT -= dt; if (P.regenT <= 0) P.stam = Math.min(100, P.stam + 12 * dt); if (P.stam > 30) P.exhaust = false; }
    P.stepAcc += moved; if (P.stepAcc > (run ? 1.05 : 0.8)) { P.stepAcc = 0; const Z = zoneAt(P.x, P.z); A.step(Z ? Z.step : 'conc', run ? 0.28 : 0.15, 0); }
    P.bob += moved * 6;
    const st = $('stam'); st.style.opacity = P.stam < 99 ? 0.8 : 0; st.firstChild.style.width = P.stam + '%';
    if (S.nv) { S.nvB -= 7 * dt; if (S.nvB <= 0) { S.nvB = 0; setNV(false); S.nvLock = true; hint('Battery. Give it a moment.', 3); } } else { S.nvB = Math.min(100, S.nvB + 7 * dt); if (S.nvB > 25) S.nvLock = false; }
    const segs = $('batt').children, n = Math.ceil(S.nvB / 20); for (let i = 0; i < 5; i++) segs[i].className = i < n ? '' : 'off';
    if (S.night === 5 && S.step === 1 && !S.F.conf && tileOf(P.x) >= 38 && tileOf(P.z) >= 35 && zoneAt(P.x, P.z) && zoneAt(P.x, P.z).name === 'render') confront();
  }
  function setNV(on) { if (on && (S.nvLock || S.nvB <= 2)) { A.dry(); return; } setNVq(on); A.click(); }
  function setNVq(on) { S.nv = on; $('nv').style.display = on ? 'block' : 'none'; }
  function updCrumbs(dt) {
    S.crT -= dt;
    if (S.crT <= 0) { S.crT = 0.5; S.trail = []; if (S.target) { bfs(S.target[0], S.target[1], dP); let i = tileOf(P.z) * W + tileOf(P.x); for (let s = 0; s < 8 && dP[i] > 0; s++) { const x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const j = (z + az) * W + x + ax; if (M.inb(x + ax, z + az) && dP[j] === dP[i] - 1) { i = j; break; } } if (s > 0) S.trail.push(i); } } }
    for (let i = 0; i < crumbs.length; i++) { const g = crumbs[i], t = S.trail[i]; if (t === undefined) { g.visible = false; continue; } g.visible = true; g.position.set(c(t % W), 0, c((t / W) | 0)); for (const m of g.userData.mats) { m.uniforms.uEmis.value = 0.45; m.uniforms.uAmb.value.set(0.1, 0.1, 0.1); } }
  }
  function updWorld(dt) {
    const r = Hn.rig; r.root.visible = Hn.on;
    if (Hn.on) { r.root.position.set(Hn.x, 0, Hn.z); if (Hn.mode !== 'mop' && Math.hypot(P.x - Hn.x, P.z - Hn.z) < 5) Hn.yaw = Math.atan2(P.x - Hn.x, P.z - Hn.z); r.root.rotation.y = Hn.yaw; r.pose(dt, 0, Hn.mode, S.t); const a = HW.ambAt(Hn.x, Hn.z), p = 0.02 + U.uPower.value * 0.1; r.mat.uniforms.uAmb.value.set(a[0] + p, a[1] + p, a[2] + p); }
    // growths show only in the green on night three, until cut; they breathe
    const n = S.night, br = 1 + Math.sin(S.t * 2.2) * 0.05;
    nodes.forEach((m, i) => { if (n === 3) m.visible = S.step >= 1 && (S.nv || !!S.F['got' + i]); else if (n === 4) m.visible = !!S.F.regrown || S.F['burn' + i] === undefined || S.t - S.F['burn' + i] < 2.5; else m.visible = n === 5; m.scale.y = m.scale.x * br; m.userData.hot.visible = S.nv; m.userData.hot.material.uniforms.uEmis.value = 0.9 + Math.sin(S.t * 2.2 + i) * 0.25; const a = HW.ambAt(m.position.x, m.position.z); m.material.uniforms.uAmb.value.set(a[0] + (S.nv ? 0.5 : 0.07), a[1] + 0.02, a[2] + 0.02); });
    fires.forEach((f, i) => { if (f.visible) { f.rotation.y = P.yaw; f.scale.y = 1 + Math.sin(S.t * 17 + i) * 0.15; if (!S.F.regrown && S.t - S.F['burn' + i] > 6 && S.F.burnt < 3) f.visible = false; } });
    for (const g of [cart, barrel, carc]) { const a = HW.ambAt(g.position.x, g.position.z); HW.setAmb(g, a[0], a[1], a[2]); }
    if (mass.visible) { mass.scale.set(1.05 * br, 1.05 / br, 1.05 * br); mass.material.uniforms.uAmb.value.set(0.3, 0.07, 0.05); }
    tendrils.forEach((m, i) => { if (m.visible) { m.rotation.z += Math.sin(S.t * 1.3 + i) * 0.002; m.material.uniforms.uAmb.value.set(0.09, 0.03, 0.03); } });
    for (const d of M.doors) { if (d.open !== d.want) { const dl = d.want - d.open, st = 2.4 * dt; d.open = Math.abs(dl) <= st ? d.want : d.open + Math.sign(dl) * st; } if (d.kind === 'gate') d.mesh.position.y = d.open * 1.95; else d.mesh.rotation.y = (d.ns ? -1 : 1) * d.open * 1.72; const a = HW.ambAt(d.wx, d.wz); HW.setAmb(d.mesh, a[0], a[1], a[2]); }
  }
  function runTimers(dt) { for (let i = S.timers.length - 1; i >= 0; i--) { const t = S.timers[i]; t.t -= dt; if (t.t <= 0) { S.timers.splice(i, 1); t.fn(); } } }
  function update(dt) { S.t += dt; runTimers(dt); if (S.mode !== 'play') return; updPlayer(dt); if (S.mode !== 'play') return; updInteract(dt); updCrawler(dt); updSubs(dt); updCrumbs(dt); updWorld(dt); S.fade = Math.min(1, S.fade + dt * 0.6); }
  function scene(dt) { S.t += dt; runTimers(dt); updSubs(dt); updWorld(dt); $('prompt').style.display = 'none'; const k = Math.min(1, dt * 6); P.yaw += (P.tyaw - P.yaw) * k; P.pitch += (P.tpitch - P.pitch) * k; P.speed = 0; }
  function common(dt) {
    U.uTime.value += dt; const cam = HW.camera;
    cam.position.set(P.x, P.eye + Math.sin(P.bob) * 0.035 * clamp(P.speed / 3, 0, 1), P.z); cam.rotation.set(P.pitch, P.yaw, Math.sin(P.bob * 0.5) * 0.01 + Math.sin(S.t * 0.9) * 0.006);
    let pw = S.pw; if (S.night >= 3 && pw > 0) pw *= (Math.sin(S.t * 23) > 0.93 || Math.sin(S.t * 3.1) > 0.97) ? 0.15 : 1;
    U.uPower.value += (pw - U.uPower.value) * Math.min(1, dt * 26);
    U.uFlI.value += (((P.flash && !S.nv) ? 1.15 : 0) - U.uFlI.value) * Math.min(1, dt * 20);
    const cp = Math.cos(P.pitch); P.fd.set(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); U.uFlDir.value.copy(P.fd); U.uFlPos.value.set(P.x, P.eye - 0.1, P.z);
    U.uEye.value += ((S.nv ? 34 - U.uPower.value * 26 : 1.0) - U.uEye.value) * Math.min(1, dt * 8);
    const Z = zoneAt(P.x, P.z), out = Z && Z.out; U.uFogFar.value += ((out ? 28 : S.nv ? 22 : 17) - U.uFogFar.value) * dt * 2;
    const f = S.line ? 1.2 + Math.sin(S.t * 11) * 0.2 : 0; U.uDynPos.value[1].set(M.hopper.x - 1.4, 1.5, M.hopper.z + 0.6); U.uDynCol.value[1].set(f * 1.5, f * 0.6, f * 0.12);
    let fb = 0, fi = -1; fires.forEach((x, i) => { if (x.visible) { fb = 1.3 + Math.sin(S.t * 13) * 0.3; fi = i; } }); if (fi >= 0) U.uDynPos.value[0].set(fires[fi].position.x, 0.9, fires[fi].position.z); U.uDynCol.value[0].set(fb * 1.5, fb * 0.7, fb * 0.15);
    if (S.line) { grinder.userData.augerA.rotation.x += 2.2 * dt; grinder.userData.augerB.rotation.x -= 2.2 * dt; }
    grinder.userData.m.uniforms.uAmb.value.set(0.03 + f * 0.1, 0.02, 0.02); HW.setAmb(S.plateMesh, 0.03 + f * 0.05, 0.03, 0.03);
    if (S.white > 0) S.white -= dt * 3;
    const fear = Cr.on ? clamp(1 - Math.hypot(P.x - Cr.x, P.z - Cr.z) / 12, 0, 1) : 0;
    PU.uFade.value = S.fade * (1 + Math.max(0, S.white) * 2.5); PU.uIns.value = 0.02 + (S.night - 1) * 0.07; PU.uChase.value = Cr.on ? 0.5 : S.mode === 'scene' ? 0.25 : 0; PU.uPulse.value = 0.5 + 0.5 * Math.sin(S.t * 6); PU.uCold.value = S.nv ? 0 : 0.2; PU.uFlash.value = 0;
    $('rec').textContent = 'REC ●  ' + ['', 'MON', 'TUE', 'WED', 'THU', 'FRI'][S.night] + ' ' + new Date(1000 * (79200 + S.t)).toISOString().substr(11, 8);
    A.update(dt, { power: U.uPower.value, outdoor: out, cold: Z && Z.cold, ins: (S.night - 1) * 0.12, fear, chase: Cr.on ? 0.7 : 0, scrape: 0, scrapePan: 0, tired: clamp(1 - P.stam / 60, 0, 1), dead: S.mode === 'title' || S.mode === 'end' || S.mode === 'dead' });
  }
  function tick(dt) { if (S.mode === 'play') update(dt); else if (S.mode === 'scene') scene(dt); if (S.mode !== 'load') common(dt); }
  let last = 0;
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tick(dt); HW.render(); }
  HW.step = (sec, h) => { h = h || 1 / 30; for (let t = 0; t < sec; t += h) tick(h); HW.render(); return S.mode; };

  function lockPtr() { const cv = $('view'); try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => { S.nolock = true; }); } catch (e) { S.nolock = true; } }
  function unlockPtr() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  function pause(on) { if (on && S.mode === 'play') { S.mode = 'pause'; $('pause').classList.add('show'); unlockPtr(); } else if (!on && S.mode === 'pause') { $('pause').classList.remove('show'); S.mode = 'play'; lockPtr(); } }
  function seen() { const e = store.get('live.ending'); $('seen').textContent = e ? 'LAST TIME: ' + (e === 'self' ? 'YOU GAVE YOURSELF. THE GOOD TIMELINE.' : 'YOU GAVE HANS. THE DECLINE TIMELINE.') : ''; }
  function bind() {
    addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); if (e.repeat) return; K[e.code] = true;
      if (S.mode === 'paper') { if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') { K.KeyE = false; closePaper(); } return; }
      if (S.mode === 'card' || S.mode === 'dead') { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { K.KeyE = false; closeCard(); } return; }
      if (S.mode === 'choice') { if (e.code === 'Digit1') choose(true); if (e.code === 'Digit2') choose(false); return; }
      if (e.code === 'Escape') return pause(S.mode === 'play');
      if (S.mode !== 'play') return;
      if (e.code === 'KeyF') { P.flash = !P.flash; A.click(); }
      if (e.code === 'KeyV' || e.code === 'KeyQ') setNV(!S.nv);
      if (e.code === 'KeyE' && S.cur && !S.cur.hold) useInt(S.cur);
    });
    addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
    document.addEventListener('mousemove', e => { const r = $('stage').getBoundingClientRect(); S.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); S.mIn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (S.mode !== 'play') return; if (document.pointerLockElement !== $('view') && !S.nolock) return; P.tyaw -= e.movementX * 0.0023 * S.sens; P.tpitch = clamp(P.tpitch - e.movementY * 0.0023 * S.sens, -1.3, 1.3); });
    $('view').addEventListener('mousedown', () => { if (S.mode !== 'play') return; if (document.pointerLockElement !== $('view') && !S.nolock) { lockPtr(); return; } setNV(!S.nv); });
    $('nv').addEventListener('mousedown', () => { if (S.mode === 'play') setNV(!S.nv); });
    $('card').addEventListener('mousedown', closeCard);
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== $('view') && S.mode === 'play' && !S.nolock) pause(true); });
    document.addEventListener('pointerlockerror', () => { S.nolock = true; });
    $('start').onclick = () => { A.init(); $('title').classList.remove('show'); card(NIGHTS[1].day, NIGHTS[1].sub, () => startNight(1)); };
    $('resume').onclick = () => pause(false);
    const toTitle = () => { for (const id of ['pause', 'end', 'choice']) $(id).classList.remove('show'); $('mask').style.display = 'none'; $('title').classList.add('show'); S.mode = 'title'; A.grind(0); setNVq(false); seen(); };
    $('restart').onclick = toTitle; $('endBtn').onclick = toTitle; $('c1').onclick = () => choose(true); $('c2').onclick = () => choose(false);
    $('sens').oninput = e => { S.sens = +e.target.value; }; $('vol').oninput = e => A.setVol(+e.target.value);
  }
  addEventListener('load', () => {
    HW.initGfx($('view')); PU = HW.PU;
    HW.loadTextures(() => HW.loadModels(['grader', 'carcass', 'body', 'barrel', 'shotgun', 'grinder', 'cage', 'scale', 'cart', 'cleaner', 'shrink'], () => {
      HW.buildWorld(); M = HW.M; buildDynamic(); bind(); S.night = 1; place(); P.x = c(7.5); P.z = c(34.2); S.mode = 'title'; $('load').style.display = 'none'; seen(); requestAnimationFrame(frame);
    }));
  });
  HW.dbg = { S, P, K, Hn, Cr, go, startNight(n) { for (const id of ['title', 'card', 'end', 'choice', 'paper']) $(id).classList.remove('show'); $('mask').style.display = 'none'; S.mode = 'play'; startNight(n); }, setNV, choose, confront, tp(tx, tz, y) { P.x = c(tx); P.z = c(tz); if (y !== undefined) look(y, 0); }, look, state() { return { mode: S.mode, night: S.night, step: S.step, x: +(P.x / T).toFixed(1), z: +(P.z / T).toFixed(1), cr: Cr.on ? [+(Cr.x / T).toFixed(1), +(Cr.z / T).toFixed(1)] : null, nv: S.nv, cur: S.cur && S.cur.id, target: S.target, pw: +U.uPower.value.toFixed(2) }; } };
})();
