/* Some Me-Time – checks every week with the real rules: can every block be placed (2 stars), and with which day kept
   empty (3 stars)? Counts solutions up to a cap, so a tight puzzle shows a small number.
   Usage: node tools/solve.js [week number] [--show]   (--show prints one 3-star answer per week) */
"use strict";
const path = require("path");
global.window = global;
["plan", "weeks"].forEach(function (f) { require(path.join(__dirname, "..", "js", f + ".js")); });
const SMT = global.SMT, CAP = 20000;
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function solve(week, banDay, cb) { return SMT.solve(week, banDay, cb, CAP); }

function show(week, P) {
  const rows = [];
  for (let h = week.from; h < week.to; h++) {
    rows.push(SMT.hourShort(h).padStart(4) + " " + week.days.map(function (d) {
      const f = P.fixedAt(d, h), it = P.itemAt(d, h);
      return (f ? "#" + f.label : it ? it.id : ".").slice(0, 9).padEnd(9);
    }).join(" "));
  }
  return "     " + week.days.map(function (d) { return DAYS[d].padEnd(9); }).join(" ") + "\n" + rows.join("\n");
}

const only = +process.argv[2] || 0, showIt = process.argv.indexOf("--show") >= 0;
SMT.WEEKS.forEach(function (w, i) {
  if (only && only !== i + 1) return;
  const free = w.days.length * (w.to - w.from) - w.fixed.reduce(function (s, f) { return s + f.len; }, 0);
  const need = w.items.reduce(function (s, id) { return s + SMT.CAT[id]; }, 0);
  if (need > free && w.finale) { console.log(String(i + 1).padStart(2) + " " + w.title.padEnd(26) + " items " + w.items.length + "  need " + need + "/" + free + " free: can't all fit (2 and 3 stars impossible)"); return; }
  const two = solve(w, -1);
  const three = {};
  let example = null;
  w.days.forEach(function (d) {
    if (w.fixed.some(function (f) { return f.d === d; })) return;
    const n = solve(w, d, function (P) { if (!example) example = show(w, P); });
    if (n) three[DAYS[d]] = n >= CAP ? CAP + "+" : n;
  });
  const bad = (w.rules || []).filter(function (r) { return SMT.RULE_TYPES.indexOf(r.t) < 0; });
  w.fixed.forEach(function (f, j) {
    if (w.days.indexOf(f.d) < 0 || f.h < w.from || f.h + f.len > w.to) bad.push("outside: " + f.label);
    w.fixed.forEach(function (g, k) { if (k > j && g.d === f.d && g.h < f.h + f.len && f.h < g.h + g.len) bad.push("overlap: " + f.label + " / " + g.label); });
  });
  w.items.forEach(function (id) { if (!SMT.CAT[id]) bad.push("unknown item " + id); });
  console.log(String(i + 1).padStart(2) + " " + w.title.padEnd(26) + " items " + String(w.items.length).padStart(2) +
    "  need " + String(need).padStart(2) + "/" + String(free).padStart(2) + " free  2-star " + (two >= CAP ? CAP + "+" : two) +
    "  3-star " + (Object.keys(three).length ? JSON.stringify(three) : "none") + (bad.length ? "  PROBLEM " + JSON.stringify(bad) : ""));
  if (showIt && example) console.log(example + "\n");
});
