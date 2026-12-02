var test = require('node:test');
var assert = require('node:assert').strict;
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

// Synthetic orders model the requested scenarios, not copies of stored records.
// Undefined gstRate exercises HSN lookup; explicit rates use percentage units (18).
// Literal expectations pin billed amounts alongside comparisons with checkout.
function figures(result) {
  return {
    subtotal: result.subtotal,
    discount: result.discount,
    tax: result.tax,
    cgst: result.cgst,
    sgst: result.sgst,
    total: result.total
  };
}

test('invoice matches checkout for mixed HSN slabs and a capped discount before tax', function () {
  var order = {
    id: 2001,
    coupon: 'SAVE10',
    items: [
      { name: 'Rice', sku: 'RICE', price: 120, qty: 10, hsn: '1006' },
      { name: 'Ghee', sku: 'GHEE', price: 260, qty: 2, hsn: '0405' },
      { name: 'Tea', sku: 'TEA', price: 260, qty: 2, hsn: '0902' }
    ]
  };
  var checkout = pricing.computeTotals(order.items, order.coupon);
  assert.deepStrictEqual(figures(checkout), {
    subtotal: 2240, discount: 150, tax: 201.53, cgst: 100.77, sgst: 100.76, total: 2291.53
  });
  var actual = invoice.computeInvoiceFigures(order);
  assert.deepStrictEqual(figures(actual), figures(checkout));
  assert.deepStrictEqual(actual.rows, [
    { name: 'Rice', sku: 'RICE', hsn: '1006', qty: 10, price: 120, gstPercent: 5, line: 1200, lineTax: 55.98 },
    { name: 'Ghee', sku: 'GHEE', hsn: '0405', qty: 2, price: 260, gstPercent: 12, line: 520, lineTax: 58.22 },
    { name: 'Tea', sku: 'TEA', hsn: '0902', qty: 2, price: 260, gstPercent: 18, line: 520, lineTax: 87.33 }
  ]);
  order.total = checkout.total;
  var html = invoice.render(order);
  assert.match(html, /Invoice Total<\/td><td class="r">₹2291\.53<\/td>/);
  assert.match(html, /-₹150\.00/);
  assert.match(html, /5%<\/td><td class="r">₹55\.98/);
  assert.match(html, /12%<\/td><td class="r">₹58\.22/);
  assert.match(html, /18%<\/td><td class="r">₹87\.33/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});

test('CURRENT BEHAVIOUR: #1001 uses 5% and 12% HSN slabs without gstRate', function () {
  var order = {
    id: 1001,
    coupon: '',
    items: [
      { name: 'Rice', sku: 'RICE', price: 100, qty: 2, hsn: '1006', gstRate: undefined },
      { name: 'Ghee', sku: 'GHEE', price: 150, qty: 2, hsn: '0405', gstRate: undefined }
    ]
  };
  var actual = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual(figures(actual), {
    subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546
  });
  assert.deepStrictEqual(actual.rows, [
    { name: 'Rice', sku: 'RICE', hsn: '1006', qty: 2, price: 100, gstPercent: 5, line: 200, lineTax: 10 },
    { name: 'Ghee', sku: 'GHEE', hsn: '0405', qty: 2, price: 150, gstPercent: 12, line: 300, lineTax: 36 }
  ]);
  assert.deepStrictEqual(figures(checkout), {
    subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546
  });
  assert.deepStrictEqual(checkout.lines.map(function (line) {
    return [line.gstPercent, line.tax];
  }), [[5, 10], [12, 36]]);
  assert.strictEqual(actual.total, checkout.total);
});

test('CURRENT BEHAVIOUR: #1002 SAVE10 matches checkout GST, discount and total', function () {
  var order = {
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { name: 'Tea', sku: 'TEA', price: 200, qty: 2, hsn: '0902', gstRate: 18 },
      { name: 'Coffee', sku: 'COFFEE', price: 300, qty: 2, hsn: '0901', gstRate: 18 }
    ]
  };
  var actual = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual(figures(actual), {
    subtotal: 1000, discount: 100, tax: 162, cgst: 81, sgst: 81, total: 1062
  });
  assert.deepStrictEqual(actual.rows, [
    { name: 'Tea', sku: 'TEA', hsn: '0902', qty: 2, price: 200, gstPercent: 18, line: 400, lineTax: 64.8 },
    { name: 'Coffee', sku: 'COFFEE', hsn: '0901', qty: 2, price: 300, gstPercent: 18, line: 600, lineTax: 97.2 }
  ]);
  assert.deepStrictEqual(figures(checkout), {
    subtotal: 1000, discount: 100, tax: 162, cgst: 81, sgst: 81, total: 1062
  });
  assert.strictEqual(actual.total, checkout.total);
  assert.strictEqual(actual.tax, checkout.tax);
  assert.strictEqual(actual.discount, checkout.discount);
});

test('CURRENT BEHAVIOUR: #1004 SAVE10 on INR 2240 applies the INR 150 cap', function () {
  var order = {
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { name: 'Tea', sku: 'TEA', price: 112, qty: 20, hsn: '0902', gstRate: 18 }
    ]
  };
  var actual = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual(figures(actual), {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2
  });
  assert.deepStrictEqual(actual.rows, [
    { name: 'Tea', sku: 'TEA', hsn: '0902', qty: 20, price: 112, gstPercent: 18, line: 2240, lineTax: 376.2 }
  ]);
  assert.deepStrictEqual(figures(checkout), {
    subtotal: 2240, discount: 150, tax: 376.2, cgst: 188.1, sgst: 188.1, total: 2466.2
  });
  assert.strictEqual(actual.total, checkout.total);
});

test('CURRENT BEHAVIOUR: #1008 all 18% without coupon matches checkout', function () {
  var order = {
    id: 1008,
    coupon: '',
    items: [
      { name: 'Tea', sku: 'TEA', price: 150, qty: 2, hsn: '0902', gstRate: undefined },
      { name: 'Coffee', sku: 'COFFEE', price: 200, qty: 2, hsn: '0901', gstRate: undefined }
    ]
  };
  var actual = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);

  assert.deepStrictEqual(figures(actual), {
    subtotal: 700, discount: 0, tax: 126, cgst: 63, sgst: 63, total: 826
  });
  assert.deepStrictEqual(actual.rows, [
    { name: 'Tea', sku: 'TEA', hsn: '0902', qty: 2, price: 150, gstPercent: 18, line: 300, lineTax: 54 },
    { name: 'Coffee', sku: 'COFFEE', hsn: '0901', qty: 2, price: 200, gstPercent: 18, line: 400, lineTax: 72 }
  ]);
  assert.deepStrictEqual(figures(checkout), {
    subtotal: 700, discount: 0, tax: 126, cgst: 63, sgst: 63, total: 826
  });
  assert.deepStrictEqual(figures(actual), figures(checkout));
});
