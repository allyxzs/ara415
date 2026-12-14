import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  analisarCodigo, auditar, canonizar, definicoesDeJson, definicoesDeYaml,
} from "../src/core.ts";
import { graficoSvg } from "../src/grafico.ts";
import { scanExemplo } from "../src/server.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("canonizar casa camelCase, snake_case e kebab-case", () => {
  assert.equal(canonizar("novoCheckout"), "novo-checkout");
  assert.equal(canonizar("NOVO_CHECKOUT"), "novo-checkout");
  assert.equal(canonizar("busca-v2"), "busca-v2");
  assert.equal(canonizar("betaDashboard"), "beta-dashboard");
});

test("JSON: lista sob flags com dono, rollout e dependências", () => {
  const defs = definicoesDeJson(
    { flags: [{ key: "pix", owner: "ana", description: "Pix", default: true, rollout: 50, createdAt: "2026-01-01", dependsOn: ["checkout"] }] },
    "flags.json",
  );
  assert.equal(defs.length, 1);
  assert.equal(defs[0].dono, "ana");
  assert.equal(defs[0].rollout, 50);
  assert.deepEqual(defs[0].dependeDe, ["checkout"]);
});

test("JSON: mapa direto booleano e objeto; JSON comum é ignorado", () => {
  const defs = definicoesDeJson({ "modo-escuro": true, busca: { owner: "leo", default: false } }, "f.json");
  assert.equal(defs.length, 2);
  assert.equal(definicoesDeJson({ name: "meu-app", version: "1.0.0" }, "package.json").length, 0);
});

test("YAML simples: lista sob flags:", () => {
  const defs = definicoesDeYaml(
    "flags:\n  - key: beta\n    owner: ana\n    default: false\n    rollout: 10\n  - key: offline\n    description: Fila\n",
    "extras.yaml",
  );
  assert.equal(defs.length, 2);
  assert.equal(defs[0].dono, "ana");
  assert.equal(defs[0].padrao, false);
  assert.equal(defs[1].dono, "");
});

test("YAML simples: mapa sob flags:", () => {
  const defs = definicoesDeYaml("flags:\n  busca-v2:\n    owner: rafael\n    default: true\n", "f.yaml");
  assert.equal(defs.length, 1);
  assert.equal(defs[0].canonica, "busca-v2");
  assert.equal(defs[0].padrao, true);
});

test("código: usos por função, membro, índice e env; import não é uso", () => {
  const codigo = [
    'import { flags } from "./flags.ts";',
    'if (flags.isEnabled("novo-checkout")) {}',
    "if (flags.betaDashboard) {}",
    'const x = flags["modo-escuro"];',
    "const y = process.env.FEATURE_BUSCA_V2;",
  ].join("\n");
  const { usos } = analisarCodigo(codigo, "src/a.ts");
  assert.deepEqual(usos.map((u) => u.canonica).sort(), ["beta-dashboard", "busca-v2", "modo-escuro", "novo-checkout"]);
});

test("código: defineFlag registra definição e não conta como uso", () => {
  const { definicoes, usos } = analisarCodigo(
    'defineFlag("pix", { owner: "ana", description: "Pix", default: true, rollout: 20 });',
    "src/flags.ts",
  );
  assert.equal(definicoes.length, 1);
  assert.equal(definicoes[0].dono, "ana");
  assert.equal(usos.length, 0);
});

test("código: || true e && false marcam uso forçado", () => {
  const { usos } = analisarCodigo(
    'if (isEnabled("a") || true) {}\nif (isEnabled("b") && false) {}',
    "src/a.ts",
  );
  assert.equal(usos[0].forcado, "ligado");
  assert.equal(usos[1].forcado, "desligado");
});

test("auditoria: morta, fantasma, sem dono e sempre ligada", () => {
  const defs = definicoesDeJson({ flags: [
    { key: "viva", owner: "ana", description: "x", default: true, rollout: 100, createdAt: "2026-12-01" },
    { key: "morta", description: "y", default: false, rollout: 0, createdAt: "2026-12-01" },
  ] }, "flags.json");
  const { usos } = analisarCodigo('isEnabled("viva"); isEnabled("fantasma");', "src/a.ts");
  const r = auditar(defs, usos, { pasta: "teste", hoje: "2026-12-14", arquivosLidos: 2, arquivosDefinicao: ["flags.json"] });
  assert.equal(r.resumo.mortas, 1);
  assert.equal(r.resumo.fantasmas, 1);
  assert.equal(r.resumo.semDono, 1);
  assert.equal(r.resumo.sempreLigadas, 1);
});

test("auditoria: ciclo de dependência é combinação arriscada crítica", () => {
  const defs = definicoesDeJson({ flags: [
    { key: "a", owner: "x", description: "a", default: false, rollout: 10, dependsOn: ["b"] },
    { key: "b", owner: "x", description: "b", default: false, rollout: 10, dependsOn: ["a"] },
  ] }, "flags.json");
  const { usos } = analisarCodigo('isEnabled("a"); isEnabled("b");', "src/a.ts");
  const r = auditar(defs, usos, { pasta: "teste", hoje: "2026-12-14", arquivosLidos: 2, arquivosDefinicao: [] });
  assert.ok(r.achados.some((x) => x.tipo === "combinacao-arriscada" && x.severidade === "critica" && x.detalhe.includes("Ciclo")));
});

test("exemplo embutido: valores-âncora determinísticos", () => {
  const r = scanExemplo();
  assert.equal(r.hoje, "2026-12-14");
  assert.equal(r.arquivosLidos, 6);
  assert.deepEqual(r.arquivosDefinicao, ["config/extras.yaml", "config/flags.json"]);
  assert.deepEqual(r.resumo, {
    definidas: 10, usadas: 8, mortas: 2, fantasmas: 2, semDono: 3,
    semDescricao: 2, antigas: 4, vencidas: 1, sempreLigadas: 4,
    sempreDesligadas: 0, combinacoesArriscadas: 3, totalUsos: 12, saude: 34,
  });
  const porChave = new Map(r.flags.map((f) => [f.canonica, f]));
  assert.equal(porChave.get("novo-checkout")?.usos, 3);
  assert.equal(porChave.get("novo-checkout")?.idadeDias, 703);
  assert.equal(porChave.get("relatorio-legado")?.estado, "morta");
  assert.equal(porChave.get("relatorio-legado")?.idadeDias, 1018);
  assert.equal(porChave.get("chat-ao-vivo")?.estado, "fantasma");
  assert.equal(porChave.get("exportacao-pdf")?.risco, 54);
  assert.equal(porChave.get("beta-dashboard")?.usos, 1);
  assert.deepEqual(porChave.get("busca-v2")?.problemas, []);
  // Determinismo: duas auditorias, mesmo objeto.
  assert.deepEqual(scanExemplo(), r);
});

test("grafico.svg é byte a byte o gerado pelo código", () => {
  const emDisco = readFileSync(join(RAIZ, "assets", "grafico.svg"), "utf8");
  assert.equal(graficoSvg(scanExemplo()), emDisco);
});
