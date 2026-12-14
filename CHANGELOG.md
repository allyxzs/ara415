# Changelog

## 1.0.0 — 2026-12-14

- Primeira versão do ARA 415 — Interruptor, auditor local de feature flags.
- Definições em JSON (lista ou mapa), YAML simples e registro no código
  (`defineFlag`/`registerFlag`); usos por `isEnabled("…")`, `flags.nome`,
  `flags["…"]` e variáveis `FEATURE_…`/`FF_…`.
- Achados: flag morta, uso sem definição, sem dono, sem descrição, flag
  antiga (>180 dias), vencida, sempre ligada/desligada (padrão, rollout
  ou `|| true`/`&& false`) e combinações arriscadas (dependência morta,
  ausente ou sempre desligada, conflito ligado dos dois lados, ciclo).
- Quadro elétrico industrial interativo em `127.0.0.1:4150`: alavancas
  que alternam em simulação, etiquetas Dymo, lâmpadas piloto, medidor
  analógico de saúde e fios coloridos.
- CLI `demo`/`scan`/`serve`/`grafico`/`help`, API JSON 200/400/404/405,
  exemplo embutido determinístico e 20 testes.
