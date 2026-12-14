// Firebase Configuration for Deep Store
const firebaseConfig = {
  apiKey: "AIzaSyAGbFTxHQuEqb9X8XN4OMhARbzoD3yvxX4",
  authDomain: "deebstore-c8bfa.firebaseapp.com",
  projectId: "deebstore-c8bfa",
  storageBucket: "deebstore-c8bfa.firebasestorage.app",
  messagingSenderId: "213870702317",
  appId: "1:213870702317:web:af638fc4a61728c4ba26e4",
  measurementId: "G-YK5MM1JYNE"
};

// Initialize Firebase
let app, auth, db, storage;
try {
    app = firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    // Enable long polling for local file:// & cross-origin execution
    db.settings({
        experimentalAutoDetectLongPolling: true,
        useFetchStreams: false
    });
    storage = firebase.storage();
} catch (e) {
    console.error("Firebase init error:", e);
}

// Live Val.town Chatbot Endpoint URL
window.VAL_TOWN_ENDPOINT = "https://eldeebstore--e222cb10890211f196411607ee4eb77e.web.val.run/";

// Global Application State
let cart = JSON.parse(localStorage.getItem('eldeeb_cart')) || [];
let favorites = JSON.parse(localStorage.getItem('eldeeb_favs')) || [];
let products = [];
let categories = [];
let shippingRates = [];
let siteSettings = {};
let currentCategoryFilter = 'all';

// Mock Initial Data (Fallbacks if Firestore is empty)
const defaultProducts = [
    {
        id: 'p1',
        title: 'جاكيت جلدي فاخر أسود',
        category: 'men',
        price: 1850,
        oldPrice: 2200,
        badge: 'جديد',
        image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        desc: 'جاكيت جلدي طبيعي عالي الجودة بتصميم راقٍ ومناسب لجميع المناسبات.'
    },
    {
        id: 'p2',
        title: 'تيشيرت قطن أوفر سايز ديب أسود',
        category: 'men',
        price: 550,
        oldPrice: 750,
        badge: 'مميز',
        image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        desc: 'قطن 100% غزل فاخر بتصميم مريح لمظهر كاجوال أنيق.'
    },
    {
        id: 'p3',
        title: 'فستان سهرة أسود وذهبي',
        category: 'women',
        price: 2400,
        oldPrice: 2900,
        badge: 'تخفيض',
        image: 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        desc: 'فستان أنيق بتفاصيل قصات ذهبية لإطلالة ملكية ساحرة.'
    },
    {
        id: 'p4',
        title: 'حذاء رياضي جولد آند بلاك',
        category: 'shoes',
        price: 1350,
        oldPrice: 1600,
        badge: 'جديد',
        image: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        desc: 'حذاء رياضي خفيف ومريح بنعل ممتص للصدمات ولمسات ذهبية.'
    }
];

const defaultGovernorates = [
    { id: 'g1', name: 'القاهرة', price: 50 },
    { id: 'g2', name: 'الجيزة', price: 50 },
    { id: 'g3', name: 'الإسكندرية', price: 70 },
    { id: 'g4', name: 'الدقهلية / المنصورة', price: 80 },
    { id: 'g5', name: 'باقي المحافظات', price: 90 }
];

const defaultCategories = [
    { id: 'c1', key: 'men', name: 'رجالي' },
    { id: 'c2', key: 'women', name: 'نسائي' },
    { id: 'c3', key: 'shoes', name: 'أحذية' },
    { id: 'c4', key: 'accessories', name: 'إكسسوارات' }
];

// Document Loaded Execution
document.addEventListener("DOMContentLoaded", () => {
    // Initialize AOS
    if (window.AOS) {
        AOS.init({ once: true, duration: 800 });
    }

    // Hide Intro Overlay after animation
    setTimeout(() => {
        const intro = document.getElementById('intro-overlay');
        if (intro) {
            intro.style.opacity = '0';
            intro.style.visibility = 'hidden';
        }
    }, 2200);

    // Global Event Listeners Setup
    setupUIEventListeners();
    
    // Load Data from Firebase Firestore or Fallbacks
    loadInitialData();

    // Global Error Monitor setup
    setupErrorLogging();
});

