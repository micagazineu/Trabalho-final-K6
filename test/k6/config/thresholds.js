

export const standardThresholds = {
  
  http_req_failed: [
    {
      threshold: 'rate < 0.01',
      abortOnFail: false,
    },
  ],

  
  http_req_duration: [
    {
      threshold: 'avg < 400',
      abortOnFail: false,
    },
    {
      threshold: 'p(95) < 800',
      abortOnFail: false,
    },
  ],

  
  checks: ['rate > 0.95'],

  
  'http_req_duration{name:AuthLogin}': ['avg < 400'],
  'http_req_duration{name:ListProducts}': ['avg < 400'],
  'http_req_duration{name:SearchProducts}': ['avg < 400'],
  'http_req_duration{name:AddToCart}': ['avg < 400'],
  'http_req_duration{name:CreateOrder}': ['avg < 400'],

  
  custom_login_duration: ['avg < 400'],
  custom_search_duration: ['avg < 400'],
  custom_order_success_rate: ['rate > 0.90'],
};


export const diagnosticThresholds = {
  http_req_failed: ['rate < 0.01'],
  http_req_duration: ['avg < 400'],
  'http_req_duration{name:SearchProducts}': ['avg < 400'],
  'http_req_duration{name:CreateOrder}': ['avg < 400'],
  'http_req_failed{name:CreateOrder}': ['rate < 0.01'],
  'http_req_failed{name:GetOrders}': ['rate < 0.01'],
};

export default standardThresholds;
