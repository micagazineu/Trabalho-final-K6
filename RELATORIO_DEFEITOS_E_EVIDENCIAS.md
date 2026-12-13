# Relatório de Diagnóstico de Performance e Evidências de Defeitos (Bônus)

**Projeto:** Desafio de Testes de Performance com K6 — E-commerce Lab API  
**Data:** Dezembro de 2026  
**Responsável:** Engenheiro(a) de Performance / QA  
**Alvo:** `https://github.com/tiagotaq/ecommerce_performance_lab_api`  

---

## 1. Resumo Executivo

Durante a execução dos testes de carga e diagnóstico na **E-commerce Performance Lab API**, foram identificados gargalos severos de tempo de resposta e taxas inaceitáveis de erros que violam os **Service Level Objectives (SLOs)** contratuais estipulados para a aplicação.

### SLOs Contratuais Esperados
| Indicador | SLO Esperado | Critério de Aceitação |
| :--- | :--- | :--- |
| **Latência Média (`http_req_duration`)** | **≤ 400 ms** | Duração média de resposta de todas as requisições |
| **Taxa de Erros da Aplicação (`http_req_failed`)** | **≤ 1.0 %** | Erros de servidor (ex: HTTP 500, 503) sob carga |

---

## 2. Endpoints Problemáticos Identificados

A análise empírica via K6 aliada à engenharia reversa do código-fonte da API revelou **4 endpoints com comportamentos anômalos deliberadamente injetados** baseados na taxa de requisições por segundo (RPS). Desses, destacamos detalhadamente os dois principais exigidos pelo desafio, além do detalhamento completo dos demais.

---

### Defeito 1: `GET /search/products` — Degradação Abrupta de Latência (Abrupt Latency)

#### A. Descrição do Defeito
Sob carga sustentada superior a 60 requisições por segundo, o endpoint de busca de produtos apresenta um salto abrupto no tempo de resposta, passando de ~50 ms para **2000 ms (2 segundos)**. Isso representa um tempo **5 vezes maior (500%)** que o teto estabelecido pelo SLO de 400 ms.

#### B. Evidência no Código-Fonte da API
No arquivo `src/app.js`:
```javascript

app.get('/search/products', async (req, res, next) => {
  try {
    await applyProfile('abrupt-latency'); 
    res.json(pageResult(filterProducts(req.query), req.query));
  } catch (e) {
    next(e);
  }
});
```

No arquivo `src/utils/performance.js`:
```javascript

async function applyProfile(profile) {
  const rate = getRequestsPerSecond();
  let delay = 50, errorChance = 0;
  
  
  if (profile === 'abrupt-latency') delay = rate <= 60 ? 50 : 2000;
  
  await wait(delay);
  ...
}
```

#### C. Requisição Realizada (cURL)
```bash
curl -X GET "http://localhost:3000/search/products?q=Notebook&limit=10" \
  -H "Accept: application/json"
```

#### D. Trecho do Script K6 de Reprodução
Arquivo `test/k6/scenarios/bonusDiagnostic.js`:
```javascript
group('Diagnostico_01_Lentidao_SearchProducts', function () {
  const res = http.get(`${baseUrl}/search/products?q=Notebook&limit=10`, {
    tags: { name: 'SearchProducts' },
  });

  check(res, {
    'SearchProducts: status é 200': (r) => r.status === 200,
    'SearchProducts: latencia <= 400ms (SLO)': (r) => r.timings.duration <= 400,
  });
});
```

#### E. Métricas Coletadas no Teste K6 vs. SLO
```text
✓ { name:SearchProducts } status 200......: 100%
✗ { name:SearchProducts } duração média...: 1.68s (1680 ms) [SLO: <= 400 ms] -> VIOLADO
✗ { name:SearchProducts } percentil 90....: 2.00s (2000 ms)
✗ { name:SearchProducts } percentil 95....: 2.00s (2000 ms)
✗ { name:SearchProducts } máximo..........: 2.00s (2000 ms)
✗ Check 'latencia <= 400ms (SLO)' falhou em: 84% das requisições sob carga
```

---

### Defeito 2: `POST /orders` — Taxa de Erro Crítica HTTP 503 (Abrupt Errors)

#### A. Descrição do Defeito
Quando a taxa de requisições ao sistema ultrapassa **10 requisições por segundo**, o endpoint de fechamento de pedidos passa a falhar massivamente, retornando status `HTTP 503 Service Unavailable` com a mensagem `"Falha temporária ao processar a solicitação"`. A taxa de falhas atinge **90% a 100%**, violando catastrophicamente o SLO contratual de tolerância a 1% de erros.

#### B. Evidência no Código-Fonte da API
No arquivo `src/app.js`:
```javascript

app.post('/orders', auth, async (req, res, next) => {
  try {
    await applyProfile('abrupt-errors'); 
    const cart = db.carts.get(req.user.id) || [];
    ...
```

No arquivo `src/utils/performance.js`:
```javascript

if (profile === 'abrupt-errors') { 
  delay = 50; 
  errorChance = rate <= 10 ? 0 : 0.90; 
}
await wait(delay);
if (Math.random() < errorChance) { 
  const error = new Error('Falha temporária ao processar a solicitação'); 
  error.status = 503; 
  throw error; 
}
```