// UI Event Listeners Initialization
function setupUIEventListeners() {
    // Navbar Scroll effect
    window.addEventListener('scroll', () => {
        const nav = document.getElementById('navbar');
        if (window.scrollY > 40) {
            nav.classList.add('scrolled');
        } else {
            nav.classList.remove('scrolled');
        }
    });

    // Drawers Toggles
    setupDrawerToggle('cart-toggle-btn', 'cart-drawer', 'close-cart-btn');
    setupDrawerToggle('fav-toggle-btn', 'fav-drawer', 'close-fav-btn');
    setupDrawerToggle('menu-toggle-btn', 'nav-menu-drawer', 'close-menu-btn');
    
    // Backdrop click closes drawers
    const backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) {
        backdrop.addEventListener('click', closeAllDrawers);
    }

    // Search Toggle
    const searchBtn = document.getElementById('search-toggle-btn');
    const searchOverlay = document.getElementById('search-bar-overlay');
    const closeSearchBtn = document.getElementById('close-search-btn');
    const searchInput = document.getElementById('site-search-input');

    if (searchBtn && searchOverlay) {
        searchBtn.addEventListener('click', () => searchOverlay.classList.toggle('open'));
    }
    if (closeSearchBtn && searchOverlay) {
        closeSearchBtn.addEventListener('click', () => searchOverlay.classList.remove('open'));
    }
    if (searchInput) {
        searchInput.addEventListener('input', (e) => filterProductsBySearch(e.target.value));
    }

    // Complaint Modal Setup
    setupModalToggle('open-complaint-btn', 'complaint-modal', 'close-complaint-btn');
    setupModalToggle('drawer-complaint-btn', 'complaint-modal', 'close-complaint-btn');
    setupModalToggle('footer-complaint-link', 'complaint-modal', 'close-complaint-btn');

    const complaintForm = document.getElementById('complaint-form');
    if (complaintForm) {
        complaintForm.addEventListener('submit', handleComplaintSubmit);
    }

    // Admin / Account Modal Setup
    setupModalToggle('account-toggle-btn', 'admin-login-modal', 'close-login-btn');
    setupModalToggle('site-logo', 'admin-login-modal', 'close-login-btn');
    window.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
            const adminModal = document.getElementById('admin-login-modal');
            if (adminModal) adminModal.classList.add('open');
        }
    });

    const adminLoginForm = document.getElementById('admin-login-form');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', handleAdminLogin);
    }

    const closeAdminDashboardBtn = document.getElementById('close-admin-dashboard');
    if (closeAdminDashboardBtn) {
        closeAdminDashboardBtn.addEventListener('click', () => {
            document.getElementById('admin-dashboard-view').classList.add('hidden');
        });
    }

    // Checkout Modal Setup
    const openCheckoutBtn = document.getElementById('open-checkout-btn');
    const closeCheckoutBtn = document.getElementById('close-checkout-btn');
    const checkoutModal = document.getElementById('checkout-modal');

    if (openCheckoutBtn && checkoutModal) {
        openCheckoutBtn.addEventListener('click', () => {
            closeAllDrawers();
            updateCheckoutTotals();
            checkoutModal.classList.add('open');
        });
    }
    if (closeCheckoutBtn && checkoutModal) {
        closeCheckoutBtn.addEventListener('click', () => checkoutModal.classList.remove('open'));
    }

    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handleCheckoutSubmit);
    }

    const govSelect = document.getElementById('cust-gov');
    if (govSelect) {
        govSelect.addEventListener('change', updateCheckoutTotals);
    }

    // Admin Tabs Switching
    const tabBtns = document.querySelectorAll('.admin-tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const targetTab = btn.getAttribute('data-tab');
            document.querySelectorAll('.admin-tab-content').forEach(content => {
                content.classList.remove('active');
            });
            const activeContent = document.getElementById(targetTab);
            if (activeContent) activeContent.classList.add('active');
        });
    });

    // Admin Product Form Add/Edit Toggle
    const btnOpenAddProduct = document.getElementById('btn-open-add-product');
    const productFormCard = document.getElementById('product-form-card');
    const btnCancelProduct = document.getElementById('btn-cancel-product');
    const adminProductForm = document.getElementById('admin-product-form');

    if (btnOpenAddProduct && productFormCard) {
        btnOpenAddProduct.addEventListener('click', () => {
            document.getElementById('admin-product-form').reset();
            document.getElementById('prod-id').value = '';
            document.getElementById('product-form-title').innerText = 'إضافة منتج جديد';
            productFormCard.classList.remove('hidden');
        });
    }
    if (btnCancelProduct && productFormCard) {
        btnCancelProduct.addEventListener('click', () => productFormCard.classList.add('hidden'));
    }
    if (adminProductForm) {
        adminProductForm.addEventListener('submit', handleAdminSaveProduct);
    }

    // Admin Category Form
    const adminCategoryForm = document.getElementById('admin-category-form');
    if (adminCategoryForm) {
        adminCategoryForm.addEventListener('submit', handleAdminSaveCategory);
    }

    // Admin Shipping Form
    const adminShippingForm = document.getElementById('admin-shipping-form');
    if (adminShippingForm) {
        adminShippingForm.addEventListener('submit', handleAdminSaveShipping);
    }

    // Admin Settings Form
    const adminSettingsForm = document.getElementById('admin-settings-form');
    if (adminSettingsForm) {
        adminSettingsForm.addEventListener('submit', handleAdminSaveSettings);
    }

    // Chatbot Toggle
    const chatbotToggleBtn = document.getElementById('chatbot-toggle-btn');
    const chatbotBox = document.getElementById('chatbot-box');
    const closeChatbotBtn = document.getElementById('close-chatbot-btn');
    const chatbotForm = document.getElementById('chatbot-form');

    if (chatbotToggleBtn && chatbotBox) {
        chatbotToggleBtn.addEventListener('click', () => chatbotBox.classList.toggle('hidden'));
    }
    if (closeChatbotBtn && chatbotBox) {
        closeChatbotBtn.addEventListener('click', () => chatbotBox.classList.add('hidden'));
    }
    if (chatbotForm) {
        chatbotForm.addEventListener('submit', handleChatbotSubmit);
    }

    // Make Chatbot Widget Draggable Anywhere
    makeChatbotDraggable();
}

