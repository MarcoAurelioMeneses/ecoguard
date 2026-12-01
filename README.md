# EcoGuard

Inteligência de risco urbano por distrito da cidade de São Paulo. O backend é Java 21 e Spring Boot 3, em arquitetura hexagonal. O frontend é Next.js. As telas leem a API. Nada aqui está publicado: o deploy na Railway fica documentado e não é executado por este repositório.

A nota geral é `0,40 * ambiental + 0,35 * saúde + 0,25 * social`. Os pesos confirmados estão em `marts.risk_score_config`. O mapa usa os 96 distritos do GeoSampa (`geoportal:distrito_municipal`).

## Como rodar localmente

Requisitos: Java 21, Node 22, pnpm 10 e Docker.

```bash
cp .env.example .env
pnpm install
docker compose -f infra/docker-compose.yml up -d --build --wait
./backend/gradlew -p backend :api:bootRun
```

Em outro terminal, a carga e o frontend:

```bash
./backend/gradlew -p backend :ingestion:bootRun --args='--ecoguard.job=backfill'
pnpm --filter @ecoguard/web dev
```

O Flyway aplica `db/migration` quando a API sobe. O job `backfill` carrega distritos, dengue, tempo, focos do INPE, avisos públicos do INMET, censo e as notas, e depois o processo encerra. A senha do Postgres no compose vale só para esse container. Mais detalhes em [docs/runbooks/local-development.md](docs/runbooks/local-development.md).

```bash
make lint
make test
scripts/smoke-health.sh http://localhost:8000 http://localhost:3000
```

Sem `OPENAI_API_KEY`, `POST /analyst/questions` responde 503 e a tela do analista entra em modo degradado: o modelo não é chamado. Com a chave, o modelo padrão é `gpt-6-luna` com `reasoning_effort=none`, o menor custo publicado para esse snapshot. O analista cita a fonte e a data que as ferramentas devolvem e não escreve SQL livre. Ele entra no banco como `ecoguard_agent`, com leitura só nas views `agent`.

## Fontes e licenças

| Fonte | O que entra | Licença e limite |
| --- | --- | --- |
| GeoSampa | 96 distritos | Dado público da Prefeitura de São Paulo. Citar GeoSampa / SMUL. |
| Open-Meteo | Previsão e qualidade do ar no ponto do distrito | Dados CC BY 4.0. Atribuir "Weather data by Open-Meteo.com" e "Air quality data by Open-Meteo.com". O tier gratuito é não comercial. |
| INPE Queimadas | Focos diários no município, viram alerta por distrito | Produto gratuito. Citar INPE Programa Queimadas. Um foco não é perímetro de queimada. |
| IBGE Censo 2022 | População e esgoto por distrito | Dado aberto. Citar IBGE. A renda não está nesta versão. |
| COVISA | Dengue por distrito, boletim da Secretaria Municipal da Saúde | Citar a COVISA. Não há licença OSI no boletim. |
| InfoDengue | Série municipal, não pinta o mapa sozinha | API pública de pesquisa. Citar InfoDengue (Fiocruz e parceiros). |
| INMET | Avisos públicos que citam o município 3550308 | Dado meteorológico público federal. Citar INMET. Sem token. |
| CEMADEN | Não entra | A PED exige token. O flag fica desligado. |
| CETESB e DataSUS | Não entram | Sem API anônima estável. |

Cada número na interface mostra a fonte e a data em "atualizado em". A nota usa a data do cálculo. A área do distrito usa a data do GeoSampa.

### INMET

O INMET respondeu oficialmente que não há token de API dedicado para este projeto. O dado é público em https://portal.inmet.gov.br/ (Serviços > Dados Meteorológicos). O histórico passa pelo BDMEP (https://bdmep.inmet.gov.br/), com pedido manual confirmado por e-mail. Cooperação formal só por ACT.

