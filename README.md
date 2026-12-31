# Nexo Assist — O Agent do Service Desk

O **Nexo Assist** é uma aplicação de Service Desk de TI com um agente conversacional de IA. O objetivo é permitir que colaboradores consultem orientações da base de conhecimento, acompanhem e solicitem operações relacionadas a chamados, e recebam encaminhamento para atendimento humano quando necessário.

O projeto foi desenhado para um cenário corporativo de aproximadamente 2.000 funcionários, com foco em **tomada de decisão confiável, transparência das ações do agente, privacidade e clara separação entre a IA e o sistema de chamados**.

---

## 🚦 Status do Projeto

**Estágio atual:** ✅ **Todas as entregas concluídas** — backend, agente, interface do funcionário, console do analista, tela de perfil e suíte de testes validada.

| Entrega | Conteúdo | Status |
|---|---|---|
| 1 | Refatoração em componentes, contador no header, edição de rascunho, estilo de analista | ✅ Concluída |
| 2 | Draft por mensagem (persistido), rastro por mensagem, estado `WAITING_FOR_ANALYST` | ✅ Concluída |
| 3 | Consulta de chamados no chat, comentários em tickets, SLA no front | ✅ Concluída |
| 4 | Console do analista (assign/release/close/analyst-messages) | ✅ Concluída |
| 5 | Tela de Perfil com redefinição de senha e acesso para analistas | ✅ Concluída |

A base do sistema está construída e testada, incluindo autenticação, operações de chamados (CRUD), regras de SLA, prevenção de duplicidade, transferência para analista, orquestração do agente de IA, console do analista e tela de perfil. O ambiente de desenvolvimento foi reproduzido do zero com sucesso.

---

## 🛠️ Stack Tecnológica (Realidade do Código)

- **Next.js 16 (App Router)** e **React** — Framework web e interface.
- **TypeScript 5 (Strict)** — Tipagem estática para segurança.
- **Tailwind CSS 4** — Estilização.
- **Google Gemini (`@google/genai`)** — Provedor do modelo de linguagem.
- **Prisma 7 + SQLite** — ORM e banco de dados relacional (ambiente de desenvolvimento), com driver adapter `@prisma/adapter-better-sqlite3`.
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
- **Handoff Humano Controlado:** Quando a conversa entra em estado de "Aguardando analista" (`WAITING_FOR_ANALYST`), a IA pausa até ser liberada pelo analista.
- **Transparência Observável:** Cada resposta do agente gera um `trace` (intenção, confiança, justificativa e resultado) que é salvo no banco (`AgentDecision`) e retornado à API, permitindo auditoria. O rastro de decisões é exibido **inline por mensagem** no chat.
- **Draft Persistido:** O rascunho de chamado é persistido no `AgentDecision` (`draftJson`) e exibido inline ancorado à mensagem do agente que o gerou — não como estado global.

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
   ```

2. Instale as dependências:

   ```bash
   npm install
   ```

3. Gere o Prisma Client e sincronize o banco:

   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. Crie os usuários de teste (seed):

   ```bash
   npx tsx scripts/seed-analyst.mjs
   ```

   Isso cria:
   - **Analista:** `analista@nexo.com.br` / `Nexo@2026#TI!` (role `ANALYST`)
   - **Funcionário:** `funcionario@nexo.com.br` / `Nexo@2026#TI!` (role `EMPLOYEE`)

5. Rode o servidor de desenvolvimento:

   ```bash
   npm run dev
   ```

6. Acesse `http://localhost:3000` no seu navegador.

> Para acessar o **console do analista**, faça login com o usuário `ANALYST` e acesse `http://localhost:3000/console`.

---

## 🔐 Variáveis de Ambiente

Copie o `.env.example` para `.env` e preencha:

```env
# Banco de dados (SQLite local)
DATABASE_URL="file:./dev.db"

# Google Gemini
GEMINI_API_KEY="sua-chave-aqui"
GEMINI_MODEL="gemini-3.5-flash-lite"   # opcional (default do código)
AGENT_PROMPT_VERSION="v1"               # opcional

# Sessão
SESSION_SECRET="uma-string-secreta-forte"
```

> ⚠️ O `GEMINI_API_KEY` é obrigatório para o agente responder. Sem ele, a rota `/api/tickets/interpret` retorna 503 e o chat não funciona.
>
> ⚠️ O arquivo `.env` **não deve ser versionado** (já está no `.gitignore`).

---

## 🌐 Rotas da API