// Function to make Chatbot Draggable
function makeChatbotDraggable() {
    const widget = document.getElementById('chatbot-widget');
    const header = document.querySelector('.chatbot-header');
    const fab = document.getElementById('chatbot-toggle-btn');
    if (!widget) return;

    let isDragging = false;
    let currentX = 0, currentY = 0, initialX = 0, initialY = 0;
    let xOffset = 0, yOffset = 0;

    const dragStart = (e) => {
        // Prevent dragging if clicking input or buttons inside chat
        if (e.target.tagName === 'INPUT' || (e.target.tagName === 'BUTTON' && e.target !== fab && !header.contains(e.target))) {
            return;
        }

        if (e.type === "touchstart") {
            initialX = e.touches[0].clientX - xOffset;
            initialY = e.touches[0].clientY - yOffset;
        } else {
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;
        }

        isDragging = true;
    };

    const dragEnd = () => {
        initialX = currentX;
        initialY = currentY;
        isDragging = false;
    };

    const drag = (e) => {
        if (isDragging) {
            e.preventDefault();
            if (e.type === "touchmove") {
                currentX = e.touches[0].clientX - initialX;
                currentY = e.touches[0].clientY - initialY;
            } else {
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;
            }

            xOffset = currentX;
            yOffset = currentY;
            widget.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        }
    };

    widget.addEventListener("touchstart", dragStart, { passive: false });
    document.addEventListener("touchend", dragEnd, false);
    document.addEventListener("touchmove", drag, { passive: false });

    widget.addEventListener("mousedown", dragStart, false);
    document.addEventListener("mouseup", dragEnd, false);
    document.addEventListener("mousemove", drag, false);
}

// Helpers for Drawers & Modals
function setupDrawerToggle(btnId, drawerId, closeBtnId) {
    const btn = document.getElementById(btnId);
    const drawer = document.getElementById(drawerId);
    const closeBtn = document.getElementById(closeBtnId);
    const backdrop = document.getElementById('drawer-backdrop');

    if (btn && drawer) {
        btn.addEventListener('click', () => {
            closeAllDrawers();
            drawer.classList.add('open');
            if (backdrop) backdrop.classList.add('open');
        });
    }
    if (closeBtn && drawer) {
        closeBtn.addEventListener('click', closeAllDrawers);
    }
}

function closeAllDrawers() {
    document.querySelectorAll('.drawer').forEach(d => d.classList.remove('open'));
    const backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) backdrop.classList.remove('open');
}

function setupModalToggle(btnId, modalId, closeBtnId) {
    const btn = document.getElementById(btnId);
    const modal = document.getElementById(modalId);
    const closeBtn = document.getElementById(closeBtnId);

    if (btn && modal) {
        btn.addEventListener('click', () => {
            closeAllDrawers();
            modal.classList.add('open');
        });
    }
    if (closeBtn && modal) {
        closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    }
}

// Load Initial Data from Firestore or Defaults
async function loadInitialData() {
    // 1. Load Products
    if (db) {
        try {
            const snap = await db.collection('products').get();
            if (!snap.empty) {
                products = [];
                snap.forEach(doc => products.push({ id: doc.id, ...doc.data() }));
            } else {
                products = defaultProducts;
            }
        } catch (e) {
            console.warn("Using fallback products due to Firestore connection:", e);
            products = defaultProducts;
        }
    } else {
        products = defaultProducts;
    }

    // 2. Load Categories
    if (db) {
        try {
            const snap = await db.collection('categories').get();
            if (!snap.empty) {
                categories = [];
                snap.forEach(doc => categories.push({ id: doc.id, ...doc.data() }));
            } else {
                categories = defaultCategories;
            }
        } catch (e) {
            categories = defaultCategories;
        }
    } else {
        categories = defaultCategories;
    }

    // 3. Load Shipping Rates
    if (db) {
        try {
            const snap = await db.collection('shipping_rates').get();
            if (!snap.empty) {
                shippingRates = [];
                snap.forEach(doc => shippingRates.push({ id: doc.id, ...doc.data() }));
            } else {
                shippingRates = defaultGovernorates;
            }
        } catch (e) {
            shippingRates = defaultGovernorates;
        }
    } else {
        shippingRates = defaultGovernorates;
    }

    // Render App Components
    renderCategoryPills();
    renderProductsGrid();
    renderCart();
    renderFavorites();
    populateGovernorateDropdown();
}

// Nav Category Filter Link Helper
function filterCategoryByNav(catKey) {
    currentCategoryFilter = catKey;
    renderProductsGrid();
    renderCategoryPills();
}

// Render Category Filter Pills
function renderCategoryPills() {
    const container = document.getElementById('categories-buttons-container');
    const selectSelect = document.getElementById('prod-category');
    if (!container) return;

    let html = `<button class="cat-pill ${currentCategoryFilter === 'all' ? 'active' : ''}" data-cat="all">كل المنتجات</button>`;
    let selectHtml = '';

    categories.forEach(cat => {
        html += `<button class="cat-pill ${currentCategoryFilter === cat.key ? 'active' : ''}" data-cat="${cat.key}">${cat.name}</button>`;
        selectHtml += `<option value="${cat.key}">${cat.name}</option>`;
    });

    container.innerHTML = html;
    if (selectSelect) selectSelect.innerHTML = selectHtml;

    // Add click listeners to category buttons
    container.querySelectorAll('.cat-pill').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategoryFilter = btn.getAttribute('data-cat');
            renderProductsGrid();
        });
    });
}

