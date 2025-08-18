// AppSec storefront interactions: mobile menu, year, product filters, and cart

(function () {
  // Utilities
  const qs = (sel, root = document) => root.querySelector(sel);
  const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Year
  const yearSpan = qs('#year');
  if (yearSpan) yearSpan.textContent = new Date().getFullYear().toString();

  // Mobile menu
  const mobileMenuButton = qs('#mobile-menu-button');
  const mobileMenu = qs('#mobile-menu');
  if (mobileMenuButton && mobileMenu) {
    mobileMenuButton.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }

  // Product filters
  const filtersContainer = qs('#product-filters');
  const productGrid = qs('#product-grid');
  if (filtersContainer && productGrid) {
    filtersContainer.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-filter]');
      if (!btn) return;

      const filter = btn.getAttribute('data-filter');

      // UI active styles
      qsa('button[data-filter]', filtersContainer).forEach((b) => {
        b.classList.remove('bg-amber-500', 'text-slate-900');
        b.classList.add('bg-white', 'text-slate-800', 'border', 'border-slate-200');
      });
      btn.classList.add('bg-amber-500', 'text-slate-900');
      btn.classList.remove('bg-white', 'text-slate-800', 'border', 'border-slate-200');

      // Filter products
      qsa('[data-category]', productGrid).forEach((card) => {
        const category = card.getAttribute('data-category');
        const show = filter === 'all' || category === filter;
        card.classList.toggle('hidden', !show);
      });
    });
  }

  // Cart state
  const CART_KEY = 'appsec_cart_v1';
  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }
  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function formatCurrency(amount) {
    const rounded = Math.round(amount * 100) / 100;
    return `GHC ${rounded.toFixed(2)}`;
  }

  // Cart UI elements
  const cartDrawer = qs('#cart-drawer');
  const cartOverlay = qs('#cart-overlay');
  const cartOpenDesktop = qs('#cart-button');
  const cartOpenMobile = qs('#cart-button-mobile');
  const cartClose = qs('#cart-close');
  const cartItemsContainer = qs('#cart-items');
  const cartSubtotalEl = qs('#cart-subtotal');
  const cartClearBtn = qs('#cart-clear');
  const cartCheckoutBtn = qs('#cart-checkout');
  const cartCountDesktop = qs('#cart-count');
  const cartCountMobile = qs('#cart-count-mobile');

  function getSubtotal(cart) {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  function getCount(cart) {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }

  function updateCartCount(cart) {
    const count = getCount(cart);
    if (cartCountDesktop) cartCountDesktop.textContent = String(count);
    if (cartCountMobile) cartCountMobile.textContent = String(count);
  }

  function renderCart() {
    const cart = loadCart();
    if (!cartItemsContainer) return;

    if (cart.length === 0) {
      cartItemsContainer.innerHTML = '<p class="text-sm text-slate-600">Your cart is empty.</p>';
    } else {
      cartItemsContainer.innerHTML = cart
        .map(
          (item) => `
        <div class="flex items-center gap-3 border rounded-lg p-3" data-cart-id="${item.id}">
          <img src="${item.image}" alt="${item.name}" class="w-16 h-16 rounded object-cover" />
          <div class="flex-1 min-w-0">
            <p class="font-semibold truncate">${item.name}</p>
            <p class="text-sm text-slate-600">${formatCurrency(item.price)}</p>
          </div>
          <div class="flex items-center gap-2">
            <button class="qty-decrease rounded px-2 py-1 border hover:bg-slate-100" aria-label="Decrease">-</button>
            <span class="w-6 text-center">${item.quantity}</span>
            <button class="qty-increase rounded px-2 py-1 border hover:bg-slate-100" aria-label="Increase">+</button>
          </div>
          <div class="w-20 text-right font-semibold">${formatCurrency(item.price * item.quantity)}</div>
          <button class="remove-item ml-2 rounded p-2 hover:bg-slate-100" aria-label="Remove"><i class="fa-solid fa-trash"></i></button>
        </div>`
        )
        .join('');
    }

    if (cartSubtotalEl) cartSubtotalEl.textContent = formatCurrency(getSubtotal(cart));
    updateCartCount(cart);
  }

  function openCart() {
    if (!cartDrawer || !cartOverlay) return;
    cartDrawer.classList.remove('translate-x-full');
    cartOverlay.classList.remove('hidden');
  }

  function closeCart() {
    if (!cartDrawer || !cartOverlay) return;
    cartDrawer.classList.add('translate-x-full');
    cartOverlay.classList.add('hidden');
  }

  // Cart events
  if (cartOpenDesktop) cartOpenDesktop.addEventListener('click', openCart);
  if (cartOpenMobile) cartOpenMobile.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartOverlay) cartOverlay.addEventListener('click', closeCart);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
  });

  if (cartClearBtn) {
    cartClearBtn.addEventListener('click', () => {
      saveCart([]);
      renderCart();
    });
  }

  if (cartItemsContainer) {
    cartItemsContainer.addEventListener('click', (e) => {
      const dec = e.target.closest('.qty-decrease');
      const inc = e.target.closest('.qty-increase');
      const rem = e.target.closest('.remove-item');
      const row = e.target.closest('[data-cart-id]');
      if (!row) return;
      const id = row.getAttribute('data-cart-id');
      let cart = loadCart();
      const idx = cart.findIndex((it) => it.id === id);
      if (idx === -1) return;

      if (dec) {
        cart[idx].quantity = Math.max(1, cart[idx].quantity - 1);
      } else if (inc) {
        cart[idx].quantity += 1;
      } else if (rem) {
        cart.splice(idx, 1);
      } else {
        return;
      }
      saveCart(cart);
      renderCart();
    });
  }

  // Payment modal elements
  const paymentModal = qs('#payment-modal');
  const paymentClose = qs('#payment-close');
  const paymentCancel = qs('#payment-cancel');
  const paymentPaid = qs('#payment-paid');
  const paymentAmount = qs('#payment-amount');
  const paymentRef = qs('#payment-reference');
  const paymentNumber = qs('#payment-number');
  const copyAmount = qs('#payment-copy-amount');
  const copyNumber = qs('#payment-copy-number');
  const copyRef = qs('#payment-copy-ref');

  function generateReference() {
    const now = new Date();
    const ts = now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
    const rnd = Math.floor(Math.random() * 900 + 100);
    return `APPSEC-${ts}-${rnd}`;
  }

  function openPayment() {
    if (!paymentModal) return;
    const subtotal = getSubtotal(loadCart());
    if (paymentAmount) paymentAmount.textContent = formatCurrency(subtotal);
    if (paymentRef) paymentRef.textContent = generateReference();
    paymentModal.classList.remove('hidden');
  }

  function closePayment() {
    if (!paymentModal) return;
    paymentModal.classList.add('hidden');
  }

  function copyText(el) {
    if (!el) return;
    const text = el.textContent || '';
    navigator.clipboard?.writeText(text).catch(() => {});
  }

  if (cartCheckoutBtn) cartCheckoutBtn.addEventListener('click', () => {
    if (getCount(loadCart()) === 0) return;
    closeCart();
    openPayment();
  });

  if (paymentClose) paymentClose.addEventListener('click', closePayment);
  if (paymentCancel) paymentCancel.addEventListener('click', closePayment);
  if (paymentPaid)
    paymentPaid.addEventListener('click', () => {
      // Mark as paid: clear cart and give a simple confirmation
      saveCart([]);
      renderCart();
      closePayment();
      alert('Thank you! Your payment will be verified shortly.');
    });
  if (copyAmount) copyAmount.addEventListener('click', () => copyText(paymentAmount));
  if (copyNumber) copyNumber.addEventListener('click', () => copyText(paymentNumber));
  if (copyRef) copyRef.addEventListener('click', () => copyText(paymentRef));

  // Add to cart (event delegation)
  if (productGrid) {
    productGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.add-to-cart');
      if (!btn) return;
      const card = e.target.closest('[data-product-id]');
      if (!card) return;
      const id = card.getAttribute('data-product-id');
      const name = card.getAttribute('data-name');
      const price = parseFloat(card.getAttribute('data-price') || '0');
      const image = card.getAttribute('data-image');

      let cart = loadCart();
      const existing = cart.find((it) => it.id === id);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ id, name, price, image, quantity: 1 });
      }
      saveCart(cart);
      renderCart();
      openCart();
    });
  }

  // Initial render
  renderCart();
  // Populate contact product select
  const productSelect = qs('#product-select');
  if (productSelect && productGrid) {
    const options = qsa('[data-product-id]', productGrid).map((card) => ({
      id: card.getAttribute('data-product-id'),
      name: card.getAttribute('data-name') || 'Product',
    }));
    options.forEach((opt) => {
      const o = document.createElement('option');
      o.value = opt.id;
      o.textContent = opt.name;
      productSelect.appendChild(o);
    });
  }

  // Contact form submit -> mailto
  const contactForm = qs('#contact-form');
  const contactStatus = qs('#contact-status');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(contactForm);
      const name = String(formData.get('name') || '').trim();
      const email = String(formData.get('email') || '').trim();
      const phone = String(formData.get('phone') || '').trim();
      const productId = String(formData.get('product') || '');
      const productName = productId
        ? (qsa('[data-product-id="' + productId + '"]', productGrid)[0]?.getAttribute('data-name') || productId)
        : '';
      const message = String(formData.get('message') || '').trim();
      const consent = /** @type {HTMLInputElement|null} */ (qs('#consent'))?.checked;

      if (!name || !email || !message) {
        if (contactStatus) contactStatus.textContent = 'Please fill in name, email and message.';
        return;
      }
      if (!consent) {
        if (contactStatus) contactStatus.textContent = 'Please agree to be contacted.';
        return;
      }

      const to = contactForm.getAttribute('data-email') || 'support@appsec.com';
      const subject = encodeURIComponent(`Enquiry${productName ? ` about ${productName}` : ''} from ${name}`);
      const lines = [
        `Name: ${name}`,
        `Email: ${email}`,
        phone ? `Phone: ${phone}` : null,
        productName ? `Product: ${productName}` : 'Product: General enquiry',
        '',
        message,
      ].filter(Boolean);
      const body = encodeURIComponent(lines.join('\n'));
      const url = `mailto:${to}?subject=${subject}&body=${body}`;
      window.location.href = url;
      if (contactStatus) contactStatus.textContent = 'Opening your email client...';
    });
  }
})();


