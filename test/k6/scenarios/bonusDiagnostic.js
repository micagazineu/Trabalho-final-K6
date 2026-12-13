/**
 * ============================================================================
 * CENÁRIO BÔNUS: DIAGNÓSTICO DE DEFEITOS E GARGALOS DE PERFORMANCE
 * ============================================================================
 * Objetivo: Identificar e provar empiricamente os endpoints com lentidão
 * e erros acima do esperado segundo os SLOs contratuais:
 *
 * SLOs do Desafio:
 * • Latência/Duração média das requests de até 400ms
 * • 1% de erros da aplicação
 *
 * Endpoints Diagnosticados:
 * 1) GET /search/products:
 *    Perfil 'abrupt-latency': com taxa > 60 req/s, latência atinge ~2000ms (SLO 400ms violado).
 *
 * 2) POST /orders:
 *    Perfil 'abrupt-errors': com taxa > 10 req/s, gera 90% de erro 503 (SLO 1% violado).
 *
 * 3) GET /products:
 *    Perfil 'gradual-latency': com taxa > 60 req/s, delay sobe para 800ms a 2500ms (SLO 400ms violado).
 *
 * 4) GET /orders:
 *    Perfil 'gradual-errors': com taxa > 30 req/s, taxa de erro varia de 15% a 80% (SLO 1% violado).
 */

import { group } from 'k6';
import http from 'k6/http';
import { check } from 'k6';
import { ENV } from '../config/environment.js';
import * as authService from '../services/authService.js';
import * as cartService from '../services/cartService.js';
import { bonusDiagnosticScenario } from '../config/options.js';
import { diagnosticThresholds } from '../config/thresholds.js';
import { handleSummaryReport } from '../support/reporter.js';

export const options = {
  scenarios: {
    bonus_diagnostic: bonusDiagnosticScenario,
  },
  thresholds: diagnosticThresholds,
};

/**
 * Setup para obter token de autenticação e injetar nos VUs.
 */
export function setup() {
  const baseUrl = ENV.BASE_URL;
  const loginRes = authService.login(baseUrl, 'admin@ecommerce.local', '123456');
  const token = loginRes.token;

  return { baseUrl, adminToken: token, token };
}

/**
 * Workflow de diagnóstico que estressa simultaneamente os endpoints vulneráveis.
 *
 * @param {Object} data - Dados compartilhados pelo setup()
 */
export function bonusDiagnosticWorkflow(data) {
  const baseUrl = data?.baseUrl || ENV.BASE_URL;
  const token = data?.adminToken || data?.token;

  // 1. Diagnóstico de Latência: GET /search/products
  group('Diagnostico_01_Lentidao_SearchProducts', function () {
    const res = http.get(`${baseUrl}/search/products?q=Notebook&limit=10`, {
      tags: { name: 'SearchProducts' },
    });

    check(res, {
      'SearchProducts: status é 200': (r) => r.status === 200,
      'SearchProducts: latencia <= 400ms (SLO)': (r) => r.timings.duration <= 400,
    });
  });

  // 2. Diagnóstico de Latência Gradual: GET /products
  group('Diagnostico_02_Lentidao_ListProducts', function () {
    const res = http.get(`${baseUrl}/products?page=1&limit=20`, {
      tags: { name: 'ListProducts' },
    });

    check(res, {
      'ListProducts: status é 200': (r) => r.status === 200,
      'ListProducts: latencia <= 400ms (SLO)': (r) => r.timings.duration <= 400,
    });
  });

  // 3. Diagnósticos de Taxa de Erro: POST /orders e GET /orders
  if (token) {
    // Adiciona item para que o carrinho não fique vazio
    cartService.addItemToCart(baseUrl, token, 1, 1);

    group('Diagnostico_03_Erros_CreateOrder', function () {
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

    group('Diagnostico_04_Erros_GetOrders', function () {
      const params = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        tags: { name: 'GetOrders' },
      };

      const res = http.get(`${baseUrl}/orders`, params);

      check(res, {
        'GetOrders: sem erro 503 da aplicacao': (r) => r.status !== 503,
        'GetOrders: status é 200': (r) => r.status === 200,
      });
    });
  }
}

export default function (data) {
  bonusDiagnosticWorkflow(data);
}

export function handleSummary(data) {
  return handleSummaryReport(data, 'Relatório K6 - Diagnóstico de Gargalos (Bônus)');
}
