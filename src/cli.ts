// CLI do ARA 415 — Interruptor.
//   bin/ara415 demo | scan <pasta> [--json] | serve | grafico | help

import { existsSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { scanPasta } from "./core.ts";
import type { ResultadoScan } from "./core.ts";
import { graficoSvg } from "./grafico.ts";
import { PORTA_PADRAO, scanExemplo, servir } from "./server.ts";

const AJUDA = `ARA 415 — Interruptor
Nenhuma chave esquecida no quadro.

Auditor local de feature flags: lê definições (JSON, YAML simples e
registro no código) e usos no repositório, e aponta flags mortas, usos
sem definição, falta de dono/descrição, idade, vencimento, flags sempre
ligadas/desligadas e combinações arriscadas. 100% local, sem rede.

Uso:
  bin/ara415 demo                 auditoria do exemplo embutido (determinística)
  bin/ara415 scan <pasta>         audita a sua pasta
  bin/ara415 scan <pasta> --json  idem, em JSON
  bin/ara415 serve                quadro web em http://127.0.0.1:${PORTA_PADRAO}/
  bin/ara415 grafico              regenera assets/grafico.svg do exemplo
  bin/ara415 help                 esta ajuda
`;

function imprimir(dados: ResultadoScan): void {
  const r = dados.resumo;
  console.log(`⚡ ARA 415 — Interruptor · ${dados.pasta}`);
  console.log(`Referência: ${dados.hoje} · ${dados.arquivosLidos} arquivos lidos · definições em: ${dados.arquivosDefinicao.join(", ") || "nenhum arquivo"}`);
  console.log("");
  console.log(`Saúde do quadro: ${r.saude}/100`);
  console.log(`Definidas ${r.definidas} · usadas ${r.usadas} · mortas ${r.mortas} · fantasmas ${r.fantasmas} · usos ${r.totalUsos}`);
  console.log(`Sem dono ${r.semDono} · sem descrição ${r.semDescricao} · antigas ${r.antigas} · vencidas ${r.vencidas}`);
  console.log(`Sempre ligadas ${r.sempreLigadas} · sempre desligadas ${r.sempreDesligadas} · combinações arriscadas ${r.combinacoesArriscadas}`);
  console.log("");
  for (const f of dados.flags) {
    const lampada = f.estado === "fantasma" ? "🔴" : f.estado === "morta" ? "🔴" : f.problemas.length ? "🟠" : "🟢";
    const idade = f.idadeDias === null ? "idade ?" : `${f.idadeDias} dias`;
    console.log(`${lampada} ${f.chave} — ${f.estado}, ${f.usos} uso(s), dono ${f.dono || "—"}, ${idade}, risco ${f.risco}`);
    if (f.problemas.length) console.log(`   etiquetas: ${f.problemas.join(", ")}`);
  }
  if (dados.achados.length) {
    console.log("");
    console.log("Etiquetas de manutenção:");
    for (const a of dados.achados) {
      console.log(`  [${a.severidade}] ${a.chave} · ${a.tipo}: ${a.detalhe}`);
    }
  } else {
    console.log("");
    console.log("Quadro em ordem: nenhum achado.");
  }
}

function main(argv: string[]): number {
  const [comando, ...resto] = argv;
  switch (comando) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(AJUDA);
      return 0;
    case "demo":
      if (resto.includes("--json")) console.log(JSON.stringify(scanExemplo(), null, 2));
      else imprimir(scanExemplo());
      return 0;
    case "scan": {
      const pasta = resto.find((a) => !a.startsWith("--"));
      if (!pasta) {
        console.error("Erro: informe a pasta. Ex.: bin/ara415 scan /caminho/do/projeto");
        return 2;
      }
      const absoluta = resolve(pasta);
      if (!existsSync(absoluta) || !statSync(absoluta).isDirectory()) {
        console.error(`Erro: pasta não encontrada: ${pasta}`);
        return 2;
      }
      const dados = scanPasta(absoluta);
      if (resto.includes("--json")) console.log(JSON.stringify(dados, null, 2));
      else imprimir(dados);
      return 0;
    }
    case "serve":
      servir();
      return 0;
    case "grafico": {
      const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
      const destino = join(raiz, "assets", "grafico.svg");
      writeFileSync(destino, graficoSvg(scanExemplo()));
      console.log(`assets/grafico.svg regenerado a partir do exemplo embutido.`);
      return 0;
    }
    default:
      console.error(`Erro: comando desconhecido: ${comando}\n`);
      console.error(AJUDA);
      return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
