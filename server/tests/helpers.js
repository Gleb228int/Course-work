import request from 'supertest';

export async function createUserAndToken(app, name = 'alex') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email: `${name}@example.com`, username: name, password: 'Secret123', confirmPassword: 'Secret123' });
  return { token: res.body.token, userId: res.body.user.id };
}

export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
