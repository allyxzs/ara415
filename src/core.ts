// ARA 415 — Interruptor: auditor local de feature flags.
// Lê definições (JSON, YAML simples e chamadas de registro no código) e
// usos no repositório, e aponta flags mortas, usos sem definição
// (fantasmas), falta de dono/descrição, idade, vencimento, flags sempre
// ligadas/desligadas e combinações arriscadas. 100% local: nenhum código
// analisado é executado e nenhuma rede é tocada.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

export type Severidade = "critica" | "alta" | "media" | "baixa";

export interface DefinicaoFlag {
  chave: string; // como escrita na definição
  canonica: string; // normalizada p/ casar com usos
  dono: string;
  descricao: string;
  padrao: boolean | null; // default/enabled
  rollout: number | null; // 0–100
  criadaEm: string; // ISO yyyy-mm-dd ou ""
  expiraEm: string;
  dependeDe: string[];
  conflitaCom: string[];
  fonte: string; // arquivo:linha
}

export interface UsoFlag {
  chave: string;
  canonica: string;
  arquivo: string;
  linha: number;
  trecho: string;
  forcado: "ligado" | "desligado" | null; // || true, && false etc.
  juntoCom: string[]; // outras flags na mesma condição
}

export interface Achado {
  tipo: string;
  severidade: Severidade;
  chave: string;
  detalhe: string;
}

export interface FlagAuditada {
  chave: string;
  canonica: string;
  definida: boolean;
  dono: string;
  descricao: string;
  padrao: boolean | null;
  rollout: number | null;
  criadaEm: string;
  expiraEm: string;
  idadeDias: number | null;
  usos: number;
  arquivosDeUso: string[];
  estado: "viva" | "morta" | "fantasma";
  sempre: "ligada" | "desligada" | null;
  dependeDe: string[];
  conflitaCom: string[];
  fonte: string;
  problemas: string[];
  risco: number; // 0–100
}

export interface ResultadoScan {
  servico: string;
  pasta: string;
  hoje: string;
  arquivosLidos: number;
  arquivosDefinicao: string[];
  resumo: {
    definidas: number;
    usadas: number;
    mortas: number;
    fantasmas: number;
    semDono: number;
    semDescricao: number;
    antigas: number;
    vencidas: number;
    sempreLigadas: number;
    sempreDesligadas: number;
    combinacoesArriscadas: number;
    totalUsos: number;
    saude: number; // 0–100
  };
  flags: FlagAuditada[];
  achados: Achado[];
}

export const HOJE_DEMO = "2026-12-14";
export const LIMITE_ANTIGA_DIAS = 180;

const PASTAS_IGNORADAS = new Set([
  ".git", "node_modules", "dist", "build", "out", "coverage", "vendor",
  ".next", ".venv", "venv", "__pycache__", "target", ".idea", ".vscode",
]);
const EXT_CODIGO = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".go", ".rb",
  ".java", ".php", ".cs", ".rs", ".kt", ".swift", ".vue", ".svelte",
]);
const EXT_TEXTO = new Set([...EXT_CODIGO, ".json", ".yaml", ".yml", ".toml", ".env"]);
const TAMANHO_MAX = 512 * 1024;

/** novoCheckout / novo_checkout / NOVO-CHECKOUT -> novo-checkout */
export function canonizar(chave: string): string {
  return chave
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function texto(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}
function boolOuNull(v: unknown): boolean | null {
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    if (/^(true|sim|on|ligad[ao]|1)$/i.test(v.trim())) return true;
    if (/^(false|nao|não|off|desligad[ao]|0)$/i.test(v.trim())) return false;
  }
  return null;
}
function numeroOuNull(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return null;
}
function listaTexto(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => texto(x)).filter(Boolean);
  const t = texto(v);
  return t ? t.split(/[,\s]+/).filter(Boolean) : [];
}
function dataIso(v: unknown): string {
  const t = texto(v);
  const m = t.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : "";
}

