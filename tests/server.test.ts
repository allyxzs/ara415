import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { criarServidor, HOST_PADRAO, PORTA_PADRAO } from "../src/server.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let servidor: Server;
let base = "";

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((ok) => servidor.listen(0, "127.0.0.1", ok));
  const endereco = servidor.address();
  assert.ok(endereco && typeof endereco === "object");
  base = `http://127.0.0.1:${endereco.port}`;
});

after(async () => {
  await new Promise<void>((ok) => servidor.close(() => ok()));
});

test("constantes: porta 4150 só em 127.0.0.1", () => {
  assert.equal(PORTA_PADRAO, 4150);
  assert.equal(HOST_PADRAO, "127.0.0.1");
});

test("GET / serve o quadro elétrico", async () => {
  const resp = await fetch(`${base}/`);
  assert.equal(resp.status, 200);
  const html = await resp.text();
  assert.ok(html.includes("INTERRUPTOR"));
  assert.ok(html.includes("Nenhuma chave esquecida no quadro"));
  assert.ok(html.includes("alavanca"));
  assert.ok(!html.includes("https://cdn"));
});

test("GET /api/health 200", async () => {
  const resp = await fetch(`${base}/api/health`);
  assert.equal(resp.status, 200);
  assert.deepEqual(await resp.json(), { ok: true, servico: "ara415", porta: 4150 });
});

test("GET /api/demo 200 com valores-âncora", async () => {
  const resp = await fetch(`${base}/api/demo`);
  assert.equal(resp.status, 200);
  const dados = await resp.json() as { resumo: { saude: number; definidas: number; mortas: number; fantasmas: number } };
  assert.equal(dados.resumo.saude, 34);
  assert.equal(dados.resumo.definidas, 10);
  assert.equal(dados.resumo.mortas, 2);
  assert.equal(dados.resumo.fantasmas, 2);
});

test("GET /api/scan da pasta do exemplo 200", async () => {
  const resp = await fetch(`${base}/api/scan?path=${encodeURIComponent(resolve(RAIZ, "examples/quadro"))}&hoje=2026-12-14`);
  assert.equal(resp.status, 200);
  const dados = await resp.json() as { resumo: { totalUsos: number } };
  assert.equal(dados.resumo.totalUsos, 12);
});

test("GET /api/scan sem path 400; pasta inexistente 400; hoje inválido 400", async () => {
  assert.equal((await fetch(`${base}/api/scan`)).status, 400);
  assert.equal((await fetch(`${base}/api/scan?path=/nao/existe/ara415`)).status, 400);
  assert.equal((await fetch(`${base}/api/scan?path=${encodeURIComponent(RAIZ)}&hoje=ontem`)).status, 400);
});

test("rota desconhecida 404 e método errado 405", async () => {
  assert.equal((await fetch(`${base}/api/nada`)).status, 404);
  const resp = await fetch(`${base}/api/demo`, { method: "POST" });
  assert.equal(resp.status, 405);
  assert.equal(resp.headers.get("allow"), "GET, HEAD");
});

test("HEAD / 200 sem corpo", async () => {
  const resp = await fetch(`${base}/`, { method: "HEAD" });
  assert.equal(resp.status, 200);
  assert.equal(await resp.text(), "");
});
