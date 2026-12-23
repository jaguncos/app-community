## Ponto de entrada

- A documentação funcional e de regras do `app-community` vive em `https://github.com/ControleOnline/app-community/wiki`.
- Cada submódulo deve documentar os detalhes na wiki do próprio repositório.
- Regras transversais de qualidade, modularizacao e limites de componente vivem em `https://github.com/ControleOnline/agents-brain-community/blob/master/skills/shared/code-quality.md`.
- Você deve executar as tarefas sempre com o papel de developer: `https://github.com/ControleOnline/agents-brain-community/blob/master/agents/roles/developer/agent.md`.
- Quando houver detalhe especifico de implementacao, prefira comentar no codigo em ingles perto da regra.
- Este arquivo deve ficar curto e servir apenas como ponte para as fontes oficiais.
- Leia sempre a wiki canônica indicada em `docs/wiki.md` antes de iniciar qualquer trabalho.
- Sempre que for executar uma tarefa, você deve criar um branch à partir de master, com o nome task-{id} onde o ID é o número da tarefa no github.
- Caso não exista a tarefa, antes de executar qualquer coisa, crie a tarefa seguindo padrões definidos no `https://github.com/ControleOnline/agents-brain-community`.
- Ao entregar a tarefa, documente no github e siga as instruções do agents-brain-community sobre como fechar a tarefa.

## Documentação (navegação humana)

| Categoria | Destino |
| --- | --- |
| Wiki do app | https://github.com/ControleOnline/app-community/wiki |
| PushTrigger (deploys) | `docs/pushtrigger.md` |

### Qualidade e smoke tests

| Página | O que documenta |
| --- | --- |
| [Smoke Test Flows](https://github.com/ControleOnline/app-community/wiki/Smoke-Test-Flows) | Catálogo canônico de fluxos de negócio (`fluxo: <id>`), gate de evidência visual completa (prints por etapa) e regras de uso para QA/Developer |
| [Smoke helpers — device-configuracao](https://github.com/ControleOnline/app-community/wiki/Smoke-Helpers-Device-Configuracao) | Login ADMIN + DeviceConfig PDV/DISPLAY/PRINT + switchApp; `fluxo: device-configuracao`, flowchartIds [1] |
| [Flowchart 1 — Venda / produção E2E](https://github.com/ControleOnline/app-community/wiki/Flowchart-1-Venda-Producao-E2E-Smokes) | Programa de smokes E2E do flowchart admin id=1 (Venda/produção): jornadas, app_type (domínio), manifesto e filhas (#601) |

Espelho da skill: [agents-brain-community smoke-test-flows.md](https://github.com/ControleOnline/agents-brain-community/blob/master/agents/skills/shared/quality/smoke-test-flows.md).

### Ambiente de desenvolvimento e CI

| Página | O que documenta |
| --- | --- |
| [CI e runtime Node](https://github.com/ControleOnline/app-community/wiki/ci-node-runtime) | Node 20; Scrutinizer e workflows |
| [Production deploy gate](https://github.com/ControleOnline/app-community/wiki/production-deploy-gate) | Job 1.5 · Require staging checks (exact / ancestor / fallback) |
| [Staging web — domínio ADMIN](https://github.com/ControleOnline/app-community/wiki/staging-web-app-type-admin) | Homologação `staging.controleonline.com` publica via domínio admin; contrato deploy.yml domain-first + teste (#717) |

### Automações de documentação

| Página | O que documenta |
| --- | --- |
| [Technical Documenter workflow](docs/technical/github-actions/technical-documenter-workflow.md) | Abertura/preparo automático da trilha documental após push em `master`/`staging` |

Cópia versionada no Git:
- `docs/technical/github-actions/technical-documenter-workflow.md`
- `docs/technical/github-actions/production-deploy-gate.md`

Fonte canônica do papel: `https://github.com/ControleOnline/agents-brain-community/blob/master/agents/roles/technical-documenter/agent.md`
