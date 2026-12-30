const { test } = require('bare-tap')
const ListMetrics = require('../lib/list-metrics')

test('a list estimates the unmeasured tail without storing every offset', (t) => {
  const list = new ListMetrics()

  list.resize(10000)
  list.measure(0, 10)
  list.measure(2, 30)

  t.strictEqual(list.offset(1), 10)
  t.strictEqual(list.offset(2), 30)
  t.strictEqual(list.offset(3), 60)
  t.strictEqual(list.total, 200000)
  t.strictEqual(list.find(199979), 9998)
  t.strictEqual(list.find(199980), 9999)
  t.ok(list._offsets.length <= 4)

  list.measure(0, 20)

  t.strictEqual(list.offset(2), 45)
  t.strictEqual(list.offset(9999), 249975)

  list.resize(2)
  list.resize(10000)

  t.strictEqual(list.measured, 1)
  t.strictEqual(list.offset(3), 60)
  t.strictEqual(list.total, 200000)
  t.ok(list._offsets.length <= 2, 'the gap after the last remaining measurement is estimated')
})

test('a list finds the last item at a shared offset', (t) => {
  const list = new ListMetrics()

  list.resize(5)

  t.strictEqual(list.total, 0)
  t.strictEqual(list.find(-1), 0)
  t.strictEqual(list.find(0), 4)

  list.measure(0, 1)
  list.measure(1, 0)
  list.measure(2, 0)

  t.strictEqual(list.find(1), 3)
  t.strictEqual(list.find(list.offset(4) - 0.001), 3)
  t.strictEqual(list.find(list.offset(4)), 4)
  t.strictEqual(list.offset(5), list.total)

  list.resize(0)

  t.strictEqual(list.total, 0)
  t.strictEqual(list.find(0), 0)
})