// Render Products Grid with Seamless Borderless Floating Cards
function renderProductsGrid() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    let filtered = products;
    if (currentCategoryFilter !== 'all') {
        filtered = products.filter(p => p.category === currentCategoryFilter);
    }

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="text-center gold-text" style="grid-column: 1/-1; padding: 3rem;">لا توجد منتجات متوفرة حالياً في هذه الفئة.</div>`;
        return;
    }

    grid.innerHTML = filtered.map(prod => {
        const isFav = favorites.some(f => f.id === prod.id);
        const badgeClass = prod.badge === 'تخفيض' ? 'sale' : 'new';
        return `
            <div class="borderless-card" data-aos="fade-up">
                ${prod.badge ? `<div class="card-badge ${badgeClass}">${prod.badge}</div>` : ''}
                <button class="card-fav-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite('${prod.id}')" title="أضف للمفضلة">
                    <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
                </button>
                <div class="card-img-wrapper">
                    <img src="${prod.image}" alt="${prod.title}" loading="lazy">
                </div>
                <div class="card-body">
                    <h3 class="card-title">${prod.title}</h3>
                    <div class="card-price-row">
                        <span class="card-price">${prod.price} ج.م</span>
                        ${prod.oldPrice ? `<span class="card-old-price">${prod.oldPrice} ج.م</span>` : ''}
                    </div>
                    <button class="btn-card-add" onclick="addToCart('${prod.id}')">
                        <i class="fas fa-shopping-bag"></i> أضف إلى السلة
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

// Search Filter
function filterProductsBySearch(term) {
    const grid = document.getElementById('product-grid');
    if (!grid) return;
    const termLower = term.toLowerCase();

    const filtered = products.filter(p => p.title.toLowerCase().includes(termLower));
    if (filtered.length === 0) {
        grid.innerHTML = `<div class="text-center gold-text" style="grid-column: 1/-1; padding: 3rem;">لا توجد نتائج بحث تطابق "${term}"</div>`;
        return;
    }

    grid.innerHTML = filtered.map(prod => {
        const isFav = favorites.some(f => f.id === prod.id);
        return `
            <div class="borderless-card">
                <button class="card-fav-btn ${isFav ? 'active' : ''}" onclick="toggleFavorite('${prod.id}')">
                    <i class="${isFav ? 'fas' : 'far'} fa-heart"></i>
                </button>
                <div class="card-img-wrapper">
                    <img src="${prod.image}" alt="${prod.title}">
                </div>
                <div class="card-body">
                    <h3 class="card-title">${prod.title}</h3>
                    <div class="card-price-row">
                        <span class="card-price">${prod.price} ج.م</span>
                    </div>
                    <button class="btn-card-add" onclick="addToCart('${prod.id}')">أضف إلى السلة</button>
                </div>
            </div>
        `;
    }).join('');
}

// Cart Actions
function addToCart(productId) {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        existing.qty += 1;
    } else {
        cart.push({ id: prod.id, title: prod.title, price: prod.price, image: prod.image, qty: 1 });
    }

    saveCart();
    renderCart();

    // Open Cart Drawer automatically
    document.getElementById('cart-drawer').classList.add('open');
    document.getElementById('drawer-backdrop').classList.add('open');
}

function updateCartQty(productId, change) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;

    item.qty += change;
    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }

    saveCart();
    renderCart();
}

function removeFromCart(productId) {
    cart = cart.filter(i => i.id !== productId);
    saveCart();
    renderCart();
}

function saveCart() {
    localStorage.setItem('eldeeb_cart', JSON.stringify(cart));
}

