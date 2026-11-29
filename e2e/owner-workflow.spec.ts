import { test, expect } from '@playwright/test';

test('owner receives ingredients, makes packets, and fulfills an order', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Email address').fill(process.env.OWNER_EMAIL!);
  await page.getByLabel('Password').fill(process.env.OWNER_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Today at the factory' })).toBeVisible();

  const nav = page.locator('.sidebar');
  await nav.getByRole('button', { name: 'Ingredients' }).click();
  await page.locator('.page-action').getByRole('button', { name: 'Add ingredient' }).click();
  const ingredientDialog = page.getByRole('dialog', { name: 'Add ingredient' });
  await ingredientDialog.getByLabel('Ingredient name').fill('E2E khoa');
  await ingredientDialog.getByRole('button', { name: 'Add ingredient' }).click();
  await expect(ingredientDialog).toBeHidden();
  await expect(page.locator('.ingredient-card').filter({ hasText: 'E2E khoa' })).toBeVisible();

  await page.locator('.page-action').getByRole('button', { name: 'Receive stock' }).click();
  const receipt = page.getByRole('dialog', { name: 'Receive ingredients' });
  await receipt.getByRole('combobox', { name: 'Ingredient' }).selectOption({ label: 'E2E khoa (kg)' });
  await receipt.getByLabel('Supplier').fill('E2E supplier');
  await receipt.getByLabel('Quantity').fill('5');
  await receipt.getByLabel('Unit cost (NPR)').fill('100');
  const expiry = new Date();
  expiry.setUTCDate(expiry.getUTCDate() + 30);
  await receipt.getByLabel('Expiry date').fill(expiry.toISOString().slice(0, 10));
  await receipt.getByRole('button', { name: 'Receive stock' }).click();
  await expect(receipt).toBeHidden();
  await expect(page.getByText('E2E supplier')).toBeVisible();

  await nav.getByRole('button', { name: 'Packet catalog' }).click();
  await page.locator('.page-action').getByRole('button', { name: 'Add packet' }).click();
  const packet = page.getByRole('dialog', { name: 'Add packet variant' });
  await packet.getByLabel('Sweet name').fill('E2E sweet');
  await packet.getByLabel('Packet size / variant').fill('One box');
  await packet.getByLabel('SKU').fill('E2E-BOX');
  await packet.getByLabel('Price per packet (NPR)').fill('100');
  await packet.getByRole('button', { name: 'Add recipe ingredient' }).click();
  await packet.getByRole('combobox', { name: 'Recipe ingredient 1' }).selectOption({ label: 'E2E khoa (kg)' });
  await packet.getByLabel('Quantity per packet 1').fill('0.5');
  await packet.getByLabel('Availability').selectOption('active');
  await packet.getByRole('button', { name: 'Save active packet' }).click();
  await expect(packet).toBeHidden();
  await expect(page.locator('.catalog-card').filter({ hasText: 'E2E sweet' })).toContainText('Active');

  await nav.getByRole('button', { name: 'Production' }).click();
  await page.locator('.page-action').getByRole('button', { name: 'Record batch' }).click();
  const batch = page.getByRole('dialog', { name: 'Record finished batch' });
  await batch.getByLabel('Packet variant').selectOption({ label: 'E2E sweet · One box' });
  await batch.getByLabel('Packets made').fill('6');
  await batch.getByRole('button', { name: 'Record batch' }).click();
  await expect(batch).toBeHidden();

  await nav.getByRole('button', { name: 'Orders' }).click();
  await page.locator('.page-action').getByRole('button', { name: 'New order' }).click();
  const order = page.getByRole('dialog', { name: 'New customer order' });
  await order.getByLabel('Customer name').fill('E2E customer');
  await order.getByLabel('Phone').fill('9800000000');
  await order.locator('.item-editor select').selectOption({ index: 1 });
  await order.getByLabel('Quantity').fill('4');
  await order.getByRole('button', { name: 'Create order' }).click();
  await expect(order).toBeHidden();
  const row = page.getByRole('row').filter({ hasText: 'E2E customer' });
  await expect(row).toContainText('confirmed');
  await row.getByRole('button', { name: 'Fulfill' }).click();
  await expect(row).toContainText('fulfilled');
  await nav.getByRole('button', { name: 'Stock history' }).click();
  await expect(page.getByRole('table')).toContainText('E2E sweet');
});
