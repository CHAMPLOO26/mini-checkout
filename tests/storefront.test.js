import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as pause } from 'node:timers/promises';
import { JSDOM } from 'jsdom';
import { openDatabase } from '../server/database.js';
import { createApp } from '../server/http.js';
import { catalog } from '../server/orders.js';

// Supply browser APIs missing from jsdom. The storefront uses the real HTTP
// endpoints, including the guest cookie, and writes to a fresh SQLite database.
function installBrowserApis(window) {
  let cookie = '';
  window.fetch = async (path, init) => {
    const response = await fetch(new URL(path, window.location.href), {
      ...init, headers: { ...init?.headers, cookie },
    });
    cookie = response.headers.get('set-cookie')?.split(';')[0] || cookie;
    return response;
  };
  window.crypto ??= {};
  window.crypto.randomUUID = () => crypto.randomUUID();
  window.scrollTo = () => {};
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; };
}

test('the built React storefront can filter, edit the cart, check out and cancel', async t => {
  const db = openDatabase(':memory:');
  const app = createApp(db).listen(0, '127.0.0.1');
  await once(app, 'listening');
  let dom;
  t.after(async () => {
    dom?.window.close();
    await new Promise(resolve => app.close(resolve));
    db.close();
  });

  dom = await JSDOM.fromURL(`http://127.0.0.1:${app.address().port}/`, {
    resources: 'usable', runScripts: 'dangerously', beforeParse: installBrowserApis,
  });
  const { document } = dom.window;
  const find = selector => document.querySelector(selector);
  const button = label => [...document.querySelectorAll('button')].find(el =>
    (el.getAttribute('aria-label') || el.textContent).trim() === label);

  async function waitFor(condition, message) {
    for (let i = 0; i < 200; i++) {
      if (condition()) return;
      await pause(15);
    }
    assert.fail(message);
  }
  async function click(label) {
    await waitFor(() => button(label), 'Missing button: ' + label);
    button(label).click();
    await pause(0);
  }

  await click('Packs');
  assert.equal(document.querySelectorAll('.product').length, 2);
  await click('Add Summit Daypack to cart');
  await click('All gear');
  await click('Add Ridge Insulated Bottle to cart');
  await click('Increase Ridge Insulated Bottle');
  assert.equal(find('.cart-button span').textContent, '3');
  find('.cart-button').click();
  await click('Remove Summit Daypack');
  assert.equal(find('.summary div:last-child dd').textContent, '$71.95');
  await click('Checkout');
  const fields = { name: 'Sam River', address: '10 Trail Road', city: 'Portland', postalCode: '97205' };
  for (const [name, value] of Object.entries(fields)) find('input[name="' + name + '"]').value = value;
  await click('Place order');
  await waitFor(() => find('.success'), 'Expected successful checkout');
  assert.equal(find('.cart-button span').textContent, '0');
  assert.equal(catalog(db)[1].stock, 12);
  await click('View my orders');
  await click('Cancel order');
  await click('Yes, cancel');
  await waitFor(() => find('.status.cancelled'), 'Expected cancelled status');
  assert.equal(catalog(db)[1].stock, 14);
});
