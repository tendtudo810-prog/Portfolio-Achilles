/* Atalhos para pegar coisas do HTML */
const pegar = (nome) => document.querySelector(nome); // pega um
const pegarTodos = (nome) => [...document.querySelectorAll(nome)]; // pega vários

/* Deixa um número sempre entre 0 e 1 */
const limitar = (valor) => Math.min(1, Math.max(0, valor));

/* ==========================================================
  BARRAS DA ABERTURA
========================================================== */
for (let i = 0; i < 10; i++) {
  pegar("#curtain").insertAdjacentHTML("beforeend", `<i style="--i:${i}"></i>`);
}

/* ==========================================================
  TEXTOS QUE APARECEM NA TELA
========================================================== */
const observador = new IntersectionObserver(
  (itens) => {
    itens.forEach((item) => {
      if (item.isIntersecting) item.target.classList.add("in");
    });
  },
  { threshold: 0.2 }
);
pegarTodos(".rv").forEach((elemento) => observador.observe(elemento));

/* ==========================================================
  ANIMAÇÕES DA ROLAGEM
========================================================== */
const hero = pegar("#hero");
const projetos = pegar("#work");
const trilho = pegar("#track");
const slides = pegarTodos(".slide");
const etapas = pegarTodos(".stage");
const imagens = pegarTodos("#pcard div");
let distancia = 0; // quanto a galeria anda para o lado

function desenhar() {
  // 1. abertura: a foto começa pela metade e se completa (p vai de 0 a 1)
  const p = limitar(-hero.getBoundingClientRect().top / (hero.offsetHeight - innerHeight));
  pegar("#final").style.setProperty("--cut", 50 - limitar(p / 0.4) * 50 + "%");
  pegar("#copyA").classList.toggle("off", p > 0.45);
  pegar("#copyB").classList.toggle("off", p <= 0.45);

  // 2. galeria: rolar para baixo move os projetos para o lado
  const g = distancia ? limitar(-projetos.getBoundingClientRect().top / distancia) : 0;
  trilho.style.transform = `translateX(${-g * distancia}px)`;
  pegar("#bar").style.width = g * 100 + "%";
  slides.forEach((slide, i) => {
    const lado = Math.max(-1, Math.min(1, i - g * (slides.length - 1)));
    slide.lastElementChild.style.transform = `perspective(1200px) rotateY(${lado * 30}deg)`;
  });

  // 3. processo: troca a imagem conforme a etapa
  let atual = 0;
  etapas.forEach((etapa, i) => {
    if (etapa.getBoundingClientRect().top < innerHeight * 0.6) atual = i;
  });
  imagens.forEach((imagem, i) => imagem.classList.toggle("on", i <= atual));
}

/* Calcula o tamanho da galeria */
function medir() {
  distancia = slides[0].offsetWidth * (slides.length - 1);
  projetos.style.height = innerHeight + distancia + "px";
  desenhar();
}

/* ==========================================================
  SETAS DA GALERIA
========================================================== */
function irPara(direcao) {
  const ultimo = slides.length - 1;
  const atual = Math.round(limitar((scrollY - projetos.offsetTop) / distancia) * ultimo);
  const destino = limitar((atual + direcao) / ultimo);
  scrollTo({ top: projetos.offsetTop + destino * distancia, behavior: "smooth" });
}
pegar(".prev").onclick = () => irPara(-1);
pegar(".next").onclick = () => irPara(1);

addEventListener("scroll", desenhar, { passive: true });
addEventListener("resize", medir);
medir();