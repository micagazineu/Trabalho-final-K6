/**
 * Gerador dinâmico de dados únicos para o teste K6.
 */

/**
 * Gera um objeto de usuário com e-mail garantidamente único.
 *
 * @param {number} vu - Identificador do VU (padrão __VU)
 * @param {number} iter - Identificador da iteração (padrão __ITER)
 * @returns {Object} Dados do usuário { name, email, password }
 */
export function generateUniqueUser(vu = __VU, iter = __ITER) {
  const timestamp = Date.now();
  const randomSuffix = Math.floor(Math.random() * 1000000);

  return {
    name: `Usuario VU${vu}_IT${iter}_${randomSuffix}`,
    email: `k6_user_${timestamp}_v${vu}_i${iter}_${randomSuffix}@ecommerce.local`,
    password: 'Password@123',
  };
}

/**
 * Gera dados dinâmicos para criação de produto único.
 *
 * @param {number} categoryId - ID da categoria associada
 * @returns {Object} Dados do produto { name, description, categoryId, price, stock }
 */
export function generateUniqueProduct(categoryId = 1) {
  const timestamp = Date.now();
  const randomSuffix = Math.floor(Math.random() * 10000);

  return {
    name: `Produto K6 ${timestamp}-${randomSuffix}`,
    description: `Produto gerado dinamicamente para teste de carga em ${new Date().toISOString()}`,
    categoryId: Number(categoryId),
    price: Number((Math.random() * 500 + 10).toFixed(2)),
    stock: Math.floor(Math.random() * 100) + 20,
  };
}

/**
 * Gera um número randômico entre min e max para simulação de think time.
 *
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
