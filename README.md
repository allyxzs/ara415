<div align="center">
  <img src="assets/demo.gif" alt="ARA 415 Interruptor: quadro elétrico industrial de chapa metálica parafusada, disjuntores de alavanca com etiquetas Dymo alternando um a um, lâmpadas piloto âmbar e vermelhas, medidor analógico de saúde subindo e fios coloridos na canaleta" width="820" />
</div>

<div align="center">
  <img src="assets/logo.svg" alt="ARA 415 Interruptor" width="620" />
  <br /><br />
  <strong>Nenhuma chave esquecida no quadro.</strong>
  <p>Auditor local de feature flags: cruza as definições com os usos no repositório e aponta o que está morto, fantasma, sem dono, velho, vencido, sempre ligado ou ligado em combinação arriscada.</p>
</div>

---

## O que é o Interruptor?

**ARA 415 — Interruptor** é um agente local e privado da família 4xx. Feature flag nasce para ser temporária, mas na prática vira fiação esquecida atrás da chapa: ninguém sabe quem é o dono, o ramo desligado nunca roda, a chave de 2024 continua lá e o código consulta uma flag que nem existe mais na definição. O Interruptor abre o quadro: lê as **definições** (JSON, YAML simples e registro no código) e os **usos** no repositório, casa os dois lados e desenha o resultado como um **quadro elétrico industrial** — chapa metálica parafusada nos quatro cantos, trilho DIN com um disjuntor de alavanca por flag, etiqueta Dymo em relevo com o nome da chave, lâmpada piloto verde/âmbar/vermelha conforme o estado, medidor analógico de saúde, sinaleira de resumo, etiquetas de manutenção penduradas com cada achado e fios coloridos descendo para a canaleta. As alavancas são **interativas**: clique para simular ligar/desligar e ver a lâmpada responder — nada é gravado no seu projeto.

Ele não executa o código analisado, não chama serviço de flags nenhum e não usa rede. É uma auditoria *estática e local* do seu repositório, do jeito que um eletricista confere o quadro antes de mexer nos fios.

<div align="center">
  <img src="assets/print.png" alt="O quadro do exemplo embutido: seis disjuntores em destaque — novo-checkout antiga, relatorio-legado morta, chat-ao-vivo fantasma — medidor de saúde em 34 de 100 e lâmpadas piloto de mortas, fantasmas, sem dono e combinações" width="820" />
</div>

| O quadro mostra | Como |
| :--- | :--- |
| **Flags mortas** | Definidas e nunca usadas: caminho morto esperando limpeza |
| **Fantasmas** | Usadas no código sem definição em nenhum arquivo de flags |
| **Sem dono / sem descrição** | `owner`/`dono` e `description`/`descricao` ausentes ou vazios |
| **Idade e vencimento** | Dias desde `createdAt` (antiga = mais de 180 dias) e `expiresAt` já passado |
| **Sempre ligadas/desligadas** | Padrão + rollout 100/0, ou força bruta no código: `\|\| true`, `&& false` |
| **Combinações arriscadas** | Depende de flag morta/ausente/sempre desligada, conflito com os dois lados ligados, ciclo de dependência, combinação na mesma condição com flag morta ou fantasma |
| **Saúde do quadro** | Fórmula aberta: `100 − round(0,65 × Σ pesos)`, pesos crítica 10, alta 6, média 3, baixa 1 |

## Como rodar

Requisito: **Node 22 ou mais novo** (CI em Node 22; desenvolvido e testado também em Node 24). Zero dependências, sem `npm install`, sem build: o código é TypeScript de tipos apagáveis (*erasable syntax* — só anotações e interfaces), que o Node remove ao executar (`--experimental-strip-types` no 22, nativo no 24; o lançador detecta sozinho). Não há `dist/` nem `node_modules/`.

```bash
# auditoria determinística do exemplo embutido
./bin/ara415 demo

# audita a sua pasta
./bin/ara415 scan /caminho/do/projeto
./bin/ara415 scan /caminho/do/projeto --json

# quadro elétrico web, só nesta máquina
./bin/ara415 serve            # http://127.0.0.1:4150/

# regenera assets/grafico.svg a partir do exemplo
./bin/ara415 grafico

# ajuda
./bin/ara415 help
```

Também funciona com `make demo`, `make serve`, `make test`, `make grafico` e `make scan PASTA=/caminho/do/projeto`.

## O que ele lê

**Definições** (campos em inglês ou português):

- **JSON** — lista sob `flags`/`features`/`toggles`, ou mapa direto `{ "nova-busca": { "owner": "ana", "default": false, "rollout": 25 } }`. Campos: `key`/`name`, `owner`/`dono`, `description`/`descricao`, `default`/`enabled`, `rollout`, `createdAt`, `expiresAt`, `dependsOn`, `conflictsWith`.
- **YAML simples** — lista ou mapa sob `flags:` com os mesmos campos (subconjunto sem âncoras nem multilinha).
- **Código** — `defineFlag("pix", { owner: "ana", description: "Pix", default: true, rollout: 20 })` e parentes (`registerFlag`, `criarFlag`, `registrarFlag`, `defineFeature`).

