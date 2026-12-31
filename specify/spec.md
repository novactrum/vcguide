# Especificação do Projeto: `vcguide`

- **Projeto:** `products/vcguide` (`https://vcguide.com.br` — Produto B2C)
- **Status:** `Active`
- **Atualizado em:** `2026-12-31`
- **Spec Skill:** `novactrum-spec-workflow`

---

## 1. Problema a Resolver
Jogadores e entusiastas precisam de um guia rápido, interativo e organizado em mapa para explorar locais, roteiros, veículos, trajes e guias comunitários — com excelente experiência tanto no desktop quanto no celular ("segunda tela") e sem depender de assets não autorizados.

## 2. Goals (Objetivos)
- Entregar mapa/guias interativos rápidos e responsivos com suporte a PT-BR (padrão) e EN-US.
- Adotar Spec-Driven Development (SDD): este `specify/spec.md` define a visão macro do produto, enquanto `specs/001-*`, `specs/002-*`, etc. detalham cada feature individual.
- Manter configurações dirigidas por JSON validado por Zod (zero hardcoding) e validação automatizada de assets/sprite atlas.
- Operar com deploy independente na VPS (`products/vcguide/`).

## 3. Non-Goals (Fora de Escopo)
- Utilizar assets protegidos/ripados como produto próprio.
- Misturar banco, redes ou e-mail com os serviços core administrativos da Novactrum.
- Exigir login obrigatório para consulta básica de guias públicos.

## 4. Personas & Jornadas Principais
- **Visitante anônimo:** explora mapa, filtros e guias diretamente no navegador ou celular.
- **Conta cadastrada / VIP:** salva progresso, preferências e aproveita experiência sem anúncios (quando aplicável).
- **Moderador / Admin:** revisa conteúdos e garante qualidade dos guias e pontos.

## 5. Requisitos Funcionais & Não-Funcionais
- **RF-01 (Exploração & Guias):** navegação fluida entre mapa, categorias, veículos, trajes e roteiros.
- **RF-02 (Zero Hardcoding):** parâmetros e catálogos carregados de `config/*.config.json` validados com Zod.
- **RF-03 (SDD por Feature):** cada entrega relevante possui `spec.md`, `plan.md`, `tasks.md`, `checklist.md` em `specs/`.
- **RNF-01 (Mobile-First & A11y):** carregamento rápido, sem layout shift e acessível.
- **RNF-02 (i18n):** rótulos e mensagens em PT-BR e EN-US.

## 6. Edge Cases & Modos de Falha
- **Usuário sem conexão estável / mobile:** graceful fallback de renderização e cache de assets estáticos.
- **Asset ausente no sprite atlas:** bloqueado antes do deploy por `frontend/scripts/validate-assets.mjs`.
- **Merge de progresso anônimo ao fazer login:** preservar dados sem duplicação ou perda silenciosa.

## 7. Segurança, Privacidade (LGPD) & Restrições
- Coleta analítica respeitando consentimento e uso anônimo quando aplicável.
- Respeito estrito a direitos autorais e marcas de terceiros.
- Zero segredos versionados no Git (repositório público!). O `docker-compose.yml` exige `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, `JWT_SECRET`, `GRAFANA_ADMIN_PASSWORD` e `GRAFANA_DB_PASSWORD` (`:?required`), sem senha default.

## 8. Critérios de Sucesso Mensuráveis
- [ ] Validação de assets, lint, typecheck e build verdes em toda PR.
- [ ] `https://vcguide.com.br` operando com HTTP `200` e TLS válido.
- [ ] Zero segredos ou assets inválidos no repositório público.
