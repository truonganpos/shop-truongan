// ============================================================================
// ⚙️ CẤU HÌNH HỆ THỐNG TÀI KHOẢN & THANH TOÁN (ADMIN TÙY CHỈNH)
// ============================================================================
const CONFIG_AUTH = {
    bankId: 'TPB',               
    accNo: '21121994567',        
    accName: 'NGUYEN VAN TRUONG',
    qrTemplate: 'compact2',      
    zaloAdmin: '0971388340'      
};

window.tasAuthViewState = 'login'; 
window.tasForgotData = { phone: '', email: '' };

// ----------------------------------------------------------------------------
// TÍNH NĂNG TOAST MESSAGE
// ----------------------------------------------------------------------------
function showToast(msg, type = 'success') {
    let container = document.getElementById('tas-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'tas-toast-container';
        container.style.cssText = 'position:fixed; top:20px; right:20px; z-index:99999; display:flex; flex-direction:column; gap:10px; pointer-events:none;';
        document.body.appendChild(container);
    }
    let toast = document.createElement('div');
    toast.style.cssText = `background:${type === 'success' ? '#4caf50' : '#f44336'}; color:#fff; padding:12px 20px; border-radius:8px; box-shadow:0 4px 12px rgba(0,0,0,0.15); font-size:13px; font-weight:bold; opacity:0; transform:translateY(-20px); transition:all 0.3s ease; max-width: 300px; line-height: 1.4;`;
    toast.innerText = msg;
    container.appendChild(toast);
    
    setTimeout(() => { toast.style.opacity = '1'; toast.style.transform = 'translateY(0)'; }, 10);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateY(-20px)'; setTimeout(() => toast.remove(), 300); }, 3000);
}

// ----------------------------------------------------------------------------
// 1. KHỞI TẠO & GIAO TIẾP API
// ----------------------------------------------------------------------------
function initAuth() { 
    let userStr = localStorage.getItem('tas_user');
    if (!userStr) {
        if (!sessionStorage.getItem('tas_session_active')) {
            localStorage.removeItem('ta_cusName'); localStorage.removeItem('ta_cusPhone'); localStorage.removeItem('ta_cusAddress');
            sessionStorage.setItem('tas_session_active', '1');
        }
    }
    updateAuthUI(); 
    if (userStr) syncOrdersDelta(); 
}

function openAuthModal() { 
    if(!localStorage.getItem('tas_user')) window.tasAuthViewState = 'login';
    document.getElementById('auth-modal').classList.add('show'); 
    renderAuthContent(); 
}
function closeAuthModal() { document.getElementById('auth-modal').classList.remove('show'); }

function updateAuthUI() {
    let userStr = localStorage.getItem('tas_user');
    let btn = document.getElementById('auth-btn'); 
    if (btn) {
        btn.innerHTML = userStr ? ('👤 ' + (JSON.parse(userStr).name ? JSON.parse(userStr).name.split(' ')[0] : 'Tài khoản')) : '👤 Đăng nhập';
    }
}

function syncCartCustomerData() {
    let userStr = localStorage.getItem('tas_user');
    if (userStr) {
        let u = JSON.parse(userStr);
        localStorage.setItem('ta_cusName', u.name || ''); localStorage.setItem('ta_cusPhone', u.phone || ''); localStorage.setItem('ta_cusAddress', u.address || '');
    }
}

function syncOrdersDelta() {
    let userStr = localStorage.getItem('tas_user');
    if(!userStr) return; let user = JSON.parse(userStr);
    if(!user.token) { handleLogout(); return; }

    let lastSync = localStorage.getItem('tas_lastsync_' + user.phone) || 0;
    fetch(window.TAS_App.config.gasUrl, { method: 'POST', body: JSON.stringify({ action: 'get_orders', api_key: 'TAS_SECURE_2026', phone: user.phone, token: user.token, last_sync: lastSync }) })
    .then(res => res.json()).then(resData => {
        if(resData.status === 'success' && resData.data.length > 0) {
            let rawOrders = localStorage.getItem('tas_orders_' + user.phone) ? JSON.parse(localStorage.getItem('tas_orders_' + user.phone)) : [];
            let orders = rawOrders.filter(o => o && o.orderId && o.orderId !== 'undefined' && o.orderId.includes('DH_'));
            let maxTime = parseFloat(lastSync);

            resData.data.forEach(newO => {
                let idx = orders.findIndex(o => o.orderId === newO.orderId);
                if(idx > -1) orders[idx] = newO; else orders.push(newO);
                if(newO.lastUpdate > maxTime) maxTime = newO.lastUpdate;
            });
            localStorage.setItem('tas_orders_' + user.phone, JSON.stringify(orders));
            localStorage.setItem('tas_lastsync_' + user.phone, maxTime);
            if(document.getElementById('auth-modal').classList.contains('show')) renderAuthContent();
        } else if (resData.status === 'error' && resData.msg.includes('Phiên đăng nhập')) {
            showToast("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại!", "error");
            handleLogout();
        }
    }).catch(e=>{});
}

