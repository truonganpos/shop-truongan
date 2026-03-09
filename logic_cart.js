// Quản lý Logic Thêm/Sửa/Xóa Giỏ hàng và LocalStorage
function saveCartLocal() { 
  localStorage.setItem('tas_cart', JSON.stringify(window.TAS_App.state.cart)); 
}

function loadCartLocal() { 
  let c = localStorage.getItem('tas_cart'); 
  if(c) { 
    try { 
      window.TAS_App.state.cart = JSON.parse(c); 
      if (typeof updateCartUI === "function") updateCartUI(); 
    } catch(e) { 
      window.TAS_App.state.cart = []; 
    }
  } 
}

function addToCartById(id) {
  const state = window.TAS_App.state;
  let img = state.currentRenderList.find(i => i.id.trim() === id);
  if (!img) return;
  
  let pDisp = img.finalPrice > 0 ? formatCurrency(img.finalPrice) : '';
  let soLuongSi = parseInt(img.minQty) || 1; // Áp dụng số lượng sỉ mặc định
  
  state.cart.push({ 
    id: id, 
    code: img.maSP || '', 
    name: img.tenSP || '', 
    priceDisplay: pDisp, 
    rawPrice: img.finalPrice || 0, 
    fullUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w1920`, 
    thumbUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w300`, 
    qty: soLuongSi, 
    minQty: soLuongSi 
  });
  
  saveCartLocal();
  if (typeof refreshGridActions === "function") refreshGridActions(); 
  if (typeof updateCartUI === "function") updateCartUI(); 
  if (typeof updateFancyboxUI === "function") updateFancyboxUI(id);        
}

function changeQtyById(id, delta) {
  const state = window.TAS_App.state;
  let idx = state.cart.findIndex(i => i.id === id);
  if (idx > -1) { 
    state.cart[idx].qty += delta; 
    if (state.cart[idx].qty < state.cart[idx].minQty) state.cart.splice(idx, 1); 
  }
  
  saveCartLocal();
  if (typeof refreshGridActions === "function") refreshGridActions(); 
  if (typeof updateCartUI === "function") updateCartUI(); 
  if (typeof updateFancyboxUI === "function") updateFancyboxUI(id);
}

function removeItem(idx) { 
  const state = window.TAS_App.state;
  let id = state.cart[idx].id; 
  state.cart.splice(idx, 1); 
  
  saveCartLocal();
  if (typeof refreshGridActions === "function") refreshGridActions(); 
  if (typeof updateCartUI === "function") updateCartUI(); 
  if (typeof updateFancyboxUI === "function") updateFancyboxUI(id); 
}

function clearAllCart() { 
  if(confirm("Xóa toàn bộ giỏ hàng?")) { 
    const state = window.TAS_App.state;
    let oldCart = [...state.cart];
    state.cart = []; 
    
    saveCartLocal();
    if (typeof refreshGridActions === "function") refreshGridActions(); 
    if (typeof updateCartUI === "function") updateCartUI(); 
    if (typeof closeCart === "function") closeCart(); 
    
    if (typeof updateFancyboxUI === "function") {
      oldCart.forEach(c => updateFancyboxUI(c.id)); 
    }
    if (typeof showToast === 'function') showToast("Đã xóa giỏ hàng!", "success");
  } 
}

document.addEventListener('DOMContentLoaded', () => { 
  loadCartLocal(); 
});


