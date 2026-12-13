/**
 * ============================================================================
 * CENÁRIO: MODELO ABERTO (OPEN SYSTEM MODEL - THROUGHPUT / ARRIVAL-RATE)
 * ============================================================================
 * Conceitos K6 aplicados:
 * - Aplicação de carga com modelo aberto (executor: constant-arrival-rate)
 * - Leitura de massa de teste externa via SharedArray (Data-Driven Test)
 * - Checks
 * - Reaproveitamento de dados de outra request (Token de autenticação e busca)
 * - Think Time (sleep)
 * - Modularização de testes
 */

import { group, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { ENV } from '../config/environment.js';
import { randomBetween } from '../data/dynamicData.js';
import * as authService from '../services/authService.js';
import * as productService from '../services/productService.js';
import { openModelScenario } from '../config/options.js';
import { standardThresholds } from '../config/thresholds.js';
import { handleSummaryReport } from '../support/reporter.js';

/**
 * Conceito: Leitura e utilização de massa de dados de teste de arquivo externo
 * através de SharedArray (Data Driven Test).
 * Carregamento eficiente de usuários pré-cadastrados para testes orientados a dados.
 */
export const usersData = new SharedArray('users_dataset', function () {
  return JSON.parse(open('../data/users.json'));
});

// Opções para permitir execução deste arquivo de forma isolada (k6 run test/k6/scenarios/openModel.js)
export const options = {
  scenarios: {
    open_model: openModelScenario,
  },
  thresholds: standardThresholds,
};

/**
 * Fluxo de consulta e autenticação sob taxa constante de chegadas (Modelo Aberto).
 * A taxa de requisições é fixa e independente do tempo de resposta do servidor.
 *
 * @param {Object} [data] - Dados pré-computados vindos da função setup()
 */
export function openModelWorkflow(data) {
  const baseUrl = data?.baseUrl || ENV.BASE_URL;

  // DATA DRIVEN: Seleciona um usuário da massa externa usando índice circular
  const user = usersData[__ITER % usersData.length];

  // DATA DRIVEN: Seleciona um termo de busca da massa externa usando índice circular
  const searchTerm = productService.searchTermsData[__ITER % productService.searchTermsData.length];

  let token = null;

  // GRUPO 1: AUTENTICAÇÃO DATA-DRIVEN
  group('01_Autenticacao_DataDriven', function () {
    const loginResult = authService.login(baseUrl, user.email, user.password);

    // REAPROVEITAMENTO DE DADOS: Extração do token retornado
    token = loginResult.token;

    if (token) {
      authService.getMe(baseUrl, token);
    }
  });

  // THINK TIME
  sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

  // GRUPO 2: BUSCA NO CATÁLOGO DATA-DRIVEN
  group('02_Busca_DataDriven', function () {
    // Consulta categorias públicas
    productService.getCategories(baseUrl);

    // Executa busca com o termo extraído do SharedArray
    productService.searchProducts(baseUrl, searchTerm);
  });
}

// Exportação padrão para permitir execução direta do arquivo
export default function (data) {
  openModelWorkflow(data);
}

export function handleSummary(data) {
  return handleSummaryReport(data, 'Relatório K6 - Modelo Aberto');
}