// ----------------------------------------------------------------------------
// 2. RENDER GIAO DIỆN (UI)
// ----------------------------------------------------------------------------
function switchAuthView(view) { window.tasAuthViewState = view; renderAuthContent(); }

function renderAuthContent() {
    let userStr = localStorage.getItem('tas_user');
    let content = document.getElementById('auth-content');
    if(!content) return;

    if (!userStr) {
        if (window.tasAuthViewState === 'login') {
            content.innerHTML = `
                <div style="text-align:center;">
                    <h4 style="margin-top:0; color:#0068ff;">Dành Cho Khách Sỉ</h4>
                    <p style="font-size:12px; color:#666; margin-bottom:15px;">Vui lòng Đăng nhập để xem Công nợ & Mã QR.</p>
                    <input type="tel" id="authPhone" class="form-input" placeholder="Số điện thoại..." style="font-weight:bold;">
                    <input type="password" id="authPass" class="form-input" placeholder="Mật khẩu...">
                    <div style="text-align:right; margin-bottom:15px;">
                        <span onclick="switchAuthView('forgot_req')" style="font-size:12px; color:#e91e63; cursor:pointer; font-weight:bold; text-decoration:underline;">Quên mật khẩu?</span>
                    </div>
                    <button class="btn-full" onclick="submitAuth('login')" style="background:#0068ff; margin-bottom:10px;">🔑 ĐĂNG NHẬP</button>
                    <button class="btn-full" onclick="switchAuthView('register')" style="background:#fff; color:#0068ff; border:1px solid #0068ff;">ĐĂNG KÝ TÀI KHOẢN MỚI</button>
                </div>
            `;
        } 
        else if (window.tasAuthViewState === 'register') {
            content.innerHTML = `
                <div style="text-align:center;">
                    <h4 style="margin-top:0; color:#0068ff;">Tạo Tài Khoản Sỉ</h4>
                    <input type="tel" id="regPhone" class="form-input" placeholder="Số điện thoại (*Bắt buộc)...">
                    <input type="password" id="regPass" class="form-input" placeholder="Tạo Mật khẩu (> 6 ký tự)...">
                    <input type="text" id="regName" class="form-input" placeholder="Họ và tên (*Bắt buộc)...">
                    <input type="email" id="regEmail" class="form-input" placeholder="Email (Cần để lấy lại mật khẩu)...">
                    <input type="text" id="regFB" class="form-input" placeholder="Link Facebook (Tùy chọn)...">
                    <input type="text" id="regAddress" class="form-input" placeholder="Địa chỉ nhận hàng (Tùy chọn)...">
                    <button class="btn-full" onclick="submitAuth('register')" style="background:#28a745; margin-bottom:10px; margin-top:5px;">📝 HOÀN TẤT ĐĂNG KÝ</button>
                    <span onclick="switchAuthView('login')" style="font-size:12px; color:#888; cursor:pointer;">&larr; Quay lại Đăng nhập</span>
                </div>
            `;
        }
        else if (window.tasAuthViewState === 'forgot_req') {
            content.innerHTML = `
                <div style="text-align:center;">
                    <h4 style="margin-top:0; color:#e91e63;">Khôi Phục Mật Khẩu</h4>
                    <p style="font-size:12px; color:#666; margin-bottom:15px;">Chọn nhận OTP qua Email hoặc nhắn trực tiếp cho Shop.</p>
                    <input type="tel" id="fgPhone" class="form-input" placeholder="Số điện thoại đã đăng ký (*Bắt buộc)...">
                    <input type="email" id="fgEmail" class="form-input" placeholder="Email (Nếu muốn nhận mã OTP tự động)...">
                    <div style="display:flex; gap:10px; margin-bottom:10px;">
                        <button class="btn-half" onclick="submitForgotReq()" style="background:#e91e63; font-size:11px;">GỬI OTP QUA EMAIL</button>
                        <button class="btn-half" onclick="submitForgotZalo()" style="background:#0068ff; font-size:11px;">NHẮN ZALO CHO SHOP</button>
                    </div>
                    <span onclick="switchAuthView('login')" style="font-size:12px; color:#888; cursor:pointer;">&larr; Quay lại Đăng nhập</span>
                </div>
            `;
        }
        else if (window.tasAuthViewState === 'forgot_verify') {
            content.innerHTML = `
                <div style="text-align:center;">
                    <h4 style="margin-top:0; color:#e91e63;">Nhập Mã Xác Thực</h4>
                    <p style="font-size:12px; color:#666; margin-bottom:15px;">Kiểm tra hộp thư <b>${window.tasForgotData.email}</b> và nhập mã 6 số.</p>
                    <input type="text" id="fgOtp" class="form-input" placeholder="Nhập mã OTP 6 số..." style="text-align:center; font-size:18px; letter-spacing:4px; font-weight:bold; color:#0068ff;">
                    <input type="password" id="fgNewPass" class="form-input" placeholder="Tạo mật khẩu mới (> 6 ký tự)...">
                    <button class="btn-full" onclick="submitResetPass()" style="background:#28a745; margin-bottom:10px;">💾 ĐỔI MẬT KHẨU</button>
                    <span onclick="switchAuthView('forgot_req')" style="font-size:12px; color:#888; cursor:pointer;">&larr; Đổi Email/SĐT khác</span>
                </div>
            `;
        }
    } 
    // --- NẾU ĐÃ ĐĂNG NHẬP ---
    else {
        let user = JSON.parse(userStr);
        let rawOrders = localStorage.getItem('tas_orders_' + user.phone) ? JSON.parse(localStorage.getItem('tas_orders_' + user.phone)) : [];
        let orders = rawOrders.filter(o => o && o.orderId && o.orderId !== 'undefined' && o.orderId.includes('DH_'));

        let totalDebt = orders.reduce((sum, o) => sum + extractNum(o.debt), 0);

        let dashboardHtml = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
                <div style="background: #f0f7ff; padding: 10px; border-radius: 8px; text-align: center; border: 1px solid #cce4ff;">
                    <div style="font-size: 11px; color: #555; text-transform: uppercase; font-weight: bold;">Tổng đơn hàng</div>
                    <div style="font-size: 16px; font-weight: 900; color: #0068ff;">${orders.length}</div>
                </div>
                <div style="background: #fff1f0; padding: 10px; border-radius: 8px; text-align: center; border: 1px solid #ffa39e;">
                    <div style="font-size: 11px; color: #555; text-transform: uppercase; font-weight: bold;">Tổng công nợ</div>
                    <div style="font-size: 16px; font-weight: 900; color: #cf1322;">${totalDebt.toLocaleString('vi-VN')}đ</div>
                </div>
            </div>
        `;

        let orderHtml = orders.length === 0 ? '<p style="text-align:center; font-size:12px; color:#888;">Bạn chưa có đơn hàng nào.</p>' : '';
        
        [...orders].sort((a,b)=> b.lastUpdate - a.lastUpdate).forEach((o) => {
            let statusColor = o.status === 'Đã hủy' ? '#ff4d4f' : (o.status === 'Đã hoàn thành' ? '#52c41a' : '#fa8c16');
            let statusBg = o.status === 'Đã hủy' ? '#fff1f0' : (o.status === 'Đã hoàn thành' ? '#f6ffed' : '#fff7e6');
            let orderDebt = extractNum(o.debt);
            
            let paymentBtn = orderDebt > 0 
                ? `<button onclick="openPaymentModal('${o.orderId}', ${orderDebt})" style="flex:1; padding:6px 4px; border:none; background:#28a745; color:#fff; border-radius:6px; cursor:pointer; font-weight:bold; font-size:11px; margin-top:5px;">💳 T.Toán: ${orderDebt.toLocaleString('vi-VN')}đ</button>` 
                : `<button disabled style="flex:1; padding:6px 4px; border:1px solid #ddd; background:#f9f9f9; color:#888; border-radius:6px; font-weight:bold; font-size:11px; margin-top:5px;">✅ Đã thanh toán</button>`;

            orderHtml += `
                <div style="border:1px solid #eef2f5; border-radius:10px; margin-bottom:10px; background:#fff; padding:12px; display:flex; flex-direction:column; gap:6px; box-shadow: 0 2px 5px rgba(0,0,0,0.02);">
                    <div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-weight:800; color:#333; font-size:13px;">${o.orderId}</span><span style="font-size:10px; background:${statusBg}; color:${statusColor}; padding:3px 6px; border-radius:10px; font-weight:bold; border: 1px solid ${statusColor}40;">${o.status || 'Chờ xử lý'}</span></div>
                    <div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-size:11px; color:#888;">${o.date || ''}</span><span style="font-size:14px; color:#ff0000; font-weight:900;">${o.finalTotal || o.total || '0đ'}</span></div>
                    <div style="display:flex; gap:8px; margin-top:4px;">
                        <button onclick="openOrderDetail('${o.orderId}')" style="flex:1; padding:6px 4px; border:1px solid #0068ff; background:#f0f7ff; color:#0068ff; border-radius:6px; cursor:pointer; font-weight:bold; font-size:11px; margin-top:5px;">👀 Chi tiết</button>
                        ${paymentBtn}
                    </div>
                </div>
            `;
        });

        content.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:15px; padding-bottom:15px; border-bottom:1px solid #eee;">
                <div><h3 style="margin:0 0 5px 0; color:#333; font-size:15px;">Xin chào, ${user.name}!</h3><div style="font-size:12px; color:#666;">SĐT: ${user.phone}</div></div>
                <div style="display:flex; gap:6px;">
                    <button onclick="openProfileModal()" style="padding:6px 10px; border:1px solid #ddd; border-radius:6px; background:#fff; cursor:pointer; font-size:12px;" title="Cài đặt">⚙️ Cập nhật</button>
                    <button onclick="handleLogout()" style="padding:6px 10px; border:1px solid #ff4d4f; border-radius:6px; background:#fff1f0; color:#ff4d4f; font-weight:bold; cursor:pointer; font-size:12px;">Thoát</button>
                </div>
            </div>
            ${dashboardHtml}
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;"><h4 style="margin:0; color:#0068ff; font-size:14px;">📦 Đơn hàng của bạn</h4><button onclick="syncOrdersDelta()" style="border:none; background:none; color:#0068ff; cursor:pointer; font-size:12px; font-weight:bold;">🔄 Làm mới</button></div>
            <div style="max-height: 350px; overflow-y: auto; background:#fafafa; padding:10px; border-radius:8px;">${orderHtml}</div>
        `;
    }
}

