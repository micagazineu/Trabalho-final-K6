/**
 * ============================================================================
 * SERVIÇO DE PEDIDOS (ORDERS) - K6
 * ============================================================================
 * Conceito K6: Modularização de testes / Checks / Métricas Customizadas /
 * Reaproveitamento de dados (Token JWT e Order ID extraído).
 */

import http from 'k6/http';
import { check } from 'k6';
import {
  orderCreationDuration,
  orderSuccessRate,
  lastHttpStatusGauge,
  lastOrderValueGauge,
} from '../metrics/customMetrics.js';

/**
 * Cria um pedido a partir dos itens do carrinho do usuário autenticado.
 *
 * @param {string} baseUrl
 * @param {string} token
 * @returns {{ res: Object, order: Object|null }}
 */
export function createOrder(baseUrl, token) {
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'CreateOrder' },
  };

  const start = Date.now();
  const res = http.post(`${baseUrl}/orders`, null, params);
  const duration = Date.now() - start;

  orderCreationDuration.add(duration);
  lastHttpStatusGauge.add(res.status);

  let order = null;
  const isSuccess = check(res, {
    'CreateOrder: status é 201': (r) => r.status === 201,
    'CreateOrder: id do pedido retornado': (r) => {
      try {
        order = r.json();
        return order && order.id !== undefined;
      } catch (e) {
        return false;
      }
    },
  });

  orderSuccessRate.add(isSuccess);

  if (isSuccess && order && typeof order.total === 'number') {
    lastOrderValueGauge.add(order.total);
  }

  return { res, order: isSuccess ? order : null };
}

/**
 * Lista pedidos realizados pelo usuário autenticado.
 *
 * @param {string} baseUrl
 * @param {string} token
 * @param {string} [statusFilter]
 * @returns {Object} Resposta HTTP do k6
 */
export function getOrders(baseUrl, token, statusFilter = '') {
  const url = statusFilter
    ? `${baseUrl}/orders?status=${encodeURIComponent(statusFilter)}`
    : `${baseUrl}/orders`;

  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    tags: { name: 'GetOrders' },
  };

  const res = http.get(url, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'GetOrders: status é 200': (r) => r.status === 200,
    'GetOrders: lista de pedidos retornada': (r) => {
      try {
        return Array.isArray(r.json('items'));
      } catch (e) {
        return false;
      }
    },
  });

  return res;
}

/**
 * Consulta detalhes de um pedido específico pelo seu ID.
 * Conceito: Reaproveitamento de dados de outra request (orderId gerado no POST /orders).
 *
 * @param {string} baseUrl
 * @param {string} token
 * @param {number} orderId
 * @returns {Object} Resposta HTTP do k6
 */
export function getOrderById(baseUrl, token, orderId) {
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    tags: { name: 'GetOrderById' },
  };

  const res = http.get(`${baseUrl}/orders/${orderId}`, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'GetOrderById: status é 200': (r) => r.status === 200,
    'GetOrderById: id do pedido confere': (r) => {
      try {
        return r.json('id') === Number(orderId);
      } catch (e) {
        return false;
      }
    },
  });

  return res;
}