### Autenticação

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/auth/login` | Login (email + senha) |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Dados do funcionário autenticado |
| POST | `/api/auth/change-password` | Alterar senha (senha atual + nova) |

### Conversas (funcionário)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/conversations` | Lista conversas do funcionário |
| POST | `/api/conversations` | Cria uma conversa |
| GET | `/api/conversations/[conversationId]` | Detalhe da conversa (mensagens + decisões) |
| POST | `/api/conversations/[conversationId]/messages` | Envia mensagem do funcionário e aciona o agente |

### Chamados (tickets)

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/tickets` | Lista chamados do funcionário (filtros: status, affectedEmployeeId) |
| POST | `/api/tickets` | Cria chamado (com detecção de duplicidade e reabertura) |
| GET | `/api/tickets/[id]` | Detalhe do chamado |
| PATCH | `/api/tickets/[id]` | Atualiza chamado (status/título/descrição) |
| POST | `/api/tickets/[id]/comments` | Adiciona informação ao chamado |
| POST | `/api/tickets/interpret` | Interpreta relato de chamado com IA |

### Console do analista

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/analyst/conversations` | Lista conversas (filtros: `WAITING_FOR_ANALYST`, `ACTIVE`, `MINE`, `CLOSED`, `ALL`) |
| POST | `/api/conversations/[id]/assign` | Analista assume a conversa (`IN_PROGRESS`) |
| POST | `/api/conversations/[id]/release` | Analista devolve ao agente (`ACTIVE`) |
| POST | `/api/conversations/[id]/close` | Analista encerra (`CLOSED`) |
| POST | `/api/conversations/[id]/analyst-messages` | Analista envia mensagem (`senderType: ANALYST`) |

---

## 📁 Estrutura de Pastas

```
nexo-assist/
├── prisma/
│   ├── schema.prisma          # Models: Employee, Ticket, TicketComment, Conversation, Message, AgentDecision, etc.
│   └── dev.db                 # Banco SQLite local (não versionado)
├── scripts/
│   ├── seed-analyst.mjs       # Seed de usuários de teste (analista + funcionário)
│   └── ...                    # Outros scripts auxiliares
├── src/
│   ├── app/
│   │   ├── api/               # Rotas da API (auth, conversations, tickets, analyst)
│   │   ├── console/           # Console do analista (Telas 4 e 5)
│   │   ├── perfil/            # Tela de perfil (Tela 6)
│   │   ├── globals.css        # Tailwind + tema
│   │   ├── layout.tsx         # Layout raiz
│   │   └── page.tsx           # Chat do funcionário (Telas 1, 2 e 3)
│   ├── components/
│   │   ├── console/           # ConversationList, EmployeePanel
│   │   ├── ChatHeader.tsx     # Header do chat (contador X/31 + status online)
│   │   ├── Composer.tsx       # Input de mensagem
│   │   ├── MessageBubble.tsx  # Balão + rastro de decisões + draft inline
│   │   ├── Sidebar.tsx        # Sidebar (Atendimento, Meu perfil, Sair)
│   │   ├── TicketDraftCard.tsx# Card de rascunho (Confirmar/Editar/Cancelar)
│   │   ├── TicketListCard.tsx # Lista de chamados + detalhes + SLA
│   │   └── ticket-sla.ts      # Helper client-safe de SLA
│   ├── server/
│   │   ├── application/       # Casos de uso (agent, conversations, tickets)
│   │   ├── auth/              # Sessão, current-employee, current-analyst, change-password
│   │   ├── db/                # Prisma client (com driver adapter)
│   │   ├── schemas/           # Schemas Zod
│   │   └── services/          # Domínio (SLA, duplicidade, base de conhecimento, etc.)
│   ├── generated/             # Prisma Client gerado
│   └── types/                 # Tipos de domínio (agent, conversation, message, ticket)
├── vitest.config.ts           # Config do Vitest (alias @ → src)
├── .env.example
├── package.json
└── README.md
```

---

## 🧪 Testes e Qualidade

O projeto conta com uma suíte robusta de testes automatizados que cobre as regras de negócio, operações de chamados, fronteiras de autorização, transições de estado da conversa e tratamento de erros.

Para rodar a suíte completa:

```bash
npm test
```

**Status atual:** **26 arquivos de teste, ~270 testes passando** (incluindo os novos de `change-password`, `add-ticket-comment`, `interpret`, e os testes de draft/transferência do agente).

Para verificar a integridade do build de produção (TypeScript e otimização):

```bash
npm run build
```

---

## ⚖️ Trade-offs e Próximos Passos

### Decisões de arquitetura

