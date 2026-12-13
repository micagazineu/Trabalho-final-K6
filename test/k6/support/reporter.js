/**
 * ============================================================================
 * GERADOR DE RELATÓRIOS HTML E SUMÁRIO - K6
 * ============================================================================
 * Gera o arquivo HTML autônomo do dashboard de execução (Entregável 2 do desafio).
 * Utiliza o bundle k6-reporter local para garantir funcionamento 100% offline.
 */

import { htmlReport } from './k6-reporter.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';

/**
 * Função utilitária para geração de relatórios no handleSummary do k6.
 *
 * @param {Object} data - Objeto de métricas gerado pelo K6
 * @param {string} [title] - Título customizado do relatório
 * @returns {Object} Mapa de arquivos gerados e saída no terminal
 */
export function handleSummaryReport(data, title = 'E-commerce API - Relatório de Performance K6') {
  return {
    'test/k6/reports/relatorio_k6.html': htmlReport(data, {
      title: title,
    }),
    'test/k6/reports/summary.json': JSON.stringify(data, null, 2),
    stdout: textSummary(data, { indent: ' ', enableColors: true }),
  };
}

export default handleSummaryReport;
