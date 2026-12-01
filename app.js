(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var WA = "989011331855";
  var LANGS = ["en", "fa", "ar"];
  var lang = "en";
  var dict = function () { return (window.I18N && window.I18N[lang]) || {}; };
  var t = function (k, fb) { var d = dict(); return d[k] != null ? d[k] : ((window.I18N && window.I18N.en[k]) || fb || ""); };

  /* split text into word spans */
  function split(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w.replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }) + "</span></span>";
    }).join(" ");
  }

  /* i18n */
  function applyLang(l, push) {
    lang = LANGS.indexOf(l) > -1 ? l : "en";
    var html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "en" ? "ltr" : "rtl";
    $$("[data-i18n]").forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (!v) return;
      el.textContent = v;
      if (el.classList.contains("split")) split(el);
    });
    [["ph", "placeholder"], ["alt", "alt"], ["aria", "aria-label"]].forEach(function (p) {
      $$("[data-i18n-" + p[0] + "]").forEach(function (el) {
        var v = t(el.getAttribute("data-i18n-" + p[0]));
        if (v) el.setAttribute(p[1], v);
      });
    });
    if (t("meta.title")) document.title = t("meta.title");
    $$("[data-lang]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === lang ? "true" : "false"); });
    try { localStorage.setItem("akk-lang", lang); } catch (e) {}
    if (push) history.replaceState(null, "", "#" + lang);
    $$(".split.in").forEach(function (el) { el.classList.remove("in"); void el.offsetWidth; el.classList.add("in"); });
    $$("[data-count].done").forEach(function (el) { el.textContent = fmt(+el.dataset.count) + (el.dataset.suffix || ""); });
    startRotator();
  }
  function hashLang() { var h = location.hash.slice(1); return LANGS.indexOf(h) > -1 ? h : null; }
  var stored = null; try { stored = localStorage.getItem("akk-lang"); } catch (e) {}
  $$("[data-lang]").forEach(function (b) { b.addEventListener("click", function () { applyLang(b.dataset.lang, true); }); });
  window.addEventListener("hashchange", function () { var h = hashLang(); if (h && h !== lang) applyLang(h); });

  /* number format */
  function fmt(n) { return new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(n); }

  /* rotating word */
  var rotTimer;
  function startRotator() {
    var words = $$("#rot > span"); if (!words.length) return;
    clearInterval(rotTimer);
    var i = 0;
    words.forEach(function (w, j) { w.className = j === 0 ? "on" : ""; });
    if (reduced) return;
    rotTimer = setInterval(function () {
      words[i].className = "out";
      i = (i + 1) % words.length;
      words[i].className = "on";
      setTimeout(function () { words.forEach(function (w, j) { if (j !== i) w.className = ""; }); }, 700);
    }, 2600);
  }

  $$("video").forEach(function (v) { v.addEventListener("playing", function () { v.classList.add("ready"); }); });

  /* hero slider */
  var slides = $$(".slide"), dotsWrap = $("#dots"), cur = 0, timer, DUR = 7000;
  document.documentElement.style.setProperty("--slide", DUR / 1000 + "s");
  slides.forEach(function (_, i) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("aria-label", String(i + 1));
    b.addEventListener("click", function () { go(i); });
    dotsWrap.appendChild(b);
  });
  var dots = $$("button", dotsWrap);
  function go(n) {
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) {
      var on = i === cur, v = $("video", s);
      s.classList.toggle("is-active", on);
      s.setAttribute("aria-hidden", on ? "false" : "true");
      if (v) {
        if (on && !reduced) { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      }
      var h = $(".split", s); if (h) h.classList.toggle("in", on);
    });
    dots.forEach(function (d, i) { d.classList.remove("on"); if (i === cur) { void d.offsetWidth; d.classList.add("on"); } });
    clearTimeout(timer);
    if (!reduced) timer = setTimeout(function () { go(cur + 1); }, DUR);
  }
  var dirSign = function () { return document.documentElement.dir === "rtl" ? -1 : 1; };
  $("#next").addEventListener("click", function () { go(cur + 1); });
  $("#prev").addEventListener("click", function () { go(cur - 1); });
  var hero = $(".hero"), sx = 0;
  hero.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener("touchend", function (e) {
    var dx = (e.changedTouches[0].clientX - sx) * dirSign();
    if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
  document.addEventListener("visibilitychange", function () {
    var v = $(".slide.is-active video"); if (!v) return;
    if (document.hidden) v.pause(); else if (!reduced) v.play().catch(function () {});
  });

  /* reveals, counters, band video */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      el.classList.add("in");
      $$(".split", el).forEach(function (s) { s.classList.add("in"); });
      $$("[data-count]", el).forEach(count);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
  $$(".reveal").forEach(function (el) { io.observe(el); });
  $$(".section .split").forEach(function (el) { if (!el.closest(".reveal")) io.observe(el); });

  function count(el) {
    if (el.classList.contains("done")) return;
    el.classList.add("done");
    var end = +el.dataset.count, suf = el.dataset.suffix || "", t0 = null, d = reduced ? 1 : 1800;
    (function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / d, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(end * e)) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  var band = $(".band video");
  if (band) new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting && !reduced) { band.preload = "auto"; band.play().catch(function () {}); } else band.pause();
    });
  }).observe(band);

  /* active nav */
  var navLinks = $$(".nav a");
  var secIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id); });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main > section[id]").forEach(function (s) { secIO.observe(s); });

  /* scroll: header, back-to-top, parallax */
  var header = $("#header"), toTop = $("#toTop"), par = $$(".parallax"), ticking = false;
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 40);
    toTop.classList.toggle("show", y > window.innerHeight * 0.8);
    if (!reduced) par.forEach(function (el) {
      var r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
      el.style.transform = "translate3d(0," + (p * -60).toFixed(1) + "px,0)";
    });
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });

  /* mobile menu */
  var burger = $("#burger"), nav = $("#nav");
  function menu(open) {
    nav.classList.toggle("open", open);
    header.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { menu(!nav.classList.contains("open")); });
  navLinks.forEach(function (a) { a.addEventListener("click", function () { menu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });

  /* marquee: duplicate for a seamless loop */
  var mq = $("#marquee");
  if (mq) mq.innerHTML += mq.innerHTML;

  /* desktop pointer effects */
  if (fine && !reduced) {
    $$(".magnetic").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * 0.25 + "px," + (e.clientY - r.top - r.height / 2) * 0.35 + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
    $$(".tilt").forEach(function (c) {
      c.addEventListener("mousemove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.style.transform = "perspective(900px) rotateY(" + x * 8 + "deg) rotateX(" + -y * 8 + "deg)";
      });
      c.addEventListener("mouseleave", function () { c.style.transform = ""; });
    });
    var ring = $("#cursor"), mx = -100, my = -100, cx = -100, cy = -100;
    document.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; ring.classList.add("on"); });
    document.addEventListener("mouseleave", function () { ring.classList.remove("on"); });
    document.addEventListener("mouseover", function (e) { ring.classList.toggle("big", !!e.target.closest("a,button,select,input,textarea,.tilt")); });
    (function loop() {
      cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18;
      ring.style.transform = "translate3d(" + cx + "px," + cy + "px,0)";
      requestAnimationFrame(loop);
    })();
  }

  /* product links preselect the form */
  var sel = $("#product");
  $$("[data-product]").forEach(function (a) { a.addEventListener("click", function () { sel.value = a.dataset.product; }); });

  /* WhatsApp form builder */
  var form = $("#form"), err = $("#form-err");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements;
    if (!f.name.value.trim() || !f.country.value.trim()) { err.hidden = false; (f.name.value.trim() ? f.country : f.name).focus(); return; }
    err.hidden = true;
    var rows = [["f.name", f.name.value], ["f.company", f.company.value], ["f.country", f.country.value],
      ["f.product", sel.options[sel.selectedIndex].text], ["f.volume", f.volume.value], ["f.message", f.message.value]];
    var msg = t("wa.hello") + "\n\n" + rows.filter(function (r) { return r[1].trim(); })
      .map(function (r) { return "• " + t(r[0]) + ": " + r[1].trim(); }).join("\n");
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });

  /* boot */
  applyLang(hashLang() || stored || "en");
  onScroll();
  var pre = $("#preloader");
  document.body.classList.add("loading");
  function done() {
    if (pre.classList.contains("done")) return;
    pre.classList.add("done");
    document.body.classList.remove("loading");
    go(0);
  }
  window.addEventListener("load", function () { setTimeout(done, reduced ? 0 : 500); });
  setTimeout(done, 2500);
})();

/* keep hero copy clear of the bottom bar */
(function(){var hb=document.querySelector('.hero-bottom'),hero=document.querySelector('.hero');if(!hb||!hero)return;
function set(){hero.style.setProperty('--hb',hb.offsetHeight+'px')}set();
if(window.ResizeObserver)new ResizeObserver(set).observe(hb);window.addEventListener('resize',set);})();
