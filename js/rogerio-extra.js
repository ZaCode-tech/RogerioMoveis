/* ===== Rogério Móveis Planejados — loader de serra no tronco + vídeo de fundo ===== */
(function () {
  'use strict';

  /* ---------- 1. TELA DE CARREGAMENTO: tronco como barra + serra passando nele ---------- */
  var FRAMES = 5;
  var LIMITES = [0, 18, 42, 66, 86]; // % em que cada fase do corte do tronco aparece
  var pre = document.getElementById('preloader');

  if (pre) {
    var logs = '';
    for (var i = 1; i <= FRAMES; i++) {
      logs += '<img class="lp-log' + (i === 1 ? ' on' : '') + '" src="img/tronco' + i + '.png" alt="" decoding="async">';
    }
    pre.innerHTML =
      '<div class="lp-wrap" role="status" aria-label="Carregando o site">' +
        '<p class="lp-title">Rogério Móveis Planejados</p>' +
        '<p class="lp-sub">Cortando a madeira no ponto certo</p>' +
        '<div class="lp-stage" id="lpStage" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
          '<img class="lp-log-base" src="img/tronco1.png" alt="" decoding="async">' +
          '<div class="lp-log-progress" id="lpLogProgress">' + logs + '</div>' +
          '<div class="lp-saw run" id="lpSaw">' +
            '<img src="img/serra.png" alt="">' +
          '</div>' +
        '</div>' +
        '<div class="lp-count"><span>Medindo e cortando</span><b id="lpNum">0%</b></div>' +
      '</div>';
  }

  window.runPreloader = function () {
    if (!pre) { if (window.triggerHeroAnimations) triggerHeroAnimations(); return; }

    var stage = document.getElementById('lpStage');
    var logProgress = document.getElementById('lpLogProgress');
    var frames = stage.querySelectorAll('.lp-log');
    var saw = document.getElementById('lpSaw');
    var num = document.getElementById('lpNum');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var estado = { v: 0 };
    var faseAtual = 0;
    var carregou = document.readyState === 'complete';
    var inicio = performance.now();
    var MIN = reduce ? 700 : 2800;   // tempo mínimo da animação (ms)
    var MAX = 7000;                  // nunca prende o visitante além disso
    var poeira = null;

    window.addEventListener('load', function () { carregou = true; });

    function desenhar() {
      var v = Math.round(estado.v);
      num.textContent = v + '%';
      stage.setAttribute('aria-valuenow', String(v));

      // O tronco preenche o corte da esquerda para a direita conforme a porcentagem
      var cortePct = 6 + (estado.v / 100) * 88;
      logProgress.style.clipPath = 'inset(0 ' + (100 - cortePct).toFixed(2) + '% 0 0)';

      // A lâmina da serra acompanha exatamente a linha de corte dentro do tronco
      saw.style.left = (cortePct - 41).toFixed(2) + '%';

      var fase = 0;
      for (var k = 0; k < LIMITES.length; k++) if (v >= LIMITES[k]) fase = k;
      if (fase !== faseAtual) {
        frames[faseAtual].classList.remove('on');
        frames[fase].classList.add('on');
        faseAtual = fase;
      }
      stage.classList.toggle('cutting', v > LIMITES[1] && v < 100);
    }

    function soltarSerragem() {
      var r = saw.getBoundingClientRect();
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      for (var n = 0; n < 3; n++) {
        var p = document.createElement('span');
        p.className = 'lp-dust';
        p.style.background = isDark ? '#e6d5be' : '#6e4726';
        // Sai da ponta da lâmina onde está cortando o tronco
        p.style.left = (r.left + r.width * (0.78 + Math.random() * 0.16)) + 'px';
        p.style.top = (r.top + r.height * (0.48 + Math.random() * 0.12)) + 'px';
        pre.appendChild(p);
        gsap.to(p, {
          x: 20 + Math.random() * 42, y: -24 - Math.random() * 36, opacity: 0, scale: .4,
          duration: .55 + Math.random() * .3, ease: 'power1.out',
          onComplete: function () { this.targets()[0].remove(); }
        });
      }
    }
    if (!reduce) poeira = setInterval(soltarSerragem, 90);

    function sair() {
      clearInterval(poeira);
      gsap.to(pre, {
        yPercent: -100, duration: .7, ease: 'power4.inOut',
        onComplete: function () {
          pre.style.display = 'none';
          if (window.triggerHeroAnimations) triggerHeroAnimations();
        }
      });
    }

    function finalizar() {
      gsap.to(estado, { v: 100, duration: .6, ease: 'power2.out', onUpdate: desenhar, onComplete: function () { setTimeout(sair, 250); } });
    }

    function esperarSite() {
      if (carregou || performance.now() - inicio > MAX) finalizar();
      else setTimeout(esperarSite, 120);
    }

    // sobe até 92% no tempo mínimo e só chega a 100% quando o site terminou de carregar
    gsap.to(estado, { v: 92, duration: MIN / 1000, ease: 'power1.inOut', onUpdate: desenhar, onComplete: esperarSite });
  };

  /* ---------- 2. VÍDEO DE FUNDO NO HERO ---------- */
  var hero = document.getElementById('inicio');
  var economiaDeDados = navigator.connection && navigator.connection.saveData;
  var semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (hero && !economiaDeDados && !semMovimento) {
    var video = document.createElement('video');
    video.className = 'hero-video';
    video.muted = true; video.loop = true; video.autoplay = true; video.playsInline = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    video.setAttribute('aria-hidden', 'true');
    video.innerHTML =
      '<source src="video/hero.webm" type="video/webm">' +
      '<source src="video/hero.mp4" type="video/mp4">';

    var sombra = document.createElement('div');
    sombra.className = 'hero-video-shade';

    video.addEventListener('playing', function () {
      video.classList.add('ready');
      hero.classList.add('has-video');
    });
    // sem arquivo de vídeo: o hero continua com o fundo atual, sem quebrar
    hero.insertBefore(sombra, hero.firstChild);
    hero.insertBefore(video, hero.firstChild);
    var p = video.play(); if (p && p.catch) p.catch(function () {});

    // pausa o vídeo quando o hero sai da tela (economiza bateria no celular)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { var q = video.play(); if (q && q.catch) q.catch(function () {}); }
          else video.pause();
        });
      }, { threshold: 0.05 }).observe(hero);
    }
  }
})();
