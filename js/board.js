/* Some Me-Time – the play area: Unwindr's calendar, the tray of self-care blocks, the rule cards and Bloop.
   Everything here is the Unwindr world (pastel, rounded, no black outlines). SMT.Board.layout() works out where
   things go for the screen size; draw() paints a frame; hit() says what's under a point. Sizes are CSS pixels.
   Layouts: "tall" (phones upright: Bloop, rules, calendar, tray stacked), "wide" (calendar left, a column on the
   right), and "compact" (short screens such as phones sideways: no Bloop row, his lines pop up as a toast). */
(function () {
  "use strict";
  const SMT = window.SMT, D = SMT.D, TX = SMT.TEXT;
  const KIND = { work: ["lav", "lavD"], chores: ["butter", "butterD"], plans: ["peach", "peachD"], meeting: ["sky", "skyD"],
    wedding: ["rose", "roseD"], move: ["stone", "stoneD"] };
  const F = function (size, w) { return (w || 500) + " " + Math.round(size * 10) / 10 + "px Rubik, system-ui, sans-serif"; };
  const EMOJI = function (size) { return Math.round(size) + "px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif"; };

  function wrap(ctx, text, maxW, font, maxLines) {
    ctx.font = font;
    const words = String(text).split(" "), lines = [];
    let cur = "";
    words.forEach(function (w) {
      const t = cur ? cur + " " + w : w;
      if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      lines.length = maxLines;
      let l = lines[maxLines - 1];
      while (l.length > 1 && ctx.measureText(l + "…").width > maxW) l = l.slice(0, -1);
      lines[maxLines - 1] = l + "…";
    }
    return lines;
  }
  function textLines(ctx, lines, x, y, lh, font, col, align) {
    ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || "left"; ctx.textBaseline = "top";
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
  }

  const B = { L: null, wrap: wrap };

  // ---- Layout ----
  B.layout = function (W, H, top, bottom, plan, ui) {
    const P = 10, w = plan.week, rows = w.to - w.from;
    const L = { W: W, H: H, top: top, bottom: bottom };
    const availH = H - top - bottom;
    L.compact = availH < 400;
    L.wide = !L.compact && W > availH * 1.15 && W >= 640;
    const ctx = B.mctx || (B.mctx = document.createElement("canvas").getContext("2d"));
    const unplaced = plan.items.filter(function (it) { return it.d == null || (ui.drag && ui.drag.uid === it.uid && ui.drag.fromCal); });

    function rulesBox(width, size) {
      const lh = size * 1.3, out = { lines: [], lh: lh, size: size };
      const gap = L.compact ? 2 : 6;
      let h = size * 1.3 + (L.compact ? 5 : 8);
      const rules = w.rules.length ? w.rules : [null];
      rules.forEach(function (r, i) {
        const t = r ? TX.rule(r, w) : TX.noRules;
        const ls = wrap(ctx, t, width - 26, F(size, 500));
        out.lines.push({ i: r ? i : -1, lines: ls, y: h });
        h += ls.length * lh + gap;
      });
      out.h = h + 2;
      return out;
    }
    function trayBox(width, compactChips) {
      const tiny = compactChips === 2, ch = tiny ? 24 : compactChips ? 28 : 34, gap = tiny ? 4 : 5, chips = [];
      let x = 0, y = L.compact ? 17 : 20, rowsN = 1;
      unplaced.forEach(function (it) {
        const name = TX.items[it.id].name, emo = TX.items[it.id].emoji;
        ctx.font = F(13, 600);
        const cw = tiny ? 44 : compactChips ? 48 : Math.min(width, 44 + ctx.measureText(name).width + 30);
        if (x > 0 && x + cw > width) { x = 0; y += ch + gap; rowsN++; }
        chips.push({ uid: it.uid, x: x, y: y, w: cw, h: ch, name: name, emoji: emo, len: it.len });
        x += cw + gap;
      });
      return { chips: chips, h: unplaced.length ? y + ch + 4 : 40, ch: ch, compactChips: compactChips };
    }

    if (L.wide || L.compact) {
      const colW = Math.max(200, Math.min(L.compact ? 380 : 340, Math.round(W * (L.compact ? 0.46 : 0.32))));
      const rx = W - colW - P;
      let y = top + 6;
      if (!L.compact) { L.bloop = { x: rx, y: y, w: colW, h: 64 }; y += 70; }
      let size = L.compact ? 11.5 : 13;
      let rb = rulesBox(colW, size), tb = trayBox(colW, false);
      const room = top + availH - 6 - y;
      if (rb.h + tb.h + 8 > room) tb = trayBox(colW, 1);
      while (rb.h + tb.h + 8 > room && size > 9.5) { size -= 0.5; rb = rulesBox(colW, size); }
      if (rb.h + tb.h + 8 > room) tb = trayBox(colW, 2);
      L.rules = Object.assign({ x: rx, y: y, w: colW }, rb);
      y += rb.h + 8;
      L.tray = Object.assign({ x: rx, y: y, w: colW }, tb);
      L.cal = { x: P + (L.compact ? 0 : 4), y: top + 6, w: rx - P - 12 - (L.compact ? 0 : 4), h: availH - 12 };
    } else {
      let y = top + 6;
      const cw = W - P * 2;
      L.bloop = { x: P, y: y, w: cw, h: 60 }; y += 66;
      let size = 13;
      let rb = rulesBox(cw, size), tb = trayBox(cw, false);
      const minCal = rows * 26 + 34;
      if (availH - 72 - rb.h - tb.h - 16 < minCal) tb = trayBox(cw, true);
      while (availH - 72 - rb.h - tb.h - 16 < minCal && size > 10) { size -= 0.5; rb = rulesBox(cw, size); }
      L.rules = Object.assign({ x: P, y: y, w: cw }, rb);
      y += rb.h + 6;
      L.tray = Object.assign({ x: P, w: cw, y: top + availH - tb.h - 6 }, tb);
      L.cal = { x: P, y: y, w: cw, h: L.tray.y - y - 10 };
    }
    B.geom(L.cal, w, L.wide || L.compact ? 60 : 66);
    // Tall screens: the tray sits just under the calendar.
    if (!L.wide && !L.compact) L.tray.y = Math.min(L.tray.y, L.cal.y + L.cal.h + 16);
    B.L = L;
    return L;
  };

  // Calendar geometry inside rect c ({x, y, w, h}); rows are at most maxRow tall, and c.h shrinks to fit them.
  B.geom = function (c, w, maxRow) {
    const rows = w.to - w.from, hasTags = w.days.some(function (d) { return (w.tags[d] || []).length; });
    c.labelW = c.w < 360 ? 30 : c.w > 700 ? 50 : 38;
    c.headH = (c.h < 200 ? 18 : c.h > 450 ? 32 : 24) + (hasTags ? 12 : 0);
    c.colW = (c.w - c.labelW) / w.days.length;
    c.rowH = Math.min(maxRow || 56, (c.h - c.headH) / rows);
    c.h = c.headH + c.rowH * rows;
    c.cellX = function (di) { return c.x + c.labelW + di * c.colW; };
    c.cellY = function (h) { return c.y + c.headH + (h - w.from) * c.rowH; };
    return c;
  };

  // ---- Hit testing ----
  B.cellAt = function (x, y, plan) {
    const c = B.L && B.L.cal, w = plan.week;
    if (!c) return null;
    if (x < c.x + c.labelW || x >= c.x + c.w || y < c.y + c.headH || y >= c.y + c.h) return null;
    const di = Math.floor((x - c.x - c.labelW) / c.colW), h = w.from + Math.floor((y - c.y - c.headH) / c.rowH);
    if (di < 0 || di >= w.days.length || h < w.from || h >= w.to) return null;
    return { di: di, d: w.days[di], h: h };
  };
  B.hit = function (x, y, plan) {
    const L = B.L; if (!L) return null;
    const t = L.tray;
    for (let i = 0; i < t.chips.length; i++) {
      const k = t.chips[i];
      if (x >= t.x + k.x && x <= t.x + k.x + k.w && y >= t.y + k.y && y <= t.y + k.y + k.h) return { type: "chip", uid: k.uid };
    }
    const cell = B.cellAt(x, y, plan);
    if (cell) {
      const it = plan.itemAt(cell.d, cell.h);
      if (it) return { type: "item", uid: it.uid, cell: cell };
      return { type: "cell", cell: cell };
    }
    if (x >= t.x && x <= t.x + t.w && y >= t.y - 10 && y <= t.y + t.h) return { type: "tray" };
    return null;
  };

  // ---- Drawing ----
  function blockRect(c, di, h, len) {
    return { x: c.cellX(di) + 2, y: c.cellY(h) + 1.5, w: c.colW - 4, h: c.rowH * len - 3 };
  }
  function drawBlock(ctx, r, fill, accent, emoji, label, opts) {
    opts = opts || {};
    const rad = Math.min(8, r.h / 3, r.w / 4);
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    D.fillRR(ctx, r.x, r.y, r.w, r.h, rad, fill);
    ctx.save(); D.rr(ctx, r.x, r.y, r.w, r.h, rad); ctx.clip();
    ctx.fillStyle = accent; ctx.fillRect(r.x, r.y, Math.max(3, r.w * 0.05), r.h);
    const fs = opts.fs || 1, size = Math.max(8.5, Math.min(13 * fs, r.w / 7.5, opts.rowH ? opts.rowH * 0.36 : 13 * fs));
    const tx = r.x + Math.max(5, r.w * 0.07) + 2, maxW = r.x + r.w - tx - 3;
    let y = r.y + Math.max(2, Math.min(5, r.h * 0.1));
    const lh = size * 1.15, maxLines = Math.max(1, Math.floor((r.h - 4) / lh) - (emoji && r.h > size * 3.2 ? 1 : 0));
    if (emoji && r.h > size * 3.2) {
      ctx.font = EMOJI(size * 1.15); ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillStyle = "#000";
      ctx.fillText(emoji, tx, y); y += size * 1.35;
      textLines(ctx, wrap(ctx, label, maxW, F(size, 600), maxLines), tx, y, lh, F(size, 600), D.col("plum"));
    } else if (emoji) {
      ctx.font = EMOJI(size); ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText(emoji, tx, y);
      const ew = size * 1.35;
      textLines(ctx, wrap(ctx, label, maxW - ew, F(size, 600), maxLines), tx + ew, y, lh, F(size, 600), D.col("plum"));
    } else {
      textLines(ctx, wrap(ctx, label, maxW, F(size, 500), maxLines), tx, y, lh, F(size, 500), D.col("plum", 0.85));
    }
    ctx.restore();
    if (opts.bad) {
      const br = Math.max(7, Math.min(10, r.w / 7));
      D.circle(ctx, r.x + r.w - br - 2, r.y + br + 2, br, D.col("roseD"));
      D.text(ctx, "!", r.x + r.w - br - 2, r.y + br + 2.5, br * 1.4, 800, "#fff");
    }
    ctx.globalAlpha = 1;
  }
  B.drawBlock = drawBlock;

  // The calendar. opts: { check, sel, ghost: {di, h, len, ok}, cursor: {di, h}, play: {di, k}, mini }
  B.drawCalendar = function (ctx, plan, c, opts) {
    opts = opts || {};
    const w = plan.week, rows = w.to - w.from, chk = opts.check || plan.check(), fs = c.fs || 1;
    D.fillRR(ctx, c.x, c.y, c.w, c.h + 4, 14, D.col("white", 0.92));
    // Day headers
    w.days.forEach(function (d, di) {
      const x = c.cellX(di), empty = plan.dayEmpty(d);
      if (empty) D.fillRR(ctx, x + 1, c.y + 3, c.colW - 2, c.h - 2, 10, D.col("mint", 0.5));
      if (opts.play && opts.play.di === di) D.fillRR(ctx, x + 1, c.y + 3, c.colW - 2, c.h - 2, 10, D.col("butter", 0.8));
      const label = c.colW < 44 ? TX.days[d].slice(0, 2) : TX.days[d];
      D.text(ctx, label, x + c.colW / 2, c.y + Math.min(13 * fs, c.headH * 0.45) + 1, Math.min(14 * fs, c.colW / 3.2), 700, D.col("plum"));
      const tags = w.tags[d] || [];
      if (tags.length) D.fitText(ctx, "\u{1F37B} " + TX.tags[tags[0]], x + c.colW / 2, c.y + c.headH - 7 * fs, 10 * fs, 600, D.col("roseD"), c.colW - 4);
    });
    // Hour labels and row lines
    for (let i = 0; i < rows; i++) {
      const y = c.cellY(w.from + i);
      if (i % 2 === 0) { ctx.fillStyle = D.col("stone", 0.22); ctx.fillRect(c.x + c.labelW, y, c.w - c.labelW, c.rowH); }
      ctx.font = F(Math.min(11 * fs, c.rowH * 0.42), 600); ctx.fillStyle = D.col("plumL"); ctx.textAlign = "right"; ctx.textBaseline = "top";
      ctx.fillText(SMT.hourShort(w.from + i), c.x + c.labelW - 5, y + 3);
    }
    ctx.fillStyle = D.col("stone", 0.7);
    for (let di = 1; di < w.days.length; di++) ctx.fillRect(c.cellX(di) - 0.5, c.y + c.headH, 1, c.h - c.headH);
    // "Free" on empty days
    w.days.forEach(function (d, di) {
      if (!plan.dayEmpty(d) || c.rowH * rows < 40) return;
      D.fitText(ctx, TX.freeTag, c.cellX(di) + c.colW / 2, c.y + c.headH + (c.h - c.headH) / 2, 12 * fs, 700, D.col("mintD"), c.colW - 6);
    });
    // Where the selected block could go
    if (opts.sel && !opts.mini) {
      w.days.forEach(function (d, di) {
        for (let h = w.from; h < w.to; h++) {
          if (plan.fitAround(opts.sel, d, h) != null) { ctx.fillStyle = D.col("mint", 0.75); ctx.fillRect(c.cellX(di) + 1, c.cellY(h) + 1, c.colW - 2, c.rowH - 2); }
        }
      });
    }
    // Fixed blocks
    w.fixed.forEach(function (f) {
      const di = w.days.indexOf(f.d), k = KIND[f.kind] || KIND.chores;
      drawBlock(ctx, blockRect(c, di, f.h, f.len), D.col(k[0]), D.col(k[1]), null, opts.mini ? "" : f.label, { rowH: c.rowH, fs: fs });
    });
    // Self-care blocks
    plan.items.forEach(function (it) {
      if (it.d == null || (opts.hide === it.uid)) return;
      const di = w.days.indexOf(it.d), r = blockRect(c, di, it.h, it.len), bad = !!chk.uids[it.uid];
      let alpha = 1;
      if (opts.play) {
        const done = di < opts.play.di || (di === opts.play.di && opts.play.k > (it.h - w.from + 0.5) / rows);
        if (!done) alpha = 0.45;
        if (done && di === opts.play.di) {
          const s = 1 + 0.08 * Math.max(0, 1 - (opts.play.k - (it.h - w.from + 0.5) / rows) * 8);
          r.x -= r.w * (s - 1) / 2; r.y -= r.h * (s - 1) / 2; r.w *= s; r.h *= s;
        }
      }
      const it2 = TX.items[it.id];
      drawBlock(ctx, r, D.col(bad ? "rose" : "mint"), D.col(bad ? "roseD" : "mintD"), it2.emoji, opts.mini ? "" : it2.name,
        { bad: bad, rowH: c.rowH, alpha: alpha, fs: fs });
    });
    if (opts.ghost) {
      const g = opts.ghost, r = blockRect(c, g.di, g.h, g.len), it2 = TX.items[g.id];
      drawBlock(ctx, r, D.col(g.ok ? "mint" : "rose"), D.col(g.ok ? "mintD" : "roseD"), it2.emoji, it2.name, { alpha: 0.75, rowH: c.rowH });
    }
    if (opts.cursor) {
      const x = c.cellX(opts.cursor.di), y = c.cellY(opts.cursor.h);
      ctx.lineWidth = 2.5; ctx.strokeStyle = D.col("plum"); D.rr(ctx, x + 1.5, y + 1.5, c.colW - 3, c.rowH - 3, 6); ctx.stroke();
    }
  };

  function drawBubble(ctx, x, y, w, h, text, size) {
    D.fillRR(ctx, x, y, w, h, 14, D.col("white", 0.95));
    ctx.beginPath(); ctx.moveTo(x + 2, y + h * 0.45); ctx.lineTo(x - 8, y + h * 0.6); ctx.lineTo(x + 2, y + h * 0.7); ctx.fillStyle = D.col("white", 0.95); ctx.fill();
    let s = size, lines = wrap(ctx, text, w - 20, F(s, 500));
    while (lines.length * s * 1.25 > h - 10 && s > 9.5) { s -= 0.5; lines = wrap(ctx, text, w - 20, F(s, 500)); }
    lines = wrap(ctx, text, w - 20, F(s, 500), Math.max(1, Math.floor((h - 8) / (s * 1.25))));
    const lh = s * 1.25;
    textLines(ctx, lines, x + 10, y + (h - lines.length * lh) / 2 + 1, lh, F(s, 500), D.col("plum"));
  }

  // A whole frame of the play area. ui: { sel, hover, cursor, line, mood, drag, play, toast, t }
  B.draw = function (ctx, plan, ui) {
    const L = B.L, w = plan.week, t = ui.t || 0, chk = plan.check();
    // Background: the Unwindr world
    ctx.fillStyle = D.col("cream"); ctx.fillRect(0, 0, L.W, L.H);
    D.blob(ctx, L.W * 0.06, L.H * 0.12, Math.max(L.W, L.H) * 0.18, D.col("lav", 0.45), 1, t * 0.2, 0.06);
    D.blob(ctx, L.W * 0.96, L.H * 0.9, Math.max(L.W, L.H) * 0.22, D.col("peach", 0.45), 3, t * 0.2, 0.06);
    D.blob(ctx, L.W * 0.9, L.H * 0.2, Math.max(L.W, L.H) * 0.08, D.col("mint", 0.5), 5, t * 0.2, 0.08);

    const sel = ui.sel != null ? plan.items[ui.sel] : null;
    let ghost = null;
    const drag = ui.drag && ui.drag.moved ? ui.drag : null;
    if (drag) {
      const it = plan.items[drag.uid], cell = B.cellAt(drag.x, drag.y, plan);
      if (cell) {
        let h = cell.h - (drag.grab || 0);
        const ok = plan.fits(it, cell.d, h);
        if (!ok) { const a = plan.fitAround(it, cell.d, cell.h); if (a != null) h = a; }
        ghost = { di: cell.di, h: Math.max(w.from, Math.min(h, w.to - it.len)), len: it.len, id: it.id, ok: plan.fits(it, cell.d, Math.max(w.from, Math.min(h, w.to - it.len))) };
      }
    } else if (sel && ui.hover) {
      const a = plan.fitAround(sel, ui.hover.d, ui.hover.h);
      ghost = { di: ui.hover.di, h: a != null ? a : Math.max(w.from, Math.min(ui.hover.h, w.to - sel.len)), len: sel.len, id: sel.id, ok: a != null };
    }
    B.drawCalendar(ctx, plan, L.cal, { check: chk, sel: drag ? plan.items[drag.uid] : sel, ghost: ghost, cursor: ui.cursor,
      play: ui.play, hide: drag ? drag.uid : null });

    // Bloop and his line
    if (L.bloop) {
      const b = L.bloop, r = Math.min(24, b.h * 0.38);
      D.bloop(ctx, b.x + r + 4, b.y + b.h / 2 + 2, r, t, ui.mood || "calm");
      drawBubble(ctx, b.x + r * 2 + 18, b.y + 2, b.w - r * 2 - 18, b.h - 4, ui.line || "", 13.5);
    }

    // Rules
    const R = L.rules;
    D.fillRR(ctx, R.x, R.y, R.w, R.h, 12, D.col("white", 0.7));
    ctx.font = F(R.size * 0.95, 700); ctx.fillStyle = D.col("plumL"); ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText(TX.rulesHead, R.x + 10, R.y + 6);
    R.lines.forEach(function (rl) {
      const bad = rl.i >= 0 && chk.rules[rl.i];
      const y = R.y + rl.y;
      if (bad) D.fillRR(ctx, R.x + 4, y - 3, R.w - 8, rl.lines.length * R.lh + 5, 8, D.col("rose", 0.9));
      D.circle(ctx, R.x + 14, y + R.lh * 0.45, 3, D.col(bad ? "roseD" : rl.i >= 0 ? "lavD" : "mintD"));
      textLines(ctx, rl.lines, R.x + 24, y, R.lh, F(R.size, bad ? 600 : 500), D.col("plum"));
    });

    // Tray
    const T = L.tray;
    ctx.font = F(12, 700); ctx.fillStyle = D.col("plumL"); ctx.textAlign = "left"; ctx.textBaseline = "top";
    const left = plan.items.length - plan.placedCount();
    ctx.fillText(left && !ui.play ? TX.trayHead + " (" + left + ")" : "", T.x + 2, T.y + 2);
    if (ui.play) {
      textLines(ctx, [TX.playback.skip], T.x + 2, T.y + 4, 16, F(12.5, 700), D.col("plumL"));
    } else if (!left) {
      const ls = wrap(ctx, plan.emptyDays().length ? TX.trayRested : TX.trayDone, T.w - 4, F(12.5, 600), 2);
      textLines(ctx, ls, T.x + 2, T.y + 4, 16, F(12.5, 600), D.col("mintD"));
    }
    if (!ui.play) T.chips.forEach(function (k) {
      const isSel = ui.sel === k.uid, lift = isSel ? 3 : 0;
      if (drag && drag.uid === k.uid) { ctx.globalAlpha = 0.35; }
      const x = T.x + k.x, y = T.y + k.y - lift;
      if (isSel) D.fillRR(ctx, x + 1, y + 4, k.w, k.h, 10, D.col("plum", 0.15));
      D.fillRR(ctx, x, y, k.w, k.h, 10, D.col(isSel ? "lav" : "mint"));
      if (isSel) { ctx.lineWidth = 2.5; ctx.strokeStyle = D.col("lavD"); D.rr(ctx, x + 1.25, y + 1.25, k.w - 2.5, k.h - 2.5, 9); ctx.stroke(); }
      ctx.font = EMOJI(k.h < 26 ? 13 : 15); ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000";
      ctx.fillText(k.emoji, x + (k.h < 26 ? 5 : 8), y + k.h / 2 + 1);
      if (k.w > 60) {
        ctx.font = F(13, 600); ctx.fillStyle = D.col("plum");
        let name = k.name; const maxW = k.w - 32 - 30;
        while (name.length > 2 && ctx.measureText(name).width > maxW) name = name.slice(0, -2) + "…";
        ctx.fillText(name, x + 30, y + k.h / 2 + 1);
      }
      const bs = k.h < 26 ? 0.8 : 1;
      D.fillRR(ctx, x + k.w - 27 * bs, y + k.h / 2 - 9 * bs, 22 * bs, 18 * bs, 6, D.col("white", 0.85));
      D.text(ctx, k.len + "h", x + k.w - 16 * bs, y + k.h / 2 + 1, 11 * bs, 700, D.col("plum"));
      ctx.globalAlpha = 1;
    });

    // A block being dragged follows the pointer
    if (drag && !ghost) {
      const it = plan.items[drag.uid], c = L.cal, bw = Math.max(70, c.colW - 4), bh = Math.max(24, c.rowH * it.len - 3);
      drawBlock(ctx, { x: drag.x - bw / 2, y: drag.y - (drag.grab || 0) * c.rowH - c.rowH / 2, w: bw, h: bh }, D.col("mint"), D.col("mintD"),
        TX.items[it.id].emoji, TX.items[it.id].name, { alpha: 0.85, rowH: c.rowH });
    }

    // Compact layout: Bloop pops up with a toast over the bottom of the calendar
    if (!L.bloop && ui.toast && ui.toast.until > t) {
      const c = L.cal, a = Math.min(1, (ui.toast.until - t) * 3, (t - ui.toast.from) * 6);
      ctx.globalAlpha = Math.max(0, a);
      const tw = Math.min(c.w - 16, 380), th = 46, tx = c.x + (c.w - tw) / 2 + 14, ty = c.y + c.h - th - 4;
      D.bloop(ctx, tx - 4, ty + th / 2, 16, t, ui.mood || "calm");
      drawBubble(ctx, tx + 18, ty, tw - 18, th, ui.toast.text, 12.5);
      ctx.globalAlpha = 1;
    }
  };

  SMT.Board = B;
})();
