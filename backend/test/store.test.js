import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

const dataDir = await mkdtemp(join(tmpdir(), 'la-beauty-test-'))
process.env.DATA_DIR = dataDir
process.env.DEMO_MODE = 'true'
process.env.SEED_DEMO = 'true'
process.env.COOKIE_SECURE = 'false'
process.env.ADMIN_PASSWORD = 'demo-test-password'
process.env.OPENAI_API_KEY = ''
const { createApp } = await import('../src/app.js')
const { db } = await import('../src/database/connection.js')
const server = createApp().listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port + '/api'
let cookie

async function call(path, { method = 'GET', data, session } = {}) {
  const headers = {}
  if (data) headers['Content-Type'] = 'application/json'
  if (session) headers.Cookie = session
  const response = await fetch(base + path, { method, headers, body: data && JSON.stringify(data) })
  return { status: response.status, body: await response.json(), headers: response.headers }
}

const catalog = () => call('/catalog').then(result => result.body)
const place = data => call('/orders', { method: 'POST', data })
const admin = (path, options) => call('/admin' + path, { session: cookie, ...options })
const change = (code, status, version) => admin('/orders/' + code + '/status', { method: 'PATCH', data: { status, version } })

function orderFor(product, quantity = 1) {
  return {
    requestId: randomUUID(), name: 'Khách mẫu', phone: '+84 900000000',
    address: 'Địa chỉ thử nghiệm', items: [{ productId: product.id, quantity, expectedPrice: product.price }],
  }
}

before(async () => {
  assert.equal((await call('/admin/orders')).status, 401)
  const login = await call('/admin/login', { method: 'POST', data: { password: process.env.ADMIN_PASSWORD } })
  assert.equal(login.status, 200)
  cookie = login.headers.get('set-cookie').split(';')[0]
})

after(async () => {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
  db.close()
  await rm(dataDir, { recursive: true })
})

test('COD retry preserves the first order and tracks it without returning delivery details', async () => {
  const data = await catalog()
  const product = data.products.find(item => item.stock > 2)
  const request = orderFor(product, 2)
  const first = await place(request)
  assert.equal(first.status, 201)
  assert.equal(first.body.status, 'pending')
  assert.equal((await catalog()).products.find(item => item.id === product.id).stock, product.stock - 2)
  const matching = await place({ ...request, phone: '0900000000' })
  assert.equal(matching.status, 200)
  assert.deepEqual(matching.body, first.body)
  const changed = await place({ ...request, address: 'Một địa chỉ mới' })
  assert.equal(changed.status, 409)
  assert.equal(changed.body.code, 'ORDER_REQUEST_CONFLICT')
  const found = await call('/orders/recover', { method: 'POST', data: { requestId: request.requestId } })
  assert.deepEqual(found.body, first.body)
  const code = first.body.code
  assert.equal((await call('/orders/track', { method: 'POST', data: { code, phone: '0900000001' } })).status, 404)
  const tracking = await call('/orders/track', { method: 'POST', data: { code: code.toLowerCase(), phone: request.phone } })
  assert.equal(tracking.status, 200)
  assert.deepEqual(Object.keys(tracking.body).sort(), ['code', 'history', 'status', 'total'])
  assert.equal((await admin('/orders/' + code)).body.address, request.address)
  assert.equal((await admin('/orders')).body.orders.filter(order => order.code === code).length, 1)
})

test('cancellation and inventory movements commit once', async () => {
  const product = (await catalog()).products.find(item => item.stock >= 2)
  const stale = orderFor(product)
  stale.items[0].expectedPrice++
  assert.equal((await place(stale)).status, 409)
  assert.equal((await catalog()).products.find(item => item.id === product.id).stock, product.stock)
  const { body: order } = await place(orderFor(product, 2))
  assert.equal((await change(order.code, 'completed', 1)).status, 409)
  assert.equal((await change(order.code, 'confirmed', 1)).status, 200)
  assert.equal((await change(order.code, 'cancelled', 1)).status, 409)
  const cancelled = await change(order.code, 'cancelled', 2)
  assert.equal(cancelled.status, 200)
  assert.deepEqual(cancelled.body.history.map(event => event.status), ['pending', 'confirmed', 'cancelled'])
  assert.equal((await change(order.code, 'cancelled', 3)).status, 409)
  assert.equal((await catalog()).products.find(item => item.id === product.id).stock, product.stock)
  const history = db.prepare(`
    SELECT reason, quantity FROM inventory_movements WHERE orderId = (SELECT id FROM orders WHERE code = ?) ORDER BY id
  `).all(order.code).map(row => [row.reason, row.quantity])
  assert.deepEqual(history, [['order', -2], ['cancellation', 2]])
})

test('product updates keep the old version checks and log stock adjustments', async () => {
  const product = (await admin('/catalog')).body.products[0]
  const data = { ...product, stock: product.stock + 2 }
  const path = '/products/' + product.id
  const updated = await admin(path, { method: 'PUT', data })
  assert.equal(updated.status, 200)
  assert.equal((await admin(path, { method: 'PUT', data })).status, 409)
  const movement = db.prepare('SELECT reason, quantity FROM inventory_movements WHERE productId = ? ORDER BY id DESC LIMIT 1').get(product.id)
  assert.equal(movement.reason, 'adjustment')
  assert.equal(movement.quantity, 2)
})

