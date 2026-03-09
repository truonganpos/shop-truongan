// Module xử lý chức năng "Về Chúng Tôi" (Giới thiệu)

window.TAS_App.state.aboutSlideIndex = 0;
window.TAS_App.state.aboutSlideInterval = null;

function renderAboutSection() {
  const state = window.TAS_App.state;
  const config = window.TAS_App.config;
  let html = '';
  let allSlides = [];

  config.aboutManualImages.forEach(src => {
    let finalSrc = src.includes('http') ? src : `https://drive.google.com/thumbnail?id=${src}&sz=w800`;
    allSlides.push({type: 'image', src: finalSrc});
  });

  state.aboutFilesData.forEach(f => {
    if(f.type === 'video') allSlides.push({type: 'video', src: `https://drive.google.com/file/d/${f.id}/preview`});
    else allSlides.push({type: 'image', src: `https://drive.google.com/thumbnail?id=${f.id}&sz=w800`});
  });

  if(allSlides.length) {
    html += `<div class="slider-wrapper" onmouseenter="stopAboutAutoPlay()" onmouseleave="startAboutAutoPlay()"><button class="slide-nav slide-prev" onclick="prevAboutSlide()">&#10094;</button><div class="about-slider" id="about-slider">`;
    allSlides.forEach(s => {
      if (s.type === 'video') html += `<div class="slide-item"><iframe src="${s.src}"></iframe></div>`;
      else html += `<div class="slide-item"><img src="${s.src}" /></div>`;
    });
    html += `</div><button class="slide-nav slide-next" onclick="nextAboutSlide()">&#10095;</button></div>`;
  }
  
  if (config.youtubeLink && config.youtubeLink.trim() !== "") {
    html += `<a href="${config.youtubeLink}" target="_blank" class="btn-yt" style="display:block; text-align:center; background:#ff0000; color:#fff; padding:10px; font-weight:bold; text-decoration:none; margin:15px 20px; border-radius:8px;">▶️ XEM VIDEO TRÊN YOUTUBE</a>`;
  }

  document.getElementById('about-slider-area').innerHTML = html;
}

function showAboutSlide(idx) {
  const state = window.TAS_App.state;
  const slides = document.querySelectorAll('#about-slider .slide-item'); 
  if (!slides.length) return;
  state.aboutSlideIndex = idx >= slides.length ? 0 : (idx < 0 ? slides.length - 1 : idx);
  document.getElementById('about-slider').scrollLeft = slides[state.aboutSlideIndex].offsetLeft;
}

function nextAboutSlide() { showAboutSlide(window.TAS_App.state.aboutSlideIndex + 1); } 
function prevAboutSlide() { showAboutSlide(window.TAS_App.state.aboutSlideIndex - 1); }
function startAboutAutoPlay() { 
    clearInterval(window.TAS_App.state.aboutSlideInterval); 
    window.TAS_App.state.aboutSlideInterval = setInterval(nextAboutSlide, 3000); 
}
function stopAboutAutoPlay() { clearInterval(window.TAS_App.state.aboutSlideInterval); }

function openAboutModal() { 
    document.getElementById('about-modal').classList.add('show'); 
    startAboutAutoPlay(); 
}
function closeAboutModal() { 
    document.getElementById('about-modal').classList.remove('show'); 
    stopAboutAutoPlay(); 
}