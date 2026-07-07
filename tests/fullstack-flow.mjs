import 'dotenv/config';
import request from 'supertest';
import { PrismaClient } from '@prisma/client';
import { app } from '../server/app.ts';

const prisma = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });

const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
const email = `codex-flow-${suffix}@example.com`;
const secondaryEmail = `codex-flow-secondary-${suffix}@example.com`;
const password = `FlowPass-${suffix}`;
let userId;
let secondaryUserId;
let productId;
let initialStock;
let orderId;
let createdProductId;

async function cleanup() {
  if (orderId) {
    await prisma.order.deleteMany({ where: { id: orderId } });
  }
  if (userId) {
    await prisma.order.deleteMany({ where: { userId } });
    await prisma.user.deleteMany({ where: { id: userId } });
  } else {
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.order.deleteMany({ where: { userId: user.id } });
      await prisma.user.deleteMany({ where: { id: user.id } });
    }
  }
  if (secondaryUserId) {
    await prisma.order.deleteMany({ where: { userId: secondaryUserId } });
    await prisma.user.deleteMany({ where: { id: secondaryUserId } });
  } else {
    const secondaryUser = await prisma.user.findUnique({ where: { email: secondaryEmail } });
    if (secondaryUser) {
      await prisma.order.deleteMany({ where: { userId: secondaryUser.id } });
      await prisma.user.deleteMany({ where: { id: secondaryUser.id } });
    }
  }
  if (productId && typeof initialStock === 'number') {
    await prisma.product.update({ where: { id: productId }, data: { stock: initialStock } });
  }
  if (createdProductId) {
    await prisma.product.deleteMany({ where: { id: createdProductId } });
  }
}

try {
  const product = await prisma.product.findFirst({
    where: { isActive: true, soldOut: false, stock: { gt: 0 } },
    orderBy: { createdAt: 'asc' },
  });
  if (!product) throw new Error('No active in-stock product is available for checkout flow');
  productId = product.id;
  initialStock = product.stock;

  const customer = request.agent(app);
  const register = await customer
    .post('/api/auth/register')
    .send({
      fullName: 'Codex Flow Customer',
      email,
      phone: '0900000000',
      password,
    })
    .expect(201);
  userId = register.body.user.id;
  if (register.body.user.passwordHash || register.body.user.password) {
    throw new Error('Public user payload leaked password data');
  }

  const secondary = request.agent(app);
  const secondaryRegister = await secondary
    .post('/api/auth/register')
    .send({
      fullName: 'Codex Flow Secondary',
      email: secondaryEmail,
      phone: '0911111111',
      password,
    })
    .expect(201);
  secondaryUserId = secondaryRegister.body.user.id;

  await customer.get('/api/auth/me').expect(200);

  await customer
    .post('/api/users/me/addresses')
    .send({
      receiverName: 'Codex Flow Customer',
      receiverPhone: '0900000000',
      fullAddress: '123 Flow Street, District 1, Ho Chi Minh City',
      isDefault: true,
    })
    .expect(201);

  await customer
    .post('/api/coupons/validate')
    .send({ code: 'DEAL10', subtotal: product.price })
    .expect(200);

  const orderResponse = await customer
    .post('/api/orders')
    .send({
      customerName: 'Codex Flow Customer',
      phone: '0900000000',
      address: '123 Flow Street, District 1, Ho Chi Minh City',
      couponCode: 'DEAL10',
      items: [{ productId, quantity: 1 }],
    })
    .expect(201);
  orderId = orderResponse.body.order.id;
  if (!orderResponse.body.order.items?.length) throw new Error('Created order has no order items');

  const afterOrderProduct = await prisma.product.findUniqueOrThrow({ where: { id: productId } });
  if (afterOrderProduct.stock !== initialStock - 1) {
    throw new Error(`Stock was not decremented correctly: ${initialStock} -> ${afterOrderProduct.stock}`);
  }

  const orders = await customer.get('/api/orders').expect(200);
  if (!orders.body.orders.some((order) => order.id === orderId)) {
    throw new Error('Created order is missing from customer order history');
  }

  await customer.get('/api/admin/summary').expect(403);

  await prisma.user.update({ where: { id: userId }, data: { role: 'ADMIN' } });
  await customer.post('/api/auth/login').send({ email, password }).expect(200);

  const summary = await customer.get('/api/admin/summary').expect(200);
  if (typeof summary.body.products !== 'number' || typeof summary.body.orders !== 'number') {
    throw new Error('Admin summary returned an invalid payload');
  }

  const adminUsers = await customer.get('/api/admin/users').expect(200);
  const listedUser = adminUsers.body.users.find((item) => item.id === userId);
  const listedSecondaryUser = adminUsers.body.users.find((item) => item.id === secondaryUserId);
  if (!listedUser || !listedSecondaryUser) throw new Error('Admin user list is missing test users');
  if (listedUser.passwordHash || listedUser.password || listedSecondaryUser.passwordHash || listedSecondaryUser.password) {
    throw new Error('Admin user payload leaked password data');
  }

  await customer.patch(`/api/admin/users/${userId}/role`).send({ role: 'CUSTOMER' }).expect(400);
  const promotedSecondary = await customer
    .patch(`/api/admin/users/${secondaryUserId}/role`)
    .send({ role: 'ADMIN' })
    .expect(200);
  if (promotedSecondary.body.user.role !== 'ADMIN') throw new Error('Admin user role promotion failed');
  const demotedSecondary = await customer
    .patch(`/api/admin/users/${secondaryUserId}/role`)
    .send({ role: 'CUSTOMER' })
    .expect(200);
  if (demotedSecondary.body.user.role !== 'CUSTOMER') throw new Error('Admin user role demotion failed');

  const adminProducts = await customer.get('/api/admin/products').expect(200);
  if (!adminProducts.body.products.some((item) => item.id === productId)) {
    throw new Error('Admin product list is missing the checked-out product');
  }

  const createdProduct = await customer
    .post('/api/admin/products')
    .send({
      title: `Codex Flow Product ${suffix}`,
      price: 123000,
      comparePrice: 150000,
      stock: 7,
      image: product.image,
      description: '<p>Codex flow product</p>',
      categoryPath: '/collections/all',
    })
    .expect(201);
  createdProductId = createdProduct.body.product.id;
  if (!createdProductId) throw new Error('Admin product creation did not return an id');

  const hiddenProduct = await customer.delete(`/api/admin/products/${createdProductId}`).expect(200);
  if (hiddenProduct.body.product.isActive !== false || hiddenProduct.body.product.soldOut !== true) {
    throw new Error('Admin product delete did not soft-hide the product');
  }

  await customer
    .patch(`/api/admin/products/${productId}`)
    .send({ stock: afterOrderProduct.stock })
    .expect(200);

  await customer.get('/api/admin/orders').expect(200);
  const statusUpdate = await customer
    .patch(`/api/admin/orders/${orderId}/status`)
    .send({ status: 'CONFIRMED' })
    .expect(200);
  if (statusUpdate.body.order.status !== 'CONFIRMED') {
    throw new Error('Admin order status update did not persist');
  }

  console.log('FULLSTACK_FLOW_OK=true');
} finally {
  await cleanup().finally(() => prisma.$disconnect());
}
