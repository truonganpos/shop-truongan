// Module xử lý Popup Chào Mừng (Welcome / Quy định nhập hàng)

function initWelcomePopup() {
    const config = window.TAS_App.config.welcomePopup;
    
    // Chỉ hiện nếu tính năng đang bật VÀ khách chưa xem trong phiên này
    if (config && config.enable && !sessionStorage.getItem('tas_welcome_shown')) {
        document.getElementById('welcome-title').innerHTML = config.title;
        document.getElementById('welcome-content').innerHTML = config.content;
        
        let zaloBtn = document.getElementById('welcome-zalo-btn');
        if (zaloBtn) {
            zaloBtn.href = config.zaloLink;
            zaloBtn.innerHTML = config.zaloText;
        }

        // Delay 1.5s tạo hiệu ứng đệm sau khi load web
        setTimeout(() => {
            document.getElementById('welcome-modal').classList.add('show');
            sessionStorage.setItem('tas_welcome_shown', 'true');
        }, 1500);
    }
}

function closeWelcomePopup() {
    document.getElementById('welcome-modal').classList.remove('show');
}