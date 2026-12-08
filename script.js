(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Entrada suave dos blocos -------------------------------------------
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var sibs = el.parentElement ? [].slice.call(el.parentElement.children).filter(function (c) { return c.classList.contains("reveal"); }) : [];
        el.style.transitionDelay = Math.min(sibs.indexOf(el), 6) * 70 + "ms";
        el.classList.add("is-in");
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  // Atalho do menu: a seção de destino já aparece pronta, sem a entrada em sequência
  // (senão o conteúdo surge piscando quando a rolagem chega lá).
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    var target = a && a.getAttribute("href").length > 1 && document.querySelector(a.getAttribute("href"));
    if (!target) return;
    target.querySelectorAll(".reveal:not(.is-in)").forEach(function (el) {
      el.style.transition = "none";
      el.classList.add("is-in");
      if (io) io.unobserve(el);
    });
  });

  // Funil: linhas que ligam as etapas ----------------------------------
  var funnel = document.getElementById("funnel");
  var fsvg = document.getElementById("funnel-lines");
  var SVGNS = "http://www.w3.org/2000/svg";

  function fbox(el) {
    var r = el.getBoundingClientRect(), b = funnel.getBoundingClientRect();
    return { l: r.left - b.left, r: r.right - b.left, t: r.top - b.top, b: r.bottom - b.top, cx: (r.left + r.right) / 2 - b.left, cy: (r.top + r.bottom) / 2 - b.top };
  }
  function fadd(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    fsvg.appendChild(n);
    return n;
  }
  function fcurve(x1, y1, x2, y2) {
    var dx = (x2 - x1) * 0.55;
    return "M" + x1 + " " + y1 + " C" + (x1 + dx) + " " + y1 + " " + (x2 - dx) + " " + y2 + " " + x2 + " " + y2;
  }
  // Cotovelo com cantos arredondados: sai na horizontal, desce/sobe em mx, entra na horizontal.
  function felbow(x1, y1, x2, y2, mx) {
    var r = Math.min(12, Math.abs(y2 - y1) / 2);
    if (r < 1) return "M" + x1 + " " + y1 + " H" + x2;
    var s = y2 > y1 ? 1 : -1;
    return "M" + x1 + " " + y1 + " H" + (mx - r) + " Q" + mx + " " + y1 + " " + mx + " " + (y1 + s * r) +
      " V" + (y2 - s * r) + " Q" + mx + " " + y2 + " " + (mx + r) + " " + y2 + " H" + x2;
  }

  function drawFunnel() {
    if (getComputedStyle(fsvg).display === "none") return;
    while (fsvg.firstChild) fsvg.removeChild(fsvg.firstChild);
    var W = funnel.clientWidth, H = funnel.clientHeight;
    fsvg.setAttribute("viewBox", "0 0 " + W + " " + H);

    var phone = fbox(document.getElementById("f-phone"));
    var ad = fbox(document.getElementById("f-ad"));
    var lead = fbox(document.getElementById("f-lead"));
    var sale = fbox(document.getElementById("f-sale"));
    var roi = fbox(document.getElementById("f-roi"));
    var loop = fbox(document.getElementById("f-loop"));

    // 01: canais alimentam o anúncio; 01 → 02: o anúncio leva para a página
    var chs = funnel.querySelectorAll('[data-f="ch"]');
    chs.forEach(function (c, i) {
      var b = fbox(c);
      var ty = ad.cy + (i - (chs.length - 1) / 2) * 14;
      fadd("path", { d: fcurve(b.r, b.cy, ad.l, ty), class: "flow" });
    });
    fadd("circle", { cx: ad.l, cy: ad.cy, r: 3.5 });
    var inX = phone.l - 2, inY = phone.cy;
    [-36, 0, 36].forEach(function (off) {
      fadd("path", { d: fcurve(ad.r, ad.cy + off, inX, inY), class: "flow" });
    });
    fadd("circle", { cx: ad.r, cy: ad.cy, r: 3.5 });
    fadd("circle", { cx: inX, cy: inY, r: 3.5 });

    // 02 → 03: página distribui para o atendimento
    var outX = phone.r + 2, mx1 = phone.r + (lead.l - phone.r) / 2;
    fadd("path", { d: felbow(outX, phone.cy, lead.l, lead.cy, mx1), class: "solid" });
    fadd("circle", { cx: lead.l, cy: lead.cy, r: 3.5 });
    fadd("circle", { cx: outX, cy: phone.cy, r: 3.5 });

    // 03 → 04: atendimento vira venda
    var mx2 = lead.r + (sale.l - lead.r) / 2;
    [sale, roi].forEach(function (target) {
      fadd("path", { d: felbow(lead.r, lead.cy, target.l, target.cy, mx2), class: "flow" });
      fadd("circle", { cx: target.l, cy: target.cy, r: 3.5 });
    });
    fadd("circle", { cx: lead.r, cy: lead.cy, r: 3.5 });

    // 04 → 01: a venda volta para os anúncios
    var ly = loop.cy, sx = roi.cx, ax = ad.cx, r = 18;
    fadd("path", {
      d: "M" + sx + " " + roi.b + " V" + (ly - r) + " Q" + sx + " " + ly + " " + (sx - r) + " " + ly +
        " H" + (ax + r) + " Q" + ax + " " + ly + " " + ax + " " + (ly - r) + " V" + (ad.b + 8),
      class: "loop"
    });
    fadd("path", { d: "M" + (ax - 5) + " " + (ad.b + 10) + " L" + ax + " " + (ad.b + 2) + " L" + (ax + 5) + " " + (ad.b + 10) + " Z", class: "arrow" });
    fadd("circle", { cx: sx, cy: roi.b, r: 3.5 });
  }

  var fraf = null;
  function scheduleFunnel() { cancelAnimationFrame(fraf); fraf = requestAnimationFrame(drawFunnel); }
  if ("ResizeObserver" in window) new ResizeObserver(scheduleFunnel).observe(funnel);
  window.addEventListener("resize", scheduleFunnel);
  window.addEventListener("load", scheduleFunnel);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFunnel);
  funnel.querySelectorAll("img").forEach(function (img) { if (!img.complete) img.addEventListener("load", scheduleFunnel); });
  scheduleFunnel();

  // Barra flutuante -----------------------------------------------------
  var bar = document.getElementById("floatbar");
  var barLinks = bar.querySelectorAll("a");
  var barOn = false;
  function onScroll() {
    var on = window.scrollY > window.innerHeight * 0.7;
    if (on === barOn) return;
    barOn = on;
    bar.classList.toggle("is-on", on);
    bar.setAttribute("aria-hidden", on ? "false" : "true");
    barLinks.forEach(function (a) { a.tabIndex = on ? 0 : -1; });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Menu mobile ---------------------------------------------------------
  var burger = document.getElementById("burger");
  var links = document.getElementById("navlinks");
  burger.addEventListener("click", function () {
    var open = links.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  links.addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      links.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    }
  });

  // FAQ: abre e fecha com animação, um de cada vez -----------------------
  var qas = [].slice.call(document.querySelectorAll(".qa"));
  function qaSet(d, open) {
    var from = d.getBoundingClientRect().height;
    if (d._anim) { d._anim.cancel(); clearTimeout(d._done); }
    d.classList.toggle("is-closing", !open);
    d.open = true;
    var to = open ? d.getBoundingClientRect().height : d.querySelector("summary").getBoundingClientRect().height;
    if (reduce) { d.open = open; d.classList.remove("is-closing"); return; }
    d._anim = d.animate({ height: [from + "px", to + "px"] }, { duration: 420, easing: "cubic-bezier(.22, 1, .36, 1)" });
    // Um timer (e não o fim da animação) fecha o estado, para nunca ficar preso no meio.
    d._done = setTimeout(function () {
      d._anim.cancel();
      d._anim = null;
      d.open = open;
      d.classList.remove("is-closing");
    }, 440);
  }
  qas.forEach(function (d) {
    d.querySelector("summary").addEventListener("click", function (e) {
      e.preventDefault();
      var open = !d.open || d.classList.contains("is-closing");
      if (open) qas.forEach(function (o) { if (o !== d && o.open && !o.classList.contains("is-closing")) qaSet(o, false); });
      qaSet(d, open);
    });
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
