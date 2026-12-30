// Rode na pasta do projeto:  node otimizar.js
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

fs.mkdirSync("assets-originais", { recursive: true });

for (const nome of fs.readdirSync("assets").filter((f) => f.toLowerCase().endsWith(".glb"))) {
  const original = path.join("assets-originais", nome);
  const destino = path.join("assets", nome);
  if (!fs.existsSync(original)) fs.copyFileSync(destino, original); // cópia de segurança

  console.log("Otimizando", nome);
  execSync(
    `npx -y @gltf-transform/cli@4.1.0 optimize "${original}" "${destino}" ` +
      `--compress draco --texture-compress webp --texture-size 1024 ` +
      `--simplify true --simplify-ratio 0.4 --simplify-error 0.001`,
    { stdio: "inherit" }
  );
  const mb = (f) => (fs.statSync(f).size / 1e6).toFixed(1) + " MB";
  console.log(nome, mb(original), "->", mb(destino));
}