/* ---------- 3. STATE ---------- */
const API_BASE_URL = "https://waf-test.onrender.com";

async function loadProductsFromAPI() {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/products`
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Failed to load products"
      );
    }

    PRODUCTS = result.data;

    console.log(
      `Loaded ${PRODUCTS.length} products from Render API`
    );

    return true;

  } catch (error) {
    console.error(
      "Failed to load products from API:",
      error
    );

    toast(
      "❌ <b>Could not load products from server.</b>",
      "hot"
    );

    return false;
  }
}

const state = {
  cart: [],                       // {id, qty}
  wishlist: new Set(),
  user: null,                     // null = guest
  coupon: null,
  filters: { q:"", cat:"all", max:300000, brands:new Set(), inStockOnly:false, minRating:0, sort:"pop" },
  recent: ["d3","g2","c1","m1"],
  orders: []
};

/* ---------- 4. HELPERS ---------- */
const $  = (s,r=document)=>r.querySelector(s);
const $$ = (s,r=document)=>Array.from(r.querySelectorAll(s));
const inr = n => "₹" + n.toLocaleString("en-IN");
const pct = (p,m) => Math.round(((m-p)/m)*100);
const stars = r => { const f=Math.round(r); return "★".repeat(f)+"☆".repeat(5-f); };
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const byId = id => PRODUCTS.find(p=>p.id===id);
const catName = id => (CATEGORIES.find(c=>c.id===id)||{name:"All"}).name;

function stockLabel(s){
  if(s==="in")  return '<span class="stock in">● In stock</span>';
  if(s==="low") return '<span class="stock low">● Only a few left</span>';
  return '<span class="stock out">● Out of stock</span>';
}
function badgeHtml(p){
  const b = p.badge;
  let out = "";
  if(p.mrp>p.price) out += `<span class="chip chip-off">-${pct(p.price,p.mrp)}%</span>`;
  if(b==="new")  out += `<span class="chip chip-new">New</span>`;
  if(b==="hot")  out += `<span class="chip chip-off" style="background:var(--amber);color:#241500">Hot</span>`;
  return out;
}

/* ---------- 5. SVG PRODUCT ART (no external images) ---------- */
const ICONS = {
  pc:`<svg viewBox="0 0 120 120" fill="none"><rect x="34" y="10" width="52" height="100" rx="7" stroke="#00e5ff" stroke-width="2.5"/><circle cx="60" cy="40" r="15" stroke="#7c3aed" stroke-width="2.5"/><circle cx="60" cy="40" r="5" fill="#00e5ff"/><rect x="44" y="68" width="32" height="5" rx="2.5" fill="#2a3360"/><rect x="44" y="80" width="20" height="5" rx="2.5" fill="#2a3360"/><path d="M60 25v30M45 40h30" stroke="#7c3aed" stroke-width="1.4" opacity=".7"/><rect x="42" y="94" width="36" height="8" rx="3" fill="#ff2e63" opacity=".65"/></svg>`,
  gpu:`<svg viewBox="0 0 120 120" fill="none"><rect x="8" y="34" width="104" height="52" rx="7" stroke="#00e5ff" stroke-width="2.5"/><circle cx="42" cy="60" r="17" stroke="#7c3aed" stroke-width="2.5"/><circle cx="42" cy="60" r="6" fill="#00e5ff"/><circle cx="86" cy="60" r="17" stroke="#7c3aed" stroke-width="2.5"/><circle cx="86" cy="60" r="6" fill="#00e5ff"/><rect x="14" y="86" width="60" height="6" rx="3" fill="#2a3360"/><path d="M8 40h-4M8 52h-4M8 64h-4" stroke="#00e5ff" stroke-width="2.5"/></svg>`,
  cpu:`<svg viewBox="0 0 120 120" fill="none"><rect x="28" y="28" width="64" height="64" rx="6" stroke="#00e5ff" stroke-width="2.5"/><rect x="42" y="42" width="36" height="36" rx="3" fill="#7c3aed" opacity=".35" stroke="#7c3aed" stroke-width="2"/><path d="M60 42v-14M60 92v-14M42 60H28M92 60H78" stroke="#00e5ff" stroke-width="2.5"/><path d="M40 24v-6M52 24v-6M68 24v-6M80 24v-6M40 102v-6M52 102v-6M68 102v-6M80 102v-6M24 40h-6M24 52h-6M24 68h-6M24 80h-6M102 40h-6M102 52h-6M102 68h-6M102 80h-6" stroke="#2f3a6b" stroke-width="2"/></svg>`,
  ram:`<svg viewBox="0 0 120 120" fill="none"><rect x="8" y="42" width="104" height="36" rx="4" stroke="#00e5ff" stroke-width="2.5"/><rect x="20" y="50" width="12" height="20" rx="2" fill="#7c3aed" opacity=".6"/><rect x="38" y="50" width="12" height="20" rx="2" fill="#7c3aed" opacity=".6"/><rect x="56" y="50" width="12" height="20" rx="2" fill="#7c3aed" opacity=".6"/><rect x="74" y="50" width="12" height="20" rx="2" fill="#7c3aed" opacity=".6"/><rect x="92" y="50" width="12" height="20" rx="2" fill="#7c3aed" opacity=".6"/><path d="M22 78v6M42 78v6M62 78v6M82 78v6M98 78v6" stroke="#2f3a6b" stroke-width="2.5"/></svg>`,
  ssd:`<svg viewBox="0 0 120 120" fill="none"><rect x="12" y="38" width="96" height="44" rx="5" stroke="#00e5ff" stroke-width="2.5"/><circle cx="34" cy="60" r="11" stroke="#7c3aed" stroke-width="2"/><path d="M56 50h40M56 58h30M56 66h36" stroke="#2a3360" stroke-width="3" stroke-linecap="round"/><path d="M12 46h-4M12 58h-4M12 70h-4" stroke="#00e5ff" stroke-width="2.5"/></svg>`,
  monitor:`<svg viewBox="0 0 120 120" fill="none"><rect x="8" y="20" width="104" height="64" rx="5" stroke="#00e5ff" stroke-width="2.5"/><rect x="18" y="30" width="84" height="44" rx="3" fill="#7c3aed" opacity=".28"/><path d="M30 74l18-18 12 12 16-18 14 14" stroke="#00e5ff" stroke-width="2.5" fill="none"/><path d="M52 84v12M68 84v12M40 100h40" stroke="#00e5ff" stroke-width="2.5"/></svg>`,
  mouse:`<svg viewBox="0 0 120 120" fill="none"><path d="M60 14c-17 0-28 12-28 30v32c0 18 11 30 28 30s28-12 28-30V44c0-18-11-30-28-30z" stroke="#00e5ff" stroke-width="2.5"/><path d="M60 14v30" stroke="#2f3a6b" stroke-width="2.5"/><rect x="52" y="30" width="16" height="10" rx="4" fill="#ff2e63" opacity=".7"/><path d="M60 76v14" stroke="#7c3aed" stroke-width="2.5"/></svg>`,
  fan:`<svg viewBox="0 0 120 120" fill="none"><rect x="14" y="14" width="92" height="92" rx="10" stroke="#00e5ff" stroke-width="2.5"/><circle cx="60" cy="60" r="30" stroke="#7c3aed" stroke-width="2.5"/><path d="M60 60c-6-14 2-22 10-22s14 8 12 18M60 60c14 6 22-2 22-10s-8-14-18-12M60 60c-14 6-22-2-22-10s8-14 18-12" stroke="#00e5ff" stroke-width="2" fill="none"/><circle cx="60" cy="60" r="6" fill="#00e5ff"/></svg>`,
  shield:`<svg viewBox="0 0 24 24"><path d="M12 2l8 4v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6z"/></svg>`,
  truck:`<svg viewBox="0 0 24 24"><path d="M3 7h13v10H3z"/><path d="M16 10h3l2 3v4h-5z"/><circle cx="7" cy="18" r="1.6"/><circle cx="18" cy="18" r="1.6"/></svg>`,
  refresh:`<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 0115-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 01-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`,
  tool:`<svg viewBox="0 0 24 24"><path d="M14.7 6.3a4 4 0 105.4 5.4l-2.1-2.1 1.4-1.4-2.8-2.8-1.4 1.4z"/><path d="M13 11L4 20l1.5 1.5L14.5 12.5"/></svg>`
};
function art(p){ return ICONS[p.cat==="desktops"?"pc":p.cat==="gpus"?"gpu":p.cat==="cpus"?"cpu":p.cat==="ram"?"ram":p.cat==="ssds"?"ssd":p.cat==="monitors"?"monitor":p.cat==="accessories"?"mouse":"fan"] || ICONS.pc; }

/* ---------- 6. TOASTS ---------- */
function toast(msg, kind=""){
  const t = document.createElement("div");
  t.className = "toast " + kind;
  t.innerHTML = msg;
  $("#toasts").appendChild(t);
  setTimeout(()=>{ t.style.opacity="0"; t.style.transform="translateX(30px)"; t.style.transition=".3s"; }, 2400);
  setTimeout(()=> t.remove(), 2800);
}

/* ---------- 7. ROUTER ---------- */
function go(hash){
  if (location.hash === hash) {
    route();
  } else {
    location.hash = hash;
  }
}
function route(){
  const raw = location.hash.replace(/^#\/?/,"") || "";
  const [pathPart, queryPart] = raw.split("?");
  const seg = pathPart.split("/").filter(Boolean);
  const query = Object.fromEntries(new URLSearchParams(queryPart||""));
  const app = $("#app");

  window.scrollTo({top:0, behavior:"instant" in window ? "instant" : "auto"});
  setActiveNav(seg);

  if(!seg.length)                     return renderHome(app);
  if(seg[0]==="shop")                 return renderShop(app, seg[1]||query.cat||"all", query);
  if(seg[0]==="product" && seg[1])    return renderProduct(app, seg[1]);
  if(seg[0]==="cart")                 return renderCart(app);
  if(seg[0]==="checkout")             return renderCheckout(app);
  if(seg[0]==="success")              return renderSuccess(app);
  if(seg[0]==="login")                return renderAuth(app,"login");
  if(seg[0]==="register")             return renderAuth(app,"register");
  if(seg[0]==="profile")              return renderProfile(app, query.tab||"overview");
  if(seg[0]==="wishlist")             return renderWishlist(app);
  renderNotFound(app);
}
window.addEventListener("hashchange", route);
window.addEventListener("DOMContentLoaded", async () => {
  buildNav();
  syncChrome();

 await loadProductsFromAPI();
route();
});

/* ---------- 8. HEADER CHROME ---------- */
function buildNav(){
  const ul = $("#catNav");
  ul.innerHTML = `<li><a href="#/" data-nav="home">Home</a></li>` +
    `<li><a href="#/shop" data-nav="all">All Products</a></li>` +
    CATEGORIES.map(c=>`<li><a href="#/shop/${c.id}" data-nav="${c.id}">${esc(c.name)}</a></li>`).join("") +
    `<li><a href="#/shop?sort=disc" data-nav="deals">🔥 Deals</a></li>`;
}
function setActiveNav(seg){
  let key = "home";
  if(seg[0]==="shop") key = seg[1] || "all";
  $$("#catNav a").forEach(a=>a.classList.toggle("active", a.dataset.nav===key));
}
function syncChrome(){
  const count = state.cart.reduce((n,i)=>n+i.qty,0);
  $("#cartBadge").textContent = count;
  $("#cartBadge").style.display = count ? "grid":"none";
  $("#wishBadge").textContent = state.wishlist.size;
  $("#wishBadge").style.display = state.wishlist.size ? "grid":"none";
  if(state.user){
    $("#chipAv").textContent = state.user.initials;
    $("#chipSub").textContent  = "Signed in";
    $("#chipName").textContent = state.user.name.split(" ")[0];
  } else {
    $("#chipAv").textContent = "G";
    $("#chipSub").textContent = "Guest";
    $("#chipName").textContent = "Sign in";
  }
}
function doSearch(q){
  state.filters.q = q.trim();
  go("#/shop?q=" + encodeURIComponent(state.filters.q));
  if(location.hash.startsWith("#/shop")) route();
}

/* ---------- 9. CART OPS ---------- */
function addToCart(id, qty=1, silent=false){
  const p = byId(id); if(!p) return;
  if(p.stock==="out"){ toast("❌ <b>Out of stock</b><br>Notify me when it returns.", "hot"); return; }
  const line = state.cart.find(i=>i.id===id);
  if(line) line.qty += qty; else state.cart.push({id, qty});
  syncChrome();
  if(!silent) toast(`✅ <b>${esc(p.name)}</b><br>Added to cart.`, "ok");
}
function setQty(id, qty){
  const line = state.cart.find(i=>i.id===id); if(!line) return;
  const p = byId(id);
  line.qty = Math.max(1, Math.min(10, qty || 1));
  renderCart($("#app"));
  syncChrome();
}
function removeFromCart(id){
  state.cart = state.cart.filter(i=>i.id!==id);
  renderCart($("#app")); syncChrome();
  toast("🗑️ Item removed from cart.");
}
function toggleWish(id, btn){
  if(state.wishlist.has(id)) state.wishlist.delete(id);
  else { state.wishlist.add(id); toast("❤️ Saved to wishlist.","ok"); }
  if(btn) btn.classList.toggle("on", state.wishlist.has(id));
  syncChrome();
  if(location.hash.startsWith("#/wishlist")) renderWishlist($("#app"));
}
function cartTotals(){
  const items = state.cart.map(i=>({ ...byId(i.id), qty:i.qty })).filter(Boolean);
  const subtotal = items.reduce((s,i)=>s + i.price*i.qty, 0);
  const mrpTotal = items.reduce((s,i)=>s + i.mrp*i.qty, 0);
  const productSave = mrpTotal - subtotal;
  let couponSave = 0, freeShip = false;
  if(state.coupon){
    const c = COUPONS[state.coupon];
    if(c.type==="pct"){
      couponSave = Math.round(subtotal * c.value/100);
      if(c.max) couponSave = Math.min(couponSave, c.max);
    } else if(c.type==="ship") freeShip = true;
  }
  const baseShip = subtotal > 0 && subtotal < 50000 ? 499 : 0;
  const shipping = freeShip ? 0 : (state.coupon && baseShip===0 ? 0 : baseShip);
  const taxable = Math.max(0, subtotal - couponSave);
  const gst = Math.round(taxable * 0.18);
  const total = taxable + gst + shipping;
  return { items, subtotal, mrpTotal, productSave, couponSave, shipping, gst, total };
}

/* ---------- 10. PRODUCT CARD ---------- */
function cardHtml(p){
  const off = p.mrp>p.price ? pct(p.price,p.mrp) : 0;
  const saved = p.mrp - p.price;
  const on = state.wishlist.has(p.id);
  return `
  <article class="card" data-id="${p.id}">
    <div class="thumb">
      <div class="tagline">${badgeHtml(p)}</div>
      <button class="wish ${on?"on":""}" title="Wishlist" onclick="toggleWish('${p.id}',this)">
        <svg viewBox="0 0 24 24"><path d="M20.8 5.6a5 5 0 00-7.1 0L12 7.3l-1.7-1.7a5 5 0 10-7.1 7.1l8.8 8.8 8.8-8.8a5 5 0 000-7.1z"/></svg>
      </button>
      <a href="#/product/${p.id}" aria-label="${esc(p.name)}">${art(p)}</a>
    </div>
    <div class="card-body">
      <div class="brand">${esc(p.brand)} · ${esc(catName(p.cat))}</div>
      <h3><a href="#/product/${p.id}">${esc(p.name)}</a></h3>
      <div class="specs">${p.specs.slice(0,3).map(s=>`<span class="spec">${esc(s)}</span>`).join("")}</div>
      <div class="rate"><span class="stars">${stars(p.rating)}</span> ${p.rating} <span>(${p.reviews})</span></div>
      <div class="price-row">
        <span class="price">${inr(p.price)}</span>
        ${off?`<span class="old">${inr(p.mrp)}</span>`:""}
        ${off?`<span class="save">${off}% off</span>`:""}
      </div>
      <div style="display:flex;justify-content:space-between;gap:.5rem;align-items:center">
        ${stockLabel(p.stock)}
        ${off?`<span style="font-size:.72rem;color:var(--muted)">Save ${inr(saved)}</span>`:""}
      </div>
    </div>
    <div class="card-actions">
      <button class="btn btn-primary" ${p.stock==="out"?"disabled":""} onclick="addToCart('${p.id}',1)">
        ${p.stock==="out" ? "Out of stock" : "Add to Cart"}
      </button>
      <button class="btn" onclick="go('#/product/${p.id}')" title="Details">View</button>
    </div>
  </article>`;
}

/* ---------- 11. HOME ---------- */
function renderHome(app){
  const featured = PRODUCTS.filter(p=>p.badge).slice(0,8);
  const deals = [...PRODUCTS].sort((a,b)=>pct(b.price,b.mrp)-pct(a.price,a.mrp)).slice(0,4);
  const combined = [...featured, ...PRODUCTS.filter(p=>!p.badge).slice(0,4)].slice(0,8);
  const recent = state.recent.map(byId).filter(Boolean);

  app.innerHTML = `
  <section class="hero">
    <div class="wrap hero-grid">
      <div>
        <span class="pill"><span class="dot"></span> New RTX 50-Series Rigs In Stock</span>
        <h1>Build. Battle.<br><span class="glow">Dominate.</span></h1>
        <p>Hand-tuned gaming PCs, GPUs, CPUs and peripherals. Every rig is burn-in tested for 48 hours, benchmarked, and shipped with a 3-year on-site warranty.</p>
        <div class="hero-cta">
          <button class="btn btn-primary" onclick="go('#/shop/desktops')">Shop Gaming Rigs →</button>
          <button class="btn" onclick="go('#/shop?sort=disc')">Browse Deals</button>
        </div>
        <div class="hero-stats">
          <div><b>4.8★</b><small>12,400+ REVIEWS</small></div>
          <div><b>48h</b><small>BURN-IN TESTED</small></div>
          <div><b>3 yrs</b><small>ON-SITE WARRANTY</small></div>
          <div><b>Free</b><small>EXPRESS SHIPPING</small></div>
        </div>
      </div>
      <div class="hero-art">
        <div class="float-tag t1">⚡ RTX 5090 · 32GB GDDR7</div>
        <div class="float-tag t2">🔥 Up to 25% OFF</div>
        <div class="frame">${ICONS.pc}</div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <div class="sec-head">
        <div><h2>Shop by <em>Category</em></h2><p>Eight curated departments, from full rigs to single fans.</p></div>
        <button class="btn" onclick="go('#/shop')">View all products</button>
      </div>
      <div class="cat-grid">
        ${CATEGORIES.map(c=>`
          <button class="cat-card" onclick="go('#/shop/${c.id}')">
            <div class="cat-ico">${ICONS[c.icon]}</div>
            <b>${esc(c.name)}</b>
            <small>${esc(c.blurb)} · ${PRODUCTS.filter(p=>p.cat===c.id).length} items</small>
          </button>`).join("")}
      </div>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <div class="sec-head">
        <div><h2>Featured <em>Products</em></h2><p>This week's most-wanted hardware, straight off the test bench.</p></div>
        <button class="btn" onclick="go('#/shop')">See all →</button>
      </div>
      <div class="grid-products">${combined.map(cardHtml).join("")}</div>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <div class="sec-head">
        <div><h2>Biggest <em>Discounts</em></h2><p>Highest percentage savings currently live on the store.</p></div>
        <button class="btn" onclick="go('#/shop?sort=disc')">All deals →</button>
      </div>
      <div class="grid-products">${deals.map(cardHtml).join("")}</div>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <div class="panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:1rem">
        ${[["shield","3-Year On-Site Warranty","Doorstep service in 40+ cities."],
           ["truck","Free Express Shipping","Insured, foam-packed, 2–4 days."],
           ["refresh","14-Day No-Questions Returns","Unopened or DOA, we cover it."],
           ["tool","Free Build Consult","Talk to a tech before you buy."]]
          .map(([i,t,d])=>`
          <div style="display:flex;gap:.7rem;align-items:flex-start">
            <div class="cat-ico" style="margin:0;width:38px;height:38px;flex:0 0 auto"><svg viewBox="0 0 24 24" style="width:19px;height:19px;stroke:var(--accent);fill:none;stroke-width:1.8">${ICONS[i].replace(/^<svg[^>]*>|<\/svg>$/g,"")}</svg></div>
            <div><b style="font-size:.9rem">${t}</b><div style="color:var(--muted);font-size:.8rem">${d}</div></div>
          </div>`).join("")}
      </div>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <div class="sec-head"><div><h2>Recently <em>Viewed</em></h2><p>Pick up where you left off.</p></div></div>
      <div class="grid-products">${recent.map(cardHtml).join("")}</div>
    </div>
  </section>

  <section class="block">
    <div class="wrap">
      <div class="panel" style="text-align:center;background:linear-gradient(135deg,rgba(0,229,255,.12),rgba(124,58,237,.16));border-color:rgba(0,229,255,.35)">
        <h2 style="font-size:1.6rem;margin-bottom:.4rem">Can't decide? Let us spec your <em style="color:var(--accent);font-style:normal">dream rig</em>.</h2>
        <p style="color:var(--muted);font-size:.9rem;max-width:60ch;margin:0 auto 1.1rem">
          Tell us your budget, resolution and the games you play. Our builders reply within one business day with a full parts list and benchmarks.
        </p>
        <div class="coupon" style="max-width:460px;margin:0 auto">
          <input id="leadEmail" placeholder="you@example.com" />
          <button class="btn btn-primary" onclick="toast('✅ <b>Request received</b><br>Demo only — no data was sent anywhere.','ok')">Get my build</button>
        </div>
      </div>
    </div>
  </section>`;
}

/* ---------- 12. SHOP / LISTING ---------- */
function renderShop(app, cat, query){
  if(query.q !== undefined) state.filters.q = query.q || "";
  if(cat && cat !== "all") state.filters.cat = cat;
  if(query.sort === "disc") state.filters.sort = "disc";
  else if(query.sort) state.filters.sort = query.sort;
  if(cat === "all" && query.q === undefined && !query.sort) { /* keep current filters */ }

  if(!query.q && !query.sort && cat) state.filters.cat = cat;

  const f = state.filters;
  const allBrands = Array.from(new Set(PRODUCTS.map(p=>p.brand))).sort();

  app.innerHTML = `
  <section class="block">
    <div class="wrap">
      <div class="sec-head">
        <div>
          <h2>${f.cat==="all" ? "All <em>Products</em>" : esc(catName(f.cat))}</h2>
          <p>${f.q ? `Results for “<b style="color:var(--accent)">${esc(f.q)}</b>”` : "Filter by brand, budget and availability."}</p>
        </div>
        <button class="btn mob-filter" id="filtToggle">⚙ Filters</button>
      </div>

      <div class="listing">
        <aside class="panel filters" id="filterPanel">
          <h4>Category</h4>
          <ul class="filt-list" id="fCat"></ul>

          <h4 style="margin-top:1.2rem">Max Price</h4>
          <div class="range">
            <input type="range" id="fPrice" min="2000" max="300000" step="1000" value="${f.max}" />
            <div style="display:flex;justify-content:space-between;font-size:.8rem;color:var(--muted)">
              <span>₹2,000</span><b id="fPriceVal" style="color:var(--accent)">${inr(f.max)}</b>
            </div>
          </div>

          <h4 style="margin-top:1.2rem">Brand</h4>
          <div id="fBrands" style="max-height:190px;overflow:auto"></div>

          <h4 style="margin-top:1.2rem">Rating</h4>
          <label class="check"><input type="radio" name="rt" value="0" ${f.minRating===0?"checked":""}> Any rating</label>
          <label class="check"><input type="radio" name="rt" value="4.5" ${f.minRating===4.5?"checked":""}> 4.5★ &amp; above</label>
          <label class="check"><input type="radio" name="rt" value="4.7" ${f.minRating===4.7?"checked":""}> 4.7★ &amp; above</label>

          <h4 style="margin-top:1.2rem">Availability</h4>
          <label class="check"><input type="checkbox" id="fStock" ${f.inStockOnly?"checked":""}> In stock only</label>

          <button class="btn btn-ghost btn-block" style="margin-top:1.2rem" onclick="clearFilters()">Reset all filters</button>
        </aside>

        <div>
          <div class="toolbar">
            <div class="count" id="resCount"></div>
            <div style="display:flex;gap:.5rem;align-items:center">
              <label for="fSort" style="font-size:.8rem;color:var(--muted)">Sort</label>
              <select id="fSort">
                <option value="pop"      ${f.sort==="pop"?"selected":""}>Most popular</option>
                <option value="low"      ${f.sort==="low"?"selected":""}>Price: low → high</option>
                <option value="high"     ${f.sort==="high"?"selected":""}>Price: high → low</option>
                <option value="disc"     ${f.sort==="disc"?"selected":""}>Biggest discount</option>
                <option value="rating"   ${f.sort==="rating"?"selected":""}>Top rated</option>
                <option value="new"      ${f.sort==="new"?"selected":""}>Newest first</option>
              </select>
            </div>
          </div>
          <div class="grid-products" id="resGrid"></div>
        </div>
      </div>
    </div>
  </section>`;

  // category filter list
  $("#fCat").innerHTML =
    `<li><button data-cat="all" class="${f.cat==="all"?"active":""}">All Products <span>${PRODUCTS.length}</span></button></li>` +
    CATEGORIES.map(c=>`<li><button data-cat="${c.id}" class="${f.cat===c.id?"active":""}">${esc(c.name)} <span>${PRODUCTS.filter(p=>p.cat===c.id).length}</span></button></li>`).join("");

  $("#fBrands").innerHTML = allBrands.map(b=>{
    const n = PRODUCTS.filter(p=>p.brand===b).length;
    return `<label class="check"><input type="checkbox" data-brand="${esc(b)}" ${f.brands.has(b)?"checked":""}> ${esc(b)} <span style="color:var(--muted);font-size:.75rem">(${n})</span></label>`;
  }).join("");

  // wire events
  $$("#fCat button").forEach(b=>b.onclick=()=>{ f.cat=b.dataset.cat; go("#/shop/"+f.cat); route(); });
  $$("#fBrands input").forEach(i=>i.onchange=()=>{ i.checked ? f.brands.add(i.dataset.brand) : f.brands.delete(i.dataset.brand); paintResults(); });
  $$('input[name="rt"]').forEach(r=>r.onchange=()=>{ f.minRating = parseFloat(r.value); paintResults(); });
  $("#fStock").onchange = e => { f.inStockOnly = e.target.checked; paintResults(); };
  $("#fPrice").oninput  = e => { f.max = +e.target.value; $("#fPriceVal").textContent = inr(f.max); paintResults(); };
  $("#fSort").onchange  = e => { f.sort = e.target.value; paintResults(); };
  $("#filtToggle").onclick = () => $("#filterPanel").classList.toggle("open");

  paintResults();
}

function filteredProducts(){
  const f = state.filters;
  let list = PRODUCTS.filter(p=>{
    if(f.cat!=="all" && p.cat!==f.cat) return false;
    if(p.price > f.max) return false;
    if(f.brands.size && !f.brands.has(p.brand)) return false;
    if(f.inStockOnly && p.stock==="out") return false;
    if(f.minRating && p.rating < f.minRating) return false;
    if(f.q){
      const hay = (p.name+" "+p.brand+" "+catName(p.cat)+" "+p.specs.join(" ")+" "+p.desc).toLowerCase();
      if(!hay.includes(f.q.toLowerCase())) return false;
    }
    return true;
  });
  const s = f.sort;
  if(s==="low")        list.sort((a,b)=>a.price-b.price);
  else if(s==="high")  list.sort((a,b)=>b.price-a.price);
  else if(s==="disc")  list.sort((a,b)=>pct(b.price,b.mrp)-pct(a.price,a.mrp));
  else if(s==="rating")list.sort((a,b)=>b.rating-a.rating);
  else if(s==="new")   list.sort((a,b)=>(b.badge==="new")-(a.badge==="new"));
  else                 list.sort((a,b)=>b.reviews-a.reviews);
  return list;
}
function paintResults(){
  const list = filteredProducts();
  const grid = $("#resGrid"); if(!grid) return;
  $("#resCount").innerHTML = `<b style="color:#fff">${list.length}</b> product${list.length===1?"":"s"} found`;
  grid.innerHTML = list.length
    ? list.map(cardHtml).join("")
    : `<div class="empty" style="grid-column:1/-1">
         <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
         <h3>No products match those filters</h3>
         <p>Try widening your price range, clearing brands, or searching for something else.</p>
         <button class="btn btn-primary" onclick="clearFilters()">Reset filters</button>
       </div>`;
}
function clearFilters(){
  state.filters = { q:"", cat:"all", max:300000, brands:new Set(), inStockOnly:false, minRating:0, sort:"pop" };
  const gs = $("#globalSearch"); if(gs) gs.value = "";
  go("#/shop"); route();
  toast("🔄 Filters reset.");
}

/* ---------- 13. PRODUCT DETAIL ---------- */
function renderProduct(app, id){
  const p = byId(id);
  if(!p) return renderNotFound(app, "Product not found");
  if(!state.recent.includes(id)) state.recent = [id, ...state.recent].slice(0,6);

  const off = p.mrp>p.price ? pct(p.price,p.mrp) : 0;
  const related = PRODUCTS.filter(x=>x.cat===p.cat && x.id!==p.id).slice(0,4);
  const reviewList = [
    { n:"Rohit S.", r:5, t:"Plugged into my 1440p 240Hz panel and it just works. Temps stayed under 68°C through a 3-hour session." },
    { n:"Ananya P.", r:5, t:"Arrived two days early, foam-packed like a tank. Genuinely the best packaged hardware I've bought." },
    { n:"Dev K.",   r:4, t:"Great value. Only nitpick is the cable routing space — tight but manageable in a mid-tower." }
  ];

  app.innerHTML = `
  <section class="block">
    <div class="wrap">
      <div style="font-size:.82rem;color:var(--muted);margin-bottom:1rem">
        <a href="#/" style="color:var(--muted)">Home</a> /
        <a href="#/shop/${p.cat}" style="color:var(--muted)">${esc(catName(p.cat))}</a> /
        <span style="color:#c2c9e6">${esc(p.name)}</span>
      </div>

      <div class="detail">
        <div>
          <div class="gallery-main">${badgeHtml(p).replace(/class="chip/g,'style="position:static" class="chip')}
            <div style="position:absolute;top:12px;left:12px;display:flex;gap:.4rem;flex-direction:column">${badgeHtml(p)}</div>
            ${art(p)}
          </div>
          <div class="thumbs">
            ${[p.cat==="desktops"?"pc":"pc", p.cat, "fan"].map((k,i)=>`
              <button class="${i===0?"active":""}" onclick="$$('.thumbs button').forEach(b=>b.classList.remove('active'));this.classList.add('active');$('.gallery-main').innerHTML='<div style=\\'position:absolute;top:12px;left:12px;display:flex;gap:.4rem;flex-direction:column\\'>${badgeHtml(p)}</div>'+ICONS['${k==="desktops"?"pc":k==="gpus"?"gpu":k==="cpus"?"cpu":k==="ram"?"ram":k==="ssds"?"ssd":k==="monitors"?"monitor":k==="accessories"?"mouse":"fan"}']">
                ${ICONS[k==="desktops"?"pc":k==="gpus"?"gpu":k==="cpus"?"cpu":k==="ram"?"ram":k==="ssds"?"ssd":k==="monitors"?"monitor":k==="accessories"?"mouse":"fan"]}
              </button>`).join("")}
          </div>
          <div class="trust">
            <div><svg viewBox="0 0 24 24">${ICONS.shield.replace(/^<svg[^>]*>|<\/svg>$/g,"")}</svg> 3-Year Warranty</div>
            <div><svg viewBox="0 0 24 24">${ICONS.truck.replace(/^<svg[^>]*>|<\/svg>$/g,"")}</svg> Free Express Shipping</div>
            <div><svg viewBox="0 0 24 24">${ICONS.refresh.replace(/^<svg[^>]*>|<\/svg>$/g,"")}</svg> 14-Day Returns</div>
          </div>
        </div>

        <div>
          <div class="brand" style="font-size:.72rem;letter-spacing:1.4px;text-transform:uppercase;color:var(--muted);font-weight:800">${esc(p.brand)}</div>
          <h1>${esc(p.name)}</h1>
          <div class="rate" style="margin-bottom:.6rem"><span class="stars">${stars(p.rating)}</span> <b>${p.rating}</b> · ${p.reviews} verified reviews · ${stockLabel(p.stock)}</div>
          <p class="desc">${esc(p.desc)}</p>

          <div class="price-row" style="margin:.6rem 0">
            <span class="price" style="font-size:1.9rem">${inr(p.price)}</span>
            ${off?`<span class="old" style="font-size:1rem">${inr(p.mrp)}</span><span class="save">${off}% OFF</span>`:""}
          </div>
          <div style="font-size:.82rem;color:var(--muted)">Inclusive of all taxes · Save ${inr(p.mrp-p.price)} today</div>

          <div class="buy-row">
            <div class="qty">
              <button onclick="const i=document.getElementById('dqty');i.value=Math.max(1,+i.value-1)">−</button>
              <input id="dqty" value="1" inputmode="numeric" />
              <button onclick="const i=document.getElementById('dqty');i.value=Math.min(10,+i.value+1)">+</button>
            </div>
            <button class="btn btn-primary" ${p.stock==="out"?"disabled":""}
              onclick="addToCart('${p.id}', +document.getElementById('dqty').value)">
              ${p.stock==="out"?"Out of stock":"🛒 Add to Cart"}
            </button>
            <button class="btn btn-hot" ${p.stock==="out"?"disabled":""}
              onclick="addToCart('${p.id}', +document.getElementById('dqty').value, true); go('#/checkout')">⚡ Buy Now</button>
            <button class="btn wish-inline ${state.wishlist.has(p.id)?"on":""}" onclick="toggleWish('${p.id}',this)">❤ Wishlist</button>
          </div>

          <div class="note">Offers: <b>GAME10</b> = 10% off · <b>RIG20</b> = 20% off (max ₹15,000) · <b>FREESHIP</b> = free express shipping. Apply at checkout.</div>

          <div class="tabs">
            <button class="active" data-tab="spec">Specifications</button>
            <button data-tab="rev">Reviews (${p.reviews})</button>
            <button data-tab="ship">Shipping &amp; Returns</button>
          </div>
          <div class="tab-body" id="tabBody"></div>
        </div>
      </div>

      ${related.length?`
      <div class="sec-head" style="margin-top:2.4rem"><div><h2>You might also <em>like</em></h2></div>
        <button class="btn" onclick="go('#/shop/${p.cat}')">More ${esc(catName(p.cat))} →</button></div>
      <div class="grid-products">${related.map(cardHtml).join("")}</div>`:""}
    </div>
  </section>`;

  const specHtml = `<table class="spec-table">${Object.entries(p.full).map(([k,v])=>`<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>`;
  const revHtml = reviewList.map(r=>`
      <div style="border-bottom:1px solid #1b2140;padding:.85rem 0">
        <div style="display:flex;gap:.6rem;align-items:center;margin-bottom:.3rem">
          <div class="avatar" style="width:28px;height:28px;font-size:.72rem">${r.n[0]}</div>
          <b style="font-size:.88rem">${r.n}</b>
          <span class="stars">${"★".repeat(r.r)}${"☆".repeat(5-r.r)}</span>
          <span style="font-size:.74rem;color:var(--muted)">Verified buyer</span>
        </div>
        <p style="font-size:.86rem;color:#c2c9e6">${r.t}</p>
      </div>`).join("") +
    `<button class="btn" style="margin-top:1rem" onclick="toast('Demo only — review posting is not implemented.')">Write a review</button>`;
  const shipHtml = `
    <b>Shipping</b><p style="color:var(--muted);margin:.4rem 0 1rem">Dispatched within 24 hours on business days. Free insured express shipping on all orders above ₹50,000; flat ₹499 below that. Metro delivery in 2–3 days, rest of India 3–5 days.</p>
    <b>Returns</b><p style="color:var(--muted);margin:.4rem 0 1rem">14-day no-questions returns on unopened items. Dead-on-arrival units are replaced within 48 hours with free two-way pickup.</p>
    <b>Warranty</b><p style="color:var(--muted);margin:.4rem 0">3-year on-site warranty for desktops; manufacturer warranty for components (3–7 years depending on part). All claims tracked through your GameRig account.</p>`;

  const paintTab = (which)=>{
    $("#tabBody").innerHTML = which==="spec" ? specHtml : which==="rev" ? revHtml : shipHtml;
  };
  paintTab("spec");
  $$(".tabs button").forEach(b=>b.onclick=()=>{
    $$(".tabs button").forEach(x=>x.classList.remove("active"));
    b.classList.add("active");
    paintTab(b.dataset.tab);
  });
}

/* ---------- 14. CART ---------- */
function renderCart(app){
  const t = cartTotals();
  if(!t.items.length){
    app.innerHTML = `<section class="block"><div class="wrap">
      <div class="sec-head"><div><h2>Your <em>Cart</em></h2></div></div>
      <div class="empty">
        <svg viewBox="0 0 24 24"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.4 11.2A2 2 0 009.4 16h9.2a2 2 0 002-1.6L22 7H6"/></svg>
        <h3>Your cart is empty</h3>
        <p>Add a rig, a GPU or some gear and it'll show up here.</p>
        <button class="btn btn-primary" onclick="go('#/shop')">Start shopping</button>
      </div>
    </div></section>`;
    return;
  }

  app.innerHTML = `
  <section class="block">
    <div class="wrap">
      <div class="sec-head">
        <div><h2>Your <em>Cart</em></h2><p>${t.items.length} line item${t.items.length===1?"":"s"} · ${t.items.reduce((n,i)=>n+i.qty,0)} unit(s)</p></div>
        <button class="btn" onclick="go('#/shop')">← Continue shopping</button>
      </div>
      <div class="cart-layout">
        <div>
          ${t.items.map(i=>`
            <div class="cart-item">
              <div class="mini">${art(i)}</div>
              <div>
                <h4><a href="#/product/${i.id}">${esc(i.name)}</a></h4>
                <small>${esc(i.brand)} · ${esc(catName(i.cat))} · ${i.specs.slice(0,2).join(", ")}</small>
                <div style="display:flex;gap:.9rem;align-items:center;margin-top:.55rem;flex-wrap:wrap">
                  <div class="qty">
                    <button onclick="setQty('${i.id}',${i.qty-1})">−</button>
                    <input value="${i.qty}" inputmode="numeric"
                      onchange="setQty('${i.id}', parseInt(this.value)||1)" />
                    <button onclick="setQty('${i.id}',${i.qty+1})">+</button>
                  </div>
                  <button class="remove" onclick="removeFromCart('${i.id}')">Remove</button>
                </div>
              </div>
              <div class="line-total" style="text-align:right">
                <div class="price">${inr(i.price*i.qty)}</div>
                ${i.mrp>i.price?`<div class="old">${inr(i.mrp*i.qty)}</div><div class="save">Save ${inr((i.mrp-i.price)*i.qty)}</div>`:""}
                <div style="font-size:.74rem;color:var(--muted);margin-top:.3rem">${inr(i.price)} each</div>
              </div>
            </div>`).join("")}
          <div class="panel" style="margin-top:.4rem">
            <h4>Have a code?</h4>
            <div class="coupon" style="margin:0">
              <input id="cpn" placeholder="Try GAME10 / RIG20 / FREESHIP" />
              <button class="btn btn-primary" onclick="applyCoupon()">Apply</button>
            </div>
            <div id="cpnMsg" style="font-size:.8rem;margin-top:.5rem;color:var(--muted)">
              ${state.coupon ? `Applied: <b style="color:var(--ok)">${state.coupon}</b> — ${COUPONS[state.coupon].label} <button class="remove" onclick="state.coupon=null;renderCart(document.getElementById('app'))">remove</button>` : "Demo coupon codes are validated locally in JS."}
            </div>
          </div>
        </div>

        <div class="panel summary">
          <h4>Order Summary</h4>
          <div class="sum-row"><span>Subtotal (MRP)</span><b>${inr(t.mrpTotal)}</b></div>
          <div class="sum-row"><span>Product discounts</span><b style="color:var(--ok)">− ${inr(t.productSave)}</b></div>
          ${t.couponSave?`<div class="sum-row"><span>Coupon (${state.coupon})</span><b style="color:var(--ok)">− ${inr(t.couponSave)}</b></div>`:""}
          <div class="sum-row"><span>GST (18%)</span><b>${inr(t.gst)}</b></div>
          <div class="sum-row"><span>Shipping</span><b>${t.shipping? inr(t.shipping) : '<span style="color:var(--ok)">FREE</span>'}</b></div>
          <div class="sum-row total"><span>Total</span><span>${inr(t.total)}</span></div>
          <div style="font-size:.78rem;color:var(--ok);margin:.5rem 0 1rem">You save ${inr(t.productSave + t.couponSave + (t.shipping?499:0))} on this order.</div>
          <button class="btn btn-primary btn-block" onclick="checkoutGuard()">Proceed to Checkout →</button>
          <button class="btn btn-ghost btn-block" style="margin-top:.55rem" onclick="go('#/shop')">Keep shopping</button>
          <div class="note">Frontend demo — no order is placed and no payment is processed.</div>
        </div>
      </div>
    </div>
  </section>`;
}
function applyCoupon(){
  const code = ($("#cpn").value||"").trim().toUpperCase();
  if(!code){ toast("Enter a coupon code first."); return; }
  if(!COUPONS[code]){ toast("❌ <b>Invalid code</b><br>Try GAME10, RIG20 or FREESHIP.","hot"); $("#cpnMsg").innerHTML = '<span style="color:var(--hot)">That code is not recognised.</span>'; return; }
  state.coupon = code;
  toast(`🎟️ <b>${code} applied</b><br>${COUPONS[code].label}`,"ok");
  renderCart($("#app"));
}
function checkoutGuard(){
  if(!state.user){
    toast("🔐 <b>Please sign in</b><br>Create a free account to check out.","hot");
    go("#/login?next=checkout"); return;
  }
  go("#/checkout");
}

/* ---------- 15. CHECKOUT ---------- */
function renderCheckout(app){
  if(!state.cart.length){
    app.innerHTML = `<section class="block"><div class="wrap"><div class="empty">
      <h3>Nothing to check out</h3><p>Your cart is empty.</p>
      <button class="btn btn-primary" onclick="go('#/shop')">Browse products</button></div></div></section>`;
    return;
  }
  const t = cartTotals();
  const u = state.user;

  app.innerHTML = `
  <section class="block">
    <div class="wrap">
      <div class="sec-head"><div><h2>Secure <em>Checkout</em></h2><p>Demo flow — no real payment is taken.</p></div>
        <button class="btn" onclick="go('#/cart')">← Back to cart</button></div>

      <div class="steps">
        <span class="step on"><i>1</i> Cart</span>
        <span class="step on"><i>2</i> Details</span>
        <span class="step on"><i>3</i> Payment</span>
        <span class="step"><i>4</i> Done</span>
      </div>

      <div class="cart-layout">
        <form id="coForm" novalidate onsubmit="event.preventDefault(); placeOrder()">
          <div class="panel" style="margin-bottom:1rem">
            <h4>Contact</h4>
            <div class="field-row">
              <div class="field" id="fEmail">
                <label>Email</label>
                <input name="email" value="${u?esc(u.email):""}" placeholder="you@example.com" />
                <div class="err">Enter a valid email address.</div>
              </div>
              <div class="field" id="fPhone">
                <label>Phone</label>
                <input name="phone" value="${u?esc(u.phone):""}" placeholder="+91 98XXX XXXXX" />
                <div class="err">Enter a valid phone number.</div>
              </div>
            </div>
          </div>

          <div class="panel" style="margin-bottom:1rem">
            <h4>Shipping Address</h4>
            <div class="field" id="fName">
              <label>Full name</label>
              <input name="name" value="${u?esc(u.name):""}" placeholder="Your name" />
              <div class="err">Please enter your name.</div>
            </div>
            <div class="field" id="fAddr">
              <label>Address</label>
              <input name="addr" value="${u?esc(u.address.split(", Karnataka")[0]):""}" placeholder="Flat / street / area" />
              <div class="err">Please enter a delivery address.</div>
            </div>
            <div class="field-row">
              <div class="field" id="fCity"><label>City</label><input name="city" placeholder="Bengaluru" /><div class="err">Required.</div></div>
              <div class="field" id="fPin"><label>PIN code</label><input name="pin" placeholder="560102" inputmode="numeric" /><div class="err">6-digit PIN.</div></div>
            </div>
            <div class="field-row">
              <div class="field" id="fState"><label>State</label><input name="state" placeholder="Karnataka" /><div class="err">Required.</div></div>
              <div class="field">
                <label>Delivery speed</label>
                <select name="ship">
                  <option value="std">Standard — 3–5 days (free)</option>
                  <option value="exp">Express — 1–2 days (₹499)</option>
                  <option value="same">Same-day metro (₹999)</option>
                </select>
              </div>
            </div>
          </div>

          <div class="panel">
            <h4>Payment Method</h4>
            <label class="pay-opt sel" onclick="pickPay(this)">
              <input type="radio" name="pay" value="card" checked />
              <span><b>Credit / Debit Card</b><small>Visa, Mastercard, RuPay — 3D Secure</small></span>
            </label>
            <label class="pay-opt" onclick="pickPay(this)">
              <input type="radio" name="pay" value="upi" />
              <span><b>UPI</b><small>GPay, PhonePe, Paytm — instant</small></span>
            </label>
            <label class="pay-opt" onclick="pickPay(this)">
              <input type="radio" name="pay" value="emi" />
              <span><b>No-Cost EMI</b><small>3 / 6 / 12 months from ₹${Math.round(t.total/12).toLocaleString("en-IN")}/mo</small></span>
            </label>
            <label class="pay-opt" onclick="pickPay(this)">
              <input type="radio" name="pay" value="cod" />
              <span><b>Cash on Delivery</b><small>Requires OTP verification at the door</small></span>
            </label>
            <div class="note">This is a UI demonstration only. No card details are collected, transmitted or stored — wiring up a real gateway is your backend's job.</div>
          </div>
        </form>

        <div class="panel summary">
          <h4>Order Summary</h4>
          ${t.items.map(i=>`<div class="sum-row"><span>${esc(i.name)} × ${i.qty}</span><b>${inr(i.price*i.qty)}</b></div>`).join("")}
          <div class="sum-row" style="border-top:1px solid var(--line);margin-top:.5rem;padding-top:.7rem"><span>Subtotal</span><b>${inr(t.subtotal)}</b></div>
          ${t.couponSave?`<div class="sum-row"><span>Coupon</span><b style="color:var(--ok)">− ${inr(t.couponSave)}</b></div>`:""}
          <div class="sum-row"><span>GST (18%)</span><b>${inr(t.gst)}</b></div>
          <div class="sum-row"><span>Shipping</span><b>${t.shipping?inr(t.shipping):'<span style="color:var(--ok)">FREE</span>'}</b></div>
          <div class="sum-row total"><span>Total</span><span>${inr(t.total)}</span></div>
          <button class="btn btn-primary btn-block" style="margin-top:1rem" onclick="document.getElementById('coForm').requestSubmit()">🔒 Place Order (demo)</button>
          <button class="btn btn-ghost btn-block" style="margin-top:.55rem" onclick="go('#/cart')">Edit cart</button>
          <div class="note">No backend is connected: clicking “Place Order” only validates the form and shows a success screen.</div>
        </div>
      </div>
    </div>
  </section>`;
}
function pickPay(el){
  $$(".pay-opt").forEach(o=>o.classList.remove("sel"));
  el.classList.add("sel");
  el.querySelector("input").checked = true;
}
function placeOrder(){
  const form = $("#coForm");
  const f = form.elements;
  const checks = [
    ["fName",  v => v.trim().length > 1],
    ["fEmail", v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
    ["fPhone", v => v.replace(/\D/g,"").length >= 10],
    ["fAddr",  v => v.trim().length > 4],
    ["fCity",  v => v.trim().length > 1],
    ["fPin",   v => /^\d{6}$/.test(v.trim())],
    ["fState", v => v.trim().length > 1]
  ];
  let ok = true;
  checks.forEach(([id,test])=>{
    const wrap = $("#"+id), input = wrap.querySelector("input");
    const good = test(input.value||"");
    wrap.classList.toggle("bad", !good);
    if(!good) ok = false;
  });
  if(!ok){ toast("⚠️ <b>Check the highlighted fields</b> and try again.","hot"); $(".field.bad")?.scrollIntoView({behavior:"smooth",block:"center"}); return; }

  const t = cartTotals();
  const order = {
    id: "GR-" + new Date().getFullYear() + "-" + Math.floor(10000+Math.random()*89999),
    date: new Date().toISOString().slice(0,10),
    items: t.items.reduce((n,i)=>n+i.qty,0),
    total: t.total,
    status: "processing"
  };
  if(state.user) state.user.orders.unshift(order);
  window.__lastOrder = order;
  window.__lastItems = t.items;
  state.cart = []; state.coupon = null; syncChrome();
  go("#/success");
}

/* ---------- 16. SUCCESS ---------- */
function renderSuccess(app){
  const o = window.__lastOrder || { id:"GR-DEMO-000", total:0, items:0, date:new Date().toISOString().slice(0,10) };
  const items = window.__lastItems || [];
  app.innerHTML = `
  <section class="block"><div class="wrap" style="max-width:720px">
    <div class="panel">
      <div class="ok-box">
        <div class="tick"><svg viewBox="0 0 24 24"><path d="M4 12.5l5 5L20 6.5"/></svg></div>
        <h2 style="font-size:1.55rem;margin-bottom:.4rem">Order placed successfully</h2>
        <p style="color:var(--muted);font-size:.9rem">Thanks! In a real store your invoice and tracking link would be emailed now.</p>
        <div class="stat-grid" style="margin-top:1.4rem">
          <div class="stat"><small>ORDER ID</small><b style="font-size:1rem">${o.id}</b></div>
          <div class="stat"><small>ITEMS</small><b>${o.items}</b></div>
          <div class="stat"><small>PAID (DEMO)</small><b style="font-size:1rem">${inr(o.total)}</b></div>
          <div class="stat"><small>STATUS</small><b style="font-size:1rem;color:var(--amber)">Processing</b></div>
        </div>
        ${items.length?`<div style="text-align:left;margin-top:1.4rem">
          <h4 style="font-size:.78rem;letter-spacing:1.4px;text-transform:uppercase;color:var(--muted);margin-bottom:.5rem">Items</h4>
          ${items.map(i=>`<div class="sum-row"><span>${esc(i.name)} × ${i.qty}</span><b>${inr(i.price*i.qty)}</b></div>`).join("")}
        </div>`:""}
        <div style="display:flex;gap:.6rem;justify-content:center;margin-top:1.6rem;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="go('#/profile?tab=orders')">View my orders</button>
          <button class="btn" onclick="go('#/shop')">Continue shopping</button>
        </div>
        <div class="note" style="text-align:left">Reminder: this order exists only in this browser tab's memory. Nothing was saved or charged.</div>
      </div>
    </div>
  </div></section>`;
}

/* ---------- 17. AUTH ---------- */
function renderAuth(app, mode){
  const isLogin = mode === "login";
  app.innerHTML = `
  <section class="auth-wrap"><div class="wrap" style="display:grid;place-items:center">
    <div class="auth-card">
      <div class="logo" style="margin-bottom:1.1rem;cursor:default">
        <div class="logo-mark">GR</div>
        <div><div class="logo-text">Game<span>Rig</span></div><span class="logo-sub">BUILD • BATTLE • DOMINATE</span></div>
      </div>
      <h2>${isLogin?"Welcome back":"Create your account"}</h2>
      <p>${isLogin?"Sign in to track orders, sync your wishlist and speed through checkout.":"Join 120,000+ gamers building better rigs with GameRig."}</p>

      <form onsubmit="event.preventDefault(); submitAuth('${mode}')" novalidate>
        ${isLogin?"":`
        <div class="field" id="aName"><label>Full name</label><input name="name" placeholder="Aryan Mehta" />
          <div class="err">Please enter your full name.</div></div>`}
        <div class="field" id="aEmail"><label>Email address</label><input name="email" placeholder="you@example.com" autocomplete="email" />
          <div class="err">Enter a valid email address.</div></div>
        <div class="field" id="aPass"><label>Password</label><input name="pass" type="password" placeholder="••••••••" autocomplete="${isLogin?"current-password":"new-password"}" />
          <div class="err">Password must be at least 6 characters.</div></div>
        ${isLogin?"":`
        <div class="field" id="aPass2"><label>Confirm password</label><input name="pass2" type="password" placeholder="••••••••" />
          <div class="err">Passwords do not match.</div></div>`}

        ${isLogin?`
        <div style="display:flex;justify-content:space-between;align-items:center;margin:.2rem 0 .9rem">
          <label class="check" style="padding:0"><input type="checkbox" checked> Keep me signed in</label>
          <button type="button" class="remove" onclick="toast('Password reset would be handled by your backend.')">Forgot password?</button>
        </div>`:`
        <label class="check" style="margin:.2rem 0 .9rem"><input type="checkbox" id="aTos" checked> I agree to the Terms &amp; Privacy Policy</label>`}

        <button class="btn btn-primary btn-block" type="submit">${isLogin?"Sign in securely":"Create account"}</button>
      </form>

      <div class="social">
        <button class="btn" onclick="toast('OAuth providers need a backend callback — skipped in this demo.')">Google</button>
        <button class="btn" onclick="toast('OAuth providers need a backend callback — skipped in this demo.')">Discord</button>
      </div>

      <div class="alt">
        ${isLogin?`New to GameRig? <a href="#/register">Create an account</a>`
                 :`Already have an account? <a href="#/login">Sign in</a>`}
      </div>
      <div class="note">Demo authentication: any valid-looking email and a 6+ character password signs you into the mock account. Nothing is sent anywhere.</div>
    </div>
  </div></section>`;
}
async function submitAuth(mode){
  const form = $(".auth-card form");
  const f = form.elements;

  // =========================
  // FORM VALIDATION
  // =========================

  const checks = [
    ["aEmail", v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())],
    ["aPass", v => v.length >= 6]
  ];

  if(mode === "register"){
    checks.unshift([
      "aName",
      v => v.trim().length > 1
    ]);

    checks.push([
      "aPass2",
      v => v === f.pass.value && v.length >= 6
    ]);
  }

  let ok = true;

  checks.forEach(([id, test]) => {
    const wrap = $("#" + id);
    const input = wrap.querySelector("input");

    const good = test(input.value || "");

    wrap.classList.toggle("bad", !good);

    if(!good) ok = false;
  });

  if(!ok){
    toast(
      "⚠️ <b>Please fix the highlighted fields.</b>",
      "hot"
    );
    return;
  }


  // =========================
  // REGISTER NEW USER
  // =========================

  if(mode === "register"){

    const name = f.name.value.trim();
    const email = f.email.value.trim();
    const password = f.pass.value;

    try{

      const response = await fetch(
        "http://localhost:5000/api/auth/register",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            name: name,
            email: email,
            password: password
          })
        }
      );


      const result = await response.json();


      // Backend returned an error
      if(!response.ok){

        toast(
          "❌ <b>" + esc(result.message || "Registration failed") + "</b>",
          "hot"
        );

        return;
      }


      // =========================
      // ACCOUNT CREATED
      // =========================

      toast(
        "✅ <b>Account created successfully!</b><br>You can now sign in.",
        "ok"
      );

      console.log("New user created:", result);


      // Go to login page
      setTimeout(() => {
        go("#/login");
      }, 1000);

    }
    catch(error){

      console.error("Registration error:", error);

      toast(
        "❌ <b>Cannot connect to GameRig backend.</b><br>Make sure the backend server is running.",
        "hot"
      );
    }

    return;
  }


  // =========================
  // LOGIN
  // =========================

  const email = f.email.value.trim();

  const name = USER.name;

  state.user = Object.assign({}, USER, {
    name,
    email,
    initials: name
      .split(" ")
      .map(w => w[0])
      .slice(0,2)
      .join("")
      .toUpperCase()
  });

  syncChrome();

  toast(
    `✅ <b>Signed in</b><br>Welcome, ${esc(state.user.name.split(" ")[0])}!`,
    "ok"
  );

  const next =
    new URLSearchParams(
      location.hash.split("?")[1] || ""
    ).get("next");

  go(
    next === "checkout"
      ? "#/checkout"
      : "#/profile"
  );

  route();
}
function logout(){
  state.user = null; syncChrome();
  toast("👋 Signed out.","ok");
  go("#/");
}

/* ---------- 18. PROFILE ---------- */
function renderProfile(app, tab){
  if(!state.user){
    app.innerHTML = `<section class="block"><div class="wrap"><div class="empty">
      <h3>You're not signed in</h3><p>Sign in to view your profile, orders, wishlist and saved addresses.</p>
      <div style="display:flex;gap:.6rem;justify-content:center">
        <button class="btn btn-primary" onclick="go('#/login')">Sign in</button>
        <button class="btn" onclick="go('#/register')">Create account</button>
      </div></div></div></section>`;
    return;
  }
  const u = state.user;
  const tabs = [["overview","Overview"],["orders","Orders"],["wishlist","Wishlist"],["address","Addresses"],["settings","Settings"]];

  app.innerHTML = `
  <section class="block">
    <div class="wrap">
      <div class="profile-head">
        <div class="big-av">${esc(u.initials)}</div>
        <div style="flex:1 1 220px">
          <h2>${esc(u.name)}</h2>
          <p>${esc(u.email)} · Member since ${esc(u.memberSince)}</p>
          <div style="display:inline-flex;gap:.4rem;align-items:center;margin-top:.5rem">
            <span class="chip chip-cat">${esc(u.tier)}</span>
            <span class="chip" style="background:rgba(34,224,122,.15);color:var(--ok)">${u.points} RIG POINTS</span>
          </div>
        </div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap">
          <button class="btn" onclick="go('#/wishlist')">❤ Wishlist (${state.wishlist.size})</button>
          <button class="btn btn-ghost" onclick="logout()">Sign out</button>
        </div>
      </div>

      <div class="profile-layout">
        <aside class="panel">
          <h4>My Account</h4>
          <ul class="filt-list">
            ${tabs.map(([k,label])=>`<li><button class="${tab===k?"active":""}" onclick="go('#/profile?tab=${k}')">${label}</button></li>`).join("")}
          </ul>
          <div class="note" style="margin-top:1rem">Wallet balance: <b style="color:var(--accent)">${inr(u.wallet)}</b><br>Redeemable at real checkout once your backend exists.</div>
        </aside>

        <div id="profileBody"></div>
      </div>
    </div>
  </section>`;

  const orders = u.orders || [];
  const bodies = {
    overview: `
      <div class="panel" style="margin-bottom:1rem">
        <h4>Dashboard</h4>
        <div class="stat-grid" style="margin-top:.2rem">
          <div class="stat"><small>TOTAL ORDERS</small><b>${orders.length}</b></div>
          <div class="stat"><small>LIFETIME SPEND</small><b style="font-size:1.05rem">${inr(orders.reduce((s,o)=>s+o.total,0))}</b></div>
          <div class="stat"><small>RIG POINTS</small><b>${u.points}</b></div>
          <div class="stat"><small>WISHLIST</small><b>${state.wishlist.size}</b></div>
        </div>
      </div>
      <div class="panel" style="margin-bottom:1rem">
        <h4>Recent activity</h4>
        ${orders.slice(0,3).map(o=>`
          <div class="sum-row" style="border-bottom:1px solid #1b2140">
            <span><b style="color:#fff">${o.id}</b><br><small style="color:var(--muted)">${o.date} · ${o.items} item(s)</small></span>
            <span style="text-align:right"><b>${inr(o.total)}</b><br><span class="status ${o.status}">${o.status}</span></span>
          </div>`).join("") || '<p style="color:var(--muted);font-size:.85rem">No orders yet.</p>'}
        <button class="btn" style="margin-top:.9rem" onclick="go('#/profile?tab=orders')">View all orders</button>
      </div>
      <div class="panel">
        <h4>Recommended for you</h4>
        <div class="grid-products" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">
          ${PRODUCTS.filter(p=>p.badge).slice(0,3).map(cardHtml).join("")}
        </div>
      </div>`,
    orders: `
      <div class="panel">
        <h4>Order history</h4>
        <div class="table-scroll">
          <table class="data">
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${orders.map(o=>`<tr>
                <td><b>${o.id}</b></td><td>${o.date}</td><td>${o.items}</td><td><b>${inr(o.total)}</b></td>
                <td><span class="status ${o.status}">${o.status}</span></td>
                <td><button class="remove" onclick="toast('Invoice download requires a backend endpoint.')">Invoice</button></td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div class="note">Orders placed through the demo checkout appear here until you reload the page.</div>
      </div>`,
    wishlist: `
      <div class="panel">
        <h4>Saved items (${state.wishlist.size})</h4>
        ${state.wishlist.size
          ? `<div class="grid-products" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">${[...state.wishlist].map(byId).filter(Boolean).map(cardHtml).join("")}</div>`
          : `<div class="empty" style="border:0;background:none;padding:1.6rem 0">
               <h3 style="font-size:1rem">Nothing saved yet</h3>
               <p>Tap the ❤ on any product to stash it here.</p>
               <button class="btn btn-primary" onclick="go('#/shop')">Browse products</button></div>`}
      </div>`,
    address: `
      <div class="panel" style="margin-bottom:1rem">
        <h4>Default shipping address</h4>
        <div style="background:#101528;border:1px solid var(--line);border-radius:11px;padding:1rem">
          <b>${esc(u.name)}</b><br>
          <span style="color:var(--muted);font-size:.86rem">${esc(u.address)}<br>${esc(u.phone)} · ${esc(u.email)}</span>
          <div style="display:flex;gap:.5rem;margin-top:.8rem;flex-wrap:wrap">
            <span class="chip" style="background:rgba(0,229,255,.15);color:var(--accent)">DEFAULT</span>
            <button class="remove" onclick="toast('Address editing hooks into your backend later.')">Edit</button>
            <button class="remove" onclick="toast('Demo only — address deletion needs a backend.')">Delete</button>
          </div>
        </div>
        <button class="btn" style="margin-top:1rem" onclick="toast('Add-address form would POST to your API.')">+ Add new address</button>
      </div>
      <div class="panel">
        <h4>Billing address</h4>
        <p style="color:var(--muted);font-size:.86rem">Same as shipping address.</p>
      </div>`,
    settings: `
      <div class="panel">
        <h4>Profile settings</h4>
        <div class="field-row">
          <div class="field"><label>Full name</label><input value="${esc(u.name)}" /></div>
          <div class="field"><label>Email</label><input value="${esc(u.email)}" /></div>
        </div>
        <div class="field-row">
          <div class="field"><label>Phone</label><input value="${esc(u.phone)}" /></div>
          <div class="field"><label>Date of birth</label><input type="date" value="1996-04-18" /></div>
        </div>
        <h4 style="margin-top:1.2rem">Notifications</h4>
        <label class="check"><input type="checkbox" checked> Order status &amp; shipping updates</label>
        <label class="check"><input type="checkbox" checked> Price-drop alerts on wishlist items</label>
        <label class="check"><input type="checkbox"> New product launches &amp; promos</label>
        <label class="check"><input type="checkbox"> Build guides and benchmark newsletters</label>
        <div style="display:flex;gap:.6rem;margin-top:1.2rem;flex-wrap:wrap">
          <button class="btn btn-primary" onclick="toast('Saved locally in the UI only — no request was made.','ok')">Save changes</button>
          <button class="btn btn-ghost" onclick="toast('Password change is a backend-only operation.')">Change password</button>
        </div>
        <div class="note">Forms here are inert by design. When you add your backend, point these at your own endpoints.</div>
      </div>`
  };
  $("#profileBody").innerHTML = bodies[tab] || bodies.overview;
}

/* ---------- 19. WISHLIST PAGE ---------- */
function renderWishlist(app){
  const items = [...state.wishlist].map(byId).filter(Boolean);
  app.innerHTML = `
  <section class="block"><div class="wrap">
    <div class="sec-head">
      <div><h2>My <em>Wishlist</em></h2><p>${items.length} saved item${items.length===1?"":"s"}</p></div>
      <button class="btn" onclick="go('#/shop')">← Continue shopping</button>
    </div>
    ${items.length
      ? `<div class="grid-products">${items.map(cardHtml).join("")}</div>
         <div style="display:flex;gap:.6rem;margin-top:1.2rem;flex-wrap:wrap">
           <button class="btn btn-primary" onclick="items.length&&items.forEach(p=>{if(p.stock!=='out')addToCart(p.id,1,true)});toast('🛒 Wishlist added to cart.','ok');go('#/cart')">Add all to cart</button>
           <button class="btn btn-ghost" onclick="state.wishlist.clear();syncChrome();renderWishlist(document.getElementById('app'))">Clear wishlist</button>
         </div>`
      : `<div class="empty">
           <svg viewBox="0 0 24 24"><path d="M20.8 5.6a5 5 0 00-7.1 0L12 7.3l-1.7-1.7a5 5 0 10-7.1 7.1l8.8 8.8 8.8-8.8a5 5 0 000-7.1z"/></svg>
           <h3>Your wishlist is empty</h3><p>Save parts you're eyeing and compare them later.</p>
           <button class="btn btn-primary" onclick="go('#/shop')">Browse products</button>
         </div>`}
  </div></section>`;
}

/* ---------- 20. 404 ---------- */
function renderNotFound(app, msg){
  app.innerHTML = `<section class="block"><div class="wrap"><div class="empty">
    <h3>${esc(msg||"Page not found")}</h3>
    <p>That link doesn't map to anything on GameRig.</p>
    <button class="btn btn-primary" onclick="go('#/')">Back to home</button>
  </div></div></section>`;
}
