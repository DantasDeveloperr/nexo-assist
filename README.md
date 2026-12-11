# Nexo Assist — O Agent do Service Desk

O **Nexo Assist** é uma aplicação de Service Desk de TI com um agente conversacional de IA. O objetivo é permitir que colaboradores consultem orientações da base de conhecimento, acompanhem e solicitem operações relacionadas a chamados, e recebam encaminhamento para atendimento humano quando necessário.

O projeto foi desenhado para um cenário corporativo de aproximadamente 2.000 funcionários, com foco em **tomada de decisão confiável, transparência das ações do agente, privacidade e clara separação entre a IA e o sistema de chamados**.

---

## 🚦 Status do Projeto

**Estágio atual:** Backend e Agente validados (Auditoria concluída com 258 testes passando). Front-end do Chat em desenvolvimento.

A base do sistema está construída e testada, incluindo autenticação, operações de chamados (CRUD), regras de SLA, prevenção de duplicidade, transferência para analista e a orquestração do agente de IA. O ambiente de desenvolvimento foi reproduzido do zero com sucesso.

---

## 🛠️ Stack Tecnológica (Realidade do Código)

- **Next.js 16 (App Router)** e **React** — Framework web e interface.
- **TypeScript 5 (Strict)** — Tipagem estática para segurança.
- **Tailwind CSS 4** — Estilização.
- **Google Gemini (`@google/genai`)** — Provedor do modelo de linguagem.
- **Prisma 7 + SQLite** — ORM e banco de dados relacional (ambiente de desenvolvimento).
- **Zod** — Validação de esquemas e dados.
- **bcryptjs / jose** — Hash de senhas e sessões seguras via JWT.
- **Vitest** — Testes automatizados.

---

## 🏛️ Arquitetura e Princípios

A arquitetura foi desenhada para separar responsabilidades e garantir que as regras de negócio não dependam exclusivamente da IA:

- **Separação de Camadas:** Interface (`src/app`), Agente/Casos de Uso (`src/server/application/agent`), Serviços de Domínio (`src/server/services`) e Persistência (`src/server/db` + `prisma/`).
- **Segredos no Servidor:** Chaves de API (Gemini) e credenciais nunca são expostas no browser.
- **Ações Validadas:** O agente não pode afirmar que um chamado foi criado sem que o serviço de chamados confirme a operação.
- **Confirmação Explícita:** Criação e atualização de chamados exigem a confirmação do funcionário.
- **Regras Determinísticas:** Prioridade, SLA, duplicidade e autorização são controlados pela aplicação, não pelo LLM.
- **Privacidade por Design:** Funcionários só acessam os próprios chamados (prevenção de IDOR).
- **Handoff Humano Controlado:** Quando a conversa entra em estado de "Aguardando analista", a IA pausa até ser liberada.
- **Transparência Observável:** Cada resposta do agente gera um `trace` (intenção, confiança, justificativa e resultado) que é salvo no banco e retornado à API, permitindo auditoria.

---

## 🚀 Como Rodar o Projeto

### Pré-requisitos
- **Node.js** (versão 22.x recomendada; o projeto foi testado com o Node 26 e o build do Next.js exige versão mínima 20.9).
- **npm** (ou outro gerenciador de pacotes).
- **Python** (necessário para compilar o `better-sqlite3` no Windows, caso o instalador do npm não encontre binários pré-compilados).

### Instalação

1. Clone o repositório:
   ```bash
   git clone https://github.com/DantasDeveloperr/nexo-assist.git
   cd nexo-assist

---

### Instale as dependências:

   bash
npm install

---


### Gere o Prisma Client e sincronize o banco:

   bash
npx prisma generate
npx prisma db push

---

### Rode o servidor de desenvolvimento:

  bash
npm run dev

Rode o servidor de desenvolvimento:
Acesse http://localhost:3000 no seu navegador.

---

## 🧪 Testes e Qualidade
O projeto conta com uma suíte robusta de testes automatizados que cobre as regras de negócio, operações de chamados, fronteiras de autorização, transições de estado da conversa e tratamento de erros.

Para rodar a suíte completa:

bash
npm test
Status atual: 25 arquivos de teste, 258 testes passando.

Para verificar a integridade do build de produção (TypeScript e otimização):

bash
npm run build
## 🗺️ O que foi feito vs. O que falta
Concluído (Testado)
☑ Configuração do ambiente Next.js, TypeScript Strict e Tailwind.
☑ Autenticação (login/logout com cookies e sessão JWT).
☑ Operações de chamados (CRUD, listagem).
☑ Classificação de solicitação (INC/REQ) e categorias.
☑ Regras de prioridade e cálculo de SLA.
☑ Prevenção de duplicidade e reabertura (até 7 dias).
☑ Orquestração do agente com Google Gemini.
☑ Estrutura de decisão transparente (tabela agentDecision).
☑ Base de conhecimento (mock com artigos de ajuda).
☑ Limite de mensagens por sessão (marcador de autoria).
☑ Testes unitários e de integração (258 testes).
Em andamento / Pendente
□ Interface do Chat do Funcionário (telas do protótipo).
□ Console do Analista (fila de transferências e assunção de atendimento).
□ Refinamento dos estados de UI (loading, erro, confirmação).
□ Deploy público (com proteção de chaves e rate limiting).
□ Documentação final de trade-offs e decisões de arquitetura.
## ⚖️ Trade-offs e Próximos Passos
Banco de Dados: O SQLite foi escolhido para agilizar o desenvolvimento e os testes locais. Para produção, a recomendação é migrar para PostgreSQL (compatível com o Prisma) para suportar concorrência e escala.

Autenticação: A implementação atual usa cookies de sessão e JWT. Para produção, seria necessário integrar com um provedor de identidade corporativo (SSO/Active Directory) e adicionar proteção CSRF explícita.

Observabilidade: Os logs e o trace das decisões do agente já são gravados. Em produção, seria ideal enviar esses dados para uma ferramenta de monitoramento (ex: Datadog, Sentry).

Deploy: A aplicação está pronta para deploy em plataformas como Vercel ou Railway. A configuração incluiria a definição de variáveis de ambiente seguras e limites de uso para evitar abusos de API.

## 📄 Documentação Adicional
O PRD original e as regras de negócio do desafio estão documentados em docs/.

Para detalhes sobre a arquitetura do agente, veja src/server/application/agent/.

## Desenvolvido por: Adriano Dantas
