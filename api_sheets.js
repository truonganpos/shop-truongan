// Chịu trách nhiệm gọi API lên Google Apps Script
function initData() {
      // Gửi yêu cầu tải dữ liệu qua POST kèm theo Mật khẩu bảo mật
      const payload = { 
          action: 'get_data', 
          api_key: 'TAS_SECURE_2026' 
      };

      fetch(window.TAS_App.config.gasUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
      })
      .then(res => res.json())
      .then(data => {
        if(data.error) { 
            document.getElementById('drive-gallery').innerHTML = `<div class="loading-spinner" style="color:red;">${data.error}</div>`; 
            return; 
        }
        window.TAS_App.state.foldersData = data.products || []; 
        window.TAS_App.state.aboutFilesData = data.about || [];
        setupUI(); 
      })
      .catch(err => { 
          document.getElementById('drive-gallery').innerHTML = `<div class="loading-spinner" style="color:red;">Lỗi kết nối máy chủ. Vui lòng tải lại trang.</div>`; 
      });
    }

function forceReloadWeb() {
  document.getElementById('drive-gallery').innerHTML = '<div class="loading-spinner">Đang tải dữ liệu mới...</div>';
  initData();
}

document.addEventListener('DOMContentLoaded', () => { 
  initData(); 
});