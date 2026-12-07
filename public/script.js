(function () {
  "use strict";

  /* ---------- Event details (single source of truth) ---------- */
  var EVENT = {
    title: "Brar Mortgages Partner Appreciation Evening",
    // 6:00 PM Mountain Time (MST, UTC-7 in December) → 01:00 UTC next day.
    // End time assumed 10:00 PM MT.
    startUtc: "20261212T010000Z",
    endUtc: "20261212T050000Z",
    tz: "America/Edmonton",
    localDate: "2026-12-11", // event date in Edmonton
    location: "Four Points by Sheraton Edmonton South, 7230 Argyll Rd NW, Edmonton, AB T6C 4A6",
    details: "Thank you for your partnership! A special evening of celebration, connection & appreciation.\n\nRSVP: https://forms.gle/dehSAAB57XDKFnya6"
  };
  var START = Date.UTC(2026, 11, 12, 1, 0, 0); // 2026-12-11 6:00 PM MST
  var END = Date.UTC(2026, 11, 12, 5, 0, 0);   // 2026-12-11 10:00 PM MST

  var gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    "&text=" + encodeURIComponent(EVENT.title) +
    "&dates=" + EVENT.startUtc + "/" + EVENT.endUtc +
    "&ctz=" + encodeURIComponent(EVENT.tz) +
    "&location=" + encodeURIComponent(EVENT.location) +
    "&details=" + encodeURIComponent(EVENT.details);
  document.getElementById("gcalLink").href = gcal;
  document.getElementById("mapsLink").href =
    "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(EVENT.location);

  /* ---------- Logo fallbacks ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("img[data-fallback]"), function (img) {
    var wrap = img.closest(".logo-wrap");
    function fail() { if (wrap) wrap.classList.add("is-missing"); }
    if (img.complete && img.naturalWidth === 0) fail();
    else img.addEventListener("error", fail);
  });

  /* ---------- Countdown + "starting in X days" reminder ---------- */
  (function countdown() {
    // Optional preview override for testing: ?now=2026-12-11T20:00:00-07:00
    var offset = 0;
    try {
      var q = new URLSearchParams(location.search).get("now");
      if (q && !isNaN(Date.parse(q))) offset = Date.parse(q) - Date.now();
    } catch (e) {}
    function now() { return Date.now() + offset; }

    // Whole calendar days from today (in Edmonton) until the event date.
    function daysUntil(t) {
      var today;
      try {
        today = new Intl.DateTimeFormat("en-CA", {
          timeZone: EVENT.tz, year: "numeric", month: "2-digit", day: "2-digit"
        }).format(new Date(t));
      } catch (e) {
        var d = new Date(t - 7 * 3600e3); // fallback: MST
        today = d.toISOString().slice(0, 10);
      }
      var a = today.split("-"), b = EVENT.localDate.split("-");
      return Math.round((Date.UTC(+b[0], b[1] - 1, +b[2]) - Date.UTC(+a[0], a[1] - 1, +a[2])) / 864e5);
    }

    // Card: insert the countdown right after the intro line, before the details.
    var line = document.querySelector(".card__line");
    var box = document.createElement("div");
    box.className = "countdown";
    box.innerHTML =
      '<p class="countdown__label"></p>' +
      '<div class="countdown__grid" role="timer" aria-label="Time until the event">' +
      ['Days', 'Hours', 'Mins', 'Secs'].map(function (u) {
        return '<div class="countdown__unit"><span class="countdown__num">--</span><span class="countdown__txt">' + u + '</span></div>';
      }).join("") +
      "</div>";
    if (line) line.parentNode.insertBefore(box, line.nextSibling);
    var label = box.querySelector(".countdown__label");
    var nums = box.querySelectorAll(".countdown__num");

    // Landing: small reminder just above "Tap to open your invitation".
    var lidEl = document.getElementById("lid");
    var hintEl = lidEl && lidEl.querySelector(".hint");
    var remind = document.createElement("span");
    remind.className = "reminder";
    remind.setAttribute("aria-hidden", "true");
    if (hintEl) lidEl.insertBefore(remind, hintEl);

    function pad(n) { return (n < 10 ? "0" : "") + n; }
    var lastPhase = "";
    var timer;

    function tick() {
      var t = now();
      var phase, cardText, landingText;

      if (t >= END) {
        phase = "after";
        cardText = "Thank you for celebrating with us";
        landingText = "";
      } else if (t >= START) {
        phase = "live";
        cardText = "We’re celebrating now — see you there!";
        landingText = "Happening now";
      } else {
        phase = "before";
        var d = daysUntil(t);
        if (d <= 0) {
          cardText = "The celebration is <strong>tonight!</strong>";
          landingText = "Event starting tonight at 6 PM";
        } else if (d === 1) {
          cardText = "The celebration is <strong>tomorrow!</strong>";
          landingText = "Event starting tomorrow";
        } else {
          cardText = "The celebration begins in <strong>" + d + " days</strong>";
          landingText = "Event starting in " + d + " days";
        }
        var s = Math.max(0, Math.floor((START - t) / 1000));
        nums[0].textContent = Math.floor(s / 86400);
        nums[1].textContent = pad(Math.floor(s / 3600) % 24);
        nums[2].textContent = pad(Math.floor(s / 60) % 60);
        nums[3].textContent = pad(s % 60);
      }

      if (label.innerHTML !== cardText) label.innerHTML = cardText;
      if (remind.textContent !== landingText) remind.textContent = landingText;
      if (phase !== lastPhase) {
        box.setAttribute("data-phase", phase);
        remind.hidden = !landingText;
        if (landingText) lidEl.setAttribute("aria-label", landingText + ". Tap to open your invitation");
        lastPhase = phase;
        if (phase === "after") clearInterval(timer);
      }
    }
    tick();
    timer = setInterval(tick, 1000);
  })();

  /* ---------- Elements ---------- */
  var stage = document.getElementById("stage");
  var lid = document.getElementById("lid");
  var cardScroll = document.getElementById("cardScroll");
  var title = document.getElementById("inviteTitle");
  var replayBtn = document.getElementById("replayBtn");
  var sparkles = document.getElementById("sparkles");

  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var timers = [];
  var busy = false;
  var isOpen = false;

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function add(c) { stage.classList.add(c); }
  function remove(c) { stage.classList.remove(c); }

  /* ---------- Sparkles + light confetti ---------- */
  function rand(a, b) { return a + Math.random() * (b - a); }
  (function buildParticles() {
    var frag = document.createDocumentFragment();
    var vmin = Math.min(window.innerWidth, window.innerHeight);
    var i, el, ang, dist;
    for (i = 0; i < 26; i++) {
      el = document.createElement("span");
      el.className = "sparkle";
      ang = rand(0, Math.PI * 2);
      dist = rand(0.22, 0.6) * vmin;
      el.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      el.style.setProperty("--dy", Math.sin(ang) * dist + "px");
      el.style.setProperty("--s", rand(10, 24) + "px");
      el.style.setProperty("--d", rand(0, 0.45).toFixed(2) + "s");
      el.style.setProperty("--dur", rand(1.1, 1.8).toFixed(2) + "s");
      frag.appendChild(el);
    }
    var colors = ["#e6c56f", "#c9a24b", "#f4e3b1", "#d42532", "#fffaf2"];
    for (i = 0; i < 22; i++) {
      el = document.createElement("span");
      el.className = "confetti";
      el.style.setProperty("--x", rand(2, 98).toFixed(1) + "%");
      el.style.setProperty("--c", colors[i % colors.length]);
      el.style.setProperty("--d", rand(0.1, 0.9).toFixed(2) + "s");
      el.style.setProperty("--dur", rand(2.4, 3.6).toFixed(2) + "s");
      el.style.setProperty("--drift", rand(-70, 70).toFixed(0) + "px");
      el.style.setProperty("--rot", rand(-540, 540).toFixed(0) + "deg");
      frag.appendChild(el);
    }
    sparkles.appendChild(frag);
  })();

  /* ---------- Open / close ---------- */
  function finishOpen() {
    busy = false;
    isOpen = true;
    cardScroll.setAttribute("aria-hidden", "false");
    lid.setAttribute("aria-hidden", "true");
    lid.tabIndex = -1;
    title.setAttribute("tabindex", "-1");
    try { title.focus({ preventScroll: true }); } catch (e) { title.focus(); }
  }

  function open() {
    if (busy || isOpen) return;
    busy = true;
    clearTimers();
    cardScroll.scrollTop = 0;

    if (reduceMQ.matches) {
      add("rm");
      add("s2"); add("s3"); add("s4");
      later(finishOpen, 600);
      return;
    }
    remove("rm");
    add("s1");                       // bow loosens, ribbon slides off (~0.6s)
    later(function () { add("s2"); }, 480);   // lid lifts & flies off (~0.6s)
    later(function () { add("s3"); }, 900);   // golden glow + sparkles
    later(function () { add("s4"); }, 1250);  // card pops up (~0.8s)
    later(finishOpen, 2100);
  }

  function close(thenReopen) {
    if (busy || !isOpen) return;
    busy = true;
    isOpen = false;
    clearTimers();
    cardScroll.setAttribute("aria-hidden", "true");
    lid.removeAttribute("aria-hidden");
    lid.tabIndex = 0;

    var done = function () {
      remove("closing");
      busy = false;
      if (thenReopen) later(open, reduceMQ.matches ? 250 : 550);
      else lid.focus();
    };

    if (reduceMQ.matches) {
      remove("s4"); remove("s3"); remove("s2"); remove("s1");
      later(done, 550);
      return;
    }
    add("closing");
    remove("s4");                                         // card sinks back into box
    later(function () { remove("s3"); }, 380);            // light dims
    later(function () { remove("s2"); }, 420);            // lid comes back down
    later(function () { remove("s1"); }, 980);            // ribbon slides back, bow re-ties
    later(done, 1550);
  }

  lid.addEventListener("click", open);
  replayBtn.addEventListener("click", function () { close(true); });
})();