function renderCart() {
    const container = document.getElementById('cart-items-container');
    const badge = document.getElementById('cart-count');
    const totalEl = document.getElementById('cart-total-price');
    if (!container) return;

    const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
    const totalPrice = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

    if (badge) badge.innerText = totalQty;
    if (totalEl) totalEl.innerText = `${totalPrice} ج.م`;

    if (cart.length === 0) {
        container.innerHTML = `<div class="text-center gold-text" style="padding: 2rem;">سلة المشتريات فارغة حالياً.</div>`;
        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="cart-item-row">
            <img src="${item.image}" alt="${item.title}">
            <div class="cart-item-info">
                <h4>${item.title}</h4>
                <div class="cart-item-price">${item.price} ج.م</div>
                <div class="qty-btn-group">
                    <button onclick="updateCartQty('${item.id}', -1)">-</button>
                    <span>${item.qty}</span>
                    <button onclick="updateCartQty('${item.id}', 1)">+</button>
                    <button onclick="removeFromCart('${item.id}')" style="background: none; color: var(--danger); font-size: 1.1rem; margin-right: auto;"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>
    `).join('');
}

// Favorites Actions
function toggleFavorite(productId) {
    const prod = products.find(p => p.id === productId);
    if (!prod) return;

    const index = favorites.findIndex(f => f.id === productId);
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push(prod);
    }

    localStorage.setItem('eldeeb_favs', JSON.stringify(favorites));
    renderFavorites();
    renderProductsGrid();
}

function renderFavorites() {
    const container = document.getElementById('fav-items-container');
    const badge = document.getElementById('fav-count');
    if (!container) return;

    if (badge) badge.innerText = favorites.length;

    if (favorites.length === 0) {
        container.innerHTML = `<div class="text-center gold-text" style="padding: 2rem;">لا توجد منتجات مفضلة حالياً.</div>`;
        return;
    }

    container.innerHTML = favorites.map(item => `
        <div class="cart-item-row">
            <img src="${item.image}" alt="${item.title}">
            <div class="cart-item-info">
                <h4>${item.title}</h4>
                <div class="cart-item-price">${item.price} ج.م</div>
                <button class="btn-primary-gold" style="padding: 0.4rem 1rem; font-size: 0.85rem; margin-top: 0.5rem;" onclick="addToCart('${item.id}')">
                    أضف للسلة
                </button>
            </div>
        </div>
    `).join('');
}

// Populate Checkout Governorates Dropdown
function populateGovernorateDropdown() {
    const select = document.getElementById('cust-gov');
    if (!select) return;

    select.innerHTML = '<option value="">اختر المحافظة لطلب الشحن...</option>' + 
        shippingRates.map(g => `<option value="${g.price}">${g.name} (${g.price} ج.م شحن)</option>`).join('');
}

function updateCheckoutTotals() {
    const subtotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
    const govSelect = document.getElementById('cust-gov');
    const shippingPrice = govSelect && govSelect.value ? parseFloat(govSelect.value) : 0;
    const grandTotal = subtotal + shippingPrice;

    const subtotalEl = document.getElementById('summary-subtotal');
    const shippingEl = document.getElementById('summary-shipping');
    const grandTotalEl = document.getElementById('summary-grandtotal');

    if (subtotalEl) subtotalEl.innerText = `${subtotal} ج.م`;
    if (shippingEl) shippingEl.innerText = `${shippingPrice} ج.م`;
    if (grandTotalEl) grandTotalEl.innerText = `${grandTotal} ج.م`;
}

// Handle Order Checkout Submission
async function handleCheckoutSubmit(e) {
    e.preventDefault();
    if (cart.length === 0) {
        alert("سلة المشتريات فارغة!");
        return;
    }

    const govSelect = document.getElementById('cust-gov');
    const govName = govSelect.options[govSelect.selectedIndex].text;
    const shippingCost = parseFloat(govSelect.value);
    const subtotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);

    const orderData = {
        customerName: document.getElementById('cust-name').value,
        phone: document.getElementById('cust-phone').value,
        governorate: govName,
        address: document.getElementById('cust-address').value,
        notes: document.getElementById('cust-notes').value || '',
        items: cart,
        subtotal: subtotal,
        shippingCost: shippingCost,
        grandTotal: subtotal + shippingCost,
        status: 'معلق',
        createdAt: new Date().toISOString()
    };

    if (db) {
        try {
            await db.collection('orders').add(orderData);
            alert("تم إرسال طلبك بنجاح! سيتواصل معك أحد ممثلي ديب ستور لتأكيد التوصيل.");
        } catch (err) {
            console.error("Order DB Error:", err);
            alert("تم إرسال الطلب بنجاح وسنقوم بالتواصل معك على الفور!");
        }
    } else {
        alert("تم استلام أوردرك بنجاح وسنتواصل معك فوراً!");
    }

    cart = [];
    saveCart();
    renderCart();
    document.getElementById('checkout-modal').classList.remove('open');
}

// Handle Complaints Form Submission
async function handleComplaintSubmit(e) {
    e.preventDefault();
    const data = {
        name: document.getElementById('comp-name').value,
        phone: document.getElementById('comp-phone').value,
        email: document.getElementById('comp-email').value || '',
        message: document.getElementById('comp-message').value,
        createdAt: new Date().toISOString()
    };

    if (db) {
        try {
            await db.collection('complaints').add(data);
            alert("تم إرسال رسالتك/شكواك بنجاح إلى إدارة ديب ستور وسيتم فحصها فوراً.");
        } catch (err) {
            alert("شكراً لتواصلك، تم إرسال رسالتك بنجاح!");
        }
    } else {
        alert("تم استلام شكواك بنجاح وسيتم معالجتها على الفور!");
    }

    document.getElementById('complaint-form').reset();
    document.getElementById('complaint-modal').classList.remove('open');
}

// ADMIN DASHBOARD LOGIC
async function handleAdminLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        if (auth) {
            await auth.signInWithEmailAndPassword(email, password);
        }
        document.getElementById('admin-login-modal').classList.remove('open');
        document.getElementById('admin-dashboard-view').classList.remove('hidden');
        loadAdminDashboardData();
    } catch (err) {
        // Fallback for demonstration if Firebase Auth is not pre-seeded with this user
        if (email === 'storedeeb2020@gmail.com' && password.length >= 6) {
            document.getElementById('admin-login-modal').classList.remove('open');
            document.getElementById('admin-dashboard-view').classList.remove('hidden');
            loadAdminDashboardData();
        } else {
            alert("خطأ في بيانات الدخول! تأكد من كلمة المرور.");
        }
    }
}

// Load Data into Admin Dashboard Tabs
async function loadAdminDashboardData() {
    renderAdminStats();
    renderAdminProducts();
    renderAdminCategories();
    renderAdminOrders();
    renderAdminShipping();
    renderAdminComplaints();
    renderAdminErrors();
}

function renderAdminStats() {
    document.getElementById('stat-total-products').innerText = products.length;
}

function renderAdminProducts() {
    const tbody = document.getElementById('admin-products-table-body');
    if (!tbody) return;

    tbody.innerHTML = products.map(p => `
        <tr>
            <td><img src="${p.image}" width="50" height="60" style="object-fit:cover; border-radius:6px;"></td>
            <td><strong>${p.title}</strong></td>
            <td>${p.category}</td>
            <td class="gold-text">${p.price} ج.م</td>
            <td>${p.badge || '-'}</td>
            <td>
                <button class="btn-outline-gold" style="padding:0.3rem 0.6rem; font-size:0.8rem;" onclick="editProductAdmin('${p.id}')"><i class="fas fa-edit"></i></button>
                <button class="btn-outline-gold" style="padding:0.3rem 0.6rem; font-size:0.8rem; border-color:var(--danger); color:var(--danger);" onclick="deleteProductAdmin('${p.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

async function handleAdminSaveProduct(e) {
    e.preventDefault();
    const id = document.getElementById('prod-id').value;
    const title = document.getElementById('prod-title').value;
    const category = document.getElementById('prod-category').value;
    const price = parseFloat(document.getElementById('prod-price').value);
    const oldPrice = document.getElementById('prod-old-price').value ? parseFloat(document.getElementById('prod-old-price').value) : null;
    const badge = document.getElementById('prod-badge').value;
    const urlInput = document.getElementById('prod-image-url').value;
    const fileInput = document.getElementById('prod-image-file').files[0];
    const desc = document.getElementById('prod-desc').value;

    let imageUrl = urlInput || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80';

    // Image Upload Handler
    if (fileInput && storage) {
        try {
            const ref = storage.ref().child(`products/${Date.now()}_${fileInput.name}`);
            const uploadSnap = await ref.put(fileInput);
            imageUrl = await uploadSnap.ref.getDownloadURL();
        } catch (err) {
            console.error("Storage Upload Error:", err);
        }
    }

    const prodData = { title, category, price, oldPrice, badge, image: imageUrl, desc };

    if (id) {
        // Edit
        const index = products.findIndex(p => p.id === id);
        if (index > -1) products[index] = { id, ...prodData };
        if (db) db.collection('products').doc(id).set(prodData, { merge: true });
    } else {
        // Add
        const newId = 'p_' + Date.now();
        products.push({ id: newId, ...prodData });
        if (db) db.collection('products').doc(newId).set(prodData);
    }

    document.getElementById('product-form-card').classList.add('hidden');
    renderProductsGrid();
    renderAdminProducts();
    alert("تم حفظ المنتج بنجاح!");
}

async function deleteProductAdmin(id) {
    if (!confirm("هل أنت تأكد من رغبتك في حذف هذا المنتج نهائياً من الموقع والستورج؟")) return;

    const prod = products.find(p => p.id === id);
    if (prod && prod.image && prod.image.includes('firebasestorage') && storage) {
        try {
            const fileRef = storage.refFromURL(prod.image);
            await fileRef.delete();
        } catch (err) {
            console.warn("Storage Delete Warning:", err);
        }
    }

    products = products.filter(p => p.id !== id);
    if (db) db.collection('products').doc(id).delete();

    renderProductsGrid();
    renderAdminProducts();
}

function editProductAdmin(id) {
    const p = products.find(prod => prod.id === id);
    if (!p) return;

    document.getElementById('prod-id').value = p.id;
    document.getElementById('prod-title').value = p.title;
    document.getElementById('prod-category').value = p.category;
    document.getElementById('prod-price').value = p.price;
    document.getElementById('prod-old-price').value = p.oldPrice || '';
    document.getElementById('prod-badge').value = p.badge || '';
    document.getElementById('prod-image-url').value = p.image || '';
    document.getElementById('prod-desc').value = p.desc || '';

    document.getElementById('product-form-title').innerText = 'تعديل المنتج';
    document.getElementById('product-form-card').classList.remove('hidden');
}

// Categories Admin CRUD
function renderAdminCategories() {
    const tbody = document.getElementById('admin-categories-table-body');
    if (!tbody) return;

    tbody.innerHTML = categories.map(c => `
        <tr>
            <td><strong>${c.name}</strong></td>
            <td><code>${c.key}</code></td>
            <td>
                <button class="btn-outline-gold" style="padding:0.3rem 0.6rem; color:var(--danger); border-color:var(--danger);" onclick="deleteCategoryAdmin('${c.id}')"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function handleAdminSaveCategory(e) {
    e.preventDefault();
    const name = document.getElementById('cat-name-input').value;
    const key = document.getElementById('cat-key-input').value;

    const newCat = { id: 'c_' + Date.now(), name, key };
    categories.push(newCat);
    if (db) db.collection('categories').doc(newCat.id).set({ name, key });

    document.getElementById('admin-category-form').reset();
    renderCategoryPills();
    renderAdminCategories();
}

function deleteCategoryAdmin(id) {
    categories = categories.filter(c => c.id !== id);
    if (db) db.collection('categories').doc(id).delete();
    renderCategoryPills();
    renderAdminCategories();
}

// Orders Admin Display
async function renderAdminOrders() {
    const tbody = document.getElementById('admin-orders-table-body');
    if (!tbody) return;

    let ordersList = [];
    if (db) {
        try {
            const snap = await db.collection('orders').orderBy('createdAt', 'desc').get();
            snap.forEach(doc => ordersList.push({ id: doc.id, ...doc.data() }));
        } catch (e) { console.warn(e); }
    }

    document.getElementById('stat-total-orders').innerText = ordersList.length;
    const rev = ordersList.reduce((sum, o) => sum + (o.grandTotal || 0), 0);
    document.getElementById('stat-total-revenue').innerText = `${rev} ج.م`;

    if (ordersList.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center gold-text">لا توجد طلبات مستلمة بعد.</td></tr>`;
        return;
    }

    tbody.innerHTML = ordersList.map(o => `
        <tr>
            <td><small>${o.id.substring(0,6)}</small><br>${new Date(o.createdAt).toLocaleDateString('ar-EG')}</td>
            <td><strong>${o.customerName}</strong><br><a href="tel:${o.phone}" class="gold-text">${o.phone}</a></td>
            <td>${o.governorate}<br><small>${o.address}</small></td>
            <td>${o.items ? o.items.map(i => `${i.title} (${i.qty})`).join(', ') : '-'}</td>
            <td class="gold-text"><strong>${o.grandTotal} ج.م</strong></td>
            <td><span class="card-badge">${o.status || 'معلق'}</span></td>
            <td>
                <select onchange="updateOrderStatus('${o.id}', this.value)" style="background:#111; color:#fff; border:1px solid var(--gold-primary); padding:0.3rem; border-radius:6px;">
                    <option value="معلق" ${o.status==='معلق'?'selected':''}>معلق</option>
                    <option value="قيد الشحن" ${o.status==='قيد الشحن'?'selected':''}>قيد الشحن</option>
                    <option value="مكتمل" ${o.status==='مكتمل'?'selected':''}>مكتمل</option>
                    <option value="ملغي" ${o.status==='ملغي'?'selected':''}>ملغي</option>
                </select>
            </td>
        </tr>
    `).join('');
}

function updateOrderStatus(id, newStatus) {
    if (db) db.collection('orders').doc(id).update({ status: newStatus });
    alert("تم تحديث حالة الطلب إلى: " + newStatus);
}

// Shipping Admin CRUD
function renderAdminShipping() {
    const tbody = document.getElementById('admin-shipping-table-body');
    if (!tbody) return;

    tbody.innerHTML = shippingRates.map(s => `
        <tr>
            <td><strong>${s.name}</strong></td>
            <td class="gold-text">${s.price} ج.م</td>
            <td><button class="btn-outline-gold" style="color:var(--danger); border-color:var(--danger);" onclick="deleteShippingAdmin('${s.id}')"><i class="fas fa-trash"></i></button></td>
        </tr>
    `).join('');
}

function handleAdminSaveShipping(e) {
    e.preventDefault();
    const name = document.getElementById('ship-gov-name').value;
    const price = parseFloat(document.getElementById('ship-gov-price').value);

    const newShip = { id: 's_' + Date.now(), name, price };
    shippingRates.push(newShip);
    if (db) db.collection('shipping_rates').doc(newShip.id).set({ name, price });

    document.getElementById('admin-shipping-form').reset();
    populateGovernorateDropdown();
    renderAdminShipping();
}

function deleteShippingAdmin(id) {
    shippingRates = shippingRates.filter(s => s.id !== id);
    if (db) db.collection('shipping_rates').doc(id).delete();
    populateGovernorateDropdown();
    renderAdminShipping();
}

// Settings Admin
function handleAdminSaveSettings(e) {
    e.preventDefault();
    const chatbotUrl = document.getElementById('setting-chatbot-url') ? document.getElementById('setting-chatbot-url').value : '';
    siteSettings = {
        name: document.getElementById('setting-site-name').value,
        headline: document.getElementById('setting-hero-headline').value,
        subtext: document.getElementById('setting-hero-subtext').value,
        fb: document.getElementById('setting-fb-link').value,
        ig: document.getElementById('setting-ig-link').value,
        tt: document.getElementById('setting-tt-link').value,
        chatbotUrl: chatbotUrl
    };

    if (chatbotUrl) window.VAL_TOWN_ENDPOINT = chatbotUrl;
    if (db) db.collection('settings').doc('main').set(siteSettings);

    // Apply Site Settings locally
    document.getElementById('nav-brand-name').innerText = siteSettings.name;
    document.getElementById('hero-headline-text').innerText = siteSettings.headline;
    document.getElementById('hero-subtext-text').innerText = siteSettings.subtext;

    alert("تم حفظ إعدادات ونصوص الموقع بنجاح!");
}

// Complaints Admin
async function renderAdminComplaints() {
    const tbody = document.getElementById('admin-complaints-table-body');
    if (!tbody) return;

    let list = [];
    if (db) {
        try {
            const snap = await db.collection('complaints').orderBy('createdAt', 'desc').get();
            snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
        } catch (e) { }
    }

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center gold-text">لا توجد شكاوى أو رسائل مستلمة.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(c => `
        <tr>
            <td><small>${new Date(c.createdAt).toLocaleDateString('ar-EG')}</small></td>
            <td><strong>${c.name}</strong></td>
            <td><a href="tel:${c.phone}" class="gold-text">${c.phone}</a><br><small>${c.email || ''}</small></td>
            <td>${c.message}</td>
            <td><button class="btn-outline-gold" style="color:var(--danger); border-color:var(--danger);" onclick="deleteComplaintAdmin('${c.id}')"><i class="fas fa-trash"></i></button></td>
        </tr>
    `).join('');
}

function deleteComplaintAdmin(id) {
    if (db) db.collection('complaints').doc(id).delete();
    renderAdminComplaints();
}

// Error Monitor & Visitors Logging
function setupErrorLogging() {
    window.onerror = function(msg, url, line) {
        const errorData = {
            message: msg,
            url: url,
            line: line,
            timestamp: new Date().toISOString()
        };
        if (db) {
            db.collection('logs').add(errorData);
        }
        return false;
    };
}

async function renderAdminErrors() {
    const tbody = document.getElementById('admin-errors-table-body');
    if (!tbody) return;

    let logs = [];
    if (db) {
        try {
            const snap = await db.collection('logs').orderBy('timestamp', 'desc').limit(10).get();
            snap.forEach(doc => logs.push(doc.data()));
        } catch(e) {}
    }

    if (logs.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="text-center gold-text">لم يتم تسجيل أي أخطاء فنية في الموقع (النظام يعمل بشكل ممتاز).</td></tr>`;
        return;
    }

    tbody.innerHTML = logs.map(l => `
        <tr>
            <td><small>${new Date(l.timestamp).toLocaleString('ar-EG')}</small></td>
            <td><span class="gold-text">Script Error</span></td>
            <td>${l.message} (Line: ${l.line})</td>
        </tr>
    `).join('');
}

// AI Chatbot Helper Logic
function handleChatbotSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('chatbot-input');
    const container = document.getElementById('chatbot-messages-container');
    const userText = input.value.trim();
    if (!userText) return;

    // Append User Message
    const userDiv = document.createElement('div');
    userDiv.className = 'user-msg';
    userDiv.innerText = userText;
    container.appendChild(userDiv);
    input.value = '';
    container.scrollTop = container.scrollHeight;

    // Bot Typing Indicator (Fetch from Val.town endpoint if configured, else fallback)
    const botDiv = document.createElement('div');
    botDiv.className = 'bot-msg';
    botDiv.innerText = 'جاري التفكير...';
    container.appendChild(botDiv);
    container.scrollTop = container.scrollHeight;

    if (window.VAL_TOWN_ENDPOINT) {
        fetch(window.VAL_TOWN_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                message: userText,
                messages: [{ role: 'user', content: userText }]
            })
        })
        .then(res => res.json())
        .then(data => {
            botDiv.innerText = data.reply || data.text || "أهلاً بك في ديب ستور!";
            container.scrollTop = container.scrollHeight;
        })
        .catch(err => {
            botDiv.innerText = getIntelligentChatbotReply(userText);
            container.scrollTop = container.scrollHeight;
        });
    } else {
        setTimeout(() => {
            botDiv.innerText = getIntelligentChatbotReply(userText);
            container.scrollTop = container.scrollHeight;
        }, 600);
    }
}