// ----------------------------------------------------------------------------
// 3. LUỒNG XỬ LÝ NÚT BẤM (API CALLS)
// ----------------------------------------------------------------------------
function submitAuth(type) {
    let payload = {};
    if(type === 'login') {
        let phone = document.getElementById('authPhone').value.trim();
        let pass = document.getElementById('authPass').value.trim();
        if(!phone || !pass) return showToast("Vui lòng nhập SĐT và Mật khẩu!", "error");
        payload = { action: 'login_user', phone: phone, pass: pass };
    } 
    else if(type === 'register') {
        let phone = document.getElementById('regPhone').value.trim();
        let pass = document.getElementById('regPass').value.trim();
        let name = document.getElementById('regName').value.trim();
        if(!phone || !pass || !name) return showToast("Vui lòng nhập đủ Họ tên, SĐT và Mật khẩu!", "error");
        if(pass.length <= 6) return showToast("Mật khẩu phải dài hơn 6 ký tự!", "error");
        if(pass === phone) return showToast("Mật khẩu không được trùng với Số điện thoại!", "error");
        
        payload = { action: 'register_user', name: name, phone: phone, pass: pass, 
                    email: document.getElementById('regEmail').value.trim(),
                    address: document.getElementById('regAddress').value.trim(),
                    fb: document.getElementById('regFB').value.trim() };
    }

    document.getElementById('auth-content').innerHTML = '<div style="text-align:center; padding:30px; font-size:13px;">⏳ Đang kết nối máy chủ...</div>';
    
    fetch(window.TAS_App.config.gasUrl, { method: 'POST', body: JSON.stringify(payload) })
    .then(res => res.json()).then(resData => {
        if(resData.status === 'success') {
            if(type === 'login') {
                localStorage.setItem('tas_user', JSON.stringify(resData.data));
                showToast("Đăng nhập thành công!", "success");
            } else {
                showToast("Đăng ký thành công! Đã tự động đăng nhập.", "success");
                localStorage.setItem('tas_user', JSON.stringify({ name: payload.name, phone: payload.phone, address: payload.address, email: payload.email, fb: payload.fb, debt: 0, token: resData.token }));
            }
            syncCartCustomerData(); syncOrdersDelta(); updateAuthUI(); renderAuthContent();
        } else { showToast(resData.msg, "error"); renderAuthContent(); }
    }).catch(err => { showToast("Lỗi mạng, vui lòng thử lại.", "error"); renderAuthContent(); });
}

