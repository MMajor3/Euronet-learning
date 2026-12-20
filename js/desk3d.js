/* ==========================================================================
   3D Stylized Office Desk Scene (Three.js — ISO/IEC 27001 A.7.7 Clean Desk)
   High-craft procedural diorama: exact-dimension rounded boxes, wood-grain
   desktop, crisp Hi-DPI CanvasTextures, ACESFilmic tone mapping, 2048px soft
   shadows, strict drag-only OrbitControls (no passive mouse movement), and
   live Light / Corporate Dark Mode synchronization.
   ========================================================================== */

(function () {
  window.EuronetApp = window.EuronetApp || {};

  let activeInstance = null;

  /* ------------------------------------------------------------------------
     Exact-Dimension Rounded Box Geometry (guaranteed exact W x H x D)
     ------------------------------------------------------------------------ */

  function createRoundedBoxGeometry(width, height, depth, radius, smoothness) {
    const THREE = window.THREE;
    const r = Math.min(radius || 0.025, width * 0.42, height * 0.42, depth * 0.42);
    const innerW = Math.max(width - 2 * r, 0.002);
    const innerH = Math.max(height - 2 * r, 0.002);
    const innerD = Math.max(depth - 2 * r, 0.002);

    // Build rounded rectangle of exact size innerW x innerH; bevel adds +r on all sides -> exact width x height x depth
    const shape = new THREE.Shape();
    const x0 = -innerW / 2;
    const y0 = -innerH / 2;
    const cr = Math.min(r * 0.5, innerW * 0.45, innerH * 0.45);

    shape.moveTo(x0 + cr, y0);
    shape.lineTo(x0 + innerW - cr, y0);
    shape.quadraticCurveTo(x0 + innerW, y0, x0 + innerW, y0 + cr);
    shape.lineTo(x0 + innerW, y0 + innerH - cr);
    shape.quadraticCurveTo(x0 + innerW, y0 + innerH, x0 + innerW - cr, y0 + innerH);
    shape.lineTo(x0 + cr, y0 + innerH);
    shape.quadraticCurveTo(x0, y0 + innerH, x0, y0 + innerH - cr);
    shape.lineTo(x0, y0 + cr);
    shape.quadraticCurveTo(x0, y0, x0 + cr, y0);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: innerD,
      bevelEnabled: true,
      bevelSegments: smoothness || 3,
      steps: 1,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: smoothness || 3,
    });
    geom.center();

    // Normalize exact scale to eliminate any tiny bevel rounding drift
    geom.computeBoundingBox();
    const size = new THREE.Vector3();
    geom.boundingBox.getSize(size);
    if (size.x > 0 && size.y > 0 && size.z > 0) {
      geom.scale(width / size.x, height / size.y, depth / size.z);
    }
    geom.center();
    geom.computeVertexNormals();
    return geom;
  }

  /* ------------------------------------------------------------------------
     High-DPI CanvasTexture Generators
     ------------------------------------------------------------------------ */

  function makeCanvasTexture(width, height, drawFn, maxAnisotropy) {
    const THREE = window.THREE;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = Math.min(maxAnisotropy || 8, 16);
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createWoodTexture(isDark, maxAniso) {
    return makeCanvasTexture(1024, 512, (ctx, w, h) => {
      const base = isDark ? '#705843' : '#cfa982';
      const grainA = isDark ? 'rgba(42, 30, 20, 0.16)' : 'rgba(138, 98, 60, 0.14)';
      const grainB = isDark ? 'rgba(165, 134, 102, 0.08)' : 'rgba(255, 240, 220, 0.18)';

      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);

      // Soft plank bands
      const planks = 6;
      const ph = h / planks;
      for (let p = 0; p < planks; p++) {
        ctx.fillStyle = p % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.025)';
        ctx.fillRect(0, p * ph, w, ph);
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, p * ph, w, 1.5);
      }

      // Fine organic grain streaks
      for (let i = 0; i < 140; i++) {
        const y = (i / 140) * h;
        ctx.strokeStyle = i % 3 === 0 ? grainB : grainA;
        ctx.lineWidth = 1 + (i % 3);
        ctx.beginPath();
        ctx.moveTo(0, y);
        const wave = Math.sin(i * 0.7) * 5;
        ctx.bezierCurveTo(w * 0.33, y + wave, w * 0.66, y - wave, w, y + wave * 0.4);
        ctx.stroke();
      }
    }, maxAniso);
  }

  function createMonitorScreenTexture(maxAniso) {
    return makeCanvasTexture(1024, 640, (ctx, w, h) => {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, w, h);

      // App Top Bar
      ctx.fillStyle = '#003f63';
      ctx.fillRect(0, 0, w, 68);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 24px sans-serif';
      ctx.fillText('Euronet CRM  ·  Baza Klientów i Umów', 30, 43);

      // Active green session dot
      ctx.fillStyle = '#3ee0a8';
      ctx.beginPath();
      ctx.arc(w - 42, 34, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d3eef7';
      ctx.font = '500 18px sans-serif';
      ctx.fillText('Sesja aktywna', w - 186, 40);

      // Left Sidebar
      ctx.fillStyle = '#e3ebf2';
      ctx.fillRect(0, 68, 210, h - 68);
      ['Klienci B2B', 'Dane PESEL', 'Faktury VAT', 'Wynagrodzenia', 'Eksport CSV'].forEach((lbl, i) => {
        const y = 96 + i * 56;
        if (i === 0) {
          ctx.fillStyle = '#cbe0ee';
          ctx.fillRect(14, y - 28, 182, 44);
          ctx.fillStyle = '#003f63';
          ctx.font = '600 20px sans-serif';
        } else {
          ctx.fillStyle = '#405668';
          ctx.font = '500 19px sans-serif';
        }
        ctx.fillText(lbl, 30, y);
      });

      // Content Heading
      ctx.fillStyle = '#020e18';
      ctx.font = '600 24px sans-serif';
      ctx.fillText('Lista klientów — dane osobowe i rachunki', 240, 118);

      // Table Header
      ctx.fillStyle = '#d5e0ea';
      ctx.fillRect(240, 140, w - 270, 44);
      ctx.fillStyle = '#1b3144';
      ctx.font = '600 19px sans-serif';
      ctx.fillText('Klient', 258, 169);
      ctx.fillText('PESEL', 485, 169);
      ctx.fillText('Nr rachunku bankowego', 680, 169);

      const rows = [
        ['J. Kowalczyk', '84051209412', '49 1020 4412 0019...'],
        ['M. Kamińska', '91082411208', '18 1140 2004 8831...'],
        ['A. Zieliński', '79110305531', '72 1090 1014 2201...'],
        ['K. Dąbrowska', '88021908144', '61 1240 6292 7710...'],
        ['P. Wiśniewski', '93061504490', '33 1050 1445 3392...'],
        ['E. Mazur', '82090407321', '90 1020 2892 5514...'],
      ];

      ctx.font = '500 19px monospace';
      rows.forEach((r, idx) => {
        const y = 192 + idx * 58;
        ctx.fillStyle = idx % 2 === 0 ? '#ffffff' : '#f7fafc';
        ctx.fillRect(240, y, w - 270, 52);
        ctx.strokeStyle = '#e1e9f0';
        ctx.lineWidth = 1;
        ctx.strokeRect(240, y, w - 270, 52);
        ctx.fillStyle = '#142433';
        ctx.fillText(r[0], 258, y + 33);
        ctx.fillText(r[1], 485, y + 33);
        ctx.fillText(r[2], 680, y + 33);
      });

      // Bottom Warning Strip
      ctx.fillStyle = '#fae5e5';
      ctx.fillRect(240, h - 66, w - 270, 44);
      ctx.strokeStyle = '#df9a9a';
      ctx.lineWidth = 2;
      ctx.strokeRect(240, h - 66, w - 270, 44);
      ctx.fillStyle = '#8f1f1f';
      ctx.font = '700 18px sans-serif';
      ctx.fillText('EKRAN ODBLOKOWANY  ·  BRAK BLOKADY SESJI (WIN + L)', 262, h - 38);
    }, maxAniso);
  }

  function createStickyNoteTexture(maxAniso) {
    return makeCanvasTexture(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#f5dc6e';
      ctx.fillRect(0, 0, w, h);

      // Subtle adhesive top band
      ctx.fillStyle = 'rgba(130, 102, 18, 0.14)';
      ctx.fillRect(0, 0, w, 66);

      // Subtle paper border
      ctx.strokeStyle = 'rgba(120, 96, 20, 0.22)';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, w - 6, h - 6);

      ctx.fillStyle = '#33280e';
      ctx.font = '700 42px sans-serif';
      ctx.fillText('HASŁO VPN:', 42, 162);

      ctx.fillStyle = '#161105';
      ctx.font = '700 60px monospace';
      ctx.fillText('Alba2026!', 42, 252);

      ctx.strokeStyle = 'rgba(51, 40, 14, 0.26)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(42, 300);
      ctx.lineTo(w - 42, 300);
      ctx.stroke();

      ctx.fillStyle = '#2d230c';
      ctx.font = '700 46px monospace';
      ctx.fillText('PIN: 4829', 42, 376);

      ctx.fillStyle = '#5a481e';
      ctx.font = '600 32px sans-serif';
      ctx.fillText('Logowanie / Poczta', 42, 444);
    }, maxAniso);
  }

  function createContractTexture(maxAniso) {
    return makeCanvasTexture(640, 840, (ctx, w, h) => {
      ctx.fillStyle = '#fbfcfd';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#cbd6e0';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, w - 24, h - 24);

      // Corporate navy header banner
      ctx.fillStyle = '#003f63';
      ctx.fillRect(46, 52, w - 92, 74);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px sans-serif';
      ctx.fillText('UMOWA POUFNA · RODO', 76, 99);

      // Confidential stamp box
      ctx.fillStyle = '#fdecec';
      ctx.fillRect(46, 150, w - 92, 54);
      ctx.strokeStyle = '#d48a8a';
      ctx.lineWidth = 3;
      ctx.strokeRect(46, 150, w - 92, 54);
      ctx.fillStyle = '#9b2222';
      ctx.font = '700 24px monospace';
      ctx.fillText('DANE OSOBOWE KLIENTA', 72, 186);

      // Highlighted personal data lines
      ctx.fillStyle = '#142433';
      ctx.font = '700 26px monospace';
      ctx.fillText('PESEL:   86041209341', 50, 260);
      ctx.fillText('DOWÓD:   CXY 481920', 50, 308);
      ctx.fillText('KONTO:   49 1020 4412...', 50, 356);

      // Divider
      ctx.fillStyle = '#d3dde6';
      ctx.fillRect(46, 392, w - 92, 3);

      // Body paragraphs
      ctx.fillStyle = '#9eb0bf';
      for (let i = 0; i < 10; i++) {
        const y = 428 + i * 32;
        const barW = i % 3 === 2 ? 320 : w - 100;
        ctx.fillRect(48, y, barW, 13);
      }

      // Signature block
      ctx.strokeStyle = '#3c5264';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(330, 768);
      ctx.lineTo(580, 768);
      ctx.stroke();
      ctx.fillStyle = '#536878';
      ctx.font = '600 20px sans-serif';
      ctx.fillText('Podpis strony umowy', 362, 798);
    }, maxAniso);
  }

  function createFinancialFolderTexture(maxAniso) {
    return makeCanvasTexture(768, 600, (ctx, w, h) => {
      ctx.fillStyle = '#fbfaf6';
      ctx.fillRect(0, 0, w, h);

      // Book spine shadow down the middle
      const grad = ctx.createLinearGradient(w / 2 - 22, 0, w / 2 + 22, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, 'rgba(15,28,40,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(w / 2 - 22, 0, 44, h);

      // Left page: Financial summary
      ctx.fillStyle = '#003f63';
      ctx.font = '700 26px sans-serif';
      ctx.fillText('RAPORT FINANSOWY', 34, 64);

      ctx.fillStyle = '#992222';
      ctx.font = '700 20px monospace';
      ctx.fillText('POUFNE · ZARZĄD Q4', 34, 100);

      ctx.fillStyle = '#1b2c3b';
      ctx.font = '700 22px monospace';
      ctx.fillText('Przychód: 4.82 mln', 34, 168);
      ctx.fillText('Marża B2B: 31.4%', 34, 212);
      ctx.fillText('Płace IT:  184 tys.', 34, 256);
      ctx.fillText('Premie:    62 tys.', 34, 300);

      // Bar chart
      const bars = [94, 146, 122, 184];
      bars.forEach((bh, i) => {
        ctx.fillStyle = i === 3 ? '#003f63' : '#6c95b0';
        ctx.fillRect(42 + i * 72, 540 - bh, 46, bh);
      });
      ctx.strokeStyle = '#9db0be';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(32, 542);
      ctx.lineTo(344, 542);
      ctx.stroke();

      // Right page: Budget table
      ctx.fillStyle = '#102130';
      ctx.font = '700 24px sans-serif';
      ctx.fillText('Zestawienie kosztów', w / 2 + 34, 64);

      for (let i = 0; i < 9; i++) {
        const y = 100 + i * 50;
        ctx.fillStyle = i % 2 === 0 ? '#e9eff5' : '#ffffff';
        ctx.fillRect(w / 2 + 30, y, w / 2 - 60, 38);
        ctx.fillStyle = '#4e6578';
        ctx.fillRect(w / 2 + 44, y + 13, 138, 12);
        ctx.fillStyle = '#003f63';
        ctx.fillRect(w - 126, y + 13, 72, 12);
      }
    }, maxAniso);
  }

  function createShredderWindowTexture(maxAniso) {
    return makeCanvasTexture(128, 320, (ctx, w, h) => {
      ctx.fillStyle = '#253442';
      ctx.fillRect(0, 0, w, h);
      // Stylized shredded paper strips at bottom half of viewing window
      ctx.fillStyle = '#dbe4ec';
      for (let i = 0; i < 24; i++) {
        const x = 8 + (i * 19) % (w - 22);
        const y = 165 + (i * 13) % 135;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(((i % 5) - 2) * 0.14);
        ctx.fillRect(0, 0, 10, 48);
        ctx.restore();
      }
    }, maxAniso);
  }

  /* ------------------------------------------------------------------------
     Theme Palettes (Sculpted, Balanced Studio Lighting — zero blown-out white)
     ------------------------------------------------------------------------ */

  function getThemePalette(theme) {
    if (theme === 'dark') {
      return {
        isDark: true,
        bg: 0x091622,
        floor: 0x0c1c2b,
        wall: 0x102334,
        deskLeg: 0x1b2f42,
        deskMat: 0x1a2c3d,
        ambientColor: 0x9bb8d3,
        ambientIntensity: 0.42,
        hemiSky: 0x6f96ba,
        hemiGround: 0x0a1520,
        hemiIntensity: 0.45,
        keyColor: 0xfff5e8,
        keyIntensity: 0.92,
        fillColor: 0x4b7ba0,
        fillIntensity: 0.34,
      };
    }
    return {
      isDark: false,
      bg: 0xe6edf3,
      floor: 0xdbe4ec,
      wall: 0xd0dce6,
      deskLeg: 0x263849,
      deskMat: 0x233749,
      ambientColor: 0xf7fbff,
      ambientIntensity: 0.44,
      hemiSky: 0xffffff,
      hemiGround: 0xb9c7d4,
      hemiIntensity: 0.46,
      keyColor: 0xfffaf0,
      keyIntensity: 0.88,
      fillColor: 0xb8d7ef,
      fillIntensity: 0.28,
    };
  }

  /* ------------------------------------------------------------------------
     Build All 8 Interactive Objects + Context Props (Desk Top EXACTLY at y = 0)
     ------------------------------------------------------------------------ */

  function buildSceneContent(scene, palette, registerDisposable, maxAniso) {
    const THREE = window.THREE;

    const mat = (opts) => {
      const m = new THREE.MeshStandardMaterial({
        roughness: 0.78,
        metalness: 0.05,
        ...opts,
      });
      registerDisposable(m);
      return m;
    };

    const trackGeo = (g) => {
      registerDisposable(g);
      return g;
    };

    const woodLightTex = createWoodTexture(false, maxAniso);
    const woodDarkTex = createWoodTexture(true, maxAniso);
    registerDisposable(woodLightTex);
    registerDisposable(woodDarkTex);

    const sceneRefs = {
      floorMat: null,
      wallMat: null,
      deskTopMat: null,
      deskLegMat: null,
      deskMatMat: null,
      woodLightTex,
      woodDarkTex,
    };

    // Studio floor receiving crisp soft shadows
    const floorMat = mat({ color: palette.floor, roughness: 0.95, metalness: 0 });
    sceneRefs.floorMat = floorMat;
    const floor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(14, 64)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.24;
    floor.receiveShadow = true;
    scene.add(floor);

    // Architectural studio back wall
    const wallMat = mat({ color: palette.wall, roughness: 0.96, metalness: 0 });
    sceneRefs.wallMat = wallMat;
    const backWall = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(8.4, 3.4, 0.14, 0.02, 2)), wallMat);
    backWall.position.set(0, 0.46, -2.05);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Subtle horizontal architectural molding line on back wall
    const trimMat = mat({ color: palette.deskLeg, roughness: 0.85, metalness: 0.1 });
    const wallTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.4, 0.04, 0.16)), trimMat);
    wallTrim.position.set(0, -1.22, -2.04);
    scene.add(wallTrim);

    // Desk top: EXACT thickness 0.10, centered at y = -0.05 -> TOP FACE IS EXACTLY y = 0.000!
    const deskTopMat = mat({
      map: palette.isDark ? woodDarkTex : woodLightTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.02,
    });
    const deskLegMat = mat({ color: palette.deskLeg, roughness: 0.58, metalness: 0.24 });
    const deskMatMat = mat({ color: palette.deskMat, roughness: 0.88, metalness: 0.02 });
    sceneRefs.deskTopMat = deskTopMat;
    sceneRefs.deskLegMat = deskLegMat;
    sceneRefs.deskMatMat = deskMatMat;

    const deskTop = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(3.8, 0.1, 1.9, 0.022, 3)), deskTopMat);
    deskTop.position.set(0, -0.05, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    scene.add(deskTop);

    // Under-desk steel support apron
    const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.3, 0.05, 1.44)), deskLegMat);
    apron.position.set(0, -0.125, 0);
    apron.castShadow = true;
    scene.add(apron);

    // Desk steel legs
    const legGeo = trackGeo(createRoundedBoxGeometry(0.075, 1.14, 0.075, 0.014, 2));
    [
      [-1.7, -0.67, -0.76],
      [-1.7, -0.67, 0.76],
      [1.7, -0.67, -0.76],
      [1.7, -0.67, 0.76],
    ].forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(legGeo, deskLegMat);
      leg.position.set(x, y, z);
      leg.castShadow = true;
      leg.receiveShadow = true;
      scene.add(leg);
    });

    const sideBarGeo = trackGeo(createRoundedBoxGeometry(0.055, 0.05, 1.56, 0.01, 2));
    [-1.7, 1.7].forEach((x) => {
      const bar = new THREE.Mesh(sideBarGeo, deskLegMat);
      bar.position.set(x, -1.21, 0);
      bar.receiveShadow = true;
      scene.add(bar);
    });

    // Dark slate desk mat sitting cleanly ON TOP of y = 0 (top at y = 0.010)
    const deskMatMesh = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.56, 0.008, 0.82, 0.003, 2)), deskMatMat);
    deskMatMesh.position.set(-0.04, 0.006, 0.34);
    deskMatMesh.receiveShadow = true;
    scene.add(deskMatMesh);

    // Detailed stylized keyboard + mouse (context props, crisp non-blown-out tones)
    const kbTrayMat = mat({ color: 0x3b4d5e, roughness: 0.55, metalness: 0.2 });
    const kbKeyMat = mat({ color: 0xd6e0e8, roughness: 0.72, metalness: 0.04 });
    const kbAccentKeyMat = mat({ color: 0x003f63, roughness: 0.65, metalness: 0.08 });
    const kbGroup = new THREE.Group();

    const kbBase = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.84, 0.024, 0.28, 0.008, 2)), kbTrayMat);
    kbBase.position.y = 0.012;
    kbBase.castShadow = true;
    kbBase.receiveShadow = true;
    kbGroup.add(kbBase);

    // Individual stylized keycap clusters for crisp visual richness
    const rowZ = [-0.086, -0.03, 0.026, 0.082];
    rowZ.forEach((kz, rIdx) => {
      const cols = rIdx === 3 ? 7 : 12;
      const startX = -0.37;
      const stepX = 0.74 / cols;
      for (let c = 0; c < cols; c++) {
        const isSpace = rIdx === 3 && c === 3;
        const isAccent = (rIdx === 0 && c === 0) || (rIdx === 2 && c === cols - 1);
        const kw = isSpace ? stepX * 2.4 : stepX * 0.84;
        const keyGeo = trackGeo(new THREE.BoxGeometry(kw, 0.014, 0.042));
        const key = new THREE.Mesh(keyGeo, isAccent ? kbAccentKeyMat : kbKeyMat);
        key.position.set(startX + (c + 0.5) * stepX, 0.028, kz);
        key.castShadow = true;
        key.receiveShadow = true;
        kbGroup.add(key);
      }
    });
    kbGroup.position.set(-0.14, 0.011, 0.42);
    scene.add(kbGroup);

    // Sculpted mouse with dark scroll wheel
    const mouseGroup = new THREE.Group();
    const mouseBody = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.115, 0.036, 0.175, 0.018, 3)), kbKeyMat);
    mouseBody.position.y = 0.018;
    mouseBody.castShadow = true;
    mouseBody.receiveShadow = true;
    mouseGroup.add(mouseBody);
    const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.022, 12)), kbTrayMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.034, -0.04);
    mouseGroup.add(wheel);
    mouseGroup.position.set(0.46, 0.011, 0.43);
    scene.add(mouseGroup);

    // Small decorative succulent pot in far back-right corner (matte terracotta/stone)
    const potGroup = new THREE.Group();
    const pot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.082, 0.16, 20)),
      mat({ color: 0xc9bfb2, roughness: 0.88 })
    );
    pot.position.y = 0.08;
    pot.castShadow = true;
    pot.receiveShadow = true;
    potGroup.add(pot);
    const soil = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.096, 0.096, 0.02, 16)),
      mat({ color: 0x453528, roughness: 0.96 })
    );
    soil.position.y = 0.155;
    potGroup.add(soil);
    const leafMat = mat({ color: 0x357d63, roughness: 0.76 });
    const leafGeo = trackGeo(new THREE.ConeGeometry(0.044, 0.145, 8));
    [
      [0, 0.22, 0, 0, 0],
      [0.044, 0.2, 0.02, 0.35, -0.25],
      [-0.044, 0.2, 0.03, 0.3, 0.35],
      [0.01, 0.2, -0.046, -0.35, 0.1],
      [-0.03, 0.19, -0.03, -0.25, 0.3],
    ].forEach(([lx, ly, lz, rx, rz]) => {
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(lx, ly, lz);
      leaf.rotation.set(rx, 0, rz);
      leaf.castShadow = true;
      potGroup.add(leaf);
    });
    potGroup.position.set(1.52, 0.002, -0.62);
    scene.add(potGroup);

    /* ----------------------------------------------------------------------
       Interactive Objects Registry (8 items: 5 mistakes + 3 safe)
       ---------------------------------------------------------------------- */
    const interactiveMap = new Map();

    function registerInteractive(itemId, group, anchorOffset, extraMaterials) {
      group.userData.deskItemId = itemId;
      group.traverse((child) => {
        if (child.isMesh) {
          child.userData.deskItemId = itemId;
          if (!child.userData.isHitBox) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        }
      });
      scene.add(group);
      interactiveMap.set(itemId, {
        id: itemId,
        group,
        anchorOffset: anchorOffset || new THREE.Vector3(0, 0.2, 0),
        materials: extraMaterials || [],
      });
    }

    // ----------------------------------------------------------------------
    // 1. MISTAKE: Yellow sticky note with VPN password on monitor bezel (desk-sticky)
    //    Uses dedicated PlaneGeometry on front face for exact 0..1 crisp UVs!
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const stickyBackMat = mat({ color: 0xe8cd5a, roughness: 0.88, metalness: 0 });
      const stickyTex = createStickyNoteTexture(maxAniso);
      registerDisposable(stickyTex);
      const stickyFaceMat = new THREE.MeshStandardMaterial({
        map: stickyTex,
        roughness: 0.86,
        metalness: 0,
      });
      registerDisposable(stickyFaceMat);

      const noteBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.27, 0.008)), stickyBackMat);
      g.add(noteBody);

      const noteFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.268, 0.268)), stickyFaceMat);
      noteFace.position.z = 0.0046;
      g.add(noteFace);

      // Mounted flush on right monitor bezel
      g.position.set(0.56, 0.37, -0.384);
      g.rotation.set(-0.01, 0.02, -0.07);
      registerInteractive('desk-sticky', g, new THREE.Vector3(0.15, 0.16, 0.04), [stickyBackMat, stickyFaceMat]);
    }

    // ----------------------------------------------------------------------
    // 2. MISTAKE: Unlocked Monitor with open client database (desk-monitor)
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const bezelMat = mat({ color: 0x1b2a38, roughness: 0.5, metalness: 0.22 });
      const standMat = mat({ color: 0x455a6c, roughness: 0.42, metalness: 0.36 });
      const screenTex = createMonitorScreenTexture(maxAniso);
      registerDisposable(screenTex);
      const screenMat = new THREE.MeshStandardMaterial({
        map: screenTex,
        roughness: 0.36,
        metalness: 0.02,
        emissive: new THREE.Color(0x0c1926),
        emissiveIntensity: 0.14,
      });
      registerDisposable(screenMat);

      const base = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.52, 0.024, 0.3, 0.008, 2)), standMat);
      base.position.set(0, 0.012, 0.02);
      g.add(base);

      const neck = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.11, 0.28, 0.048, 0.01, 2)), standMat);
      neck.position.set(0, 0.16, -0.05);
      neck.rotation.x = -0.08;
      g.add(neck);

      const frame = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.32, 0.82, 0.058, 0.018, 3)), bezelMat);
      frame.position.set(0, 0.58, 0);
      g.add(frame);

      // Crisp screen plane with exact 0..1 UV mapping
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.22, 0.72)), screenMat);
      screen.position.set(0, 0.585, 0.031);
      g.add(screen);

      g.position.set(-0.04, 0.002, -0.42);
      registerInteractive('desk-monitor', g, new THREE.Vector3(-0.62, 1.02, 0.05), [bezelMat, screenMat]);
    }

    // ----------------------------------------------------------------------
    // 3. MISTAKE: Loose printed contract with personal data (PESEL) (desk-contract)
    //    Sitting cleanly ON TOP of y = 0 with fanned stack + metallic clip!
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const underPaperMat = mat({ color: 0xe3e9ef, roughness: 0.9, metalness: 0 });
      const midPaperMat = mat({ color: 0xedf2f6, roughness: 0.88, metalness: 0 });
      const contractTex = createContractTexture(maxAniso);
      registerDisposable(contractTex);
      const topFaceMat = new THREE.MeshStandardMaterial({
        map: contractTex,
        roughness: 0.84,
        metalness: 0,
      });
      registerDisposable(topFaceMat);

      const sheet1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.008, 0.82)), underPaperMat);
      sheet1.position.set(0.02, 0.004, 0.015);
      sheet1.rotation.y = 0.12;
      g.add(sheet1);

      const sheet2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.008, 0.82)), midPaperMat);
      sheet2.position.set(-0.01, 0.012, -0.008);
      sheet2.rotation.y = 0.04;
      g.add(sheet2);

      const topSheetGroup = new THREE.Group();
      topSheetGroup.position.set(0, 0.02, 0);
      topSheetGroup.rotation.y = -0.05;

      const sheetTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.009, 0.82)), midPaperMat);
      topSheetGroup.add(sheetTop);

      // Child PlaneGeometry aligned 100% with sheetTop
      const printFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.616, 0.816)), topFaceMat);
      printFace.rotation.x = -Math.PI / 2;
      printFace.position.y = 0.0052;
      topSheetGroup.add(printFace);

      // Metallic silver paperclip in top-left corner of stack
      const clipMat = mat({ color: 0x8ea0b0, roughness: 0.3, metalness: 0.72 });
      const clip = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.032, 0.008, 0.095, 0.003, 2)), clipMat);
      clip.position.set(-0.22, 0.009, -0.34);
      clip.rotation.y = -0.14;
      topSheetGroup.add(clip);

      g.add(topSheetGroup);

      g.position.set(-1.2, 0.002, 0.24);
      registerInteractive('desk-contract', g, new THREE.Vector3(-0.24, 0.12, -0.36), [topFaceMat, midPaperMat]);
    }

    // ----------------------------------------------------------------------
    // 4. MISTAKE: Unknown USB flash drive next to keyboard (desk-usb)
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const bodyMat = mat({ color: 0x004e7a, roughness: 0.46, metalness: 0.16 });
      const metalMat = mat({ color: 0xbac7d2, roughness: 0.28, metalness: 0.7 });
      const capBandMat = mat({ color: 0x3ee0a8, roughness: 0.48, metalness: 0.08 });

      const body = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.2, 0.044, 0.09, 0.01, 2)), bodyMat);
      body.position.set(0, 0.022, 0);
      g.add(body);

      const band = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.024, 0.046, 0.092, 0.004, 1)), capBandMat);
      band.position.set(-0.07, 0.023, 0);
      g.add(band);

      const plug = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.076, 0.024, 0.056)), metalMat);
      plug.position.set(0.132, 0.022, 0);
      g.add(plug);

      // Generous invisible hit box for effortless clicking
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      registerDisposable(hitMat);
      const hitBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.16, 0.26)), hitMat);
      hitBox.position.set(0.02, 0.06, 0);
      hitBox.userData.isHitBox = true;
      g.add(hitBox);

      g.position.set(-0.62, 0.011, 0.08);
      g.rotation.y = 0.45;
      registerInteractive('desk-usb', g, new THREE.Vector3(0, 0.14, 0), [bodyMat, metalMat]);
    }

    // ----------------------------------------------------------------------
    // 5. MISTAKE: Open financial folder / notebook left unattended (desk-folder)
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const coverMat = mat({ color: 0x1c3549, roughness: 0.72, metalness: 0.08 });
      const pageEdgeMat = mat({ color: 0xe6e3da, roughness: 0.88, metalness: 0 });
      const finTex = createFinancialFolderTexture(maxAniso);
      registerDisposable(finTex);
      const pagesFaceMat = new THREE.MeshStandardMaterial({
        map: finTex,
        roughness: 0.84,
        metalness: 0,
      });
      registerDisposable(pagesFaceMat);

      // Navy hard-cover folder base (clearly frames the open pages)
      const cover = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.92, 0.016, 0.68, 0.006, 2)), coverMat);
      cover.position.set(0, 0.008, 0);
      g.add(cover);

      const pageBlock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.018, 0.62)), pageEdgeMat);
      pageBlock.position.set(0, 0.022, 0);
      g.add(pageBlock);

      // Crisp PlaneGeometry top face for charts & tables
      const pagesFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.836, 0.616)), pagesFaceMat);
      pagesFace.rotation.x = -Math.PI / 2;
      pagesFace.position.set(0, 0.0318, 0);
      g.add(pagesFace);

      // Unified pen group resting cleanly on top of open folder
      const penGroup = new THREE.Group();
      const penMat = mat({ color: 0x1b3347, roughness: 0.42, metalness: 0.35 });
      const clipMat = mat({ color: 0xb8c5d0, roughness: 0.3, metalness: 0.7 });
      const pen = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.01, 0.36, 12)), penMat);
      pen.rotation.z = Math.PI / 2;
      penGroup.add(pen);
      const penTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.01, 0.044, 10)), clipMat);
      penTip.rotation.z = -Math.PI / 2;
      penTip.position.x = 0.2;
      penGroup.add(penTip);
      penGroup.position.set(0.14, 0.044, 0.06);
      penGroup.rotation.y = 0.48;
      g.add(penGroup);

      g.position.set(1.22, 0.002, 0.24);
      g.rotation.y = -0.16;
      registerInteractive('desk-folder', g, new THREE.Vector3(0.34, 0.14, -0.26), [coverMat, pagesFaceMat]);
    }

    // ----------------------------------------------------------------------
    // 6. SAFE: Locked under-desk pedestal drawer cabinet (key removed) (desk-drawer)
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const cabMat = mat({ color: 0xb8c5d0, roughness: 0.65, metalness: 0.14 });
      const frontMat = mat({ color: 0xcfd9e2, roughness: 0.62, metalness: 0.1 });
      const handleMat = mat({ color: 0x2a3d4f, roughness: 0.42, metalness: 0.4 });
      const lockMat = mat({ color: 0x455869, roughness: 0.35, metalness: 0.6 });

      const body = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.86, 0.96, 1.06, 0.022, 2)), cabMat);
      body.position.set(0, 0.52, 0);
      g.add(body);

      // Caster wheels
      const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 12));
      [
        [-0.32, 0.032, 0.38],
        [0.32, 0.032, 0.38],
        [-0.32, 0.032, -0.38],
        [0.32, 0.032, -0.38],
      ].forEach(([wx, wy, wz]) => {
        const w = new THREE.Mesh(wheelGeo, handleMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, wy, wz);
        g.add(w);
      });

      // 3 distinct drawer fronts + sculpted pulls
      [0.21, 0.52, 0.83].forEach((dy) => {
        const drawer = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.76, 0.26, 0.036, 0.008, 2)), frontMat);
        drawer.position.set(0, dy, 0.53);
        g.add(drawer);

        const handle = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.24, 0.028, 0.032, 0.007, 2)), handleMat);
        handle.position.set(0, dy + 0.04, 0.56);
        g.add(handle);
      });

      // Closed lock cylinder (key removed)
      const lockCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 16)), lockMat);
      lockCyl.rotation.x = Math.PI / 2;
      lockCyl.position.set(0.28, 0.87, 0.555);
      g.add(lockCyl);

      g.position.set(1.12, -1.24, 0.14);
      registerInteractive('desk-drawer', g, new THREE.Vector3(0, 0.84, 0.6), [cabMat, frontMat]);
    }

    // ----------------------------------------------------------------------
    // 7. SAFE: Coffee mug positioned safely away from equipment (desk-mug)
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const coasterMat = mat({ color: 0x8f6f4c, roughness: 0.92, metalness: 0 });
      const mugMat = mat({ color: 0xd5dee6, roughness: 0.42, metalness: 0.06 });
      const rimMat = mat({ color: 0x003f63, roughness: 0.5, metalness: 0.08 });
      const coffeeMat = mat({ color: 0x3b2314, roughness: 0.24, metalness: 0.05 });

      const coaster = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 28)), coasterMat);
      coaster.position.y = 0.009;
      g.add(coaster);

      const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.106, 0.094, 0.22, 28)), mugMat);
      cup.position.y = 0.128;
      g.add(cup);

      // Subtle Euronet navy band around ceramic mug so it reads clearly against bright desk
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.103, 0.101, 0.04, 28)), rimMat);
      band.position.y = 0.145;
      g.add(band);

      const liquid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.092, 0.092, 0.01, 24)), coffeeMat);
      liquid.position.y = 0.228;
      g.add(liquid);

      const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.062, 0.017, 12, 24, Math.PI)), mugMat);
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.104, 0.132, 0);
      g.add(handle);

      g.position.set(-1.52, 0.002, -0.52);
      g.rotation.y = 0.35;
      registerInteractive('desk-mug', g, new THREE.Vector3(0, 0.3, 0), [mugMat, coasterMat]);
    }

    // ----------------------------------------------------------------------
    // 8. SAFE: Paper shredder standing next to the desk (desk-shredder)
    // ----------------------------------------------------------------------
    {
      const g = new THREE.Group();
      const binMat = mat({ color: 0x263848, roughness: 0.64, metalness: 0.18 });
      const topMat = mat({ color: 0x162430, roughness: 0.52, metalness: 0.24 });
      const slotMat = mat({ color: 0x050a0f, roughness: 0.92 });
      const shredTex = createShredderWindowTexture(maxAniso);
      registerDisposable(shredTex);
      const winMat = new THREE.MeshStandardMaterial({
        map: shredTex,
        roughness: 0.35,
        metalness: 0.1,
      });
      registerDisposable(winMat);
      const ledMat = mat({
        color: 0x3ee0a8,
        roughness: 0.35,
        emissive: new THREE.Color(0x1f7a58),
        emissiveIntensity: 0.45,
      });

      const bin = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.58, 0.74, 0.46, 0.025, 2)), binMat);
      bin.position.y = 0.37;
      g.add(bin);

      const head = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.6, 0.15, 0.48, 0.022, 2)), topMat);
      head.position.y = 0.79;
      g.add(head);

      const slot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.016, 0.044)), slotMat);
      slot.position.set(0, 0.868, 0.02);
      g.add(slot);

      // Front viewing window showing shredded paper strips
      const viewWin = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.14, 0.36)), winMat);
      viewWin.position.set(0, 0.38, 0.232);
      g.add(viewWin);

      const led = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 14)), ledMat);
      led.position.set(0.21, 0.87, 0.13);
      g.add(led);

      g.position.set(-2.38, -1.24, -0.02);
      g.rotation.y = 0.3;
      registerInteractive('desk-shredder', g, new THREE.Vector3(0, 0.98, 0.05), [binMat, topMat]);
    }

    return { interactiveMap, sceneRefs };
  }

  /* ------------------------------------------------------------------------
     Mount / Unmount Lifecycle
     ------------------------------------------------------------------------ */

  function unmount() {
    if (!activeInstance) return;
    try {
      activeInstance.destroy();
    } catch {
      // Ignore cleanup errors
    }
    activeInstance = null;
  }

  function mount(container, { items, checkedIds, activeItemId, onSelectItem }) {
    unmount();
    if (!container) return { ok: false, reason: 'no-container' };

    const THREE = window.THREE;
    if (!THREE) {
      return { ok: false, reason: 'no-three' };
    }

    const canvasHost = container.querySelector('[data-desk3d-canvas]');
    const pinsLayer = container.querySelector('[data-desk3d-pins]');
    const tooltipEl = container.querySelector('[data-desk3d-tooltip]');
    if (!canvasHost) return { ok: false, reason: 'no-canvas-host' };

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return { ok: false, reason: 'no-webgl' };
    }

    const disposables = [];
    const registerDisposable = (obj) => disposables.push(obj);

    const itemLookup = Object.fromEntries(items.map((it) => [it.id, it]));
    const currentState = {
      checkedSet: new Set(Array.isArray(checkedIds) ? checkedIds : []),
      activeItemId: activeItemId || null,
      hoveredId: null,
    };

    const getTheme = () =>
      document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

    let palette = getThemePalette(getTheme());

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bg);

    const rect = canvasHost.getBoundingClientRect();
    const initW = Math.max(rect.width || 720, 320);
    const initH = Math.max(rect.height || 460, 320);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if ('outputEncoding' in renderer && THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }
    if ('toneMapping' in renderer && THREE.ACESFilmicToneMapping) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.02;
    }
    canvasHost.innerHTML = '';
    canvasHost.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities?.getMaxAnisotropy
      ? renderer.capabilities.getMaxAnisotropy()
      : 8;

    // Standing-at-desk perspective camera
    const DEFAULT_CAM_POS = new THREE.Vector3(0.06, 2.38, 3.68);
    const DEFAULT_TARGET = new THREE.Vector3(-0.14, 0.04, 0.02);

    const camera = new THREE.PerspectiveCamera(39, initW / initH, 0.1, 40);
    camera.position.copy(DEFAULT_CAM_POS);
    camera.lookAt(DEFAULT_TARGET);

    // Balanced, sculpted 3-point studio lighting (zero blown-out highlights)
    const ambientLight = new THREE.AmbientLight(palette.ambientColor, palette.ambientIntensity);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(palette.hemiSky, palette.hemiGround, palette.hemiIntensity);
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(palette.keyColor, palette.keyIntensity);
    keyLight.position.set(3.4, 5.8, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -4.2;
    keyLight.shadow.camera.right = 4.2;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -3.6;
    keyLight.shadow.bias = -0.00035;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(palette.fillColor, palette.fillIntensity);
    fillLight.position.set(-4.2, 2.8, 1.8);
    scene.add(fillLight);

    // Build stylized desk diorama
    const { interactiveMap, sceneRefs } = buildSceneContent(scene, palette, registerDisposable, maxAniso);

    // OrbitControls — camera moves ONLY when dragging (left mouse / touch) or zooming
    let controls = null;
    if (typeof THREE.OrbitControls === 'function') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.target.copy(DEFAULT_TARGET);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.enableZoom = true;
      controls.minDistance = 2.9;
      controls.maxDistance = 5.4;
      controls.minPolarAngle = Math.PI * 0.15;
      controls.maxPolarAngle = Math.PI * 0.44;
      controls.minAzimuthAngle = -Math.PI * 0.36;
      controls.maxAzimuthAngle = Math.PI * 0.36;
      controls.rotateSpeed = 0.65;
      controls.zoomSpeed = 0.45;
      controls.update();
    }

    let isPointerDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let resetAnim = null;
    const pulseAnims = new Map(); // itemId -> { startTime, duration }
    const ringAnims = []; // { mesh, mat, startTime, duration, baseScale }
    const reducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function triggerSuccessAnimation(itemId) {
      if (reducedMotion) return;
      const entry = interactiveMap.get(itemId);
      const item = itemLookup[itemId];
      if (!entry || !item) return;

      const now = performance.now();

      // Subtle tactile scale-pop on found mistake
      if (item.isMistake) {
        pulseAnims.set(itemId, { startTime: now, duration: 380 });

        // Clean expanding mint confirmation ring around the spotted object
        const ringGeo = new THREE.RingGeometry(0.14, 0.19, 32);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0x3ee0a8,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.copy(entry.group.position).add(entry.anchorOffset.clone().multiplyScalar(0.55));
        if (itemId === 'desk-sticky' || itemId === 'desk-monitor') {
          ring.position.z += 0.08;
        } else {
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = Math.max(ring.position.y, 0.04);
        }
        scene.add(ring);
        ringAnims.push({ mesh: ring, geo: ringGeo, mat: ringMat, startTime: now, duration: 540 });
      }

      // Pop the corresponding 2D pin
      const pin = pinEls.get(itemId);
      if (pin) {
        pin.classList.remove('is-popping');
        void pin.offsetWidth;
        pin.classList.add('is-popping');
      }
    }

    // 2D-projected HTML pins
    const pinEls = new Map();
    if (pinsLayer) {
      pinsLayer.innerHTML = '';
      items.forEach((it) => {
        const el = document.createElement('span');
        el.className = 'desk3d-pin tabular';
        el.textContent = String(it.num);
        pinsLayer.appendChild(el);
        pinEls.set(it.id, el);
      });
    }

    function applyVisualStates() {
      interactiveMap.forEach((entry, id) => {
        const item = itemLookup[id];
        const isChecked = currentState.checkedSet.has(id);
        const isHovered = currentState.hoveredId === id;
        const isActive = currentState.activeItemId === id;

        // Intuitive matte tint: green/emerald when a target mistake is spotted, calm neutral for safe items
        let emissiveHex = 0x000000;
        let emissiveInt = 0;

        if (isChecked) {
          if (item.isMistake) {
            emissiveHex = 0x166e4e;
            emissiveInt = isHovered || isActive ? 0.24 : 0.14;
          } else {
            emissiveHex = 0x1c3a52;
            emissiveInt = isHovered || isActive ? 0.14 : 0.06;
          }
        } else if (isHovered) {
          emissiveHex = 0x164c70;
          emissiveInt = 0.18;
        }

        entry.materials.forEach((m) => {
          if (!m || !m.emissive) return;
          if (id === 'desk-monitor' && m.map) {
            m.emissive.setHex(isChecked ? 0x12382b : isHovered ? 0x142c40 : 0x0c1926);
            m.emissiveIntensity = isHovered ? 0.2 : 0.14;
          } else {
            m.emissive.setHex(emissiveHex);
            m.emissiveIntensity = emissiveInt;
          }
        });

        const pin = pinEls.get(id);
        if (pin) {
          pin.textContent = isChecked ? (item.isMistake ? '✓' : '·') : String(item.num);
          pin.classList.toggle('is-found', isChecked && item.isMistake);
          pin.classList.toggle('is-safe', isChecked && !item.isMistake);
          pin.classList.toggle('is-active', isActive || isHovered);
        }
      });
    }

    function applyThemeColors() {
      palette = getThemePalette(getTheme());
      scene.background.setHex(palette.bg);
      if (sceneRefs.floorMat) sceneRefs.floorMat.color.setHex(palette.floor);
      if (sceneRefs.wallMat) sceneRefs.wallMat.color.setHex(palette.wall);
      if (sceneRefs.deskTopMat) {
        sceneRefs.deskTopMat.map = palette.isDark ? sceneRefs.woodDarkTex : sceneRefs.woodLightTex;
        sceneRefs.deskTopMat.needsUpdate = true;
      }
      if (sceneRefs.deskLegMat) sceneRefs.deskLegMat.color.setHex(palette.deskLeg);
      if (sceneRefs.deskMatMat) sceneRefs.deskMatMat.color.setHex(palette.deskMat);
      ambientLight.color.setHex(palette.ambientColor);
      ambientLight.intensity = palette.ambientIntensity;
      hemiLight.color.setHex(palette.hemiSky);
      hemiLight.groundColor.setHex(palette.hemiGround);
      hemiLight.intensity = palette.hemiIntensity;
      keyLight.color.setHex(palette.keyColor);
      keyLight.intensity = palette.keyIntensity;
      fillLight.color.setHex(palette.fillColor);
      fillLight.intensity = palette.fillIntensity;
    }

    // Raycasting for hover & click
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const interactiveGroups = Array.from(interactiveMap.values()).map((v) => v.group);

    function pickItemAtClientXY(clientX, clientY) {
      const box = renderer.domElement.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      pointerNdc.x = ((clientX - box.left) / box.width) * 2 - 1;
      pointerNdc.y = -((clientY - box.top) / box.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactiveGroups, true);
      for (let i = 0; i < hits.length; i++) {
        const hitId = hits[i].object?.userData?.deskItemId;
        if (hitId && interactiveMap.has(hitId)) return hitId;
      }
      return null;
    }

    function updateTooltip(itemId, clientX, clientY) {
      if (!tooltipEl) return;
      if (!itemId) {
        tooltipEl.classList.remove('is-visible');
        return;
      }
      const item = itemLookup[itemId];
      if (!item) return;
      const box = container.getBoundingClientRect();
      const x = Math.min(Math.max(clientX - box.left + 14, 12), box.width - 230);
      const y = Math.max(clientY - box.top - 38, 48);
      const checked = currentState.checkedSet.has(itemId);
      const suffix = checked ? (item.isMistake ? ' · ✓ Wykryto błąd' : ' · Bezpieczny') : '';
      tooltipEl.textContent = `${item.num}. ${item.title}${suffix}`;
      tooltipEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      tooltipEl.classList.add('is-visible');
    }

    const onPointerDown = (e) => {
      isPointerDragging = true;
      resetAnim = null;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e) => {
      if (isPointerDragging) {
        if (tooltipEl) tooltipEl.classList.remove('is-visible');
        return;
      }

      const hitId = pickItemAtClientXY(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      if (hitId !== currentState.hoveredId) {
        currentState.hoveredId = hitId;
        applyVisualStates();
      }
      updateTooltip(hitId, e.clientX, e.clientY);
    };

    const onPointerUp = (e) => {
      if (!isPointerDragging) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      isPointerDragging = false;
      const hitId = pickItemAtClientXY(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      if (dist < 6 && hitId && typeof onSelectItem === 'function') {
        onSelectItem(hitId);
      }
    };

    const onPointerLeave = () => {
      isPointerDragging = false;
      if (currentState.hoveredId) {
        currentState.hoveredId = null;
        applyVisualStates();
      }
      if (tooltipEl) tooltipEl.classList.remove('is-visible');
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    const handleResize = () => {
      const r = canvasHost.getBoundingClientRect();
      if (!r.width || !r.height) return;
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
      renderer.setSize(r.width, r.height);
    };

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(canvasHost);
    } else {
      window.addEventListener('resize', handleResize);
    }

    const themeObserver = new MutationObserver(applyThemeColors);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    function resetView() {
      resetAnim = {
        startTime: performance.now(),
        duration: 380,
        fromPos: camera.position.clone(),
        fromTarget: controls ? controls.target.clone() : DEFAULT_TARGET.clone(),
      };
    }

    const projVec = new THREE.Vector3();
    function updatePins() {
      if (!pinsLayer) return;
      const w = canvasHost.clientWidth;
      const h = canvasHost.clientHeight;
      if (!w || !h) return;

      interactiveMap.forEach((entry, id) => {
        const pin = pinEls.get(id);
        if (!pin) return;
        projVec.copy(entry.group.position).add(entry.anchorOffset);
        projVec.project(camera);
        if (projVec.z > 1) {
          pin.style.opacity = '0';
          return;
        }
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        pin.style.opacity = '1';
        pin.style.transform = `translate(${Math.round(sx)}px, ${Math.round(sy)}px) translate(-50%, -50%)`;
      });
    }

    applyVisualStates();

    let rafId = null;
    let alive = true;

    function animate(now) {
      if (!alive) return;
      rafId = requestAnimationFrame(animate);

      if (resetAnim) {
        const t = Math.min((now - resetAnim.startTime) / resetAnim.duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(resetAnim.fromPos, DEFAULT_CAM_POS, eased);
        if (controls) {
          controls.target.lerpVectors(resetAnim.fromTarget, DEFAULT_TARGET, eased);
        }
        if (t >= 1) resetAnim = null;
      }

      // Crisp scale-pop confirmation on found mistakes
      if (pulseAnims.size > 0) {
        pulseAnims.forEach((anim, id) => {
          const entry = interactiveMap.get(id);
          if (!entry) {
            pulseAnims.delete(id);
            return;
          }
          const t = Math.min((now - anim.startTime) / anim.duration, 1);
          const bump = Math.sin(t * Math.PI) * 0.065;
          entry.group.scale.setScalar(1 + bump);
          if (t >= 1) {
            entry.group.scale.setScalar(1);
            pulseAnims.delete(id);
          }
        });
      }

      // Expanding mint confirmation rings
      for (let i = ringAnims.length - 1; i >= 0; i--) {
        const r = ringAnims[i];
        const t = Math.min((now - r.startTime) / r.duration, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        r.mesh.scale.setScalar(0.75 + eased * 2.1);
        r.mat.opacity = (1 - eased) * 0.72;
        if (t >= 1) {
          scene.remove(r.mesh);
          r.geo.dispose();
          r.mat.dispose();
          ringAnims.splice(i, 1);
        }
      }

      if (controls) controls.update();

      renderer.render(scene, camera);
      updatePins();
    }

    rafId = requestAnimationFrame(animate);

    activeInstance = {
      container,
      syncState({ checkedIds: nextChecked, activeItemId: nextActive, triggerItemId }) {
        currentState.checkedSet = new Set(Array.isArray(nextChecked) ? nextChecked : []);
        currentState.activeItemId = nextActive || null;
        applyVisualStates();
        if (triggerItemId) {
          triggerSuccessAnimation(triggerItemId);
        }
      },
      resetView,
      destroy() {
        alive = false;
        if (rafId !== null) cancelAnimationFrame(rafId);
        ringAnims.forEach((r) => {
          scene.remove(r.mesh);
          r.geo.dispose();
          r.mat.dispose();
        });
        ringAnims.length = 0;
        themeObserver.disconnect();
        if (resizeObserver) resizeObserver.disconnect();
        else window.removeEventListener('resize', handleResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        if (controls) controls.dispose();
        disposables.forEach((d) => {
          try {
            if (d && typeof d.dispose === 'function') d.dispose();
          } catch {
            // ignore
          }
        });
        renderer.dispose();
        if (renderer.domElement.parentNode === canvasHost) {
          canvasHost.removeChild(renderer.domElement);
        }
      },
    };

    return { ok: true };
  }

  window.EuronetApp.Desk3D = {
    mount,
    unmount,
    syncState(payload) {
      if (activeInstance) activeInstance.syncState(payload);
    },
    resetView() {
      if (activeInstance) activeInstance.resetView();
    },
    isMountedOn(el) {
      return Boolean(activeInstance && activeInstance.container === el);
    },
  };
})();
