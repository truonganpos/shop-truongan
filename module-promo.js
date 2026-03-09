// Module xử lý Popup Welcome / Quảng cáo Sản phẩm hot

window.TAS_App.state.promoSlideIndex = 0;
window.TAS_App.state.promoSlideInterval = null;

function initPromoPopup() {
    const config = window.TAS_App.config;
    // Kiểm tra xem khách đã xem popup trong phiên (session) này chưa
    if (!sessionStorage.getItem('tas_promo_shown')) {
        if (config.promoImages && config.promoImages.length > 0) {
            renderPromoSection();
            // Delay 1.5s để web tải xong các phần tử rồi mới bật Popup
            setTimeout(openPromoModal, 1500);
        }
    }
}

function renderPromoSection() {
    const config = window.TAS_App.config;
    let html = `<div class="slider-wrapper" style="height: auto; aspect-ratio: 1/1;" onmouseenter="stopPromoAutoPlay()" onmouseleave="startPromoAutoPlay()"><button class="slide-nav slide-prev" onclick="prevPromoSlide()">&#10094;</button><div class="about-slider" id="promo-slider">`;
    
    config.promoImages.forEach(src => {
        let finalSrc = src.includes('http') ? src : `https://drive.google.com/thumbnail?id=${src}&sz=w800`;
        html += `<div class="slide-item"><img src="${finalSrc}" style="width: 100%; height: 100%; object-fit: cover;" /></div>`;
    });
    
    html += `</div><button class="slide-nav slide-next" onclick="nextPromoSlide()">&#10095;</button></div>`;
    document.getElementById('promo-slider-area').innerHTML = html;
}

function showPromoSlide(idx) {
  const state = window.TAS_App.state;
  const slides = document.querySelectorAll('#promo-slider .slide-item'); 
  if (!slides.length) return;
  state.promoSlideIndex = idx >= slides.length ? 0 : (idx < 0 ? slides.length - 1 : idx);
  document.getElementById('promo-slider').scrollLeft = slides[state.promoSlideIndex].offsetLeft;
}

function nextPromoSlide() { showPromoSlide(window.TAS_App.state.promoSlideIndex + 1); } 
function prevPromoSlide() { showPromoSlide(window.TAS_App.state.promoSlideIndex - 1); }
function startPromoAutoPlay() { 
    clearInterval(window.TAS_App.state.promoSlideInterval); 
    window.TAS_App.state.promoSlideInterval = setInterval(nextPromoSlide, 3500); 
}
function stopPromoAutoPlay() { clearInterval(window.TAS_App.state.promoSlideInterval); }

function openPromoModal() { 
    document.getElementById('promo-modal').classList.add('show'); 
    sessionStorage.setItem('tas_promo_shown', 'true'); // Đánh dấu đã xem
    startPromoAutoPlay(); 
}
function closePromoModal() { 
    document.getElementById('promo-modal').classList.remove('show'); 
    stopPromoAutoPlay(); 
}