function submitForgotZalo() {
    let p = document.getElementById('fgPhone').value.trim();
    if(!p) return showToast("Vui lòng nhập SĐT trước khi nhắn Zalo!", "error");
    let msg = encodeURIComponent(`Chào shop, hãy cấp lại mật khẩu cho tài khoản có SĐT: ${p}`);
    window.open(`https://zalo.me/${CONFIG_AUTH.zaloAdmin}?text=${msg}`, '_blank');
}

function submitForgotReq() {
    let p = document.getElementById('fgPhone').value.trim();
    let e = document.getElementById('fgEmail').value.trim();
    if(!p || !e) return showToast("Vui lòng nhập đủ SĐT và Email để nhận OTP!", "error");
    
    let btn = document.querySelector('#auth-content .btn-half');
    btn.innerText = "⏳ Đang gửi..."; btn.disabled = true;

    fetch(window.TAS_App.config.gasUrl, { method: 'POST', body: JSON.stringify({ action:'request_otp', phone: p, email: e }) })
    .then(res=>res.json()).then(d => {
        if(d.status==='success') {
            window.tasForgotData = { phone: p, email: e };
            showToast("OTP đã được gửi tới Email của bạn!", "success");
            switchAuthView('forgot_verify');
        } else { showToast(d.msg, "error"); renderAuthContent(); }
    });
}

