(() => {
  let toastTimer = 0;

  function focusStage3D(label = 'Projeto atualizado em 3D') {
    const anchor = document.getElementById('stageAnchor') || document.getElementById('stageCard');
    const stageCard = document.getElementById('stageCard');
    const stageToast = document.getElementById('stageToast');
    const topbar = document.getElementById('topbar');

    if (anchor) {
      const headerH = topbar ? topbar.getBoundingClientRect().height : 64;
      const targetY = Math.max(0, window.scrollY + anchor.getBoundingClientRect().top - headerH - 12);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }

    if (stageCard) {
      stageCard.classList.remove('is-updated');
      void stageCard.offsetWidth;
      stageCard.classList.add('is-updated');
      setTimeout(() => stageCard.classList.remove('is-updated'), 1400);
    }

    if (stageToast) {
      stageToast.textContent = label;
      stageToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => stageToast.classList.remove('show'), 2400);
    }
  }

  window.zfFocusStage3D = focusStage3D;

  document.addEventListener('click', (e) => {
    const genBtn = e.target.closest('#generateFurnitureBtn');
    if (genBtn) {
      setTimeout(() => focusStage3D('Novo projeto gerado em 3D'), 90);
      return;
    }

    const surpriseBtn = e.target.closest('#surpriseFurnitureBtn');
    if (surpriseBtn) {
      setTimeout(() => focusStage3D('Sugestão do Rogério carregada'), 90);
      return;
    }

    const ideaChip = e.target.closest('.idea-chip');
    if (ideaChip) {
      setTimeout(() => focusStage3D(`${ideaChip.textContent.trim()} em 3D`), 90);
      return;
    }

    const workCard = e.target.closest('.work-card');
    if (workCard) {
      const title = workCard.querySelector('h3')?.textContent?.trim() || 'Projeto';
      setTimeout(() => focusStage3D(`${title} carregado em 3D`), 90);
      return;
    }

    const catCard = e.target.closest('#catalogGrid .cat-card, #catalogGrid button');
    if (catCard) {
      setTimeout(() => focusStage3D('Projeto do catálogo no palco 3D'), 100);
    }

    const rippleTarget = e.target.closest('.btn, .pill, .idea-chip, .cat-filter, .mode-tab, .step-chip');
    if (rippleTarget && !rippleTarget.disabled) {
      const rect = rippleTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.4;
      const wave = document.createElement('span');
      wave.className = 'btn-ripple';
      wave.style.width = wave.style.height = `${size}px`;
      wave.style.left = `${e.clientX - rect.left - size / 2}px`;
      wave.style.top = `${e.clientY - rect.top - size / 2}px`;
      rippleTarget.appendChild(wave);
      wave.addEventListener('animationend', () => wave.remove(), { once: true });
    }
  });

  const promptInput = document.getElementById('customPrompt');
  if (promptInput) {
    promptInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        document.getElementById('generateFurnitureBtn')?.click();
      }
    });
  }

  ['dimWidth', 'dimHeight', 'dimDepth'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('generateFurnitureBtn')?.click();
      }
    });
  });

  // Animações GSAP ScrollTrigger (quando carregado)
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    gsap.from('.hero-copy > *', {
      y: 26,
      opacity: 0,
      duration: 0.8,
      stagger: 0.1,
      ease: 'power3.out'
    });

    gsap.utils.toArray('.feature, .step, .work-card, .about-rogerio-card').forEach((el) => {
      gsap.from(el, {
        y: 28,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true
        }
      });
    });
  }
})();
