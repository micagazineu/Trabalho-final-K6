/**
 * ============================================================================
 * SERVIÇO DE PRODUTOS E CATÁLOGO - K6
 * ============================================================================
 * Conceito K6: Modularização de testes / SharedArray (Data-Driven Test) /
 * Checks / Métricas Customizadas.
 */

import http from 'k6/http';
import { check } from 'k6';
import { SharedArray } from 'k6/data';
import { searchDuration, searchSuccessRate, lastHttpStatusGauge } from '../metrics/customMetrics.js';

/**
 * Conceito: Leitura e utilização de massa de dados de teste de arquivo externo
 * através de SharedArray (Data Driven Test).
 * A massa é carregada em memória apenas uma vez e compartilhada de forma
 * somente-leitura entre todos os VUs, economizando memória RAM.
 */
export const searchTermsData = new SharedArray('search_terms_dataset', function () {
  return JSON.parse(open('../data/search_terms.json'));
});

/**
 * Lista produtos com suporte a paginação.
 *
 * @param {string} baseUrl
 * @param {number} page
 * @param {number} limit
 * @returns {Object} Resposta HTTP do k6
 */
export function listProducts(baseUrl, page = 1, limit = 10) {
  const params = {
    tags: { name: 'ListProducts' },
  };

  const res = http.get(`${baseUrl}/products?page=${page}&limit=${limit}`, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'ListProducts: status é 200': (r) => r.status === 200,
    'ListProducts: contém lista de itens': (r) => {
      try {
        const json = r.json();
        return Array.isArray(json.items) && json.items.length > 0;
      } catch (e) {
        return false;
      }
    },
  });

  return res;
}

/**
 * Executa busca de produtos utilizando termo de busca do SharedArray.
 *
 * @param {string} baseUrl
 * @param {Object} termObj - { term, category, minPrice, maxPrice }
 * @returns {Object} Resposta HTTP do k6
 */
export function searchProducts(baseUrl, termObj) {
  const q = encodeURIComponent(termObj?.term || 'Notebook');
  const cat = encodeURIComponent(termObj?.category || 'Computers');
  const url = `${baseUrl}/search/products?q=${q}&category=${cat}&page=1&limit=10`;

  const params = {
    tags: { name: 'SearchProducts' },
  };

  const start = Date.now();
  const res = http.get(url, params);
  const duration = Date.now() - start;

  searchDuration.add(duration);
  lastHttpStatusGauge.add(res.status);

  const isSuccess = check(res, {
    'SearchProducts: status é 200': (r) => r.status === 200,
    'SearchProducts: resposta contém estrutura paginada': (r) => {
      try {
        const json = r.json();
        return json.page !== undefined && Array.isArray(json.items);
      } catch (e) {
        return false;
      }
    },
  });

  searchSuccessRate.add(isSuccess);

  return res;
}

/**
 * Consulta categorias disponíveis na API.
 *
 * @param {string} baseUrl
 * @returns {Object} Resposta HTTP do k6
 */
export function getCategories(baseUrl) {
  const params = {
    tags: { name: 'GetCategories' },
  };

  const res = http.get(`${baseUrl}/categories`, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'Categories: status é 200': (r) => r.status === 200,
    'Categories: possui lista de categorias': (r) => {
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
 * Consulta o estoque de um produto específico.
 *
 * @param {string} baseUrl
 * @param {number} productId
 * @returns {Object} Resposta HTTP do k6
 */
export function getProductStock(baseUrl, productId) {
  const params = {
    tags: { name: 'GetProductStock' },
  };

  const res = http.get(`${baseUrl}/products/${productId}/stock`, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'Stock: status é 200': (r) => r.status === 200,
    'Stock: campo stock é numérico': (r) => {
      try {
        return typeof r.json('stock') === 'number';
      } catch (e) {
        return false;
      }
    },
  });

  return res;
}
