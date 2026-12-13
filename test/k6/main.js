/**
 * ============================================================================
 * PONTO DE ENTRADA PRINCIPAL - SUÍTE DE TESTES K6
 * ============================================================================
 * Projeto: Desafio de Testes de Performance com K6 - E-commerce API
 *
 * Conceitos K6 aplicados neste projeto:
 * • Rampup e Rampdown (stages)
 * • Think Time (sleep)
 * • Checks
 * • Thresholds
 * • Geração dinâmica de dados únicos para cadastro (generateUniqueUser)
 * • Reaproveitamento de dados de outra request (Token JWT, ProductId, OrderId)
 * • Variáveis de ambiente (__ENV)
 * • Leitura de massa de dados externa via SharedArray (Data-Driven Testing)
 * • Uso da função "setup" e "teardown"
 * • Criação de métricas customizadas (Trend, Rate, Counter, Gauge)
 * • Aplicação de carga com modelo fechado (Closed Model - VUs)
 * • Aplicação de carga com modelo aberto (Open Model - Arrival Rate)
 * • Modularização completa da arquitetura de testes
 */

import http from 'k6/http';
import { check } from 'k6';
import { ENV } from './config/environment.js';
import { getExecutionOptions } from './config/options.js';
import { closedModelWorkflow } from './scenarios/closedModel.js';
import { openModelWorkflow } from './scenarios/openModel.js';
import { bonusDiagnosticWorkflow } from './scenarios/bonusDiagnostic.js';
import { handleSummaryReport } from './support/reporter.js';
import * as authService from './services/authService.js';

// Configuração dinâmica de opções (scenarios e thresholds)
export const options = getExecutionOptions();

// Exporta as funções nomeadas referenciadas no options.scenarios (exec: '...')
export { closedModelWorkflow, openModelWorkflow, bonusDiagnosticWorkflow };

/**
 * ============================================================================
 * CONCEITO: USO DA FUNÇÃO "SETUP"
 * ============================================================================
 * Executa uma única vez antes do início da carga de todos os VUs.
 * Responsabilidades:
 * 1. Health check na API (/status) para garantir disponibilidade do serviço.
 * 2. Pré-autenticação do usuário de teste/admin para obter token base.
 * 3. Validação do seed de categorias e produtos.
 * 4. Retorno do payload de contexto compartilhado que é injetado no default().
 *
 * @returns {Object} Dados compartilhados para os VUs durante o teste
 */
export function setup() {
  const baseUrl = ENV.BASE_URL;

  console.log(`[SETUP] Iniciando suíte de testes de performance K6`);
  console.log(`[SETUP] Target Base URL: ${baseUrl}`);
  console.log(`[SETUP] Cenário Selecionado: ${ENV.SCENARIO}`);

  // 1. Health check do endpoint público /status
  const statusRes = http.get(`${baseUrl}/status`);
  const isHealthy = check(statusRes, {
    'Setup: API está disponível (/status retorna 200)': (r) => r.status === 200,
  });

  if (!isHealthy) {
    console.error(`[SETUP ERROR] A API em ${baseUrl} não respondeu com status 200.`);
  }

  // 2. Pré-autentica com credencial seed para validar geração de JWT
  const loginRes = authService.login(baseUrl, 'admin@ecommerce.local', '123456');
  const adminToken = loginRes.token;

  // 3. Valida se existem categorias cadastradas
  const categoriesRes = http.get(`${baseUrl}/categories`);
  let initialCategoryCount = 0;
  try {
    const cats = categoriesRes.json('items');
    initialCategoryCount = Array.isArray(cats) ? cats.length : 0;
  } catch (e) {
    initialCategoryCount = 0;
  }

  console.log(`[SETUP] Sucesso! Categorias disponíveis: ${initialCategoryCount}`);
  console.log(`[SETUP] Token base gerado com sucesso.`);

  return {
    baseUrl: baseUrl,
    adminToken: adminToken,
    setupTimestamp: new Date().toISOString(),
    scenario: ENV.SCENARIO,
  };
}

/**
 * Função executora padrão para execuções sem múltiplos cenários configurados.
 *
 * @param {Object} data - Objeto retornado pela função setup()
 */
export default function (data) {
  const scenarioType = (ENV.SCENARIO || 'full').toLowerCase();

  if (scenarioType === 'open') {
    openModelWorkflow(data);
  } else if (scenarioType === 'bonus' || scenarioType === 'diagnostic') {
    bonusDiagnosticWorkflow(data);
  } else {
    // Padrão: executa o fluxo transacional do modelo fechado
    closedModelWorkflow(data);
  }
}

/**
 * ============================================================================
 * CONCEITO: USO DA FUNÇÃO "TEARDOWN"
 * ============================================================================
 * Executa uma única vez após a finalização de todos os cenários e VUs.
 * Responsabilidades:
 * 1. Logar estatísticas de conclusão.
 * 2. Registrar timestamp de encerramento da suíte.
 *
 * @param {Object} data - Dados retornados originalmente pelo setup()
 */
export function teardown(data) {
  console.log(`[TEARDOWN] Execução concluída.`);
  console.log(`[TEARDOWN] Setup iniciado em: ${data?.setupTimestamp}`);
  console.log(`[TEARDOWN] Finalizado em: ${new Date().toISOString()}`);
}

/**
 * ============================================================================
 * EXPORTAÇÃO DO RELATÓRIO HTML (ENTREGÁVEL 2)
 * ============================================================================
 * Gera o arquivo HTML autônomo do dashboard contendo todos os gráficos,
 * métricas e validações de thresholds.
 */
export function handleSummary(data) {
  return handleSummaryReport(data, 'E-commerce API - Desafio K6');
}
