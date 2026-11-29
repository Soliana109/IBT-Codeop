const BASE = process.env.BASE_URL ?? 'http://localhost:3000';
const user = { name: 'Demo Student', email: `demo${Date.now()}@campus.test`, password: 'DemoPass123!' };
const login = { email: user.email, password: user.password };
let failed = 0;

async function step(title, expected, method, path, { body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  const ok = res.status === expected;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${title} -> ${res.status} (expected ${expected})`);
  if (data.message) console.log(`      ${[data.message].flat().join('; ')}`);
  return data;
}

await step('Register', 201, 'POST', '/auth/register', { body: user });
await step('Register same email again', 409, 'POST', '/auth/register', { body: user });
await step('Register with invalid input', 400, 'POST', '/auth/register', { body: { email: 'bad', password: '1' } });
await step('Login with wrong password', 401, 'POST', '/auth/login', { body: { ...login, password: 'wrong-password' } });
const first = await step('Login', 200, 'POST', '/auth/login', { body: login });
await step('Private route without token', 401, 'GET', '/auth/me');
await step('Private route with refresh token', 401, 'GET', '/auth/me', { token: first.refreshToken });
await step('Private route with access token', 200, 'GET', '/auth/me', { token: first.accessToken });
const second = await step('Refresh', 200, 'POST', '/auth/refresh', { body: { refreshToken: first.refreshToken } });
await step('Reuse old refresh token', 401, 'POST', '/auth/refresh', { body: { refreshToken: first.refreshToken } });
await step('Newer token after reuse', 401, 'POST', '/auth/refresh', { body: { refreshToken: second.refreshToken } });
const third = await step('Login again', 200, 'POST', '/auth/login', { body: login });
await step('Logout', 204, 'POST', '/auth/logout', { token: third.accessToken });
await step('Refresh after logout', 401, 'POST', '/auth/refresh', { body: { refreshToken: third.refreshToken } });

console.log(failed ? `\n${failed} step(s) failed` : '\nAll steps passed');
process.exitCode = failed ? 1 : 0;
