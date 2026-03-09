// Quản lý xử lý đơn hàng, xuất Hóa đơn Text và Gửi dữ liệu Telegram/Zalo/Sheets

function autoCopyText(txt, btn) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(txt).then(() => { 
        if(btn) { btn.innerHTML = "✓ ĐÃ COPY"; btn.style.background = "#28a745"; } 
    }).catch(() => fallbackCopyText(txt, btn));
  } else {
    fallbackCopyText(txt, btn);
  }
}

function fallbackCopyText(txt, btn) {
  let t = document.createElement("textarea"); 
  t.value = txt; 
  t.style.position = "fixed"; 
  t.style.left = "-9999px"; 
  document.body.appendChild(t); 
  t.select();
  try { 
      document.execCommand('copy'); 
      if(btn) { btn.innerHTML = "✓ ĐÃ COPY"; btn.style.background = "#28a745"; } 
  } catch (err) {} 
  document.body.removeChild(t);
}

function formatCurrency(num) { 
    return num.toLocaleString('vi-VN') + 'đ'; 
}

function prepareZaloOrder() {
  const state = window.TAS_App.state;
  
  let cName = document.getElementById('cusName')?.value.trim()||"";
  let cp = document.getElementById('cusPhone')?.value.trim()||"";
  let ca = document.getElementById('cusAddress')?.value.trim()||"";
  let cn = document.getElementById('cusNote')?.value.trim()||"";
  
  if(cName) localStorage.setItem('ta_cusName', cName);
  if(cp) localStorage.setItem('ta_cusPhone', cp);
  if(ca) localStorage.setItem('ta_cusAddress', ca);

  document.getElementById('cart-main-view').style.display = 'none'; 
  document.getElementById('cart-confirm-view').style.display = 'block'; 
  document.getElementById('clear-all-btn').style.display = 'none';
  
  let now = new Date();
  let tStr = `0${now.getHours()}`.slice(-2)+":"+`0${now.getMinutes()}`.slice(-2);
  let dStr = `0${now.getDate()}`.slice(-2)+"/"+`0${now.getMonth()+1}`.slice(-2)+"/"+now.getFullYear();
  let txt = "Chào Trường An Store, mình ĐẶT HÀNG:\n\n" + (cName||cp||ca||cn ? `👤 KHÁCH HÀNG:\n${cName?`- Tên: ${cName}\n`:''}${cp?`- SĐT: ${cp}\n`:''}${ca?`- Đ/c: ${ca}\n`:''}${cn?`- Note: ${cn}\n`:''}----------------------\n\n` : '');
  
  let tQty = 0;
  state.cart.forEach(i => { 
    tQty += i.qty; 
    txt += `📦 MÃ SP: ${i.code||''}\n🏷 Tên: ${i.name||''}\n💰 Giá: ${i.priceDisplay||''}\n➖ SL: ${i.qty}\n➖ Ảnh: https://drive.google.com/file/d/${i.id}/view\n\n`; 
  });
  
  txt += `================================\n        HÓA ĐƠN BÁN HÀNG\n        TRƯỜNG AN STORE\n    Hotline/Zalo: 0971.388.340\n    Ngày: ${tStr} - ${dStr}\n================================\n${cName?`Khách: ${cName}\n`:''}${cp?`SĐT: ${cp}\n`:''}${ca?`Đ/c: ${ca}\n`:''}${cName||cp||ca?"--------------------------------\n":''}`;
  
  let displayTotal = state.finalTotalPrice > 0 ? formatCurrency(state.finalTotalPrice) : 'Đang cập nhật';
  
  state.cart.forEach((i, idx) => { 
    txt += `${idx + 1}. ${i.code ? i.code + ' - ' : ''}${i.name || 'Sản phẩm'}\n   ${i.qty} x ${i.priceDisplay||'0đ'} = ${i.rawPrice>0 ? formatCurrency(i.rawPrice*i.qty):'0đ'}\n`; 
  });
  txt += `--------------------------------\nTổng số lượng: ${tQty}\nTổng tiền:     ${displayTotal}\n${cn?`Ghi chú: ${cn}\n`:''}================================\n`;

  document.getElementById('cart-title').innerHTML = '✅ Hóa đơn đã sẵn sàng';
  
  // ÉP CỨNG CSS CHIỀU CAO 300px CHO Ô TEXTAREA ĐỂ HIỂN THỊ RỘNG RÃI
  document.getElementById('cart-confirm-view').innerHTML = `
    <div class="confirm-box">
      <div class="confirm-title">Bill đã Tự động Copy!</div>
      <div class="confirm-desc"><b>👉 HƯỚNG DẪN:</b><br/>1. Bấm <b>ĐẶT HÀNG</b>.<br/>2. Tại khung chat ZALO, <b>Nhấn giữ</b> và chọn <b>Dán (Paste)</b>.</div>
      <textarea id="orderTextarea" class="order-textarea" style="width: 100%; height: 300px !important; min-height: 300px; padding: 15px; font-size: 14px; line-height: 1.5; border-radius: 8px; border: 2px dashed #0068ff; background: #fdfdfd; box-sizing: border-box; resize: none; outline: none; font-family: inherit;" readonly>${txt}</textarea>
    </div>`;
    
  document.getElementById('cart-footer-box').innerHTML = `<div class="action-buttons-row"><button class="btn-half btn-copy" id="btn-copy-action" onclick="autoCopyText(document.getElementById('orderTextarea').value, this)">1. COPY BILL</button><button class="btn-half btn-zalo" onclick="executeOpenZalo()">2. ĐẶT HÀNG</button></div>`;

  autoCopyText(txt, null); 
  
  let cartDataForSheet = state.cart.map(i => {
    return {
      maSP: i.code || "Không mã",
      tenSP: i.name || "Sản phẩm",
      soLuong: i.qty,
      giaBan: i.rawPrice || 0,
      thanhTien: (i.rawPrice || 0) * i.qty
    };
  });

  // Đóng gói Payload theo đúng chuẩn Backend code.gs đang chờ
  state.pendingTelegramPayload = { 
    action: 'order', 
    name: cName, 
    phone: cp, 
    address: ca, 
    note: cn, 
    qty: tQty, 
    total: displayTotal, 
    bill: txt, 
    jsonBill: JSON.stringify(cartDataForSheet) 
  };

  // Lưu lịch sử đơn hàng
  if (cp) {
    let historyKey = 'tas_orders_' + cp; 
    let pastOrdersStr = localStorage.getItem(historyKey);
    let ordersArr = pastOrdersStr ? JSON.parse(pastOrdersStr) : [];
    
    ordersArr.push({ 
        date: dStr + ' ' + tStr, 
        qty: tQty, 
        total: displayTotal, 
        status: 'Chờ xử lý',
        items: cartDataForSheet 
    });
    
    localStorage.setItem(historyKey, JSON.stringify(ordersArr));
  }
}

