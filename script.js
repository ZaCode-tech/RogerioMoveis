/**
 * ROGÉRIO MÓVEIS PLANEJADOS
 * WebGL (Three.js) Scrollytelling + Configurador 3D + Animações GSAP ScrollTrigger
 */

document.addEventListener('DOMContentLoaded', () => {
    const WHATSAPP_NUMBER = '5521982814880';

    // =========================================================================
    // 1. GERADOR PROCEDURAL DE TEXTURA DE CARVALHO (SEM DEPENDÊNCIA EXTERNA)
    // =========================================================================
    function createOakWoodTexture(baseHex, grainHex, detailHex) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        // Fundo base da madeira
        ctx.fillStyle = baseHex;
        ctx.fillRect(0, 0, 512, 512);

        // Veios longitudinais do carvalho
        for (let i = 0; i < 160; i++) {
            const x = Math.random() * 512;
            const width = 1 + Math.random() * 3.5;
            ctx.strokeStyle = i % 3 === 0 ? detailHex : grainHex;
            ctx.globalAlpha = 0.14 + Math.random() * 0.22;
            ctx.lineWidth = width;

            ctx.beginPath();
            ctx.moveTo(x, 0);
            for (let y = 0; y <= 512; y += 32) {
                const wave = Math.sin(y * 0.015 + i) * 4;
                ctx.lineTo(x + wave, y);
            }
            ctx.stroke();
        }

        // Poros sutis da madeira natural
        ctx.globalAlpha = 0.08;
        ctx.fillStyle = detailHex;
        for (let p = 0; p < 900; p++) {
            ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.2, 8 + Math.random() * 14);
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }

    const textures = {
        'carvalho-natural': createOakWoodTexture('#8B633A', '#5E3E20', '#A97E52'),
        'casca-carvalho': createOakWoodTexture('#543620', '#2E1B0E', '#704B2E'),
        'miolo-claro': createOakWoodTexture('#D6B892', '#B08D63', '#E8D2B5'),
        'azul-petroleo': createOakWoodTexture('#395873', '#243A4D', '#4D7394')
    };

    // =========================================================================
    // 2. CENA WEBGL DE FUNDO (SCROLLYTELLING: CHAPA BRUTA -> MÓVEL MONTADO)
    // =========================================================================
    const bgCanvas = document.getElementById('three-canvas');
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
    bgCamera.position.set(0, 0.4, 7.5);

    const bgRenderer = new THREE.WebGLRenderer({ canvas: bgCanvas, alpha: true, antialias: true });
    bgRenderer.setSize(window.innerWidth, window.innerHeight);
    bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Iluminação quente de oficina/marcenaria
    const ambientLight = new THREE.AmbientLight(0xFFF3E0, 0.75);
    bgScene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xFFE4C4, 1.15);
    keyLight.position.set(5, 8, 6);
    bgScene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x2D8A5E, 0.45);
    rimLight.position.set(-6, -2, 4);
    bgScene.add(rimLight);

    // Grupo do Móvel Scrollytelling (composto por peças que se encaixam no scroll)
    const heroAssemblyGroup = new THREE.Group();
    heroAssemblyGroup.position.set(2.1, -0.1, 0);
    bgScene.add(heroAssemblyGroup);

    const oakMat = new THREE.MeshStandardMaterial({
        map: textures['carvalho-natural'],
        roughness: 0.55,
        metalness: 0.05
    });

    const barkMat = new THREE.MeshStandardMaterial({
        map: textures['casca-carvalho'],
        roughness: 0.65,
        metalness: 0.05
    });

    // Peças da estante que explodem e se encaixam conforme o scroll
    const parts = {
        leftSide: new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.75), oakMat),
        rightSide: new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.75), oakMat),
        topBoard: new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.78), barkMat),
        bottomBoard: new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.78), barkMat),
        shelf1: new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 0.7), oakMat),
        shelf2: new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.1, 0.7), oakMat),
        backPanel: new THREE.Mesh(new THREE.BoxGeometry(2.16, 2.66, 0.05), barkMat)
    };

    // Posições finais montadas
    parts.leftSide.position.set(-1.08, 0, 0);
    parts.rightSide.position.set(1.08, 0, 0);
    parts.topBoard.position.set(0, 1.4, 0);
    parts.bottomBoard.position.set(0, -1.4, 0);
    parts.shelf1.position.set(0, 0.45, 0);
    parts.shelf2.position.set(0, -0.45, 0);
    parts.backPanel.position.set(0, 0, -0.35);

    Object.values(parts).forEach(mesh => heroAssemblyGroup.add(mesh));

    // =========================================================================
    // 3. GSAP & SCROLLTRIGGER (COREOGRAFIA DE ROLAGEM E MICRO-INTERAÇÕES)
    // =========================================================================
    gsap.registerPlugin(ScrollTrigger);

    // Cabeçalho dinâmico ao rolar
    const header = document.getElementById('siteHeader');
    window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Entrada suave dos elementos do Hero
    gsap.from('.reveal-up', {
        y: 32,
        opacity: 0,
        duration: 0.9,
        stagger: 0.12,
        ease: 'power3.out'
    });

    // Scrollytelling 3D vinculado à rolagem da página
    const hudStatus = document.getElementById('hudStatus');
    const scrollTl = gsap.timeline({
        scrollTrigger: {
            trigger: 'body',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1.2,
            onUpdate: (self) => {
                if (!hudStatus) return;
                const p = self.progress;
                if (p < 0.25) {
                    hudStatus.textContent = '01 • CHAPA BRUTA DE CARVALHO';
                } else if (p < 0.55) {
                    hudStatus.textContent = '02 • CORTE MILIMÉTRICO E ENCAIXE';
                } else if (p < 0.8) {
                    hudStatus.textContent = '03 • ESTRUTURA REFORÇADA 18MM';
                } else {
                    hudStatus.textContent = '04 • MONTAGEM FINAL NA SUA CASA';
                }
            }
        }
    });

    // Movimento de rotação e encaixe durante o scroll
    scrollTl
        .to(heroAssemblyGroup.rotation, { y: Math.PI * 1.65, x: 0.18 }, 0)
        .to(heroAssemblyGroup.position, { x: -2.2, y: -0.2 }, 0.35)
        .to(parts.leftSide.position, { x: -1.45 }, 0.25)
        .to(parts.rightSide.position, { x: 1.45 }, 0.25)
        .to(parts.topBoard.position, { y: 1.75 }, 0.25)
        .to(parts.leftSide.position, { x: -1.08 }, 0.55)
        .to(parts.rightSide.position, { x: 1.08 }, 0.55)
        .to(parts.topBoard.position, { y: 1.4 }, 0.55)
        .to(heroAssemblyGroup.position, { x: 2.3, y: 0.1 }, 0.85);

    // Animação dos cartões de processo e portfólio
    gsap.utils.toArray('.process-card, .reveal-card').forEach((card) => {
        gsap.from(card, {
            y: 36,
            opacity: 0,
            duration: 0.75,
            ease: 'power2.out',
            scrollTrigger: {
                trigger: card,
                start: 'top 86%',
                once: true
            }
        });
    });

    // Efeito magnético sutil nos botões principais
    document.querySelectorAll('.magnetic-btn').forEach((btn) => {
        btn.addEventListener('mousemove', (e) => {
            const rect = btn.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            gsap.to(btn, { x: x * 0.18, y: y * 0.22, duration: 0.3, ease: 'power2.out' });
        });
        btn.addEventListener('mouseleave', () => {
            gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        });
    });

    // =========================================================================
    // 4. CONFIGURADOR 3D INTERATIVO (TODOS OS IDS PRESERVADOS)
    // =========================================================================
    const configCanvas = document.getElementById('configurator-canvas');
    const configViewport = document.getElementById('configViewport');

    const cfgScene = new THREE.Scene();
    const cfgCamera = new THREE.PerspectiveCamera(
        40,
        configViewport.clientWidth / configViewport.clientHeight,
        0.1,
        100
    );
    cfgCamera.position.set(3.2, 2.2, 4.2);

    const cfgRenderer = new THREE.WebGLRenderer({ canvas: configCanvas, alpha: true, antialias: true });
    cfgRenderer.setSize(configViewport.clientWidth, configViewport.clientHeight);
    cfgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const controls = new THREE.OrbitControls(cfgCamera, configCanvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.2;
    controls.maxDistance = 8.5;

    // Iluminação do Configurador
    cfgScene.add(new THREE.AmbientLight(0xFFF6EA, 0.85));
    const cfgDirLight = new THREE.DirectionalLight(0xFFEAD2, 1.1);
    cfgDirLight.position.set(4, 7, 5);
    cfgScene.add(cfgDirLight);

    const ledPointLight = new THREE.PointLight(0xFFAE34, 0, 5);
    ledPointLight.position.set(0, 0.8, 0.4);
    cfgScene.add(ledPointLight);

    // Estado do Configurador
    const configState = {
        type: 'rack',
        width: 220,
        height: 210,
        depth: 45,
        finish: 'carvalho-natural',
        doorsOpen: false,
        ledOn: false
    };

    const furnitureGroup = new THREE.Group();
    cfgScene.add(furnitureGroup);

    let doorPivots = [];
    let ledStrips = [];

    function buildFurnitureModel() {
        // Limpa geometrias anteriores
        while (furnitureGroup.children.length > 0) {
            furnitureGroup.remove(furnitureGroup.children[0]);
        }
        doorPivots = [];
        ledStrips = [];

        const W = configState.width / 100;
        const H = configState.height / 100;
        const D = configState.depth / 100;
        const t = 0.036; // Espessura proporcional da chapa

        const mainMat = new THREE.MeshStandardMaterial({
            map: textures[configState.finish],
            roughness: 0.5,
            metalness: 0.05
        });

        const accentMat = new THREE.MeshStandardMaterial({
            map: textures['carvalho-natural'],
            roughness: 0.55
        });

        const ledMat = new THREE.MeshBasicMaterial({
            color: configState.ledOn ? 0xFFCC66 : 0x3A2A1D
        });

        // Base e Topo
        const bottom = new THREE.Mesh(new THREE.BoxGeometry(W, t, D), mainMat);
        bottom.position.y = -H / 2 + t / 2;
        furnitureGroup.add(bottom);

        const top = new THREE.Mesh(new THREE.BoxGeometry(W, t, D), configState.finish === 'azul-petroleo' ? accentMat : mainMat);
        top.position.y = H / 2 - t / 2;
        furnitureGroup.add(top);

        // Laterais
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(t, H - t * 2, D), mainMat);
        leftWall.position.x = -W / 2 + t / 2;
        furnitureGroup.add(leftWall);

        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(t, H - t * 2, D), mainMat);
        rightWall.position.x = W / 2 - t / 2;
        furnitureGroup.add(rightWall);

        // Fundo estrutural
        const back = new THREE.Mesh(new THREE.BoxGeometry(W - t, H - t, 0.015), mainMat);
        back.position.z = -D / 2 + 0.01;
        furnitureGroup.add(back);

        // Variações por tipo de móvel
        if (configState.type === 'rack' || configState.type === 'armario') {
            const cols = W > 1.8 ? 3 : 2;
            const colWidth = (W - t * (cols + 1)) / cols;

            for (let c = 1; c < cols; c++) {
                const divider = new THREE.Mesh(new THREE.BoxGeometry(t, H - t * 2, D - 0.02), mainMat);
                divider.position.x = -W / 2 + t + c * (colWidth + t) - t / 2;
                furnitureGroup.add(divider);
            }

            // Prateleiras internas
            const levels = configState.type === 'armario' ? 4 : 3;
            for (let l = 1; l < levels; l++) {
                const yPos = -H / 2 + (H / levels) * l;
                const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - t * 2, t * 0.8, D - 0.04), mainMat);
                shelf.position.y = yPos;
                furnitureGroup.add(shelf);
            }
        }

        if (configState.type === 'balcao') {
            // Ripas verticais frontais
            const slatsCount = Math.floor(W / 0.06);
            for (let s = 0; s < slatsCount; s++) {
                const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, H - t * 2, 0.025), accentMat);
                slat.position.set(-W / 2 + 0.04 + s * ((W - 0.08) / slatsCount), 0, D / 2 + 0.005);
                furnitureGroup.add(slat);
            }
        }

        // Portas articuladas na base ou corpo inteiro
        const doorHeight = configState.type === 'rack' ? H * 0.28 : H - t * 2;
        const doorY = configState.type === 'rack' ? -H / 2 + t + doorHeight / 2 : 0;
        const doorCount = W > 1.6 ? 4 : 2;
        const singleDoorW = (W - t * 2) / doorCount - 0.006;

        if (configState.type !== 'balcao') {
            for (let d = 0; d < doorCount; d++) {
                const pivot = new THREE.Group();
                const isLeftHinge = d % 2 === 0;
                const baseX = -W / 2 + t + d * ((W - t * 2) / doorCount);

                pivot.position.set(isLeftHinge ? baseX : baseX + singleDoorW, doorY, D / 2);

                const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(singleDoorW, doorHeight, 0.02), mainMat);
                doorMesh.position.x = isLeftHinge ? singleDoorW / 2 : -singleDoorW / 2;

                pivot.add(doorMesh);
                pivot.userData = { isLeftHinge };
                furnitureGroup.add(pivot);
                doorPivots.push(pivot);
            }
        }

        // Fita de LED embutida
        const ledBar = new THREE.Mesh(new THREE.BoxGeometry(W - t * 2, 0.015, 0.015), ledMat);
        ledBar.position.set(0, H / 2 - t - 0.01, D / 2 - 0.03);
        furnitureGroup.add(ledBar);
        ledStrips.push(ledBar);

        ledPointLight.intensity = configState.ledOn ? 1.8 : 0;
        applyDoorsState(true);
        updateSummaryUI();
    }

    function applyDoorsState(instant = false) {
        doorPivots.forEach((pivot) => {
            const targetAngle = configState.doorsOpen
                ? (pivot.userData.isLeftHinge ? -Math.PI * 0.42 : Math.PI * 0.42)
                : 0;
            if (instant) {
                pivot.rotation.y = targetAngle;
            } else {
                gsap.to(pivot.rotation, { y: targetAngle, duration: 0.55, ease: 'power2.out' });
            }
        });
    }

    // Elementos de UI do Configurador
    const furnitureTypeEl = document.getElementById('furnitureType');
    const widthSliderEl = document.getElementById('widthSlider');
    const heightSliderEl = document.getElementById('heightSlider');
    const depthSliderEl = document.getElementById('depthSlider');
    const widthValueEl = document.getElementById('widthValue');
    const heightValueEl = document.getElementById('heightValue');
    const depthValueEl = document.getElementById('depthValue');
    const specsSummaryEl = document.getElementById('specsSummary');
    const viewportDimensionTagEl = document.getElementById('viewportDimensionTag');
    const toggleDoorsBtn = document.getElementById('toggleDoorsBtn');
    const doorsBtnText = document.getElementById('doorsBtnText');
    const toggleLedBtn = document.getElementById('toggleLedBtn');
    const ledBtnText = document.getElementById('ledBtnText');
    const resetCameraBtn = document.getElementById('resetCameraBtn');
    const sendWhatsappConfigBtn = document.getElementById('sendWhatsappConfigBtn');

    const typeLabels = {
        rack: 'Estante / Painel de Sala',
        gabinete: 'Gabinete de Banheiro / Cozinha',
        balcao: 'Balcão Ripado Comercial / Gourmet',
        armario: 'Armário / Roupeiro Sob Medida'
    };

    const finishLabels = {
        'carvalho-natural': 'Carvalho Natural',
        'casca-carvalho': 'Casca Rústica',
        'miolo-claro': 'Carvalho Mel',
        'azul-petroleo': 'Laca Azul & Carvalho'
    };

    function updateSummaryUI() {
        widthValueEl.textContent = `${configState.width} cm`;
        heightValueEl.textContent = `${configState.height} cm`;
        depthValueEl.textContent = `${configState.depth} cm`;

        const wMeters = (configState.width / 100).toFixed(2);
        const hMeters = (configState.height / 100).toFixed(2);
        const dMeters = (configState.depth / 100).toFixed(2);

        viewportDimensionTagEl.textContent = `L: ${wMeters}m × A: ${hMeters}m × P: ${dMeters}m`;
        specsSummaryEl.textContent = `${typeLabels[configState.type]} • ${configState.width}x${configState.height}x${configState.depth}cm • ${finishLabels[configState.finish]}`;
    }

    furnitureTypeEl.addEventListener('change', (e) => {
        configState.type = e.target.value;
        if (configState.type === 'gabinete') {
            configState.width = 120;
            configState.height = 70;
            configState.depth = 45;
            widthSliderEl.value = 120;
            heightSliderEl.value = 70;
            depthSliderEl.value = 45;
        }
        buildFurnitureModel();
    });

    widthSliderEl.addEventListener('input', (e) => {
        configState.width = Number(e.target.value);
        buildFurnitureModel();
    });

    heightSliderEl.addEventListener('input', (e) => {
        configState.height = Number(e.target.value);
        buildFurnitureModel();
    });

    depthSliderEl.addEventListener('input', (e) => {
        configState.depth = Number(e.target.value);
        buildFurnitureModel();
    });

    document.querySelectorAll('.finish-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.finish-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            configState.finish = btn.dataset.finish;
            buildFurnitureModel();
        });
    });

    toggleDoorsBtn.addEventListener('click', () => {
        configState.doorsOpen = !configState.doorsOpen;
        toggleDoorsBtn.classList.toggle('is-on', configState.doorsOpen);
        doorsBtnText.textContent = configState.doorsOpen ? 'Fechar Portas' : 'Abrir Portas e Gavetas';
        applyDoorsState(false);
    });

    toggleLedBtn.addEventListener('click', () => {
        configState.ledOn = !configState.ledOn;
        toggleLedBtn.classList.toggle('is-on', configState.ledOn);
        ledBtnText.textContent = configState.ledOn ? 'Desligar LED' : 'Ligar LED Embutido';
        buildFurnitureModel();
    });

    resetCameraBtn.addEventListener('click', () => {
        gsap.to(cfgCamera.position, { x: 3.2, y: 2.2, z: 4.2, duration: 0.7, ease: 'power2.out' });
        gsap.to(controls.target, { x: 0, y: 0, z: 0, duration: 0.7, ease: 'power2.out' });
    });

    sendWhatsappConfigBtn.addEventListener('click', () => {
        const msg = `Olá Rogério! Simulei um projeto no seu site e gostaria de um orçamento:\n` +
            `• Projeto: ${typeLabels[configState.type]}\n` +
            `• Medidas: ${configState.width}cm (L) x ${configState.height}cm (A) x ${configState.depth}cm (P)\n` +
            `• Acabamento: ${finishLabels[configState.finish]}\n` +
            `• LED Embutido: ${configState.ledOn ? 'Sim' : 'Não'}`;
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
    });

    // Inicializa modelo 3D do configurador
    buildFurnitureModel();

    // =========================================================================
    // 5. LOOP DE RENDERIZAÇÃO E REDIMENSIONAMENTO RESPONSIVO
    // =========================================================================
    function animate() {
        requestAnimationFrame(animate);

        // Flutuação sutil do modelo de fundo
        heroAssemblyGroup.position.y += Math.sin(Date.now() * 0.0015) * 0.0008;
        bgRenderer.render(bgScene, bgCamera);

        controls.update();
        cfgRenderer.render(cfgScene, cfgCamera);
    }
    animate();

    window.addEventListener('resize', () => {
        // Atualiza WebGL de fundo
        bgCamera.aspect = window.innerWidth / window.innerHeight;
        bgCamera.updateProjectionMatrix();
        bgRenderer.setSize(window.innerWidth, window.innerHeight);

        // Atualiza WebGL do Configurador
        if (configViewport.clientWidth > 0 && configViewport.clientHeight > 0) {
            cfgCamera.aspect = configViewport.clientWidth / configViewport.clientHeight;
            cfgCamera.updateProjectionMatrix();
            cfgRenderer.setSize(configViewport.clientWidth, configViewport.clientHeight);
        }
    });
});