function submitResetPass() {
    let otp = document.getElementById('fgOtp').value.trim();
    let np = document.getElementById('fgNewPass').value.trim();
    if(!otp || !np) return showToast("Vui lòng nhập mã OTP và Mật khẩu mới!", "error");
    if(np.length <= 6) return showToast("Mật khẩu mới phải dài hơn 6 ký tự!", "error");
    if(np === window.tasForgotData.phone) return showToast("Mật khẩu không được trùng SĐT!", "error");
    
    let btn = document.querySelector('#auth-content .btn-full');
    btn.innerText = "⏳ Đang xác thực..."; btn.disabled = true;

    fetch(window.TAS_App.config.gasUrl, { method: 'POST', body: JSON.stringify({ action:'reset_password', phone: window.tasForgotData.phone, otp: otp, new_pass: np }) })
    .then(res=>res.json()).then(d => {
        if(d.status==='success') {
            showToast("Đổi mật khẩu thành công! Hãy đăng nhập lại.", "success");
            switchAuthView('login');
        } else { showToast(d.msg, "error"); renderAuthContent(); }
    });
}

// THUẬT TOÁN ĐÓNG GÓI LƯU NGẦM (OPTIMISTIC UI)
function submitUpdateProfile() {
    let uStr = localStorage.getItem('tas_user');
    if(!uStr) return; let u = JSON.parse(uStr);
    
    let old_pass = document.getElementById('updOldPass') ? document.getElementById('updOldPass').value.trim() : "";
    let new_pass = document.getElementById('updNewPass') ? document.getElementById('updNewPass').value.trim() : "";
    let email = document.getElementById('updEmail').value.trim();
    
    // Nếu có thay đổi Email hoặc Mật khẩu -> Đánh dấu là thay đổi bảo mật
    let isChangingSensitive = (new_pass !== "") || (email !== (u.email || ""));

    let payload = {
        action: 'update_profile', phone: u.phone, token: u.token,
        name: document.getElementById('updName').value.trim(), email: email,
        fb: document.getElementById('updFB').value.trim(), address: document.getElementById('updAddress').value.trim(),
        old_pass: old_pass,
        new_pass: new_pass
    };
    
    if(new_pass && new_pass.length <= 6) return showToast("Mật khẩu mới phải > 6 ký tự!", "error");
    if(new_pass && new_pass === u.phone) return showToast("Mật khẩu không được trùng SĐT!", "error");

    // TRƯỜNG HỢP 1: NẾU LÀ THAY ĐỔI BẢO MẬT -> BẮT BUỘC CHỜ SERVER TRẢ LỜI
    if (isChangingSensitive) {
        let btn = document.querySelector('#profile-modal .btn-full');
        let oldTxt = btn.innerText; btn.innerText = "⏳ Đang xác thực mật khẩu cũ...";
        
        fetch(window.TAS_App.config.gasUrl, { method: 'POST', body: JSON.stringify(payload) })
        .then(res=>res.json()).then(d => {
            if(d.status==='success') {
                u.name = payload.name; u.email = payload.email; u.fb = payload.fb; u.address = payload.address;
                if (d.token) u.token = d.token; 
                localStorage.setItem('tas_user', JSON.stringify(u));
                syncCartCustomerData(); updateAuthUI(); renderAuthContent(); 
                closeProfileModal(); showToast("Đã cập nhật thông tin bảo mật!", "success");
            } else { showToast(d.msg, "error"); if(d.msg.includes('Token')) handleLogout(); }
            btn.innerText = oldTxt;
        });
        return; 
    }

    // TRƯỜNG HỢP 2: NẾU CHỈ LÀ THAY ĐỔI THÔNG TIN CƠ BẢN -> ĐÓNG VÀ LƯU NGAY LẬP TỨC
    u.name = payload.name; u.email = payload.email; u.fb = payload.fb; u.address = payload.address;
    localStorage.setItem('tas_user', JSON.stringify(u));
    syncCartCustomerData(); updateAuthUI(); renderAuthContent(); 
    closeProfileModal(); 
    showToast("Đã lưu thông tin!", "success");

    // Lặng lẽ đẩy lệnh lên Google Sheet ở background
    fetch(window.TAS_App.config.gasUrl, { method: 'POST', body: JSON.stringify(payload) })
    .then(res=>res.json()).then(d => {
        if(d.status !== 'success' && d.msg && d.msg.includes('Token')) {
            showToast("Phiên đăng nhập hết hạn!", "error"); handleLogout();
        }
    }).catch(e => console.log("Lỗi đồng bộ ngầm"));
}

