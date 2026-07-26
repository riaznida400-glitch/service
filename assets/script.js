  // ---- reveal on scroll ----
  const revealEls = document.querySelectorAll('.reveal');
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, {threshold:0.15});
  revealEls.forEach(el=>io.observe(el));

  // ---- count up numbers ----
  function animateCount(el){
    const target = parseFloat(el.dataset.count);
    const isDecimal = target % 1 !== 0;
    const dur = 1200;
    const start = performance.now();
    function tick(now){
      const p = Math.min((now-start)/dur, 1);
      const eased = 1 - Math.pow(1-p, 3);
      const val = target*eased;
      el.textContent = isDecimal ? val.toFixed(1) : Math.round(val).toLocaleString();
      if(p<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const countEls = document.querySelectorAll('[data-count]');
  const countIo = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        animateCount(e.target);
        countIo.unobserve(e.target);
      }
    });
  }, {threshold:0.4});
  countEls.forEach(el=>countIo.observe(el));

  // ---- bar fills ----
  const barEls = document.querySelectorAll('.dash-bar-fill');
  const barIo = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        e.target.style.width = e.target.dataset.fill + '%';
        barIo.unobserve(e.target);
      }
    });
  }, {threshold:0.4});
  barEls.forEach(el=>barIo.observe(el));

  // ---- dashboard tab data + chart ----
  const dashData = {
    leads:   {big:248, label:'New leads, last 30 days', change:'&#9650; 18% vs last month', points:[40,70,55,90,75,110,95,130,115,150,135,160]},
    revenue: {big:41250, label:'Revenue tracked, last 30 days', change:'&#9650; 24% vs last month', points:[30,45,42,68,60,95,88,120,105,140,128,155]},
    traffic: {big:12480, label:'Site visits, last 30 days', change:'&#9650; 31% vs last month', points:[50,60,58,80,70,100,92,118,108,135,120,148]}
  };

  function buildPath(points, w, h){
    const step = w/(points.length-1);
    const max = Math.max(...points);
    const min = Math.min(...points);
    const range = (max-min) || 1;
    const coords = points.map((p,i)=>{
      const x = i*step;
      const y = h - ((p-min)/range)*h*0.85 - 8;
      return [x,y];
    });
    let d = `M${coords[0][0]},${coords[0][1]}`;
    coords.slice(1).forEach(c=>{ d += ` L${c[0]},${c[1]}`; });
    let area = d + ` L${w},${h} L0,${h} Z`;
    return {line:d, area:area};
  }

  function renderDash(key){
    const d = dashData[key];
    const {line, area} = buildPath(d.points, 560, 160);
    const bigNum = document.getElementById('dashBigNum');
    document.getElementById('dashBigLabel').textContent = d.label;
    document.getElementById('dashBadge').innerHTML = d.change;
    document.getElementById('dashPath').setAttribute('d', line);
    document.getElementById('dashArea').setAttribute('d', area);

    // count up big number
    const start = 0, target = d.big, dur = 1000, t0 = performance.now();
    function tick(now){
      const p = Math.min((now-t0)/dur,1);
      const eased = 1 - Math.pow(1-p,3);
      bigNum.textContent = Math.round(target*eased).toLocaleString();
      if(p<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    // animate line draw
    const path = document.getElementById('dashPath');
    try{
      const len = path.getTotalLength();
      path.style.transition = 'none';
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1)';
      path.style.strokeDashoffset = 0;
    }catch(err){
      // Some in-app browsers throw InvalidStateError if the path isn't
      // fully laid out yet. The line still shows, just without the
      // draw-in animation.
      path.style.strokeDasharray = 'none';
    }
  }

  document.querySelectorAll('.dash-tab').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('.dash-tab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      renderDash(btn.dataset.tab);
    });
  });

  // render once visible
  const dashSection = document.getElementById('results');
  const dashIo = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        renderDash('leads');
        dashIo.unobserve(e.target);
      }
    });
  }, {threshold:0.2});
  if(dashSection) dashIo.observe(dashSection);

  // ---- hero device slideshow ----
  const slides = document.querySelectorAll('.slide');
  const sdots = document.querySelectorAll('.sdot');
  let slideIndex = 0;
  let autoplayTimer;

  function drawSlideLine(slideEl){
    const path = slideEl.querySelector('.slide-line');
    if(!path) return;
    try{
      const len = path.getTotalLength();
      path.style.transition = 'none';
      path.style.strokeDasharray = len;
      path.style.strokeDashoffset = len;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset 1s cubic-bezier(.2,.8,.2,1)';
      path.style.strokeDashoffset = 0;
    }catch(err){
      // Some in-app browsers throw InvalidStateError if the path isn't
      // fully laid out yet. The line still shows, just without the
      // draw-in animation.
      path.style.strokeDasharray = 'none';
    }
  }

  function showSlide(i){
    slides.forEach((s, idx)=> s.classList.toggle('active', idx===i));
    sdots.forEach((d, idx)=> d.classList.toggle('active', idx===i));
    slideIndex = i;
    drawSlideLine(slides[i]);
  }

  function resetAutoplay(){
    clearInterval(autoplayTimer);
    autoplayTimer = setInterval(()=> showSlide((slideIndex+1) % slides.length), 4200);
  }

  if(slides.length){
    sdots.forEach(dot=>{
      dot.addEventListener('click', ()=>{
        showSlide(parseInt(dot.dataset.i, 10));
        resetAutoplay();
      });
    });
    window.addEventListener('load', ()=>{
      drawSlideLine(slides[0]);
      resetAutoplay();
    });
  }

  // ---- 3D tilt on the hero device and dashboard card (pointer devices only) ----
  function attachTilt(el, max){
    el.addEventListener('mousemove', (e)=>{
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `rotateX(${(-py*max).toFixed(2)}deg) rotateY(${(px*max).toFixed(2)}deg)`;
    });
    el.addEventListener('mouseleave', ()=>{
      el.style.transform = 'rotateX(6deg) rotateY(-10deg)';
    });
  }
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if(!prefersReducedMotion && finePointer){
    const deviceTilt = document.getElementById('deviceTilt');
    if(deviceTilt) attachTilt(deviceTilt, 12);
    document.querySelectorAll('.dash').forEach(el=>{
      el.addEventListener('mousemove', (e)=>{
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `rotateX(${(-py*3).toFixed(2)}deg) rotateY(${(px*3).toFixed(2)}deg)`;
      });
      el.addEventListener('mouseleave', ()=>{ el.style.transform = 'rotateX(0deg) rotateY(0deg)'; });
    });
  }


  // ---- mobile menu ----
  const burgerBtn = document.getElementById('burgerBtn');
  const closeMenuBtn = document.getElementById('closeMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  burgerBtn.addEventListener('click', ()=> mobileMenu.classList.add('open'));
  closeMenuBtn.addEventListener('click', ()=> mobileMenu.classList.remove('open'));
  mobileMenu.querySelectorAll('a').forEach(a=> a.addEventListener('click', ()=> mobileMenu.classList.remove('open')));

  // ---- contact form ----
  const leadForm = document.getElementById('leadForm');
  if(leadForm) leadForm.addEventListener('submit', function(e){
    e.preventDefault();
    const name = document.getElementById('fName').value;
    const email = document.getElementById('fEmail').value;
    const biz = document.getElementById('fBusiness').value;
    const service = document.getElementById('fService').value;
    const msg = document.getElementById('fMessage').value;
    const body = `Name: ${name}%0AEmail: ${email}%0ABusiness: ${biz}%0AInterested in: ${service}%0A%0AMessage:%0A${msg}`;
    window.location.href = `mailto:Hello@Growthifysolutions.com?subject=New enquiry from ${encodeURIComponent(name||'website')}&body=${body}`;
    document.getElementById('formSuccess').classList.add('show');
  });



  // ---- Services mega-menu (click-to-toggle, works on desktop & touch) ----
  const servicesDrop = document.getElementById('servicesDrop');
  const servicesDropBtn = document.getElementById('servicesDropBtn');
  if(servicesDrop && servicesDropBtn){
    servicesDropBtn.addEventListener('click', (e)=>{
      e.stopPropagation();
      const isOpen = servicesDrop.classList.toggle('open');
      servicesDropBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    document.addEventListener('click', (e)=>{
      if(!servicesDrop.contains(e.target)){
        servicesDrop.classList.remove('open');
        servicesDropBtn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', (e)=>{
      if(e.key === 'Escape'){
        servicesDrop.classList.remove('open');
        servicesDropBtn.setAttribute('aria-expanded', 'false');
      }
    });
    // let clicks on the actual service links navigate normally, just close the menu state first
    servicesDrop.querySelectorAll('.mega-panel a').forEach(a=>{
      a.addEventListener('click', ()=>{
        servicesDrop.classList.remove('open');
      });
    });
  }
