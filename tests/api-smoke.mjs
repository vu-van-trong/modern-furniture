import request from 'supertest';
import { app } from '../server/app.ts';

const health = await request(app).get('/api/health').expect(200);
if (health.body.ok !== true) throw new Error('Health endpoint returned an invalid payload');

await request(app).get('/api/auth/me').expect(401);
await request(app).get('/api/admin/summary').expect(401);

const products = await request(app).get('/api/products?limit=3').expect(200);
if (products.body.products.length !== 3 || products.body.pagination.total < 3) {
  throw new Error('Products endpoint returned an invalid payload');
}

await request(app)
  .post('/api/coupons/validate')
  .send({ code: 'INVALID-COUPON', subtotal: 1000000 })
  .expect(404);

console.log('API_SMOKE_OK=true');
