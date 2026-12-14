// Gráfico SVG determinístico do ARA 415: o esquema do quadro do exemplo
// embutido — alavancas, lâmpadas piloto, fios coloridos e o medidor.
// Gerado pelo código a partir do scan; o CI confere byte a byte.

import type { ResultadoScan } from "./core.ts";

const CORES_FIO = ["#e5484d", "#f2b33d", "#57d95e", "#4da3ff", "#c792ea", "#ff8a5c", "#4dd0c4", "#f5f2e8"];

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
}

export function graficoSvg(dados: ResultadoScan): string {
  const r = dados.resumo;
  const flags = dados.flags;
  const largura = 820;
  const colunas = 4;
  const linhas = Math.max(1, Math.ceil(flags.length / colunas));
  const altura = 190 + linhas * 118 + 92;
  const partes: string[] = [];

  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="Esquema do quadro elétrico de feature flags do exemplo embutido">`);
  partes.push(`<defs><linearGradient id="chapa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d7276"/><stop offset="0.5" stop-color="#4c5054"/><stop offset="1" stop-color="#2f3337"/></linearGradient></defs>`);
  partes.push(`<rect width="${largura}" height="${altura}" fill="#242628"/>`);
  partes.push(`<rect x="14" y="14" width="${largura - 28}" height="${altura - 28}" rx="14" fill="url(#chapa)" stroke="#22252a" stroke-width="2"/>`);
  for (const [cx, cy, rot] of [[38, 38, 38], [largura - 38, 38, 108], [38, altura - 38, 158], [largura - 38, altura - 38, 53]] as const) {
    partes.push(`<circle cx="${cx}" cy="${cy}" r="13" fill="#7d838a" stroke="#2c3034" stroke-width="2"/>`);
    partes.push(`<line x1="${cx - 9}" y1="${cy}" x2="${cx + 9}" y2="${cy}" stroke="#2c3034" stroke-width="4" stroke-linecap="round" transform="rotate(${rot} ${cx} ${cy})"/>`);
  }
  partes.push(`<rect x="60" y="44" width="${largura - 120}" height="74" rx="6" fill="#1e2023" stroke="#101214"/>`);
  partes.push(`<text x="84" y="84" font-family="Segoe UI, Arial, sans-serif" font-size="27" font-weight="800" letter-spacing="3" fill="#f2c14e">⚡ ARA 415 · INTERRUPTOR</text>`);
  partes.push(`<text x="84" y="106" font-family="Segoe UI, Arial, sans-serif" font-size="13" letter-spacing="2" fill="#d8d2c2">NENHUMA CHAVE ESQUECIDA NO QUADRO — SAÚDE ${r.saude}/100</text>`);

  flags.forEach((f, i) => {
    const col = i % colunas;
    const lin = Math.floor(i / colunas);
    const x = 60 + col * 182;
    const y = 142 + lin * 118;
    const ligado = f.padrao === true;
    const corLampada = f.estado === "fantasma" || f.estado === "morta"
      ? "#e5484d" : !ligado ? "#3a3d40" : f.problemas.length ? "#ffb02e" : "#57d95e";
    const corFio = CORES_FIO[i % CORES_FIO.length];
    partes.push(`<path d="M${x + 78} ${y + 104} C ${x + 78} ${y + 122}, ${largura / 2} ${altura - 74}, ${largura / 2} ${altura - 52}" fill="none" stroke="${corFio}" stroke-width="3" opacity="0.85"/>`);
    partes.push(`<rect x="${x}" y="${y}" width="156" height="104" rx="7" fill="#3c4045" stroke="#1c1f23"/>`);
    partes.push(`<rect x="${x + 10}" y="${y + 10}" width="136" height="20" rx="3" fill="#050606"/>`);
    partes.push(`<text x="${x + 78}" y="${y + 24}" font-family="'Courier New', monospace" font-size="11.5" font-weight="700" letter-spacing="1" fill="#f5f2e8" text-anchor="middle">${esc(f.chave)}</text>`);
    partes.push(`<rect x="${x + 56}" y="${y + 38}" width="44" height="48" rx="8" fill="#17191c"/>`);
    const ang = ligado ? -24 : 24;
    const dy = ligado ? -5 : 5;
    partes.push(`<rect x="${x + 68}" y="${y + 42 + dy}" width="20" height="40" rx="7" fill="#d7dce0" stroke="#6d7379" transform="rotate(${ang} ${x + 78} ${y + 62})"/>`);
    partes.push(`<circle cx="${x + 128}" cy="${y + 62}" r="11" fill="${corLampada}" stroke="#17191c" stroke-width="3"/>`);
    const rotulo = f.estado === "fantasma" ? "FANTASMA" : f.estado === "morta" ? "MORTA" : `${f.usos} USO(S)`;
    partes.push(`<text x="${x + 78}" y="${y + 98}" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="800" letter-spacing="1.5" fill="#ddd6c4" text-anchor="middle">${rotulo}${f.sempre ? ` · SEMPRE ${f.sempre.toUpperCase()}` : ""}</text>`);
  });

  const yRodape = altura - 46;
  partes.push(`<rect x="${largura / 2 - 30}" y="${yRodape - 8}" width="60" height="10" rx="3" fill="#17191c"/>`);
  partes.push(`<text x="${largura / 2}" y="${yRodape + 24}" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#e8e4d8" text-anchor="middle">${r.definidas} definidas · ${r.mortas} mortas · ${r.fantasmas} fantasmas · ${r.semDono} sem dono · ${r.combinacoesArriscadas} combinações arriscadas · ${r.totalUsos} usos</text>`);
  partes.push(`</svg>`);
  return partes.join("\n") + "\n";
}
