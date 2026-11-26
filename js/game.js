'use strict';
/* LIVE WEIGHT (Hanging Weight, part two) — you are the foreman. Three shifts: the job, the line, the hunt. */
(function () {
  const T = HW.T, W = HW.W, H = HW.H, c = HW.c, A = HW.A, U = HW.U, B = HW.B;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  let M, PU;
  HW.D = { see: 1, susp: 1, spd: 1, wind: 1, stun: 1, pit: 8, mercy: 1 };
  const P = HW.P = { x: 0, z: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, eye: 1.7, vx: 0, vz: 0, stam: 100, exhaust: false, regenT: 0, flash: false, flashOn: false, batt: 100, bob: 0, kick: 0, speed: 0, slowT: 0, stepAcc: 0, fd: new THREE.Vector3(0, 0, -1), hidden: false };
  const S = HW.S = { mode: 'load', shift: 1, step: 0, power: 1, flick: 0, F: {}, timers: [], subQ: [], subT: 0, hintT: 0, objT: 0, holdT: 0, cur: null, t: 0, fade: 0, nolock: false, sens: 1, mx: 0, mIn: false, line: false, mask: false, graded: 0, target: null, crT: 0, trail: [] };
  const C = { x: 0, z: 0, yaw: 0, state: 'off', stam: 100, locker: null, t: 0, noSee: 0, catches: 0, rig: null, hideT: 0, thinkT: 0, nx: 0, nz: 0, said: false };
  const K = {};
  const tileOf = v => Math.floor(v / T);
  function zoneAt(x, z) { const k = M.zat(tileOf(x), tileOf(z)); return k ? HW.ZONES[k] : null; }
  const after = (s, fn) => S.timers.push({ t: s, fn });
  function look(y, p) { P.yaw = P.tyaw = y; if (p !== undefined) P.pitch = P.tpitch = p; }
  function pan(x, z) { const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); return { pan: clamp((dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / (d + 0.6), -1, 1), gain: clamp(1 - d / 20, 0, 1), d }; }
  HW.pan = (x, z) => pan(x, z); HW.beamOn = () => false; HW.game = { onSpotted() { }, onLost() { }, hurt() { }, pulledOut() { }, guardUp() { return false; }, onPit() { }, onClimb() { } };

  // ---------- UI ----------
  const COL = { WES: '#9aa68a', MGMT: '#a8a8a8', CLEANER: '#8ab4d8', 'THE LINE': '#c83a30' };
  function say(lines, who) { (Array.isArray(lines) ? lines : [lines]).forEach(l => S.subQ.push({ who: who || '', text: l })); }
  function hint(t, s) { const h = $('hint'); h.textContent = t; h.style.opacity = 1; S.hintT = s || 7; }
  function objective(t) { const o = $('obj'); o.children[1].textContent = t; o.style.opacity = 1; S.objT = 9; }
  function updSubs(dt) {
    if (S.subT > 0) { S.subT -= dt; if (S.subT <= 0) $('sub').innerHTML = ''; }
    else if (S.subQ.length) { const s = S.subQ.shift(); S.subT = (1.9 + s.text.length * 0.05) * (S.subQ.length > 2 ? 0.7 : 1); $('sub').innerHTML = (s.who ? '<i style="color:' + (COL[s.who] || '#9aa68a') + '">' + s.who + ':</i> ' : '') + s.text; const n = Math.min(24, 4 + (s.text.length >> 2)); if (s.who === 'MGMT' || s.who === 'WES') A.radio(n); else if (s.who === 'CLEANER') A.phone(n); else if (s.who === 'THE LINE') A.whisper(0, 0.5); }
    if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) $('hint').style.opacity = 0; }
    if (S.objT > 0) { S.objT -= dt; if (S.objT <= 0) $('obj').style.opacity = 0.5; }
  }
  function showPaper(html, cls, done) { const sh = $('sheet'); sh.className = 'sheet' + (cls ? ' ' + cls : ''); sh.innerHTML = html; $('paper').classList.add('show'); S.mode = 'paper'; S.paperDone = done || null; A.paper(); }
  function closePaper() { $('paper').classList.remove('show'); S.mode = 'play'; A.paper(); const f = S.paperDone; S.paperDone = null; if (f) f(); }
  function card(title, sub, done) { $('cardT').textContent = title; $('cardS').textContent = sub; $('card').classList.add('show'); S.mode = 'card'; S.cardDone = done; A.punch(); unlockPtr(); }
  function closeCard() { $('card').classList.remove('show'); S.mode = 'play'; lockPtr(); const f = S.cardDone; S.cardDone = null; if (f) f(); }

  // ---------- world ----------
  let hang = [], crumbs = [], cleaver, grinder, furnaceMesh;
  function mkRig(model) {
    const md = HW.MODELS[model], mat = HW.dynMat('m_' + model), root = new THREE.Group(), R = {};
    const pv = n => md.parts[n].pivot;
    const add = (n, par) => { const o = new THREE.Mesh(HW.partGeo(model, n), mat); o.frustumCulled = false; const a = pv(n), b = par ? pv(par) : [0, 0, 0]; o.position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (par ? R[par] : root).add(o); R[n] = o; };
    add('hips'); add('torso', 'hips'); add('head', 'torso'); for (const s of ['R', 'L']) { add('uarm' + s, 'torso'); add('farm' + s, 'uarm' + s); add('thigh' + s, 'hips'); add('shin' + s, 'thigh' + s); }
    const hy = pv('hips')[1]; let ph = 0;
    return { root, mat, pose(dt, speed, mode, t) {
      const sw = Math.min(1, speed / 1.6); ph += dt * (1.6 + speed * 1.7); const s = Math.sin(ph), co = Math.cos(ph);
      R.thighR.rotation.x = -s * 0.7 * sw; R.thighL.rotation.x = s * 0.7 * sw; R.shinR.rotation.x = Math.max(0, co) * 0.9 * sw; R.shinL.rotation.x = Math.max(0, -co) * 0.9 * sw;
      R.hips.position.y = hy + Math.abs(co) * 0.04 * sw; R.torso.rotation.x = mode === 'run' ? 0.3 : mode === 'mop' ? 0.35 : 0.05;
      const mop = mode === 'mop' ? Math.sin(t * 3) * 0.3 : 0;
      R.uarmR.rotation.x = mode === 'mop' ? -0.9 + mop : s * 0.7 * sw; R.uarmL.rotation.x = mode === 'mop' ? -0.9 - mop : -s * 0.7 * sw; R.farmR.rotation.x = R.farmL.rotation.x = mode === 'run' ? -1.2 : mode === 'mop' ? -0.5 : -0.15;
      R.head.rotation.y = mode === 'run' ? Math.sin(t * 5) * 0.5 : 0;
    } };
  }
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
    // every hook on the rail carries a hog this week
    M.live.concat(M.slots).forEach(o => { const g = HW.dynGroup(() => HW.carcassGeo(0, 0, 0, 0, 1)); g.position.set(o.x, 2.72, o.z); g.rotation.y = o.rot; sc.add(g); hang.push({ g, x: o.x, z: o.z }); });
    for (let i = 0; i < 8; i++) { const g = HW.dynGroup(() => B.decal('crumb', 0, 0, 0.34, i * 1.3, 0.02), { emis: 0.7 }); g.visible = false; sc.add(g); crumbs.push(g); }
    C.rig = mkRig('cleaner'); C.rig.root.visible = false; sc.add(C.rig.root);
    sc.add(HW.camera); cleaver = new THREE.Mesh(HW.partGeo('grader', 'cleaver'), HW.dynMat('m_grader')); cleaver.frustumCulled = false; cleaver.position.set(0.24, -0.24, -0.5); cleaver.rotation.set(0.5, Math.PI, 0.2); cleaver.visible = false; HW.camera.add(cleaver);
    const hp = M.hopper; grinder = new THREE.Group(); grinder.position.set(hp.x, -1.02, hp.z); const gm = HW.dynMat('m_grinder'); grinder.userData.m = gm;
    for (const n of ['augerA', 'augerB', 'bed']) { const me = new THREE.Mesh(HW.partGeo('grinder', n), gm), pv = HW.MODELS.grinder.parts[n].pivot; me.position.set(pv[0], pv[1], pv[2]); me.frustumCulled = false; grinder.add(me); grinder.userData[n] = me; }
    sc.add(grinder);
    const pl = HW.dynGroup(() => B.box('hazard', 0, 0, 0, 2 * T - 0.04, 0.05, 2 * T - 0.04, 0, 0.8)); pl.position.set(M.plate.x0 + T, 0.03, hp.z); sc.add(pl); S.plateMesh = pl;
    furnaceMesh = HW.dynGroup(() => B.card('fire', 0, -0.5, 0, 1.3, 1.0, -1.571), { emis: 0 }); furnaceMesh.position.set(M.furnace.x - 0.04, M.furnace.y, M.furnace.z); sc.add(furnaceMesh);
    // grading stations: four hogs on the rail
    S.grades = M.live.slice(0, 4).map((o, i) => { const t = { id: 'grade' + i, x: o.x + 0.5, y: 1.1, z: o.z, r: 1.6, label: 'GRADE THIS ONE', hold: 0, on: false }; M.INT.push(t); return t; });
    M.INT.push(S.mirror = { id: 'wrap', x: c(7.4), y: 0.6, z: c(26), r: 1.7, label: 'APRON. GLOVES. THE PAPER.', hold: 2.2, on: false });
    M.lockers.forEach(L => { L.int.label = 'OPEN LOCKER'; L.int.on = false; const bx = tileOf(L.ox), bz = tileOf(L.oz); L.tx = -1; for (const [ax, az] of [[0, 0], [Math.round(L.fx), Math.round(L.fz)], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (L.tx < 0 && HW.aiPass(bx + ax, bz + az)) { L.tx = bx + ax; L.tz = bz + az; } });
    M.INT.find(o => o.id === 'clock').hold = 0; M.INT.find(o => o.id === 'breaker').label = 'CUT THE MAINS'; M.INT.find(o => o.id === 'note_radio').label = 'USE THE RADIO'; M.INT.find(o => o.id === 'scale').label = 'THE SCALE'; M.INT.find(o => o.id === 'note_memo').label = 'READ THE NOTICE';
  }

  // ---------- story ----------
  const intr = id => M.INT.find(o => o.id === id);
  function ints(list) { for (const o of M.INT) if (!o.door) o.on = false; list.forEach(id => { const o = intr(id); if (o) o.on = true; }); }
  function go(n) {
    S.step = n; S.crT = 0;
    const st = STEPS[n]; objective(st.o); S.target = st.t || null; ints(st.i || []); if (st.f) st.f();
  }
  const WEIGHTS = ['84.6', '91.2', '79.8'];
  const STEPS = [
    { o: 'Clock in.', t: [9, 31], i: ['clock'] },
    { o: 'There is a notice on the reception desk. Head office.', t: [6, 33], i: ['note_memo'] },
    { o: 'Grade the rail in COOLER 2. Four hogs before lunch.', t: [24, 13], f() { S.grades.forEach(g => g.on = true); } },
    { o: 'Call it in. Radio, foreman’s office.', t: [41, 29], i: ['note_radio'] },
    { o: 'Start the render line. You are the only one left who knows how.', t: [40, 40], i: ['rbreaker'] },
    { o: 'The scale on the kill floor. Check it.', t: [39, 12], i: ['scale'] },
    { o: 'Somebody is on the kill floor.', t: [35, 18] },
    { o: 'Your office. The radio.', t: [41, 29], i: ['note_radio'] },
    { o: 'Locker room. Your apron is on the bench.', t: [7, 27], f() { S.mirror.on = true; } },
    { o: 'Cut the mains.', t: [17, 36], i: ['breaker'] },
    { o: 'Bring him to the scale.', f() { M.lockers.forEach(L => L.int.on = true); } },
    { o: 'The scale. Kill floor.', t: [39, 12], i: ['scale'] }
  ];
  function startShift(n) {
    S.shift = n; S.F = {}; S.timers = []; S.subQ = []; P.vx = P.vz = 0; C.state = 'off'; C.rig.root.visible = false;
    for (const d of M.doors) { d.open = 0; d.want = 0; }
    if (n < 3) { S.mask = false; $('mask').style.display = 'none'; cleaver.visible = false; } $('batt').style.display = 'none';
    if (n === 1) { S.power = 1; S.flick = 0; P.x = c(7); P.z = c(40.3); look(0, 0); go(0); after(1.5, () => say(['Twenty-two years. You could walk this plant with your eyes shut.'], '')); hint('MOUSE — look.   WASD — move.   E — use.   SHIFT — hurry.   F — torch.', 9); }
    if (n === 2) { S.power = 1; S.flick = 1; P.x = c(7); P.z = c(33); look(-1.57, 0); go(4); after(1.5, () => say(['They let the floor go on Tuesday. Forty men. They left you the keys.'], '')); after(7, () => say(['Make weight by Friday, Wes, or we pull the line out for scrap.'], 'MGMT')); }
    if (n === 3) { S.power = 1; S.flick = 1; P.x = c(7); P.z = c(33); look(0, 0); go(8); after(1.5, () => say(['It came up short again. It always comes up exactly as short.'], '')); after(6, () => say(['sixty-one point two'], 'THE LINE')); }
  }
  function gradeUI(i) {
    const last = S.graded === 3;
    const html = last ? 'EAR TAG #4417\n\nHANGING WEIGHT   61.2 KG\n\nIt is not a hog.\n\nIt is nothing. It is a hook with a tag on it, and the scale says 61.2, and when you put your hand on the empty air it is warm.\n\n\n[1]  TOO LEAN' :
      'EAR TAG #44' + (11 + S.graded) + '\n\nHANGING WEIGHT   ' + WEIGHTS[S.graded] + ' KG\nFAT COVER        ' + (2 + S.graded % 2) + '\n\n\n[1]  PRIME\n[2]  CHOICE\n[3]  UTILITY';
    S.gradeI = i; showPaper(html, 'card'); S.mode = 'grade';
  }
  function graded() {
    $('paper').classList.remove('show'); S.mode = 'play'; A.punch(); S.grades[S.gradeI].on = false; S.graded++;
    if (S.graded === 3) { hang.forEach((h, k) => { if (Math.hypot(h.x - (S.grades[3].x - 0.5), h.z - S.grades[3].z) < 0.1) h.g.visible = false; }); }
    if (S.graded >= 4) { S.flickT = 1.5; A.sting(false); say(['sixty-one point two'], 'THE LINE'); after(3, () => say(['You grade what comes down the rail. That is all the job ever was.'], '')); go(3); }
    else objective('Grade the rail in COOLER 2. ' + (4 - S.graded) + ' to go.');
  }
  function useInt(o) {
    if (o.door) { const d = o.door; if (d.locked) { say(d.locked, ''); A.rattle(0); return; } d.want = d.want ? 0 : 1; A.latch(0); if (d.want) A.creak(0, 0.06); return; }
    const id = o.id;
    if (id === 'clock') return showPaper('<h3>DUNMORE PROVISIONS<br>TIME CARD</h3><div class="row"><span>NAME</span><span>HALLORAN, W.</span></div><div class="row"><span>POSITION</span><span>FOREMAN / GRADER</span></div><div class="row"><span>SERVICE</span><span>22 YRS</span></div><div class="row now"><span>MON</span><span>IN 06:00</span><span>OUT ——</span></div><div style="margin-top:1em;font-size:0.8em">Never late. Never once.</div>', 'card', () => go(1));
    if (id === 'note_memo') return showPaper('HEAD OFFICE — TO ALL DUNMORE STAFF\n\nThe plant will cease operation at close of business FRIDAY.\n\nFloor staff are released from Tuesday. The foreman will remain to see out the week and to decommission the render line.\n\nThe line is to finish the week AT WEIGHT. Any shortfall will be recovered from the foreman’s final pay.\n\nWe thank you for your service.', '', () => go(2));
    if (id.indexOf('grade') === 0) return gradeUI(+id.slice(5));
    if (id === 'note_radio') {
      if (S.step === 3) { say(['Rail is graded. One came up… I will write it up as short.'], 'WES'); say(['Short is short, Wes. Make weight by Friday.'], 'MGMT'); ints([]); after(7, () => card('WEDNESDAY', 'NIGHT. THE FLOOR IS EMPTY.', () => startShift(2))); return; }
      if (S.step === 7) { say(['You on site? Good. Staff door is round the front.', 'Clock in before you touch anything. They pay by the punch.'], 'WES'); say(['Uh — sure. Who is this? Dispatch?'], 'CLEANER'); say(['…Yes. I will be on the radio the whole time.'], 'WES'); ints([]); after(13, () => card('FRIDAY', 'LAST NIGHT.', () => startShift(3))); return; }
      return;
    }
    if (id === 'rbreaker') { S.line = true; A.breakerSnd(); A.grind(0.2); for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 1.6; after(2.5, () => say(['short'], 'THE LINE')); after(5, () => { hint('RENDER LINE — 61.2 KG SHORT', 8); go(5); }); return; }
    if (id === 'scale') {
      if (S.step === 5) return showPaper('The hanging scale. The hook is empty.\n\nThe needle sits at 61.2 kg.\n\nYou tap the glass. You take the hook off and put it back. You have calibrated this scale every Monday for twenty-two years.\n\n61.2.', '', () => { spawnCleaner(35, 18, 'work'); go(6); });
      if (S.step === 11) return weigh();
    }
    if (id === 'wrap') { S.mask = true; $('mask').style.display = 'block'; cleaver.visible = true; A.paper(); A.rattle(0); say(['It is easier to grade them when they cannot see your face.'], ''); after(4, () => say(['The line does not want hogs. It never said hogs.'], '')); go(9); return; }
    if (id === 'breaker') { S.power = 0; S.flick = 0; A.powerDown(); spawnCleaner(24.5, 27.6, 'work'); C.catches = 0; say(['Hello? …Dispatch? The lights just went.'], 'CLEANER'); after(4, () => hint('He carries a light. You do not need one. Lockers: listen for breathing.', 9)); go(10); return; }
    if (id.indexOf('locker') === 0) { const L = M.lockers.find(l => l.id === id); A.bang(0.7, 0); if (C.state === 'hidden' && C.locker === L) return caught(); say('Empty.', ''); if (C.state === 'hidden') C.hideT = Math.max(C.hideT, 20); return; }
  }
  function weigh() {
    A.rattle(0); A.bang(0.6, 0);
    showPaper('You hang him on the hook by his collar. He has stopped shouting.\n\nThe needle swings. Settles.\n\n61.2 KG.\n\nExactly what the line is short. To the tenth.\n\nBut there is a mark scratched on the dial, further round, and beside it in your own hand: AT WEIGHT.\n\nHe is not there yet.', '', () => { S.mode = 'choice'; $('choice').classList.add('show'); unlockPtr(); });
  }
  function ending(a) {
    $('choice').classList.remove('show'); S.mode = 'end'; A.grind(0);
    $('endH').textContent = a ? 'TOO LEAN' : 'AT WEIGHT';
    $('endTxt').innerHTML = a ?
      'You take him down. You hang his coat in locker 9. You write his name on a time card, and then you write it on forty more.<br><br>You feed him. You send him home. In the morning he will not remember.<br><br>“Same time tomorrow.”<br><br><span style="color:#c83a30">He comes back every night. Play it from his side: HANGING WEIGHT.</span>' :
      'You pull the lever. The line makes weight for the first time in a week.<br><br>On Monday head office sends a van for the scrap. They find the scale, the hook, and the needle sitting at 61.2 with nothing on it.<br><br>The line is short again.<br><br><span style="color:#c83a30">It will always be exactly as short. There is another way this night goes.</span>';
    $('end').classList.add('show'); unlockPtr();
  }

  // ---------- the cleaner ----------
  const dP = new Int16Array(W * H), dL = new Int16Array(W * H), q = new Int32Array(W * H), N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function bfs(tx, tz, d) { d.fill(-1); if (!M.inb(tx, tz)) return; let h = 0, t = 0; const s = tz * W + tx; d[s] = 0; q[t++] = s; while (h < t) { const i = q[h++], x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const nx = x + ax, nz = z + az; if (!M.inb(nx, nz)) continue; const j = nz * W + nx; if (d[j] < 0 && HW.aiPass(nx, nz)) { d[j] = d[i] + 1; q[t++] = j; } } } }
  function spawnCleaner(tx, tz, st) { C.x = c(tx); C.z = c(tz); C.state = st; C.stam = 100; C.locker = null; C.noSee = 0; C.said = false; C.rig.root.visible = true; C.thinkT = 0; C.grace = 0; }
  function caught() {
    C.catches++; A.sting(true); A.scream(0.8, 0);
    if (C.catches < 2) { say(['NO — get OFF —'], 'CLEANER'); hint('He tears loose. He will not get far.', 5); C.state = 'flee'; C.stam = 100; C.locker = null; C.rig.root.visible = true; C.x = P.x - Math.sin(P.yaw) * 1.2; C.z = P.z - Math.cos(P.yaw) * 1.2; const r = HW.collide(C.x, C.z, 0.3); C.x = r[0]; C.z = r[1]; P.slowT = 2.4; C.noSee = 0; C.grace = 3; return; }
    C.state = 'carried'; C.rig.root.visible = false; say(['please. please. I just mop floors.'], 'CLEANER'); after(4, () => say(['Everything gets weighed.'], 'WES')); go(11);
  }
  function updCleaner(dt) {
    if (C.state === 'off' || C.state === 'carried') return; C.t += dt;
    const dx = P.x - C.x, dz = P.z - C.z, d = Math.hypot(dx, dz), sees = d < 13 && HW.los(C.x, C.z, P.x, P.z);
    let spd = 0, mode = 'idle';
    if (C.state === 'work') {
      mode = 'mop'; C.yaw += Math.sin(C.t * 0.7) * dt * 0.6;
      if (S.step === 6 && sees && d < 11) { say(['Oh — hey. Brite-Nite, night clean. They said the place was empty.', 'You the foreman? Is there a radio I am meant to listen out for?'], 'CLEANER'); go(7); }
      if (S.step === 10 && sees && d < 9) { C.state = 'flee'; A.scream(0.7, pan(C.x, C.z).pan); say(['What — what is on your HEAD —'], 'CLEANER'); }
    } else if (C.state === 'flee' || C.state === 'tolocker') {
      mode = 'run'; C.noSee = sees ? 0 : C.noSee + dt; C.stam = Math.max(0, C.stam - dt * 9); spd = C.stam > 0 ? 4.5 : 2.7;
      if (C.grace > 0) C.grace -= dt; else if (d < 1.25 && sees) return caught();
      C.thinkT -= dt;
      if (C.thinkT <= 0) {
        C.thinkT = 0.25; const tx = tileOf(C.x), tz = tileOf(C.z); bfs(tileOf(P.x), tileOf(P.z), dP);
        if (C.state === 'flee' && C.noSee > 1.6 && (d > 9 || C.stam <= 0)) {          // out of sight: pick a locker far from the foreman
          let best = null, bd = 7; for (const L of M.lockers) { const lx = L.tx, lz = L.tz; if (lx < 0) continue; const v = dP[lz * W + lx]; if (v > bd) { bfs(lx, lz, dL); if (dL[tz * W + tx] >= 0 && dL[tz * W + tx] < 26) { bd = v; best = L; } } }
          if (best) { C.state = 'tolocker'; C.locker = best; }
        }
        if (C.state === 'tolocker') { const L = C.locker, lx = L.tx, lz = L.tz; bfs(lx, lz, dL); const here = dL[tz * W + tx]; if (here <= 0 || here === undefined) { C.state = 'hidden'; C.hideT = 0; C.rig.root.visible = false; A.latch(pan(L.x, L.z).pan); return; } let b = null; for (const [ax, az] of N4) { const j = (tz + az) * W + tx + ax; if (M.inb(tx + ax, tz + az) && dL[j] >= 0 && dL[j] < here) { b = [tx + ax, tz + az]; break; } } if (b) { C.nx = c(b[0]); C.nz = c(b[1]); } if (sees && d < 5) { C.state = 'flee'; C.locker = null; } }
        else { let b = null, bv = dP[tz * W + tx]; for (const [ax, az] of N4) { const nx = tx + ax, nz = tz + az; if (!M.inb(nx, nz) || !HW.aiPass(nx, nz)) continue; const v = dP[nz * W + nx]; if (v > bv) { bv = v; b = [nx, nz]; } } if (b) { C.nx = c(b[0]); C.nz = c(b[1]); } else { C.nx = C.x; C.nz = C.z; } }
      }
      const mx = C.nx - C.x, mz = C.nz - C.z, ml = Math.hypot(mx, mz);
      if (ml > 0.05) { const st = Math.min(ml, spd * dt); C.x += mx / ml * st; C.z += mz / ml * st; C.yaw = Math.atan2(mx, mz); } else spd = 0;
      const dt2 = M.zat(tileOf(C.nx), tileOf(C.nz)); if (dt2 === 'D') { const dr = M.doorAt[M.idx(tileOf(C.nx), tileOf(C.nz))]; if (dr && dr.open < 1) { dr.open = dr.want = 1; A.bang(0.5 * pan(C.x, C.z).gain, pan(C.x, C.z).pan); } }
      if (spd > 0 && Math.sin(C.t * 11) > 0.9) { const pn = pan(C.x, C.z); A.step('conc', 0.12 * pn.gain, pn.pan); }
    } else if (C.state === 'hidden') {
      C.hideT += dt; const L = C.locker, pn = pan(L.x, L.z);
      C.bT = (C.bT || 0) - dt; if (C.bT <= 0 && pn.d < 9) { C.bT = 0.9; C.bIn = !C.bIn; A.pant(0.05 + 0.45 * Math.pow(1 - pn.d / 9, 2), C.bIn); }
      if (C.hideT > 38 && pn.d > 14) { C.state = 'flee'; C.stam = 100; C.rig.root.visible = true; C.x = c(L.tx); C.z = c(L.tz); C.locker = null; C.noSee = 0; }
      return;
    }
    const r = C.rig; r.root.position.set(C.x, 0, C.z); r.root.rotation.y = C.yaw; r.pose(dt, spd, mode, C.t);
    const a = HW.ambAt(C.x, C.z), lit = S.shift === 3 ? 0.25 : 0; r.mat.uniforms.uAmb.value.set(a[0] + 0.02 + lit, a[1] + 0.02 + lit * 0.9, a[2] + 0.02 + lit * 0.6);
  }

  // ---------- player ----------
  function pickInt() {
    let best = null, bs = 1e9; const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    for (const o of M.INT) { if (!o.on) continue; const dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz); if (d > o.r) continue; const dot = (dx * fx + dz * fz) / (d + 1e-4); if (d > 0.55 && dot < 0.5) continue; if (!o.door && !M.losTiles(P.x, P.z, o.x, o.z)) continue; const sc = d - dot * 0.9 + (o.door ? 0.35 : 0); if (sc < bs) { bs = sc; best = o; } }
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
    const run = !!(K.ShiftLeft || K.ShiftRight) && mz > 0 && !P.exhaust && C.state !== 'carried';
    let sp = run ? 4.3 : 2.9; if (C.state === 'carried') sp = 2.4; if (P.slowT > 0) { P.slowT -= dt; sp *= 0.4; }
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
    let tx = fx * mz + rx * mx, tz = fz * mz + rz * mx; const tl = Math.hypot(tx, tz); if (tl > 0) { tx = tx / tl * sp; tz = tz / tl * sp; }
    P.vx += (tx - P.vx) * Math.min(1, dt * 8); P.vz += (tz - P.vz) * Math.min(1, dt * 8);
    const ox = P.x, oz = P.z, r = HW.collide(P.x + P.vx * dt, P.z + P.vz * dt, 0.3); P.x = r[0]; P.z = r[1];
    const moved = Math.hypot(P.x - ox, P.z - oz); P.speed = moved / dt;
    if (run && P.speed > 2) { P.stam -= 11 * dt; P.regenT = 1.2; if (P.stam <= 0) { P.stam = 0; P.exhaust = true; } } else { P.regenT -= dt; if (P.regenT <= 0) P.stam = Math.min(100, P.stam + 10 * dt); if (P.stam > 30) P.exhaust = false; }
    P.stepAcc += moved; if (P.stepAcc > (run ? 1.1 : 0.85)) { P.stepAcc = 0; const Z = zoneAt(P.x, P.z); A.step(Z ? Z.step : 'conc', run ? 0.34 : 0.2, 0, true); }
    P.bob += moved * 5.2;
    const st = $('stam'); st.style.opacity = P.stam < 99 ? 0.8 : 0; st.firstChild.style.width = P.stam + '%';
  }
  function updCrumbs(dt) {
    S.crT -= dt;
    if (S.crT <= 0) { S.crT = 0.5; S.trail = []; if (S.target) { bfs(S.target[0], S.target[1], dL); let i = tileOf(P.z) * W + tileOf(P.x); for (let s = 0; s < 8 && dL[i] > 0; s++) { const x = i % W, z = (i / W) | 0; for (const [ax, az] of N4) { const j = (z + az) * W + x + ax; if (M.inb(x + ax, z + az) && dL[j] === dL[i] - 1) { i = j; break; } } if (s > 0) S.trail.push(i); } } }
    for (let i = 0; i < crumbs.length; i++) { const g = crumbs[i], t = S.trail[i]; if (t === undefined) { g.visible = false; continue; } g.visible = true; g.position.set(c(t % W), 0, c((t / W) | 0)); for (const m of g.userData.mats) { m.uniforms.uEmis.value = S.shift === 3 ? 0.9 : 0.5; m.uniforms.uTint.value.setRGB(S.shift === 3 ? 0.9 : 1, S.shift === 3 ? 0.15 : 1, S.shift === 3 ? 0.1 : 0.9); m.uniforms.uAmb.value.set(0.1, 0.1, 0.1); } }
  }
  function update(dt) {
    S.t += dt;
    for (let i = S.timers.length - 1; i >= 0; i--) { const t = S.timers[i]; t.t -= dt; if (t.t <= 0) { S.timers.splice(i, 1); t.fn(); } }
    updPlayer(dt); updInteract(dt); updCleaner(dt); updSubs(dt); updCrumbs(dt);
    for (const d of M.doors) { if (d.open !== d.want) { const dl = d.want - d.open, st = 2.8 * dt; d.open = Math.abs(dl) <= st ? d.want : d.open + Math.sign(dl) * st; } if (d.kind === 'gate') d.mesh.position.y = d.open * 1.95; else d.mesh.rotation.y = (d.ns ? -1 : 1) * d.open * 1.72; const a = HW.ambAt(d.wx, d.wz); HW.setAmb(d.mesh, a[0], a[1], a[2]); }
    if ((Math.floor(S.t * 4) & 7) === 0) for (const h of hang) { const a = HW.ambAt(h.x, h.z); HW.setAmb(h.g, a[0], a[1], a[2]); }
    let pw = S.power; if (pw && (S.flickT > 0 || (S.flick && Math.sin(S.t * 0.9) * Math.sin(S.t * 2.3) > 0.8))) pw = Math.random() < 0.5 ? 0.2 : 1; if (S.flickT > 0) S.flickT -= dt;
    U.uPower.value += (pw - U.uPower.value) * Math.min(1, dt * 26);
    S.fade = Math.min(1, S.fade + dt * 0.6);
  }
  function common(dt) {
    U.uTime.value += dt; const cam = HW.camera;
    cam.position.set(P.x, P.eye + Math.sin(P.bob) * 0.045 * clamp(P.speed / 3, 0, 1), P.z); cam.rotation.set(P.pitch, P.yaw, Math.sin(P.bob * 0.5) * 0.012);
    const hunt = S.shift === 3 && !S.power;
    P.flashOn = P.flash && !hunt; U.uFlI.value += ((P.flashOn ? 1 : 0) - U.uFlI.value) * Math.min(1, dt * 20);
    const cp = Math.cos(P.pitch); P.fd.set(-Math.sin(P.yaw) * cp, Math.sin(P.pitch), -Math.cos(P.yaw) * cp); U.uFlDir.value.copy(P.fd); U.uFlPos.value.set(P.x, P.eye - 0.1, P.z);
    U.uEye.value += ((hunt ? 9 : S.shift === 1 ? 4 : 1) - U.uEye.value) * dt * 1.5;
    const Z = zoneAt(P.x, P.z), out = Z && Z.out; U.uFogFar.value += ((out ? 34 : S.shift === 1 ? 30 : 23) - U.uFogFar.value) * dt * 2;
    const fc = U.uFogCol.value, day = S.shift === 1 && out; fc.r += ((day ? 0.16 : 0) - fc.r) * dt * 2; fc.g += ((day ? 0.17 : 0) - fc.g) * dt * 2; fc.b += ((day ? 0.19 : 0) - fc.b) * dt * 2;
    // his torch is what gives him away
    const cl = S.shift === 3 && (C.state === 'work' || C.state === 'flee' || C.state === 'tolocker') ? 1 : 0;
    U.uDynPos.value[0].set(C.x + Math.sin(C.yaw) * 0.8, 1.3, C.z + Math.cos(C.yaw) * 0.8); U.uDynCol.value[0].set(1.5 * cl, 1.35 * cl, 1.0 * cl);
    const f = S.line ? 1.2 + Math.sin(S.t * 11) * 0.2 : 0; U.uDynPos.value[1].set(M.hopper.x - 1.4, 1.5, M.hopper.z + 0.6); U.uDynCol.value[1].set(f * 1.5, f * 0.6, f * 0.12);
    if (S.line) { grinder.userData.augerA.rotation.x += 2.2 * dt; grinder.userData.augerB.rotation.x -= 2.2 * dt; }
    grinder.userData.m.uniforms.uAmb.value.set(0.03 + f * 0.1, 0.02, 0.02); HW.setAmb(S.plateMesh, 0.03 + f * 0.05, 0.03, 0.03);
    if (cleaver.visible) { const a = HW.ambAt(P.x, P.z); cleaver.material.uniforms.uAmb.value.set(a[0] + 0.08, a[1] + 0.08, a[2] + 0.09); cleaver.position.y = -0.24 + Math.sin(P.bob) * 0.012; }
    PU.uFade.value = S.fade; PU.uIns.value = hunt ? 0.22 : S.shift === 2 ? 0.1 : 0; PU.uChase.value = hunt && C.state === 'flee' ? 0.6 : 0; PU.uPulse.value = 0.5 + 0.5 * Math.sin(S.t * 6); PU.uCold.value = Z && Z.cold ? 0.6 : 0; PU.uFlash.value = Math.max(0, PU.uFlash.value - dt * 2);
    A.update(dt, { power: U.uPower.value, outdoor: out, cold: Z && Z.cold, ins: hunt ? 0.5 : S.shift === 2 ? 0.25 : 0, fear: hunt ? 0.5 : 0, chase: hunt && (C.state === 'flee' || C.state === 'tolocker') ? 0.7 : 0, scrape: 0, scrapePan: 0, tired: clamp(1 - P.stam / 60, 0, 1), dead: S.mode === 'title' || S.mode === 'end' });
  }
  function tick(dt) { if (S.mode === 'play') update(dt); if (S.mode !== 'load') common(dt); }
  let last = 0;
  function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; tick(dt); HW.render(); }
  HW.step = (sec, h) => { h = h || 1 / 30; for (let t = 0; t < sec; t += h) tick(h); HW.render(); return S.mode; };

  // ---------- input ----------
  function lockPtr() { const cv = $('view'); try { const p = cv.requestPointerLock && cv.requestPointerLock(); if (p && p.catch) p.catch(() => { S.nolock = true; }); } catch (e) { S.nolock = true; } }
  function unlockPtr() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  function pause(on) { if (on && S.mode === 'play') { S.mode = 'pause'; $('pause').classList.add('show'); unlockPtr(); } else if (!on && S.mode === 'pause') { $('pause').classList.remove('show'); S.mode = 'play'; lockPtr(); } }
  function bind() {
    addEventListener('keydown', e => {
      if (e.code === 'Tab' || e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault(); if (e.repeat) return; K[e.code] = true;
      if (S.mode === 'grade') { if (e.code === 'Digit1' || e.code === 'Numpad1' || (S.graded < 3 && /^(Digit|Numpad)[23]$/.test(e.code))) graded(); return; }
      if (S.mode === 'paper') { if (e.code === 'KeyE' || e.code === 'Escape' || e.code === 'Space') { K.KeyE = false; closePaper(); } return; }
      if (S.mode === 'card') { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') closeCard(); return; }
      if (S.mode === 'choice') { if (e.code === 'Digit1') ending(true); if (e.code === 'Digit2') ending(false); return; }
      if (e.code === 'Escape') return pause(S.mode === 'play');
      if (S.mode !== 'play') return;
      if (e.code === 'KeyF') { P.flash = !P.flash; A.click(); }
      if (e.code === 'KeyE' && S.cur && !S.cur.hold) useInt(S.cur);
    });
    addEventListener('keyup', e => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; });
    document.addEventListener('mousemove', e => { const r = $('stage').getBoundingClientRect(); S.mx = clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); S.mIn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (S.mode !== 'play') return; if (document.pointerLockElement !== $('view') && !S.nolock) return; P.tyaw -= e.movementX * 0.0023 * S.sens; P.tpitch = clamp(P.tpitch - e.movementY * 0.0023 * S.sens, -1.3, 1.3); });
    $('view').addEventListener('mousedown', () => { if (S.mode === 'play' && document.pointerLockElement !== $('view') && !S.nolock) lockPtr(); });
    $('card').addEventListener('mousedown', closeCard);
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== $('view') && S.mode === 'play' && !S.nolock) pause(true); });
    document.addEventListener('pointerlockerror', () => { S.nolock = true; });
    $('start').onclick = () => { A.init(); $('title').classList.remove('show'); S.graded = 0; S.line = false; S.mask = false; $('mask').style.display = 'none'; cleaver.visible = false; hang.forEach(h => h.g.visible = true); A.grind(0); for (const m of furnaceMesh.userData.mats) m.uniforms.uEmis.value = 0; S.fade = 0; card('MONDAY', 'DAY SHIFT. DUNMORE PROVISIONS. THE LAST WEEK.', () => startShift(1)); };
    $('resume').onclick = () => pause(false);
    const toTitle = () => { for (const id of ['pause', 'end', 'choice']) $(id).classList.remove('show'); $('title').classList.add('show'); S.mode = 'title'; A.grind(0); };
    $('restart').onclick = toTitle; $('endBtn').onclick = toTitle; $('c1').onclick = () => ending(true); $('c2').onclick = () => ending(false);
    $('sens').oninput = e => { S.sens = +e.target.value; }; $('vol').oninput = e => A.setVol(+e.target.value);
  }
  addEventListener('load', () => {
    HW.initGfx($('view')); PU = HW.PU;
    HW.loadTextures(() => HW.loadModels(['grader', 'carcass', 'body', 'barrel', 'shotgun', 'grinder', 'cage', 'scale', 'cart', 'cleaner'], () => {
      HW.buildWorld(); M = HW.M; buildDynamic(); bind(); P.x = c(7); P.z = c(40.3); S.mode = 'title'; $('load').style.display = 'none'; requestAnimationFrame(frame);
    }));
  });
  HW.dbg = { S, P, C, K, go, startShift(n) { $('title').classList.remove('show'); $('card').classList.remove('show'); S.mode = 'play'; startShift(n); }, tp(tx, tz, y) { P.x = c(tx); P.z = c(tz); if (y !== undefined) look(y, 0); }, look, caught, state() { return { mode: S.mode, shift: S.shift, step: S.step, x: +(P.x / T).toFixed(1), z: +(P.z / T).toFixed(1), c: C.state, cx: +(C.x / T).toFixed(1), cz: +(C.z / T).toFixed(1), catches: C.catches, graded: S.graded, cur: S.cur && S.cur.id }; } };
})();
