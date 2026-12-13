

import { Trend, Rate, Counter, Gauge } from 'k6/metrics';


export const loginDuration = new Trend('custom_login_duration', true);
export const searchDuration = new Trend('custom_search_duration', true);
export const orderCreationDuration = new Trend('custom_order_creation_duration', true);

export const orderSuccessRate = new Rate('custom_order_success_rate');
export const searchSuccessRate = new Rate('custom_search_success_rate');


export const cartItemsCounter = new Counter('custom_cart_items_added_total');
export const registeredUsersCounter = new Counter('custom_users_registered_total');


export const lastHttpStatusGauge = new Gauge('custom_last_http_status');
export const lastOrderValueGauge = new Gauge('custom_last_order_value');
