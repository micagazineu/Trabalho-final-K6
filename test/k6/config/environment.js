

export const ENV = {
  
  BASE_URL: __ENV.BASE_URL || 'http://localhost:3000',


  SCENARIO: __ENV.SCENARIO || 'full',

  
  VUS: parseInt(__ENV.VUS || '10', 10),

  
  DURATION: __ENV.DURATION || '30s',

  
  THINK_TIME_MIN: parseFloat(__ENV.THINK_TIME_MIN || '1'),
  THINK_TIME_MAX: parseFloat(__ENV.THINK_TIME_MAX || '2'),
};

export default ENV;
