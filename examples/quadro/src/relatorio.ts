import { flags } from "./flags.ts";

export function exportar(): string {
  if (flags.isEnabled("exportacao-pdf")) return "pdf";
  if (flags.isEnabled("recomendacao-ia")) return "recomendacoes";
  return "csv";
}

export function cabecalho(): string {
  return flags.isEnabled("novo-checkout") ? "loja-nova" : "loja";
}
