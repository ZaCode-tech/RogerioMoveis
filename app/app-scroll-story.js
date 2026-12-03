/**
 * app-scroll-story.js
 * Scrollytelling 3D (4 Atos) + Configurador Interativo para Rogério Móveis Planejados
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 1. Gerador Procedural de Textura de Carvalho Natural
function createOakTexture(baseHex = '#c5a27b', grainHex = '#8c6843') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Veios orgânicos de madeira
  for (let i = 0; i < 140; i++) {
    ctx.beginPath();
    ctx.strokeStyle = i % 3 === 0 ? grainHex : 'rgba(110, 78, 46, 0.28)';
    ctx.lineWidth = (i % 4 === 0) ? 2.2 : 1;
    let x = (i / 140) * 512;
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      const wave = Math.sin(y * 0.015 + i * 0.3) * 8;
      ctx.lineTo(x + wave, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

class RogerioScrollStory {
  constructor() {
    this.container = document.getElementById('canvasContainer');
    if (!this.container || typeof THREE === 'undefined') return;

    this.progress = prefersReducedMotion ? 1 : 0;
    this.doorsOpen = false;
    this.doorAngle = 0;
    this.manualExplode = 0;
    this.isBlueprint = false;
    this.modelVariant = 0;

    // Controle manual 360° no Ato 4
    this.isDragging = false;
    this.prevMouse = { x: 0, y: 0 };
    this.userRotY = 0;
    this.userRotX = 0.15;

    this.initScene();
    this.buildProceduralCabinet();
    this.buildSawdustParticles();
    this.bindUIControls();
    this.initScrollAnimations();
    this.animate();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0e0e0d, 0.045);

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    this.updateCameraFraming();

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.container.appendChild(this.renderer.domElement);

    // Iluminação Dramática de Estúdio
    const ambient = new THREE.AmbientLight(0xf3eee5, 0.55);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe8c8, 1.35);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc9a266, 0.75);
    rimLight.position.set(-6, 3, -5);
    this.scene.add(rimLight);

    window.addEventListener('resize', () => this.onResize());
  }

  updateCameraFraming() {
    const isMobile = window.innerWidth < 960;
    // Enquadramento ajustado para retrato mobile não cortar as bordas
    this.camera.position.set(isMobile ? 0 : 1.1, 1.35, isMobile ? 6.8 : 4.8);
    this.camera.lookAt(0, 0.2, 0);
  }

  buildProceduralCabinet() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    const oakTex = createOakTexture('#c5a27b', '#8c6843');
    this.woodMaterial = new THREE.MeshStandardMaterial({
      map: oakTex,
      roughness: 0.48,
      metalness: 0.06
    });

    this.metalMaterial = new THREE.MeshStandardMaterial({
      color: 0x1a1917,
      roughness: 0.35,
      metalness: 0.8
    });

    this.brassMaterial = new THREE.MeshStandardMaterial({
      color: 0xc9a266,
      roughness: 0.25,
      metalness: 0.9
    });

    // 1. Tora / Bloco Bruto (Ato 1)
    const rawGeo = new THREE.BoxGeometry(2.4, 1.25, 1.0);
    this.rawBlock = new THREE.Mesh(rawGeo, this.woodMaterial);
    this.rootGroup.add(this.rawBlock);

    // 2. Feixe de Corte Laser Dourado (Ato 2)
    const laserGeo = new THREE.PlaneGeometry(3.2, 0.035);
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xc9a266,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    this.laserBeam = new THREE.Mesh(laserGeo, laserMat);
    this.laserBeam.rotation.x = Math.PI / 2;
    this.rootGroup.add(this.laserBeam);

    // 3. Painéis do Móvel Planejado 22mm (Atos 3 e 4)
    this.cabinetGroup = new THREE.Group();
    this.rootGroup.add(this.cabinetGroup);

    this.panels = [];
    const t = 0.045; // Espessura proporcional a 22mm
    const W = 2.4, H = 1.0, D = 0.85;

    const specs = [
      { name: 'tampo', geo: [W, t, D], target: [0, H / 2, 0], explode: [0, 0.95, 0] },
      { name: 'base', geo: [W, t, D], target: [0, -H / 2, 0], explode: [0, -0.75, 0] },
      { name: 'latEsq', geo: [t, H, D], target: [-W / 2 + t / 2, 0, 0], explode: [-1.1, 0.2, 0] },
      { name: 'latDir', geo: [t, H, D], target: [W / 2 - t / 2, 0, 0], explode: [1.1, 0.2, 0] },
      { name: 'fundo', geo: [W - t, H - t, 0.02], target: [0, 0, -D / 2 + 0.02], explode: [0, 0.1, -0.95] },
      { name: 'divisoria', geo: [t, H - t, D - 0.05], target: [0, 0, 0], explode: [0, 0.45, 0.2] }
    ];

    specs.forEach((s) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...s.geo), this.woodMaterial);
      mesh.userData = {
        target: new THREE.Vector3(...s.target),
        explode: new THREE.Vector3(...s.explode)
      };
      this.cabinetGroup.add(mesh);
      this.panels.push(mesh);
    });

    // Portas Articuladas (Pivô nas extremidades para abrir no botão #doorsBtn)
    this.leftDoorPivot = new THREE.Group();
    this.leftDoorPivot.position.set(-W / 2 + t, 0, D / 2);
    const doorGeo = new THREE.BoxGeometry(W / 2 - t * 1.2, H - t * 1.4, t);
    const leftDoorMesh = new THREE.Mesh(doorGeo, this.woodMaterial);
    leftDoorMesh.position.set((W / 2 - t * 1.2) / 2, 0, 0);
    // Puxador Latão
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.03), this.brassMaterial);
    handleL.position.set(W / 2 - 0.14, 0, 0.03);
    leftDoorMesh.add(handleL);
    this.leftDoorPivot.add(leftDoorMesh);
    this.cabinetGroup.add(this.leftDoorPivot);

    this.rightDoorPivot = new THREE.Group();
    this.rightDoorPivot.position.set(W / 2 - t, 0, D / 2);
    const rightDoorMesh = new THREE.Mesh(doorGeo, this.woodMaterial);
    rightDoorMesh.position.set(-(W / 2 - t * 1.2) / 2, 0, 0);
    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.03), this.brassMaterial);
    handleR.position.set(-(W / 2 - 0.14), 0, 0.03);
    rightDoorMesh.add(handleR);
    this.rightDoorPivot.add(rightDoorMesh);
    this.cabinetGroup.add(this.rightDoorPivot);

    // Base em Metalon Preto Fosco
    const baseFrame = new THREE.Mesh(new THREE.BoxGeometry(W - 0.08, 0.22, D - 0.08), this.metalMaterial);
    baseFrame.position.set(0, -H / 2 - 0.12, 0);
    this.cabinetGroup.add(baseFrame);
  }

  buildSawdustParticles() {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
      positions[i] = (Math.random() - 0.5) * 5.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xc9a266,
      size: 0.032,
      transparent: true,
      opacity: 0.55
    });
    this.dust = new THREE.Points(geo, mat);
    this.scene.add(this.dust);
  }

  updateScrollytellingState(p) {
    this.progress = p;
    const fill = document.getElementById('scrollProgressFill');
    const actLabel = document.getElementById('actLabel');
    const stageCard = document.getElementById('stageCard');
    const acts = document.querySelectorAll('.story-act');

    if (fill) fill.style.width = `${Math.round(p * 100)}%`;

    // Determina Ato ativo
    let currentAct = 1;
    if (p >= 0.25 && p < 0.55) currentAct = 2;
    else if (p >= 0.55 && p < 0.80) currentAct = 3;
    else if (p >= 0.80) currentAct = 4;

    const labels = {
      1: '01 / MATÉRIA-PRIMA',
      2: '02 / CORTE DE PRECISÃO',
      3: '03 / FLUTUAÇÃO 3D',
      4: '04 / PALCO INTERATIVO'
    };
    if (actLabel) actLabel.textContent = labels[currentAct];

    acts.forEach((el) => {
      const actNum = Number(el.dataset.act);
      el.classList.toggle('active', actNum === currentAct && currentAct < 4);
    });

    if (stageCard) {
      stageCard.classList.toggle('visible', currentAct === 4);
    }

    // Transições 3D por Ato
    if (p < 0.32) {
      // Ato 1 e início do 2: Tora bruta visível
      this.rawBlock.visible = true;
      this.cabinetGroup.visible = false;
      this.rawBlock.scale.setScalar(1);
    } else {
      this.rawBlock.visible = false;
      this.cabinetGroup.visible = true;
    }

    // Feixe laser ativo no Ato 2 (25% a 55%)
    if (p >= 0.22 && p <= 0.56) {
      const cutNorm = (p - 0.22) / 0.34;
      this.laserBeam.material.opacity = Math.sin(cutNorm * Math.PI) * 0.9;
      this.laserBeam.position.y = 0.7 - cutNorm * 1.4;
    } else {
      this.laserBeam.material.opacity = 0;
    }

    // Fator de explosão (Ato 3 flutua, Ato 4 encaixa magneticamente + slider manual)
    let scrollExplode = 0;
    if (p >= 0.32 && p < 0.80) {
      const floatPhase = (p - 0.32) / 0.48;
      scrollExplode = Math.sin(floatPhase * Math.PI) * 1.15;
    }
    const totalExplode = Math.max(scrollExplode, this.manualExplode);

    this.panels.forEach((panel, idx) => {
      const { target, explode } = panel.userData;
      panel.position.lerpVectors(target, target.clone().add(explode), totalExplode);
      panel.rotation.z = totalExplode * (idx % 2 === 0 ? 0.08 : -0.08);
    });
  }

  initScrollAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);

    if (!prefersReducedMotion) {
      ScrollTrigger.create({
        trigger: '#inicio',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => this.updateScrollytellingState(self.progress)
      });

      // Leque de Lâminas de Carvalho (#engenharia)
      const blades = document.querySelectorAll('.veneer-blade');
      if (blades.length) {
        gsap.to(blades, {
          rotate: (i) => (i - 1.5) * 14,
          x: (i) => (i - 1.5) * 26,
          scrollTrigger: {
            trigger: '#fanVeneerStage',
            start: 'top 75%',
            end: 'bottom 25%',
            scrub: 0.8
          }
        });
      }

      // Parallax Faixa Macro de Madeira
      const macroBg = document.getElementById('macroWoodBg');
      if (macroBg) {
        gsap.to(macroBg, {
          yPercent: 18,
          ease: 'none',
          scrollTrigger: {
            trigger: '.macro-wood-parallax',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      }
    } else {
      this.updateScrollytellingState(1);
    }

    // Revelação Staggered nos Cards
    const revealTargets = document.querySelectorAll('.spec-card, .oak-card, .work-card');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry, index) => {
        if (entry.isIntersecting) {
          setTimeout(() => entry.target.classList.add('is-visible'), index * 90);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    revealTargets.forEach((el) => {
      el.classList.add('reveal-item');
      observer.observe(el);
    });
  }

  bindUIControls() {
    // Vista Explodida (#explodeRange)
    document.getElementById('explodeRange')?.addEventListener('input', (e) => {
      this.manualExplode = parseFloat(e.target.value);
      this.updateScrollytellingState(this.progress);
    });

    // Abrir / Fechar Portas (#doorsBtn)
    document.getElementById('doorsBtn')?.addEventListener('click', (e) => {
      this.doorsOpen = !this.doorsOpen;
      e.target.textContent = this.doorsOpen ? 'Fechar Portas' : 'Abrir Portas';
    });

    // Rever Montagem (#animateBuildBtn)
    document.getElementById('animateBuildBtn')?.addEventListener('click', () => {
      let t = 0;
      const timer = setInterval(() => {
        t += 0.04;
        this.manualExplode = Math.sin(Math.min(t, 1) * Math.PI);
        const slider = document.getElementById('explodeRange');
        if (slider) slider.value = this.manualExplode.toFixed(2);
        this.updateScrollytellingState(this.progress);
        if (t >= 1) {
          this.manualExplode = 0;
          if (slider) slider.value = '0';
          clearInterval(timer);
        }
      }, 24);
    });

    // Alternar Modelo (#generateFurnitureBtn)
    document.getElementById('generateFurnitureBtn')?.addEventListener('click', () => {
      this.modelVariant = (this.modelVariant + 1) % 3;
      const scales = [
        [1, 1, 1],
        [1.25, 0.85, 0.9],
        [0.85, 1.35, 0.95]
      ];
      const names = [
        'Balcão Ripado 180×55×85cm • Dobradiças Blum Clip Top',
        'Rack Suspenso Living 240×45×60cm • Fecho Toque',
        'Armário Alto Multiuso 140×60×210cm • Carvalho 22mm'
      ];
      this.cabinetGroup.scale.set(...scales[this.modelVariant]);
      const spec = document.getElementById('detailSpecText');
      if (spec) spec.textContent = names[this.modelVariant];
    });

    // Tabs de Modo (360° Livre / Cotas Técnicas)
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.isBlueprint = btn.dataset.mode === 'blueprint';
        this.woodMaterial.wireframe = this.isBlueprint;
      });
    });

    // Troca de Acabamento (#painterPanel)
    document.querySelectorAll('.swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        document.querySelectorAll('.swatch').forEach((s) => s.classList.remove('active'));
        sw.classList.add('active');
        const mapColors = {
          carvalho: ['#c5a27b', '#8c6843'],
          nogueira: ['#6b442a', '#3d2414'],
          grafite: ['#2a2927', '#141413']
        };
        const [base, grain] = mapColors[sw.dataset.finish] || mapColors.carvalho;
        this.woodMaterial.map = createOakTexture(base, grain);
        this.woodMaterial.needsUpdate = true;
      });
    });

    // Rotação 360° por arraste do mouse/toque
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', () => { this.isDragging = false; });
    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevMouse.x;
      const dy = e.clientY - this.prevMouse.y;
      this.userRotY += dx * 0.008;
      this.userRotX = Math.max(-0.4, Math.min(0.6, this.userRotX + dy * 0.006));
      this.prevMouse = { x: e.clientX, y: e.clientY };
    });
  }

  onResize() {
    if (!this.container) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.updateCameraFraming();
    this.renderer.setSize(w, h);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // Rotação contínua suave nos atos iniciais + controle livre no Ato 4
    if (this.progress < 0.80) {
      this.rootGroup.rotation.y += 0.004;
      this.rootGroup.rotation.x = 0.14;
    } else {
      this.rootGroup.rotation.y += (this.userRotY - this.rootGroup.rotation.y) * 0.1;
      this.rootGroup.rotation.x += (this.userRotX - this.rootGroup.rotation.x) * 0.1;
    }

    // Animação suave de abertura das portas
    const targetDoorAngle = this.doorsOpen ? 1.35 : 0;
    this.doorAngle += (targetDoorAngle - this.doorAngle) * 0.12;
    this.leftDoorPivot.rotation.y = -this.doorAngle;
    this.rightDoorPivot.rotation.y = this.doorAngle;

    // Poeira de serragem flutuante
    if (this.dust) {
      this.dust.rotation.y += 0.0008;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new RogerioScrollStory();
});