// ============================================================================
// TÍCH HỢP LOGIC HIỂN THỊ HÓA ĐƠN & API ĐẶT HÀNG (Sử dụng CSS của file XML)
// ============================================================================
function prepareZaloOrder() {
  const state = window.TAS_App.state;
  if (!state.cart.length) {
      if(typeof showToast === 'function') showToast("Giỏ hàng trống!", "error");
      else alert("Giỏ hàng trống!");
      return;
  }
  
  let name = document.getElementById('cusName').value.trim();
  let phone = document.getElementById('cusPhone').value.trim();
  let address = document.getElementById('cusAddress').value.trim();
  let note = document.getElementById('cusNote').value.trim();
  
  if (!phone || !name) {
      if(typeof showToast === 'function') showToast("Vui lòng nhập đủ Họ Tên và Số Điện Thoại!", "error");
      else alert("Vui lòng nhập đủ Họ Tên và Số Điện Thoại!");
      return;
  }
  
  localStorage.setItem('ta_cusName', name);
  localStorage.setItem('ta_cusPhone', phone);
  localStorage.setItem('ta_cusAddress', address);
  
  let tQty = 0;
  let text = `🛒 ĐƠN ĐẶT HÀNG SỈ\n👤 Khách: ${name}\n📞 SĐT: ${phone}\n📍 Đ/C: ${address}\n📝 Ghi chú: ${note}\n---------------------\n`;
  
  state.cart.forEach((i, idx) => {
      let t = i.rawPrice * i.qty;
      tQty += i.qty;
      text += `${idx+1}. ${i.name}\n   Mã: ${i.code} | SL: ${i.qty} | ${t.toLocaleString('vi-VN')}đ\n`;
  });
  
  text += `---------------------\n📦 Tổng SL: ${tQty} SP\n💰 TỔNG TIỀN: ${state.finalTotalPrice.toLocaleString('vi-VN')}đ`;
  
  document.getElementById('cart-main-view').style.display = 'none';
  document.getElementById('clear-all-btn').style.display = 'none';
  
  let cv = document.getElementById('cart-confirm-view');
  cv.style.display = 'block';
  
  // ÁP DỤNG CLASS CSS GỐC (.confirm-box, .confirm-title, .order-textarea)
  cv.innerHTML = `
      <div class="confirm-box">
          <div class="confirm-title">✅ Hóa đơn đã sẵn sàng!</div>
          <div class="confirm-desc">
              Vui lòng kiểm tra kỹ lại thông tin đơn hàng bên dưới. Bạn có thể copy để gửi Zalo hoặc bấm <b>ĐẶT HÀNG</b> để hệ thống tự động ghi nhận.
          </div>
          <textarea id="final-invoice-text" class="order-textarea" readonly>${text}</textarea>
      </div>
  `;
  
  document.getElementById('cart-footer-box').innerHTML = `
      <div style="display:flex; gap:10px;">
          <button class="btn-half" style="background:#6c757d;" onclick="backToCart()">⬅ Quay lại</button>
          <button class="btn-half" style="background:#28a745;" onclick="submitOrderToSystem()">🚀 ĐẶT HÀNG</button>
      </div>
  `;
}

function backToCart() {
  document.getElementById('cart-main-view').style.display = 'flex';
  document.getElementById('cart-confirm-view').style.display = 'none';
  document.getElementById('clear-all-btn').style.display = 'inline-block';
  document.getElementById('cart-footer-box').innerHTML = `<button class="btn-full" onclick="prepareZaloOrder()">XEM BÁO GIÁ &amp; ĐẶT HÀNG</button>`;
}

function submitOrderToSystem() {
  const state = window.TAS_App.state;
  let btnArr = document.querySelectorAll('#cart-footer-box button');
  btnArr.forEach(b => { b.disabled = true; b.innerText = "⏳ Đang xử lý..."; });
  
  let name = document.getElementById('cusName').value.trim();
  let phone = document.getElementById('cusPhone').value.trim();
  let address = document.getElementById('cusAddress').value.trim();
  let note = document.getElementById('cusNote').value.trim();
  
  let tQty = 0;
  let jsonBill = state.cart.map(i => {
      tQty += i.qty;
      return { maSP: i.code, tenSP: i.name, soLuong: i.qty, donGia: i.rawPrice, thanhTien: i.rawPrice * i.qty };
  });

  let payload = {
      action: 'order',
      name: name,
      phone: phone,
      address: address,
      note: note,
      qty: tQty,
      total: state.finalTotalPrice,
      jsonBill: JSON.stringify(jsonBill)
  };

  fetch(window.TAS_App.config.gasUrl, {
      method: 'POST',
      body: JSON.stringify(payload)
  })
  .then(res => res.json())
  .then(data => {
      if (data.status === 'success') {
          if(typeof showToast === 'function') showToast("🎉 Đặt hàng thành công! Cảm ơn bạn.", "success");
          else alert("🎉 Đặt hàng thành công! Cảm ơn bạn.");
          
          state.cart = [];
          saveCartLocal();
          updateCartUI();
          refreshGridActions();
          closeCart();
          
          if(typeof silentSyncData === 'function') silentSyncData();
      } else {
          if(typeof showToast === 'function') showToast("❌ Lỗi: " + data.msg, "error");
          else alert("❌ Lỗi: " + data.msg);
          
          btnArr[0].disabled = false; btnArr[0].innerText = "⬅ Quay lại";
          btnArr[1].disabled = false; btnArr[1].innerText = "🚀 THỬ LẠI";
      }
  })
  .catch(err => {
      if(typeof showToast === 'function') showToast("Lỗi kết nối. Vui lòng thử lại sau!", "error");
      else alert("Lỗi kết nối. Vui lòng thử lại sau!");
      
      btnArr[0].disabled = false; btnArr[0].innerText = "⬅ Quay lại";
      btnArr[1].disabled = false; btnArr[1].innerText = "🚀 THỬ LẠI";
  });
}