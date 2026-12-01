/* ==========================================================
   portfolio.js — halo (abas + prisma de vidro 3D)
   Carregado como <script type="module"> (precisa de servidor local).
   ========================================================== */
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* ---------- abas de instalacao + botao de copiar ---------- */
(() => {
  const c = document.getElementById("cmd"),
    tabs = [...document.querySelectorAll(".tab")],
    b = document.getElementById("copybtn");
  tabs.forEach((t) =>
    t.addEventListener("click", () => {
      tabs.forEach((x) => x.setAttribute("aria-selected", x === t));
      c.classList.add("swap");
      setTimeout(() => {
        c.textContent = t.dataset.cmd;
        c.classList.remove("swap");
      }, 160);
    }),
  );
  b.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(c.textContent);
    } catch (e) {}
    b.classList.add("done");
    setTimeout(() => b.classList.remove("done"), 1400);
  });
})();

/* ---------- prisma de vidro + luz ----------
   Glass prism approach ported from vercel-labs/vgpu (MIT License, Copyright (c) Vercel, Inc.),
   apps/docs/app/[lang]/(home)/components/prism-background */
const hero = document.getElementById("hero"),
  stage = document.getElementById("stage"),
  glc = document.getElementById("gl"),
  fx = document.getElementById("fx"),
  copy = document.getElementById("copy");
const fctx = fx.getContext("2d"),
  off = document.createElement("canvas"),
  o = off.getContext("2d");
const N = 72,
  MID = 36,
  lams = Array.from({ length: N }, (_, i) => 410 + i * (285 / (N - 1)));
const nOf = (l) => 1.2 + 0.1 / (l / 1e3) ** 2;
function spec(l) {
  let r = 0,
    g = 0,
    b = 0;
  if (l < 440) {
    r = (440 - l) / 60;
    b = 1;
  } else if (l < 490) {
    g = (l - 440) / 50;
    b = 1;
  } else if (l < 510) {
    g = 1;
    b = (510 - l) / 20;
  } else if (l < 580) {
    r = (l - 510) / 70;
    g = 1;
  } else if (l < 645) {
    r = 1;
    g = (645 - l) / 65;
  } else r = 1;
  const f =
    l < 420
      ? 0.3 + (0.7 * (l - 380)) / 40
      : l > 680
        ? 0.3 + (0.7 * (700 - l)) / 20
        : 1;
  return [r, g, b].map((v) => Math.pow(v, 0.8) * f * 255);
}
const vivid = lams.map(spec),
  mean = [0, 1, 2].map((c) => vivid.reduce((s, v) => s + v[c], 0) / N);
const wb = vivid.map((v) =>
  v.map((x, c) => Math.min(255, (x / mean[c]) * 255)),
);
let W = 0,
  H = 0,
  dpr = 1,
  mobile = false,
  S = 300,
  cx = 0,
  cy = 0,
  R = 0,
  V = [],
  NR = [],
  diag = 1;
let mx = 0.5,
  my = 0.5,
  tx = 0.5,
  ty = 0.5,
  touched = false,
  renderer = null,
  scene,
  cam,
  glass;