**Usos** em `.ts/.tsx/.js/.jsx/.py/.go/.rb/.java/.php/.cs/.rs/.kt/.swift/.vue/.svelte`: `isEnabled("…")`, `flags.isEnabled('…')`, `feature("…")`, `getFlag("…")`, `flags.nomeDaFlag`, `flags["nome-da-flag"]` e variáveis de ambiente `FEATURE_NOME`/`FF_NOME`. Os nomes são normalizados (`novoCheckout` = `novo_checkout` = `novo-checkout`) antes de casar definição com uso. Pastas `node_modules`, `dist`, `.git` e afins ficam fora; arquivos acima de 512 KB também.

## O exemplo embutido, com números reais

A pasta `examples/quadro/` traz uma lojinha com dez flags definidas (oito em `config/flags.json`, duas em `config/extras.yaml`), duas mortas, dois fantasmas e um ciclo de dependência de propósito. A data de referência do exemplo é fixa (**2026-12-14**) para a saída ser determinística. Saída real de `./bin/ara415 demo`:

```text
⚡ ARA 415 — Interruptor · examples/quadro (exemplo embutido)
Referência: 2026-12-14 · 6 arquivos lidos · definições em: config/extras.yaml, config/flags.json

Saúde do quadro: 34/100
Definidas 10 · usadas 8 · mortas 2 · fantasmas 2 · usos 12
Sem dono 3 · sem descrição 2 · antigas 4 · vencidas 1
Sempre ligadas 4 · sempre desligadas 0 · combinações arriscadas 3

🟠 exportacao-pdf — viva, 1 uso(s), dono —, 218 dias, risco 54
   etiquetas: sem-dono, flag-antiga, flag-vencida, combinacao-arriscada
🔴 relatorio-legado — morta, 0 uso(s), dono —, 1018 dias, risco 48
   etiquetas: flag-morta, sem-dono, sem-descricao, flag-antiga
🔴 sincronizacao-offline — morta, 0 uso(s), dono —, 257 dias, risco 36
   etiquetas: flag-morta, sem-dono, flag-antiga
🔴 chat-ao-vivo — fantasma, 1 uso(s), dono —, idade ?, risco 30
   etiquetas: uso-sem-definicao
🔴 recomendacao-ia — fantasma, 1 uso(s), dono —, idade ?, risco 30
   etiquetas: uso-sem-definicao
🟠 cupom-relampago — viva, 1 uso(s), dono leo, 13 dias, risco 27
   etiquetas: sempre-ligada, combinacao-arriscada
🟠 novo-checkout — viva, 3 uso(s), dono marina, 703 dias, risco 27
   etiquetas: flag-antiga, sempre-ligada
🟠 desconto-fixo — viva, 1 uso(s), dono leo, 177 dias, risco 12
   etiquetas: sem-descricao, sempre-ligada
🟠 modo-escuro — viva, 1 uso(s), dono ana, 13 dias, risco 9
   etiquetas: sempre-ligada
🟢 beta-dashboard — viva, 1 uso(s), dono ana, 24 dias, risco 0
🟢 busca-v2 — viva, 1 uso(s), dono rafael, 42 dias, risco 0
🟢 pagamento-pix — viva, 1 uso(s), dono marina, 121 dias, risco 0

Etiquetas de manutenção:
  [critica] chat-ao-vivo · uso-sem-definicao: Usada 1× (src/loja.ts:15) sem definição em nenhum arquivo de flags.
  [critica] cupom-relampago · combinacao-arriscada: Ciclo de dependência: cupom-relampago → desconto-fixo → cupom-relampago.
  [critica] recomendacao-ia · uso-sem-definicao: Usada 1× (src/relatorio.ts:5) sem definição em nenhum arquivo de flags.
  [alta] cupom-relampago · combinacao-arriscada: Conflita com "desconto-fixo" e as duas estão ligadas por padrão ao mesmo tempo.
  [alta] exportacao-pdf · combinacao-arriscada: Depende de "relatorio-legado", que está morta (definida sem uso).
  [alta] exportacao-pdf · flag-vencida: Expirou em 2026-10-01 e continua em uso.
  [alta] novo-checkout · flag-antiga: Criada em 2025-01-10, 703 dias atrás (limite 180). Flag velha vira comportamento permanente disfarçado.
  [alta] relatorio-legado · flag-antiga: Criada em 2024-03-01, 1018 dias atrás (limite 180). Flag velha vira comportamento permanente disfarçado.
  [alta] relatorio-legado · flag-morta: Definida em config/flags.json e nunca usada: código de caminho morto esperando limpeza.
  [alta] sincronizacao-offline · flag-morta: Definida em config/extras.yaml e nunca usada: código de caminho morto esperando limpeza.
  [media] cupom-relampago · sempre-ligada: Sempre ligada (padrão/rollout ou `|| true` no código): o ramo desligado nunca roda — remova a chave e o ramo.
  [media] desconto-fixo · sempre-ligada: Sempre ligada (padrão/rollout ou `|| true` no código): o ramo desligado nunca roda — remova a chave e o ramo.
  [media] exportacao-pdf · flag-antiga: Criada em 2026-05-10, 218 dias atrás (limite 180). Flag velha vira comportamento permanente disfarçado.
  [media] exportacao-pdf · sem-dono: Sem owner/dono: ninguém sabe quem pode desligar ou remover.
  [media] modo-escuro · sempre-ligada: Sempre ligada (padrão/rollout ou `|| true` no código): o ramo desligado nunca roda — remova a chave e o ramo.
  [media] novo-checkout · sempre-ligada: Sempre ligada (padrão/rollout ou `|| true` no código): o ramo desligado nunca roda — remova a chave e o ramo.
  [media] relatorio-legado · sem-dono: Sem owner/dono: ninguém sabe quem pode desligar ou remover.
  [media] sincronizacao-offline · flag-antiga: Criada em 2026-04-01, 257 dias atrás (limite 180). Flag velha vira comportamento permanente disfarçado.
  [media] sincronizacao-offline · sem-dono: Sem owner/dono: ninguém sabe quem pode desligar ou remover.
  [baixa] desconto-fixo · sem-descricao: Sem descrição: o motivo da chave se perdeu.
  [baixa] relatorio-legado · sem-descricao: Sem descrição: o motivo da chave se perdeu.
```

