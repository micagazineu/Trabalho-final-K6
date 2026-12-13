/**
 * ============================================================================
 * CENÁRIO: MODELO FECHADO (CLOSED SYSTEM MODEL - VUS)
 * ============================================================================
 * Conceitos K6 aplicados:
 * - Aplicação de carga com modelo fechado (executor: ramping-vus)
 * - Rampup e Rampdown (stages)
 * - Think Time (sleep)
 * - Checks
 * - Geração dinâmica de dados únicos (generateUniqueUser)
 * - Reaproveitamento de dados de outra request (Token JWT, ProductId, OrderId)
 * - Modularização de testes
 */

import { group, sleep } from 'k6';
import { ENV } from '../config/environment.js';
import { generateUniqueUser, randomBetween } from '../data/dynamicData.js';
import * as authService from '../services/authService.js';
import * as productService from '../services/productService.js';
import * as cartService from '../services/cartService.js';
import * as orderService from '../services/orderService.js';
import { closedModelScenario } from '../config/options.js';
import { standardThresholds } from '../config/thresholds.js';
import { handleSummaryReport } from '../support/reporter.js';

// Opções para permitir execução deste arquivo de forma isolada (k6 run test/k6/scenarios/closedModel.js)
export const options = {
  scenarios: {
    closed_model: closedModelScenario,
  },
  thresholds: standardThresholds,
};

/**
 * Fluxo transacional completo de um comprador (Modelo Fechado).
 * O Virtual User executa uma sequência lógica com pausas reais (think time).
 *
 * @param {Object} [data] - Dados pré-computados vindos da função setup()
 */
export function closedModelWorkflow(data) {
  const baseUrl = data?.baseUrl || ENV.BASE_URL;

  // 1. GERAÇÃO DINÂMICA DE DADOS ÚNICOS (E-mail que não pode ser repetido)
  const newUser = generateUniqueUser(__VU, __ITER);

  let userToken = null;
  let selectedProductId = null;
  let createdOrderId = null;

  // GRUPO 1: CADASTRO E AUTENTICAÇÃO
  group('01_Cadastro_e_Autenticacao', function () {
    // Cadastro de novo usuário
    authService.registerUser(baseUrl, newUser);

    // THINK TIME: Pausa simulando o usuário digitando credenciais
    sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

    // Login do usuário recém-cadastrado
    const loginResult = authService.login(baseUrl, newUser.email, newUser.password);

    // REAPROVEITAMENTO DE DADOS: Extrai token da resposta do login
    userToken = loginResult.token;

    // Valida acesso à rota protegida /auth/me usando o token reaproveitado
    if (userToken) {
      authService.getMe(baseUrl, userToken);
    }
  });

  // THINK TIME entre navegações
  sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

  // GRUPO 2: NAVEGAÇÃO NO CATÁLOGO DE PRODUTOS
  group('02_Navegacao_Catalogo', function () {
    // Lista os produtos disponíveis
    const productsRes = productService.listProducts(baseUrl, 1, 10);

    // REAPROVEITAMENTO DE DADOS: Extrai um productId real retornado na listagem
    try {
      const items = productsRes.json('items');
      if (Array.isArray(items) && items.length > 0) {
        selectedProductId = items[0].id;
      }
    } catch (e) {
      selectedProductId = 1;
    }

    // Consulta estoque do produto selecionado
    if (selectedProductId) {
      productService.getProductStock(baseUrl, selectedProductId);
    }
  });

  // THINK TIME: Usuário decide comprar e adiciona ao carrinho
  sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

  // GRUPO 3: CARRINHO E CHECKOUT
  group('03_Carrinho_e_Checkout', function () {
    if (!userToken || !selectedProductId) {
      return;
    }

    // REAPROVEITAMENTO DE DADOS: Utiliza userToken e selectedProductId obtidos anteriormente
    cartService.addItemToCart(baseUrl, userToken, selectedProductId, 1);

    // THINK TIME antes de finalizar o pedido
    sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));

    // Finaliza pedido a partir dos itens do carrinho
    const orderResult = orderService.createOrder(baseUrl, userToken);

    // REAPROVEITAMENTO DE DADOS: Extrai o orderId do pedido criado
    if (orderResult.order && orderResult.order.id) {
      createdOrderId = orderResult.order.id;

      // Consulta o pedido criado pelo seu ID
      orderService.getOrderById(baseUrl, userToken, createdOrderId);
    }
  });

  // THINK TIME final da iteração
  sleep(randomBetween(ENV.THINK_TIME_MIN, ENV.THINK_TIME_MAX));
}

// Exportação padrão para permitir execução direta do arquivo
export default function (data) {
  closedModelWorkflow(data);
}

export function handleSummary(data) {
  return handleSummaryReport(data, 'Relatório K6 - Modelo Fechado');
}
