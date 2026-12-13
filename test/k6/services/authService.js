/**
 * ============================================================================
 * SERVIÇO DE AUTENTICAÇÃO - K6
 * ============================================================================
 * Conceito K6: Modularização de testes / Checks / Métricas Customizadas /
 * Geração dinâmica e Reaproveitamento de dados.
 */

import http from 'k6/http';
import { check } from 'k6';
import { loginDuration, registeredUsersCounter, lastHttpStatusGauge } from '../metrics/customMetrics.js';

/**
 * Cadastra um novo usuário com dados dinâmicos únicos.
 *
 * @param {string} baseUrl
 * @param {Object} userData - { name, email, password }
 * @returns {Object} Resposta HTTP do k6
 */
export function registerUser(baseUrl, userData) {
  const payload = JSON.stringify(userData);
  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'AuthRegister' },
  };

  const res = http.post(`${baseUrl}/auth/register`, payload, params);

  lastHttpStatusGauge.add(res.status);

  check(res, {
    'Register: status é 201': (r) => r.status === 201,
    'Register: id do usuário retornado': (r) => {
      try {
        return r.json('user.id') !== undefined;
      } catch (e) {
        return false;
      }
    },
  });

  if (res.status === 201) {
    registeredUsersCounter.add(1);
  }

  return res;
}

/**
 * Autentica um usuário e extrai o JWT Token gerado.
 * Conceito: Reaproveitamento de dados de outra request (extração de token).
 *
 * @param {string} baseUrl
 * @param {string} email
 * @param {string} password
 * @returns {{ res: Object, token: string|null }}
 */
export function login(baseUrl, email, password) {
  const payload = JSON.stringify({ email, password });
  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'AuthLogin' },
  };

  const start = Date.now();
  const res = http.post(`${baseUrl}/auth/login`, payload, params);
  loginDuration.add(Date.now() - start);
  lastHttpStatusGauge.add(res.status);

  let token = null;
  const isSuccess = check(res, {
    'Login: status é 200': (r) => r.status === 200,
    'Login: token JWT retornado': (r) => {
      try {
        const body = r.json();
        token = body.token || null;
        return typeof token === 'string' && token.length > 0;
      } catch (e) {
        return false;
      }
    },
  });

  return { res, token: isSuccess ? token : null };
}

/**
 * Consulta perfil do usuário autenticado usando o token JWT reaproveitado.
 *
 * @param {string} baseUrl
 * @param {string} token
 * @returns {Object} Resposta HTTP do k6
 */
export function getMe(baseUrl, token) {
  const params = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { name: 'AuthMe' },
  };

  const res = http.get(`${baseUrl}/auth/me`, params);
  lastHttpStatusGauge.add(res.status);

  check(res, {
    'AuthMe: status é 200': (r) => r.status === 200,
    'AuthMe: email retornado': (r) => {
      try {
        return r.json('user.email') !== undefined;
      } catch (e) {
        return false;
      }
    },
  });

  return res;
}
