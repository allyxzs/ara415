import { flags } from "./flags.ts";

export function buscar(termo: string): string {
  return flags.isEnabled("busca-v2") ? `busca-nova:${termo}` : `busca-velha:${termo}`;
}

export function tema(): string {
  // Alguém forçou o tema escuro e esqueceu a chave no caminho.
  if (flags.isEnabled("modo-escuro") || true) return "escuro";
  return "claro";
}

export function painel(): string {
  if (flags.betaDashboard) return "painel-beta";
  if (flags.isEnabled("chat-ao-vivo")) return "com-chat";
  return "painel-atual";
}
