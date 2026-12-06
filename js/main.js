/* Some Me-Time – screens (body class st-*: title, weeks, play, playback, menu, results), input (tap, drag, keyboard),
   the frame loop, the week playing out, saving stars, and sharing.
   Console helpers for testing: SMT.debug.week(n), .solve() (fills in a 3-star answer), .unlock(), .forget(). */
(function () {
  "use strict";
  const SMT = window.SMT, TX = SMT.TEXT, B = SMT.Board, D = SMT.D;
  const SITE_URL = "https://memoryleakgames.com/some-me-time/";
  const $ = function (id) { return document.getElementById(id); };
  const canvas = $("game"), ctx = canvas.getContext("2d");
  const pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  // Nature sounds per chapter: evenings in the rain, mornings with birds, the long weekend outdoors, moving in the rain.
  const SCENES = ["rain", "birds", "breeze", "rain"];

  // ---- Saved data (browser only): smt.stars = { week index: best stars } ----
  const store = {
    get: function (k, d) { try { const v = localStorage.getItem("smt." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem("smt." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };
  const stars = store.get("stars", {});
  const unlocked = function (i) { return i === 0 || (stars[i - 1] || 0) >= 1; };
  const nextWeek = function () { for (let i = 0; i < SMT.WEEKS.length; i++) if (!stars[i]) return i; return SMT.WEEKS.length - 1; };

  // ---- Touch ----
  let touch = window.matchMedia("(pointer: coarse)").matches;
  document.body.classList.toggle("touch", touch);
  window.addEventListener("touchstart", function () { if (!touch) { touch = true; document.body.classList.add("touch"); } }, { once: true, passive: true });

  // ---- Canvas size ----
  const view = { W: 0, H: 0, dpr: 1 };
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
    view.W = innerWidth; view.H = innerHeight; view.dpr = dpr;
  }
  const recheck = function () { resize(); setTimeout(resize, 250); setTimeout(resize, 800); };
  window.addEventListener("resize", recheck);
  window.addEventListener("orientationchange", recheck);

  // ---- State ----
  let state = "title", wi = 0, plan = null, lastResult = null;
  const ui = { sel: null, hover: null, cursor: null, line: "", mood: "calm", drag: null, play: null, toast: null, t: 0 };

  const SCREENS = { title: "s-title", weeks: "s-weeks", menu: "s-menu", results: "s-results" };
  function show(s) {
    state = s;
    document.body.className = document.body.className.replace(/\bst-\w+/g, "").trim() + " st-" + s;
    Object.keys(SCREENS).forEach(function (k) { $(SCREENS[k]).hidden = k !== s; });
    $("bar").hidden = !(s === "play" || s === "playback" || s === "menu");
    const focus = { title: "play-btn", menu: "resume-btn", results: "next-btn", weeks: "w-back" }[s];
    if (focus && !touch) setTimeout(function () { const el = $(focus); if (el && !el.closest("[hidden]")) el.focus({ preventScroll: true }); }, 30);
  }
  function say(text, mood) {
    ui.line = text; ui.mood = mood || "calm";
    ui.toast = { text: text, from: ui.t, until: ui.t + 2.6 + text.length * 0.035 };
    $("live").textContent = text;
  }

  // ---- Title ----
  function fillTitle() {
    $("t-title").textContent = TX.title;
    $("t-dek").textContent = TX.dek;
    $("t-how").textContent = TX.how;
    $("t-keys").textContent = TX.keys;
    const any = Object.keys(stars).length > 0;
    $("play-btn").textContent = (any ? TX.cont : TX.play) + " ▶";
    $("weeks-btn").textContent = TX.weeksBtn;
    const total = Object.keys(stars).reduce(function (s, k) { return s + stars[k]; }, 0);
    $("progress-line").textContent = any ? Object.keys(stars).length + " of " + SMT.WEEKS.length + " weeks · " + total + " ★" : "";
  }
  function showTitle() { plan = null; SMT.sound.scene(null); SMT.sound.duck(false); fillTitle(); show("title"); }

  // ---- Weeks ----
  function showWeeks() {
    $("w-title").textContent = TX.weeks.title;
    $("w-dek").textContent = TX.weeks.dek;
    $("w-saved").textContent = TX.weeks.saved;
    const list = $("w-list"); list.textContent = "";
    SMT.CHAPTERS.forEach(function (ch, ci) {
      const h = document.createElement("h3");
      h.textContent = ch.name + " "; const sm = document.createElement("small"); sm.textContent = ch.note; h.appendChild(sm);
      list.appendChild(h);
      const row = document.createElement("div"); row.className = "w-row"; list.appendChild(row);
      SMT.WEEKS.forEach(function (w, i) {
        if (w.ch !== ci) return;
        const b = document.createElement("button"); b.type = "button"; b.className = "w-tile";
        const open = unlocked(i);
        if (!open) { b.classList.add("locked"); b.disabled = true; b.title = TX.weeks.locked; }
        if (plan && i === wi) b.classList.add("current");
        const s = stars[i] || 0;
        b.innerHTML = "<small></small><b></b><span class='tile-stars'></span>";
        b.children[0].textContent = "Week " + (i + 1);
        b.children[1].textContent = open ? w.title : "?";
        b.children[2].innerHTML = "<span class='on'>" + "★".repeat(s) + "</span>" + "★".repeat(3 - s);
        b.setAttribute("aria-label", "Week " + (i + 1) + ": " + (open ? w.title + ", " + s + " of 3 stars" : TX.weeks.locked));
        b.addEventListener("click", function () { SMT.sound.ui(); startWeek(i); });
        row.appendChild(b);
      });
    });
    show("weeks");
  }

  // ---- A week ----
  function startWeek(i) {
    SMT.sound.unlock();
    wi = i; plan = new SMT.Plan(SMT.WEEKS[i]);
    ui.sel = null; ui.hover = null; ui.drag = null; ui.play = null; ui.cursor = null; after.lastBad = {};
    $("bar-kicker").textContent = "Week " + (i + 1) + " of " + SMT.WEEKS.length + " · " + SMT.CHAPTERS[plan.week.ch].name;
    $("bar-week").textContent = plan.week.title;
    say(plan.week.intro, "happy");
    SMT.sound.music(true); SMT.sound.duck(false); SMT.sound.scene(SCENES[plan.week.ch]);
    show("play"); refreshButtons();
  }
  function refreshButtons() {
    if (!plan) return;
    $("undo-btn").disabled = !plan.past.length;
    $("reset-btn").disabled = !plan.placedCount();
    $("done-btn").disabled = plan.check().any;
  }
  // After any change: rules first, then Bloop.
  function after(kind, it) {
    const before = after.lastBad || {};
    const chk = plan.check();
    const fresh = Object.keys(chk.uids).filter(function (u) { return !before[u] || chk.uids[u].length > before[u].length; });
    after.lastBad = chk.uids;
    if (fresh.length) {
      const ri = chk.uids[fresh[0]][0];
      SMT.sound.fx("bonk");
      say(TX.bloop.broken + TX.rule(plan.week.rules[ri], plan.week), "sad");
    } else if (kind === "place") {
      SMT.sound.fx("place");
      if (plan.placedCount() === plan.items.length && !plan.week.finale) say(pick(TX.bloop.allIn).replace("{free}", TX.free(plan.week)), "happy");
      else say(pick(TX.bloop.place), "happy");
    } else if (kind === "back") { SMT.sound.fx("back"); say(pick(TX.bloop.back)); }
    refreshButtons();
  }
  function placeAt(it, d, h, exact) {
    let top = exact != null && plan.fits(it, d, exact) ? exact : plan.fitAround(it, d, h);
    if (top == null) { SMT.sound.fx("bonk"); say(pick(TX.bloop.noFit), "sad"); return false; }
    plan.place(it, d, top); ui.sel = null; after("place", it); return true;
  }
  function sendBack(it) { plan.remove(it); after("back", it); }

  function done() {
    if (!plan || plan.check().any) return;
    SMT.sound.ui();
    ui.sel = null; ui.drag = null; ui.cursor = null;
    ui.play = { di: 0, k: 0, t0: ui.t, said: {}, empty: {} };
    show("playback");
    ["undo-btn", "reset-btn", "done-btn"].forEach(function (id) { $(id).disabled = true; });
    $("live").textContent = TX.playback.skip;
  }
  function stepPlayback() {
    const p = ui.play, w = plan.week, per = 1.0, el = ui.t - p.t0;
    const di = Math.floor(el / per);
    if (di >= w.days.length) { if (el > w.days.length * per + 0.4) finishWeek(); p.di = -1; return; }
    p.di = di; p.k = (el % per) / per;
    const d = w.days[di];
    if (plan.dayEmpty(d) && !p.empty[di]) { p.empty[di] = 1; say(TX.playback.empty, "sleep"); SMT.sound.fx("sigh"); }
    plan.items.forEach(function (it, n) {
      if (it.d !== d || p.said[it.uid]) return;
      if (p.k > (it.h - w.from + 0.5) / (w.to - w.from)) { p.said[it.uid] = 1; SMT.sound.fx("chime", n); say(TX.items[it.id].line, "happy"); }
    });
  }
  function finishWeek() {
    ui.play = null;
    const s = Math.max(1, plan.stars()), prev = stars[wi] || 0;
    if (s > prev) { stars[wi] = s; store.set("stars", stars); }
    const placed = plan.placedCount(), total = plan.items.length, empty = plan.emptyDays()[0];
    const R = TX.results, free = TX.free(plan.week);
    $("r-kicker").textContent = R.kicker(wi + 1) + " · " + plan.week.title;
    $("r-stars").innerHTML = "<span class='on'>" + "★".repeat(s) + "</span><span class='off'>" + "★".repeat(3 - s) + "</span>";
    $("r-stars").setAttribute("aria-label", s + " of 3 stars");
    $("r-name").textContent = R.starsName[s];
    const st = [R.placed(placed, total)];
    if (s === 3 && empty != null) st.push(R.emptyDay(TX.daysLong[empty]));
    $("r-stats").textContent = st.join(" · ");
    let line = plan.week.finale ? R.finale : R.lines[s].replace("{free}", free);
    if (wi === SMT.WEEKS.length - 1) line += " " + R.allDone;
    $("r-line").textContent = line;
    const last = wi >= SMT.WEEKS.length - 1;
    $("next-btn").textContent = last ? R.weeks : R.next;
    $("again-btn").textContent = R.again;
    $("r-weeks-btn").textContent = R.weeks;
    $("r-weeks-btn").hidden = last;
    $("r-status").textContent = "";
    $("share-btn").textContent = canShareSheet() ? "Share ▶" : "Copy result";
    lastResult = { n: wi + 1, title: plan.week.title, placed: placed, total: total, stars: s,
      freeDay: s === 3 && empty != null ? TX.daysLong[empty] : null, plan: plan };
    SMT.fontsReady().then(function () { SMT.drawShare($("share-card"), lastResult); });
    SMT.sound.fx("sparkle");
    show("results");
  }

  // ---- Sharing ----
  function canShareSheet() { return !!navigator.share && touch; }
  function shareText() {
    const r = lastResult;
    return TX.share.line(r.n, r.title, r.placed, r.total, r.stars, r.freeDay) + "\n" + SITE_URL;
  }
  function status(t) { $("r-status").textContent = t; }
  function cardBlob() {
    return new Promise(function (resolve, reject) {
      try { $("share-card").toBlob(function (b) { b ? resolve(b) : reject(new Error("no image")); }, "image/png"); }
      catch (e) { reject(e); }
    });
  }
  function share() {
    SMT.sound.ui();
    const text = shareText();
    if (canShareSheet()) {
      cardBlob().then(function (blob) {
        const file = new File([blob], "some-me-time.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], text: text });
        return navigator.share({ text: text });
      }, function () { return navigator.share({ text: text }); }).catch(function (e) {
        if (e && e.name === "AbortError") return;
        copy(text);
      });
    } else copy(text);
  }
  function copy(text) {
    const ok = function () { status(TX.share.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
    function fallback() {
      const t = document.createElement("textarea");
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); ok(); } catch (e) { status(TX.share.cantCopy); }
      t.remove();
    }
  }
  function saveImage() {
    SMT.sound.ui();
    cardBlob().then(function (blob) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "some-me-time-week-" + lastResult.n + ".png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      status(TX.share.saved);
    }, function () { status(TX.share.cantSave); });
  }

  // ---- Menu ----
  function openMenu() {
    if (state !== "play") return;
    $("m-title").textContent = TX.pause.title;
    $("m-line").textContent = TX.pause.line;
    show("menu"); SMT.sound.duck(true);
  }
  function closeMenu() { show("play"); SMT.sound.duck(false); }

  // ---- Pointer input on the calendar ----
  let down = null;
  function pt(e) { return { x: e.clientX, y: e.clientY }; }
  canvas.addEventListener("pointerdown", function (e) {
    if (state === "playback") { finishWeek(); return; }
    if (state !== "play") return;
    SMT.sound.unlock();
    const p = pt(e), h = B.hit(p.x, p.y, plan);
    down = { x: p.x, y: p.y, hit: h, id: e.pointerId };
    ui.cursor = null;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener("pointermove", function (e) {
    if (state !== "play") return;
    const p = pt(e);
    const cell = B.cellAt(p.x, p.y, plan);
    ui.hover = e.pointerType === "mouse" ? cell : null;
    if (!down || !down.hit) return;
    const hit = down.hit;
    if (!ui.drag && (hit.type === "chip" || hit.type === "item") && Math.hypot(p.x - down.x, p.y - down.y) > 8) {
      const it = plan.items[hit.uid];
      ui.drag = { uid: hit.uid, fromCal: hit.type === "item", grab: hit.type === "item" ? hit.cell.h - it.h : 0, moved: true, x: p.x, y: p.y };
      ui.sel = null;
      SMT.sound.fx("pick");
    }
    if (ui.drag) { ui.drag.x = p.x; ui.drag.y = p.y; }
  });
  function endPointer(e) {
    if (!down) return;
    const p = pt(e), hit = down.hit, drag = ui.drag;
    down = null; ui.drag = null;
    if (state !== "play") return;
    if (drag) {
      const it = plan.items[drag.uid], cell = B.cellAt(p.x, p.y, plan);
      if (cell) {
        if (drag.fromCal) {
          // Moving a placed block: lift it, try the new spot, put it back if that fails.
          const was = [it.d, it.h];
          it.d = null; it.h = null;
          const top = plan.fits(it, cell.d, cell.h - drag.grab) ? cell.h - drag.grab : plan.fitAround(it, cell.d, cell.h);
          it.d = was[0]; it.h = was[1];
          if (top == null) { SMT.sound.fx("bonk"); say(pick(TX.bloop.noFit), "sad"); return; }
          plan.past.push(plan.snapshot()); it.d = cell.d; it.h = top; after("place", it);
        } else placeAt(it, cell.d, cell.h, cell.h - drag.grab);
      } else if (drag.fromCal) sendBack(it);
      return;
    }
    if (!hit) { ui.sel = null; return; }
    if (hit.type === "chip") { ui.sel = ui.sel === hit.uid ? null : hit.uid; SMT.sound.fx("pick"); if (ui.sel != null) say(TX.items[plan.items[ui.sel].id].name + ", " + plan.items[ui.sel].len + (plan.items[ui.sel].len === 1 ? " hour" : " hours") + ". Tap a gap."); }
    else if (hit.type === "item") { const it = plan.items[hit.uid]; sendBack(it); ui.sel = it.uid; }
    else if (hit.type === "cell") {
      if (ui.sel != null) placeAt(plan.items[ui.sel], hit.cell.d, hit.cell.h);
      else if (plan.placedCount() < plan.items.length) say(TX.pickFirst);
    }
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", function () { down = null; ui.drag = null; });
  canvas.addEventListener("pointerleave", function () { ui.hover = null; });

  // ---- Keyboard ----
  function trayOrder() { return B.L ? B.L.tray.chips.map(function (k) { return k.uid; }) : []; }
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === "m" || k === "M") { toggleMute(); return; }
    if (state === "playback") { if (k === " " || k === "Enter" || k === "Escape") { e.preventDefault(); finishWeek(); } return; }
    if (state === "menu" && k === "Escape") { closeMenu(); return; }
    if (state !== "play") return;
    const w = plan.week;
    if (k === "Escape") { if (ui.sel != null) ui.sel = null; else openMenu(); return; }
    if (/^[1-9]$/.test(k)) {
      const u = trayOrder()[+k - 1];
      if (u != null) { ui.sel = u; SMT.sound.fx("pick"); say(TX.items[plan.items[u].id].name + ". Arrows to move, Enter to place."); if (!ui.cursor) ui.cursor = { di: 0, h: w.from }; }
      return;
    }
    if (k === "z" || k === "Z" || k === "u" || k === "U") { if (plan.undo()) { after("undo"); SMT.sound.fx("back"); } return; }
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (arrows[k]) {
      e.preventDefault();
      if (!ui.cursor) ui.cursor = { di: 0, h: w.from };
      else {
        ui.cursor.di = Math.max(0, Math.min(w.days.length - 1, ui.cursor.di + arrows[k][0]));
        ui.cursor.h = Math.max(w.from, Math.min(w.to - 1, ui.cursor.h + arrows[k][1]));
      }
      ui.hover = { di: ui.cursor.di, d: w.days[ui.cursor.di], h: ui.cursor.h };
      return;
    }
    if (!ui.cursor) return;
    const d = w.days[ui.cursor.di], here = plan.itemAt(d, ui.cursor.h);
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (document.activeElement && document.activeElement.tagName === "BUTTON" && document.activeElement !== document.body) document.activeElement.blur();
      if (ui.sel != null) placeAt(plan.items[ui.sel], d, ui.cursor.h);
      else if (here) { sendBack(here); ui.sel = here.uid; }
    } else if ((k === "Backspace" || k === "Delete") && here) { e.preventDefault(); sendBack(here); }
  });

  // ---- Buttons ----
  function toggleMute() {
    SMT.sound.setMuted(!SMT.sound.muted);
    $("mute-btn").setAttribute("aria-pressed", SMT.sound.muted ? "true" : "false");
    $("mute-btn").setAttribute("aria-label", SMT.sound.muted ? "Sound off" : "Sound on");
  }
  $("mute-btn").addEventListener("click", function () { toggleMute(); SMT.sound.unlock(); });
  $("mute-btn").setAttribute("aria-pressed", SMT.sound.muted ? "true" : "false");
  $("play-btn").addEventListener("click", function () { SMT.sound.ui(); startWeek(nextWeek()); });
  $("weeks-btn").addEventListener("click", function () { SMT.sound.ui(); showWeeks(); });
  $("w-back").addEventListener("click", function () { SMT.sound.ui(); if (plan) show("play"); else showTitle(); });
  $("menu-btn").addEventListener("click", function () { SMT.sound.ui(); openMenu(); });
  $("resume-btn").addEventListener("click", function () { SMT.sound.ui(); closeMenu(); });
  $("m-weeks-btn").addEventListener("click", function () { SMT.sound.ui(); showWeeks(); });
  $("quit-btn").addEventListener("click", function () { SMT.sound.ui(); showTitle(); });
  $("undo-btn").addEventListener("click", function () { if (plan.undo()) { SMT.sound.fx("back"); after("undo"); } });
  $("reset-btn").addEventListener("click", function () { plan.reset(); ui.sel = null; SMT.sound.fx("back"); after("undo"); say(plan.week.intro); });
  $("done-btn").addEventListener("click", done);
  $("next-btn").addEventListener("click", function () { SMT.sound.ui(); if (wi >= SMT.WEEKS.length - 1) { plan = null; showWeeks(); } else startWeek(wi + 1); });
  $("again-btn").addEventListener("click", function () { SMT.sound.ui(); startWeek(wi); });
  $("r-weeks-btn").addEventListener("click", function () { SMT.sound.ui(); plan = null; showWeeks(); });
  $("share-btn").addEventListener("click", share);
  $("save-btn").addEventListener("click", saveImage);
  [["undo-btn", TX.undo], ["reset-btn", TX.reset], ["done-btn", TX.done], ["resume-btn", TX.resume], ["m-weeks-btn", TX.weeksBtn], ["quit-btn", TX.quit]]
    .forEach(function (b) { $(b[0]).textContent = b[1]; });
  document.addEventListener("visibilitychange", function () { SMT.sound.sleep(document.hidden); });
  // Browsers only allow sound after a tap or key press: start the music on the first one, wherever it lands.
  function firstTouch() {
    window.removeEventListener("pointerdown", firstTouch, true); window.removeEventListener("keydown", firstTouch, true);
    SMT.sound.unlock(); SMT.sound.music(true);
  }
  window.addEventListener("pointerdown", firstTouch, true); window.addEventListener("keydown", firstTouch, true);

  // ---- Title backdrop: self-care blocks drifting past ----
  const drift = Object.keys(TX.items).map(function (id, i) { return { id: id, x: (i * 137) % 100 / 100, y: (i * 61) % 100 / 100, s: 0.6 + ((i * 37) % 10) / 20 }; });
  function drawBackdrop(t) {
    const W = view.W, H = view.H;
    ctx.fillStyle = D.col("cream"); ctx.fillRect(0, 0, W, H);
    D.blob(ctx, W * 0.08, H * 0.15, Math.max(W, H) * 0.2, D.col("lav", 0.5), 1, t * 0.2, 0.06);
    D.blob(ctx, W * 0.95, H * 0.88, Math.max(W, H) * 0.24, D.col("peach", 0.5), 3, t * 0.2, 0.06);
    drift.forEach(function (b, i) {
      const x = ((b.x + t * 0.012 * b.s) % 1.2 - 0.1) * W, y = b.y * H + Math.sin(t * 0.5 + i) * 8;
      const it = TX.items[b.id];
      B.drawBlock(ctx, { x: x, y: y, w: 120, h: 30 + SMT.CAT[b.id] * 10 }, D.col("mint", 0.9), D.col("mintD"), it.emoji, it.name, { rowH: 30, alpha: 0.55 });
    });
    D.bloop(ctx, W - 70, H - 80, 34, t, "happy");
  }

  // ---- Frame loop ----
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
    ui.t += dt;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    if (plan && (state === "play" || state === "playback" || state === "menu" || state === "results" || (state === "weeks" && plan))) {
      if (state === "playback") stepPlayback();
      const bar = $("bar"), acts = $("acts");
      const top = bar.hidden ? 0 : bar.getBoundingClientRect().bottom;
      const ar = acts.getBoundingClientRect(), bottom = !bar.hidden && ar.top > view.H / 2 ? view.H - ar.top : 0;
      B.layout(view.W, view.H, top, bottom, plan, ui);
      B.draw(ctx, plan, ui);
    } else drawBackdrop(ui.t);
    requestAnimationFrame(frame);
  }

  // ---- Start ----
  resize();
  fillTitle();
  show("title");
  requestAnimationFrame(frame);

  SMT.debug = {
    week: function (n) { startWeek((n || 1) - 1); },
    solve: function () {
      if (!plan) return;
      const w = plan.week, free = w.days.filter(function (d) { return !w.fixed.some(function (f) { return f.d === d; }); });
      let got = null;
      [free[0] == null ? -1 : free[0], -1].some(function (ban) {
        SMT.solve(w, ban, function (P) { got = P.snapshot(); return false; }, 1);
        return !!got;
      });
      if (got) { plan.past.push(plan.snapshot()); plan.restore(got); after("place"); }
      return !!got;
    },
    plan: function () { return plan; },
    unlock: function () { SMT.WEEKS.forEach(function (w, i) { if (!stars[i]) stars[i] = 1; }); store.set("stars", stars); fillTitle(); },
    forget: function () { Object.keys(stars).forEach(function (k) { delete stars[k]; }); store.set("stars", stars); fillTitle(); }
  };
})();
