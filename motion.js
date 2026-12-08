/* Movimento da Home e do /astro com GSAP + ScrollTrigger.
   Cada bloco só roda se a página tiver aquele elemento.
   O GSAP só baixa depois que a página abre (não disputa banda com o topo).
   Tudo aqui é melhoria: sem o GSAP, a página continua completa e legível. */
(function () {
  "use strict";

  var GSAP = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js";
  var ST = "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js";

  function load(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = ok;
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  // Quebra o texto de um título em palavras, sem mexer nos ícones e marcações dentro dele.
  function splitWords(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    var words = [];
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var w = document.createElement("span");
        w.className = "sw";
        w.textContent = part;
        frag.appendChild(w);
        words.push(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return words;
  }

  // O GSAP assume a entrada destes elementos: tira a transição do .reveal para não brigarem.
  function takeOver(els) {
    els.forEach(function (el) { el.style.transition = "none"; el.classList.add("is-in"); });
    return els;
  }

  function init() {
    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", function () {
      document.documentElement.classList.add("motion-on");
      // Títulos de destaque: as palavras se preenchem conforme a leitura.
      gsap.utils.toArray(".statement").forEach(function (h) {
        h.classList.add("is-in");
        var words = splitWords(h);
        var pills = h.querySelectorAll(".pill");
        gsap.fromTo(words, { opacity: 0.16 }, {
          opacity: 1, ease: "none", stagger: 0.08,
          scrollTrigger: { trigger: h, start: "top 85%", end: "bottom 50%", scrub: 0.6 }
        });
        gsap.from(pills, {
          scale: 0, rotation: -30, duration: 0.6, ease: "back.out(2)", stagger: 0.12,
          scrollTrigger: { trigger: h, start: "top 75%", once: true }
        });
      });

      // Infográfico: as etapas entram em sequência, depois as linhas que as ligam.
      var funnel = document.getElementById("funnel");
      if (funnel) {
        funnel.classList.add("is-in");
        gsap.timeline({ scrollTrigger: { trigger: funnel, start: "top 75%", once: true } })
          .from(funnel.querySelectorAll(".fstage"), { autoAlpha: 0, y: 32, duration: 0.7, ease: "power3.out", stagger: 0.16 })
          .from(funnel.querySelectorAll(".funnel__lines, .funnel__loop"), { autoAlpha: 0, duration: 0.6 }, "-=0.2");
      }

      // 90 dias: a linha de progresso acompanha a leitura e marca a etapa da vez.
      var map = document.querySelector(".roadmap-wrap");
      if (map) {
        gsap.fromTo(map.querySelector(".roadmap__bar"), { scaleY: 0 }, {
          scaleY: 1, ease: "none",
          scrollTrigger: { trigger: map, start: "top 65%", end: "bottom 65%", scrub: 0.5 }
        });
        gsap.utils.toArray(".step-row", map).forEach(function (row) {
          ScrollTrigger.create({ trigger: row, start: "top 65%", end: "bottom 65%", toggleClass: "is-current" });
          ScrollTrigger.create({ trigger: row, start: "top 65%", onEnter: function () { row.classList.add("is-past"); }, onLeaveBack: function () { row.classList.remove("is-past"); } });
        });
      }

      // Plantão: a conversa acontece na frente da pessoa, com a resposta chegando na hora.
      var chat = document.querySelector(".chat");
      if (chat) {
        chat.classList.add("is-in");
        var msgs = chat.querySelectorAll(".chat__msg");
        var done = chat.querySelector(".chat__done");
        var typing = function (on) { return function () { chat.classList.toggle("is-typing", on); }; };
        gsap.set([msgs, done], { autoAlpha: 0, y: 12 });
        var tl = gsap.timeline({ paused: true, defaults: { duration: 0.45, ease: "power2.out" } });
        msgs.forEach(function (m) {
          if (m.classList.contains("chat__msg--out")) {
            // "digitando…" no cabeçalho, como no WhatsApp, e a resposta logo em seguida
            tl.call(typing(true), null, "+=0.25")
              .call(typing(false), null, "+=0.8")
              .to(m, { autoAlpha: 1, y: 0 }, "<");
          } else {
            tl.to(m, { autoAlpha: 1, y: 0 }, "+=0.35");
          }
        });
        tl.to(done, { autoAlpha: 1, y: 0, ease: "back.out(1.6)" }, "+=0.3");
        ScrollTrigger.create({ trigger: chat, start: "top 70%", once: true, onEnter: function () { tl.play(); } });
      }

      // /astro, dores: os quatro cartões entram em sequência e o ícone de cada um aparece em seguida.
      gsap.utils.toArray(".pains").forEach(function (wrap) {
        var cards = takeOver(gsap.utils.toArray(".pain", wrap));
        gsap.timeline({ scrollTrigger: { trigger: wrap, start: "top 78%", once: true } })
          .from(cards, { autoAlpha: 0, y: 40, duration: 0.7, ease: "power3.out", stagger: 0.12 })
          .from(wrap.querySelectorAll(".pain__ico"), { scale: 0, rotation: -20, duration: 0.5, ease: "back.out(2)", stagger: 0.12 }, 0.25);
      });

      // /astro, como funciona: as etapas entram da esquerda para a direita, na ordem do processo.
      gsap.utils.toArray(".flow").forEach(function (list) {
        var steps = takeOver(gsap.utils.toArray("li", list));
        gsap.from(steps, {
          autoAlpha: 0, x: -28, duration: 0.7, ease: "power3.out", stagger: 0.15,
          scrollTrigger: { trigger: list, start: "top 80%", once: true }
        });
      });

      // /astro, telas do sistema: a janela cresce de leve enquanto entra na tela.
      gsap.utils.toArray(".ai .browser, .agenda__media .browser").forEach(function (win) {
        takeOver([win]);
        gsap.fromTo(win, { scale: 0.92, autoAlpha: 0.4 }, {
          scale: 1, autoAlpha: 1, ease: "none",
          scrollTrigger: { trigger: win, start: "top 95%", end: "top 45%", scrub: 0.6 }
        });
      });

      // Barra flutuante: some ao rolar para baixo e volta ao rolar para cima.
      var bar = document.getElementById("floatbar");
      if (bar) {
        ScrollTrigger.create({
          start: 0, end: "max",
          onUpdate: function (self) { bar.classList.toggle("is-tucked", self.direction === 1 && self.scroll() > window.innerHeight); }
        });
      }

      return function () { document.documentElement.classList.remove("motion-on"); };
    });
  }

  function start() {
    load(GSAP).then(function () { return load(ST); }).then(init).catch(function () {});
  }
  if (document.readyState === "complete") setTimeout(start, 0);
  else window.addEventListener("load", function () { setTimeout(start, 0); });
})();
