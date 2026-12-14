import { flags } from "./flags.ts";

export function telaCheckout(): string {
  if (flags.isEnabled("novo-checkout")) return "checkout-novo";
  return "checkout-antigo";
}

export function pagar(): string {
  if (flags.isEnabled("pagamento-pix") && flags.isEnabled("novo-checkout")) return "pix";
  if (flags.isEnabled("cupom-relampago") && flags.isEnabled("desconto-fixo")) return "dois-descontos";
  return "cartao";
}