O que o código usa é o feed público de avisos, sem token: `https://apiprevmet3.inmet.gov.br/avisos/ativos`. Conferido em 2026-12-01 (HTTP 200, JSON). Se a chamada falhar, a carga diária segue e a tela de alertas marca o INMET como indisponível. Observação horária de estação não é ingerida.

### CEMADEN

A Plataforma de Entrega de Dados (`https://sws.cemaden.gov.br`) exige o cabeçalho `token`. Sem ele a API responde que o token não pode ser vazio. Não há feed público estável de alertas. `ECOGUARD_CEMADEN_ALERTS_ENABLED` fica `false`. A tela mostra a fonte como indisponível e não inventa alerta hidrológico.

O catálogo completo está em [docs/data-sources.md](docs/data-sources.md).

## Alertas

`GET /alerts` junta, numa tela só:

- INMET: aviso, severidade e vigência, quando o município de São Paulo está no aviso
- INPE: contagem de focos dos últimos 7 dias por distrito, com a data do arquivo
- CEMADEN: status indisponível enquanto o flag estiver desligado

O detalhe do distrito exporta CSV com valor, fonte e data.

## Deploy na Railway

Não rode `railway up` daqui. Crie o projeto e os quatro serviços no painel, a partir deste repositório. A tabela completa de variáveis está em [infra/railway/DEPLOY.md](infra/railway/DEPLOY.md). A ordem é esta:

1. Serviço `postgres`, config `infra/railway/postgres/railway.json`, imagem `infra/postgres/Dockerfile`. Não use o Postgres gerenciado da Railway: ele não tem PostGIS e pgvector na versão desta migração. Volume em `/var/lib/postgresql`. Sem domínio público. Variáveis `POSTGRES_USER=ecoguard`, `POSTGRES_PASSWORD` gerada no painel, `POSTGRES_DB=ecoguard`.
2. Serviço `api`, config `infra/railway/api/railway.json`. `ECOGUARD_JDBC_URL` aponta para `${{postgres.RAILWAY_PRIVATE_DOMAIN}}:5432`. `ECOGUARD_WEB_ORIGIN` é o domínio público do frontend. O Flyway sobe com a API. Espere `GET /health` com `"status":"ok"`.
3. No Postgres, antes de ligar o analista:

```sql
ALTER ROLE ecoguard_agent WITH LOGIN PASSWORD 'o-mesmo-valor-de-ECOGUARD_AGENT_DB_PASSWORD';
```

Defina na API `ECOGUARD_AGENT_DB_USER=ecoguard_agent`, `ECOGUARD_AGENT_DB_PASSWORD` e `ECOGUARD_AGENT_JDBC_URL` igual à URL da API. Deixe `OPENAI_API_KEY` vazio até essa senha existir. Vazio mantém o analista em 503.
4. Serviço `ingestion`, config `infra/railway/ingestion/railway.json`. Sem domínio público. Cron `0 9 * * *`. `SPRING_FLYWAY_ENABLED=false`. `ECOGUARD_CEMADEN_ALERTS_ENABLED=false`. Não defina `ECOGUARD_SCHEDULE_CRON`. Rode o cron uma vez à mão (Run now) e confira que o processo termina com saída 0.
5. Serviço `frontend`, config `infra/railway/frontend/railway.json`. Defina `NEXT_PUBLIC_API_BASE_URL=https://${{api.RAILWAY_PUBLIC_DOMAIN}}` antes do primeiro build. O healthcheck é `GET /health`.
6. Conferência, sem criar recurso nenhum:

```bash
scripts/smoke-health.sh "https://SEU_DOMINIO_DA_API" "https://SEU_DOMINIO_DO_FRONTEND"
```

`/alerts` deve listar INMET, INPE e CEMADEN, este último indisponível.

## O que fica de fora

- Observação de estação do INMET e BDMEP
- CEMADEN, até existir token e um cliente de verdade
- CETESB QUALAR e DataSUS SIH
- Contas de usuário, alerta por e-mail e previsão por modelo treinado

Segredos ficam no ambiente. Não há segredo neste repositório. [SECURITY.md](SECURITY.md).
