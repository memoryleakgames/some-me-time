/* Some Me-Time – the puzzle model, with no drawing or DOM, so tools/solve.js can run it in Node.
   A week: { days: [day index 0=Mon..6=Sun, in display order], from, to (hours, `to` exclusive),
             fixed: [{ d, h, len, kind, label }], tags: { d: ["drinks"] }, items: [catalogue ids], rules: [...] }.
   Self-care blocks are always one day tall: an item placed at (d, h) fills hours h .. h+len-1 of day d.
   Stars: 1 = Done (nothing placed breaks a rule), 2 = every block placed, 3 = and one day in view left empty. */
(function () {
  "use strict";
  const SMT = (window.SMT = window.SMT || {});

  // Self-care catalogue: length in hours. Names, emoji and lines are in writing.js.
  SMT.CAT = {
    water: 1, walk: 1, mum: 1, early: 2, bath: 2, stretch: 1,
    journal: 1, run: 1, yoga: 1, therapy: 1, breath: 1, greens: 1, mealprep: 2, affirm: 1,
    plunge: 1, sauna: 1, soundbath: 2, skincare: 2, forest: 3, gratitude: 1, faceyoga: 1,
    tape: 1, detox: 3, manifest: 1, grounding: 1, retreat: 4, nap: 1
  };

  // Rule checks. Each returns the uids of the placed blocks that break it. Pair rules only judge once both are placed.
  function byId(P, id) { return P.items.filter(function (it) { return it.id === id && it.d != null; }); }
  const CHECK = {
    first: function (P, r) { return byId(P, r.item).filter(function (it) { return it.h !== P.week.from; }); },
    last: function (P, r) { return byId(P, r.item).filter(function (it) { return it.h + it.len !== P.week.to; }); },
    notBefore: function (P, r) { return byId(P, r.item).filter(function (it) { return it.h < r.hour; }); },
    notAfter: function (P, r) { return byId(P, r.item).filter(function (it) { return it.h + it.len > r.hour; }); },
    weekend: function (P, r) { return byId(P, r.item).filter(function (it) { return it.d < 5; }); },
    weekday: function (P, r) { return byId(P, r.item).filter(function (it) { return it.d >= 5; }); },
    afterTag: function (P, r) {
      return byId(P, r.item).filter(function (it) { return (P.week.tags && P.week.tags[it.d] || []).indexOf(r.tag) >= 0; });
    },
    // Nothing self-care in the hour just before a fixed block of this kind.
    beforeKind: function (P, r) {
      return P.items.filter(function (it) {
        return it.d != null && P.week.fixed.some(function (f) { return f.kind === r.kind && f.d === it.d && f.h === it.h + it.len; });
      });
    },
    // Not in the hour just after a fixed block of this kind.
    afterKind: function (P, r) {
      return byId(P, r.item).filter(function (it) {
        return P.week.fixed.some(function (f) { return f.kind === r.kind && f.d === it.d && f.h + f.len === it.h; });
      });
    },
    apart: function (P, r) {
      const a = byId(P, r.a), b = byId(P, r.b), out = [];
      a.forEach(function (x) { b.forEach(function (y) { if (x.d === y.d) { out.push(x, y); } }); });
      return out;
    },
    // Every `a` needs a `b` on the same day (once a `b` is placed).
    together: function (P, r) {
      const a = byId(P, r.a), b = byId(P, r.b);
      if (!a.length || !b.length) return [];
      return a.filter(function (x) { return !b.some(function (y) { return x.d === y.d; }); });
    },
    follows: function (P, r) {
      const a = byId(P, r.a), b = byId(P, r.b);
      if (!a.length || !b.length) return [];
      return b.filter(function (y) { return !a.some(function (x) { return x.d === y.d && x.h + x.len === y.h; }); });
    },
    // Every copy of this item on a different day.
    spread: function (P, r) {
      const a = byId(P, r.item), out = [];
      a.forEach(function (x) { if (a.some(function (y) { return y !== x && y.d === x.d; })) out.push(x); });
      return out;
    },
    // Not on a day that has a fixed block of this kind.
    notWithKind: function (P, r) {
      return byId(P, r.item).filter(function (it) { return P.week.fixed.some(function (f) { return f.kind === r.kind && f.d === it.d; }); });
    }
  };
  SMT.RULE_TYPES = Object.keys(CHECK);

  function Plan(week) {
    this.week = week;
    this.items = week.items.map(function (id, i) { return { uid: i, id: id, len: SMT.CAT[id], d: null, h: null }; });
    this.past = [];
  }
  Plan.prototype.snapshot = function () { return this.items.map(function (it) { return [it.d, it.h]; }); };
  Plan.prototype.restore = function (s) { this.items.forEach(function (it, i) { it.d = s[i][0]; it.h = s[i][1]; }); };
  Plan.prototype.fixedAt = function (d, h) {
    return this.week.fixed.find(function (f) { return f.d === d && h >= f.h && h < f.h + f.len; }) || null;
  };
  Plan.prototype.itemAt = function (d, h, except) {
    return this.items.find(function (it) { return it !== except && it.d === d && h >= it.h && h < it.h + it.len; }) || null;
  };
  Plan.prototype.fits = function (it, d, h) {
    const w = this.week;
    if (w.days.indexOf(d) < 0 || h < w.from || h + it.len > w.to) return false;
    for (let y = h; y < h + it.len; y++) if (this.fixedAt(d, y) || this.itemAt(d, y, it)) return false;
    return true;
  };
  // The best top hour for `it` so that it covers hour `h` of day `d` (the tapped cell), or null.
  Plan.prototype.fitAround = function (it, d, h) {
    for (let k = 0; k < it.len; k++) { if (this.fits(it, d, h - k)) return h - k; }
    return null;
  };
  Plan.prototype.place = function (it, d, h) {
    if (!this.fits(it, d, h)) return false;
    this.past.push(this.snapshot());
    it.d = d; it.h = h; return true;
  };
  Plan.prototype.remove = function (it) {
    if (it.d == null) return;
    this.past.push(this.snapshot());
    it.d = null; it.h = null;
  };
  Plan.prototype.undo = function () { if (this.past.length) { this.restore(this.past.pop()); return true; } return false; };
  Plan.prototype.reset = function () {
    if (!this.items.some(function (it) { return it.d != null; })) return;
    this.past.push(this.snapshot());
    this.items.forEach(function (it) { it.d = null; it.h = null; });
  };
  // { uids: { uid: [rule indexes] }, rules: [bool broken per rule], any }
  Plan.prototype.check = function () {
    const P = this, uids = {}, rules = [];
    let any = false;
    (this.week.rules || []).forEach(function (r, i) {
      const bad = CHECK[r.t](P, r);
      rules[i] = bad.length > 0;
      if (bad.length) any = true;
      bad.forEach(function (it) { (uids[it.uid] = uids[it.uid] || []).indexOf(i) < 0 && uids[it.uid].push(i); });
    });
    return { uids: uids, rules: rules, any: any };
  };
  Plan.prototype.placedCount = function () { return this.items.filter(function (it) { return it.d != null; }).length; };
  Plan.prototype.dayEmpty = function (d) {
    return !this.week.fixed.some(function (f) { return f.d === d; }) && !this.items.some(function (it) { return it.d === d; });
  };
  Plan.prototype.emptyDays = function () { const P = this; return this.week.days.filter(function (d) { return P.dayEmpty(d); }); };
  Plan.prototype.stars = function () {
    if (this.check().any) return 0;
    if (this.placedCount() < this.items.length) return 1;
    return this.emptyDays().length ? 3 : 2;
  };
  SMT.Plan = Plan;

  // Depth-first search for placements of every block, optionally keeping day `banDay` empty. Calls cb(plan) per answer
  // (the plan holds the answer during the call) and stops at `cap` answers. Blocks no rule mentions count as the same
  // if they're the same length, so swapping them isn't a new answer. Used by tools/solve.js and the preview images.
  SMT.solve = function (week, banDay, cb, cap) {
    const P = new Plan(week), ruled = {};
    cap = cap || 20000;
    (week.rules || []).forEach(function (r) { [r.item, r.a, r.b].forEach(function (x) { if (x) ruled[x] = (ruled[x] || 0) + 1; }); });
    const key = function (it) { return ruled[it.id] ? it.id : "~" + it.len; };
    const order = P.items.slice().sort(function (a, b) { return (b.len - a.len) || ((ruled[b.id] || 0) - (ruled[a.id] || 0)) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : a.uid - b.uid); });
    const slots = [];
    week.days.forEach(function (d, di) { for (let h = week.from; h < week.to; h++) slots.push([d, h, di * 100 + h]); });
    let count = 0, stop = false;
    (function go(i, lastKey) {
      if (stop) return;
      if (i === order.length) { count++; if (cb && cb(P) === false) stop = true; if (count >= cap) stop = true; return; }
      const it = order[i], same = i > 0 && key(order[i - 1]) === key(it);
      for (let s = 0; s < slots.length && !stop; s++) {
        const sl = slots[s];
        if (sl[0] === banDay) continue;
        if (same && sl[2] <= lastKey) continue;
        if (!P.fits(it, sl[0], sl[1])) continue;
        it.d = sl[0]; it.h = sl[1];
        if (!P.check().any) go(i + 1, sl[2]);
        it.d = null; it.h = null;
      }
    })(0, -1);
    return count;
  };
  SMT.CHECK = CHECK;

  // Hour labels: 18 → "6pm", 12 → "12pm", 24 → "midnight".
  SMT.hourLabel = function (h) {
    h = ((h % 24) + 24) % 24;
    if (h === 0) return "midnight";
    if (h === 12) return "12pm";
    return (h % 12) + (h < 12 ? "am" : "pm");
  };
  SMT.hourShort = function (h) { h = ((h % 24) + 24) % 24; if (h === 0) return "12a"; if (h === 12) return "12p"; return (h % 12) + (h < 12 ? "a" : "p"); };
})();
