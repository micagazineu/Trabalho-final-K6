/**
 * ============================================================================
 * SERVIÇO DE CARRINHO DE COMPRAS - K6
 * ============================================================================
 * Conceito K6: Modularização de testes / Reaproveitamento de dados (Token JWT
 * e ProductId extraídos) / Checks / Métricas Customizadas (Counter).
 */

import http from 'k6/http';
import { check } from 'k6';
import { cartItemsCounter, lastHttpStatusGauge } from '../metrics/customMetrics.js';

/**
 * Consulta itens do carrinho do usuário autenticado.
 *
 * @param {string} baseUrl
 * @param {string} token
 * @returns {Object} Resposta HTTP do k6
 */
export function getCart(baseUrl, token) {
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'GetCart' },
  };

  const res = http.get(`${baseUrl}/cart`, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'GetCart: status é 200': (r) => r.status === 200,
  });

  return res;
}

/**
 * Adiciona um produto ao carrinho.
 * Conceito: Reaproveitamento de dados de outra request (productId e token).
 *
 * @param {string} baseUrl
 * @param {string} token
 * @param {number} productId
 * @param {number} quantity
 * @returns {Object} Resposta HTTP do k6
 */
export function addItemToCart(baseUrl, token, productId, quantity = 1) {
  const payload = JSON.stringify({ productId: Number(productId), quantity: Number(quantity) });
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'AddToCart' },
  };

  const res = http.post(`${baseUrl}/cart/items`, payload, params);
  lastHttpStatusGauge.add(res.status);

  const isSuccess = check(res, {
    'AddToCart: status é 201': (r) => r.status === 201,
    'AddToCart: carrinho possui itens': (r) => {
      try {
        const items = r.json('items');
        return Array.isArray(items) && items.length > 0;
      } catch (e) {
        return false;
      }
    },
  });

  if (isSuccess) {
    cartItemsCounter.add(quantity);
  }

  return res;
}

/**
 * Esvazia o carrinho do usuário.
 *
 * @param {string} baseUrl
 * @param {string} token
 * @returns {Object} Resposta HTTP do k6
 */
export function clearCart(baseUrl, token) {
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    tags: { name: 'ClearCart' },
  };

  const res = http.del(`${baseUrl}/cart`, null, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'ClearCart: status é 204': (r) => r.status === 204,
  });

  return res;
}