- **Banco de Dados:** O SQLite foi escolhido para agilizar o desenvolvimento e os testes locais. Para produção, a recomendação é migrar para PostgreSQL (compatível com o Prisma) para suportar concorrência e escala.
- **Autenticação:** A implementação atual usa cookies de sessão e JWT. Para produção, seria necessário integrar com um provedor de identidade corporativo (SSO/Active Directory) e adicionar proteção CSRF explícita.
- **Limite de mensagens:** O limite de **31 mensagens por sessão** é intencional (marcador de autoria/diferenciação do projeto). O PRD citava 30, mas o 31 foi mantido como assinatura do projeto.
- **Agente:** O Google Gemini foi escolhido por questões de crédito/disponibilidade. A orquestração é feita em `orchestrate-agent.ts`, que valida a interpretação do LLM com regras determinísticas (confiança mínima, escopo, etc.).
- **Observabilidade:** Os logs e o trace das decisões do agente já são gravados. Em produção, seria ideal enviar esses dados para uma ferramenta de monitoramento (ex.: Datadog, Sentry).
- **Deploy:** A aplicação está pronta para deploy em plataformas como Vercel ou Railway. A configuração incluiria a definição de variáveis de ambiente seguras e limites de uso para evitar abusos de API.

### Limitações conhecidas e próximos passos (v2)

- **Escopo do analista:** Na v1, o analista vê **todas** as conversas (visão global), adequada para um cenário inicial com poucos funcionários. Na **v2**, o escopo será evoluído para que cada analista veja apenas as conversas atribuídas a ele (`scope: "MINE"` — o código já está preparado com o parâmetro `scope`).
- **Deploy com banco gerenciado:** Migrar SQLite para PostgreSQL (Neon, Supabase, Railway) para produção.
- **SSO corporativo:** Integração com Active Directory / SAML.
- **Rate limiting:** Proteção contra abuso de API.
- **Observabilidade:** Integração com Datadog/Sentry.

---

## 📄 Documentação Adicional

O PRD original e as regras de negócio do desafio estão documentados em `docs/`.

Para detalhes sobre a arquitetura do agente, veja `src/server/application/agent/`.

---

## 🗺️ Roadmap

### ✅ v1 — Concluída (Desafio Técnico)

| Fase | Entrega | Status |
|---|---|---|
| 1 | Ambiente, auditoria, testes e build | ✅ |
| 2 | Refatoração em componentes, contador no header, edição de rascunho, estilo de analista | ✅ |
| 3 | Draft persistido por mensagem (`draftJson`), rastro de decisões por mensagem, `WAITING_FOR_ANALYST` | ✅ |
| 4 | Consulta de chamados no chat, comentários em tickets, SLA no front | ✅ |
| 5 | Console do analista (assign/release/close/analyst-messages) | ✅ |
| 6 | Tela de Perfil com redefinição de senha e acesso para analistas | ✅ |

### 🔜 v2 — Próxima evolução (Roadmap)


gantt
    title Nexo Assist — Roadmap v2
    dateFormat  YYYY-MM-DD
    axisFormat  %b

    section 🧠 Agente
    handoffSummary (resumo p/ N1)       :a1, 2027-01-01, 14d
    Memória de longo prazo por funcionário :a2, after a1, 14d
    Confiança calibrada + fallback      :a3, after a2, 14d
    Base de conhecimento real (CMS)     :a4, after a3, 21d

    section 🖥️ Console N1
    Escopo por analista (scope: MINE)   :b1, 2027-01-08, 10d
    Fila priorizada por SLA             :b2, after b1, 10d
    Ações rápidas do analista           :b3, after b2, 10d
    Notificações em tempo real (SSE)    :b4, after b3, 14d

    section 🏢 Produção
    Migração SQLite → PostgreSQL        :c1, 2027-01-15, 14d
    SSO corporativo (AD/SAML)           :c2, after c1, 14d
    Rate limiting + CSRF                :c3, after c2, 7d
    Observabilidade (Datadog/Sentry)    :c4, after c3, 10d

    section 🔒 Governança
    Auditoria completa + tokens/latência :d1, 2027-02-01, 10d
    Prompt injection guard              :d2, after d1, 10d
    LGPD / retenção de dados            :d3, after d2, 14d

---

## 👤 Autor

**Adriano Dantas**

- GitHub: [github.com/DantasDeveloperr](https://github.com/DantasDeveloperr)
- LinkedIn: [linkedin.com/in/adriano-dantass](https://www.linkedin.com/in/adriano-dantass/)
