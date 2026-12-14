// Servidor local do ARA 415 — só 127.0.0.1, só GET/HEAD, JSON com
// 200/400/404/405. Nada sai da máquina; nenhum código analisado roda.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { existsSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { HOJE_DEMO, scanPasta } from "./core.ts";
import type { ResultadoScan } from "./core.ts";
import { paginaHtml } from "./html.ts";

export const PORTA_PADRAO = 4150;
export const HOST_PADRAO = "127.0.0.1";

const RAIZ_PROJETO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PASTA_EXEMPLO = join(RAIZ_PROJETO, "examples", "quadro");

export function scanExemplo(): ResultadoScan {
  // Data de referência fixa: o exemplo embutido é determinístico.
  return scanPasta(PASTA_EXEMPLO, "examples/quadro (exemplo embutido)", HOJE_DEMO);
}

function responderJson(res: ServerResponse, status: number, corpo: unknown, head: boolean): void {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(texto),
    "Cache-Control": "no-store",
  });
  res.end(head ? undefined : texto);
}

function responderTexto(res: ServerResponse, status: number, corpo: string, tipo: string, head: boolean): void {
  res.writeHead(status, {
    "Content-Type": tipo,
    "Content-Length": Buffer.byteLength(corpo),
    "Cache-Control": "no-store",
  });
  res.end(head ? undefined : corpo);
}

export function criarServidor(): Server {
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    const metodo = req.method ?? "GET";
    const head = metodo === "HEAD";
    if (metodo !== "GET" && !head) {
      res.setHeader("Allow", "GET, HEAD");
      responderJson(res, 405, { erro: "Método não permitido. Use GET." }, false);
      return;
    }
    let url: URL;
    try {
      url = new URL(req.url ?? "/", "http://127.0.0.1");
    } catch {
      responderJson(res, 400, { erro: "URL inválida." }, head);
      return;
    }
    const rota = url.pathname;

    if (rota === "/" || rota === "/index.html") {
      responderTexto(res, 200, paginaHtml(), "text/html; charset=utf-8", head);
      return;
    }
    if (rota === "/api/health") {
      responderJson(res, 200, { ok: true, servico: "ara415", porta: PORTA_PADRAO }, head);
      return;
    }
    if (rota === "/api/demo") {
      responderJson(res, 200, scanExemplo(), head);
      return;
    }
    if (rota === "/api/scan") {
      const pasta = url.searchParams.get("path");
      if (!pasta || pasta.trim() === "") {
        responderJson(res, 400, { erro: "Informe ?path=<pasta> para auditar." }, head);
        return;
      }
      const hoje = url.searchParams.get("hoje") ?? undefined;
      if (hoje !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(hoje)) {
        responderJson(res, 400, { erro: "Parâmetro hoje deve ser yyyy-mm-dd." }, head);
        return;
      }
      const absoluta = resolve(pasta);
      if (!existsSync(absoluta)) {
        responderJson(res, 400, { erro: `Pasta não encontrada: ${pasta}` }, head);
        return;
      }
      let ehPasta = false;
      try { ehPasta = statSync(absoluta).isDirectory(); } catch { ehPasta = false; }
      if (!ehPasta) {
        responderJson(res, 400, { erro: `Não é uma pasta: ${pasta}` }, head);
        return;
      }
      responderJson(res, 200, scanPasta(absoluta, undefined, hoje), head);
      return;
    }
    responderJson(res, 404, { erro: `Rota não encontrada: ${rota}` }, head);
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, HOST_PADRAO, () => {
    console.log(`ARA 415 Interruptor em http://${HOST_PADRAO}:${porta}/ (Ctrl+C para desligar)`);
  });
  return servidor;
}
