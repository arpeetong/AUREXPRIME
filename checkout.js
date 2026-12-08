// ==========================================
// 1. SHARED LOCALSTORAGE HELPERS
// ==========================================
const CART_KEY = 'aurex_cart'; // Single unified key for entire site

function getCart() {
    try {
        let cart = JSON.parse(localStorage.getItem(CART_KEY)) || 
                   JSON.parse(localStorage.getItem('cartItems')) || 
                   JSON.parse(localStorage.getItem('aurexCart')) || 
                   JSON.parse(localStorage.getItem('cart')) || [];
        
        return cart.map(item => ({
            ...item,
            quantity: item.quantity || item.qty || 1,
            qty: item.qty || item.quantity || 1,
            price: parseFloat(item.price) || 0,
            name: item.name || item.title || "PC Component",
            title: item.title || item.name || "PC Component",
            variant: item.variant || "Standard Edition"
        }));
    } catch (e) {
        console.error("Error reading cart from localStorage", e);
        return [];
    }
}

function saveCart(cart) {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(cart));
        localStorage.setItem('cartItems', JSON.stringify(cart));
        localStorage.setItem('aurexCart', JSON.stringify(cart));
        localStorage.setItem('cart', JSON.stringify(cart));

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
        let newQty = (cart[index].quantity || cart[index].qty || 1) + change;
        if (newQty <= 0) {
            cart.splice(index, 1);
        } else {
            cart[index].quantity = newQty;
            cart[index].qty = newQty;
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
        const totalCount = cart.reduce((sum, item) => sum + (item.quantity || item.qty || 1), 0);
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
            const itemQty = item.quantity || item.qty || 1;
            total += itemPrice * itemQty;

            const itemEl = document.createElement('div');
            itemEl.className = 'cart-item';
            itemEl.innerHTML = `
                <div style="flex:1; overflow:hidden;">
                    <span class="cart-item-title" style="font-weight:600; display:block;">${item.name}</span>
                    <div style="font-size:0.75rem; color:var(--text-muted);">Qty: ${itemQty} | ${item.variant}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span class="cart-item-price" style="font-weight:700; color:var(--accent);">₱${(itemPrice * itemQty).toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    <button onclick="removeItem(${index})" style="background: none; border: none; color: #ef4444; cursor: pointer; font-size: 1rem; padding: 0 4px;" title="Remove Item">&times;</button>
                </div>
            `;
            cartItemsContainer.appendChild(itemEl);
        });
    }

    if (cartTotalPriceEl) {
        cartTotalPriceEl.textContent = `₱${total.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
    }
}

// Global Event Delegation for Add-to-Cart
document.addEventListener('click', function(e) {
    const button = e.target.closest('.add-to-cart-btn');
    if (!button) return;

    e.preventDefault();
    const name = button.getAttribute('data-name') || button.getAttribute('data-title');
    const price = parseFloat(button.getAttribute('data-price')) || 0;
    const id = button.getAttribute('data-id') || name;
    const variant = button.getAttribute('data-variant') || 'Standard Edition';

    if (!name) {
        console.warn("Add to cart button missing data-name attribute!");
        return;
    }

    let cart = getCart();
    const existingItem = cart.find(item => item.name === name || item.title === name);

    if (existingItem) {
        let q = (existingItem.quantity || existingItem.qty || 1) + 1;
        existingItem.quantity = q;
        existingItem.qty = q;
    } else {
        cart.push({ id, name, title: name, price, quantity: 1, qty: 1, variant });
    }

    saveCart(cart);
    alert(`${name} has been added to your cart!`);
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
// 4. CHECKOUT PAGE LOGIC & ACCOUNT ISOLATION
// ==========================================
function getShippingFee() {
    const areaSelect = document.getElementById('shippingArea');
    const val = areaSelect ? areaSelect.value : '150';
    return parseFloat(val) || 150.00;
}

function renderOrderSummary() {
    const itemsContainer = document.getElementById('checkoutItemsList');
    if (!itemsContainer) return;

    const subtotalEl = document.getElementById('summarySubtotal') || document.getElementById('subtotalPrice');
    const vatEl = document.getElementById('summaryVat') || document.getElementById('taxPrice');
    const shippingEl = document.getElementById('summaryShipping') || document.getElementById('shippingPrice');
    const totalEl = document.getElementById('summaryGrandTotal') || document.getElementById('totalPrice');
    
    let cart = getCart();

    itemsContainer.innerHTML = '';
    let subtotal = 0;

    if (cart.length === 0) {
        itemsContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1rem;">Your cart is currently empty.</p>';
    } else {
        cart.forEach((item, index) => {
            const itemQty = item.quantity || item.qty || 1;
            subtotal += item.price * itemQty;

            const itemEl = document.createElement('div');
            itemEl.className = 'summary-item-row';
            itemEl.innerHTML = `
                <div>
                    <strong>${item.name}</strong>
                    <div style="font-size:0.75rem; color:var(--text-muted);">Qty: ${itemQty} | ${item.variant}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="color:var(--accent); font-weight:600;">₱${(item.price * itemQty).toLocaleString('en-US', {minimumFractionDigits: 2})}</span>
                    <button type="button" onclick="removeItem(${index})" style="background:none; border:none; color:#ef4444; cursor:pointer; font-size:0.8rem;" title="Remove">&times;</button>
                </div>
            `;
            itemsContainer.appendChild(itemEl);
        });
    }

    const vat = subtotal * 0.12;
    const shipping = cart.length > 0 ? getShippingFee() : 0;
    const total = subtotal + vat + shipping;

    if (subtotalEl) subtotalEl.textContent = `₱${subtotal.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
    if (vatEl) vatEl.textContent = `₱${vat.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
    if (shippingEl) shippingEl.textContent = `₱${shipping.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
    if (totalEl) totalEl.textContent = `₱${total.toLocaleString('en-US', {minimumFractionDigits: 2})}`;
}

const shippingAreaSelect = document.getElementById('shippingArea');
if (shippingAreaSelect) {
    shippingAreaSelect.addEventListener('change', renderOrderSummary);
}

// Payment Methods Toggle
window.togglePayment = function(type) {
    document.querySelectorAll('.payment-option').forEach(el => el.classList.remove('active'));
    const cardFields = document.getElementById('cardFields');
    const ewalletFields = document.getElementById('ewalletFields');
    const bankFields = document.getElementById('bankFields');

    if(cardFields) cardFields.style.display = type === 'card' ? 'block' : 'none';
    if(ewalletFields) ewalletFields.style.display = type === 'ewallet' ? 'block' : 'none';
    if(bankFields) bankFields.style.display = type === 'bank' ? 'block' : 'none';

    if(type === 'card') document.getElementById('optionCard')?.classList.add('active');
    if(type === 'ewallet') document.getElementById('optionEwallet')?.classList.add('active');
    if(type === 'bank') document.getElementById('optionBank')?.classList.add('active');
    if(type === 'cod') document.getElementById('optionCod')?.classList.add('active');
};

// ==========================================
// 5. INITIALIZATION & ORDER PLACEMENT
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Login Security Check for Checkout Page
    const currentUser = (localStorage.getItem('aurex_logged_in_user') || '').toLowerCase().trim();
    const isCheckoutPage = document.getElementById('checkoutItemsList') !== null;
    
    if (isCheckoutPage && (!currentUser || currentUser === 'guest')) {
        window.location.replace('index.html?signin=1&next=checkout.html');
        return;
    }

    const activeUserKey = currentUser && currentUser !== 'guest' ? currentUser : 'guest';
    const ordersStorageKey = `userOrders_${activeUserKey}`;

    const placeOrderBtn = document.getElementById('placeOrderBtn');
    if (placeOrderBtn) {
        placeOrderBtn.addEventListener('click', () => {
            let cart = getCart();
            if (cart.length === 0) {
                alert('Your cart is empty. Please add items before checking out.');
                return;
            }

            const gmail = document.getElementById('gmailAddress')?.value.trim() || document.getElementById('email')?.value.trim();
            const phone = document.getElementById('phoneNumber')?.value.trim() || document.getElementById('phone')?.value.trim();
            const firstName = document.getElementById('firstName')?.value.trim();
            const lastName = document.getElementById('lastName')?.value.trim();
            const street = document.getElementById('streetAddress')?.value.trim() || document.getElementById('address')?.value.trim();
            const city = document.getElementById('cityMunicipality')?.value.trim() || document.getElementById('city')?.value.trim();
            const province = document.getElementById('province')?.value.trim();
            const postal = document.getElementById('postalCode')?.value.trim() || document.getElementById('zip')?.value.trim();
            const termsCheck = document.getElementById('termsCheck');

            if (!gmail || !phone || !firstName || !lastName || !street || !city || !province || !postal) {
                alert('Please fill out all required contact and Philippine address fields.');
                return;
            }

            if (termsCheck && !termsCheck.checked) {
                alert('You must read and agree to the Terms & Regulations before placing your order.');
                return;
            }

            let userOrders = JSON.parse(localStorage.getItem(ordersStorageKey)) || [];
            const now = new Date();
            const formattedDate = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            const uniqueId = `AX-${Math.floor(100000 + Math.random() * 900000)}`;
            const shippingFee = getShippingFee();

            const groupedItems = cart.map(i => ({
                productName: i.name || i.title || "PC Component",
                variant: i.variant || "Standard Edition",
                qty: i.quantity || i.qty || 1,
                price: i.price || 0
            }));

            // Manual Approval Status (To Ship - Pending Admin Approval)
            const newOrder = {
                id: uniqueId,
                userKey: activeUserKey,
                status: 'toship',
                statusText: 'To Ship (Pending Admin Approval)',
                badgeClass: 'badge-toship',
                confirmedBySeller: false,
                items: groupedItems,
                shippingFee: shippingFee,
                date: formattedDate,
                courier: 'Aurex NCR Express Fleet',
                eta: '1-2 Days After Admin Approval',
                shippingInfo: { 
                    fullName: `${firstName} ${lastName}`, 
                    gmail, 
                    phone, 
                    address: `${street}, ${city}, ${province} ${postal}` 
                },
                timeline: [
                    { title: "Order Placed", desc: `Submitted by ${firstName}. Awaiting Admin Verification.`, time: new Date().toLocaleString(), done: true },
                    { title: "Admin Confirmation & Packing", desc: "Pending review by Aurex Prime team.", time: "Pending", done: false },
                    { title: "Out for Delivery", desc: "Will be dispatched after confirmation.", time: "Pending", done: false }
                ]
            };

            if (window.AurexOrders) AurexOrders.stampNewOrder(newOrder);
            userOrders.unshift(newOrder);
            localStorage.setItem(ordersStorageKey, JSON.stringify(userOrders));

            // also send to the admin list so it can be confirmed
            let allGlobalOrders = JSON.parse(localStorage.getItem('all_platform_orders')) || [];
            allGlobalOrders.unshift(newOrder);
            localStorage.setItem('all_platform_orders', JSON.stringify(allGlobalOrders));
            if (window.AurexOrders) AurexOrders.autoConfirmPending();

            // Clear Cart Storage Keys completely
            localStorage.removeItem(CART_KEY);
            localStorage.removeItem('cartItems');
            localStorage.removeItem('aurexCart');
            localStorage.removeItem('cart');

            try { sessionStorage.setItem('aurex_order_notice', `Order placed! Order ID: ${uniqueId}. Your order will be confirmed automatically 30 minutes after it is placed (shop hours 6:00 AM to 10:00 PM).`); } catch (e) {}
            window.location.href = 'track.html';
        });
    }

    renderOrderSummary();
});

// Run immediately on page load
window.addEventListener('pageshow', () => {
    updateCartUI();
    renderOrderSummary();
});
window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY || e.key === 'cartItems') {
        updateCartUI();
        renderOrderSummary();
    }
});

updateCartUI();
renderOrderSummary();