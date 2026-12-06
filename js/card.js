/* Some Me-Time – pictures: the 1080x1080 share card for a planned week (studio frame around the week's calendar),
   and the 1200x630 link preview / 1200x675 home page card (a solved week plus the title). */
(function () {
  "use strict";
  const SMT = window.SMT, D = SMT.D, TX = SMT.TEXT, B = SMT.Board;
  const C = { slate: "#4C5966", paper: "#FAF7F0", beige: "#EFE7D3", ink: "#1E2328", k: "#000", sunny: "#FFC845", grape: "#7A5CFF", star: "#E0A800", off: "#CFC6B0" };

  SMT.fontsReady = function () {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([document.fonts.load("800 40px Rubik"), document.fonts.load("700 20px Rubik"), document.fonts.load("500 20px Rubik")])
      .catch(function () {}).then(function () { return document.fonts.ready; });
  };
  function box(ctx, x, y, w, h, fill, sh) {
    sh = sh == null ? 10 : sh;
    if (sh) { ctx.fillStyle = C.k; ctx.fillRect(x + sh, y + sh, w, h); }
    ctx.fillStyle = C.k; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill; ctx.fillRect(x + 5, y + 5, w - 10, h - 10);
  }
  function text(ctx, s, x, y, font, col, align) {
    ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(s, x, y);
  }
  function starsText(ctx, n, x, y, size) {
    ctx.font = "800 " + size + "px Rubik, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    for (let i = 0; i < 3; i++) {
      const sx = x + i * size * 1.05;
      if (i < n) { ctx.fillStyle = C.k; ctx.fillText("★", sx + size * 0.06, y + size * 0.06); }
      ctx.fillStyle = i < n ? C.star : C.off; ctx.fillText("★", sx, y);
    }
  }
  // The Unwindr world behind a calendar.
  function world(ctx, x, y, w, h) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = D.col("cream"); ctx.fillRect(x, y, w, h);
    D.blob(ctx, x + w * 0.05, y + h * 0.1, Math.max(w, h) * 0.22, D.col("lav", 0.5), 1, 0, 0.06);
    D.blob(ctx, x + w * 0.97, y + h * 0.95, Math.max(w, h) * 0.25, D.col("peach", 0.5), 3, 0, 0.06);
    ctx.restore();
  }

  // r: { n, title, placed, total, stars, freeDay, plan }
  SMT.drawShare = function (cv, r) {
    const ctx = cv.getContext("2d"), W = 1080, H = 1080;
    cv.width = W; cv.height = H;
    ctx.fillStyle = C.slate; ctx.fillRect(0, 0, W, H);
    world(ctx, 0, 0, W, 600);
    ctx.fillStyle = C.k; ctx.fillRect(0, 600, W, 6);
    const c = B.geom({ x: 40, y: 34, w: W - 80, h: 540 }, r.plan.week, 70);
    c.y = 34 + (540 - c.h) / 2; c.fs = 2;
    B.drawCalendar(ctx, r.plan, c, {});
    box(ctx, 60, 650, 960, 370, C.paper);
    text(ctx, TX.title, 110, 730, "800 60px Rubik, sans-serif", C.ink);
    text(ctx, "Week " + r.n + " · " + r.title, 110, 790, "700 36px Rubik, sans-serif", C.grape);
    starsText(ctx, r.stars, 110, 880, 70);
    const stats = TX.results.placed(r.placed, r.total) + (r.freeDay ? " · " + TX.results.emptyDay(r.freeDay) : "");
    text(ctx, stats, 360, 868, "600 30px Rubik, sans-serif", C.slate);
    text(ctx, "memoryleakgames.com/some-me-time", 970, 985, "700 26px Rubik, sans-serif", C.ink, "right");
  };

  // A solved showcase week for the previews: three stars, as the solver finds it.
  function showcase(i) {
    const w = SMT.WEEKS[i], free = w.days.filter(function (d) { return !w.fixed.some(function (f) { return f.d === d; }); });
    const plan = new SMT.Plan(w);
    SMT.solve(w, free.length ? free[0] : -1, function (P) { plan.restore(P.snapshot()); return false; }, 1);
    return plan;
  }
  SMT.drawPreview = function (cv, w, h, centred) {
    const ctx = cv.getContext("2d");
    cv.width = w; cv.height = h;
    world(ctx, 0, 0, w, h);
    const plan = showcase(16);
    const c = B.geom({ x: 30, y: 30, w: w - 60, h: h - 60 }, plan.week, 120);
    c.y = (h - c.h) / 2; c.fs = 1.7;
    B.drawCalendar(ctx, plan, c, {});
    ctx.font = "800 84px Rubik, sans-serif";
    const sub = "Fit some me-time into a week that doesn't want you to.";
    const tw = ctx.measureText(TX.title).width;
    ctx.font = "500 26px Rubik, sans-serif";
    const bw = Math.max(tw, ctx.measureText(sub).width) + 120, bh = 220, bx = centred ? (w - bw) / 2 : w - bw - 70, by = centred ? (h - bh) / 2 : h - bh - 60;
    box(ctx, bx, by, bw, bh, C.paper, 12);
    text(ctx, TX.title, bx + 60, by + 112, "800 84px Rubik, sans-serif", C.ink);
    text(ctx, sub, bx + 60, by + 166, "500 26px Rubik, sans-serif", C.slate);
    D.bloop(ctx, bx + bw - 10, by + 6, 46, 0, "happy");
  };
})();