function definicaoDeObjeto(chaveBruta: string, obj: Record<string, unknown>, fonte: string): DefinicaoFlag {
  const chave = texto(obj.key) || texto(obj.name) || texto(obj.nome) || texto(obj.chave) || chaveBruta;
  return {
    chave,
    canonica: canonizar(chave),
    dono: texto(obj.owner) || texto(obj.dono) || texto(obj.responsavel) || texto(obj.team) || texto(obj.time),
    descricao: texto(obj.description) || texto(obj.descricao) || texto(obj.desc) || texto(obj.purpose),
    padrao: boolOuNull(obj.default ?? obj.padrao ?? obj.enabled ?? obj.ligada ?? obj.value ?? obj.valor),
    rollout: numeroOuNull(obj.rollout ?? obj.percent ?? obj.percentual ?? obj.percentage),
    criadaEm: dataIso(obj.createdAt ?? obj.created ?? obj.criadaEm ?? obj.criada_em ?? obj.since),
    expiraEm: dataIso(obj.expiresAt ?? obj.expires ?? obj.expiraEm ?? obj.expira_em ?? obj.validUntil),
    dependeDe: listaTexto(obj.dependsOn ?? obj.dependeDe ?? obj.requires ?? obj.dependencies).map(canonizar),
    conflitaCom: listaTexto(obj.conflictsWith ?? obj.conflitaCom ?? obj.exclusiveWith ?? obj.incompatibleWith).map(canonizar),
    fonte,
  };
}

/** Extrai definições de um JSON já parseado (várias formas comuns). */
export function definicoesDeJson(dados: unknown, fonte: string): DefinicaoFlag[] {
  const saida: DefinicaoFlag[] = [];
  const ehObjeto = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

  const deMapa = (mapa: Record<string, unknown>): void => {
    for (const [k, v] of Object.entries(mapa)) {
      if (typeof v === "boolean") {
        saida.push(definicaoDeObjeto(k, { default: v }, fonte));
      } else if (ehObjeto(v)) {
        saida.push(definicaoDeObjeto(k, v, fonte));
      }
    }
  };
  const deLista = (lista: unknown[]): void => {
    for (const item of lista) {
      if (ehObjeto(item) && (texto(item.key) || texto(item.name) || texto(item.nome) || texto(item.chave))) {
        saida.push(definicaoDeObjeto("", item, fonte));
      }
    }
  };

  if (Array.isArray(dados)) deLista(dados);
  else if (ehObjeto(dados)) {
    let achou = false;
    for (const campo of ["flags", "features", "toggles", "featureFlags", "feature_flags"]) {
      const v = dados[campo];
      if (Array.isArray(v)) { deLista(v); achou = true; }
      else if (ehObjeto(v)) { deMapa(v); achou = true; }
    }
    if (!achou) {
      // Mapa direto { "nova-busca": {owner...}, "pix": true } — só aceita
      // se ao menos um valor tiver cara de flag, p/ não engolir qualquer JSON.
      const valores = Object.values(dados);
      const caraDeFlag = valores.some(
        (v) => typeof v === "boolean" ||
          (ehObjeto(v) && ("owner" in v || "dono" in v || "rollout" in v ||
            "default" in v || "enabled" in v || "description" in v || "descricao" in v)),
      );
      if (caraDeFlag) deMapa(dados);
    }
  }
  return saida.filter((d) => d.canonica.length > 0);
}

/**
 * YAML simples (subconjunto): lista sob `flags:`/`features:` com itens
 * `- key: x` seguidos de campos indentados, ou mapa `flags:` com
 * chaves de segundo nível. Sem âncoras, sem multilinha — documentado.
 */