function executeOpenZalo() {
  const state = window.TAS_App.state;
  const config = window.TAS_App.config;

  // 1. GỬI LỆNH API NGẦM ĐỂ TẠO ĐƠN VÀ BẮN TELEGRAM
  if (state.pendingTelegramPayload) { 
    fetch(config.gasUrl, { 
        method: 'POST', 
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(state.pendingTelegramPayload) 
    }).catch(err => console.error("Lỗi gửi dữ liệu lên Sheets:", err)); 
    
    state.pendingTelegramPayload = null; 
  }
  
  // 2. HIỂN THỊ THÔNG BÁO TOAST THÀNH CÔNG
  if(typeof showToast === 'function') {
      showToast("🎉 Đặt hàng thành công! Đang chuyển sang Zalo...", "success");
  } else {
      alert("🎉 Đặt hàng thành công! Đang chuyển sang Zalo...");
  }
  
  // 3. XÓA SẠCH GIỎ HÀNG SAU KHI ĐẶT
  window.TAS_App.state.cart = [];
  if(typeof saveCartLocal === 'function') saveCartLocal();
  if(typeof updateCartUI === 'function') updateCartUI();
  if(typeof refreshGridActions === 'function') refreshGridActions();
  
  // 4. TỰ ĐỘNG ĐÓNG POPUP HÓA ĐƠN
  let cartModal = document.getElementById('cart-modal');
  if(cartModal) cartModal.classList.remove('show');
  
  // 5. CHUYỂN HƯỚNG MỞ APP ZALO
  var phone = '0971388340'; 
  var isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  
  if (isMobile) {
    window.location.href = 'zalo://conversation?phone=' + phone;
    setTimeout(function() {
      window.location.href = 'https://zalo.me/' + phone;
    }, 1500);
  } else {
    window.open('https://chat.zalo.me/?phone=' + phone, '_blank');
  }
}