# Desafio de Testes de Performance com K6 — E-commerce API

Projeto profissional de testes de performance, carga e diagnóstico de SLO desenvolvido com **K6** sobre a **E-commerce Performance Lab API**.

---

## Sumário
1. [Visão Geral e Arquitetura](#visão-geral-e-arquitetura)
2. [Estrutura do Projeto](#estrutura-do-projeto)
3. [Instalação e Pré-requisitos](#instalação-e-pré-requisitos)
4. [Como Executar a API e os Testes](#como-executar-a-api-e-os-testes)
5. [Mapeamento dos 13 Conceitos Exigidos](#mapeamento-dos-13-conceitos-exigidos)
   - [1. Rampup e Rampdown (stages)](#1-rampup-e-rampdown-stages)
   - [2. Think Time (sleep)](#2-think-time-sleep)
   - [3. Checks](#3-checks)
   - [4. Thresholds](#4-thresholds)
   - [5. Geração dinâmica de dados para cadastros únicos](#5-geração-dinâmica-de-dados-para-cadastros-únicos)
   - [6. Reaproveitamento de dados de outra request](#6-reaproveitamento-de-dados-de-outra-request)
   - [7. Variáveis de ambiente](#7-variáveis-de-ambiente)
   - [8. SharedArray e Data-Driven Testing (DDT)](#8-sharedarray-e-data-driven-testing-ddt)
   - [9. Uso da função "setup" (e teardown)](#9-uso-da-função-setup-e-teardown)
   - [10. Criação de métricas customizadas](#10-criação-de-métricas-customizadas)
   - [11. Carga com Modelo Fechado (Closed Model - VUs)](#11-carga-com-modelo-fechado-closed-model---vus)
   - [12. Carga com Modelo Aberto (Open Model - Throughput)](#12-carga-com-modelo-aberto-open-model---throughput)
   - [13. Modularização de testes](#13-modularização-de-testes)
6. [Bônus: Identificação de Gargalos e Violações de SLO](#bônus-identificação-de-gargalos-e-violações-de-slo)
7. [Entregáveis do Desafio](#entregáveis-do-desafio)

---

## Visão Geral e Arquitetura

Este repositório contém a aplicação completa **E-commerce Performance Lab API** (Node.js/Express) e a suíte modular de testes de performance em `test/k6/`.

O projeto foi construído seguindo rigorosamente os padrões modernos de Engenharia de Performance, contemplando modelagem de carga por **Usuários Virtuais (Closed System)**, por **Taxa de Chegada / Throughput (Open System)**, validação estrita de contratos de SLA/SLO e diagnóstico automatizado de gargalos.

---

## Estrutura do Projeto

```text
ecommerce/
├── package.json                    # Scripts npm para inicialização da API e testes K6
├── src/                            # Código-fonte da API de E-commerce (Node.js/Express)
│   ├── app.js                      # Rotas e controladores da API
│   ├── server.js                   # Inicialização do servidor HTTP (porta 3000)
│   └── utils/performance.js        # Injeção de perfis de latência e erros sob carga
├── test/
│   └── k6/                         # Suíte modular de testes de performance K6
│       ├── config/
│       │   ├── environment.js      # Gerenciamento de variáveis de ambiente (__ENV)
│       │   ├── options.js          # Configuração de cenários, executors e stages
│       │   └── thresholds.js       # Definição de SLOs e thresholds cirúrgicos
│       ├── data/
│       │   ├── dynamicData.js      # Gerador dinâmico de dados únicos (e-mails anti-colisão)
│       │   ├── search_terms.json   # Massa externa de termos de busca (DDT)
│       │   └── users.json          # Massa externa de usuários para login (DDT)
│       ├── metrics/
│       │   └── customMetrics.js    # Métricas customizadas (Trend, Rate, Counter, Gauge)
│       ├── services/
│       │   ├── authService.js      # Requisições de cadastro, login e perfil
│       │   ├── productService.js   # Requisições de catálogo, busca e estoque
│       │   ├── cartService.js      # Requisições de manipulação do carrinho
│       │   └── orderService.js     # Requisições de checkout e consulta de pedidos
│       ├── scenarios/
│       │   ├── closedModel.js      # Cenário Modelo Fechado (ramping-vus)
│       │   ├── openModel.js        # Cenário Modelo Aberto (constant-arrival-rate)
│       │   └── bonusDiagnostic.js # Cenário Bônus de diagnóstico de defeitos da API
│       ├── support/
│       │   ├── k6-reporter.js      # Bundle offline do gerador de dashboard HTML
│       │   └── reporter.js         # Integração com handleSummary do K6
│       ├── reports/                # Relatórios gerados (HTML e JSON)
│       │   ├── relatorio_k6.html   # Relatório visual autônomo (Entregável 2)
│       │   ├── relatorio_web_dashboard.html # Web Dashboard oficial K6
│       │   └── summary.json        # Resumo estatístico consolidado
│       └── main.js                 # Ponto de entrada modular com setup e teardown
├── RELATORIO_DEFEITOS_E_EVIDENCIAS.md # Relatório técnico comprobatório do Bônus
└── README.md                       # Documentação completa e guia de execução
```

---

## Instalação e Pré-requisitos

- **Node.js**: v18 ou superior (`node -v`)
- **K6**: v0.46 ou superior / v2.x (`k6 version`)

### Instalação do K6 (se necessário)
Caso ainda não possua o K6 instalado em seu ambiente Linux/macOS:
```bash

curl -sL https://github.com/grafana/k6/releases/latest/download/k6-linux-amd64.tar.gz | tar -xz -C /tmp
sudo mv /tmp/k6-*-linux-amd64/k6 /usr/local/bin/
```

### Instalação das dependências da API
Na raiz do projeto:
```bash
npm install
```

---

## Como Executar a API e os Testes

### 1. Iniciar a API de E-commerce
Abra um terminal e execute:
```bash
npm start
```
A API estará acessível em `http://localhost:3000` (documentação Swagger disponível em `http://localhost:3000/api-docs`).

### 2. Executar os Testes de Performance K6
Em outro terminal, você pode utilizar os atalhos via `npm run` ou o comando direto do `k6`:

| Comando | Descrição |
| :--- | :--- |
| `npm run test:k6` | Executa a **suíte completa** (Modelo Fechado + Modelo Aberto) |
| `npm run test:k6:closed` | Executa exclusivamente o **Modelo Fechado** (ramping-vus) |
| `npm run test:k6:open` | Executa exclusivamente o **Modelo Aberto** (arrival-rate / throughput) |
| `npm run test:k6:bonus` | Executa o **Diagnóstico do Bônus** (estresse dos endpoints com lentidão/erros) |
| `npm run test:k6:dashboard` | Executa gerando o **Web Dashboard oficial K6 em HTML** |

Também é possível executar diretamente via binário K6 passando parâmetros customizados:
```bash

k6 run -e BASE_URL=http://localhost:3000 -e SCENARIO=closed test/k6/main.js
```

---

## Mapeamento dos 13 Conceitos Exigidos

Abaixo está o detalhamento obrigatório comprovando onde e como cada um dos 13 conceitos exigidos pelo professor foi aplicado na base de código.

---

### 1. Rampup e Rampdown (stages)
- **Onde foi aplicado:** `test/k6/config/options.js` (linhas 21–32) e `test/k6/scenarios/closedModel.js`.
- **Como funciona:** Define estágios progressivos de carga (`stages`) onde a quantidade de Usuários Virtuais (VUs) sobe gradualmente (ramp-up), permanece em patamar de estabilidade (plateau) e decresce ordenadamente até zero (ramp-down).
- **Trecho de Código:**
  ```javascript
  export const closedModelScenario = {
    executor: 'ramping-vus',
    startVUs: 1,
    stages: [
      { duration: '10s', target: 5 },  // Ramp-up inicial
      { duration: '20s', target: 15 }, // Ramp-up para pico nominal
      { duration: '20s', target: 15 }, // Plateau / Sustentação
      { duration: '10s', target: 0 },  // Ramp-down (esfriamento)
    ],
    gracefulRampDown: '5s',
    exec: 'closedModelWorkflow',
  };
  ```

---

### 2. Think Time (sleep)
- **Onde foi aplicado:** `test/k6/scenarios/closedModel.js` (linhas 52, 60, 81, 88, 102) e `test/k6/scenarios/openModel.js` (linha 61).
- **Como funciona:** Simula a pausa reflexiva e o tempo de digitação de um usuário humano real entre requisições subsequentes (ex: navegar no catálogo, escolher um produto, adicionar ao carrinho e submeter o pedido), evitando que o VU envie requisições contínuas irreais. Utiliza valores randômicos via `randomBetween(min, max)`.
- **Trecho de Código:**
  ```javascript
  
  sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));
  ```

---

### 3. Checks
- **Onde foi aplicado:**
  - `test/k6/services/authService.js` (linhas 31–41, 62–74, 98–107)
  - `test/k6/services/productService.js` (linhas 46–56, 82–93, 115–124)
  - `test/k6/services/cartService.js` (linhas 27–29, 61–70)
  - `test/k6/services/orderService.js` (linhas 42–52, 82–92, 114–123)
  - `test/k6/main.js` (linha 57)
- **Como funciona:** Valida asserções booleanas sobre as respostas HTTP (status code esperado, integridade e presença de campos essenciais no corpo JSON como `token`, `id`, `items`), computando a taxa percentual de sucesso sem interromper a execução do teste.
- **Trecho de Código:**
  ```javascript
  check(res, {
    'Login: status é 200': (r) => r.status === 200,
    'Login: token JWT retornado': (r) => {
      try {
        const body = r.json();
        return typeof body.token === 'string' && body.token.length > 0;
      } catch (e) {
        return false;
      }
    },
  });
  ```

---

### 4. Thresholds
- **Onde foi aplicado:** `test/k6/config/thresholds.js` (linhas 15–54) e importado em `test/k6/config/options.js`.
- **Como funciona:** Define critérios de aceitação e pass/fail baseados nos SLOs contratuais:
  - Latência média global < 400 ms (`avg < 400`)
  - Taxa global de falhas < 1% (`rate < 0.01`)
  - Taxa de checks aprovados > 95%
  - Thresholds específicos por Tag de Endpoint (`http_req_duration{name:ListProducts}`)
  - Thresholds em métricas customizadas (`custom_login_duration: ['avg < 400']`).
- **Trecho de Código:**
  ```javascript
  export const standardThresholds = {
    http_req_failed: [{ threshold: 'rate < 0.01', abortOnFail: false }],
    http_req_duration: [
      { threshold: 'avg < 400', abortOnFail: false },
      { threshold: 'p(95) < 800', abortOnFail: false },
    ],
    checks: ['rate > 0.95'],
    'http_req_duration{name:SearchProducts}': ['avg < 400'],
    custom_login_duration: ['avg < 400'],
    custom_order_success_rate: ['rate > 0.90'],
  };
  ```

---

### 5. Geração dinâmica de dados para cadastros únicos
- **Onde foi aplicado:** `test/k6/data/dynamicData.js` (linhas 18–30) e consumido em `test/k6/scenarios/closedModel.js` (linha 44).
- **Como funciona:** A função `generateUniqueUser(__VU, __ITER)` constrói dinamicamente dados de cadastro únicos combinando o identificador do VU (`__VU`), o contador da iteração (`__ITER`), um timestamp de alta resolução (`Date.now()`) e entropia randômica. Isso garante 100% de unicidade em cadastros de usuários via `POST /auth/register`, prevenindo colisões e erros `409 Conflict (E-mail já cadastrado)`.
- **Trecho de Código:**
  ```javascript
  export function generateUniqueUser(vu = __VU, iter = __ITER) {
    const timestamp = Date.now();
    const randomSuffix = Math.floor(Math.random() * 1000000);
    return {
      name: `Usuario VU${vu}_IT${iter}_${randomSuffix}`,
      email: `k6_user_${timestamp}_v${vu}_i${iter}_${randomSuffix}@ecommerce.local`,
      password: 'Password@123',
    };
  }
  ```

---

### 6. Reaproveitamento de dados de outra request
- **Onde foi aplicado:** `test/k6/scenarios/closedModel.js` (linhas 55–58, 66–75, 84, 91–98) e `test/k6/services/authService.js`.
- **Como funciona:** Demonstra o encadeamento transacional onde dados dinâmicos retornados por um endpoint são capturados e injetados nos passos subsequentes:
  1. **Token de Autenticação:** Extraído da resposta de `POST /auth/login` e repassado no header `Authorization: Bearer <token>` para `/cart/items`, `/orders` e `/auth/me`.
  2. **Product ID:** O endpoint `GET /products` retorna o catálogo; o teste extrai dinamicamente o ID do primeiro item (`res.json('items.0.id')`) e o utiliza no payload de `POST /cart/items`.
  3. **Order ID:** A requisição de fechamento de pedido `POST /orders` retorna o pedido criado; o teste extrai o campo `id` e o consulta via `GET /orders/:id`.
- **Trecho de Código:**
  ```javascript
  
  const loginResult = authService.login(baseUrl, newUser.email, newUser.password);
  userToken = loginResult.token;

  
  const productsRes = productService.listProducts(baseUrl, 1, 10);
  selectedProductId = productsRes.json('items.0.id');

  
  cartService.addItemToCart(baseUrl, userToken, selectedProductId, 1);

  
  const orderResult = orderService.createOrder(baseUrl, userToken);
  orderService.getOrderById(baseUrl, userToken, orderResult.order.id);
  ```

---

### 7. Variáveis de ambiente
- **Onde foi aplicado:** `test/k6/config/environment.js` (linhas 10–25) e utilizado em todos os módulos via `import { ENV } from ...`.
- **Como funciona:** Utiliza a propriedade nativa `__ENV` do K6 para parametrizar a execução sem necessidade de recompilação ou alteração de código. Permite alternar `BASE_URL`, selecionar o cenário (`SCENARIO=closed`, `open`, `bonus`, `full`) e ajustar limites de concorrência e think time via linha de comando.
- **Trecho de Código:**
  ```javascript
  export const ENV = {
    BASE_URL: __ENV.BASE_URL || 'http://localhost:3000',
    SCENARIO: __ENV.SCENARIO || 'full',
    VUS: parseInt(__ENV.VUS || '10', 10),
    DURATION: __ENV.DURATION || '30s',
    THINK_TIME_MIN: parseFloat(__ENV.THINK_TIME_MIN || '1'),
    THINK_TIME_MAX: parseFloat(__ENV.THINK_TIME_MAX || '2'),
  };
  ```

---

### 8. SharedArray e Data-Driven Testing (DDT)
- **Onde foi aplicado:** `test/k6/services/productService.js` (linhas 21–23) e `test/k6/scenarios/openModel.js` (linhas 27–29).
- **Como funciona:** Lê arquivos JSON externos (`test/k6/data/search_terms.json` e `test/k6/data/users.json`) usando `new SharedArray(...)`. O K6 carrega o array em memória **apenas uma vez** no início do teste e o compartilha em modo somente-leitura entre todos os VUs, economizando memória RAM e permitindo que os VUs iterem ciclicamente sobre massas de dados reais.
- **Trecho de Código:**
  ```javascript
  import { SharedArray } from 'k6/data';

  export const searchTermsData = new SharedArray('search_terms_dataset', function () {
    return JSON.parse(open('../data/search_terms.json'));
  });

  
  const searchTerm = searchTermsData[__ITER % searchTermsData.length];
  productService.searchProducts(baseUrl, searchTerm);
  ```

---

### 9. Uso da função "setup" (e teardown)
- **Onde foi aplicado:** `test/k6/main.js` (função `setup` nas linhas 50–87 e `teardown` nas linhas 112–117).
- **Como funciona:**
  - `setup()` é executada exatamente **uma vez** antes do início dos VUs. Ela realiza o health check da API (`GET /status`), autentica o usuário administrador para obter um token JWT base e valida a existência do seed de categorias, retornando um objeto de dados compartilhado.
  - O K6 injeta automaticamente os dados retornados pelo `setup()` como primeiro parâmetro da função executora de cada VU (`data`).
  - `teardown(data)` é executada ao término de todos os cenários para auditoria e logs de fechamento.
- **Trecho de Código:**
  ```javascript
  export function setup() {
    const baseUrl = ENV.BASE_URL;
    const statusRes = http.get(`${baseUrl}/status`);
    check(statusRes, { 'Setup: API está disponível (/status retorna 200)': (r) => r.status === 200 });

    const loginRes = authService.login(baseUrl, 'admin@ecommerce.local', '123456');
    return {
      baseUrl: baseUrl,
      adminToken: loginRes.token,
      setupTimestamp: new Date().toISOString(),
    };
  }

  export function teardown(data) {
    console.log(`[TEARDOWN] Suíte finalizada. Setup iniciado em: ${data?.setupTimestamp}`);
  }
  ```

---

### 10. Criação de métricas customizadas
- **Onde foi aplicado:** `test/k6/metrics/customMetrics.js` (linhas 17–31) e atualizado nos serviços `authService.js`, `productService.js`, `cartService.js` e `orderService.js`.
- **Como funciona:** Instancia os 4 tipos de métricas suportados pelo K6 para rastrear KPIs de negócio:
  - **Trend:** `custom_login_duration`, `custom_search_duration`, `custom_order_creation_duration` (estatísticas de tempo cirúrgicas).
  - **Rate:** `custom_order_success_rate`, `custom_search_success_rate` (taxa percentual de sucesso).
  - **Counter:** `custom_cart_items_added_total`, `custom_users_registered_total` (contadores acumulados).
  - **Gauge:** `custom_last_http_status`, `custom_last_order_value` (valores instantâneos mais recentes).
- **Trecho de Código:**
  ```javascript
  import { Trend, Rate, Counter, Gauge } from 'k6/metrics';

  export const loginDuration = new Trend('custom_login_duration', true);
  export const searchDuration = new Trend('custom_search_duration', true);
  export const orderSuccessRate = new Rate('custom_order_success_rate');
  export const cartItemsCounter = new Counter('custom_cart_items_added_total');
  export const lastHttpStatusGauge = new Gauge('custom_last_http_status');
  ```

---

### 11. Carga com Modelo Fechado (Closed Model - VUs)
- **Onde foi aplicado:** `test/k6/config/options.js` (linhas 18–32) e `test/k6/scenarios/closedModel.js`.
- **Como funciona:** O modelo fechado baseia a carga na quantidade de Usuários Virtuais (`executor: 'ramping-vus'`). Cada VU executa uma iteração completa de ações e pausas (`think time`); uma nova iteração só se inicia após a anterior ser concluída. A concorrência é limitada e determinada pelo número de VUs ativos.
- **Trecho de Código:**
  ```javascript
  export const closedModelScenario = {
    executor: 'ramping-vus',
    startVUs: 1,
    stages: [
      { duration: '10s', target: 5 },
      { duration: '20s', target: 15 },
      { duration: '20s', target: 15 },
      { duration: '10s', target: 0 },
    ],
    exec: 'closedModelWorkflow',
  };
  ```

---

### 12. Carga com Modelo Aberto (Open Model - Throughput)
- **Onde foi aplicado:** `test/k6/config/options.js` (linhas 34–48) e `test/k6/scenarios/openModel.js`.
- **Como funciona:** O modelo aberto baseia a carga na taxa de chegadas / vazão desejada (`executor: 'constant-arrival-rate'`). Novas iterações são disparadas em uma taxa pré-fixada (ex: `rate: 10`, `timeUnit: '1s'` = 10 iterações/s) de forma **independente do tempo de resposta da API**. Se a API demorar para responder, o K6 aloca mais VUs (até `maxVUs: 40`) para garantir o throughput alvo, eliminando o vício de "omissão coordenada".
- **Trecho de Código:**
  ```javascript
  export const openModelScenario = {
    executor: 'constant-arrival-rate',
    rate: 10,           
    timeUnit: '1s',
    duration: '30s',
    preAllocatedVUs: 10,
    maxVUs: 40,
    exec: 'openModelWorkflow',
  };
  ```

---

### 13. Modularização de testes
- **Onde foi aplicado:** Em toda a arquitetura sob o diretório `test/k6/`.
- **Como funciona:** O projeto não concentra lógica em scripts monolíticos. Está estruturado em camadas de responsabilidade única:
  - `config/`: Centraliza variáveis, SLOs, thresholds e perfis de carga.
  - `data/`: Isola geradores dinâmicos e massas externas JSON.
  - `metrics/`: Centraliza definições de métricas customizadas.
  - `services/`: Encapsula clientes de requisições HTTP e checks por domínio funcional (`authService`, `productService`, `cartService`, `orderService`).
  - `scenarios/`: Separa os fluxos transacionais de cada modelo e diagnóstico.
  - `support/`: Gerencia reporters e utilitários.
  - `main.js`: Orquestra o ciclo de vida global (`setup`, execução e `teardown`).

---

## Bônus: Identificação de Gargalos e Violações de SLO

O desafio propõe identificar pelo menos 2 endpoints da API que apresentem **latência média superior a 400 ms** e/ou **taxa de erros superior a 1%**.

Foram localizados e comprovados **4 endpoints com defeitos injetados** na API:

| Endpoint | Defeito Injetado | Métrica Medida no K6 | Limite SLO | Status |
| :--- | :--- | :---: | :---: | :---: |
| **`GET /search/products`** | Perfil `abrupt-latency` (delay de 2000 ms quando rate > 60 RPS) | **1680.00 ms (média)** / **2000 ms (p95)** | ≤ 400 ms | ❌ **Violado em 420%** |
| **`POST /orders`** | Perfil `abrupt-errors` (90% de HTTP 503 quando rate > 10 RPS) | **100.00% de falhas** (353 erros 503) | ≤ 1.0% | ❌ **Violado em 100x** |
| **`GET /orders`** | Perfil `gradual-errors` (15% a 80% de HTTP 503 quando rate > 30 RPS) | **60.05% de falhas** (erros 503) | ≤ 1.0% | ❌ **Violado em 60x** |
| **`GET /products`** | Perfil `gradual-latency` (delay de 800 ms a 2500 ms quando rate > 60 RPS) | **Pico de 2500 ms** | ≤ 400 ms | ❌ **Violado em 6x** |

Para conferir a análise detalhada, evidências do código da API, comandos cURL reproduzíveis e relatórios gráficos, consulte o documento exclusivo:
➡️ **[RELATORIO_DEFEITOS_E_EVIDENCIAS.md](./RELATORIO_DEFEITOS_E_EVIDENCIAS.md)**

---

## Entregáveis do Desafio

1. **Repositório Git Completo:**
   - Inclui o código-fonte da API, testes automatizados e suíte K6 em `test/k6/`.
2. **Arquivo HTML do Web Dashboard de Execução:**
   - Disponível em `test/k6/reports/relatorio_k6.html` (relatório consolidado) e `test/k6/reports/relatorio_web_dashboard.html` (Web Dashboard oficial do K6).
3. **Documento Comprobatório de Defeitos (Bônus):**
   - Disponível em `RELATORIO_DEFEITOS_E_EVIDENCIAS.md`.
