

import { standardThresholds, diagnosticThresholds } from './thresholds.js';
import { ENV } from './environment.js';


export const closedModelScenario = {
  executor: 'ramping-vus',
  startVUs: 1,
  stages: [
    { duration: '10s', target: 5 },  // Ramp-up inicial
    { duration: '20s', target: 15 }, // Ramp-up para pico nominal
    { duration: '20s', target: 15 }, // Plateau / Estabilidade
    { duration: '10s', target: 0 },  // Ramp-down
  ],
  gracefulRampDown: '5s',
  exec: 'closedModelWorkflow',
};


export const openModelScenario = {
  executor: 'constant-arrival-rate',
  rate: 10, 
  timeUnit: '1s',
  duration: '30s',
  preAllocatedVUs: 10, 
  maxVUs: 40,         
  gracefulStop: '5s',
  exec: 'openModelWorkflow',
};


export const bonusDiagnosticScenario = {
  executor: 'constant-arrival-rate',
  rate: 65, 
  timeUnit: '1s',
  duration: '15s',
  preAllocatedVUs: 25,
  maxVUs: 80,
  gracefulStop: '5s',
  exec: 'bonusDiagnosticWorkflow',
};


export function getExecutionOptions() {
  const scenarioType = (ENV.SCENARIO || 'full').toLowerCase();

  let scenarios = {};
  let thresholds = standardThresholds;

  if (scenarioType === 'closed') {
    scenarios = { closed_model: closedModelScenario };
  } else if (scenarioType === 'open') {
    scenarios = { open_model: openModelScenario };
  } else if (scenarioType === 'bonus' || scenarioType === 'diagnostic') {
    scenarios = { bonus_diagnostic: bonusDiagnosticScenario };
    thresholds = diagnosticThresholds;
  } else {
    
    scenarios = {
      closed_model_vus: closedModelScenario,
      open_model_throughput: {
        ...openModelScenario,
        startTime: '65s', 
      },
    };
  }

  return {
    scenarios,
    thresholds,
  };
}

export default getExecutionOptions;