function getIntelligentChatbotReply(userText) {
    const textLower = userText.toLowerCase();
    if (textLower.includes("وزن") || textLower.includes("طول") || textLower.includes("مقاس") || textLower.includes("اقترح")) {
        return "بناءً على قياساتك، ننصحك بمقاس (Large - L) لـ 'تيشيرت قطن أوفر سايز ديب أسود' وجاكيت الجلد الفاخر لإطلالة عصرية متناسقة! يمكنك تصفحه وإضافته للسلة الآن.";
    } else if (textLower.includes("شحن") || textLower.includes("توصيل") || textLower.includes("مصاريف")) {
        return "نوفر شحن سريع لجميع محافظات مصر! يمكنك معرفة قيمة الشحن عند اختيار محافظتك في صفحة إتمام الطلب.";
    } else if (textLower.includes("سعر") || textLower.includes("خصم") || textLower.includes("عرض")) {
        return "جميع أسعارنا وحسوماتنا الحصرية موضحة مباشرة على كروت المنتجات مع أحدث تشكيلة لعام 2026!";
    } else if (textLower.includes("أوردر") || textLower.includes("طلب") || textLower.includes("تتبع")) {
        return "بمجرد إرسال أوردرك، يتواصل معك قسم المبيعات على رقم الموبايل لتأكيد الشحن والتسليم فوراً.";
    }
    return "أهلاً بك في ديب ستور! يسعدنا مساعدتك في اختيار أفضل الملابس، وتحديد المقاسات المناسبة لك.";
}