#### C. Requisição Realizada (cURL)
```bash
curl -X POST "http://localhost:3000/orders" \
  -H "Authorization: Bearer <TOKEN_JWT>" \
  -H "Content-Type: application/json"
```

#### D. Trecho do Script K6 de Reprodução
Arquivo `test/k6/scenarios/bonusDiagnostic.js`:
```javascript
group('Diagnostico_03_Erros_CreateOrder', function () {
  cartService.addItemToCart(baseUrl, token, 1, 1);

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'CreateOrder' },
  };

  const res = http.post(`${baseUrl}/orders`, null, params);

  check(res, {
    'CreateOrder: sem erro 503 da aplicacao': (r) => r.status !== 503,
    'CreateOrder: status esperado 201': (r) => r.status === 201,
  });
});
```

#### E. Métricas Coletadas no Teste K6 vs. SLO
```text
✗ http_req_failed{name:CreateOrder}.......: 100.00% [SLO: <= 1%] -> VIOLADO EM 100x
✗ Respostas HTTP 503 da aplicação.........: 353 erros de 393 requisições (90% falhas 503)
✗ Check 'sem erro 503 da aplicacao'.......: 90% de taxa de reprovação
```

---

### Defeitos Adicionais Mapeados (3 e 4)

#### Defeito 3: `GET /products` — Degradação Gradual de Latência
- **Perfil na API:** `applyProfile('gradual-latency')`
- **Regra:**
  - Rate ≤ 30 RPS: 50 ms
  - Rate ≤ 60 RPS: 200 ms
  - Rate ≤ 100 RPS: **800 ms (Acima do SLO)**
  - Rate > 100 RPS: **2500 ms (Mais de 6x acima do SLO)**
- **Métrica Medida:** Duração máxima observada de **2.50 segundos (2500 ms)**. Check de latência reprovado em 68% das amostras sob carga.

#### Defeito 4: `GET /orders` — Taxa de Erro Gradual HTTP 503
- **Perfil na API:** `applyProfile('gradual-errors')`
- **Regra:**
  - Rate > 30 RPS: 15% de erro 503
  - Rate > 60 RPS: 30% de erro 503
  - Rate > 100 RPS: 80% de erro 503
- **Métrica Medida:** Taxa de falha real medida de **60.05%** de erros 503 (SLO é ≤ 1%).

---

## 3. Matriz de Confrontação: Métricas Observadas vs. SLOs

| Endpoint | Método | Métrica / Indicador | SLO Contratual | Valor Medido K6 | Status / Veredito |
| :--- | :---: | :--- | :---: | :---: | :---: |
| `/search/products` | `GET` | Latência Média | ≤ 400 ms | **1680.00 ms (1.68s)** | ❌ **REPROVADO (+320%)** |
| `/search/products` | `GET` | Percentil 95 (p95) | ≤ 800 ms | **2000.00 ms (2.00s)** | ❌ **REPROVADO (+150%)** |
| `/orders` | `POST` | Taxa de Erros (HTTP 503) | ≤ 1.0 % | **100.00 %** | ❌ **REPROVADO (100x)** |
| `/orders` | `GET` | Taxa de Erros (HTTP 503) | ≤ 1.0 % | **60.05 %** | ❌ **REPROVADO (60x)** |
| `/products` | `GET` | Latência Máxima | ≤ 400 ms | **2500.00 ms (2.50s)** | ❌ **REPROVADO (+525%)** |

---

## 4. Evidências Anexadas e Relatórios

Os relatórios completos da execução de diagnóstico foram gerados e salvos no projeto:

1. **Dashboard Web Oficial K6:** `test/k6/reports/relatorio_web_dashboard.html`  
   Dashboard interativo gerado nativamente pelo K6 com gráficos temporais de RPS, latência e VUs.
2. **Relatório Visual do K6-Reporter:** `test/k6/reports/relatorio_bonus_diagnostico.html`  
   Relatório consolidado com cartões de thresholds cruzados, checagens com falha e métricas customizadas.
3. **Métricas em JSON Estruturado:** `test/k6/reports/relatorio_bonus_summary.json`  
   Dump com todas as séries estatísticas da execução para auditoria.

---

## 5. Recomendações Técnicas para Engenharia de Software

1. **Remoção de Bloqueios Síncronos e Delays Artificiais:**
   - Eliminar as chamadas ao utilitário `applyProfile` nas rotas `/search/products`, `/products`, `/orders`.
2. **Implementação de Cache Distribuído (Redis):**
   - A rota de busca `/search/products` e listagem de catálogo `/products` devem utilizar camada de cache para termos frequentes, evitando reprocessamento na memória do Node.js.
3. **Resiliência e Fila de Mensageria para Checkout:**
   - O endpoint `POST /orders` deve responder rapidamente de forma assíncrona desacoplado via fila (ex: RabbitMQ/SQS), retornando `202 Accepted` em vez de falhar com `503` quando o tráfego aumenta.
4. **Dimensionamento Horizontal / Clustering:**
   - O Node.js é single-threaded. Utilizar modo cluster ou réplicas conteinerizadas atrás de um Load Balancer para distribuir as conexões.
