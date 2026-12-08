// ==========================================
// 1. SHARED LOCALSTORAGE HELPERS
// ==========================================
const CART_KEY = 'aurex_cart'; // Single unified key for entire site

function getCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch (e) {
        console.error("Error reading cart from localStorage", e);
        return [];
    }
}

function saveCart(cart) {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        updateCartUI();
        if (typeof renderOrderSummary === 'function') {
            renderOrderSummary();
        }
    } catch (e) {
        console.error("Error saving cart to localStorage", e);
    }
}

// ==========================================
// 2. GLOBAL CART FUNCTIONS (For Modals & Buttons)
// ==========================================
window.removeItem = function(index) {
    let cart = getCart();
    cart.splice(index, 1);
    saveCart(cart);
};

window.updateQuantity = function(index, change) {
    let cart = getCart();
    if (cart[index]) {
        cart[index].quantity = (cart[index].quantity || 1) + change;
        if (cart[index].quantity <= 0) {
            cart.splice(index, 1);
        }
        saveCart(cart);
    }
};

// ==========================================
// 3. UI UPDATE LOGIC (Badges & Modals)
// ==========================================
function updateCartUI() {
    const cart = getCart();
    const cartCountEl = document.getElementById('cartCount');
    const cartItemsContainer = document.getElementById('cartItemsContainer');
    const cartTotalPriceEl = document.getElementById('cartTotalPrice');

    // Update Navbar Badge across pages
    if (cartCountEl) {
        const totalCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
        cartCountEl.textContent = totalCount;
    }

    if (!cartItemsContainer) return;

    cartItemsContainer.innerHTML = '';
    let total = 0;

    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1.5rem;">Your cart is empty.</p>';
    } else {
        cart.forEach((item, index) => {
            const itemPrice = parseFloat(item.price) || 0;
            const itemQty = item.quantity || 1;
            total += itemPrice * itemQty;

            const itemEl = document.createElement('div');
            itemEl.className = 'cart-item';
            itemEl.innerHTML = `
                <span class="cart-item-title">${item.name} (x${itemQty})</span>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span class="cart-item-price">₱${(itemPrice * itemQty).toFixed(2)}</span>
                    <button onclick="removeItem(${index})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 1rem; padding: 0 4px;" title="Remove Item">&times;</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemEl);
        });
    }

    if (cartTotalPriceEl) {
        cartTotalPriceEl.textContent = `₱${total.toFixed(2)}`;
    }
}

// Global Event Delegation for Add-to-Cart
document.addEventListener('click', function(e) {
    const button = e.target.closest('.add-to-cart-btn');
    if (!button) return;

    e.preventDefault();
    const name = button.getAttribute('data-name');
    const price = parseFloat(button.getAttribute('data-price')) || 0;
    const id = button.getAttribute('data-id') || name;
    const image = button.getAttribute('data-image') || '';
    const variant = button.getAttribute('data-variant') || 'Standard Edition';

    if (!name) {
        console.warn("Add to cart button missing data-name attribute!");
        return;
    }

    let cart = getCart();
    const existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.quantity = (existingItem.quantity || 1) + 1;
    } else {
        cart.push({ id, name, price, quantity: 1, image, variant });
    }

    saveCart(cart);
});

// Category Filters
const filterBtns = document.querySelectorAll('.filter-btn');
const productCards = document.querySelectorAll('.product-image-card');
if (filterBtns.length > 0) {
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const category = btn.getAttribute('data-category');
            productCards.forEach(card => {
                if (category === 'all' || card.getAttribute('data-category') === category) {
                    card.style.display = 'flex';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });
}

// Modal Controls
const cartModal = document.getElementById('cartModal');
const cartModalBtn = document.getElementById('cartModalBtn');
const checkoutNav = document.getElementById('checkoutNav');
const closeModal = document.getElementById('closeModal');
const clearCartBtn = document.getElementById('clearCartBtn');
const processCheckoutBtn = document.getElementById('processCheckoutBtn');

if (cartModalBtn) cartModalBtn.addEventListener('click', () => { updateCartUI(); if (cartModal) cartModal.style.display = 'flex'; });
if (checkoutNav) checkoutNav.addEventListener('click', (e) => { e.preventDefault(); updateCartUI(); if (cartModal) cartModal.style.display = 'flex'; });
if (closeModal) closeModal.addEventListener('click', () => { if (cartModal) cartModal.style.display = 'none'; });
window.addEventListener('click', (e) => { if (e.target === cartModal) cartModal.style.display = 'none'; });

if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => { saveCart([]); });
}

if (processCheckoutBtn) {
    processCheckoutBtn.addEventListener('click', () => {
        const cart = getCart();
        if (cart.length === 0) {
            alert('Your cart is empty!');
            return;
        }
        window.location.href = 'checkout.html';
    });
}

// ==========================================
// 4. CHECKOUT PAGE LOGIC (For checkout.html)
// ==========================================
function renderOrderSummary() {
    const itemsContainer = document.getElementById('checkoutItemsList');
    if (!itemsContainer) return;

    const subtotalEl = document.getElementById('subtotalPrice');
    const taxEl = document.getElementById('taxPrice');
    const totalEl = document.getElementById('totalPrice');
    let cart = getCart();

    itemsContainer.innerHTML = '';
    let subtotal = 0;

    if (cart.length === 0) {
        itemsContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1rem;">Your cart is currently empty.</p>';
    } else {
        cart.forEach((item, index) => {
            subtotal += item.price * (item.quantity || 1);
            const itemEl = document.createElement('div');
            itemEl.className = 'cart-item';
            itemEl.innerHTML = `
                <div class="cart-item-details">
                    <span class="cart-item-title" title="${item.name}">${item.name}</span>
                    <span class="cart-item-price">₱${(item.price * (item.quantity || 1)).toFixed(2)}</span>
                </div>
                <div class="cart-item-actions">
                    <button type="button" class="qty-btn" onclick="updateQuantity(${index}, -1)">-</button>
                    <span class="item-qty">${item.quantity || 1}</span>
                    <button type="button" class="qty-btn" onclick="updateQuantity(${index}, 1)">+</button>
                    <button type="button" class="remove-btn" onclick="removeItem(${index})">Remove</button>
                </div>
            `;
            itemsContainer.appendChild(itemEl);
        });
    }

    const tax = subtotal * 0.12;
    const total = subtotal + tax;

    if (subtotalEl) subtotalEl.textContent = `₱${subtotal.toFixed(2)}`;
    if (taxEl) taxEl.textContent = `₱${tax.toFixed(2)}`;
    if (totalEl) totalEl.textContent = `₱${total.toFixed(2)}`;
}

// Payment Methods & Form Interaction
window.togglePayment = function(type) {
    document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('active'));
    const cardFields = document.getElementById('cardFields');
    const ewalletFields = document.getElementById('ewalletFields');
    const codFields = document.getElementById('codFields');

    if(cardFields) cardFields.style.display = type === 'card' ? 'grid' : 'none';
    if(ewalletFields) ewalletFields.style.display = type === 'ewallet' ? 'block' : 'none';
    if(codFields) codFields.style.display = type === 'cod' ? 'block' : 'none';

    if(type === 'card') document.getElementById('optionCard')?.classList.add('active');
    if(type === 'ewallet') {
        document.getElementById('optionEwallet')?.classList.add('active');
    } else {
        const ewProvider = document.getElementById('ewalletProvider');
        if(ewProvider) ewProvider.value = '';
        const fillUpContainer = document.getElementById('fillUpContainer');
        if(fillUpContainer) fillUpContainer.style.display = 'none';
        const dynamicInputContainer = document.getElementById('dynamicInputContainer');
        if(dynamicInputContainer) dynamicInputContainer.innerHTML = '';
    }
    if(type === 'cod') document.getElementById('optionCod')?.classList.add('active');
};

const ewalletProvider = document.getElementById('ewalletProvider');
const fillUpContainer = document.getElementById('fillUpContainer');
const fillUpBtn = document.getElementById('fillUpBtn');
const dynamicInputContainer = document.getElementById('dynamicInputContainer');

if (ewalletProvider) {
    ewalletProvider.addEventListener('change', function() {
        if (this.value) {
            fillUpContainer.style.display = 'block';
        } else {
            fillUpContainer.style.display = 'none';
            dynamicInputContainer.innerHTML = '';
        }
    });
}

if (fillUpBtn) {
    fillUpBtn.addEventListener('click', function() {
        const provider = ewalletProvider.value;
        let labelText = 'Account Details';

        if (provider === 'gcash') {
            labelText = 'GCash Mobile Number (e.g., 09123456789)';
        } else if (provider === 'maya') {
            labelText = 'Maya Mobile Number (e.g., 09123456789)';
        } else if (provider === 'paypal') {
            labelText = 'PayPal Email Address';
        }

        dynamicInputContainer.innerHTML = `
            <div class="form-group">
                <label for="ewalletDetailInput">${labelText} *</label>
                <input type="${provider === 'paypal' ? 'email' : 'text'}" id="ewalletDetailInput" placeholder="Enter your ${provider.toUpperCase()} details..." required>
            </div>
        `;
    });
}

// ==========================================
// 5. INITIALIZATION ON PAGE LOAD
// ==========================================
window.addEventListener('pageshow', () => {
    updateCartUI();
    renderOrderSummary();
});
window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) {
        updateCartUI();
        renderOrderSummary();
    }
});

// Run immediately on script load
updateCartUI();
renderOrderSummary();