Valores-âncora: **saúde 34/100** · 10 definidas, 8 usadas, **2 mortas** (`relatorio-legado`, `sincronizacao-offline`), **2 fantasmas** (`chat-ao-vivo`, `recomendacao-ia`), 12 usos · 3 sem dono, 2 sem descrição, 4 antigas, 1 vencida, 4 sempre ligadas, **3 combinações arriscadas** (conflito `cupom-relampago` × `desconto-fixo`, ciclo entre as duas e `exportacao-pdf` dependendo da morta `relatorio-legado`) · `novo-checkout` com 3 usos e 703 dias · maior risco: `exportacao-pdf`, 54.

<div align="center">
  <img src="assets/grafico.svg" alt="Esquema do quadro gerado pelo código: doze disjuntores com alavancas, lâmpadas e fios coloridos convergindo para a canaleta" width="820" />
</div>

## API local

O `serve` escuta **só em `127.0.0.1:4150`**, só aceita `GET`/`HEAD` e responde JSON:

| Rota | Resposta |
| :--- | :--- |
| `GET /` | o quadro elétrico interativo |
| `GET /api/health` | `{ "ok": true, "servico": "ara415", "porta": 4150 }` |
| `GET /api/demo` | auditoria do exemplo embutido |
| `GET /api/scan?path=<pasta>` | auditoria da pasta (aceita `&hoje=yyyy-mm-dd` opcional) |
| sem `path`, pasta inexistente ou `hoje` inválido | `400` com `{ "erro": "…" }` |
| rota desconhecida | `404` |
| método diferente de GET/HEAD | `405` com `Allow: GET, HEAD` |

## Privacidade

100% local: nenhuma requisição sai da máquina, nenhum código analisado é executado, nada é gravado na pasta auditada. O servidor web escuta apenas em `127.0.0.1` e as alavancas da interface são só simulação no navegador.

## Limitações

- Auditoria **estática por padrões de texto**: chaves montadas dinamicamente (`isEnabled("busca-" + versao)`), flags vindas de serviço remoto sem definição no repositório e usos via constantes importadas de outro módulo podem escapar ou virar fantasma.
- YAML é um **subconjunto simples** (lista/mapa sob `flags:`, campos escalares e listas `[a, b]`); âncoras, multilinha e estruturas aninhadas profundas não são interpretadas.
- "Sempre ligada/desligada" é inferido do padrão/rollout declarado e de `|| true`/`&& false` na linha do uso — não avalia condições compostas nem segmentação por usuário.
- Idade usa a data declarada na definição; sem `createdAt`, a idade fica desconhecida (não usa histórico do Git).
- Não edita nem remove flags: ele aponta as etiquetas; quem desliga o disjuntor é você.

## Testes

```bash
node --experimental-strip-types --test "tests/*.test.ts"   # ou: make test
```

20 testes cobrindo normalização de nomes, parsers JSON/YAML, usos e registro no código, regras de auditoria, ciclo de dependência, valores-âncora do exemplo, `grafico.svg` byte a byte e a API (200/400/404/405, HEAD, porta/host). O CI (`.github/workflows/ci.yml`, Ubuntu 24.04 + Node 22) roda testes, demo e a conferência do gráfico.

## Licença

MIT © 2026 allyxzs. Veja [LICENSE](LICENSE).
