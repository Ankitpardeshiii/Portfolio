/* ==========================================
   MINECRAFT EARTH — LIVING VOXEL WORLD
   Detailed miniature Minecraft planet with:
   - Stepped mountains, snow peaks, cliffs & oceans
   - Varied Oak, Spruce, Birch, Jungle & Cherry trees
   - Recognizable Plains Village (houses, farm, well, lanterns, chimney smoke)
   - Deep Mine & Cave (wooden beams, rails, minecart, coal/iron/copper ore, torches)
   - Block-modeled Animals & Mobs (Cow, Pig, Sheep, Chicken, Wolf, Cat, Horse, Bee, Fish, Villager, Iron Golem, Creeper, Zombie)
   - Animated water, waterfall, clouds, birds & fireflies
   ========================================== */

(function () {
  'use strict';

  const BIOME_DATA = {
    village: {
      name: 'Plains Village',
      tag: 'LANDMARK · SETTLEMENT',
      icon: '🏘️',
      desc: 'A bustling Overworld village with oak-and-spruce houses, a cobblestone well, irrigated crop farms, warm lanterns, Villagers, and a guardian Iron Golem.'
    },
    mine: {
      name: 'Deep Mine & Cavern',
      tag: 'LANDMARK · UNDERGROUND',
      icon: '⛏️',
      desc: 'A mountain mine entrance braced with oak support beams, minecart rails, flickering torches, and exposed coal, iron, and copper ore veins.'
    },
    snowy_peaks: {
      name: 'Snowy Peaks',
      tag: 'HIGHLAND BIOME',
      icon: '🏔️',
      desc: 'Jagged, stepped stone mountain peaks crowned with fresh snow blocks high above the Overworld clouds.'
    },
    mountain_range: {
      name: 'Mountain Range',
      tag: 'HIGHLAND BIOME',
      icon: '⛰️',
      desc: 'Steep cliffs, exposed stone ridges, and cascading waterfalls feeding into the valleys below.'
    },
    plains: {
      name: 'Plains',
      tag: 'OVERWORLD BIOME',
      icon: '🌿',
      desc: 'Rolling green grasslands dotted with wildflowers, grazing cows, sheep, horses, and buzzing bees.'
    },
    forest: {
      name: 'Oak & Birch Forest',
      tag: 'WOODLAND BIOME',
      icon: '🌳',
      desc: 'Dense woodlands of varied oak and pale birch trees, shaded canopies, and wild wolves.'
    },
    taiga: {
      name: 'Spruce Taiga',
      tag: 'COLD WOODLAND',
      icon: '🌲',
      desc: 'Cool northern terrain filled with tall, tiered spruce trees and mossy forest floors.'
    },
    snowy_plains: {
      name: 'Snowy Tundra',
      tag: 'COLD BIOME',
      icon: '❄️',
      desc: 'Frost-covered plains and frozen spruce groves near the polar regions of the planet.'
    },
    desert: {
      name: 'Desert',
      tag: 'ARID BIOME',
      icon: '🏜️',
      desc: 'Warm sand dunes, layered sandstone ridges, and tall green cacti under bright Overworld sunlight.'
    },
    badlands: {
      name: 'Badlands Mesa',
      tag: 'ARID BIOME',
      icon: '🪨',
      desc: 'Stepped terracotta plateaus and red sand canyons carved into ancient mesa formations.'
    },
    jungle: {
      name: 'Jungle',
      tag: 'TROPICAL BIOME',
      icon: '🌴',
      desc: 'Towering jungle trees, lush emerald foliage, and dense tropical undergrowth.'
    },
    cherry_grove: {
      name: 'Cherry Grove',
      tag: 'HIGHLAND BIOME',
      icon: '🌸',
      desc: 'Elevated grassy slopes crowned with blooming cherry trees and gentle petals.'
    },
    ocean: {
      name: 'Overworld Ocean',
      tag: 'AQUATIC BIOME',
      icon: '🌊',
      desc: 'Clear blue waters with sandy coastlines, coral reefs, and schools of fish swimming beneath the surface.'
    }
  };

  function signalEarthReady() {
    window.mcEarthReady = true;
    window.dispatchEvent(new CustomEvent('mc-earth-ready'));
  }

  // Deterministic 3D hash & value noise
  function hash3(x, y, z) {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(t) {
    return t * t * (3 - 2 * t);
  }

  function noise3D(x, y, z) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = smoothstep(x - ix);
    const fy = smoothstep(y - iy);
    const fz = smoothstep(z - iz);

    const n000 = hash3(ix, iy, iz);
    const n100 = hash3(ix + 1, iy, iz);
    const n010 = hash3(ix, iy + 1, iz);
    const n110 = hash3(ix + 1, iy + 1, iz);
    const n001 = hash3(ix, iy, iz + 1);
    const n101 = hash3(ix + 1, iy, iz + 1);
    const n011 = hash3(ix, iy + 1, iz + 1);
    const n111 = hash3(ix + 1, iy + 1, iz + 1);

    return lerp(
      lerp(lerp(n000, n100, fx), lerp(n010, n110, fx), fy),
      lerp(lerp(n001, n101, fx), lerp(n011, n111, fx), fy),
      fz
    );
  }

  function fbm3D(x, y, z, octaves) {
    let value = 0;
    let amp = 0.5;
    let freq = 1;
    for (let i = 0; i < octaves; i++) {
      value += amp * noise3D(x * freq, y * freq, z * freq);
      freq *= 2.04;
      amp *= 0.5;
    }
    return value;
  }

  // Landmark anchor directions (unit vectors) so Village & Mine sit on rich visible zones
  const VILLAGE_DIR = { x: 0.36, y: 0.22, z: 0.906 }; // normalized approx
  const MINE_DIR = { x: -0.68, y: 0.28, z: 0.677 };

  function distToDir(x, y, z, d) {
    const dx = x - d.x;
    const dy = y - d.y;
    const dz = z - d.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  function classifyTerrain(nx, ny, nz) {
    const absLat = Math.abs(ny);
    const dVillage = distToDir(nx, ny, nz, VILLAGE_DIR);
    const dMine = distToDir(nx, ny, nz, MINE_DIR);

    // Flatten a nice grassy plateau for the Village
    if (dVillage < 0.34) {
      return { biome: 'village', steps: 2, isWater: false, isLandmark: true };
    }
    // Raise a rocky mountain flank for the Deep Mine
    if (dMine < 0.30) {
      return { biome: 'mine', steps: dMine < 0.14 ? 4 : 5, isWater: false, isLandmark: true };
    }

    const cont = fbm3D(nx * 1.85 + 2.4, ny * 1.85 - 1.3, nz * 1.85 + 4.7, 4);
    const temp = fbm3D(nx * 2.1 - 3.8, ny * 2.1 + 2.1, nz * 2.1 - 1.5, 3) - absLat * 0.45 + 0.18;
    const moist = fbm3D(nx * 2.3 + 7.2, ny * 2.3 - 5.4, nz * 2.3 + 1.9, 3);
    const detail = hash3(Math.round(nx * 20), Math.round(ny * 20), Math.round(nz * 20));

    if (cont < 0.44) {
      return { biome: 'ocean', steps: 0, isWater: true, isIce: absLat > 0.78 && detail > 0.45 };
    }

    // Stepped elevation
    let steps = 1;
    if (cont > 0.52) steps = 2;
    if (cont > 0.61) steps = 3;
    if (cont > 0.68) steps = 4;
    if (cont > 0.74) steps = 5;
    if (cont > 0.79) steps = 6;

    if (steps >= 5) {
      return { biome: steps >= 6 || absLat > 0.52 ? 'snowy_peaks' : 'mountain_range', steps, isWater: false };
    }
    if (absLat > 0.73 || temp < 0.21) {
      return { biome: 'snowy_plains', steps: Math.max(1, steps), isWater: false };
    }
    if (temp < 0.36) {
      return { biome: moist > 0.46 ? 'taiga' : 'plains', steps, isWater: false };
    }
    if (temp > 0.56) {
      if (moist < 0.38) {
        return { biome: steps >= 3 ? 'badlands' : 'desert', steps, isWater: false };
      }
      return { biome: 'jungle', steps, isWater: false };
    }
    if (moist > 0.64 && steps >= 3 && detail > 0.45) {
      return { biome: 'cherry_grove', steps, isWater: false };
    }
    if (moist > 0.48) {
      return { biome: 'forest', steps, isWater: false };
    }
    return { biome: 'plains', steps, isWater: false };
  }

  async function initMinecraftEarth() {
    const container = document.getElementById('mc-earth-container');
    const canvasFallback = document.getElementById('mc-earth-fallback');
    const biomeCard = document.getElementById('mc-biome-card');
    const biomeTag = document.getElementById('mc-biome-tag');
    const biomeTitle = document.getElementById('mc-biome-title');
    const biomeDesc = document.getElementById('mc-biome-desc');
    const biomeIcon = document.getElementById('mc-biome-icon');
    const biomeCloseBtn = document.getElementById('mc-biome-close');
    const resetBtn = document.getElementById('mc-earth-reset');

    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const yieldToMain = () => new Promise((resolve) => window.setTimeout(resolve, 0));
    let activeRenderer = null;

    function showBiomeCard(biomeKey) {
      const info = BIOME_DATA[biomeKey] || BIOME_DATA.plains;
      if (!biomeCard) return;
      if (biomeTag) biomeTag.textContent = info.tag;
      if (biomeTitle) biomeTitle.textContent = info.name;
      if (biomeDesc) biomeDesc.textContent = info.desc;
      if (biomeIcon) biomeIcon.textContent = info.icon;
      biomeCard.classList.add('active');
      biomeCard.setAttribute('aria-hidden', 'false');
    }

    function hideBiomeCard() {
      if (!biomeCard) return;
      biomeCard.classList.remove('active');
      biomeCard.setAttribute('aria-hidden', 'true');
    }

    function fallbackFromError(error) {
      console.error('Minecraft Earth initialization failed:', error);
      if (activeRenderer) {
        activeRenderer.dispose();
        activeRenderer.domElement.remove();
        activeRenderer = null;
      }
      initCanvasFallback(container, canvasFallback, showBiomeCard, resetBtn, prefersReducedMotion);
      signalEarthReady();
    }

    if (biomeCloseBtn) biomeCloseBtn.addEventListener('click', hideBiomeCard);

    function hasWebGL() {
      try {
        const c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
      } catch (e) {
        return false;
      }
    }

    if (typeof window.THREE === 'undefined' || !hasWebGL()) {
      initCanvasFallback(container, canvasFallback, showBiomeCard, resetBtn, prefersReducedMotion);
      return;
    }

    const THREE = window.THREE;
    const isMobile = window.innerWidth < 768;
    const isLowPower = Boolean(isMobile
      || (navigator.deviceMemory && navigator.deviceMemory <= 4)
      || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4));

    const scene = new THREE.Scene();
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 500;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 11.8);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isLowPower, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      initCanvasFallback(container, canvasFallback, showBiomeCard, resetBtn, prefersReducedMotion);
      return;
    }
    activeRenderer = renderer;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isLowPower ? 1.25 : 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isLowPower;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    if (canvasFallback) canvasFallback.style.display = 'none';
    container.appendChild(renderer.domElement);
    renderer.domElement.classList.add('mc-earth-canvas');
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D Minecraft Earth World');

    // Lighting: Warm Overworld Sunlight + Sky Fill + Soft Rim
    const hemiLight = new THREE.HemisphereLight(0xA6D8FF, 0x2B3325, 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xFFF3D4, 2.05);
    sunLight.position.set(7.5, 6.5, 8.5);
    sunLight.castShadow = !isLowPower;
    sunLight.shadow.mapSize.width = isLowPower ? 256 : 512;
    sunLight.shadow.mapSize.height = isLowPower ? 256 : 512;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 24;
    const sd = 4.6;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.0012;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x6EB5FF, 0.55);
    rimLight.position.set(-7, -2, -6);
    scene.add(rimLight);

    // Subtle Sky-Blue Planetary Atmosphere Shell (no purple/pink)
    const atmoGeo = new THREE.SphereGeometry(3.48, 32, 32);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: 0x6EB5FF,
      transparent: true,
      opacity: 0.13,
      side: THREE.BackSide
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    scene.add(atmoMesh);

    // Subtle Orbital Fireflies / Atmospheric Spores
    const fireflyGroup = new THREE.Group();
    const fireflyCount = isMobile ? 16 : 34;
    const fireflyGeo = new THREE.BoxGeometry(0.045, 0.045, 0.045);
    const fireflyMatGrass = new THREE.MeshBasicMaterial({ color: 0x8CD45E, transparent: true, opacity: 0.72 });
    const fireflyMatSand = new THREE.MeshBasicMaterial({ color: 0xE2CB94, transparent: true, opacity: 0.75 });
    for (let f = 0; f < fireflyCount; f++) {
      const phi = Math.acos(1 - 2 * ((f + 0.5) / fireflyCount));
      const theta = Math.PI * (1 + Math.sqrt(5)) * f;
      const rad = 3.75 + (f % 5) * 0.22;
      const fly = new THREE.Mesh(fireflyGeo, f % 2 === 0 ? fireflyMatGrass : fireflyMatSand);
      fly.position.set(
        rad * Math.sin(phi) * Math.cos(theta),
        rad * Math.cos(phi),
        rad * Math.sin(phi) * Math.sin(theta)
      );
      fireflyGroup.add(fly);
    }
    scene.add(fireflyGroup);

    // Planet Group (start rotated so Village & Mine are visible on load!)
    const planetGroup = new THREE.Group();
    const DEFAULT_ROT_X = 0.18;
    const DEFAULT_ROT_Y = -0.15;
    planetGroup.rotation.x = DEFAULT_ROT_X;
    planetGroup.rotation.y = DEFAULT_ROT_Y;
    scene.add(planetGroup);

    // Inner stone bedrock core
    const coreGeo = new THREE.IcosahedronGeometry(2.42, 3);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x2A2D26,
      roughness: 0.95,
      metalness: 0.05,
      flatShading: true
    });
    planetGroup.add(new THREE.Mesh(coreGeo, coreMat));

    // Helper: align an Object3D to a surface normal
    const UP = new THREE.Vector3(0, 1, 0);
    function placeOnSurface(obj, dirVec, radius) {
      obj.position.copy(dirVec).multiplyScalar(radius);
      obj.quaternion.setFromUnitVectors(UP, dirVec);
    }

    // Collect instanced voxels & water voxels
    const voxels = [];
    const waterVoxels = [];
    const SAMPLES = isLowPower ? 1200 : 1900;
    const BASE_R = 2.52;
    const STEP_H = 0.105;
    const BLK = isMobile ? 0.21 : 0.172;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    function pushVoxel(dir, r, sx, sy, sz, color, biome) {
      voxels.push({ dir: dir.clone(), r, sx, sy, sz, color, biome });
    }

    // Helper to build varied Minecraft trees
    function addTree(dir, baseR, type, seed) {
      const h = type === 'jungle' ? 3 : (type === 'taiga' ? (seed > 0.5 ? 3 : 2) : (seed > 0.65 ? 3 : 2));
      const trunkCol = type === 'birch' ? 0xEAE6DC : (type === 'taiga' ? 0x4E3824 : (type === 'cherry' ? 0x5E3E3A : 0x6E4E30));
      const leafCol = type === 'taiga' ? 0x2F5E38 : (type === 'cherry' ? 0xE6A4B8 : (type === 'jungle' ? 0x348224 : (type === 'birch' ? 0x6BA33E : 0x4C8C32)));

      // Trunk blocks
      for (let t = 0; t < h; t++) {
        pushVoxel(dir, baseR + BLK * (0.55 + t * 0.85), BLK * 0.42, BLK * 0.9, BLK * 0.42, trunkCol, type === 'birch' ? 'forest' : type);
      }

      // Layered canopy
      const topR = baseR + BLK * (0.55 + h * 0.85);
      if (type === 'taiga') {
        pushVoxel(dir, topR - BLK * 0.2, BLK * 1.25, BLK * 0.65, BLK * 1.25, leafCol, 'taiga');
        pushVoxel(dir, topR + BLK * 0.4, BLK * 0.9, BLK * 0.65, BLK * 0.9, leafCol, 'taiga');
        pushVoxel(dir, topR + BLK * 0.95, BLK * 0.5, BLK * 0.55, BLK * 0.5, leafCol, 'taiga');
      } else {
        pushVoxel(dir, topR + BLK * 0.15, BLK * 1.35, BLK * 0.72, BLK * 1.35, leafCol, type === 'birch' ? 'forest' : type);
        pushVoxel(dir, topR + BLK * 0.75, BLK * 0.85, BLK * 0.55, BLK * 0.85, leafCol, type === 'birch' ? 'forest' : type);
      }
    }

    try {
      for (let i = 0; i < SAMPLES; i++) {
        const y = 1 - (i / (SAMPLES - 1)) * 2;
        const rAtY = Math.sqrt(1 - y * y);
        const theta = goldenAngle * i;
        const x = Math.cos(theta) * rAtY;
        const z = Math.sin(theta) * rAtY;
        const dir = new THREE.Vector3(x, y, z).normalize();

        const info = classifyTerrain(x, y, z);
        const seed = hash3(x * 17.3, y * 23.7, z * 29.1);

        if (info.isWater) {
          const wCol = info.isIce ? 0xCFE8F2 : (seed > 0.72 ? 0x2F85B2 : 0x28749E);
          waterVoxels.push({
            dir,
            r: BASE_R + (info.isIce ? 0.04 : 0),
            sx: BLK * 1.18,
            sy: BLK * 1.0,
            sz: BLK * 1.18,
            color: wCol,
            biome: 'ocean',
            isIce: info.isIce,
            phase: seed * Math.PI * 2
          });
          if ((i + 1) % 32 === 0) await yieldToMain();
          continue;
        }

        const topR = BASE_R + info.steps * STEP_H;

        // Sub-surface cliff stone/dirt column for stepped depth
        if (info.steps >= 2) {
          const colH = info.steps * STEP_H;
          const subCol = info.steps >= 4 ? 0x6F736B : (info.biome === 'desert' ? 0xC9B182 : (info.biome === 'badlands' ? 0x9C5438 : 0x7A573B));
          pushVoxel(dir, BASE_R + colH * 0.45, BLK * 1.15, colH + BLK * 0.5, BLK * 1.15, subCol, info.biome);
        }

        // Surface block color
        let surfCol = 0x67A33B;
        if (info.biome === 'snowy_peaks' || info.biome === 'snowy_plains') surfCol = 0xEEF4F2;
        else if (info.biome === 'mountain_range') surfCol = seed > 0.5 ? 0x7E837A : 0x6B7068;
        else if (info.biome === 'desert') surfCol = seed > 0.6 ? 0xDFCA96 : 0xD2BC87;
        else if (info.biome === 'badlands') surfCol = seed > 0.65 ? 0xC66E43 : (seed > 0.35 ? 0xA85032 : 0xD99A63);
        else if (info.biome === 'taiga') surfCol = 0x4E7D42;
        else if (info.biome === 'jungle') surfCol = 0x49962D;
        else if (info.biome === 'cherry_grove') surfCol = 0x6CA844;
        else if (info.biome === 'village') surfCol = seed > 0.78 ? 0x9A9A92 : 0x6CA844; // cobblestone & grass
        else if (info.biome === 'mine') surfCol = seed > 0.6 ? 0x6B7068 : 0x575B54;
        else if (info.biome === 'plains' && seed > 0.86) surfCol = 0xDFCA54; // wildflowers

        pushVoxel(dir, topR, BLK * 1.18, BLK * 1.05, BLK * 1.18, surfCol, info.biome);

        // Vegetation & Trees (exclude village center & mine mouth)
        if (info.biome === 'forest' && seed > 0.66) {
          addTree(dir, topR + BLK * 0.4, seed > 0.84 ? 'birch' : 'forest', seed);
        } else if (info.biome === 'taiga' && seed > 0.68) {
          addTree(dir, topR + BLK * 0.4, 'taiga', seed);
        } else if (info.biome === 'jungle' && seed > 0.66) {
          addTree(dir, topR + BLK * 0.4, 'jungle', seed);
        } else if (info.biome === 'cherry_grove' && seed > 0.62) {
          addTree(dir, topR + BLK * 0.4, 'cherry', seed);
        } else if (info.biome === 'plains' && seed > 0.91) {
          addTree(dir, topR + BLK * 0.4, 'forest', seed);
        } else if (info.biome === 'desert' && seed > 0.89) {
          // Cactus
          pushVoxel(dir, topR + BLK * 0.9, BLK * 0.42, BLK * 1.15, BLK * 0.42, 0x498232, 'desert');
        }
        if ((i + 1) % 32 === 0) await yieldToMain();
      }
    } catch (error) {
      fallbackFromError(error);
      return;
    }

    // ==========================================
    // LANDMARK 1: RECOGNIZABLE MINECRAFT VILLAGE
    // ==========================================
    const villageGroup = new THREE.Group();
    const vCenter = new THREE.Vector3(VILLAGE_DIR.x, VILLAGE_DIR.y, VILLAGE_DIR.z).normalize();
    placeOnSurface(villageGroup, vCenter, BASE_R + 2 * STEP_H + BLK * 0.5);
    villageGroup.userData.biome = 'village';
    planetGroup.add(villageGroup);

    const matOak = new THREE.MeshStandardMaterial({ color: 0x9A744B, roughness: 0.85 });
    const matSpruce = new THREE.MeshStandardMaterial({ color: 0x5E4229, roughness: 0.88 });
    const matCobble = new THREE.MeshStandardMaterial({ color: 0x7A7E78, roughness: 0.92 });
    const matGlass = new THREE.MeshStandardMaterial({ color: 0x8ED1E8, roughness: 0.3 });
    const matWheat = new THREE.MeshStandardMaterial({ color: 0xC9A83E, roughness: 0.9 });
    const matFarmSoil = new THREE.MeshStandardMaterial({ color: 0x5C3F28, roughness: 0.95 });
    const matLantern = new THREE.MeshStandardMaterial({ color: 0xFFD97D, emissive: 0xFF9F1C, emissiveIntensity: 0.9 });

    function buildVillageHouse(px, pz, rotY, roofMat) {
      const h = new THREE.Group();
      h.position.set(px, 0, pz);
      h.rotation.y = rotY;
      // Cobble foundation
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.28), matCobble);
      base.position.y = 0.04;
      base.castShadow = true;
      h.add(base);
      // Oak walls
      const walls = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.24), matOak);
      walls.position.y = 0.17;
      walls.castShadow = true;
      h.add(walls);
      // Pitched stepped roof
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.30), roofMat);
      r1.position.y = 0.29;
      h.add(r1);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.22), roofMat);
      r2.position.y = 0.35;
      h.add(r2);
      // Door & windows
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), matSpruce);
      door.position.set(0, 0.12, 0.125);
      h.add(door);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), matGlass);
      win.position.set(0.08, 0.18, 0.125);
      h.add(win);
      // Chimney
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.06), matCobble);
      chim.position.set(-0.08, 0.40, -0.05);
      h.add(chim);

      h.traverse((c) => { c.userData.biome = 'village'; });
      return h;
    }

    villageGroup.add(buildVillageHouse(-0.34, -0.22, 0.4, matSpruce));
    villageGroup.add(buildVillageHouse(0.32, -0.18, -0.5, matOak));
    villageGroup.add(buildVillageHouse(-0.24, 0.30, 0.2, matSpruce));

    // Village Well
    const well = new THREE.Group();
    well.position.set(0.02, 0, 0.02);
    const wellBase = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.18), matCobble);
    wellBase.position.y = 0.045;
    well.add(wellBase);
    const wellWater = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.095, 0.11), new THREE.MeshStandardMaterial({ color: 0x2F85B2 }));
    wellWater.position.y = 0.048;
    well.add(wellWater);
    const wellRoof = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.05, 0.20), matSpruce);
    wellRoof.position.y = 0.22;
    well.add(wellRoof);
    well.traverse((c) => { c.userData.biome = 'village'; });
    villageGroup.add(well);

    // Village Farm Plot
    const farm = new THREE.Group();
    farm.position.set(0.28, 0, 0.26);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.04, 0.24), matFarmSoil);
    soil.position.y = 0.02;
    farm.add(soil);
    for (let fx = -0.10; fx <= 0.10; fx += 0.10) {
      const crop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.18), matWheat);
      crop.position.set(fx, 0.06, 0);
      farm.add(crop);
    }
    farm.traverse((c) => { c.userData.biome = 'village'; });
    villageGroup.add(farm);

    // Village Lantern Posts
    const lanterns = [];
    [[-0.12, -0.08], [0.16, 0.08]].forEach(([lx, lz]) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.03), matSpruce);
      post.position.set(lx, 0.09, lz);
      villageGroup.add(post);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.055), matLantern.clone());
      lamp.position.set(lx, 0.20, lz);
      lamp.userData.biome = 'village';
      villageGroup.add(lamp);
      lanterns.push(lamp);
    });

    // Chimney Smoke Particles
    const smokePuffs = [];
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0xE6ECEA, transparent: true, opacity: 0.65 });
    for (let s = 0; s < 4; s++) {
      const puff = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), smokeMat);
      puff.position.set(-0.42, 0.48 + s * 0.10, -0.27);
      puff.userData.baseY = 0.48;
      puff.userData.phase = s * 0.8;
      villageGroup.add(puff);
      smokePuffs.push(puff);
    }

    // ==========================================
    // LANDMARK 2: DEEP MINE & CAVE ENTRANCE
    // ==========================================
    const mineGroup = new THREE.Group();
    const mCenter = new THREE.Vector3(MINE_DIR.x, MINE_DIR.y, MINE_DIR.z).normalize();
    placeOnSurface(mineGroup, mCenter, BASE_R + 4 * STEP_H + BLK * 0.4);
    planetGroup.add(mineGroup);

    const matDarkCave = new THREE.MeshStandardMaterial({ color: 0x0D0E0C, roughness: 1 });
    const matIronOre = new THREE.MeshStandardMaterial({ color: 0xC8A282, roughness: 0.8 });
    const matCopperOre = new THREE.MeshStandardMaterial({ color: 0xC96E4B, roughness: 0.8 });
    const matCoalOre = new THREE.MeshStandardMaterial({ color: 0x1D1F1D, roughness: 0.9 });
    const matRail = new THREE.MeshStandardMaterial({ color: 0x9CA3A8, metalness: 0.6, roughness: 0.4 });

    // Cave dark opening & mountain arch
    const caveBack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.22), matDarkCave);
    caveBack.position.set(0, 0.12, -0.05);
    mineGroup.add(caveBack);

    // Wooden mine support beams
    [-0.14, 0.14].forEach((bx) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.05), matSpruce);
      beam.position.set(bx, 0.13, 0.06);
      mineGroup.add(beam);
    });
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.06), matSpruce);
    topBeam.position.set(0, 0.26, 0.06);
    mineGroup.add(topBeam);

    // Exposed Ore Blocks
    const ore1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), matIronOre);
    ore1.position.set(-0.20, 0.18, 0.02);
    mineGroup.add(ore1);
    const ore2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), matCopperOre);
    ore2.position.set(0.20, 0.20, 0.01);
    mineGroup.add(ore2);
    const ore3 = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.10), matCoalOre);
    ore3.position.set(0.18, 0.08, 0.06);
    mineGroup.add(ore3);

    // Minecart Rails & Minecart
    const rails = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.02, 0.42), matRail);
    rails.position.set(0, 0.01, 0.18);
    mineGroup.add(rails);
    const minecart = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.14), new THREE.MeshStandardMaterial({ color: 0x5C6268, metalness: 0.45 }));
    minecart.position.set(0, 0.06, 0.22);
    mineGroup.add(minecart);

    // Cave Torch
    const caveTorch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.04), matLantern.clone());
    caveTorch.position.set(-0.14, 0.22, 0.10);
    mineGroup.add(caveTorch);
    lanterns.push(caveTorch);

    mineGroup.traverse((c) => { c.userData.biome = 'mine'; });

    // ==========================================
    // BLOCK-MODELED MINECRAFT ANIMALS & MOBS
    // ==========================================
    const animatedMobs = [];

    function createMob(type, biomeTag) {
      const g = new THREE.Group();
      const palettes = {
        cow:     { body: 0x4E3828, head: 0xE6E2D8, accent: 0x3A291D },
        pig:     { body: 0xE89AA6, head: 0xF0A8B4, accent: 0xC97482 },
        sheep:   { body: 0xF0EFE8, head: 0xD6C39A, accent: 0xE0DED4 },
        chicken: { body: 0xF4F4EE, head: 0xF4F4EE, accent: 0xD1493B },
        wolf:    { body: 0xC8C9C2, head: 0xD2D3CC, accent: 0x5A5D58 },
        cat:     { body: 0xD6914F, head: 0xE0A060, accent: 0xF0EFE8 },
        horse:   { body: 0x7A4E2D, head: 0x8B5A36, accent: 0x2A1D12 },
        villager:{ body: 0x7A5336, head: 0xD6A984, accent: 0x4E3420 },
        golem:   { body: 0xD8D6CE, head: 0xCCCAC2, accent: 0x5E8F3E },
        creeper: { body: 0x4D9E3A, head: 0x58B044, accent: 0x1A1E18 },
        zombie:  { body: 0x3B7D8C, head: 0x5C8F4B, accent: 0x3A4F7A },
        bee:     { body: 0xE8B931, head: 0x262420, accent: 0xE8F0F2 }
      };
      const p = palettes[type] || palettes.cow;
      const mBody = new THREE.MeshStandardMaterial({ color: p.body, roughness: 0.85 });
      const mHead = new THREE.MeshStandardMaterial({ color: p.head, roughness: 0.85 });
      const mAcc = new THREE.MeshStandardMaterial({ color: p.accent, roughness: 0.85 });

      if (type === 'bee') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.08), mBody);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.047, 0.025), mHead);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.01, 0.03), mAcc);
        wingL.position.set(-0.04, 0.03, 0);
        const wingR = wingL.clone();
        wingR.position.x = 0.04;
        g.add(b, stripe, wingL, wingR);
      } else if (type === 'chicken') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.075), mBody);
        b.position.y = 0.05;
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.04), mHead);
        h.position.set(0, 0.09, 0.04);
        const comb = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.02), mAcc);
        comb.position.set(0, 0.12, 0.045);
        g.add(b, h, comb);
      } else if (type === 'villager' || type === 'zombie' || type === 'creeper' || type === 'golem') {
        const scale = type === 'golem' ? 1.45 : 1.0;
        const legs = new THREE.Mesh(new THREE.BoxGeometry(0.07 * scale, 0.08 * scale, 0.05 * scale), mAcc);
        legs.position.y = 0.04 * scale;
        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.09 * scale, 0.09 * scale, 0.06 * scale), mBody);
        torso.position.y = 0.125 * scale;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.075 * scale, 0.075 * scale, 0.075 * scale), mHead);
        head.position.y = 0.21 * scale;
        g.add(legs, torso, head);
      } else {
        // Quadrupeds (Cow, Pig, Sheep, Wolf, Cat, Horse)
        const s = type === 'horse' ? 1.25 : (type === 'cat' ? 0.72 : 1.0);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.08 * s, 0.07 * s, 0.13 * s), mBody);
        body.position.y = 0.075 * s;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.065 * s, 0.065 * s, 0.065 * s), mHead);
        head.position.set(0, 0.10 * s, 0.08 * s);
        const legGeo = new THREE.BoxGeometry(0.024 * s, 0.045 * s, 0.024 * s);
        [[-0.025, 0.045], [0.025, 0.045], [-0.025, -0.045], [0.025, -0.045]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(legGeo, mAcc);
          leg.position.set(lx * s, 0.022 * s, lz * s);
          g.add(leg);
        });
        g.add(body, head);
      }

      g.traverse((c) => { c.userData.biome = biomeTag; });
      return g;
    }

    // Place Village Mobs (Villagers, Iron Golem, Cat, Sheep)
    const villager1 = createMob('villager', 'village');
    villager1.position.set(-0.08, 0, 0.16);
    villageGroup.add(villager1);
    animatedMobs.push({ mesh: villager1, kind: 'patrol', baseX: -0.08, baseZ: 0.16, phase: 0 });

    const villager2 = createMob('villager', 'village');
    villager2.position.set(0.14, 0, -0.05);
    villageGroup.add(villager2);
    animatedMobs.push({ mesh: villager2, kind: 'patrol', baseX: 0.14, baseZ: -0.05, phase: 2.1 });

    const golem = createMob('golem', 'village');
    golem.position.set(0.02, 0, -0.18);
    villageGroup.add(golem);
    animatedMobs.push({ mesh: golem, kind: 'bob', baseY: 0, phase: 0.5 });

    const cat = createMob('cat', 'village');
    cat.position.set(-0.22, 0, 0.04);
    villageGroup.add(cat);

    // Place Mine Mobs (Creeper & Zombie)
    const creeper = createMob('creeper', 'mine');
    creeper.position.set(-0.22, 0, 0.25);
    mineGroup.add(creeper);
    animatedMobs.push({ mesh: creeper, kind: 'bob', baseY: 0, phase: 1.2 });

    const zombie = createMob('zombie', 'mine');
    zombie.position.set(0.24, 0, 0.22);
    mineGroup.add(zombie);
    animatedMobs.push({ mesh: zombie, kind: 'bob', baseY: 0, phase: 3.1 });

    // Place Overworld Wildlife (Cow, Pig, Sheep, Chicken, Wolf, Horse, Bees)
    const wildlifeSpecs = [
      { type: 'cow', dir: [0.55, 0.45, 0.70], biome: 'plains' },
      { type: 'pig', dir: [0.15, 0.48, 0.86], biome: 'plains' },
      { type: 'sheep', dir: [0.65, -0.15, 0.74], biome: 'plains' },
      { type: 'chicken', dir: [0.48, 0.02, 0.87], biome: 'plains' },
      { type: 'horse', dir: [-0.12, 0.58, 0.80], biome: 'plains' },
      { type: 'wolf', dir: [-0.35, -0.42, 0.83], biome: 'forest' },
      { type: 'bee', dir: [0.22, 0.35, 0.91], biome: 'plains' },
      { type: 'bee', dir: [0.52, 0.18, 0.83], biome: 'plains' }
    ];

    wildlifeSpecs.forEach((spec, idx) => {
      const dirVec = new THREE.Vector3(...spec.dir).normalize();
      const mob = createMob(spec.type, spec.biome);
      const r = BASE_R + 2.2 * STEP_H + (spec.type === 'bee' ? 0.32 : 0.06);
      placeOnSurface(mob, dirVec, r);
      planetGroup.add(mob);
      animatedMobs.push({ mesh: mob, kind: spec.type === 'bee' ? 'bee' : 'bob', basePos: mob.position.clone(), dir: dirVec, phase: idx * 1.1 });
    });

    // ==========================================
    // INSTANCED TERRAIN & WATER MESHES
    // ==========================================
    const boxGeo = new THREE.BoxGeometry(1, 1, 1);
    const terrainMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.03 });
    const terrainInst = new THREE.InstancedMesh(boxGeo, terrainMat, voxels.length);
    terrainInst.castShadow = true;
    terrainInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const quat = new THREE.Quaternion();
    const tmpCol = new THREE.Color();

    try {
      for (let idx = 0; idx < voxels.length; idx += 1) {
        const v = voxels[idx];
        dummy.position.copy(v.dir).multiplyScalar(v.r);
        quat.setFromUnitVectors(UP, v.dir);
        dummy.quaternion.copy(quat);
        dummy.scale.set(v.sx, v.sy, v.sz);
        dummy.updateMatrix();
        terrainInst.setMatrixAt(idx, dummy.matrix);
        tmpCol.setHex(v.color);
        terrainInst.setColorAt(idx, tmpCol);
        if ((idx + 1) % 128 === 0) await yieldToMain();
      }
    } catch (error) {
      fallbackFromError(error);
      return;
    }
    terrainInst.instanceMatrix.needsUpdate = true;
    if (terrainInst.instanceColor) terrainInst.instanceColor.needsUpdate = true;
    planetGroup.add(terrainInst);

    // Water InstancedMesh (slightly glossy & animated ripple)
    const waterMat = new THREE.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.12,
      transparent: true,
      opacity: 0.92
    });
    const waterInst = new THREE.InstancedMesh(boxGeo, waterMat, waterVoxels.length);
    waterInst.receiveShadow = true;

    try {
      for (let idx = 0; idx < waterVoxels.length; idx += 1) {
        const w = waterVoxels[idx];
        dummy.position.copy(w.dir).multiplyScalar(w.r);
        quat.setFromUnitVectors(UP, w.dir);
        dummy.quaternion.copy(quat);
        dummy.scale.set(w.sx, w.sy, w.sz);
        dummy.updateMatrix();
        waterInst.setMatrixAt(idx, dummy.matrix);
        tmpCol.setHex(w.color);
        waterInst.setColorAt(idx, tmpCol);
        if ((idx + 1) % 128 === 0) await yieldToMain();
      }
    } catch (error) {
      fallbackFromError(error);
      return;
    }
    waterInst.instanceMatrix.needsUpdate = true;
    if (waterInst.instanceColor) waterInst.instanceColor.needsUpdate = true;
    planetGroup.add(waterInst);

    // Floating Blocky Overworld Clouds & Birds
    const cloudGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xF5F6F0, roughness: 0.95, transparent: true, opacity: 0.88 });
    [
      [3.55, 1.3, 0.9, 0.65, 0.15, 0.36],
      [-3.45, -0.8, 1.2, 0.55, 0.14, 0.30],
      [1.2, 3.35, -1.5, 0.60, 0.14, 0.32],
      [-1.9, 2.8, 1.9, 0.50, 0.13, 0.28],
      [2.5, -2.3, -1.4, 0.58, 0.14, 0.34]
    ].forEach(([cx, cy, cz, sx, sy, sz]) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), cloudMat);
      c.position.set(cx, cy, cz);
      c.lookAt(0, 0, 0);
      cloudGroup.add(c);
    });
    planetGroup.add(cloudGroup);

    // ==========================================
    // INTERACTION: DRAG, INERTIA, RAYCAST LANDMARKS & BIOMES
    // ==========================================
    let isDragging = false;
    let dragDist = 0;
    let prevX = 0;
    let prevY = 0;
    let velX = 0;
    let velY = 0;
    let isResetting = false;

    const MIN_TILT = -1.05;
    const MAX_TILT = 1.05;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function updatePointer(clientX, clientY) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    }

    function pickTarget(clientX, clientY) {
      updatePointer(clientX, clientY);
      raycaster.setFromCamera(pointer, camera);

      // 1. Check landmarks & mobs first
      const landmarkHits = raycaster.intersectObjects([villageGroup, mineGroup], true);
      if (landmarkHits.length > 0) {
        let obj = landmarkHits[0].object;
        while (obj && !obj.userData.biome) obj = obj.parent;
        if (obj && obj.userData.biome) return obj.userData.biome;
      }

      // 2. Check terrain & water instanced meshes
      const hits = raycaster.intersectObjects([terrainInst, waterInst], false);
      if (hits.length > 0) {
        const hit = hits[0];
        if (hit.object === terrainInst && voxels[hit.instanceId]) {
          return voxels[hit.instanceId].biome;
        }
        if (hit.object === waterInst) {
          return 'ocean';
        }
      }
      return null;
    }

    const domEl = renderer.domElement;
    let hoverFrame = 0;
    let hoverX = 0;
    let hoverY = 0;

    const updateHoverCursor = () => {
      hoverFrame = 0;
      if (!isInViewport || !isTabVisible) return;
      domEl.style.cursor = pickTarget(hoverX, hoverY) ? 'pointer' : 'grab';
    };

    domEl.addEventListener('pointerdown', (e) => {
      isDragging = true;
      isResetting = false;
      dragDist = 0;
      prevX = e.clientX;
      prevY = e.clientY;
      velX = 0;
      velY = 0;
      domEl.style.cursor = 'grabbing';
      if (domEl.setPointerCapture) {
        try { domEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (prefersReducedMotion) syncAnimation();
    });

    domEl.addEventListener('pointermove', (e) => {
      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        dragDist += Math.abs(dx) + Math.abs(dy);
        velY = dx * 0.0065;
        velX = dy * 0.0065;
        planetGroup.rotation.y += velY;
        planetGroup.rotation.x = Math.max(MIN_TILT, Math.min(MAX_TILT, planetGroup.rotation.x + velX));
        prevX = e.clientX;
        prevY = e.clientY;
        if (prefersReducedMotion) syncAnimation();
      } else {
        hoverX = e.clientX;
        hoverY = e.clientY;
        if (!hoverFrame) hoverFrame = window.requestAnimationFrame(updateHoverCursor);
      }
    });

    const endDrag = (e) => {
      if (!isDragging) return;
      isDragging = false;
      domEl.style.cursor = 'grab';
      if (dragDist < 7) {
        const biome = pickTarget(e.clientX, e.clientY);
        if (biome) showBiomeCard(biome);
      }
      if (prefersReducedMotion) {
        velX = 0;
        velY = 0;
      }
      syncAnimation();
    };

    domEl.addEventListener('pointerup', endDrag);
    domEl.addEventListener('pointercancel', endDrag);

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        velX = 0;
        velY = 0;
        if (prefersReducedMotion) {
          planetGroup.rotation.x = DEFAULT_ROT_X;
          planetGroup.rotation.y = DEFAULT_ROT_Y;
          isResetting = false;
        } else {
          isResetting = true;
        }
        hideBiomeCard();
        syncAnimation();
      });
    }

    // Keep the render loop suspended while the Earth is not visible.
    let isInViewport = true;
    let isTabVisible = !document.hidden;
    let animId = null;
    let time = 0;
    let viewportObserver = null;

    if ('IntersectionObserver' in window) {
      viewportObserver = new IntersectionObserver(([entry]) => {
        isInViewport = entry.isIntersecting;
        syncAnimation();
      }, { threshold: 0.05 });
      viewportObserver.observe(container);
    }

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      syncAnimation();
    };

    const handleResize = () => {
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      syncAnimation();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', handleResize, { passive: true });

    function syncAnimation() {
      if ((!isInViewport || !isTabVisible) && animId !== null) {
        window.cancelAnimationFrame(animId);
        animId = null;
      } else if (isInViewport && isTabVisible && animId === null) {
        animId = window.requestAnimationFrame(animate);
      }
    }

    function animate() {
      animId = null;
      if (!isInViewport || !isTabVisible) return;

      time += 0.03;

      if (isResetting) {
        planetGroup.rotation.x += (DEFAULT_ROT_X - planetGroup.rotation.x) * 0.1;
        planetGroup.rotation.y += (DEFAULT_ROT_Y - planetGroup.rotation.y) * 0.1;
        if (Math.abs(DEFAULT_ROT_X - planetGroup.rotation.x) < 0.004 && Math.abs(DEFAULT_ROT_Y - planetGroup.rotation.y) < 0.004) {
          planetGroup.rotation.x = DEFAULT_ROT_X;
          planetGroup.rotation.y = DEFAULT_ROT_Y;
          isResetting = false;
        }
      } else if (!isDragging) {
        if (Math.abs(velX) > 0.0001 || Math.abs(velY) > 0.0001) {
          planetGroup.rotation.y += velY;
          planetGroup.rotation.x = Math.max(MIN_TILT, Math.min(MAX_TILT, planetGroup.rotation.x + velX));
          velX *= 0.92;
          velY *= 0.92;
        } else if (!prefersReducedMotion) {
          planetGroup.rotation.y += 0.0020;
        }
      }

      if (!prefersReducedMotion) {
        cloudGroup.rotation.y += 0.0008;
        fireflyGroup.rotation.y -= 0.0006;
        fireflyGroup.rotation.x = Math.sin(time * 0.25) * 0.06;

        // Chimney smoke rising
        smokePuffs.forEach((p) => {
          const cycle = (time * 0.4 + p.userData.phase) % 1;
          p.position.y = p.userData.baseY + cycle * 0.35;
          p.scale.setScalar(0.7 + cycle * 0.7);
        });

        // Subtle lantern flicker
        lanterns.forEach((l, i) => {
          l.material.emissiveIntensity = 0.75 + Math.sin(time * 3.5 + i) * 0.22;
        });

        // Mobs & Bees idle animation
        animatedMobs.forEach((m) => {
          if (m.kind === 'patrol') {
            m.mesh.position.x = m.baseX + Math.sin(time * 0.5 + m.phase) * 0.06;
            m.mesh.position.y = Math.abs(Math.sin(time * 2.5 + m.phase)) * 0.015;
          } else if (m.kind === 'bee') {
            const offset = Math.sin(time * 1.8 + m.phase) * 0.06;
            m.mesh.position.copy(m.basePos).addScaledVector(m.dir, offset);
          } else if (m.kind === 'bob' && m.baseY !== undefined) {
            m.mesh.position.y = m.baseY + Math.abs(Math.sin(time * 1.4 + m.phase)) * 0.014;
          }
        });
      }

      renderer.render(scene, camera);

      if (!prefersReducedMotion || isResetting || isDragging || Math.abs(velX) > 0.0001 || Math.abs(velY) > 0.0001) {
        animId = window.requestAnimationFrame(animate);
      }
    }
    syncAnimation();
    signalEarthReady();

    window.addEventListener('beforeunload', () => {
      if (animId !== null) window.cancelAnimationFrame(animId);
      if (hoverFrame) window.cancelAnimationFrame(hoverFrame);
      if (viewportObserver) viewportObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    }, { once: true });
  }

  function initCanvasFallback(container, canvas, showBiomeCard, resetBtn, prefersReducedMotion) {
    if (!canvas) return;
    canvas.style.display = 'block';
    const ctx = canvas.getContext('2d');
    let rot = 0;
    let dragging = false;
    let lastX = 0;

    const colors = {
      village: 0x6CA844, mine: 0x5E635B, snowy_peaks: 0xEEF4F2, mountain_range: 0x7E837A,
      plains: 0x67A33B, forest: 0x4C8C32, taiga: 0x3F6947, snowy_plains: 0xE6ECEA,
      desert: 0xDFCA96, badlands: 0xB8623D, jungle: 0x49962D, cherry_grove: 0xE6A4B8, ocean: 0x28749E
    };

    function draw() {
      const size = Math.min(container.clientWidth || 360, 360);
      canvas.width = size;
      canvas.height = size;
      const cx = size / 2;
      const cy = size / 2;
      const R = size * 0.36;
      const step = Math.max(9, Math.round(size / 30));

      ctx.clearRect(0, 0, size, size);
      for (let py = -R; py <= R; py += step) {
        for (let px = -R; px <= R; px += step) {
          const d2 = px * px + py * py;
          if (d2 > R * R) continue;
          const pz = Math.sqrt(R * R - d2);
          const nx = (px * Math.cos(rot) - pz * Math.sin(rot)) / R;
          const ny = -py / R;
          const nz = (px * Math.sin(rot) + pz * Math.cos(rot)) / R;
          const info = classifyTerrain(nx, ny, nz);
          const hex = colors[info.biome] || 0x67A33B;
          const shade = 0.55 + 0.45 * Math.max(0, (px * 0.4 - py * 0.3 + pz * 0.85) / R);
          const r = Math.min(255, Math.round(((hex >> 16) & 255) * shade));
          const g = Math.min(255, Math.round(((hex >> 8) & 255) * shade));
          const b = Math.min(255, Math.round((hex & 255) * shade));
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(cx + px - step / 2, cy + py - step / 2, step - 1, step - 1);
        }
      }
    }

    canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      rot += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
      draw();
    });
    canvas.addEventListener('pointerup', () => { if (dragging) { dragging = false; showBiomeCard('village'); } });
    if (resetBtn) resetBtn.addEventListener('click', () => { rot = 0; draw(); });

    draw();
    signalEarthReady();
    if (!prefersReducedMotion) {
      let isInViewport = true;
      let rotationTimer = 0;
      const startRotation = () => {
        if (rotationTimer || !isInViewport || document.hidden) return;
        rotationTimer = window.setInterval(() => {
          if (!dragging) {
            rot += 0.014;
            draw();
          }
        }, 60);
      };
      const stopRotation = () => {
        window.clearInterval(rotationTimer);
        rotationTimer = 0;
      };
      let fallbackObserver = null;
      if ('IntersectionObserver' in window) {
        fallbackObserver = new IntersectionObserver(([entry]) => {
          isInViewport = entry.isIntersecting;
          if (isInViewport) startRotation();
          else stopRotation();
        }, { threshold: .05 });
        fallbackObserver.observe(container);
      }
      const handleFallbackVisibility = () => {
        if (document.hidden) stopRotation();
        else startRotation();
      };
      document.addEventListener('visibilitychange', handleFallbackVisibility);
      startRotation();
      window.addEventListener('beforeunload', () => {
        stopRotation();
        if (fallbackObserver) fallbackObserver.disconnect();
        document.removeEventListener('visibilitychange', handleFallbackVisibility);
      }, { once: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMinecraftEarth);
  } else {
    initMinecraftEarth();
  }
})();
