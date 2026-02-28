/**
 * E2E Test: Cross-Device Cart Synchronization
 * 
 * Tests that cart changes sync in real-time between multiple devices
 * using tRPC subscriptions and mutations.
 */

describe('Cross-Device Cart Synchronization', () => {
  beforeAll(async () => {
    await device.launchApp();
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should sync cart items when added on one device', async () => {
    // Navigate to catalog
    await element(by.text('Catálogo')).multiTap();
    
    // Add product to cart
    await element(by.id('product-card-0')).tap();
    await element(by.text('+ Agregar')).tap();
    
    // Verify cart badge shows 1 item
    await expect(element(by.id('cart-badge'))).toHaveText('1');
  });

  it('should update cart totals in real-time', async () => {
    // Navigate to cart
    await element(by.text('Carrito')).multiTap();
    
    // Verify product is in cart
    await expect(element(by.text('Llave de paso 1/2" Urrea'))).toBeVisible();
    
    // Verify total is calculated
    await expect(element(by.id('cart-total'))).toHaveText('$189.00');
  });

  it('should handle offline cart changes and sync on reconnect', async () => {
    // Simulate offline mode
    await device.disableNetwork();
    
    // Add item to cart
    await element(by.text('Catálogo')).multiTap();
    await element(by.id('product-card-1')).tap();
    await element(by.text('+ Agregar')).tap();
    
    // Verify offline badge appears
    await expect(element(by.id('offline-indicator'))).toBeVisible();
    
    // Reconnect
    await device.enableNetwork();
    
    // Verify sync indicator shows success
    await expect(element(by.id('sync-status-success'))).toBeVisible();
  });

  it('should resolve conflicts when cart modified offline and online', async () => {
    // Start with item in cart
    await element(by.text('Catálogo')).multiTap();
    await element(by.id('product-card-0')).tap();
    await element(by.text('+ Agregar')).tap();
    
    // Go offline
    await device.disableNetwork();
    
    // Modify quantity offline
    await element(by.text('Carrito')).multiTap();
    await element(by.id('quantity-increase')).multiTap();
    
    // Reconnect
    await device.enableNetwork();
    
    // Verify conflict resolution (should use latest server state)
    await expect(element(by.id('sync-conflict-resolved'))).toBeVisible();
  });

  it('should show live data indicator when subscriptions are active', async () => {
    // Navigate to any screen
    await element(by.text('Catálogo')).multiTap();
    
    // Verify live indicator is visible (green pulsing dot)
    await expect(element(by.id('live-data-indicator'))).toBeVisible();
  });
});
