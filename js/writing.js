/* Some Me-Time – player-facing writing (except the weeks' own words, which live with each week in weeks.js).
   Screens and the share text are the studio frame; Bloop and everything inside the calendar is the Unwindr app's
   voice: calm, upbeat, slightly unhinged. The joke is the wellness industry's endless list, never the player. */
(function () {
  "use strict";
  const SMT = (window.SMT = window.SMT || {});

  SMT.TEXT = {
    title: "Some Me-Time",
    app: "Unwindr",
    coach: "Bloop",
    dek: "Unwindr has found you some me-time. Now fit it into a week that doesn't want you to.",
    how: "Tap a self-care block, then tap a gap in the calendar. Follow Unwindr's rules. No timers, no rush.",
    keys: "Keyboard: number keys pick a block, arrows move, Enter places, Backspace sends it back, Z undoes.",
    play: "Play",
    cont: "Continue",
    weeksBtn: "Weeks",

    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    daysLong: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    tags: { drinks: "after drinks" },

    // The self-care catalogue: name on the block, emoji, Bloop's line when the week plays it.
    items: {
      water:     { name: "Drink water", noun: "glass of water", emoji: "\u{1F4A7}", line: "One glass. One whole hour. Hydrated." },
      walk:      { name: "Go for a walk", noun: "walk", emoji: "\u{1F6B6}", line: "A walk! Outside! Bloop is so proud." },
      mum:       { name: "Call your mum", noun: "call to your mum", emoji: "\u{1F4DE}", line: "Mum says hi. Mum says eat something." },
      early:     { name: "Early night", emoji: "\u{1F634}", line: "In bed by 11. Practically a monk." },
      bath:      { name: "Bubble bath", emoji: "\u{1F6C1}", line: "Two hours in the bath. Pruney and fulfilled." },
      stretch:   { name: "Stretch", emoji: "\u{1F938}", line: "Stretched. Something clicked. Good click." },
      journal:   { name: "Journal", emoji: "\u{1F4D3}", line: "Dear diary: it's 6am. Why." },
      run:       { name: "Go for a run", noun: "run", emoji: "\u{1F3C3}", line: "A run before work. Smug for the whole day." },
      yoga:      { name: "Yoga", emoji: "\u{1F9D8}", line: "Downward dog. Upward mood." },
      therapy:   { name: "Therapy", emoji: "\u{1F6CB}\u{FE0F}", line: "Therapy done. Bloop won't ask. Bloop wants to ask." },
      breath:    { name: "Breathwork", emoji: "\u{1F32C}\u{FE0F}", line: "In for four, out for four. Billable hour." },
      greens:    { name: "Green juice", emoji: "\u{1F96C}", line: "Green juice. Tastes like a lawn. Very healing." },
      mealprep:  { name: "Meal prep", emoji: "\u{1F957}", line: "Five identical lunches. Living the dream." },
      affirm:    { name: "Affirmations", emoji: "\u{2728}", line: "You are enough. Unwindr says add more." },
      plunge:    { name: "Cold plunge", emoji: "\u{1F9CA}", line: "Cold plunge. Your soul left briefly. It's back." },
      sauna:     { name: "Sauna", emoji: "\u{1F525}", line: "Sauna, straight after. Thawed and confused." },
      soundbath: { name: "Sound bath", emoji: "\u{1F514}", line: "A sound bath. Lying down while someone hits a bowl." },
      skincare:  { name: "10-step skincare", emoji: "\u{1F9F4}", line: "Ten steps. Two hours. Glowing, technically." },
      forest:    { name: "Forest bathing", emoji: "\u{1F332}", line: "Three hours in a forest. A squirrel judged you." },
      gratitude: { name: "Gratitude walk", emoji: "\u{1F64F}", line: "Grateful for: the walk being over." },
      faceyoga:  { name: "Face yoga", emoji: "\u{1F642}", line: "Face yoga. Your face is now flexible." },
      tape:      { name: "Mouth taping", emoji: "\u{1F910}", line: "Mouth taped. Wellness has gone too far. Goodnight." },
      detox:     { name: "Dopamine detox", emoji: "\u{1F4F5}", line: "Three hours of nothing. You checked your phone at minute four." },
      manifest:  { name: "Manifesting", emoji: "\u{1F52E}", line: "You manifested a parking space. Huge." },
      grounding: { name: "Barefoot grounding", noun: "grounding session", emoji: "\u{1F9B6}", line: "Barefoot on the floor. Grounded. Also cold." },
      retreat:   { name: "Digital detox retreat", emoji: "\u{1F3D5}\u{FE0F}", line: "A digital detox retreat. Twelve photos posted." },
      nap:       { name: "Power nap", emoji: "\u{1F4A4}", line: "Power nap. Woke up in a different decade." }
    },

    // Fixed blocks: what each kind is called (screen readers and the legend).
    kinds: { work: "Work", chores: "Chores", plans: "Plans", meeting: "Meeting", wedding: "Wedding", move: "Moving" },
    kindStuff: { work: "work", chores: "chores", plans: "plans", meeting: "a meeting", wedding: "wedding things", move: "moving jobs" },

    // Rule cards for week `w`. `n(id)` is an item's name. Hours come from SMT.hourLabel.
    rule: function (r, w) {
      const n = function (id) { return SMT.TEXT.items[id].name; }, H = SMT.hourLabel, lc = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };
      const noun = function (id) { return SMT.TEXT.items[id].noun || lc(n(id)); };
      switch (r.t) {
        case "first": return n(r.item) + ": first thing, at " + H(w.from) + ".";
        case "last": return n(r.item) + ": last thing at night, ending at " + H(w.to) + ".";
        case "notBefore": return n(r.item) + ": not before " + H(r.hour) + ".";
        case "notAfter": return n(r.item) + ": finished by " + H(r.hour) + ".";
        case "weekend": return n(r.item) + ": weekends only.";
        case "weekday": return n(r.item) + ": weekdays only.";
        case "afterTag": return "No " + noun(r.item) + " the morning after drinks.";
        case "beforeKind": return "Nothing relaxing in the hour before a meeting. Too risky.";
        case "afterKind": return n(r.item) + ": not straight after " + lc(SMT.TEXT.kinds[r.kind]) + ".";
        case "apart": return "The " + noun(r.a) + " and the " + noun(r.b) + " on different days.";
        case "together": return n(r.a) + " needs a " + noun(r.b) + " the same day.";
        case "follows": return n(r.b) + " straight after the " + noun(r.a) + ".";
        case "spread": return "One " + noun(r.item) + " a day, max.";
        case "notWithKind": return "No " + noun(r.item) + " on a day with " + SMT.TEXT.kindStuff[r.kind] + ".";
      }
      return "";
    },
    rulesHead: "Unwindr's rules",
    noRules: "No rules yet. Enjoy it.",
    trayHead: "To fit in",
    trayDone: "All in! Now leave one whole day empty for the third star.",
    trayRested: "All in, with a day to spare. Press Done.",
    freeTag: "free",
    pickFirst: "Pick a block from the tray first. Bloop recommends the bath.",

    // Bloop, while you plan. Picked at random.
    bloop: {
      place: ["Ooh, lovely.", "Booked. No take-backs. (Take-backs allowed.)", "That's going in the journal.", "Self-care, scheduled. As nature intended.", "Gorgeous use of a Tuesday-shaped gap.", "Bloop approves. Bloop always approves."],
      back: ["Back in the tray. No judgement. Some judgement.", "Changed your mind? Very mindful.", "Unscheduled. Bloop felt that."],
      noFit: ["That won't fit there. It's a whole hour too long.", "No room there. Try a bigger gap.", "That slot's taken. Life got there first."],
      broken: "Bloop's checked the rules: ",
      allIn: ["Everything's in! Now, can you leave one {free} completely empty?", "All booked. A totally empty {free} would be the real flex."],
      done: "Done planning? Bloop will play your week."
    },

    // The week playing out.
    playback: {
      empty: "Unwindr couldn't find you. Concerning.",
      skipped: function (n) { return n === 1 ? "One thing didn't make it. Bloop is fine." : n + " things didn't make it. Bloop is fine."; },
      skip: "Tap to skip"
    },

    // Results (frame). Stars: 1 done, 2 everything placed, 3 plus an empty day.
    results: {
      kicker: function (n) { return "Week " + n + " planned"; },
      starsName: ["", "Booked, mostly", "Fully booked", "Booked, and actually rested"],
      lines: [
        "",
        "Some self-care didn't fit. Unwindr will mention it. Daily.",
        "Every single thing, fitted in. You're exhausted, but well.",
        "Everything fitted in, and a whole {free} of nothing. Bloop doesn't understand it, but respects it."
      ],
      finale: "Twenty-two kinds of self-care don't fit in a week. Nobody could. Bloop has thought about it, and Bloop thinks you rested anyway.",
      placed: function (a, b) { return a + " of " + b + " self-care blocks"; },
      emptyDay: function (d) { return "kept " + d + " free"; },
      next: "Next week ▶",
      again: "Replan this week",
      weeks: "Weeks",
      allDone: "That's every week. Unwindr has nothing left to suggest. For now."
    },
    free: function (week) { return week.from >= 15 ? "evening" : week.to <= 12 ? "morning" : "day"; },

    share: {
      line: function (n, title, placed, total, stars, freeDay) {
        let s = "Some Me-Time, week " + n + " (" + title + "): fitted in " + placed + " of " + total + " self-care tasks";
        if (freeDay) s += " and kept " + freeDay + " free";
        return s + ". " + "★".repeat(stars) + "☆".repeat(3 - stars);
      },
      copied: "Copied. Paste it in the group chat.",
      cantCopy: "Couldn't copy. Your browser needs a rest.",
      saved: "Image saved.",
      cantSave: "Couldn't save the image."
    },

    weeks: {
      title: "Weeks",
      dek: "Twenty weeks, four life events. Replay any week you've reached.",
      locked: "Plan the week before first",
      saved: "Saved in this browser only."
    },

    pause: { title: "Paused", line: "Bloop is holding your week. Gently." },
    undo: "Undo",
    reset: "Reset",
    done: "Done ▶",
    menu: "Menu",
    quit: "Back to title",
    resume: "Back to the week ▶",

    seo: "A calm planning puzzle: fit an endless wellness list into a jammed week. No timers. Twenty weeks, four life events."
  };
})();