test('checkout quotes revalidate a discount and only one order claims the last use', async () => {
  assert.equal((await call('/admin/promotions')).status, 401)
  const settings = { type: 'percent', amount: 10, minSubtotal: 0, expiresOn: null, usageLimit: 1, active: true }
  const created = await admin('/promotions', { method: 'POST', data: { ...settings, code: 'la-test' } })
  assert.equal(created.status, 201)
  assert.equal(created.body.code, 'LA-TEST')
  const product = (await catalog()).products.find(item => item.stock > 4)
  const firstOrder = { ...orderFor(product), promoCode: 'la-test' }
  const secondOrder = { ...firstOrder, requestId: randomUUID() }
  const quote = order => call('/orders/quote', { method: 'POST', data: order })
  const priced = await quote(firstOrder)
  assert.equal(priced.status, 200)
  assert.equal(priced.body.discount, Math.floor(product.price / 10))
  assert.equal((await admin('/promotions')).body.promotions[0].usageCount, 0)

  const revised = await admin('/promotions/LA-TEST', { method: 'PUT', data: { ...settings, amount: 20, version: created.body.version } })
  assert.equal(revised.status, 200)
  const rejected = await place({ ...firstOrder, expectedDiscount: priced.body.discount })
  assert.equal(rejected.body.code, 'PROMOTION_CHANGED')
  const { discount, total } = (await quote(firstOrder)).body
  const requests = [firstOrder, secondOrder].map(order => ({ ...order, expectedDiscount: discount }))
  const results = await Promise.all(requests.map(place))
  assert.deepEqual(results.map(result => result.status).sort(), [201, 409])
  const winner = results.findIndex(result => result.status === 201)
  const accepted = results[winner].body
  assert.equal(accepted.total, total)
  assert.equal(accepted.discount, discount)
  assert.equal((await place(requests[winner])).status, 200)
  const changedRetry = await place({ ...requests[winner], promoCode: null, expectedDiscount: 0 })
  assert.equal(changedRetry.body.code, 'ORDER_REQUEST_CONFLICT')
  assert.equal((await quote(firstOrder)).body.code, 'PROMOTION_UNAVAILABLE')
  assert.equal((await catalog()).products.find(item => item.id === product.id).stock, product.stock - 1)
  assert.equal((await change(accepted.code, 'cancelled', 1)).status, 200)
  assert.equal((await quote(firstOrder)).status, 200)
})

test('promotions enforce minimum spend, expiry and enabled status', async () => {
  const product = (await catalog()).products.find(item => item.stock > 0)
  const settings = { type: 'fixed', amount: 5000, minSubtotal: product.price + 1, expiresOn: null, usageLimit: null, active: true }
  for (const [code, extra] of [['MIN-SPEND', {}], ['EXPIRED', { minSubtotal: 0, expiresOn: '2000-01-01' }], ['DISABLED', { minSubtotal: 0, active: false }]]) {
    assert.equal((await admin('/promotions', { method: 'POST', data: { ...settings, ...extra, code } })).status, 201)
    const result = await call('/orders/quote', { method: 'POST', data: { items: orderFor(product).items, promoCode: code } })
    assert.equal(result.status, 409)
    assert.equal(result.body.code, 'PROMOTION_UNAVAILABLE')
  }
})

test('inventory adjustments require a reason and valid version and record paged movements', async () => {
  const product = (await admin('/catalog')).body.products[0]
  const path = '/products/' + product.id + '/inventory'
  assert.equal((await call('/admin' + path)).status, 401)
  const data = { operation: 'in', quantity: 1, note: 'Nhập hàng mẫu', version: product.version }
  assert.equal((await admin(path, { method: 'POST', data: { ...data, note: '  ' } })).status, 400)
  const adjustment = await admin(path, { method: 'POST', data })
  assert.equal(adjustment.status, 200)
  assert.equal(adjustment.body.movements[0].note, data.note)
  assert.equal(adjustment.body.product.stock, product.stock + 1)
  assert.equal((await admin(path, { method: 'POST', data })).body.code, 'STOCK_CHANGED')
  const tooMany = { ...data, operation: 'out', quantity: product.stock + 2, version: adjustment.body.product.version }
  assert.equal((await admin(path, { method: 'POST', data: tooMany })).status, 409)
  const balance = await admin(path, { method: 'POST', data: { ...tooMany, quantity: 1 } })
  assert.equal(balance.body.product.stock, product.stock)
  assert.equal(balance.body.movements[0].quantity, -1)

  for (let index = 0; index < 20; index++) {
    const next = await admin(path, { method: 'POST', data: { ...data, version: balance.body.product.version + index } })
    assert.equal(next.status, 200)
  }
  const page = (await admin(path)).body
  const older = (await admin(path + '?before=' + page.nextCursor)).body
  assert.equal(page.movements.length, 20)
  assert.ok(older.movements.every(movement => movement.id < page.nextCursor))
  assert.ok(older.movements.some(movement => movement.quantity === -1))
  assert.equal((await admin(path + '?before=bad')).status, 400)
})

test('logout revokes the current session on the server', async () => {
  assert.equal((await admin('/logout', { method: 'POST' })).status, 200)
  assert.equal((await admin('/orders')).status, 401)
})
