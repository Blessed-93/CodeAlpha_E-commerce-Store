process.env.DATABASE_URL ||= 'postgresql://test:test@127.0.0.1:5432/test';

const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const pool = require('../src/config/database');
const HttpError = require('../src/errors/http-error');
const {
  cancelOrderForUser,
  updateOrderStatus
} = require('../src/services/order-status-service');

after(() => pool.end());

function mockOrderDatabase({ order, items = [], stockUpdateRowCount = 1 }) {
  const calls = [];
  const client = {
    async query(query, values) {
      calls.push({ query, values });
      if (query.includes('FROM orders')) {
        return { rowCount: order ? 1 : 0, rows: order ? [order] : [] };
      }
      if (query.includes('FROM order_items')) {
        return { rowCount: items.length, rows: items };
      }
      if (query.includes('UPDATE products')) {
        return { rowCount: stockUpdateRowCount, rows: [] };
      }
      return { rowCount: 1, rows: [] };
    },
    release() {}
  };
  const originalConnect = pool.connect;
  pool.connect = async () => client;
  return {
    calls,
    restore() {
      pool.connect = originalConnect;
    }
  };
}

test('customers can cancel their own pending order and restore its inventory', async () => {
  const database = mockOrderDatabase({
    order: { id: '12', order_status: 'pending', payment_status: 'pending' },
    items: [{ product_id: '7', quantity: 2 }]
  });

  try {
    assert.deepEqual(await cancelOrderForUser('FF-0123456789ABCDEF01234567', '23'), {
      orderReference: 'FF-0123456789ABCDEF01234567',
      orderStatus: 'cancelled'
    });
    const orderQuery = database.calls.find((call) => call.query.includes('FROM orders'));
    assert.match(orderQuery.query, /AND user_id = \$2/);
    assert.deepEqual(orderQuery.values, ['FF-0123456789ABCDEF01234567', '23']);
    assert.deepEqual(
      database.calls.find((call) => call.query.includes('UPDATE products')).values,
      [2, '7']
    );
    assert.ok(database.calls.some((call) => call.query === 'COMMIT'));
    assert.ok(!database.calls.some((call) => call.query === 'ROLLBACK'));
  } finally {
    database.restore();
  }
});

test('customers cannot cancel another users order', async () => {
  const database = mockOrderDatabase({ order: null });

  try {
    await assert.rejects(
      cancelOrderForUser('FF-0123456789ABCDEF01234567', '23'),
      (error) => error instanceof HttpError
        && error.statusCode === 404
        && error.message === 'Order not found.'
    );
    assert.ok(database.calls.some((call) => call.query === 'ROLLBACK'));
    assert.ok(!database.calls.some((call) => call.query.includes('UPDATE products')));
  } finally {
    database.restore();
  }
});

test('customers can only cancel pending orders', async () => {
  const database = mockOrderDatabase({
    order: { id: '12', order_status: 'processing', payment_status: 'pending' }
  });

  try {
    await assert.rejects(
      cancelOrderForUser('FF-0123456789ABCDEF01234567', '23'),
      (error) => error instanceof HttpError
        && error.statusCode === 409
        && error.message === 'Customers can only cancel pending orders.'
    );
    assert.ok(database.calls.some((call) => call.query === 'ROLLBACK'));
    assert.ok(!database.calls.some((call) => call.query.includes('UPDATE products')));
  } finally {
    database.restore();
  }
});

test('paid orders cannot be cancelled', async () => {
  const database = mockOrderDatabase({
    order: { id: '12', order_status: 'pending', payment_status: 'paid' }
  });

  try {
    await assert.rejects(
      cancelOrderForUser('FF-0123456789ABCDEF01234567', '23'),
      (error) => error instanceof HttpError
        && error.statusCode === 409
        && error.message === 'Paid orders must be refunded before they can be cancelled.'
    );
    assert.ok(database.calls.some((call) => call.query === 'ROLLBACK'));
  } finally {
    database.restore();
  }
});

test('repeating cancellation does not restore stock twice', async () => {
  const database = mockOrderDatabase({
    order: { id: '12', order_status: 'cancelled', payment_status: 'pending' },
    items: [{ product_id: '7', quantity: 2 }]
  });

  try {
    const result = await cancelOrderForUser('FF-0123456789ABCDEF01234567', '23');
    assert.equal(result.orderStatus, 'cancelled');
    assert.ok(database.calls.some((call) => call.query === 'COMMIT'));
    assert.ok(!database.calls.some((call) => call.query.includes('UPDATE products')));
  } finally {
    database.restore();
  }
});

test('administrators retain existing order status transitions', async () => {
  const database = mockOrderDatabase({
    order: { id: '12', order_status: 'pending', payment_status: 'pending' }
  });

  try {
    const result = await updateOrderStatus('FF-0123456789ABCDEF01234567', 'processing');
    assert.equal(result.orderStatus, 'processing');
    const orderQuery = database.calls.find((call) => call.query.includes('FROM orders'));
    assert.doesNotMatch(orderQuery.query, /user_id/);
    assert.ok(database.calls.some((call) => call.query.includes('UPDATE orders SET order_status')));
  } finally {
    database.restore();
  }
});

test('inventory restoration failure rolls the cancellation back', async () => {
  const database = mockOrderDatabase({
    order: { id: '12', order_status: 'pending', payment_status: 'pending' },
    items: [{ product_id: '7', quantity: 2 }],
    stockUpdateRowCount: 0
  });

  try {
    await assert.rejects(
      cancelOrderForUser('FF-0123456789ABCDEF01234567', '23'),
      (error) => error instanceof HttpError
        && error.statusCode === 409
        && error.message === 'Inventory could not be restored for this cancellation.'
    );
    assert.ok(database.calls.some((call) => call.query === 'ROLLBACK'));
    assert.ok(!database.calls.some((call) => call.query.includes('UPDATE orders SET order_status')));
  } finally {
    database.restore();
  }
});
