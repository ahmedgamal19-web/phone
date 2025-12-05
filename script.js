// script.js
// وظائف مشتركة للموقع: localStorage, عرض المنتجات, السلة، لوحة التحكم، طلبات الصيانة.

const LS_PRODUCTS_KEY = "mf_products_v2";
const LS_CART_KEY = "mf_cart_v2";
const LS_REPAIRS_KEY = "mf_repairs_v2";

// ---------- helpers ----------
function generateId() { return "id_" + Math.random().toString(36).slice(2,9); }
function saveLS(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
function loadLS(key, fallback){ try{ const s = localStorage.getItem(key); return s ? JSON.parse(s) : fallback; }catch(e){ return fallback; } }

// ---------- init data ----------
if(!loadLS(LS_PRODUCTS_KEY)) saveLS(LS_PRODUCTS_KEY, STARTER_PRODUCTS);
if(!loadLS(LS_CART_KEY)) saveLS(LS_CART_KEY, []);
if(!loadLS(LS_REPAIRS_KEY)) saveLS(LS_REPAIRS_KEY, []);

// ---------- product utilities ----------
function getProducts(){ return loadLS(LS_PRODUCTS_KEY, []); }
function setProducts(arr){ saveLS(LS_PRODUCTS_KEY, arr); }

// ---------- cart utilities ----------
function getCart(){ return loadLS(LS_CART_KEY, []); }
function setCart(arr){ saveLS(LS_CART_KEY, arr); updateCartCountHeader(); }

// count in header
function updateCartCountHeader(){
  const els = document.querySelectorAll("#cart-count-header");
  const cnt = getCart().length;
  els.forEach(el => el.textContent = cnt);
}

// ---------- render quick products (home) ----------
function renderQuickProducts(limit = 6){
  const grid = document.getElementById("quick-products-grid");
  if(!grid) return;
  const products = getProducts().slice(0, limit);
  grid.innerHTML = products.map(p => productCardHtml(p)).join("");
}

// ---------- product card html (reusable) ----------
function productCardHtml(p){
  const img = p.image || placeholderImageSvg(600, 400, "صورة المنتج");
  return `
    <div class="card product">
      <img src="${img}" alt="${escapeHtml(p.title)}" />
      <div>
        <h4>${escapeHtml(p.title)}</h4>
        <div class="price">${p.price} ج</div>
        <div style="color:var(--muted);font-size:13px;margin-top:6px">${escapeHtml(p.category)}</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn" onclick="openProductModal('${p.id}')">عرض</button>
        <button class="btn ghost" onclick="addToCart('${p.id}')">أضف للسلة</button>
      </div>
    </div>
  `;
}

// simple escape
function escapeHtml(t){ return String(t).replace(/[&<>"']/g, function(m){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]; }); }

// placeholder svg
function placeholderImageSvg(w,h,text){
  return "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><rect width='100%' height='100%' fill='#0b1220'/><text x='50%' y='50%' fill='#9aa6b2' font-size='18' text-anchor='middle' dominant-baseline='middle'>${text}</text></svg>`);
}

// ---------- modal (global) ----------
function openProductModal(id){
  const p = getProducts().find(x => x.id === id);
  if(!p) { alert("المنتج غير موجود"); return; }
  const body = document.createElement("div");
  body.innerHTML = `
    <div style="display:flex;gap:16px;flex-wrap:wrap">
      <div style="flex:1;min-width:220px">
        <img style="width:100%;border-radius:8px;max-height:360px;object-fit:cover" src="${p.image||placeholderImageSvg(600,400,'صورة المنتج')}" />
      </div>
      <div style="flex:1">
        <h2>${escapeHtml(p.title)}</h2>
        <div style="font-weight:800;margin:8px 0">${p.price} ج</div>
        <div style="color:var(--muted);margin-bottom:10px">${escapeHtml(p.category)}</div>
        <p style="color:var(--muted);line-height:1.5">${escapeHtml(p.description || "لا يوجد وصف إضافي.")}</p>
        <div style="margin-top:12px;display:flex;gap:8px">
          <button class="btn" onclick="addToCart('${p.id}'); closeModal();">أضف للسلة</button>
          <button class="btn ghost" onclick="closeModal()">إغلاق</button>
        </div>
      </div>
    </div>
  `;
  // create overlay modal (simple)
  const overlay = document.createElement("div");
  overlay.className = "simple-modal-overlay";
  overlay.innerHTML = `<div class="simple-modal-window card"></div>`;
  overlay.querySelector(".simple-modal-window").appendChild(body);
  overlay.addEventListener("click", (e) => { if(e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}
function closeModal(){ const el = document.querySelector(".simple-modal-overlay"); if(el) el.remove(); }

// ---------- cart actions ----------
function addToCart(productId){
  const cart = getCart();
  cart.push(productId);
  setCart(cart);
  alert("تم إضافة المنتج إلى السلة");
}
function removeCartItemAt(index){
  const cart = getCart();
  cart.splice(index,1);
  setCart(cart);
}
function clearCart(){
  if(confirm("هل تريد تفريغ السلة؟")) {
    setCart([]);
  }
}
function checkout(){
  const cart = getCart();
  if(cart.length === 0){ alert("السلة فارغة"); return; }
  // for demo, we'll just clear and show message
  alert("تم استلام الطلب. شكرًا لاستخدامك MobileFix.");
  setCart([]);
}

// ---------- pages initializers ----------

// PRODUCTS PAGE
function initProductsPage(){
  const grid = document.getElementById("products-grid-page");
  const search = document.getElementById("search-input-page");
  const filter = document.getElementById("filter-cat-page");
  const sort = document.getElementById("sort-select-page");

  function populateCategories(){
    const cats = Array.from(new Set(getProducts().map(p=>p.category))).sort();
    filter.innerHTML = `<option value="">كل التصنيفات</option>` + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  }

  function render(){
    let arr = getProducts().slice();
    const q = (search.value||"").trim().toLowerCase();
    if(filter.value) arr = arr.filter(p => p.category === filter.value);
    if(q) arr = arr.filter(p => (p.title + " " + (p.description||"")).toLowerCase().includes(q));
    if(sort.value === "price-asc") arr.sort((a,b)=>a.price - b.price);
    if(sort.value === "price-desc") arr.sort((a,b)=>b.price - a.price);
    if(sort.value === "name-asc") arr.sort((a,b)=>a.title.localeCompare(b.title));
    grid.innerHTML = arr.map(p => productCardHtml(p)).join("");
  }

  search.addEventListener("input", render);
  filter.addEventListener("change", render);
  sort.addEventListener("change", render);

  populateCategories();
  render();
}

// CART PAGE
function initCartPage(){
  const container = document.getElementById("cart-items-page");
  const totalEl = document.getElementById("cart-total-page");
  const clearBtn = document.getElementById("clear-cart-page");
  const checkoutBtn = document.getElementById("checkout-page");

  function render(){
    const cart = getCart();
    if(cart.length === 0) {
      container.innerHTML = `<p style="color:var(--muted)">السلة فارغة</p>`;
      totalEl.textContent = "0";
      updateCartCountHeader();
      return;
    }
    const products = getProducts();
    container.innerHTML = cart.map((pid, idx) => {
      const p = products.find(x => x.id === pid);
      if(!p) return "";
      return `
        <div class="cart-item card">
          <img src="${p.image||placeholderImageSvg(200,200,'صورة')}" />
          <div style="flex:1">
            <div style="font-weight:700">${escapeHtml(p.title)}</div>
            <div style="color:var(--muted);font-size:13px">${p.price} ج</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
            <button class="btn ghost" onclick="removeCartItemAt(${idx}); initCartPage();">حذف</button>
          </div>
        </div>
      `;
    }).join("");
    const total = cart.reduce((s,pid) => { const p = products.find(x => x.id === pid); return s + (p ? p.price : 0); }, 0);
    totalEl.textContent = total;
    updateCartCountHeader();
  }

  clearBtn.addEventListener("click", () => { clearCart(); render(); });
  checkoutBtn.addEventListener("click", () => { checkout(); render(); });

  render();
}

// ADMIN PAGE
function initAdminPage(){
  const form = document.getElementById("product-form-page");
  const resetBtn = document.getElementById("product-reset-page");
  const listDiv = document.getElementById("admin-products-list-page");
  const repairsDiv = document.getElementById("admin-repairs-list-page");

  function renderList(){
    const products = getProducts();
    if(products.length === 0) listDiv.innerHTML = `<p style="color:var(--muted)">لا توجد منتجات</p>`;
    else listDiv.innerHTML = products.map(p => `
      <div class="row" style="display:flex;justify-content:space-between;align-items:center;padding:8px;border-bottom:1px dashed rgba(255,255,255,0.02)">
        <div style="flex:1">
          <div style="font-weight:700">${escapeHtml(p.title)}</div>
          <div style="color:var(--muted);font-size:13px">${escapeHtml(p.category)} • ${p.price} ج</div>
        </div>
        <div style="display:flex;gap:8px">
          <button class="btn ghost" onclick="adminEditProduct('${p.id}')">تعديل</button>
          <button class="btn" onclick="adminDeleteProduct('${p.id}')">حذف</button>
        </div>
      </div>
    `).join("");
  }

  function renderRepairs(){
    const items = loadLS(LS_REPAIRS_KEY, []);
    if(items.length === 0) repairsDiv.innerHTML = `<p style="color:var(--muted)">لا توجد طلبات</p>`;
    else repairsDiv.innerHTML = items.map(r => `
      <div style="padding:8px;border-bottom:1px dashed rgba(255,255,255,0.02)">
        <div style="font-weight:700">${escapeHtml(r.name)} — ${escapeHtml(r.phone)}</div>
        <div style="color:var(--muted);font-size:13px">${escapeHtml(r.device||"")}</div>
        <div style="margin-top:6px;color:var(--muted)">${escapeHtml(r.issue)}</div>
        <div style="margin-top:8px">
          <small style="color:var(--muted)">تاريخ: ${new Date(r.date).toLocaleString('ar-EG')}</small>
        </div>
      </div>
    `).join("");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if(!data.title || !data.category || !data.price) { alert("املأ الحقول المطلوبة"); return; }
    const products = getProducts();
    if(data.id){
      const idx = products.findIndex(p => p.id === data.id);
      if(idx >= 0){
        products[idx] = { ...products[idx], title: data.title, category: data.category, price: +data.price, description: data.description, image: data.image };
      }
    } else {
      products.push({ id: generateId(), title: data.title, category: data.category, price: +data.price, description: data.description, image: data.image });
    }
    setProducts(products);
    form.reset();
    renderList();
    alert("تم حفظ المنتج");
  });

  resetBtn.addEventListener("click", () => form.reset());

  // expose admin helpers
  window.adminEditProduct = function(id){
    const p = getProducts().find(x => x.id === id);
    if(!p) return;
    form.elements["id"].value = p.id;
    form.elements["title"].value = p.title;
    form.elements["category"].value = p.category;
    form.elements["price"].value = p.price;
    form.elements["description"].value = p.description;
    form.elements["image"].value = p.image;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  window.adminDeleteProduct = function(id){
    if(!confirm("هل تريد حذف هذا المنتج؟")) return;
    const arr = getProducts().filter(p => p.id !== id);
    setProducts(arr);
    renderList();
    alert("تم حذف المنتج");
  };

  renderList();
  renderRepairs();
}

// REPAIR PAGE
function initRepairPage(){
  const form = document.getElementById("repair-form-page");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    if(!data.name || !data.phone || !data.issue){ alert("املأ الحقول المطلوبة"); return; }
    const repairs = loadLS(LS_REPAIRS_KEY, []);
    repairs.unshift({ ...data, date: new Date().toISOString() });
    saveLS(LS_REPAIRS_KEY, repairs);
    alert("تم إرسال طلب الصيانة. سنتواصل معك قريبًا.");
    form.reset();
  });
}

// ---------- small utilities ----------
function initProductsGridGlobals(){
  // attach global functions that might be called inline
  window.openProductModal = openProductModal;
  window.addToCart = addToCart;
  window.removeCartItemAt = removeCartItemAt;
  window.clearCart = clearCart;
  window.checkout = checkout;
}

initProductsGridGlobals();