const webgl2 = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch (e) {
    return false;
  }
})();
function layout() {
  W = stage.clientWidth;
  H = stage.clientHeight;
  dpr = Math.min(devicePixelRatio || 1, 2);
  mobile = W < 820;
  const ld = mobile ? Math.min(dpr, 1.5) : dpr;
  if (!mobile) {
    S = Math.min(W * 0.36, H * 0.62);
    cx = 0.66 * W;
    cy = 0.53 * H;
  } else {
    S = Math.min(W * 0.72, H * 0.4, 400);
    const cb =
      copy.getBoundingClientRect().bottom - hero.getBoundingClientRect().top;
    cx = W / 2;
    cy = Math.max(cb + 30 + S * 0.62, (cb + 30 + H) / 2);
  }
  R = S / Math.sqrt(3);
  diag = Math.hypot(W, H);
  V = [
    [cx, cy - R],
    [cx + S / 2, cy + R / 2],
    [cx - S / 2, cy + R / 2],
  ];
  NR = V.map((a, e) => {
    const b = V[(e + 1) % 3],
      ex = b[0] - a[0],
      ey = b[1] - a[1],
      l = Math.hypot(ex, ey);
    let n = [ey / l, -ex / l];
    const m = [(a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cy];
    if (n[0] * m[0] + n[1] * m[1] < 0) n = [-n[0], -n[1]];
    return n;
  });
  for (const c of [off, fx]) {
    c.width = Math.round(W * ld);
    c.height = Math.round(H * ld);
  }
  off._s = fx._s = ld;
  if (webgl2) {
    if (!renderer) {
      renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true });
      renderer.autoClear = false;
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      scene = new THREE.Scene();
      scene.background = new THREE.Color(1381655);
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      glass = new THREE.Group();
      scene.add(glass);
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 4e3);
    cam.position.z = 1500;
    glass.clear();
    const sh = new THREE.Shape();
    sh.moveTo(0, R);
    sh.lineTo(S / 2, -R / 2);
    sh.lineTo(-S / 2, -R / 2);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: S * 0.7,
      bevelEnabled: true,
      bevelSize: S * 0.012,
      bevelThickness: S * 0.012,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -S * 0.35);
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshPhysicalMaterial({
        color: 16777215,
        transmission: 1,
        thickness: S * 0.5,
        ior: 1.45,
        roughness: 0.04,
        metalness: 0,
        envMapIntensity: 1.3,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      }),
    );
    glass.add(m);
    glass.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 30),
        new THREE.LineBasicMaterial({
          color: 16777215,
          transparent: true,
          opacity: 0.35,
        }),
      ),
    );
  }
}
let G, glints;
function hit(P, d) {
  let best = null;
  for (let e = 0; e < 3; e++) {
    const a = V[e],
      b = V[(e + 1) % 3],
      ex = b[0] - a[0],
      ey = b[1] - a[1],
      den = d[0] * ey - d[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - P[0]) * ey - (a[1] - P[1]) * ex) / den,
      s = ((a[0] - P[0]) * d[1] - (a[1] - P[1]) * d[0]) / den;
    if (t > 1e-3 && s >= 0 && s <= 1 && (!best || t < best.t)) best = { t, e };
  }
  return best;
}
function trace(P, d, inside, li, E, dep, key) {
  const h = hit(P, d),
    L = h ? h.t : diag * 1.5,
    Q = [P[0] + d[0] * L, P[1] + d[1] * L];
  (G[key] || (G[key] = []))[li] = { P, Q, E, inside };
  if (!h) return;
  if (li === MID) glints.push({ Q, e: h.e });
  let N2 = NR[h.e];
  if (d[0] * N2[0] + d[1] * N2[1] > 0) N2 = [-N2[0], -N2[1]];
  const ci = -(d[0] * N2[0] + d[1] * N2[1]),
    n = nOf(lams[li]),
    n1 = inside ? n : 1,
    n2 = inside ? 1 : n,
    eta = n1 / n2,
    k = 1 - eta * eta * (1 - ci * ci);
  let Rf = 1,
    ct = 0;
  if (k >= 0) {
    ct = Math.sqrt(k);
    const rs2 = ((n1 * ci - n2 * ct) / (n1 * ci + n2 * ct)) ** 2,
      rp = ((n1 * ct - n2 * ci) / (n1 * ct + n2 * ci)) ** 2;
    Rf = (rs2 + rp) / 2;
  }
  if (dep >= 7) return;
  if (k >= 0 && E * (1 - Rf) > 0.08) {
    const f = eta * ci - ct;
    trace(
      Q,
      [eta * d[0] + f * N2[0], eta * d[1] + f * N2[1]],
      !inside,
      li,
      E * (1 - Rf),
      dep + 1,
      key + "T" + h.e,
    );
  }
  if (E * Rf > 0.12)
    trace(
      Q,
      [d[0] + 2 * ci * N2[0], d[1] + 2 * ci * N2[1]],
      inside,
      li,
      E * Rf,
      dep + 1,
      key + "R" + h.e,
    );
}
const motes = Array.from({ length: 70 }, () => ({
  u: Math.random(),
  v: Math.random() * 2 - 1,
  r: 0.5 + Math.random() * 1.1,
  sp: 0.02 + Math.random() * 0.03,
  ph: Math.random() * 6.28,
}));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
function frame(t) {
  requestAnimationFrame(frame);
  if (!touched) {
    tx = 0.5 + Math.sin(t * 3e-4) * 0.18;
    ty = 0.5 + Math.sin(t * 21e-5 + 1) * 0.18;
  }
  mx += (tx - mx) * 0.08;
  my += (ty - my) * 0.08;
  const px = (mx - 0.5) * 10,
    py = (my - 0.5) * 6;
  const iy = my,
    deg = iy < 0.5 ? -35 + 95 * (iy / 0.5) : 60 + 15 * ((iy - 0.5) / 0.5),
    th = (deg * Math.PI) / 180;
  const inn = [-NR[0][0], -NR[0][1]],
    dir = [
      inn[0] * Math.cos(th) - inn[1] * Math.sin(th),
      inn[0] * Math.sin(th) + inn[1] * Math.cos(th),
    ];
  const ef = 0.08 + 0.84 * mx,
    entry = [
      V[0][0] + (V[1][0] - V[0][0]) * ef,
      V[0][1] + (V[1][1] - V[0][1]) * ef,
    ],
    far = diag * 1.2,
    src = [entry[0] - dir[0] * far, entry[1] - dir[1] * far];
  G = {};
  glints = [];
  for (let i = 0; i < N; i++) trace(src, dir, false, i, 1, 0, "");
  const ls = off._s;
  o.setTransform(ls, 0, 0, ls, 0, 0);
  o.clearRect(0, 0, W, H);
  o.save();
  o.translate(px, py);
  o.globalCompositeOperation = "lighter";
  o.lineCap = "round";
  const k = mobile ? 0.8 : 1;
  o.strokeStyle = "rgba(255,255,255,.3)";
  o.lineWidth = 12 * k;
  o.beginPath();
  o.moveTo(src[0], src[1]);
  o.lineTo(entry[0], entry[1]);
  o.stroke();
  o.strokeStyle = "#fff";
  o.lineWidth = 4.5 * k;
  o.stroke();
  const bl = Math.hypot(entry[0] - src[0], entry[1] - src[1]),
    pn = [-dir[1], dir[0]];
  for (const m of motes) {
    m.u = (m.u + m.sp * 0.016) % 1;
    const sp = (1 - m.u) * 38 + 4,
      d = m.u * bl,
      x = src[0] + dir[0] * d + pn[0] * m.v * sp,
      y = src[1] + dir[1] * d + pn[1] * m.v * sp,
      a = (0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 3e-3 + m.ph))) * 0.75;
    o.fillStyle = `rgba(255,255,255,${a})`;
    o.beginPath();
    o.arc(x, y, m.r, 0, 6.283);
    o.fill();
  }
  for (const key in G) {
    if (key === "") continue;
    const g = G[key];
    for (let i = 0; i < N; i++) {
      const s = g[i];
      if (!s) continue;
      o.strokeStyle = rgba(wb[i], Math.min(1, ((2.2 * s.E) / N) * 2.2));
      o.lineWidth = s.inside ? 4 : 3.4;
      o.beginPath();
      o.moveTo(s.P[0], s.P[1]);
      o.lineTo(s.Q[0], s.Q[1]);
      o.stroke();
    }
    for (let i = 0; i < N - 1; i++) {
      const a = g[i],
        b = g[i + 1];
      if (!a || !b) continue;
      const col = vivid[i].map((v, c) => (v + vivid[i + 1][c]) / 2),
        E = (a.E + b.E) / 2;
      o.beginPath();
      o.moveTo(a.P[0], a.P[1]);
      o.lineTo(a.Q[0], a.Q[1]);
      o.lineTo(b.Q[0], b.Q[1]);
      o.lineTo(b.P[0], b.P[1]);
      o.closePath();
      if (a.inside) o.fillStyle = rgba(col, E * 0.5);
      else {
        const gr = o.createLinearGradient(
            (a.P[0] + b.P[0]) / 2,
            (a.P[1] + b.P[1]) / 2,
            (a.Q[0] + b.Q[0]) / 2,
            (a.Q[1] + b.Q[1]) / 2,
          ),
          A = E * 0.78;
        gr.addColorStop(0, rgba(col, A));
        gr.addColorStop(0.3, rgba(col, A * 0.75));
        gr.addColorStop(0.7, rgba(col, A * 0.25));
        gr.addColorStop(1, rgba(col, 0));
        o.fillStyle = gr;
      }
      o.fill();
    }
  }
  const gl = [{ Q: entry, e: 0 }, ...glints];
  for (const q of gl) {
    const a = V[q.e],
      b = V[(q.e + 1) % 3],
      gr = o.createRadialGradient(q.Q[0], q.Q[1], 0, q.Q[0], q.Q[1], 0.2 * S);
    gr.addColorStop(0, "rgba(255,255,255,.9)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    o.strokeStyle = gr;
    o.lineWidth = 2;
    o.beginPath();
    o.moveTo(a[0], a[1]);
    o.lineTo(b[0], b[1]);
    o.stroke();
    o.fillStyle = "#fff";
    o.beginPath();
    o.arc(q.Q[0], q.Q[1], 2.6, 0, 6.283);
    o.fill();
  }
  o.restore();
  const fs = fx._s;
  fctx.setTransform(1, 0, 0, 1, 0, 0);
  fctx.clearRect(0, 0, fx.width, fx.height);
  if ("filter" in fctx) {
    [
      [34, 0.6],
      [12, 0.9],
      [3.2, 1],
    ].forEach(([bl2, al]) => {
      fctx.filter = `blur(${bl2 * fs}px)`;
      fctx.globalAlpha = al;
      fctx.drawImage(off, 0, 0);
    });
    fctx.filter = "none";
    fctx.globalAlpha = 1;
  } else {
    [
      [16, 0.6],
      [6, 0.9],
      [2, 1],
    ].forEach(([dv, al]) => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, (off.width / dv) | 0);
      c.height = Math.max(1, (off.height / dv) | 0);
      c.getContext("2d").drawImage(off, 0, 0, c.width, c.height);
      fctx.globalAlpha = al;
      fctx.imageSmoothingEnabled = true;
      fctx.drawImage(c, 0, 0, fx.width, fx.height);
    });
    fctx.globalAlpha = 1;
  }
  if (!webgl2) {
    fctx.setTransform(fs, 0, 0, fs, 0, 0);
    fctx.strokeStyle = "rgba(255,255,255,.7)";
    fctx.lineWidth = 1.2;
    fctx.beginPath();
    V.forEach((p, i) =>
      i ? fctx.lineTo(p[0], p[1]) : fctx.moveTo(p[0], p[1]),
    );
    fctx.closePath();
    fctx.stroke();
  }
  if (renderer) {
    glass.position.set(cx - W / 2 + px, H / 2 - cy - py, 0);
    glass.rotation.y = (mx - 0.5) * 0.22;
    glass.rotation.x = (my - 0.5) * 0.14;
    renderer.clear();
    renderer.render(scene, cam);
  }
}
stage.addEventListener("pointermove", (e) => {
  const r = stage.getBoundingClientRect();
  touched = true;
  tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
});
hero.addEventListener("pointermove", (e) => {
  if (e.target.closest(".copy>*")) return;
  const r = stage.getBoundingClientRect();
  touched = true;
  tx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  ty = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
});
let rt;
const rs = () => {
  clearTimeout(rt);
  rt = setTimeout(layout, 60);
};
addEventListener("resize", rs);
layout();
document.fonts.ready.then(layout);
requestAnimationFrame(frame);
