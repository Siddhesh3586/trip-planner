(function () {
  "use strict";

  var DESTS = [
    { id: "goa", name: "Goa", emoji: "🏖️", tag: "Beach, shanti, seafood", type: "beach",
      travel: 4500, stay: 1600, food: 900, local: 500, fun: 700,
      highlights: ["Baga–Calangute beach walk aur sunset", "Old Goa churches + Fontainhas rang-birangi galiyaan", "Dudhsagar falls day trip", "Palolem beach pe slow morning, kayaking", "Anjuna flea market + beach shack dinner", "Spice plantation tour aur Goan thali"] },
    { id: "manali", name: "Manali", emoji: "🏔️", tag: "Pahad, barf, cafe vibes", type: "hill",
      travel: 3800, stay: 1400, food: 750, local: 600, fun: 800,
      highlights: ["Old Manali cafes aur Manu Temple", "Solang Valley — ropeway / adventure", "Hidimba Temple + pine forest walk", "Jogini falls trek, Vashisht hot springs", "Mall Road shopping, momos trail", "Atal Tunnel se Sissu day trip"] },
    { id: "jaipur", name: "Jaipur", emoji: "🏰", tag: "Qile, bazaar, laal pathar", type: "city",
      travel: 2600, stay: 1300, food: 700, local: 450, fun: 600,
      highlights: ["Amber Fort subah-subah, Sheesh Mahal", "Hawa Mahal + City Palace + Jantar Mantar", "Johari Bazaar aur Bapu Bazaar shopping", "Nahargarh se sunset, phir Chokhi Dhani dinner", "Jal Mahal photo stop + Albert Hall museum", "Pyaaz kachori trail, lassi wala"] },
    { id: "kerala", name: "Kerala", emoji: "🛶", tag: "Backwaters, hariyali, aaram", type: "beach",
      travel: 6500, stay: 1800, food: 850, local: 550, fun: 900,
      highlights: ["Alleppey houseboat backwater ride", "Fort Kochi — Chinese fishing nets, art cafes", "Munnar tea gardens aur viewpoints", "Kumarakom bird sanctuary subah", "Ayurvedic massage + sadya banana-leaf khana", "Kovalam beach sunset"] },
    { id: "rishikesh", name: "Rishikesh", emoji: "🧘", tag: "Ganga, yoga, rafting", type: "hill",
      travel: 2400, stay: 1000, food: 600, local: 350, fun: 750,
      highlights: ["Triveni Ghat Ganga aarti shaam ko", "River rafting Shivpuri se", "Laxman Jhula + cafe hopping", "Beatles Ashram graffiti walls", "Neer Garh waterfall chhota trek", "Subah yoga session nadi kinare"] },
    { id: "udaipur", name: "Udaipur", emoji: "🌅", tag: "Jheelein, mahal, romance", type: "city",
      travel: 3200, stay: 1500, food: 800, local: 400, fun: 650,
      highlights: ["City Palace + Lake Pichola boat ride", "Sajjangarh (Monsoon Palace) sunset", "Jagdish Temple aur old city galiyaan", "Fateh Sagar kinare chai + street food", "Bagore Ki Haveli folk dance show", "Shilpgram craft village"] }
  ];

  var STYLES = {
    budget:  { label: "Budget",  mult: 0.65, note: "hostel/dharamshala, local khana, bus-auto" },
    comfort: { label: "Comfort", mult: 1,    note: "achha hotel, cafe-restaurant, cab mix" },
    premium: { label: "Premium", mult: 1.9,  note: "resort, fine dining, private cab" }
  };

  var PACKS = {
    beach: ["Sunscreen SPF 50", "Swimwear + extra kapde", "Chappal / flip-flops", "Sunglasses + cap", "Waterproof phone pouch", "Towel + toiletries", "Power bank", "ID proof (Aadhaar)"],
    hill:  ["Garam jacket + thermals", "Trekking shoes", "Woolen cap + gloves", "Moisturiser + lip balm", "Chhoti torch", "Dawai kit (sar dard, bandage)", "Power bank", "ID proof (Aadhaar)"],
    city:  ["Comfortable walking shoes", "Halki jacket", "Sunglasses + cap", "Chhota day-bag", "Camera / phone storage khaali", "Cash chhote notes mein", "Power bank", "ID proof (Aadhaar)"]
  };

  var LS_KEY = "safardost-v1";
  var state = {
    dest: "goa", days: 4, people: 2, style: "comfort",
    start: "", budget: 40000, months: 4,
    custom: [],            // {day, text, cost}
    packDone: {}, packExtra: [], packType: "beach",
    saved: [], dark: false
  };

  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        for (var k in state) if (s[k] !== undefined) state[k] = s[k];
      }
    } catch (e) { /* fresh start */ }
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function $(id) { return document.getElementById(id); }
  function inr(n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  }
  function dest() {
    for (var i = 0; i < DESTS.length; i++) if (DESTS[i].id === state.dest) return DESTS[i];
    return DESTS[0];
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add("show"); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove("show");
      setTimeout(function () { t.hidden = true; }, 350);
    }, 2600);
  }

  /* ---------- maths (pure, testable) ---------- */
  function compute(d, days, people, styleKey, custom) {
    var m = STYLES[styleKey].mult;
    var rooms = Math.ceil(people / 2);
    var parts = [
      { key: "travel", label: "✈️ Aana-jaana", amount: d.travel * people * (styleKey === "premium" ? 1.6 : styleKey === "budget" ? 0.7 : 1), color: "#f2b544" },
      { key: "stay",   label: "🏨 Rehna",      amount: d.stay * days * rooms * m, color: "#e4572e" },
      { key: "food",   label: "🍛 Khaana",     amount: d.food * days * people * m, color: "#7fb069" },
      { key: "local",  label: "🛺 Local ghumna", amount: d.local * days * Math.ceil(people / 4) * m, color: "#4ea8a0" },
      { key: "fun",    label: "🎟️ Activities", amount: d.fun * days * people * m, color: "#e9c46a" }
    ];
    var extra = 0;
    (custom || []).forEach(function (c) { extra += Number(c.cost) || 0; });
    if (extra > 0) parts.push({ key: "extra", label: "⭐ Apne plans", amount: extra, color: "#f4a261" });
    var total = parts.reduce(function (s, p) { return s + p.amount; }, 0);
    return { parts: parts, total: total, perPerson: total / people, perDay: total / days };
  }

  /* ---------- renderers ---------- */
  var shownTotal = 0, countAnim = null;
  function countUp(el, to) {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { el.textContent = inr(to); shownTotal = to; return; }
    var from = shownTotal, start = null;
    cancelAnimationFrame(countAnim);
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / 650);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = inr(from + (to - from) * eased);
      if (p < 1) countAnim = requestAnimationFrame(step);
      else shownTotal = to;
    }
    countAnim = requestAnimationFrame(step);
  }

  function renderDests() {
    var grid = $("destGrid");
    grid.innerHTML = "";
    DESTS.forEach(function (d) {
      var perDay = (d.stay / 2 + d.food + d.local / 2 + d.fun);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "dest" + (d.id === state.dest ? " active" : "");
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", d.id === state.dest ? "true" : "false");
      b.innerHTML = '<span class="emoji" aria-hidden="true">' + d.emoji + "</span><b>" + d.name +
        "</b><small>" + d.tag + '</small><span class="perday">~' + inr(perDay) + " / din / banda</span>";
      b.addEventListener("click", function () {
        if (state.dest === d.id) return;
        state.dest = d.id;
        state.custom = state.custom.filter(function (c) { return c.day <= state.days; });
        if (state.packType !== d.type) { state.packType = d.type; state.packDone = {}; state.packExtra = []; }
        save(); renderAll();
        toast(d.emoji + " " + d.name + " chuna gaya — plan update ho gaya!");
      });
      grid.appendChild(b);
    });
  }

  function renderTotals() {
    var d = dest();
    var r = compute(d, state.days, state.people, state.style, state.custom);
    countUp($("totalAmount"), r.total);
    $("totalSub").textContent = d.name + " · " + state.days + " din · " + state.people + " log · " +
      STYLES[state.style].label + " style — " + inr(r.perPerson) + " per banda, " + inr(r.perDay) + " roz";

    var bd = $("breakdown");
    bd.innerHTML = "";
    r.parts.forEach(function (p) {
      var pct = r.total ? Math.round(p.amount / r.total * 100) : 0;
      var row = document.createElement("div");
      row.className = "brow";
      row.innerHTML = '<span class="blabel">' + p.label + '</span>' +
        '<span class="btrack"><span class="bfill" style="background:' + p.color + '"></span></span>' +
        '<span class="bamt">' + inr(p.amount) + ' <span class="bpct">' + pct + "%</span></span>";
      bd.appendChild(row);
      requestAnimationFrame(function () {
        row.querySelector(".bfill").style.width = pct + "%";
      });
    });

    var budget = Number(state.budget) || 0;
    var fill = $("budgetFill"), verdict = $("budgetVerdict");
    if (budget > 0) {
      var used = r.total / budget * 100;
      fill.style.width = Math.min(100, used) + "%";
      if (r.total <= budget) {
        verdict.textContent = "✅ Budget ke andar! " + inr(budget - r.total) + " bach bhi raha hai — shopping ke liye rakh lo.";
        verdict.style.color = "#9fe6b8";
      } else {
        verdict.textContent = "⚠️ Budget se " + inr(r.total - budget) + " zyada hai. Ek din kam, ya Budget style try karo?";
        verdict.style.color = "#ffb59e";
      }
    } else {
      fill.style.width = "0%";
      verdict.textContent = "Budget likho, hum batayenge plan fit hai ya nahi.";
      verdict.style.color = "";
    }

    /* savings */
    $("monthsOut").textContent = state.months + (state.months === 1 ? " mahina" : " mahine");
    $("saveMonth").textContent = inr(r.total / state.months);
    $("saveWeek").textContent = inr(r.total / (state.months * 4.33));
    $("saveDay").textContent = inr(r.total / (state.months * 30));
    var perDaySave = r.total / (state.months * 30);
    $("saveTip").textContent = perDaySave <= 150
      ? "☕ Roz ki ek coffee chhodo, trip apne aap ban jaayegi. Itna hi hai " + inr(perDaySave) + "/din."
      : perDaySave <= 400
        ? "🍔 Hafte mein 2 bahar ke khane kam = " + inr(perDaySave) + "/din aaram se jama."
        : "💪 Thoda zyada hai — mahine badha lo ya style Budget kar lo, phir aasan ho jaayega.";
    return r;
  }

  function fmtDate(iso) {
    var dt = new Date(iso + "T00:00:00");
    return dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  }
  function renderDates() {
    var line = $("dateLine");
    if (!state.start) { line.textContent = ""; return; }
    var start = new Date(state.start + "T00:00:00");
    if (isNaN(start)) { line.textContent = ""; return; }
    var end = new Date(start.getTime() + (state.days - 1) * 86400000);
    var endIso = end.toISOString().slice(0, 10);
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var left = Math.round((start - today) / 86400000);
    line.textContent = "🗓️ " + fmtDate(state.start) + " → " + fmtDate(endIso) +
      (left > 0 ? " · " + left + " din baaki, countdown shuru!" : left === 0 ? " · Aaj hi nikalna hai! 🎒" : " · Date nikal gayi, nayi chuno 😉");
  }

  function renderItin() {
    var d = dest();
    $("itinHint").textContent = d.name + " · " + state.days + " din";
    var list = $("itinList");
    list.innerHTML = "";
    var start = state.start ? new Date(state.start + "T00:00:00") : null;
    for (var day = 1; day <= state.days; day++) {
      var card = document.createElement("div");
      card.className = "day";
      card.style.animationDelay = (day - 1) * 70 + "ms";
      var dateStr = "";
      if (start && !isNaN(start)) {
        var dt = new Date(start.getTime() + (day - 1) * 86400000);
        dateStr = " · " + dt.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      }
      var title = day === 1 ? "Pahunchna + aas-paas" : day === state.days ? "Aakhri din, wapas ghar" : d.highlights[(day - 2) % d.highlights.length].split("—")[0].split(",")[0];
      var items = [];
      if (day === 1) items = ["Pahunch ke check-in, thoda aaram", d.highlights[0], "Shaam ko aas-paas ki sair + jaldi dinner"];
      else if (day === state.days) items = ["Slow breakfast, packing", "Souvenir / mithaas ghar ke liye", "Check-out aur wapas ki raah"];
      else items = [d.highlights[(day - 2) % d.highlights.length], d.highlights[(day - 1) % d.highlights.length]];
      var html = "<h3>Din " + day + " — " + title + "<span>" + dateStr + "</span></h3><ul>";
      items.forEach(function (it) { html += "<li>" + it + "</li>"; });
      html += "</ul>";
      card.innerHTML = html;
      var ul = card.querySelector("ul");
      state.custom.forEach(function (c, idx) {
        if (c.day !== day) return;
        var li = document.createElement("li");
        li.className = "custom";
        var span = document.createElement("span");
        span.textContent = "⭐ " + c.text;
        var right = document.createElement("span");
        var b = document.createElement("b");
        b.textContent = c.cost ? inr(c.cost) : "";
        var del = document.createElement("button");
        del.type = "button"; del.className = "del-btn"; del.textContent = "✕";
        del.setAttribute("aria-label", "Hatao: " + c.text);
        del.addEventListener("click", function () {
          state.custom.splice(idx, 1); save(); renderAll();
          toast("Plan hata diya, total update ho gaya.");
        });
        right.appendChild(b); right.appendChild(del);
        li.appendChild(span); li.appendChild(right);
        ul.appendChild(li);
      });
      list.appendChild(card);
    }
    var sel = $("addDay");
    var prev = sel.value;
    sel.innerHTML = "";
    for (var i = 1; i <= state.days; i++) {
      var o = document.createElement("option");
      o.value = i; o.textContent = "Din " + i;
      sel.appendChild(o);
    }
    if (prev && Number(prev) <= state.days) sel.value = prev;
  }

  function packItems() {
    return PACKS[state.packType].concat(state.packExtra);
  }
  function renderPack() {
    var items = packItems();
    var ul = $("packList");
    ul.innerHTML = "";
    var done = 0;
    items.forEach(function (item, idx) {
      var isDone = !!state.packDone[item];
      if (isDone) done++;
      var li = document.createElement("li");
      if (isDone) li.className = "done";
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.checked = isDone; cb.id = "pack-" + idx;
      cb.addEventListener("change", function () {
        state.packDone[item] = cb.checked; save(); renderPack();
        var total = packItems().length;
        var nowDone = packItems().filter(function (i) { return state.packDone[i]; }).length;
        if (nowDone === total) toast("🎒 Packing complete! Bag band karo, safar shuru.");
      });
      var label = document.createElement("label");
      label.htmlFor = cb.id; label.textContent = item;
      li.appendChild(cb); li.appendChild(label);
      if (idx >= PACKS[state.packType].length) {
        var del = document.createElement("button");
        del.type = "button"; del.className = "del-btn"; del.textContent = "✕";
        del.setAttribute("aria-label", "Hatao: " + item);
        del.addEventListener("click", function () {
          state.packExtra = state.packExtra.filter(function (x) { return x !== item; });
          delete state.packDone[item]; save(); renderPack();
        });
        li.appendChild(del);
      }
      ul.appendChild(li);
    });
    var pct = items.length ? Math.round(done / items.length * 100) : 0;
    $("packFill").style.width = pct + "%";
    $("packHint").textContent = done + "/" + items.length + " pack · " + pct + "%";
  }

  function renderSaved() {
    var wrap = $("savedList");
    wrap.innerHTML = "";
    $("savedEmpty").style.display = state.saved.length ? "none" : "";
    state.saved.forEach(function (t, idx) {
      var d = DESTS.filter(function (x) { return x.id === t.dest; })[0] || DESTS[0];
      var div = document.createElement("div");
      div.className = "saved-trip";
      div.innerHTML = "<b>" + d.emoji + " " + d.name + " · " + t.days + " din · " + t.people + " log</b>" +
        "<p>" + STYLES[t.style].label + " style · andaaz " + inr(t.total) +
        (t.start ? " · " + fmtDate(t.start) : "") + "</p>";
      var row = document.createElement("div");
      row.className = "row";
      var loadBtn = document.createElement("button");
      loadBtn.type = "button"; loadBtn.className = "ghost-btn"; loadBtn.textContent = "↩ Wapas kholo";
      loadBtn.addEventListener("click", function () {
        state.dest = t.dest; state.days = t.days; state.people = t.people;
        state.style = t.style; state.start = t.start || ""; state.budget = t.budget || 40000;
        state.custom = (t.custom || []).slice();
        var nd = dest();
        if (state.packType !== nd.type) { state.packType = nd.type; state.packDone = {}; state.packExtra = []; }
        save(); syncControls(); renderAll();
        toast(d.emoji + " " + d.name + " wala plan wapas khul gaya!");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      var delBtn = document.createElement("button");
      delBtn.type = "button"; delBtn.className = "ghost-btn"; delBtn.textContent = "🗑 Hatao";
      delBtn.addEventListener("click", function () {
        state.saved.splice(idx, 1); save(); renderSaved();
        toast("Saved trip hata diya.");
      });
      row.appendChild(loadBtn); row.appendChild(delBtn);
      div.appendChild(row);
      wrap.appendChild(div);
    });
  }

  function syncControls() {
    $("daysRange").value = state.days;
    $("daysOut").textContent = state.days + " din";
    $("peopleOut").textContent = state.people + " log";
    $("monthsRange").value = state.months;
    $("startDate").value = state.start || "";
    $("budgetInput").value = state.budget;
    var btns = $("styleSeg").querySelectorAll("button");
    btns.forEach(function (b) {
      var on = b.dataset.style === state.style;
      b.classList.toggle("active", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    document.body.classList.toggle("dark", !!state.dark);
    $("themeBtn").textContent = state.dark ? "☀️" : "🌙";
  }

  function renderAll() {
    renderDests();
    renderTotals();
    renderDates();
    renderItin();
    renderPack();
    renderSaved();
  }

  /* ---------- events ---------- */
  function bind() {
    $("daysRange").addEventListener("input", function (e) {
      state.days = Number(e.target.value);
      $("daysOut").textContent = state.days + " din";
      state.custom = state.custom.filter(function (c) { return c.day <= state.days; });
      save(); renderTotals(); renderDates(); renderItin();
    });
    $("peopleMinus").addEventListener("click", function () {
      if (state.people > 1) { state.people--; save(); syncControls(); renderTotals(); }
    });
    $("peoplePlus").addEventListener("click", function () {
      if (state.people < 8) { state.people++; save(); syncControls(); renderTotals(); }
      else toast("8 se zyada log? Phir toh bus book karni padegi 😄");
    });
    $("styleSeg").querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.style = b.dataset.style; save(); syncControls(); renderTotals();
      });
    });
    $("startDate").addEventListener("change", function (e) {
      state.start = e.target.value; save(); renderDates(); renderItin();
    });
    $("budgetInput").addEventListener("input", function (e) {
      state.budget = Number(e.target.value) || 0; save(); renderTotals();
    });
    $("monthsRange").addEventListener("input", function (e) {
      state.months = Number(e.target.value); save(); renderTotals();
    });

    $("addForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var text = $("addText").value.trim();
      if (!text) return;
      state.custom.push({ day: Number($("addDay").value), text: text, cost: Number($("addCost").value) || 0 });
      $("addText").value = ""; $("addCost").value = "";
      save(); renderTotals(); renderItin();
      toast("⭐ Plan jud gaya — Din " + $("addDay").value + " mein dikh raha hai.");
    });

    $("packForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = $("packInput").value.trim();
      if (!v) return;
      if (packItems().indexOf(v) !== -1) { toast("Ye toh pehle se list mein hai 😉"); return; }
      state.packExtra.push(v); $("packInput").value = "";
      save(); renderPack();
    });
    $("packReset").addEventListener("click", function () {
      state.packDone = {}; state.packExtra = []; save(); renderPack();
      toast("Packing list fresh ho gayi.");
    });

    $("saveBtn").addEventListener("click", function () {
      var r = compute(dest(), state.days, state.people, state.style, state.custom);
      state.saved.unshift({
        dest: state.dest, days: state.days, people: state.people, style: state.style,
        start: state.start, budget: state.budget, total: Math.round(r.total),
        custom: state.custom.slice()
      });
      if (state.saved.length > 12) state.saved = state.saved.slice(0, 12);
      save(); renderSaved();
      toast("💾 " + dest().name + " trip save ho gaya — neeche Saved trips mein hai.");
    });

    $("copyBtn").addEventListener("click", function () {
      var d = dest();
      var r = compute(d, state.days, state.people, state.style, state.custom);
      var lines = [
        "🧳 TripBudget plan — " + d.emoji + " " + d.name,
        state.days + " din · " + state.people + " log · " + STYLES[state.style].label + " style" +
          (state.start ? " · " + fmtDate(state.start) + " se" : ""),
        "Total andaaz: " + inr(r.total) + " (" + inr(r.perPerson) + " per banda)"
      ];
      r.parts.forEach(function (p) { lines.push("• " + p.label + ": " + inr(p.amount)); });
      lines.push("Bachat: " + inr(r.total / state.months) + "/mahina × " + state.months + " mahine");
      var text = lines.join("\n");
      function done() { toast("📋 Summary copy ho gaya — doston ko bhej do!"); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
      } else { fallbackCopy(text); done(); }
    });
    function fallbackCopy(text) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
    }

    $("themeBtn").addEventListener("click", function () {
      state.dark = !state.dark; save(); syncControls();
    });
    $("printBtn").addEventListener("click", function () { window.print(); });
  }

  /* ---------- entrance motion ---------- */
  function motion() {
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var items = document.querySelectorAll(".reveal");
    if (reduced || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { threshold: 0.08 });
      items.forEach(function (el, i) {
        el.style.transitionDelay = Math.min(i, 4) * 70 + "ms";
        io.observe(el);
      });
    }
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var target = Number(el.dataset.count), start = null;
      if (reduced) { el.textContent = target; return; }
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / 900);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  load();
  if (!state.start) {
    var dflt = new Date(Date.now() + 30 * 86400000);
    state.start = dflt.toISOString().slice(0, 10);
  }
  bind();
  syncControls();
  renderAll();
  motion();
})();
