document.addEventListener("DOMContentLoaded", () => {
  const intro = document.querySelector(".intro");
  const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // scroll em etapas só no computador; no celular o scroll é o normal
  const etapas = !calmo && window.matchMedia("(min-width: 901px) and (pointer: fine)").matches;

  /* ========== DESEMPENHO: só gira e toca o que está na tela ========== */
  const visivel = new IntersectionObserver((itens) => {
    itens.forEach(({ target, isIntersecting }) => {
      if (target.tagName === "VIDEO") {
        isIntersecting ? target.play().catch(() => {}) : target.pause();
      } else {
        target.toggleAttribute("auto-rotate", isIntersecting);
      }
    });
  }, { rootMargin: "100px" });

  document.querySelectorAll("model-viewer").forEach((m) => {
    m.setAttribute("loading", "lazy");   // carrega perto de aparecer
    m.setAttribute("shadow-intensity", "0"); // sombra pesa bastante
    visivel.observe(m);
  });
  document.querySelectorAll("video").forEach((v) => {
    v.preload = "metadata";
    visivel.observe(v);
  });

  /* ========== PALAVRAS EM TIRAS ========== */
  const palavras = etapas
    ? [".nome h1", ".projetos h1", ".title h1"].map((s) => document.querySelector(s))
    : [];

  function fatiar(el) {
    const texto = el.textContent.trim();
    el.setAttribute("aria-label", texto);
    Object.assign(el.style, { position: "relative", width: "max-content", whiteSpace: "nowrap" });
    el.innerHTML = `<span style="visibility:hidden;font-size:inherit">${texto}</span>`;
    const largura = el.offsetWidth + 30;
    const faixa = 24;
    for (let i = 0; i * faixa < largura; i++) {
      const tira = document.createElement("span");
      tira.style.cssText = `position:absolute;top:0;height:100%;overflow:hidden;left:${i * faixa}px;width:${faixa + 0.6}px;font-size:inherit`;
      tira.innerHTML = `<span style="position:absolute;top:0;left:${-i * faixa}px;font-size:inherit">${texto}</span>`;
      el.append(tira);
    }
  }

  const pedacos = (el) => el.querySelectorAll(":scope > span > span");
  const esconder = (el, y) => pedacos(el).forEach((p) => (p.style.transform = `translateY(${y}%)`));

  function mover(el, de, para, espera, curva) {
    pedacos(el).forEach((p) => {
      p.getAnimations().forEach((a) => a.cancel());
      p.style.transform = `translateY(${para}%)`;
      p.animate(
        [{ transform: `translateY(${de}%)` }, { transform: `translateY(${para}%)` }],
        { duration: 330, delay: espera + Math.random() * 260, easing: curva, fill: "backwards" }
      );
    });
  }

  /* ========== SCROLL EM ETAPAS ========== */
  let atual = 0;
  let ocupado = true;

  const meio = (seletor) => {
    const r = document.querySelector(seletor).getBoundingClientRect();
    return r.top + window.scrollY + r.height / 2 - window.innerHeight / 2;
  };

  function paradas() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return [0, meio(".projetos"), meio(".container-model1"), meio(".videos-section"), meio(".title")]
      .map((y) => Math.max(0, Math.min(max, y)));
  }

  // qual palavra gigante aparece em cada parada
  const palavraDa = (n) => palavras[{ 0: 0, 1: 1, 4: 2 }[n]];

  function ir(n) {
    const lista = paradas();
    if (ocupado || n === atual || n < 0 || n >= lista.length) return;
    const sentido = Math.sign(n - atual);
    const sai = palavraDa(atual);
    const entra = palavraDa(n);
    if (sai) mover(sai, 0, -105 * sentido, 400, "cubic-bezier(.6,0,.8,.4)");
    if (entra) mover(entra, 105 * sentido, 0, 1100, "cubic-bezier(.22,.8,.3,1)");
    atual = n;
    ocupado = true;

    const inicio = window.scrollY;
    const t0 = performance.now();
    (function quadro(agora) {
      const t = Math.min(1, Math.max(0, (agora - t0) / 1600));
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo(0, inicio + (lista[n] - inicio) * e);
      if (t < 1) requestAnimationFrame(quadro);
      else ocupado = false;
    })(t0);
  }

  function ligarEtapas() {
    let ultimo = 0;
    let soma = 0;
    window.addEventListener("wheel", (e) => {
      e.preventDefault();
      // um gesto = uma etapa; a inércia do touchpad é ignorada
      const agora = performance.now();
      if (agora - ultimo > 180) soma = 0;
      ultimo = agora;
      if (ocupado) return;
      soma += e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      if (Math.abs(soma) > 30) {
        ir(atual + Math.sign(soma));
        soma = 0;
      }
    }, { passive: false });

    window.addEventListener("keydown", (e) => {
      const d = { ArrowDown: 1, PageDown: 1, " ": 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (d) {
        e.preventDefault();
        ir(atual + d);
      }
    });

    // logo e "Home" voltam ao topo
    document.querySelectorAll('a[href="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        ir(0);
      })
    );
    window.addEventListener("resize", () => window.scrollTo(0, paradas()[atual]));
  }

  /* ========== COMEÇO ========== */
  async function preparar() {
    if (!etapas) return;
    await document.fonts.ready;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    palavras.forEach(fatiar);
    palavras.forEach((p) => esconder(p, 105));
    ligarEtapas();
  }

  function mostrarSite() {
    if (!etapas) return;
    mover(palavras[0], 105, 0, 0, "cubic-bezier(.22,.8,.3,1)");
    setTimeout(() => (ocupado = false), 700);
  }

  preparar().then(() => {
    if (!intro || calmo || typeof gsap === "undefined") {
      intro?.remove();
      mostrarSite();
      return;
    }
    gsap
      .timeline({ onComplete: () => intro.remove() })
      .to(".intro-letter", { y: "0%", opacity: 1, duration: 0.8, stagger: 0.09, ease: "power4.out" })
      .to(".intro-line", { width: "65%", duration: 0.8, ease: "power2.inOut" }, "-=0.3")
      .to(".intro-subtitle", { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "-=0.3")
      .to({}, { duration: 0.7 })
      .to(intro, { yPercent: -100, duration: 1.2, ease: "power4.inOut" })
      .call(mostrarSite, null, "-=0.6");
  });
});