function handleLogout() { 
    localStorage.removeItem('tas_user'); 
    window.tasAuthViewState = 'login';
    updateAuthUI(); renderAuthContent(); 
    showToast("Đã đăng xuất khỏi tài khoản!", "success");
}

// ----------------------------------------------------------------------------
// 4. QUẢN LÝ POPUP VỆ TINH
// ----------------------------------------------------------------------------
window.togglePassFields = function() {
    document.getElementById('pass-fields-container').style.display = 'block';
    document.getElementById('toggle-pass-btn').style.display = 'none';
};

function openProfileModal() {
    let uStr = localStorage.getItem('tas_user');
    if(!uStr) return; let u = JSON.parse(uStr);
    
    document.getElementById('updName').value = u.name || '';
    document.getElementById('updEmail').value = u.email || '';
    document.getElementById('updFB').value = u.fb || '';
    document.getElementById('updAddress').value = u.address || '';
    
    let body = document.querySelector('#profile-modal .cart-body');
    if (!document.getElementById('updOldPass')) {
        let passHtml = `
            <div id="toggle-pass-btn" onclick="togglePassFields()" style="margin: 10px 0 15px; color: #e91e63; font-weight: bold; font-size: 13px; cursor: pointer; text-align: center; border: 1px dashed #e91e63; padding: 8px; border-radius: 6px;">🔑 Nhấn vào đây nếu muốn đổi Email / Mật khẩu</div>
            <div id="pass-fields-container" style="display:none; border: 1px solid #eee; padding: 10px; border-radius: 8px; margin-bottom: 15px; background: #fffafb;">
                <input class='form-input' id='updNewPass' placeholder='Mật khẩu mới (> 6 ký tự, bỏ trống nếu không đổi)...' type='password' style="margin-bottom:8px;"/>
                <input class='form-input' id='updOldPass' placeholder='Mật khẩu CŨ (Bắt buộc nếu có thay đổi thông tin ở trên)...' type='password' style="margin-bottom:0;"/>
            </div>
        `;
        body.querySelector('.btn-full').insertAdjacentHTML('beforebegin', passHtml);
    } else {
        document.getElementById('pass-fields-container').style.display = 'none';
        document.getElementById('toggle-pass-btn').style.display = 'block';
        document.getElementById('updNewPass').value = '';
        document.getElementById('updOldPass').value = '';
    }
    document.getElementById('profile-modal').classList.add('show');
}
function closeProfileModal() { let m = document.getElementById('profile-modal'); if(m) m.classList.remove('show'); }

