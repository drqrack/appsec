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

  // Product detail modal elements
  const productDetailModal = qs('#product-detail-modal');
  const productDetailClose = qs('#product-detail-close');
  const productDetailTitle = qs('#product-detail-title');
  const productDetailImage = qs('#product-detail-image');
  const productDetailDescription = qs('#product-detail-description');
  const productDetailFeatures = qs('#product-detail-features');
  const productDetailSpecs = qs('#product-detail-specs');
  const productDetailInstructions = qs('#product-detail-instructions');
  const productDetailPrice = qs('#product-detail-price');
  const productDetailVideos = qs('#product-detail-videos');
  const productDetailAddToCart = qs('#product-detail-add-to-cart');

  // Product details data
  const productDetails = {
    p3003: {
      description: "The 3003 Stun Gun + LED Flashlight 2 in 1 is a high-voltage, non-lethal protection device designed for personal safety. It features a powerful stun gun mechanism combined with a bright LED flashlight, making it a versatile self-defense tool for various situations.",
      features: [
        "Built-in safety switch and wrist strap to prevent accidental discharge",
        "Bright 120 lm LED flashlight with multiple lighting modes",
        "Rechargeable via included USB cable",
        "Compact and lightweight design for easy carrying",
        "Durable aluminum alloy construction",
        "Loud electrical discharge sound for deterrent effect"
      ],
      specs: [
        ["Voltage", "High voltage output"],
        ["Battery", "Rechargeable lithium-ion"],
        ["Charging Time", "2-3 hours"],
        ["Runtime", "Up to 3 hours (flashlight)"],
        ["Dimensions", "14.5 x 4.5 x 2.5 cm"],
        ["Weight", "180g"]
      ],
      instructions: `<p>To use the 3003 Stun Gun + LED Flashlight:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Ensure the device is fully charged before use.</li>
          <li>Attach the wrist strap securely to your hand.</li>
          <li>To activate the flashlight, press the light button once.</li>
          <li>To activate the stun function, slide the safety switch forward and press the stun button.</li>
          <li>In case of threat, aim for large muscle groups like shoulders, thighs, or hips.</li>
          <li>After use, slide the safety switch back to prevent accidental discharge.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/9f_PBzDhLwg?si=splOIlG2Z9WRSoeE",
        "https://www.youtube.com/embed/mACpIlAQ23M?si=Ab52ruKEcemjYBhQ"
      ]
    },
    pps01: {
      description: "Our Pepper Spray is a powerful self-defense tool that combines an effective OC formula with a specially designed spray pattern. The compact size makes it easy to carry while providing reliable protection when needed most.",
      features: [
        "10% OC formula for maximum effectiveness",
        "Stream pattern provides 12-foot effective range",
        "Twist-lock safety cap prevents accidental discharge",
        "Compact size fits easily in pocket or purse",
        "UV marking dye helps identify assailants",
        "Legal for civilian use in most jurisdictions"
      ],
      specs: [
        ["Formula", "10% OC (Oleoresin Capsicum)"],
        ["Spray Pattern", "Stream"],
        ["Range", "Up to 12 feet"],
        ["Capacity", "15ml"],
        ["Dimensions", "9 x 3 x 3 cm"],
        ["Sprays", "25-30 one-second bursts"]
      ],
      instructions: `<p>To use the Pepper Spray effectively:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Remove the twist-lock safety cap by rotating it counterclockwise.</li>
          <li>Hold the canister upright with the nozzle facing away from you.</li>
          <li>Aim for the attacker's face, particularly the eyes, nose, and mouth.</li>
          <li>Press the button firmly to release the spray in short bursts.</li>
          <li>Move away from the area immediately after spraying.</li>
          <li>Replace the safety cap when not in use.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/G5OaMBgffW8?si=jsvWUwJdi2DTe79C",
        "https://www.youtube.com/embed/_YHmzDDZ8LM?si=eITxUGv7eH2PUVvk"
      ]
    },
    p1108: {
      description: "The Stun Gun LED Flashlight TYPE 1108 Professional is a military-grade tactical flashlight with integrated stun gun functionality. Designed for security professionals, it offers powerful illumination and effective self-defense capabilities in one robust device.",
      features: [
        "1000 lm brightness with multiple lighting modes including strobe",
        "Strike bezel design for emergency glass breaking",
        "IPX4 water resistance for all-weather use",
        "Aircraft-grade aluminum construction",
        "Rechargeable battery with long runtime",
        "Tactical grip design with anti-roll feature"
      ],
      specs: [
        ["Brightness", "1000 lumens"],
        ["Battery", "Rechargeable 18650 Li-ion"],
        ["Modes", "High/Medium/Low/Strobe/SOS"],
        ["Runtime", "Up to 6 hours (medium mode)"],
        ["Water Resistance", "IPX4 rated"],
        ["Length", "15.2 cm"]
      ],
      instructions: `<p>To use the TYPE 1108 Professional Flashlight:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Press the tail switch once for momentary-on or click fully for constant-on.</li>
          <li>Cycle through brightness modes by pressing the mode button.</li>
          <li>For strobe mode, double-press the mode button quickly.</li>
          <li>To activate the stun function, remove the protective cap and press the stun button.</li>
          <li>The strike bezel can be used for emergency glass breaking or self-defense.</li>
          <li>Recharge using the included USB cable when battery is low.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/gaUyYVJAEos?si=BJkbgC2BjQINZBQW",
        "https://www.youtube.com/embed/9f_PBzDhLwg?si=splOIlG2Z9WRSoeE"
      ]
    },
    p928: {
      description: "The 928 Type Stun Gun Self-Defense Flashlight (VIPMOK-928) is an incredibly powerful personal protection device featuring thick electrodes and a distinctive sound effect discharge. Its compact design combines effective deterrent capabilities with practical everyday functionality.",
      features: [
        "Thick, durable electrodes for reliable operation",
        "Distinct discharge sound creates powerful deterrent effect",
        "Rechargeable battery for cost-effective use",
        "Integrated LED flashlight for everyday utility",
        "Compact design fits comfortably in hand or pocket",
        "Safety switch prevents accidental discharge"
      ],
      specs: [
        ["Voltage", "High voltage output"],
        ["Battery", "Rechargeable lithium-ion"],
        ["Charging Time", "2-3 hours"],
        ["Dimensions", "13 x 4 x 2 cm"],
        ["Weight", "165g"],
        ["Material", "ABS plastic with rubber coating"]
      ],
      instructions: `<p>To use the 928 Type Stun Gun Self-Defense Flashlight:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Ensure the device is fully charged before use.</li>
          <li>To activate the flashlight, press the light button.</li>
          <li>To prepare the stun function, slide the safety switch to the 'on' position.</li>
          <li>Press the stun button to activate the electrical discharge.</li>
          <li>For maximum effectiveness, apply the device to large muscle groups.</li>
          <li>After use, return the safety switch to the 'off' position.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/mACpIlAQ23M?si=Ab52ruKEcemjYBhQ",
        "https://www.youtube.com/embed/G5OaMBgffW8?si=jsvWUwJdi2DTe79C"
      ]
    },
    hc01: {
      description: "Our Metal Handcuffs are law enforcement grade restraint devices designed for security professionals. Made from high-quality stainless steel, they provide reliable restraint capabilities with safety and durability in mind.",
      features: [
        "Double-lock mechanism prevents over-tightening",
        "Includes two keys for secure operation",
        "Stainless steel construction for maximum durability",
        "Standard size fits most wrists",
        "Smooth ratchet mechanism for quick application",
        "Professional-grade quality meets law enforcement standards"
      ],
      specs: [
        ["Material", "Stainless steel"],
        ["Weight", "280g"],
        ["Locking Mechanism", "Double-lock"],
        ["Keys Included", "2"],
        ["Finish", "Nickel-plated"],
        ["Standards", "Meets professional requirements"]
      ],
      instructions: `<p>To use the Metal Handcuffs properly:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Ensure you have the keys readily available before application.</li>
          <li>Open the cuff by pressing the ratchet arm away from the cheek plate.</li>
          <li>Place the open cuff around the wrist and press the ratchet arm through the cheek plate until secure.</li>
          <li>To engage the double-lock, insert the key into the double-lock hole and turn away from the ratchet arm.</li>
          <li>To remove, insert the key into the key hole and turn toward the ratchet arm, then open the cuff.</li>
          <li>Store in the closed position when not in use to maintain spring tension.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/_YHmzDDZ8LM?si=eITxUGv7eH2PUVvk",
        "https://www.youtube.com/embed/gaUyYVJAEos?si=BJkbgC2BjQINZBQW"
      ]
    },
    p801: {
      description: "The Self Defence Shock Device (801 Type) is a high-voltage stun gun built with an integrated flashlight in a compact, easy-to-carry design. Perfect for everyday carry, it provides reliable personal protection with practical utility features.",
      features: [
        "Compact, pocket-friendly design for easy carrying",
        "Integrated LED flashlight for everyday utility",
        "Wrist strap with disable pin for added safety",
        "Rechargeable battery eliminates need for replacements",
        "Non-slip grip surface for secure handling",
        "Loud electrical discharge creates deterrent effect"
      ],
      specs: [
        ["Voltage", "High voltage output"],
        ["Battery", "Rechargeable lithium-ion"],
        ["Charging Time", "2-3 hours"],
        ["Flashlight", "80 lumens LED"],
        ["Dimensions", "12 x 3.5 x 2 cm"],
        ["Weight", "120g"]
      ],
      instructions: `<p>To use the 801 Type Self Defence Shock Device:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Attach the wrist strap securely and insert the disable pin.</li>
          <li>To use the flashlight, press the light button once.</li>
          <li>To prepare the stun function, ensure the disable pin is inserted and slide the safety switch to 'on'.</li>
          <li>Press the stun button to activate the electrical discharge.</li>
          <li>In emergency situations, pulling the wrist strap will remove the disable pin and deactivate the device.</li>
          <li>Recharge regularly using the included USB cable.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/G5OaMBgffW8?si=jsvWUwJdi2DTe79C",
        "https://www.youtube.com/embed/_YHmzDDZ8LM?si=eITxUGv7eH2PUVvk"
      ]
    },
    sp02: {
      description: "The SP02 Stun Gun + LED + Alarm + Laser + 3 Air Cartridges is our most advanced personal protection system. This comprehensive device combines multiple security features including a stun gun, bright LED flashlight, loud alarm, precision laser sight, and three air cartridges for extended range protection.",
      features: [
        "Includes 3 air cartridges for multiple uses",
        "Built-in laser sight for accurate targeting",
        "Integrated 130dB alarm for deterrent effect",
        "LED flashlight module with multiple brightness settings",
        "Rechargeable battery with status indicator",
        "Ergonomic grip with safety switch"
      ],
      specs: [
        ["Cartridge Range", "15 feet"],
        ["Alarm Volume", "130dB"],
        ["Laser Class", "Class IIIa (< 5mW)"],
        ["LED Brightness", "150 lumens"],
        ["Battery Life", "Up to 50 discharges"],
        ["Weight (loaded)", "350g"]
      ],
      instructions: `<p>To use the SP02 Stun Gun system:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Ensure a cartridge is properly installed if desired.</li>
          <li>Turn on the device using the main power switch.</li>
          <li>The laser sight can be activated using the laser button.</li>
          <li>The LED flashlight has three modes: low, high, and strobe.</li>
          <li>To activate the alarm, press and hold the alarm button for 2 seconds.</li>
          <li>For the stun function, remove the safety cap and press the trigger.</li>
          <li>To replace a cartridge, ensure the device is powered off, then eject the used cartridge and insert a new one.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/9f_PBzDhLwg?si=splOIlG2Z9WRSoeE",
        "https://www.youtube.com/embed/mACpIlAQ23M?si=Ab52ruKEcemjYBhQ"
      ]
    },
    spc01: {
      description: "The SPC Spare Air Cartridge is a replacement cartridge specifically designed for the Taser Stun Gun with Laser Sight. These cartridges provide extended range protection and are easy to install, ensuring your device is always ready when needed.",
      features: [
        "Compatible with SP02 model stun guns",
        "Easy snap-in replacement design",
        "Lightweight and durable construction",
        "15-foot effective range",
        "Barbed probes for secure connection",
        "Individually sealed for freshness and reliability"
      ],
      specs: [
        ["Compatibility", "SP02 Stun Gun models"],
        ["Range", "Up to 15 feet"],
        ["Deployment", "Compressed air system"],
        ["Probe Type", "Barbed"],
        ["Wire Length", "15 feet"],
        ["Shelf Life", "5 years (sealed)"]
      ],
      instructions: `<p>To replace an air cartridge:</p>
        <ol class="list-decimal ml-5 space-y-1 mt-2">
          <li>Ensure the stun gun is powered off completely.</li>
          <li>Point the device in a safe direction, away from yourself and others.</li>
          <li>Press the cartridge release button to eject the used cartridge.</li>
          <li>Remove the protective cap from the new cartridge.</li>
          <li>Align the new cartridge with the mounting slot and press firmly until it clicks into place.</li>
          <li>Test the fit by gently pulling on the cartridge to ensure it's secure.</li>
          <li>Power on the device and verify the cartridge status indicator shows ready.</li>
        </ol>`,
      videos: [
        "https://www.youtube.com/embed/mACpIlAQ23M?si=Ab52ruKEcemjYBhQ",
        "https://www.youtube.com/embed/G5OaMBgffW8?si=jsvWUwJdi2DTe79C"
      ]
    }
  };

  function openProductDetail(productId) {
    if (!productDetailModal || !productDetails[productId]) return;
    
    const product = document.querySelector(`[data-product-id="${productId}"]`);
    if (!product) return;
    
    const name = product.getAttribute('data-name');
    const price = parseFloat(product.getAttribute('data-price') || '0');
    const image = product.getAttribute('data-image');
    const details = productDetails[productId];
    
    // Set basic product info
    productDetailTitle.textContent = name;
    productDetailImage.src = image;
    productDetailImage.alt = name;
    productDetailDescription.textContent = details.description;
    productDetailPrice.textContent = formatCurrency(price);
    
    // Set features
    productDetailFeatures.innerHTML = details.features
      .map(feature => `<li class="flex gap-2"><i class="fa-regular fa-circle-check text-emerald-500 mt-1"></i>${feature}</li>`)
      .join('');
    
    // Set specifications
    productDetailSpecs.innerHTML = details.specs
      .map(([key, value]) => `<div class="font-semibold">${key}:</div><div>${value}</div>`)
      .join('');
    
    // Set instructions
    productDetailInstructions.innerHTML = details.instructions;
    
    // Set videos
    productDetailVideos.innerHTML = details.videos
      .map(videoUrl => `
        <div class="relative rounded-xl overflow-hidden shadow aspect-video">
          <iframe
            width="560"
            height="315"
            src="${videoUrl}"
            title="Product Video"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen
          ></iframe>
        </div>
      `)
      .join('');
    
    // Set add to cart button data
    productDetailAddToCart.setAttribute('data-product-id', productId);
    
    // Show modal
    productDetailModal.classList.remove('hidden');
  }

  function closeProductDetail() {
    if (!productDetailModal) return;
    productDetailModal.classList.add('hidden');
  }

  // Product detail events
  if (productDetailClose) {
    productDetailClose.addEventListener('click', closeProductDetail);
  }
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProductDetail();
      closePayment();
      closeCart();
    }
  });

  if (productDetailAddToCart) {
    productDetailAddToCart.addEventListener('click', () => {
      const productId = productDetailAddToCart.getAttribute('data-product-id');
      if (!productId) return;
      
      const product = document.querySelector(`[data-product-id="${productId}"]`);
      if (!product) return;
      
      const name = product.getAttribute('data-name');
      const price = parseFloat(product.getAttribute('data-price') || '0');
      const image = product.getAttribute('data-image');
      
      let cart = loadCart();
      const existing = cart.find((it) => it.id === productId);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ id: productId, name, price, image, quantity: 1 });
      }
      saveCart(cart);
      renderCart();
      
      closeProductDetail();
      openCart();
    });
  }

  // Add to cart (event delegation)
  if (productGrid) {
    productGrid.addEventListener('click', (e) => {
      const addToCartBtn = e.target.closest('.add-to-cart');
      const viewDetailsBtn = e.target.closest('button:not(.add-to-cart)');
      
      if (!addToCartBtn && !viewDetailsBtn) return;
      
      const card = e.target.closest('[data-product-id]');
      if (!card) return;
      const id = card.getAttribute('data-product-id');
      
      if (addToCartBtn) {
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
      } else if (viewDetailsBtn) {
        openProductDetail(id);
      }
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