export function definicoesDeYaml(conteudo: string, fonte: string): DefinicaoFlag[] {
  const linhas = conteudo.split(/\r?\n/);
  const saida: DefinicaoFlag[] = [];
  let dentro = false;
  let atual: Record<string, unknown> | null = null;
  let chaveAtual = "";

  const fechar = (): void => {
    if (atual) saida.push(definicaoDeObjeto(chaveAtual, atual, fonte));
    atual = null; chaveAtual = "";
  };
  const campo = (obj: Record<string, unknown>, bruto: string): void => {
    const m = bruto.match(/^([\w-]+)\s*:\s*(.*)$/);
    if (!m) return;
    let valor: string = m[2].trim().replace(/^["']|["']$/g, "");
    if (/^\[.*\]$/.test(valor)) {
      obj[m[1]] = valor.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    } else {
      obj[m[1]] = valor;
    }
  };

  for (const linha of linhas) {
    if (/^\s*#/.test(linha) || linha.trim() === "") continue;
    const indent = linha.length - linha.trimStart().length;
    const t = linha.trim();
    if (indent === 0) {
      fechar();
      dentro = /^(flags|features|toggles|featureFlags|feature_flags)\s*:\s*$/.test(t);
      continue;
    }
    if (!dentro) continue;
    if (t.startsWith("- ")) {
      fechar();
      atual = {};
      campo(atual, t.slice(2));
    } else if (indent === 2 && /:\s*$/.test(t) && !atual) {
      chaveAtual = t.replace(/:\s*$/, "").replace(/^["']|["']$/g, "");
      atual = {};
    } else if (indent === 2 && /:\s*$/.test(t) && atual && Object.keys(atual).length > 0 && chaveAtual) {
      fechar();
      chaveAtual = t.replace(/:\s*$/, "").replace(/^["']|["']$/g, "");
      atual = {};
    } else if (atual) {
      campo(atual, t);
    }
  }
  fechar();
  return saida.filter((d) => d.canonica.length > 0);
}

// Chamadas de registro no código: defineFlag("x", { owner: "ana", ... })
const RE_REGISTRO = /\b(?:defineFlag|registerFlag|criarFlag|registrarFlag|defineFeature)\s*\(\s*["'`]([\w.-]+)["'`]\s*(?:,\s*\{([^}]*)\})?/g;
// Usos: isEnabled("x"), flags.isEnabled('x'), feature("x"), getFlag("x")…
const RE_USO_FUNCAO = /\b(?:isEnabled|isFeatureEnabled|featureEnabled|flagEnabled|getFlag|checkFlag|feature|toggle|flag)\s*\(\s*["'`]([\w.-]+)["'`]/g;
// flags.novoCheckout / flags["novo-checkout"] (mas não flags.isEnabled)
const RE_USO_MEMBRO = /(?<![\w/."'`])(?:flags|features|toggles)\.([A-Za-z_$][\w$]*)/g;
const RE_USO_INDICE = /\b(?:flags|features|toggles)\[\s*["'`]([\w.-]+)["'`]\s*\]/g;
// FEATURE_NOVO_CHECKOUT / FF_BUSCA_V2 em env
const RE_USO_ENV = /\b(?:FEATURE|FF)_([A-Z][A-Z0-9_]{2,})\b/g;
const METODOS = new Set(["isEnabled", "get", "has", "all", "list", "keys", "values", "enabled", "check", "ts", "js", "json", "yaml", "yml"]);

function campoDeObjetoLiteral(corpo: string, nomes: string[]): string {
  for (const nome of nomes) {
    const m = corpo.match(new RegExp(`\\b${nome}\\s*:\\s*["'\`]([^"'\`]*)["'\`]`));
    if (m) return m[1];
  }
  return "";
}

export function analisarCodigo(conteudo: string, arquivo: string): { definicoes: DefinicaoFlag[]; usos: UsoFlag[] } {
  const definicoes: DefinicaoFlag[] = [];
  const usos: UsoFlag[] = [];
  const linhas = conteudo.split(/\r?\n/);

  linhas.forEach((linha, i) => {
    const n = i + 1;
    const trecho = linha.trim().slice(0, 140);
    const chavesNaLinha: string[] = [];

    for (const m of linha.matchAll(RE_REGISTRO)) {
      const corpo = m[2] ?? "";
      const padraoM = corpo.match(/\b(?:default|padrao|enabled)\s*:\s*(true|false)/);
      const rolloutM = corpo.match(/\b(?:rollout|percent|percentual)\s*:\s*(\d+(?:\.\d+)?)/);
      definicoes.push({
        chave: m[1],
        canonica: canonizar(m[1]),
        dono: campoDeObjetoLiteral(corpo, ["owner", "dono", "responsavel"]),
        descricao: campoDeObjetoLiteral(corpo, ["description", "descricao", "desc"]),
        padrao: padraoM ? padraoM[1] === "true" : null,
        rollout: rolloutM ? Number(rolloutM[1]) : null,
        criadaEm: dataIso(campoDeObjetoLiteral(corpo, ["createdAt", "created", "criadaEm"])),
        expiraEm: dataIso(campoDeObjetoLiteral(corpo, ["expiresAt", "expires", "expiraEm"])),
        dependeDe: [],
        conflitaCom: [],
        fonte: `${arquivo}:${n}`,
      });
    }

    const registrarUso = (chave: string): void => {
      const canonica = canonizar(chave);
      if (!canonica) return;
      chavesNaLinha.push(canonica);
      let forcado: UsoFlag["forcado"] = null;
      if (/\|\|\s*true\b/.test(linha) || /\btrue\s*\|\|/.test(linha)) forcado = "ligado";
      if (/&&\s*false\b/.test(linha) || /\bfalse\s*&&/.test(linha)) forcado = "desligado";
      usos.push({ chave, canonica, arquivo, linha: n, trecho, forcado, juntoCom: [] });
    };

    // Remove os registros da linha p/ não contar defineFlag como uso.
    const semRegistro = linha.replace(RE_REGISTRO, "");
    for (const m of semRegistro.matchAll(RE_USO_FUNCAO)) registrarUso(m[1]);
    for (const m of semRegistro.matchAll(RE_USO_INDICE)) registrarUso(m[1]);
    for (const m of semRegistro.matchAll(RE_USO_MEMBRO)) {
      if (!METODOS.has(m[1])) registrarUso(m[1]);
    }
    for (const m of semRegistro.matchAll(RE_USO_ENV)) registrarUso(m[1].toLowerCase());
    // flag("x") também casa RE_USO_FUNCAO; defineFlag já saiu acima.

    if (chavesNaLinha.length > 1 && /(&&|\|\|)/.test(linha)) {
      for (const u of usos) {
        if (u.linha === n && u.arquivo === arquivo) {
          u.juntoCom = [...new Set(chavesNaLinha.filter((c) => c !== u.canonica))];
        }
      }
    }
  });

  return { definicoes, usos };
}

function listarArquivos(raiz: string): string[] {
  const saida: string[] = [];
  const andar = (dir: string): void => {
    let entradas;
    try { entradas = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    entradas.sort((a, b) => a.name.localeCompare(b.name));
    for (const e of entradas) {
      if (e.isDirectory()) {
        if (!PASTAS_IGNORADAS.has(e.name) && !e.name.startsWith(".")) andar(join(dir, e.name));
      } else if (e.isFile() && EXT_TEXTO.has(extname(e.name).toLowerCase())) {
        saida.push(join(dir, e.name));
      }
    }
  };
  andar(raiz);
  return saida;
}

function diasEntre(de: string, ate: string): number | null {
  const a = Date.parse(`${de}T00:00:00Z`);
  const b = Date.parse(`${ate}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

// Pesos abertos: saúde = 100 − round(0,65 × Σ pesos); risco da chave = min(100, 3 × Σ pesos dela).
const PESO: Record<Severidade, number> = { critica: 10, alta: 6, media: 3, baixa: 1 };

export function auditar(
  definicoesBrutas: DefinicaoFlag[],
  usos: UsoFlag[],
  meta: { pasta: string; hoje: string; arquivosLidos: number; arquivosDefinicao: string[] },
): ResultadoScan {
  // Deduplica definições: a primeira fonte (ordenada) vence; duplicata vira achado.
  const defs = new Map<string, DefinicaoFlag>();
  const achados: Achado[] = [];
  for (const d of [...definicoesBrutas].sort((a, b) => a.fonte.localeCompare(b.fonte))) {
    if (defs.has(d.canonica)) {
      achados.push({
        tipo: "definicao-duplicada", severidade: "media", chave: d.chave,
        detalhe: `Definida de novo em ${d.fonte}; vale a primeira (${defs.get(d.canonica)?.fonte}).`,
      });
    } else defs.set(d.canonica, d);
  }

  const usosPorChave = new Map<string, UsoFlag[]>();
  for (const u of usos) {
    const lista = usosPorChave.get(u.canonica) ?? [];
    lista.push(u);
    usosPorChave.set(u.canonica, lista);
  }

  const canonicas = new Set<string>([...defs.keys(), ...usosPorChave.keys()]);
  const flags: FlagAuditada[] = [];

  for (const canonica of [...canonicas].sort()) {
    const def = defs.get(canonica);
    const listaUsos = usosPorChave.get(canonica) ?? [];
    const problemas: string[] = [];
    const idade = def?.criadaEm ? diasEntre(def.criadaEm, meta.hoje) : null;

    let sempre: FlagAuditada["sempre"] = null;
    if (def) {
      if (def.padrao === true && (def.rollout === null || def.rollout >= 100)) sempre = "ligada";
      if (def.padrao === false && (def.rollout === null || def.rollout <= 0)) sempre = "desligada";
    }
    if (listaUsos.length > 0 && listaUsos.every((u) => u.forcado === "ligado")) sempre = "ligada";
    if (listaUsos.length > 0 && listaUsos.every((u) => u.forcado === "desligado")) sempre = "desligada";

    const estado: FlagAuditada["estado"] = !def ? "fantasma" : listaUsos.length === 0 ? "morta" : "viva";
    const add = (tipo: string, sev: Severidade, detalhe: string): void => {
      problemas.push(tipo);
      achados.push({ tipo, severidade: sev, chave: def?.chave ?? listaUsos[0]?.chave ?? canonica, detalhe });
    };

    if (estado === "fantasma") {
      add("uso-sem-definicao", "critica",
        `Usada ${listaUsos.length}× (${listaUsos.map((u) => `${u.arquivo}:${u.linha}`).join(", ")}) sem definição em nenhum arquivo de flags.`);
    }
    if (estado === "morta") {
      add("flag-morta", "alta", `Definida em ${def?.fonte} e nunca usada: código de caminho morto esperando limpeza.`);
    }
    if (def && !def.dono) add("sem-dono", "media", "Sem owner/dono: ninguém sabe quem pode desligar ou remover.");
    if (def && !def.descricao) add("sem-descricao", "baixa", "Sem descrição: o motivo da chave se perdeu.");
    if (idade !== null && idade > LIMITE_ANTIGA_DIAS) {
      add("flag-antiga", idade > 365 ? "alta" : "media",
        `Criada em ${def?.criadaEm}, ${idade} dias atrás (limite ${LIMITE_ANTIGA_DIAS}). Flag velha vira comportamento permanente disfarçado.`);
    }
    if (def?.expiraEm && def.expiraEm < meta.hoje) {
      add("flag-vencida", "alta", `Expirou em ${def.expiraEm} e continua ${estado === "morta" ? "definida" : "em uso"}.`);
    }
    if (sempre === "ligada" && estado === "viva") {
      add("sempre-ligada", "media", "Sempre ligada (padrão/rollout ou `|| true` no código): o ramo desligado nunca roda — remova a chave e o ramo.");
    }
    if (sempre === "desligada" && estado === "viva") {
      add("sempre-desligada", "media", "Sempre desligada (padrão/rollout ou `&& false` no código): o ramo ligado é código morto.");
    }
    // Combinações arriscadas
    if (def) {
      for (const dep of def.dependeDe) {
        const alvo = defs.get(dep);
        if (!alvo) add("combinacao-arriscada", "critica", `Depende de "${dep}", que não está definida.`);
        else if ((usosPorChave.get(dep) ?? []).length === 0) {
          add("combinacao-arriscada", "alta", `Depende de "${dep}", que está morta (definida sem uso).`);
        } else if (alvo.padrao === false && (alvo.rollout === null || alvo.rollout <= 0)) {
          add("combinacao-arriscada", "alta", `Depende de "${dep}", que está sempre desligada: esta chave nunca liga de verdade.`);
        }
      }
      for (const outra of def.conflitaCom) {
        const alvo = defs.get(outra);
        if (alvo && def.padrao === true && alvo.padrao === true && canonica < outra) {
          add("combinacao-arriscada", "alta", `Conflita com "${outra}" e as duas estão ligadas por padrão ao mesmo tempo.`);
        }
      }
    }
    for (const u of listaUsos) {
      for (const outra of u.juntoCom) {
        if (canonica < outra && (!defs.has(outra) || (usosPorChave.get(outra) ?? []).length === 0)) {
          add("combinacao-arriscada", "media",
            `Combinada com "${outra}" na mesma condição (${u.arquivo}:${u.linha}), mas "${outra}" ${defs.has(outra) ? "está morta" : "não tem definição"}.`);
        }
      }
    }

    const risco = Math.min(100, achados
      .filter((a) => canonizar(a.chave) === canonica)
      .reduce((s, a) => s + PESO[a.severidade] * 3, 0));

    flags.push({
      chave: def?.chave ?? listaUsos[0]?.chave ?? canonica,
      canonica,
      definida: Boolean(def),
      dono: def?.dono ?? "",
      descricao: def?.descricao ?? "",
      padrao: def?.padrao ?? null,
      rollout: def?.rollout ?? null,
      criadaEm: def?.criadaEm ?? "",
      expiraEm: def?.expiraEm ?? "",
      idadeDias: idade,
      usos: listaUsos.length,
      arquivosDeUso: [...new Set(listaUsos.map((u) => u.arquivo))].sort(),
      estado,
      sempre,
      dependeDe: def?.dependeDe ?? [],
      conflitaCom: def?.conflitaCom ?? [],
      fonte: def?.fonte ?? "",
      problemas,
      risco,
    });
  }

  // Ciclos de dependência
  const visitando = new Set<string>();
  const visitado = new Set<string>();
  const dfs = (c: string, caminho: string[]): void => {
    if (visitando.has(c)) {
      const ciclo = [...caminho.slice(caminho.indexOf(c)), c].join(" → ");
      achados.push({ tipo: "combinacao-arriscada", severidade: "critica", chave: c, detalhe: `Ciclo de dependência: ${ciclo}.` });
      const f = flags.find((x) => x.canonica === c);
      if (f && !f.problemas.includes("combinacao-arriscada")) f.problemas.push("combinacao-arriscada");
      return;
    }
    if (visitado.has(c)) return;
    visitando.add(c);
    for (const dep of defs.get(c)?.dependeDe ?? []) if (defs.has(dep)) dfs(dep, [...caminho, c]);
    visitando.delete(c);
    visitado.add(c);
  };
  for (const c of [...defs.keys()].sort()) dfs(c, []);

  const ordemSev: Record<Severidade, number> = { critica: 0, alta: 1, media: 2, baixa: 3 };
  achados.sort((a, b) =>
    ordemSev[a.severidade] - ordemSev[b.severidade] ||
    a.chave.localeCompare(b.chave) || a.tipo.localeCompare(b.tipo));
  flags.sort((a, b) => b.risco - a.risco || a.canonica.localeCompare(b.canonica));

  const contar = (tipo: string): number => achados.filter((a) => a.tipo === tipo).length;
  const penalidade = achados.reduce((s, a) => s + PESO[a.severidade], 0);
  return {
    servico: "ara415",
    pasta: meta.pasta,
    hoje: meta.hoje,
    arquivosLidos: meta.arquivosLidos,
    arquivosDefinicao: meta.arquivosDefinicao,
    resumo: {
      definidas: defs.size,
      usadas: flags.filter((f) => f.definida && f.usos > 0).length,
      mortas: flags.filter((f) => f.estado === "morta").length,
      fantasmas: flags.filter((f) => f.estado === "fantasma").length,
      semDono: contar("sem-dono"),
      semDescricao: contar("sem-descricao"),
      antigas: contar("flag-antiga"),
      vencidas: contar("flag-vencida"),
      sempreLigadas: contar("sempre-ligada"),
      sempreDesligadas: contar("sempre-desligada"),
      combinacoesArriscadas: contar("combinacao-arriscada"),
      totalUsos: usos.length,
      saude: Math.max(0, 100 - Math.round(penalidade * 0.65)),
    },
    flags,
    achados,
  };
}

export function scanPasta(raiz: string, rotulo?: string, hoje?: string): ResultadoScan {
  const arquivos = listarArquivos(raiz);
  const definicoes: DefinicaoFlag[] = [];
  const usos: UsoFlag[] = [];
  const arquivosDefinicao: string[] = [];
  let lidos = 0;

  for (const caminho of arquivos) {
    let conteudo: string;
    try {
      if (statSync(caminho).size > TAMANHO_MAX) continue;
      conteudo = readFileSync(caminho, "utf8");
    } catch { continue; }
    if (conteudo.includes("\0")) continue;
    lidos += 1;
    const rel = relative(raiz, caminho).split(sep).join("/");
    const ext = extname(caminho).toLowerCase();

    if (ext === ".json") {
      try {
        const defs = definicoesDeJson(JSON.parse(conteudo) as unknown, rel);
        if (defs.length > 0) { definicoes.push(...defs); arquivosDefinicao.push(rel); }
      } catch { /* JSON inválido: ignora, não é papel do auditor quebrar */ }
    } else if (ext === ".yaml" || ext === ".yml") {
      const defs = definicoesDeYaml(conteudo, rel);
      if (defs.length > 0) { definicoes.push(...defs); arquivosDefinicao.push(rel); }
    } else if (EXT_CODIGO.has(ext)) {
      const r = analisarCodigo(conteudo, rel);
      if (r.definicoes.length > 0) arquivosDefinicao.push(rel);
      definicoes.push(...r.definicoes);
      usos.push(...r.usos);
    }
  }

  return auditar(definicoes, usos, {
    pasta: rotulo ?? raiz,
    hoje: hoje ?? new Date().toISOString().slice(0, 10),
    arquivosLidos: lidos,
    arquivosDefinicao: [...new Set(arquivosDefinicao)].sort(),
  });
}