function openPaymentModal(orderId, amount) {
    document.getElementById('pay-order-id').innerText = orderId;
    document.getElementById('pay-amount-text').innerText = amount.toLocaleString('vi-VN') + 'đ';
    let content = `Thanh toan ${orderId}`;
    let qrUrl = `https://img.vietqr.io/image/${CONFIG_AUTH.bankId}-${CONFIG_AUTH.accNo}-${CONFIG_AUTH.qrTemplate}.png?amount=${amount}&addInfo=${encodeURIComponent(content)}&accountName=${encodeURIComponent(CONFIG_AUTH.accName)}`;
    let qrImg = document.getElementById('qr-image');
    if(qrImg) { qrImg.src = qrUrl; document.getElementById('payment-qr-modal').classList.add('show'); }
}
function closePaymentModal() { let m = document.getElementById('payment-qr-modal'); if(m) m.classList.remove('show'); }

function openOrderDetail(orderId) {
    let userStr = localStorage.getItem('tas_user');
    if(!userStr) return; let user = JSON.parse(userStr);
    let ordersStr = localStorage.getItem('tas_orders_' + user.phone);
    if(!ordersStr) return;
    let orders = JSON.parse(ordersStr); let o = orders.find(x => x.orderId === orderId);
    if(!o) return;

    const setTxt = (id, text) => { let el = document.getElementById(id); if(el) el.innerText = text; };
    const setHtml = (id, html) => { let el = document.getElementById(id); if(el) el.innerHTML = html; };

    setTxt('od-code', 'Mã đơn: ' + o.orderId);
    setTxt('od-status', o.status || 'Chờ xử lý'); setTxt('od-date', o.date || '');
    setTxt('od-ship', (o.shipInfo && o.shipInfo.trim() !== '') ? o.shipInfo : 'Chưa có mã vận đơn');
    
    let itemsHtml = '';
    try {
        let items = typeof o.items === 'string' ? JSON.parse(o.items) : o.items;
        items.forEach(it => {
            let t = parseInt(it.thanhTien) || 0;
            itemsHtml += `<div style="display:flex; justify-content:space-between; padding:5px 0; border-bottom:1px dashed #eee; font-size:12px;">
                <div style="flex:1;"><b>${it.tenSP}</b><br><span style="color:#888; font-size:11px;">Mã: ${it.maSP}</span></div>
                <div style="width:30px; text-align:center;">x${it.soLuong}</div>
                <div style="width:70px; text-align:right; font-weight:bold;">${t.toLocaleString('vi-VN')}đ</div>
            </div>`;
        });
    } catch(e) { itemsHtml = "Dữ liệu sản phẩm cũ không đọc được."; }
    
    setHtml('od-items', itemsHtml);
    setTxt('od-total', o.total || '0đ');
    let ck = extractNum(o.ck); setTxt('od-ck', ck > 0 ? '- ' + ck.toLocaleString('vi-VN') + 'đ' : '0đ');
    let sFee = extractNum(o.shipFee); setTxt('od-shipfee', sFee > 0 ? '+ ' + sFee.toLocaleString('vi-VN') + 'đ' : '0đ');
    
    setTxt('od-final', o.finalTotal || '0đ');
    setTxt('od-paid', (extractNum(o.paid) || 0).toLocaleString('vi-VN') + 'đ');
    setTxt('od-debt', (extractNum(o.debt) || 0).toLocaleString('vi-VN') + 'đ');

    let modal = document.getElementById('order-detail-modal');
    if(modal) modal.classList.add('show');
}
function closeOrderDetail() { let modal = document.getElementById('order-detail-modal'); if(modal) modal.classList.remove('show'); }
function extractNum(val) { return parseInt(String(val).replace(/[^0-9]/g, '')) || 0; }

document.addEventListener('DOMContentLoaded', initAuth);