// Quản lý hiển thị giao diện UI Render (Đã tối hợp thuật toán Chống Lag, Nút hãm phanh & Silent Fetch)

function formatCurrency(num) { return num.toLocaleString('vi-VN') + 'đ'; }

function setupUI() {
  const state = window.TAS_App.state;
  if(!state.foldersData.length) { 
    document.getElementById('drive-gallery').innerHTML = '<div class="loading-spinner">Kho trống.</div>'; 
    return; 
  }
  renderCategoriesMenu(); 
  
  if(typeof renderAboutSection === 'function') renderAboutSection();
  if(typeof initWelcomePopup === 'function') initWelcomePopup();
  
  initScrollObserver(); 
  applyFilters();
}

function initScrollObserver() {
  const state = window.TAS_App.state;
  if (state.scrollObserver) state.scrollObserver.disconnect();
  state.scrollObserver = new IntersectionObserver((entries) => { 
    if (entries[0].isIntersecting) renderMoreItems(); 
  }, { rootMargin: "200px" });
}

function renderCategoriesMenu() {
  const state = window.TAS_App.state;
  const catSelect = document.getElementById('catFilter');
  const drawer = document.getElementById('drawer-categories');
  let htmlSelect = `<option value="all">📦 Tất cả danh mục</option>`;
  let htmlDrawer = `<button class="drawer-btn active" id="btn-cat-all" onclick="filterGallery('all', this)">📦 Tất cả sản phẩm</button>`;
  
  state.foldersData.forEach(f => {
    let sName = f.category.replace(/'/g, "&apos;");
    let sNameJS = f.category.replace(/'/g, "\\'");
    htmlSelect += `<option value="${sName}">📂 ${f.category}</option>`;
    htmlDrawer += `<button class="drawer-btn" id="btn-cat-${sNameJS}" onclick="filterGallery('${sNameJS}', this)">📂 ${f.category}</button>`;
  });
  catSelect.innerHTML = htmlSelect; 
  drawer.innerHTML = htmlDrawer;
}

function openCategoryDrawer() { 
  document.getElementById('category-drawer').classList.add('open'); 
  document.getElementById('drawer-overlay').classList.add('open'); 
}

function closeCategoryDrawer() { 
  document.getElementById('category-drawer').classList.remove('open'); 
  document.getElementById('drawer-overlay').classList.remove('open'); 
}

function openContactChoice() { document.getElementById('contact-choice-modal').classList.add('show'); }
function closeContactChoice(e) { if(e.target.classList.contains('modal-overlay')) document.getElementById('contact-choice-modal').classList.remove('show'); }

function filterGallery(cat, btn) {
  document.getElementById('catFilter').value = cat;
  document.querySelectorAll('.drawer-btn').forEach(b => b.classList.remove('active'));
  (btn || document.getElementById('btn-cat-all')).classList.add('active');
  applyFilters(); 
  closeCategoryDrawer(); 
}

function onSearchInput() {
  const state = window.TAS_App.state;
  const input = document.getElementById('searchInput'); 
  document.getElementById('clearSearchBtn').style.display = input.value.length ? 'block' : 'none';
  clearTimeout(state.searchTimeout); 
  state.searchTimeout = setTimeout(applyFilters, 300);
}

function clearSearch() { 
  document.getElementById('searchInput').value = ''; 
  document.getElementById('clearSearchBtn').style.display = 'none'; 
  applyFilters(); 
}

function applyFilters() {
  const state = window.TAS_App.state;
  const term = document.getElementById('searchInput').value.toLowerCase().trim();
  const cat = document.getElementById('catFilter').value;
  const pVal = document.getElementById('priceFilter').value;
  const gallery = document.getElementById('drive-gallery');
  
  if (term) { 
    document.getElementById('catFilter').value = 'all'; 
    document.querySelectorAll('.drawer-btn').forEach(b => b.classList.remove('active')); 
    document.getElementById('btn-cat-all').classList.add('active'); 
  }
  
  let baseImgs = [];
  let uniqueMap = new Map();
  
  if (cat === 'all') {
    state.foldersData.flatMap(f => f.images).forEach(img => { if(img && img.id) uniqueMap.set(img.id.trim(), img); });
  } else {
    (state.foldersData.find(f => f.category === cat)?.images || []).forEach(img => { if(img && img.id) uniqueMap.set(img.id.trim(), img); });
  }
  baseImgs = Array.from(uniqueMap.values());
  
  baseImgs.sort((a, b) => {
    if (a.isHot && !b.isHot) return -1;
    if (!a.isHot && b.isHot) return 1;
    if (a.isNew && !b.isNew) return -1; 
    if (!a.isNew && b.isNew) return 1;  
    return b.rowIndex - a.rowIndex;     
  });
  
  let finalImgs = baseImgs.filter(img => {
    if (!img || !img.id) return false;
    let sMatch = term === "" || ((img.maSP||"") + " " + (img.tenSP||"")).toLowerCase().includes(term);
    let p = img.finalPrice || 0;
    let pMatch = pVal === "all" || 
                 (pVal === "0-50" && p>0 && p<=50000) || 
                 (pVal === "50-100" && p>50000 && p<=100000) || 
                 (pVal === "100-200" && p>100000 && p<=200000) || 
                 (pVal === "200-500" && p>200000 && p<=500000) || 
                 (pVal === "500+" && p>500000);
    return sMatch && pMatch;
  });

  gallery.innerHTML = '';
  if (!finalImgs.length) { 
    gallery.innerHTML = '<div class="loading-spinner">Không tìm thấy sản phẩm.</div>'; 
    return; 
  }
  
  state.currentRenderList = finalImgs; 
  state.renderCurrentIndex = 0; 
  state.autoLoadCount = 0; 
  state.isRendering = false; 
  renderMoreItems();
}

function renderMoreItems(forceManual = false) {
  const state = window.TAS_App.state;
  const config = window.TAS_App.config;
  
  if (state.isRendering) return;
  state.isRendering = true;
  
  const gallery = document.getElementById('drive-gallery'); 
  
  let sent = document.getElementById('scroll-sentinel');
  let btnLoadMore = document.getElementById('load-more-btn');
  if (sent) { state.scrollObserver.unobserve(sent); sent.remove(); }
  if (btnLoadMore) btnLoadMore.remove();
  
  let endIdx = state.renderCurrentIndex + config.renderChunkSize;
  let items = state.currentRenderList.slice(state.renderCurrentIndex, endIdx);
  if (items.length === 0) { state.isRendering = false; return; }
  
  items.forEach(img => {
    let cleanId = img.id.trim();
    let tUrl = cleanId.startsWith("NO_IMAGE") ? "https://placehold.co/300x300/f0f2f5/a0aabf?text=Chua+Co+Anh" : `https://drive.google.com/thumbnail?id=${cleanId}&sz=w300`;
    
    let wrap = document.createElement('div'); 
    wrap.className = `item-wrap ${img.isOutOfStock ? 'out-of-stock' : ''}`;
    
    let a = document.createElement('div'); 
    a.className = 'img-box'; 
    a.onclick = function() { openProductGallery(cleanId); };
    
    let imgEl = document.createElement('img');
    imgEl.src = tUrl;
    imgEl.loading = 'lazy'; 
    a.appendChild(imgEl);
    
    if (img.isHot) {
        let badgeHot = document.createElement('div');
        badgeHot.className = 'hot-badge'; badgeHot.innerText = '🔥 HOT'; a.appendChild(badgeHot);
    } else if (img.isNew) {
        let badgeNew = document.createElement('div');
        badgeNew.className = 'new-badge'; badgeNew.innerText = 'MỚI'; a.appendChild(badgeNew);
    }
    
    let pDisp = '', pHtml = '';
    if (img.finalPrice > 0) {
      pDisp = formatCurrency(img.finalPrice);
      if (img.salePercent > 0) { 
          let badgeSale = document.createElement('div');
          badgeSale.className = 'sale-badge'; badgeSale.innerText = `-${img.salePercent}%`; a.appendChild(badgeSale);
          pHtml = `<div class="price-box"><span class="old-price">${formatCurrency(img.originalPrice)}</span><span class="final-price">${pDisp}</span></div>`; 
      } else { 
          pHtml = `<div class="price-box"><span class="final-price">${pDisp}</span></div>`; 
      }
    }
    
    let info = document.createElement('div'); info.className = 'grid-prod-info';
    info.innerHTML = `${img.maSP ? `<div class="grid-prod-code">${img.maSP}</div>`:''}${img.tenSP ? `<div class="grid-prod-name">${img.tenSP}</div>`:''}${pHtml}`;
    
    let act = document.createElement('div'); act.className = 'action-container';
    act.dataset.id = cleanId;
    
    wrap.append(a, info, act); gallery.appendChild(wrap);
  });

  state.renderCurrentIndex = endIdx; 
  refreshGridActions();
  
  if (state.renderCurrentIndex < state.currentRenderList.length) {
    if (!forceManual && state.autoLoadCount < 4) {
        state.autoLoadCount = (state.autoLoadCount || 0) + 1;
        let s = document.createElement('div'); 
        s.id = 'scroll-sentinel'; 
        gallery.appendChild(s); 
        state.scrollObserver.observe(s);
    } else {
        let b = document.createElement('button');
        b.id = 'load-more-btn';
        b.style.gridColumn = '1 / -1'; b.style.padding = '12px'; b.style.marginTop = '15px';
        b.style.borderRadius = '8px'; b.style.border = '1px solid #0068ff'; b.style.background = '#f0f7ff';
        b.style.color = '#0068ff'; b.style.fontWeight = 'bold'; b.style.cursor = 'pointer';
        b.innerText = '👇 Xem thêm sản phẩm';
        b.onclick = () => { state.autoLoadCount = 0; renderMoreItems(true); };
        gallery.appendChild(b);
    }
  }
  state.isRendering = false;
}

function addToCartById(id) {
  const state = window.TAS_App.state;
  let img = state.currentRenderList.find(i => i.id.trim() === id);
  if (!img) return;
  let pDisp = img.finalPrice > 0 ? formatCurrency(img.finalPrice) : '';
  
  let tUrl = id.startsWith("NO_IMAGE") ? "https://placehold.co/300x300/f0f2f5/a0aabf?text=Chua+Co+Anh" : `https://drive.google.com/thumbnail?id=${id}&sz=w300`;
  let fUrl = id.startsWith("NO_IMAGE") ? "https://placehold.co/800x800/f0f2f5/a0aabf?text=Chua+Co+Anh" : `https://drive.google.com/thumbnail?id=${id}&sz=w1920`;

  let soLuongSi = parseInt(img.minQty) || 1;

  state.cart.push({ 
      id: id, code: img.maSP || '', name: img.tenSP || '', priceDisplay: pDisp, 
      rawPrice: img.finalPrice || 0, fullUrl: fUrl, thumbUrl: tUrl, 
      qty: soLuongSi, minQty: soLuongSi 
  });
  
  saveCartLocal(); refreshGridActions(); updateCartUI(); updateFancyboxUI(id);        
}

function refreshGridActions() {
  const state = window.TAS_App.state;
  document.querySelectorAll('.action-container').forEach(d => {
    let id = d.dataset.id;
    let ci = state.cart.find(i => i.id === id);
    let img = state.currentRenderList.find(i => i.id.trim() === id);
    let isOOS = img ? (img.isOutOfStock === true || img.isOutOfStock === "true") : false;

    d.innerHTML = isOOS ? `<button class="add-cart-btn disabled" disabled>Hết hàng</button>` 
      : (!ci ? `<button class="add-cart-btn" onclick="addToCartById('${id}')">🛒 Mua ngay</button>` 
      : `<div class="grid-qty-control"><button class="grid-qty-btn" onclick="changeQtyById('${id}', -1)">-</button><span class="grid-qty-num">${ci.qty}</span><button class="grid-qty-btn" onclick="changeQtyById('${id}', 1)">+</button></div>`);
  });
}

function updateFancyboxUI(id) {
  const state = window.TAS_App.state;
  document.querySelectorAll(`.fb-caption-container[data-fbid="${id}"]`).forEach(cc => {
    let ad = cc.querySelector('.fb-prod-action');
    let ci = state.cart.find(i => i.id === id);
    let img = state.currentRenderList.find(i => i.id.trim() === id);
    let isOOS = img ? (img.isOutOfStock === true || img.isOutOfStock === "true") : false;

    ad.innerHTML = isOOS ? `<button class="fb-add-cart-btn disabled" disabled>Hết hàng</button>` 
      : (!ci ? `<button class="fb-add-cart-btn" onclick="addToCartById('${id}')">🛒 Mua ngay</button>` 
      : `<div class="fb-qty-control"><button class="fb-qty-btn" onclick="changeQtyById('${id}', -1)">-</button><span class="fb-qty-num">${ci.qty}</span><button class="fb-qty-btn" onclick="changeQtyById('${id}', 1)">+</button></div>`);
  });
}

function updateCartUI() {
  const state = window.TAS_App.state;
  let tQty = 0; state.finalTotalPrice = 0; 
  
  state.cart.forEach(i => { tQty += i.qty; state.finalTotalPrice += i.rawPrice * i.qty; });
  document.getElementById('cart-badge').innerText = tQty; 
  document.getElementById('cart-float').style.display = tQty > 0 ? 'block' : 'none';
  
  if (!tQty) return closeCart();

  let list = document.getElementById('cart-items-list'); list.innerHTML = '';
  
  state.cart.forEach((i, idx) => {
    list.innerHTML += `<div class="cart-item"><img src="${i.thumbUrl}"><div class="cart-item-info"><div><div class="cart-item-code">${i.code||''}</div><div class="cart-item-name">${i.name||''}</div><div class="cart-item-price">${i.priceDisplay||''}</div></div><div class="cart-controls"><div class="qty-control"><button class="qty-btn" onclick="changeQtyById('${i.id}', -1)">-</button><span class="qty-num">${i.qty}</span><button class="qty-btn" onclick="changeQtyById('${i.id}', 1)">+</button></div><button class="remove-item" onclick="removeItem(${idx})">Xóa</button></div></div></div>`;
  });
  
  document.getElementById('invoice-placeholder').innerHTML = `<div class="invoice-summary"><div class="invoice-row"><span>Tổng số lượng:</span><span><b>${tQty}</b></span></div><div class="invoice-row total-row"><span>TỔNG:</span><span class="total-price">${state.finalTotalPrice>0 ? formatCurrency(state.finalTotalPrice) : 'Đang cập nhật'}</span></div></div>`;
  document.getElementById('cart-footer-box').innerHTML = `<button class="btn-full" onclick="prepareZaloOrder()">XEM BÁO GIÁ &amp; ĐẶT HÀNG</button>`;
}

function openCart() { 
  document.getElementById('cart-title').innerHTML = '🛒 Đơn hàng'; 
  document.getElementById('cart-main-view').style.display = 'flex'; 
  document.getElementById('cart-confirm-view').style.display = 'none'; 
  document.getElementById('clear-all-btn').style.display = 'inline-block'; 
  
  if(localStorage.getItem('ta_cusName')) document.getElementById('cusName').value = localStorage.getItem('ta_cusName');
  if(localStorage.getItem('ta_cusPhone')) document.getElementById('cusPhone').value = localStorage.getItem('ta_cusPhone');
  if(localStorage.getItem('ta_cusAddress')) document.getElementById('cusAddress').value = localStorage.getItem('ta_cusAddress');
  
  updateCartUI(); 
  document.getElementById('cart-modal').classList.add('show'); 
}

function closeCart() { document.getElementById('cart-modal').classList.remove('show'); }

function openProductGallery(clickedId) {
  const state = window.TAS_App.state;
  let slides = [];
  let startIndex = 0;
  
  state.currentRenderList.forEach((img, index) => {
    let cleanId = img.id.trim();
    if (cleanId === clickedId) startIndex = index;
    
    let minQ = parseInt(img.minQty) || 1;
    let isOOS = img.isOutOfStock === true || img.isOutOfStock === "true";
    
    let pDisp = '';
    if (img.finalPrice > 0) {
        if (img.salePercent > 0) {
            pDisp = `<span style="text-decoration:line-through; color:#999; font-size:12px; margin-right:6px;">${formatCurrency(img.originalPrice)}</span> <span style="color:#ff0000; font-weight:bold;">${formatCurrency(img.finalPrice)}</span>`;
        } else {
            pDisp = `<span style="color:#ff0000; font-weight:bold;">${formatCurrency(img.finalPrice)}</span>`;
        }
    }

    let fullUrl = cleanId.startsWith("NO_IMAGE") ? "https://placehold.co/800x800/f0f2f5/a0aabf?text=Chua+Co+Anh" : `https://drive.google.com/thumbnail?id=${cleanId}&sz=w1920`;
    let thumbUrl = cleanId.startsWith("NO_IMAGE") ? "https://placehold.co/300x300/f0f2f5/a0aabf?text=Chua+Co+Anh" : `https://drive.google.com/thumbnail?id=${cleanId}&sz=w300`;

    slides.push({
      src: fullUrl, type: 'image', thumb: thumbUrl,
      customId: cleanId, customMasp: img.maSP || '', customTensp: img.tenSP || '',
      customPrice: pDisp, customMinQ: minQ, customOos: isOOS
    });
  });

  Fancybox.show(slides, {
    startIndex: startIndex, idle: false, compact: false, Thumbs: { type: "classic" },
    Toolbar: { display: { left: ["infobar"], middle: ["zoomIn", "zoomOut"], right: ["share", "download", "close"] } },
    caption: function (fancybox, slide) {
      let id = slide.customId, isOOS = slide.customOos;
      let cItem = state.cart.find(i => i.id === id);
      
      let actHtml = isOOS ? `<button class="fb-add-cart-btn disabled" disabled>Hết hàng</button>` 
        : (!cItem ? `<button class="fb-add-cart-btn" onclick="addToCartById('${id}')">🛒 Mua ngay</button>` 
        : `<div class="fb-qty-control"><button class="fb-qty-btn" onclick="changeQtyById('${id}', -1)">-</button><span class="fb-qty-num">${cItem.qty}</span><button class="fb-qty-btn" onclick="changeQtyById('${id}', 1)">+</button></div>`);
      
      let infoHtml = `${slide.customMasp ? `<div class="fb-prod-code">${slide.customMasp}</div>` : ''}${slide.customTensp ? `<div class="fb-prod-name">${slide.customTensp}</div>` : ''}${slide.customPrice ? `<div class="fb-prod-price">${slide.customPrice}</div>` : ''}`;
      return `<div class="fb-caption-container" data-fbid="${id}"><div class="fb-prod-info">${infoHtml}</div><div class="fb-prod-action">${actHtml}</div></div>`;
    }
  });
}

// ====================================================================
// LỚP 3: SILENT BACKGROUND FETCH (Đồng bộ ngầm Tồn kho mỗi 3 phút)
// ====================================================================
function silentSyncData() {
    const payload = { action: 'get_data', api_key: 'TAS_SECURE_2026' };

    fetch(window.TAS_App.config.gasUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        if(!data.error && data.products) {
            window.TAS_App.state.foldersData = data.products;
            
            if (window.TAS_App.state.currentRenderList) {
                let freshMap = new Map();
                data.products.flatMap(f => f.images).forEach(img => { if(img && img.id) freshMap.set(img.id.trim(), img); });
                
                window.TAS_App.state.currentRenderList = window.TAS_App.state.currentRenderList.map(oldImg => {
                    let freshImg = freshMap.get(oldImg.id.trim());
                    return freshImg ? freshImg : oldImg;
                });
            }
            console.log("✅ Đồng bộ ngầm thành công. Tồn kho đã được làm mới.");
        }
    })
    .catch(e => console.log("Silent sync paused (Network)."));
}

// Chạy đồng hồ 3 phút / lần (180,000 milliseconds)
setInterval(silentSyncData, 180000);