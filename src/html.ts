// Interface do ARA 415 — um quadro elétrico industrial: chapa metálica
// parafusada, trilho DIN com disjuntores de alavanca, etiquetas Dymo em
// relevo, lâmpadas piloto e fios coloridos. Sem CDN, fontes do sistema.

export function paginaHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>ARA 415 — Interruptor</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; padding: 26px 18px 40px;
    font-family: "Segoe UI", system-ui, -apple-system, Arial, sans-serif;
    color: #e8e4d8;
    background:
      repeating-linear-gradient(0deg, rgba(255,255,255,.025) 0 2px, transparent 2px 7px),
      linear-gradient(160deg, #3a3d40, #242628 55%, #191b1c);
  }
  .quadro {
    position: relative; max-width: 1180px; margin: 0 auto; padding: 30px 34px 26px;
    border-radius: 14px;
    background:
      repeating-linear-gradient(90deg, rgba(255,255,255,.035) 0 1px, transparent 1px 4px),
      linear-gradient(165deg, #6d7276, #4c5054 45%, #3a3e42 80%, #2f3337);
    border: 2px solid #22252a;
    box-shadow: inset 0 2px 0 rgba(255,255,255,.35), inset 0 -3px 8px rgba(0,0,0,.55),
      0 24px 50px rgba(0,0,0,.65);
  }
  .parafuso {
    position: absolute; width: 26px; height: 26px; border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #cfd4d8, #7d838a 55%, #43484e);
    box-shadow: inset 0 -2px 4px rgba(0,0,0,.6), 0 1px 2px rgba(0,0,0,.7);
  }
  .parafuso::after {
    content: ""; position: absolute; left: 3px; right: 3px; top: 11px; height: 4px;
    border-radius: 2px; background: #2c3034; transform: rotate(38deg);
    box-shadow: inset 0 1px 1px #000;
  }
  .p-tl { top: 12px; left: 12px; } .p-tr { top: 12px; right: 12px; transform: rotate(70deg); }
  .p-bl { bottom: 12px; left: 12px; transform: rotate(120deg); } .p-br { bottom: 12px; right: 12px; transform: rotate(15deg); }

  .placa {
    display: flex; flex-wrap: wrap; gap: 18px; align-items: center; justify-content: space-between;
    padding: 16px 20px; border-radius: 6px;
    background: linear-gradient(180deg, #2b2e31, #1e2023);
    border: 1px solid #101214; box-shadow: inset 0 1px 0 rgba(255,255,255,.18), 0 2px 5px rgba(0,0,0,.5);
  }
  .placa h1 {
    margin: 0; font-size: 30px; letter-spacing: 3px; font-weight: 800; color: #f2c14e;
    text-shadow: 0 2px 0 #000, 0 0 14px rgba(242,193,78,.25);
  }
  .placa .slogan { margin: 4px 0 0; font-size: 15px; letter-spacing: 1.5px; color: #d8d2c2; text-transform: uppercase; }
  .dymo {
    display: inline-block; padding: 5px 12px; border-radius: 3px;
    background: linear-gradient(180deg, #17181a, #050606); color: #f5f2e8;
    font-family: "Courier New", ui-monospace, monospace; font-weight: 700; letter-spacing: 2px;
    text-shadow: 0 -1px 0 rgba(255,255,255,.55), 0 1px 1px #000;
    box-shadow: 0 2px 4px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.25);
  }
  .dymo.vermelha { background: linear-gradient(180deg, #8e1f16, #5d130c); }
  .dymo.amarela { background: linear-gradient(180deg, #b8860b, #7a5a06); }

  .comando { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin: 20px 2px 6px; }
  .comando label { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #cfc9b8; }
  .comando input {
    flex: 1 1 320px; padding: 11px 14px; border-radius: 4px; border: 2px solid #17191c;
    background: linear-gradient(180deg, #141618, #1d2023); color: #ffd97a;
    font-family: ui-monospace, "Courier New", monospace; font-size: 14px;
    box-shadow: inset 0 2px 6px #000;
  }
  .botao-industrial {
    cursor: pointer; border: 3px solid #14161a; border-radius: 50px; padding: 11px 22px;
    font-weight: 800; letter-spacing: 2px; font-size: 13px; color: #10240f;
    background: radial-gradient(circle at 50% 28%, #b7f0a8, #4caf50 55%, #2e7d32);
    box-shadow: 0 5px 0 #17351a, 0 8px 14px rgba(0,0,0,.55), inset 0 2px 3px rgba(255,255,255,.6);
  }
  .botao-industrial:active { transform: translateY(4px); box-shadow: 0 1px 0 #17351a, 0 3px 8px rgba(0,0,0,.55); }
  .botao-industrial.ambar { color: #3a2703; background: radial-gradient(circle at 50% 28%, #ffe3a3, #f2b33d 55%, #b57e14); box-shadow: 0 5px 0 #5c4007, 0 8px 14px rgba(0,0,0,.55), inset 0 2px 3px rgba(255,255,255,.6); }
  #status { font-family: ui-monospace, monospace; font-size: 13px; color: #ffe9ad; min-height: 18px; }

  .interior { display: grid; grid-template-columns: 1fr 300px; gap: 22px; margin-top: 14px; }
  @media (max-width: 900px) { .interior { grid-template-columns: 1fr; } }

  .trilho {
    border-radius: 8px; padding: 16px 14px 10px;
    background: linear-gradient(180deg, rgba(0,0,0,.38), rgba(0,0,0,.22));
    border: 1px solid rgba(0,0,0,.55); box-shadow: inset 0 3px 10px rgba(0,0,0,.65);
  }
  .trilho h2, .coluna h2 {
    margin: 0 4px 12px; font-size: 13px; letter-spacing: 3px; text-transform: uppercase; color: #e6dfca;
  }
  .disjuntores { display: grid; grid-template-columns: repeat(auto-fill, minmax(196px, 1fr)); gap: 12px; }
  .disjuntor {
    position: relative; border-radius: 7px; padding: 12px 12px 10px; text-align: center;
    background: linear-gradient(180deg, #585d62, #3c4045 70%, #31353a);
    border: 1px solid #1c1f23;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.3), 0 4px 8px rgba(0,0,0,.5);
  }
  .disjuntor.fantasma { outline: 2px dashed #e5484d; outline-offset: -6px; }
  .disjuntor .dymo { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12.5px; }
  .soquete {
    width: 54px; height: 92px; margin: 12px auto 4px; border-radius: 10px; position: relative;
    background: linear-gradient(180deg, #17191c, #26292d);
    border: 2px solid #0d0e10; box-shadow: inset 0 4px 10px #000;
  }
  .alavanca {
    position: absolute; left: 50%; top: 50%; width: 26px; height: 62px; margin: -31px 0 0 -13px;
    border: none; cursor: pointer; border-radius: 9px;
    background: linear-gradient(90deg, #8a9096, #e8ecef 45%, #6d7379);
    box-shadow: 0 4px 7px rgba(0,0,0,.65), inset 0 -6px 8px rgba(0,0,0,.35);
    transform-origin: 50% 50%; transition: transform .16s ease;
  }
  .alavanca::after {
    content: ""; position: absolute; left: 4px; right: 4px; top: 6px; height: 16px; border-radius: 5px;
    background: repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0 2px, transparent 2px 5px);
  }
  .ligado .alavanca { transform: rotate(-24deg) translateY(-7px); }
  .desligado .alavanca { transform: rotate(24deg) translateY(7px); }
  .io { display: flex; justify-content: space-between; font-size: 11px; font-weight: 800; letter-spacing: 1px; color: #cfc9b8; padding: 0 8px; }
  .lampada {
    width: 22px; height: 22px; margin: 8px auto 2px; border-radius: 50%;
    border: 3px solid #17191c; background: #3a3d40;
    box-shadow: inset 0 -3px 5px rgba(0,0,0,.7), 0 1px 2px rgba(0,0,0,.6);
  }
  .lampada.verde { background: radial-gradient(circle at 38% 32%, #d9ffd2, #57d95e 55%, #1e7d28); box-shadow: 0 0 16px rgba(87,217,94,.85), inset 0 -3px 5px rgba(0,0,0,.35); }
  .lampada.ambar { background: radial-gradient(circle at 38% 32%, #fff3cf, #ffb02e 55%, #9a6205); box-shadow: 0 0 16px rgba(255,176,46,.85), inset 0 -3px 5px rgba(0,0,0,.35); }
  .lampada.vermelha { background: radial-gradient(circle at 38% 32%, #ffd9d4, #e5484d 55%, #7d161a); box-shadow: 0 0 16px rgba(229,72,77,.9), inset 0 -3px 5px rgba(0,0,0,.35); }
  .lampada.pisca { animation: pisca 1s steps(2, start) infinite; }
  @keyframes pisca { 50% { filter: brightness(.45); box-shadow: none; } }
  .meta { font-size: 12px; line-height: 1.55; color: #ddd6c4; }
  .meta b { color: #fff; }
  .etiquetas { display: flex; flex-wrap: wrap; gap: 5px; justify-content: center; margin-top: 7px; }
  .tag {
    font-size: 10.5px; font-weight: 800; letter-spacing: .6px; padding: 3px 7px; border-radius: 2px;
    background: #f2c14e; color: #2a1e02; transform: rotate(-1.2deg);
    box-shadow: 0 2px 3px rgba(0,0,0,.5); text-transform: uppercase;
  }
  .tag.ruim { background: #e5484d; color: #fff; transform: rotate(1.1deg); }
  .tag.ok { background: #57d95e; color: #0d2c10; }

  .coluna { display: flex; flex-direction: column; gap: 18px; }
  .medidor, .sinaleira, .etiquetas-penduradas {
    border-radius: 8px; padding: 16px;
    background: linear-gradient(180deg, rgba(0,0,0,.38), rgba(0,0,0,.22));
    border: 1px solid rgba(0,0,0,.55); box-shadow: inset 0 3px 10px rgba(0,0,0,.65);
  }
  .mostrador { background: #efe6cf; border-radius: 50% 50% 8px 8px; padding: 8px 6px 2px; border: 3px solid #17191c; box-shadow: inset 0 0 18px rgba(120,90,20,.35); }
  .saude-num { text-align: center; font-size: 15px; letter-spacing: 2px; margin-top: 8px; color: #ffe9ad; font-weight: 800; }
  .fileira-lampadas { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 8px; }
  .sinal { text-align: center; font-size: 11.5px; letter-spacing: 1px; text-transform: uppercase; color: #ddd6c4; }
  .sinal .lampada { margin-top: 0; }
  .sinal b { display: block; font-size: 19px; color: #fff; letter-spacing: 0; }
  .pendurada {
    position: relative; margin: 0 0 9px; padding: 9px 11px 9px 26px; border-radius: 3px;
    background: linear-gradient(180deg, #f4e8c8, #e2d2a4); color: #33270d; font-size: 12.5px; line-height: 1.45;
    box-shadow: 0 3px 6px rgba(0,0,0,.5); transform: rotate(-.5deg);
  }
  .pendurada:nth-child(even) { transform: rotate(.6deg); }
  .pendurada::before {
    content: ""; position: absolute; left: 8px; top: 12px; width: 10px; height: 10px; border-radius: 50%;
    background: #4c5054; box-shadow: inset 0 1px 3px #000;
  }
  .pendurada b { text-transform: uppercase; letter-spacing: .5px; }
  .pendurada .sev { float: right; font-weight: 800; font-size: 10.5px; letter-spacing: 1px; }
  .sev-critica { color: #a3161b; } .sev-alta { color: #b3540a; } .sev-media { color: #8a6d03; } .sev-baixa { color: #5c6650; }
  .canaleta { margin-top: 18px; }
  .rodape {
    margin-top: 14px; padding: 12px 16px; border-radius: 5px; font-size: 12.5px; line-height: 1.6;
    background: linear-gradient(180deg, #2b2e31, #1e2023); border: 1px solid #101214; color: #c9c2ae;
  }
  .rodape code { color: #ffd97a; }
</style>
</head>
<body>
<main class="quadro" aria-label="Quadro elétrico de feature flags">
  <span class="parafuso p-tl"></span><span class="parafuso p-tr"></span>
  <span class="parafuso p-bl"></span><span class="parafuso p-br"></span>

  <div class="placa">
    <div>
      <h1>⚡ ARA 415 · INTERRUPTOR</h1>
      <p class="slogan">Nenhuma chave esquecida no quadro</p>
    </div>
    <span class="dymo vermelha">AUDITOR DE FEATURE FLAGS · 100% LOCAL</span>
  </div>

  <div class="comando">
    <label for="pasta">Pasta do projeto</label>
    <input id="pasta" type="text" placeholder="/caminho/do/seu/projeto" autocomplete="off" spellcheck="false" />
    <button class="botao-industrial" id="auditar" type="button">Auditar</button>
    <button class="botao-industrial ambar" id="demo" type="button">Exemplo</button>
    <span id="status" role="status"></span>
  </div>

  <div class="interior">
    <section class="trilho" aria-label="Disjuntores das flags">
      <h2>Trilho DIN — uma alavanca por flag <span class="dymo" id="simulacao">SIMULAÇÃO</span></h2>
      <div class="disjuntores" id="disjuntores"></div>
      <svg class="canaleta" id="fios" width="100%" height="64" viewBox="0 0 720 64" preserveAspectRatio="none" aria-hidden="true"></svg>
    </section>

    <aside class="coluna">
      <section class="medidor" aria-label="Medidor de saúde do quadro">
        <h2>Saúde do quadro</h2>
        <div class="mostrador"><svg id="gauge" viewBox="0 0 240 140" width="100%" role="img" aria-label="Medidor analógico de saúde"></svg></div>
        <div class="saude-num" id="saude-num">— / 100</div>
      </section>
      <section class="sinaleira" aria-label="Lâmpadas piloto de resumo">
        <h2>Lâmpadas piloto</h2>
        <div class="fileira-lampadas" id="sinaleira"></div>
      </section>
      <section class="etiquetas-penduradas" aria-label="Etiquetas de achados">
        <h2>Etiquetas de manutenção</h2>
        <div id="achados"></div>
      </section>
    </aside>
  </div>

  <p class="rodape">
    Clique numa alavanca para <b>simular</b> ligar/desligar — nada é gravado no seu projeto.
    O Interruptor lê definições em JSON/YAML e usos no código, sem executar nada e sem rede:
    o servidor escuta só em <code>127.0.0.1:4150</code>. API: <code>GET /api/demo</code>,
    <code>GET /api/scan?path=&lt;pasta&gt;</code>, <code>GET /api/health</code>.
  </p>
</main>

<script>
"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CORES_FIO = ["#e5484d", "#f2b33d", "#57d95e", "#4da3ff", "#c792ea", "#ff8a5c", "#4dd0c4", "#f5f2e8"];
let estadoSimulado = new Map();

function lampadaClasse(f, ligado) {
  if (f.estado === "fantasma") return "lampada vermelha pisca";
  if (f.estado === "morta") return "lampada vermelha";
  if (!ligado) return "lampada";
  return f.problemas.length ? "lampada ambar" : "lampada verde";
}

function renderizar(dados) {
  const r = dados.resumo;
  estadoSimulado = new Map(dados.flags.map((f) => [f.canonica, f.padrao === true || (f.padrao === null && (f.rollout ?? 0) > 0)]));
  $("status").textContent = dados.pasta + " · " + dados.arquivosLidos + " arquivos lidos · referência " + dados.hoje;
  atualizarSimulacao();

  $("disjuntores").innerHTML = dados.flags.map((f) => {
    const ligado = estadoSimulado.get(f.canonica);
    const tags = f.problemas.length
      ? f.problemas.map((p) => '<span class="tag' + (/morta|fantasma|sem-definicao|vencida|combinacao/.test(p) ? " ruim" : "") + '">' + esc(p.replaceAll("-", " ")) + "</span>").join("")
      : '<span class="tag ok">em ordem</span>';
    const idade = f.idadeDias === null ? "idade ?" : f.idadeDias + " dias";
    const dono = f.definida ? (f.dono ? "dono: <b>" + esc(f.dono) + "</b>" : "<b>sem dono</b>") : "<b>sem definição</b>";
    return '<article class="disjuntor ' + (ligado ? "ligado" : "desligado") + (f.estado === "fantasma" ? " fantasma" : "") + '" data-chave="' + esc(f.canonica) + '">'
      + '<span class="dymo" title="' + esc(f.descricao || f.chave) + '">' + esc(f.chave) + "</span>"
      + '<div class="io"><span>I · LIGA</span><span>DESLIGA · O</span></div>'
      + '<div class="soquete"><button type="button" class="alavanca" aria-pressed="' + ligado + '" aria-label="Alternar simulação da flag ' + esc(f.chave) + '"></button></div>'
      + '<div class="' + lampadaClasse(f, ligado) + '"></div>'
      + '<p class="meta">' + dono + "<br>" + f.usos + " uso(s) · " + idade
      + (f.rollout !== null ? " · rollout " + f.rollout + "%" : "")
      + (f.sempre ? "<br>sempre <b>" + esc(f.sempre) + "</b>" : "")
      + "</p>"
      + '<div class="etiquetas">' + tags + "</div></article>";
  }).join("");

  document.querySelectorAll(".disjuntor .alavanca").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cartao = btn.closest(".disjuntor");
      const chave = cartao.dataset.chave;
      const novo = !estadoSimulado.get(chave);
      estadoSimulado.set(chave, novo);
      cartao.classList.toggle("ligado", novo);
      cartao.classList.toggle("desligado", !novo);
      btn.setAttribute("aria-pressed", String(novo));
      const f = dados.flags.find((x) => x.canonica === chave);
      cartao.querySelector(".lampada").className = lampadaClasse(f, novo);
      atualizarSimulacao();
    });
  });

  // Fios coloridos na canaleta inferior do trilho.
  const n = Math.max(dados.flags.length, 1);
  $("fios").innerHTML = dados.flags.map((f, i) => {
    const x = 20 + (680 * (i + 0.5)) / n;
    const cor = CORES_FIO[i % CORES_FIO.length];
    const queda = 18 + ((i * 13) % 30);
    return '<path d="M' + x + ' 0 C ' + x + " " + queda + ", 360 " + (64 - queda) + ", 360 64" fill="none" stroke="' + cor + '" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>';
  }).join("") + '<rect x="330" y="52" width="60" height="10" rx="3" fill="#17191c"/>';

  // Medidor analógico.
  const ang = -90 + (r.saude / 100) * 180;
  const rad = (a) => (a * Math.PI) / 180;
  const ponto = (a, raio) => (120 + raio * Math.sin(rad(a))).toFixed(1) + " " + (122 - raio * Math.cos(rad(a))).toFixed(1);
  let marcas = "";
  for (let v = 0; v <= 100; v += 10) {
    const a = -90 + (v / 100) * 180;
    marcas += '<line x1="' + ponto(a, 88).split(" ")[0] + '" y1="' + ponto(a, 88).split(" ")[1]
      + '" x2="' + ponto(a, 100).split(" ")[0] + '" y2="' + ponto(a, 100).split(" ")[1]
      + '" stroke="#4a3b14" stroke-width="' + (v % 50 === 0 ? 3 : 1.5) + '"/>'
      + '<text x="' + ponto(a, 74).split(" ")[0] + '" y="' + ponto(a, 74).split(" ")[1]
      + '" font-size="11" font-weight="700" fill="#4a3b14" text-anchor="middle">' + v + "</text>";
  }
  $("gauge").innerHTML =
    '<path d="M20 122 A100 100 0 0 1 220 122" fill="none" stroke="#e5484d" stroke-width="9"/>'
    + '<path d="M' + ponto(-18, 100) + " A100 100 0 0 1 " + ponto(54, 100) + '" fill="none" stroke="#f2b33d" stroke-width="9"/>'
    + '<path d="M' + ponto(54, 100) + " A100 100 0 0 1 " + ponto(90, 100) + '" fill="none" stroke="#57d95e" stroke-width="9"/>'
    + marcas
    + '<line x1="120" y1="122" x2="' + ponto(ang, 84).split(" ")[0] + '" y2="' + ponto(ang, 84).split(" ")[1] + '" stroke="#a3161b" stroke-width="4" stroke-linecap="round"/>'
    + '<circle cx="120" cy="122" r="9" fill="#2b2e31" stroke="#efe6cf" stroke-width="2"/>'
    + '<text x="120" y="140" font-size="10" letter-spacing="2" fill="#4a3b14" text-anchor="middle">SAÚDE</text>';
  $("saude-num").textContent = r.saude + " / 100";

  const sinais = [
    ["definidas", r.definidas, "verde"], ["usadas", r.usadas, "verde"],
    ["mortas", r.mortas, r.mortas ? "vermelha" : ""], ["fantasmas", r.fantasmas, r.fantasmas ? "vermelha pisca" : ""],
    ["sem dono", r.semDono, r.semDono ? "ambar" : ""], ["antigas", r.antigas, r.antigas ? "ambar" : ""],
    ["vencidas", r.vencidas, r.vencidas ? "vermelha" : ""], ["combinações", r.combinacoesArriscadas, r.combinacoesArriscadas ? "ambar" : ""],
  ];
  $("sinaleira").innerHTML = sinais.map(([nome, valor, cor]) =>
    '<div class="sinal"><div class="lampada ' + cor + '"></div><b>' + valor + "</b>" + nome + "</div>").join("");

  $("achados").innerHTML = dados.achados.length
    ? dados.achados.map((a) =>
        '<p class="pendurada"><span class="sev sev-' + esc(a.severidade) + '">' + esc(a.severidade) + "</span>"
        + "<b>" + esc(a.chave) + "</b> · " + esc(a.tipo.replaceAll("-", " ")) + "<br>" + esc(a.detalhe) + "</p>").join("")
    : '<p class="pendurada"><b>Quadro em ordem.</b><br>Nenhum achado: toda chave tem dono, uso e motivo.</p>';
}

function atualizarSimulacao() {
  const ligadas = [...estadoSimulado.values()].filter(Boolean).length;
  $("simulacao").textContent = "SIMULAÇÃO: " + ligadas + " LIGADA(S)";
}

async function buscar(url) {
  $("status").textContent = "abrindo o quadro…";
  try {
    const resp = await fetch(url);
    const dados = await resp.json();
    if (!resp.ok) throw new Error(dados.erro || ("HTTP " + resp.status));
    renderizar(dados);
  } catch (e) {
    $("status").textContent = "⚠ " + e.message;
  }
}

$("auditar").addEventListener("click", () => {
  const pasta = $("pasta").value.trim();
  if (!pasta) { $("status").textContent = "⚠ Informe a pasta do projeto (ou clique em Exemplo)."; return; }
  buscar("/api/scan?path=" + encodeURIComponent(pasta));
});
$("demo").addEventListener("click", () => buscar("/api/demo"));
$("pasta").addEventListener("keydown", (e) => { if (e.key === "Enter") $("auditar").click(); });
buscar("/api/demo");
</script>
</body>
</html>
`;
}
