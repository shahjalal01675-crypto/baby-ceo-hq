
(function (global) {
  "use strict";

  const ZONES = {
    bedroom:    { x: -20, z: -10, en: "Bedroom",        bn: "শোবার ঘর",      color: "#a78bfa" },
    bathroom:   { x: -20, z: 10,  en: "Bathroom",       bn: "বাথরুম",        color: "#38bdf8" },
    kitchen:    { x: -8,  z: -10, en: "Kitchen",        bn: "রান্নাঘর",      color: "#fb923c" },
    playroom:   { x: -8,  z: 10,  en: "Playroom",       bn: "খেলার ঘর",      color: "#2ec4b6" },
    hallway:    { x: -3,  z: 0,   en: "Hallway",        bn: "সদর দরজা",      color: "#f59e0b" },
    laundry:    { x: -20, z: -25, en: "Laundry Nook",   bn: "কাপড়ের ঘর",    color: "#818cf8" },
    art_studio: { x: -8,  z: -25, en: "Art Studio",     bn: "আঁকার স্টুডিও", color: "#f472b6" },
    stage:      { x: -14, z: 26,  en: "Pitch Stage",    bn: "গল্প ও গান মঞ্চ", color: "#e63946" },
    park:       { x: 26,  z: -24, en: "Sunny Park",     bn: "সানি পার্ক",     color: "#22c55e" },
    bank:       { x: 26,  z: -10, en: "CEO Bank",       bn: "সিইও ব্যাংক",    color: "#f5b700" },
    market:     { x: 26,  z: 3,   en: "Mini-Market",    bn: "মিনি-মার্কেট",   color: "#ec4899" },
    workshop:   { x: 40,  z: 3,   en: "Science Lab",    bn: "বিজ্ঞান ল্যাব",  color: "#118ab2" },
    office:     { x: 26,  z: 18,  en: "Baby CEO Office",bn: "বেবি সিইও অফিস", color: "#3d7eff" },
    rooftop:    { x: 26,  z: 29.5,en: "Rocket Pad",     bn: "রকেট প্যাড",    color: "#ef476f" },
  };

  const DESIGN_COLORS = [0xc98b52, 0x3d7eff, 0xef476f, 0x2ec4b6, 0xffd447, 0x7b61ff];

  // Smooth Pixar-Style Easing & Frame-Rate Independent Damping Helpers
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - clamp01(t), 3); }
  function easeInOutCubic(t) {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function easeOutBack(t) {
    const x = clamp01(t);
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }
  function easeOutBounce(t) {
    let x = clamp01(t);
    const n1 = 7.5625, d1 = 2.75;
    if (x < 1 / d1) return n1 * x * x;
    if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
    if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
    return n1 * (x -= 2.625 / d1) * x + 0.984375;
  }
  function damp(a, b, lambda, dt) {
    return a + (b - a) * (1 - Math.exp(-lambda * dt));
  }

  function mStd(color, rough, metal, emissive) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: rough !== undefined ? rough : 0.6,
      metalness: metal || 0.04,
      emissive: emissive || 0x000000,
    });
  }

  class BabyCEOWorld {
    constructor(container, callbacks) {
      this.container = container;
      this.cb = callbacks || {};
      this.ZONES = ZONES;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x70d6ff);
      this.scene.fog = new THREE.Fog(0x70d6ff, 66, 145);

      this.camera = new THREE.PerspectiveCamera(
        52,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.2,
        220
      );

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(container.clientWidth, container.clientHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.appendChild(this.renderer.domElement);

      this.clock = new THREE.Clock();
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();

      // Player, Car & Smooth Cinematic Camera state
      this.joyX = 0;
      this.joyY = 0;
      this.keys = {};
      this.camYaw = 0.0;
      this.camPitch = 0.52;
      this.camDist = 11.2;
      this.curCamDist = 11.2;
      this.curCamPitch = 0.52;
      this.curCamFocus = new THREE.Vector3(-7.5, 1.3, 8.5);
      this.isDriving = false;
      this.jumpVel = 0;
      this.playerY = 0;
      this.celebTimer = 0;
      this.waveTimer = 0;

      // Close-Up Action Camera & Perfected Physical Activity Animation State
      this.taskAnim = { type: "none", timer: 0, duration: 0, obj: null, data: {} };
      this.actionCamTimer = 0;
      this.actionCamTarget = new THREE.Vector3();
      this.exerciseStep = 0;
      this.arcAnims = []; // Smooth parabolic arc & elastic pop-in animations

      // Mission 3D state
      this.activeMission = null;
      this.missionGroup = new THREE.Group();
      this.scene.add(this.missionGroup);
      this.spawnedProps = [];
      this.targetRing = null;
      this.carriedProp = null;
      this.missionProgress = 0;
      this.missionGoal = 3;
      this.sortRule = "color";
      this.particles3d = [];
      this.liveStation = null;
      this.serveSlots = [];
      this.sweepCrumbs = [];
      this.wipePuddle = null;
      this.wipeSponge = null;
      this.sweepBroom = null;
      this.npcBall = null;
      this.npcBallAnim = 0;

      // Designer state
      this.designMode = false;
      this.designGroup = new THREE.Group();
      this.scene.add(this.designGroup);
      this.designObjects = [];
      this.selectedDesignIdx = -1;
      this.designSelRing = null;

      // Living world refs
      this.palms = [];
      this.lampGlows = [];
      this.shopStageProps = {};
      this.npcs = {};
      this.npcPatrols = {};
      this.butterflies = [];
      this.aiCar = null;
      this.aiCarDir = 1;
      this.wallBoxes = [];
      this.minimapCanvas = null;

      this._setupLights();
      this._buildWorld();
      this._buildCharacters();
      this._buildWaypointAndArrow();
      this._bindCameraAndTap();

      window.addEventListener("resize", () => this.onResize());
      window.addEventListener("keydown", (e) => { this.keys[e.code] = true; });
      window.addEventListener("keyup", (e) => { this.keys[e.code] = false; });

      this.animate();
    }

    _setupLights() {
      this.hemi = new THREE.HemisphereLight(0xdff6ff, 0x6ba368, 0.88);
      this.scene.add(this.hemi);

      this.sun = new THREE.DirectionalLight(0xfff6dd, 1.05);
      this.sun.position.set(32, 46, 24);
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.camera.near = 5;
      this.sun.shadow.camera.far = 130;
      const d = 56;
      this.sun.shadow.camera.left = -d;
      this.sun.shadow.camera.right = d;
      this.sun.shadow.camera.top = d;
      this.sun.shadow.camera.bottom = -d;
      this.scene.add(this.sun);

      const starGeo = new THREE.BufferGeometry();
      const pos = [];
      for (let i = 0; i < 180; i++) {
        pos.push((Math.random() - 0.5) * 160, 26 + Math.random() * 28, (Math.random() - 0.5) * 160);
      }
      starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff5a5, size: 0.6 }));
      this.stars.visible = false;
      this.scene.add(this.stars);
    }

    setNightMode(isNight) {
      if (isNight) {
        this.scene.background.setHex(0x101c42);
        this.scene.fog.color.setHex(0x101c42);
        this.hemi.intensity = 0.36;
        this.sun.intensity = 0.26;
        this.stars.visible = true;
      } else {
        this.scene.background.setHex(0x70d6ff);
        this.scene.fog.color.setHex(0x70d6ff);
        this.hemi.intensity = 0.88;
        this.sun.intensity = 1.05;
        this.stars.visible = false;
      }
      this.lampGlows.forEach((m) => {
        m.material.emissive.setHex(isNight ? 0xffd447 : 0x332200);
      });
    }

    _addWall(x, z, w, d, h, color, noCollide) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mStd(color, 0.72));
      mesh.position.set(x, h / 2, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      if (!noCollide) {
        this.wallBoxes.push({ minX: x - w / 2 - 0.52, maxX: x + w / 2 + 0.52, minZ: z - d / 2 - 0.52, maxZ: z + d / 2 + 0.52 });
      }
      return mesh;
    }

    _addFloor(x, z, w, d, matOrTex, y) {
      const mat = matOrTex.isMaterial ? matOrTex : new THREE.MeshStandardMaterial({ map: matOrTex, roughness: 0.78 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y || 0.02, z);
      m.receiveShadow = true;
      this.scene.add(m);
      return m;
    }

    _addPalmTree(x, z) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 5.2, 8), mStd(0x9c6644, 0.85));
      trunk.position.y = 2.6;
      trunk.rotation.z = 0.08;
      trunk.castShadow = true;
      g.add(trunk);

      const crown = new THREE.Group();
      crown.position.set(0.22, 5.1, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.55), mStd(0x2ecc71, 0.6));
        frond.position.set(Math.cos(a) * 1.0, -0.1, Math.sin(a) * 1.0);
        frond.rotation.y = -a;
        frond.rotation.z = -0.35;
        frond.castShadow = true;
        crown.add(frond);
      }
      g.add(crown);
      this.scene.add(g);
      this.palms.push(crown);
    }

    _addStreetLamp(x, z) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 8), mStd(0x2ec4b6, 0.4, 0.3));
      pole.position.set(x, 2.3, z);
      this.scene.add(pole);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), mStd(0xfff3b0, 0.2, 0.1, 0x332200));
      bulb.position.set(x, 4.75, z);
      this.scene.add(bulb);
      this.lampGlows.push(bulb);
    }

    _buildWorld() {
      const tex = Props3D.createTextures();
      this._addFloor(10, 0, 145, 140, tex.grass, 0.0);

      for (let i = 0; i < 9; i++) {
        const cg = new THREE.Group();
        cg.position.set(-34 + i * 11, 23 + (i % 3) * 3, -34 + (i % 4) * 20);
        for (let j = 0; j < 3; j++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(2.2 + (j === 1 ? 0.8 : 0), 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          puff.position.x = (j - 1) * 2.0;
          cg.add(puff);
        }
        this.scene.add(cg);
      }

      // 1. FAMILY HOUSE + LAUNDRY & ART STUDIO WINGS
      this._addFloor(-20, -10, 12, 16, tex.wood, 0.03);
      this._addFloor(-20, 10, 12, 16, tex.tile, 0.03);
      this._addFloor(-8, -10, 12, 16, tex.kitchenTile, 0.03);
      this._addFloor(-8, 10, 12, 16, tex.wood, 0.03);
      this._addFloor(-3, 0, 4, 5, mStd(0xffd447, 0.8), 0.04);
      this._addFloor(-20, -24.5, 12, 13, tex.tile, 0.03);
      this._addFloor(-8, -24.5, 12, 13, mStd(0xfef08a, 0.82), 0.03);

      this._addWall(-26, -6.5, 0.6, 49, 2.6, 0xfff1d6);
      this._addWall(-14, -31, 24, 0.6, 2.6, 0xfff1d6);
      this._addWall(-21.5, 18, 9, 0.6, 2.6, 0xfff1d6);
      this._addWall(-6.5, 18, 9, 0.6, 2.6, 0xfff1d6);
      this._addWall(-2, -10.5, 0.6, 15, 2.6, 0xfff1d6);
      this._addWall(-2, 10.5, 0.6, 15, 2.6, 0xfff1d6);

      this._addWall(-14, -27.5, 0.4, 7, 2.1, 0xe0e7ff);
      this._addWall(-14, -13, 0.4, 10, 2.1, 0xfde2e4);
      this._addWall(-14, 13, 0.4, 10, 2.1, 0xe0f2fe);
      this._addWall(-22, -18, 8, 0.4, 2.1, 0xe0e7ff);
      this._addWall(-6, -18, 8, 0.4, 2.1, 0xfbcfe8);
      this._addWall(-21.5, 0, 9, 0.4, 2.1, 0xfde2e4);
      this._addWall(-6.5, 0, 9, 0.4, 2.1, 0xfff3b0);

      const homeSign = Props3D.makeSign("🏠 BABY CEO HOME", "#ff6b6b", "#ffffff", 4.6, 1.1);
      homeSign.position.set(-1.6, 3.6, 0);
      homeSign.rotation.y = Math.PI / 2;
      this.scene.add(homeSign);

      const artSign = Props3D.makeSign("🎨 ART STUDIO", "#ec4899", "#ffffff", 4.0, 0.95);
      artSign.position.set(-1.6, 3.2, -25);
      artSign.rotation.y = Math.PI / 2;
      this.scene.add(artSign);

      const washer = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 1.6), mStd(0xffffff, 0.25));
      washer.position.set(-24.4, 0.9, -29.2);
      this.scene.add(washer);
      const washDoor = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 18), mStd(0x38bdf8, 0.2, 0.5));
      washDoor.position.set(-24.4, 0.95, -28.38);
      this.scene.add(washDoor);

      const artRug = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.04, 24), mStd(0xf472b6, 0.85));
      artRug.position.set(-8, 0.04, -25);
      this.scene.add(artRug);

      const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 4.4), mStd(0x6366f1, 0.6));
      bedFrame.position.set(-23.2, 0.35, -14.2);
      bedFrame.castShadow = true;
      this.scene.add(bedFrame);
      const blanket = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.35, 3.2), mStd(0x38bdf8, 0.7));
      blanket.position.set(-23.2, 0.85, -13.6);
      this.scene.add(blanket);
      const bedPillow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.9), mStd(0xffffff, 0.8));
      bedPillow.position.set(-23.2, 0.9, -15.6);
      this.scene.add(bedPillow);
      const closet = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.6, 3.2), mStd(0xd97706, 0.55));
      closet.position.set(-24.8, 1.3, -6.5);
      this.scene.add(closet);

      const vanity = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 3.4), mStd(0xffffff, 0.3));
      vanity.position.set(-24.6, 0.55, 11.5);
      this.scene.add(vanity);
      const sinkBasin = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.5, 0.22, 16), mStd(0x7dd3fc, 0.15));
      sinkBasin.position.set(-24.5, 1.16, 11.5);
      this.scene.add(sinkBasin);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 2.2), mStd(0xcffafe, 0.05, 0.85));
      mirror.position.set(-25.55, 2.0, 11.5);
      this.scene.add(mirror);
      const tub = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 4.4), mStd(0xffffff, 0.25));
      tub.position.set(-18.5, 0.42, 15.2);
      this.scene.add(tub);

      const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.7, 1.8), mStd(0xe2e8f0, 0.25, 0.3));
      fridge.position.set(-12.2, 1.35, -16.2);
      this.scene.add(fridge);
      const kCounter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.1, 1.7), mStd(0xfef3c7, 0.4));
      kCounter.position.set(-6.5, 0.55, -16.5);
      this.scene.add(kCounter);
      const dTable = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 2.4), mStd(0xc98b52, 0.5));
      dTable.position.set(-7.5, 1.05, -10.5);
      dTable.castShadow = true;
      this.scene.add(dTable);
      [[-9.1, -11.4], [-5.9, -11.4], [-9.1, -9.6], [-5.9, -9.6]].forEach(([x, z]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.05, 0.2), mStd(0x9c6644, 0.6));
        leg.position.set(x, 0.52, z);
        this.scene.add(leg);
      });

      const playRug = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.04, 5.0), mStd(0xffe066, 0.9));
      playRug.position.set(-8.0, 0.04, 9.8);
      this.scene.add(playRug);
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.0, 1.8), mStd(0x3d7eff, 0.75));
      sofa.position.set(-8.0, 0.5, 16.0);
      this.scene.add(sofa);
      const toyBin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.85, 1.5), mStd(0xef476f, 0.5));
      toyBin.position.set(-3.8, 0.42, 14.8);
      this.scene.add(toyBin);

      const shoeRack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 2.4), mStd(0x9c6644, 0.6));
      shoeRack.position.set(-2.9, 0.35, -3.5);
      this.scene.add(shoeRack);

      // 2. MUSIC & PITCH STAGE PAVILION
      this._addFloor(-14, 26, 20, 11, mStd(0x312e81, 0.7), 0.035);
      const stageSign = Props3D.makeSign("🎤 PITCH & MUSIC STAGE", "#e63946", "#ffd447", 5.6, 1.15);
      stageSign.position.set(-14, 3.8, 31.2);
      stageSign.rotation.y = Math.PI;
      this.scene.add(stageSign);
      [[-20, 30.8], [-8, 30.8]].forEach(([x, z]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.0, 8), mStd(0x1e293b, 0.4));
        post.position.set(x, 2.0, z);
        this.scene.add(post);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mStd(0xffd447, 0.2, 0.2, 0x553300));
        lamp.position.set(x, 4.05, z);
        this.scene.add(lamp);
        this.lampGlows.push(lamp);
      });

      // 3. PALM AVENUE + LIVING AI TRAFFIC
      this._addFloor(0.5, 0, 4.5, 76, mStd(0xffd6e0, 0.85), 0.025);
      this._addFloor(15.5, 0, 4.5, 76, mStd(0xcaf0f8, 0.85), 0.025);
      this._addFloor(8.0, 0, 10.5, 76, tex.road, 0.03);

      [-28, -16, -6, 6, 16, 28].forEach((z) => {
        this._addPalmTree(1.2, z);
        this._addPalmTree(14.8, z);
      });
      [-22, -10, 10, 22].forEach((z) => {
        this._addStreetLamp(2.0, z);
        this._addStreetLamp(14.0, z);
      });

      this.car = Props3D.createMiniCar();
      this.car.position.set(5.4, 0.03, 1.5);
      this.scene.add(this.car);

      this.aiCar = Props3D.createAICruiser();
      this.aiCar.position.set(10.6, 0.03, -24);
      this.scene.add(this.aiCar);

      // 4. SUNNY PARK
      const parkPath = new THREE.Mesh(new THREE.RingGeometry(4.2, 6.0, 28), mStd(0xfef3c7, 0.85));
      parkPath.rotation.x = -Math.PI / 2;
      parkPath.position.set(26, 0.035, -24);
      this.scene.add(parkPath);
      const parkSign = Props3D.makeSign("🌳 SUNNY PARK", "#16a34a", "#ffffff", 4.4, 1.0);
      parkSign.position.set(17.5, 2.4, -24);
      parkSign.rotation.y = -Math.PI / 2;
      this.scene.add(parkSign);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 1.0), mStd(0x9c6644, 0.7));
      bench.position.set(26, 0.35, -18.5);
      this.scene.add(bench);
      [[20, -30], [33, -29], [34, -19]].forEach(([x, z]) => this._addPalmTree(x, z));

      [0xffd447, 0xf472b6, 0x38bdf8].forEach((col, i) => {
        const bf = Props3D.createButterfly(col);
        bf.position.set(24 + i * 2, 1.8, -24);
        this.scene.add(bf);
        this.butterflies.push({ mesh: bf, phase: i * 2.1, r: 3.2 + i * 0.8 });
      });

      // 5. BABY CEO BANK & VAULT
      this._addFloor(26, -10, 16, 11, mStd(0xe0f2fe, 0.45), 0.03);
      this._addWall(34, -10, 0.6, 11, 3.0, 0xfde68a);
      this._addWall(26, -15.5, 16, 0.6, 3.0, 0xfde68a);
      this._addWall(26, -4.5, 16, 0.6, 3.0, 0xfde68a);
      [-13.5, -6.5].forEach((z) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 3.2, 12), mStd(0xffd447, 0.3, 0.5));
        col.position.set(18.2, 1.6, z);
        this.scene.add(col);
      });
      const bankSign = Props3D.makeSign("🏦 BABY CEO BANK", "#b45309", "#ffd447", 4.8, 1.1);
      bankSign.position.set(17.8, 3.8, -10);
      bankSign.rotation.y = -Math.PI / 2;
      this.scene.add(bankSign);

      // 6. MINI-MARKET & SHOP
      this._addFloor(25.5, 3, 15, 11, tex.kitchenTile, 0.03);
      this._addWall(25.5, -2.5, 15, 0.6, 2.8, 0xffd6e0);
      this._addWall(25.5, 8.5, 15, 0.6, 2.8, 0xffd6e0);
      for (let i = 0; i < 5; i++) {
        const aw = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.24, 2.1), mStd(i % 2 === 0 ? 0xff4d6d : 0xffffff, 0.5));
        aw.position.set(17.6, 3.1, -1.2 + i * 2.1);
        aw.rotation.z = 0.25;
        this.scene.add(aw);
      }
      const shopSign = Props3D.makeSign("🏪 MINI-MARKET", "#ec4899", "#ffffff", 4.6, 1.05);
      shopSign.position.set(17.8, 4.0, 3);
      shopSign.rotation.y = -Math.PI / 2;
      this.scene.add(shopSign);

      const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 4.2), mStd(0x2ec4b6, 0.4));
      counter.position.set(29.8, 0.5, 6.2);
      this.scene.add(counter);

      // 7. SCIENCE & ENGINEERING WORKSHOP
      this._addFloor(40, 3, 14, 15, tex.tile, 0.03);
      this._addWall(47, 3, 0.6, 15, 2.8, 0x38bdf8);
      this._addWall(40, -4.5, 14, 0.6, 2.8, 0x38bdf8);
      this._addWall(40, 10.5, 14, 0.6, 2.8, 0x38bdf8);
      const labSign = Props3D.makeSign("🔬 SCIENCE & LAB", "#0284c7", "#ffffff", 4.8, 1.05);
      labSign.position.set(40, 3.6, -4.1);
      this.scene.add(labSign);
      const workbench = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 1.4), mStd(0xf59e0b, 0.55));
      workbench.position.set(42.5, 0.45, -2.5);
      this.scene.add(workbench);

      // 8. BABY CEO OFFICE & ROCKET LAUNCHPAD
      this._addFloor(26, 18, 16, 14, tex.officeFloor, 0.03);
      this._addWall(34, 18, 0.6, 14, 3.0, 0x93c5fd);
      this._addWall(26, 11, 16, 0.6, 3.0, 0x93c5fd);
      this._addWall(20.5, 25, 5, 0.6, 3.0, 0x93c5fd);
      this._addWall(31.5, 25, 5, 0.6, 3.0, 0x93c5fd);

      const hqSign = Props3D.makeSign("🏢 BABY CEO HQ", "#1e3c72", "#ffd447", 5.2, 1.2);
      hqSign.position.set(17.8, 3.8, 18);
      hqSign.rotation.y = -Math.PI / 2;
      this.scene.add(hqSign);

      const ceoDesk = Props3D.createDesignFurniture("desk", 0xb87333);
      ceoDesk.position.set(27.5, 0.03, 18);
      ceoDesk.rotation.y = -Math.PI / 2;
      this.scene.add(ceoDesk);
      const laptop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.08), mStd(0x38bdf8, 0.2));
      laptop.position.set(27.5, 1.32, 18);
      laptop.rotation.y = -Math.PI / 2;
      this.scene.add(laptop);

      this._addFloor(26, 29.5, 16, 9, mStd(0x1e293b, 0.6), 0.04);
      const padRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.1, 24), mStd(0xffd447, 0.3, 0.3, 0x443300));
      padRing.rotation.x = -Math.PI / 2;
      padRing.position.set(26, 0.06, 29.5);
      this.scene.add(padRing);

      this.hqRocket = Props3D.createProp("rocket");
      this.hqRocket.scale.setScalar(2.4);
      this.hqRocket.position.set(26, 0.06, 29.5);
      this.scene.add(this.hqRocket);

      const trophyObj = Props3D.createDesignFurniture("trophy", 0xffd447);
      trophyObj.position.set(32.2, 0.03, 14);
      trophyObj.visible = false;
      this.scene.add(trophyObj);
      this.shopStageProps.trophy = trophyObj;

      const bonsaiObj = Props3D.createDesignFurniture("bonsai", 0x10b981);
      bonsaiObj.position.set(32.2, 0.03, 22);
      bonsaiObj.visible = false;
      this.scene.add(bonsaiObj);
      this.shopStageProps.bonsai = bonsaiObj;

      const carpetObj = Props3D.createDesignFurniture("rug", 0x7b61ff);
      carpetObj.position.set(24, 0.04, 18);
      carpetObj.visible = false;
      this.scene.add(carpetObj);
      this.shopStageProps.carpet = carpetObj;
    }

    _buildCharacters() {
      this.player = Props3D.createHumanCharacter({
        scale: 1.0, skin: 0xf4c29f, hair: 0x2b1d14, suit: 0x243b6b, pants: 0x1e3562,
        tie: 0xe63946, shoes: 0xd62828, isBaby: true,
      });
      this.player.position.set(-7.5, 0, 8.5);
      this.scene.add(this.player);

      this.chip = Props3D.createChipRobot();
      this.chip.position.set(-5.8, 1.7, 8.5);
      this.scene.add(this.chip);

      this.npcs.mom = Props3D.createHumanCharacter({
        scale: 1.25, skin: 0xf2be9b, hair: 0x1e140e, suit: 0xec4899, pants: 0xbe185d,
        tie: 0, shoes: 0xf472b6, hasDress: true,
      });
      this.npcs.mom.position.set(-6.5, 0, -13.5);
      this.scene.add(this.npcs.mom);
      this.npcPatrols.mom = { a: new THREE.Vector3(-9.5, 0, -13.5), b: new THREE.Vector3(-4.5, 0, -13.5), t: 0, speed: 0.22 };

      this.npcs.dad = Props3D.createHumanCharacter({
        scale: 1.32, skin: 0xeab58e, hair: 0x1b120c, suit: 0x0ea5e9, pants: 0x1e3a5f,
        tie: 0xffd447, shoes: 0x334155,
      });
      this.npcs.dad.position.set(-10.5, 0, 14.0);
      this.scene.add(this.npcs.dad);
      this.npcPatrols.dad = { a: new THREE.Vector3(-11.5, 0, 13.5), b: new THREE.Vector3(-4.5, 0, 12.0), t: 0.4, speed: 0.18 };

      this.npcs.friend = Props3D.createHumanCharacter({
        scale: 1.02, skin: 0xf6c7a5, hair: 0x4a2c16, suit: 0x06d6a0, pants: 0x059669,
        tie: 0, shoes: 0xff9f1c, isBaby: true,
      });
      this.npcs.friend.position.set(24, 0, -23);
      this.scene.add(this.npcs.friend);
      this.npcPatrols.friend = { circle: { cx: 26, cz: -24, r: 5.0 }, angle: 0, speed: 0.42 };

      this.npcs.shopkeeper = Props3D.createHumanCharacter({
        scale: 1.25, skin: 0xe8b48c, hair: 0x261a12, suit: 0xffffff, pants: 0x334155,
        tie: 0, shoes: 0x1e293b, apron: true,
      });
      this.npcs.shopkeeper.position.set(30.8, 0, 6.2);
      this.npcs.shopkeeper.rotation.y = -Math.PI / 2;
      this.scene.add(this.npcs.shopkeeper);

      this.npcs.puppy = Props3D.createPuppy();
      this.npcs.puppy.position.set(23, 0, 21);
      this.scene.add(this.npcs.puppy);

      this.npcs.teddy = Props3D.createTeddy();
      this.npcs.teddy.position.set(-21.5, 0, -11.5);
      this.scene.add(this.npcs.teddy);
    }

    _buildWaypointAndArrow() {
      const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffd447, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
      this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 10, 18, 1, true), beaconMat);
      this.beacon.position.set(-8, 5, 10);
      this.scene.add(this.beacon);

      this.guideArrow = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 10), new THREE.MeshBasicMaterial({ color: 0xffd447 }));
      cone.rotation.x = Math.PI / 2;
      cone.position.z = 0.2;
      this.guideArrow.add(cone);
      this.scene.add(this.guideArrow);

      this.designSelRing = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.45, 24),
        new THREE.MeshBasicMaterial({ color: 0x06d6a0, side: THREE.DoubleSide })
      );
      this.designSelRing.rotation.x = -Math.PI / 2;
      this.designSelRing.position.y = 0.08;
      this.designSelRing.visible = false;
      this.scene.add(this.designSelRing);
    }

    applyOwnedUpgrades(ownedList) {
      const owned = ownedList || [];
      if (this.player && this.player.userData.crown) this.player.userData.crown.visible = owned.includes("crown");
      if (this.shopStageProps.trophy) this.shopStageProps.trophy.visible = owned.includes("trophy");
      if (this.shopStageProps.bonsai) this.shopStageProps.bonsai.visible = owned.includes("bonsai");
      if (this.shopStageProps.carpet) this.shopStageProps.carpet.visible = owned.includes("carpet");
      this.puppyFollows = owned.includes("puppy");
      this.hasSuperRocket = owned.includes("rocket");
    }

    // ---------------------------------------------------------
    // Dynamic 3D Scene & Real-Life Flow Spawner (14 Scenes & 22 Direct 3D Flows!)
    // ---------------------------------------------------------
    loadMission(mission) {
      this.activeMission = mission;
      this._dropCarried(true);
      while (this.missionGroup.children.length > 0) this.missionGroup.remove(this.missionGroup.children[0]);

      this.spawnedProps = [];
      this.targetRing = null;
      this.liveStation = null;
      this.serveSlots = [];
      this.sweepCrumbs = [];
      this.wipePuddle = null;
      this.wipeSponge = null;
      this.sweepBroom = null;
      this.npcBall = null;
      this.npcBallAnim = 0;
      this.missionProgress = 0;
      this.exerciseStep = 0;
      this.sortRule = "color";
      this.arcAnims = [];
      this.taskAnim = { type: "none", timer: 0, duration: 0, obj: null, data: {} };
      this.actionCamTimer = 0;

      const s3 = (mission && mission.scene3d) || {
        zone: "playroom", interaction: "laundry_hang", props: ["block_sq_red", "block_sq_blue"], npc: "none", role_hat: "none", count: 3,
      };
      const zc = ZONES[s3.zone] || ZONES.playroom;
      this.missionGoal = s3.count || 3;

      const hats = this.player.userData.hats || {};
      Object.keys(hats).forEach((k) => { hats[k].visible = (k === s3.role_hat); });

      this.beacon.position.set(zc.x, 5, zc.z);
      this.beacon.visible = true;

      const addGlowRing = (parent, color, radius) => {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry((radius || 0.55), (radius || 0.55) + 0.16, 20),
          new THREE.MeshBasicMaterial({ color: color || 0xffd447, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.06;
        parent.add(ring);
        return ring;
      };

      const inter = s3.interaction || "laundry_hang";
      const plist = s3.props && s3.props.length ? s3.props : ["block_sq_red", "block_sq_blue"];
      const titleLower = (mission && mission.en && mission.en.title || "").toLowerCase();

      if (inter === "paint_art") {
        this.missionGoal = 3;
        const st = Props3D.createArtEaselStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xf472b6, 1.55);
        st.userData.kind = "art_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "playdough") {
        this.missionGoal = 3;
        const st = Props3D.createPlaydoughStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xf472b6, 1.65);
        st.userData.kind = "playdough_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "music_pitch") {
        this.missionGoal = 3;
        const st = Props3D.createMusicStageStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xffd447, 1.85);
        st.userData.kind = "music_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "bank_vault") {
        this.missionGoal = 3;
        const st = Props3D.createBankVaultStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xffd447, 1.9);
        st.userData.kind = "bank_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "checkout") {
        this.missionGoal = 3;
        const st = Props3D.createCheckoutStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xec4899, 1.75);
        st.userData.kind = "checkout_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "car_ramp") {
        this.missionGoal = 3;
        const st = Props3D.createCarRampStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x38bdf8, 2.2);
        st.userData.kind = "ramp_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "science_lab") {
        this.missionGoal = 3;
        const st = Props3D.createScienceLabStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x38bdf8, 1.75);
        st.userData.kind = "science_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "cook_prep") {
        this.missionGoal = 3;
        const st = Props3D.createCookPrepStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xfb923c, 1.65);
        st.userData.kind = "cook_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "laundry_hang") {
        this.missionGoal = 3;
        const st = Props3D.createLaundryRackStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x818cf8, 1.65);
        st.userData.kind = "laundry_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "pour") {
        this.missionGoal = 3;
        const isDry = titleLower.includes("bean") || titleLower.includes("oat") || titleLower.includes("rice") || titleLower.includes("flour");
        const st = Props3D.createPourStation(isDry);
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x38bdf8, 1.35);
        st.userData.kind = "pour_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "sweep") {
        this.missionGoal = 3;
        const st = new THREE.Group();
        st.position.set(zc.x, 0.04, zc.z);
        addGlowRing(st, 0xffbe0b, 1.65);
        const dustpan = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.85), mStd(0xef476f, 0.4));
        dustpan.position.set(0, 0.08, -1.05);
        st.add(dustpan);
        this.sweepBroom = Props3D.createProp("broom");
        this.sweepBroom.position.set(0.85, 0.04, 0.2);
        this.sweepBroom.scale.setScalar(1.3);
        st.add(this.sweepBroom);
        for (let i = 0; i < 6; i++) {
          const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14), mStd(0xd4a373, 0.85));
          c.position.set(-0.9 + (i % 3) * 0.85, 0.12, 0.15 + Math.floor(i / 3) * 0.65);
          st.add(c);
          this.sweepCrumbs.push(c);
        }
        st.userData = { kind: "sweep_station" };
        this.missionGroup.add(st);
        this.targetRing = st;

      } else if (inter === "wipe") {
        this.missionGoal = 3;
        const st = new THREE.Group();
        st.position.set(zc.x, 0.04, zc.z);
        addGlowRing(st, 0x38bdf8, 1.5);
        this.wipePuddle = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 0.04, 24),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.25 })
        );
        this.wipePuddle.position.y = 0.04;
        st.add(this.wipePuddle);
        this.wipeSponge = Props3D.createProp("sponge");
        this.wipeSponge.position.set(0.65, 0.08, 0.35);
        this.wipeSponge.scale.setScalar(1.35);
        st.add(this.wipeSponge);
        st.userData = { kind: "wipe_station" };
        this.missionGroup.add(st);
        this.targetRing = st;

      } else if (inter === "wash") {
        this.missionGoal = 3;
        const st = Props3D.createWashStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x06d6a0, 1.45);
        st.userData.kind = "wash_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "water_plant") {
        this.missionGoal = 3;
        const st = Props3D.createPlantStation();
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x22c55e, 1.45);
        st.userData.kind = "plant_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else if (inter === "serve_table") {
        this.missionGoal = 3;
        for (let i = 0; i < 3; i++) {
          const pt = plist[i % plist.length];
          const p = Props3D.createProp(pt);
          p.position.set(zc.x - 2.2 + i * 2.1, 0.04, zc.z + 2.4);
          p.scale.setScalar(1.25);
          addGlowRing(p, 0xffd447, 0.6);
          p.userData.kind = "pickup";
          p.userData.propType = pt;
          this.missionGroup.add(p);
          this.spawnedProps.push(p);

          const slot = new THREE.Group();
          slot.position.set(zc.x - 1.4 + i * 1.4, 0.06, zc.z - 1.8);
          addGlowRing(slot, 0x06d6a0, 0.52);
          slot.userData = { filled: false };
          this.missionGroup.add(slot);
          this.serveSlots.push(slot);
        }
        const drop = new THREE.Group();
        drop.position.set(zc.x, 0.04, zc.z - 1.8);
        const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), new THREE.MeshBasicMaterial({ color: 0x06d6a0 }));
        marker.position.y = 1.45;
        drop.add(marker);
        drop.userData = { kind: "drop_zone", marker, isServe: true };
        this.missionGroup.add(drop);
        this.targetRing = drop;

      } else if (inter === "exercise") {
        this.missionGoal = 3;
        const matG = new THREE.Group();
        matG.position.set(zc.x, 0.04, zc.z);
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 24), mStd(0x06d6a0, 0.5));
        matG.add(pad);
        addGlowRing(matG, 0xffd447, 1.95);
        matG.userData = { kind: "exercise_mat" };
        this.missionGroup.add(matG);
        this.targetRing = matG;

      } else if (inter === "decide") {
        this.missionGoal = 1;
        [-1.8, 1.8].forEach((dx, idx) => {
          const ped = new THREE.Group();
          ped.position.set(zc.x + dx, 0.03, zc.z);
          const col = idx === 0 ? 0x3d7eff : 0xef476f;
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.55, 18), mStd(col, 0.35));
          base.position.y = 0.28;
          ped.add(base);
          const item = Props3D.createProp(plist[idx % plist.length]);
          item.position.y = 0.58;
          item.scale.setScalar(1.3);
          ped.add(item);
          addGlowRing(ped, 0xffd447, 1.0);
          ped.userData = { kind: "choice", choiceIdx: idx, propType: plist[idx % plist.length], bobTarget: item };
          this.missionGroup.add(ped);
          this.spawnedProps.push(ped);
        });

      } else if (inter === "sort") {
        this.missionGoal = 4;
        const binPositions = [[-2.4, -1.8], [2.4, -1.8]];
        this.sortBins = binPositions.map(([dx, dz], idx) => {
          const b = new THREE.Group();
          b.position.set(zc.x + dx, 0.03, zc.z + dz);
          const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 1.3), mStd(idx === 0 ? 0xef476f : 0x3d7eff, 0.4));
          box.position.y = 0.42;
          b.add(box);
          addGlowRing(b, idx === 0 ? 0xef476f : 0x3d7eff, 1.05);
          b.userData = { kind: "sort_bin", side: idx === 0 ? "left" : "right", mesh: box };
          this.missionGroup.add(b);
          return b;
        });

        ["block_round_red", "block_sq_blue", "block_sq_red", "block_round_blue"].forEach((tk, i) => {
          const p = Props3D.createProp(tk);
          p.position.set(zc.x - 2.4 + i * 1.6, 0.03, zc.z + 1.8);
          p.scale.setScalar(1.25);
          addGlowRing(p, 0xffd447, 0.55);
          p.userData.kind = "pickup";
          p.userData.propType = tk;
          this.missionGroup.add(p);
          this.spawnedProps.push(p);
        });

      } else if (inter === "build") {
        this.missionGoal = 4;
        const matG = new THREE.Group();
        matG.position.set(zc.x, 0.04, zc.z);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 2.8), mStd(0x118ab2, 0.4));
        matG.add(pad);
        addGlowRing(matG, 0xffd447, 1.65);
        matG.userData = { kind: "build_mat", propList: plist };
        this.missionGroup.add(matG);
        this.targetRing = matG;

      } else if (inter === "npc") {
        this.missionGoal = 2;
        const npcKey = (s3.npc && s3.npc !== "none" && this.npcs[s3.npc]) ? s3.npc : "mom";
        const npcObj = this.npcs[npcKey];
        if (npcObj) {
          npcObj.position.set(zc.x + 1.5, 0, zc.z - 1.2);
          const ringG = new THREE.Group();
          ringG.position.set(zc.x + 1.5, 0.04, zc.z - 1.2);
          addGlowRing(ringG, 0xec4899, 1.4);
          this.npcBall = Props3D.createProp(plist[0] || "ball");
          this.npcBall.position.set(0, 0.1, 0.9);
          ringG.add(this.npcBall);
          ringG.userData = { kind: "npc_spot", npcKey };
          this.missionGroup.add(ringG);
          this.targetRing = ringG;
        }

      } else if (inter === "memory") {
        // 21. v4 DIRECT IN-WORLD 3D MAGIC CUP MEMORY STATION!
        this.missionGoal = 3;
        const st = Props3D.createMemoryCupStation(plist[0] || "apple");
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0x7b61ff, 1.7);
        st.userData.kind = "memory_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;

      } else {
        // 22. v4 DIRECT IN-WORLD 3D BREATHING LOTUS & LAUNCHABLE MINI-ROCKET STATION!
        this.missionGoal = 3;
        const st = Props3D.createPatienceLotusStation(s3.zone === "rooftop");
        st.position.set(zc.x, 0.03, zc.z);
        addGlowRing(st, 0xff9f1c, 1.75);
        st.userData.kind = "patience_station";
        this.missionGroup.add(st);
        this.targetRing = st;
        this.liveStation = st;
      }

      if (this.cb.onMissionHUD) this.cb.onMissionHUD(this.getMissionStatusText());
    }

    getMissionStatusText() {
      if (!this.activeMission) return "";
      const s3 = this.activeMission.scene3d || {};
      const z = ZONES[s3.zone] || ZONES.playroom;
      return {
        zone: s3.zone,
        zoneEn: z.en,
        zoneBn: z.bn,
        interaction: s3.interaction,
        progress: this.missionProgress,
        goal: this.missionGoal,
        sortRule: this.sortRule,
      };
    }

    teleportToZone(zoneKey) {
      const z = ZONES[zoneKey];
      if (!z) return;
      if (this.isDriving) this.toggleDrive(true);
      this.player.position.set(z.x, 0, z.z + 2.9);
      this.player.rotation.y = Math.PI;
    }

    teleportToCar() {
      if (this.isDriving) return;
      this.player.position.set(this.car.position.x - 2.1, 0, this.car.position.z);
    }

    // ---------------------------------------------------------
    // Contextual 3D Action Detector (All 22 Direct In-World 3D Flows!)
    // ---------------------------------------------------------
    getContextAction() {
      if (this.designMode) return { type: "design", ico: "🎨", en: "Design", bn: "ডিজাইন" };
      if (this.isDriving) return { type: "exit_car", ico: "🚶", en: "Exit Car", bn: "নামো" };

      const pPos = this.player.position;
      if (!this.carriedProp && pPos.distanceTo(this.car.position) < 3.6) {
        return { type: "drive_car", ico: "🚗", en: "Drive Car", bn: "গাড়ি চালাও" };
      }

      if (this.carriedProp) {
        if (this.sortBins && this.activeMission && this.activeMission.scene3d.interaction === "sort") {
          for (const b of this.sortBins) {
            if (pPos.distanceTo(b.position) < 2.9) {
              return {
                type: "sort_drop", target: b, ico: "📥",
                en: b.userData.side === "left"
                  ? (this.sortRule === "color" ? "Drop RED" : "Drop ROUND")
                  : (this.sortRule === "color" ? "Drop BLUE" : "Drop SQUARE"),
                bn: b.userData.side === "left"
                  ? (this.sortRule === "color" ? "লালে রাখো" : "গোলে রাখো")
                  : (this.sortRule === "color" ? "নীলে রাখো" : "চারকোনায় রাখো"),
              };
            }
          }
        }
        if (this.targetRing && this.targetRing.userData.kind === "drop_zone" && pPos.distanceTo(this.targetRing.position) < 3.5) {
          return { type: "drop", target: this.targetRing, ico: "📥", en: "Place Here", bn: "এখানে রাখো" };
        }
        return { type: "drop_floor", ico: "👐", en: "Drop", bn: "রেখে দাও" };
      }

      for (const obj of this.spawnedProps) {
        if (!obj.visible) continue;
        if (pPos.distanceTo(obj.position) < 3.0) {
          if (obj.userData.kind === "choice") return { type: "choose", target: obj, ico: "🔨", en: "Choose!", bn: "বাছাই!" };
          if (obj.userData.kind === "pickup") return { type: "grab", target: obj, ico: "✋", en: "Grab", bn: "ধরো" };
        }
      }

      if (this.targetRing && pPos.distanceTo(this.targetRing.position) < 4.2) {
        const k = this.targetRing.userData.kind;
        if (k === "art_station") return { type: "art_step", ico: "🎨", en: "Paint!", bn: "আঁকো!" };
        if (k === "playdough_station") return { type: "playdough_step", ico: "⭐", en: "Stamp!", bn: "ছাঁচ দাও!" };
        if (k === "music_station") return { type: "music_step", ico: "🎤", en: "Perform!", bn: "বাজাও!" };
        if (k === "bank_station") return { type: "bank_step", ico: "🪙", en: "Save Coin!", bn: "জমাও!" };
        if (k === "checkout_station") return { type: "checkout_step", ico: "🛒", en: "Scan!", bn: "স্ক্যান!" };
        if (k === "ramp_station") return { type: "ramp_step", ico: "🏎️", en: "Roll Car!", bn: "ছাড়ো!" };
        if (k === "science_station") return { type: "science_step", ico: "🔬", en: "Test!", bn: "পরীক্ষা!" };
        if (k === "cook_station") return { type: "cook_step", ico: "🥣", en: "Mix & Prep!", bn: "মেশাও!" };
        if (k === "laundry_station") return { type: "laundry_step", ico: "👕", en: "Hang & Fold!", bn: "গুছাও!" };
        if (k === "pour_station") return { type: "pour_step", ico: "🫗", en: "Pour!", bn: "ঢালো!" };
        if (k === "sweep_station") return { type: "sweep_step", ico: "🧹", en: "Sweep!", bn: "ঝাড়ু দাও!" };
        if (k === "wipe_station") return { type: "wipe_step", ico: "🧽", en: "Wipe!", bn: "মোছো!" };
        if (k === "wash_station") return { type: "wash_step", ico: "🫧", en: "Scrub!", bn: "ধুয়ে দাও!" };
        if (k === "plant_station") return { type: "plant_step", ico: "🌱", en: "Water!", bn: "পানি দাও!" };
        if (k === "exercise_mat") {
          const labels = [["Stretch!", "স্ট্রেচ!"], ["Jump Jack!", "লাফ দাও!"], ["Spin Freeze!", "ঘুরে থামো!"]];
          const pair = labels[this.exerciseStep % 3];
          return { type: "exercise_step", ico: "🤸", en: pair[0], bn: pair[1] };
        }
        if (k === "build_mat") return { type: "build_step", target: this.targetRing, ico: "🧱", en: "Build!", bn: "বানাও!" };
        if (k === "npc_spot") return { type: "talk_npc", target: this.targetRing, ico: "👋", en: this.missionProgress === 0 ? "Greet!" : "Take Turn!", bn: this.missionProgress === 0 ? "সালাম দাও!" : "পালা নাও!" };
        if (k === "memory_station") {
          const lbl = [["Peek Cups!", "দেখে নাও!"], ["Shuffle!", "ঘোরাও!"], ["Find Star!", "খুঁজে নাও!"]];
          const pair = lbl[Math.min(2, this.missionProgress)];
          return { type: "memory_step", ico: "🧠", en: pair[0], bn: pair[1] };
        }
        if (k === "patience_station") {
          const lbl = [["Breathe In!", "শ্বাস নাও!"], ["Hold Calm!", "শান্ত থাকো!"], ["Launch!", "রকেট ছাড়ো!"]];
          const pair = lbl[Math.min(2, this.missionProgress)];
          return { type: "patience_step", ico: "🚀", en: pair[0], bn: pair[1] };
        }
      }

      return { type: "jump", ico: "⭐", en: "Jump", bn: "লাফ!" };
    }

    triggerContextAction() {
      const act = this.getContextAction();
      switch (act.type) {
        case "drive_car":
        case "exit_car": this.toggleDrive(); break;
        case "grab": this._grabProp(act.target); break;
        case "drop": this._deliverProp(); break;
        case "sort_drop": this._sortDropProp(act.target); break;
        case "drop_floor": this._dropCarried(false); break;
        case "choose": this._pickDecision(act.target); break;
        case "art_step": this._artStep(); break;
        case "playdough_step": this._playdoughStep(); break;
        case "music_step": this._musicStep(); break;
        case "bank_step": this._bankStep(); break;
        case "checkout_step": this._checkoutStep(); break;
        case "ramp_step": this._rampStep(); break;
        case "science_step": this._scienceStep(); break;
        case "cook_step": this._cookStep(); break;
        case "laundry_step": this._laundryStep(); break;
        case "pour_step": this._pourStep(); break;
        case "sweep_step": this._sweepStep(); break;
        case "wipe_step": this._wipeStep(); break;
        case "wash_step": this._washStep(); break;
        case "plant_step": this._plantStep(); break;
        case "exercise_step": this._exerciseStep(); break;
        case "build_step": this._buildStep(); break;
        case "talk_npc": this._talkNpcStep(); break;
        case "memory_step": this._memoryStep(); break;
        case "patience_step": this._patienceStep(); break;
        case "jump":
        default: this.jumpAndWave(); break;
      }
    }

    _focusActionCam(targetPos, dur) {
      this.actionCamTimer = dur || 1.45;
      if (targetPos) this.actionCamTarget.copy(targetPos);
      else this.actionCamTarget.copy(this.player.position);
      this.player.lookAt(this.actionCamTarget.x, 0, this.actionCamTarget.z);
    }

    // Add a smooth parabolic arc + elastic pop-in animation for any 3D prop
    _addArcAnim(mesh, fromPos, toPos, arcH, duration, endScale, bounceEnd) {
      this.arcAnims.push({
        mesh,
        from: fromPos.clone(),
        to: toPos.clone(),
        arcH: arcH || 0.85,
        t: 0,
        dur: duration || 0.55,
        endScale: endScale || 1.0,
        bounceEnd: !!bounceEnd,
      });
    }

    // ---------------------------------------------------------
    // ALL 22 PERFECTED PHYSICAL 3D TASK HANDLERS
    // ---------------------------------------------------------
    _memoryStep() {
      if (!this.liveStation || this.taskAnim.timer > 0.15) return;
      this.missionProgress++;
      const step = this.missionProgress;
      this._focusActionCam(this.liveStation.position, 1.55);
      const dur = step === 2 ? 1.15 : 0.95;
      this.taskAnim = { type: "memory", timer: dur, duration: dur, obj: this.liveStation, data: { step } };
      if (step === 1) {
        if (this.cb.onSfx) this.cb.onSfx("correct_chime");
        if (this.cb.onFeedback) this.cb.onFeedback("Watch closely! See the golden star under the middle cup!", "মন দিয়ে দেখো! মাঝখানের কাপের নিচে সোনালী তারা লুকানো!");
      } else if (step === 2) {
        if (this.cb.onSfx) this.cb.onSfx("curtain_whoosh");
        if (this.cb.onFeedback) this.cb.onFeedback("Shuffling magic cups! Keep your eyes locked on it!", "জাদুর কাপগুলো ঘুরছে! চোখ না সরিয়ে মনে রাখো!");
      } else {
        if (this.cb.onSfx) this.cb.onSfx("fanfare");
        this._spawnBurst(new THREE.Vector3(this.liveStation.position.x, 1.45, this.liveStation.position.z), 0xffd447);
        if (this.cb.onFeedback) this.cb.onFeedback("SUPER MEMORY! You found the golden star!", "সুপার মেমোরি! তুমি সোনালী তারা খুঁজে পেয়েছো!");
      }
      this._checkMissionComplete();
    }

    _patienceStep() {
      if (!this.liveStation || this.taskAnim.timer > 0.15) return;
      this.missionProgress++;
      const step = this.missionProgress;
      this._focusActionCam(this.liveStation.position, 1.65);
      const dur = step === 3 ? 1.35 : 1.1;
      this.taskAnim = { type: "patience", timer: dur, duration: dur, obj: this.liveStation, data: { step } };
      // Cycle Traffic Signal Lights smoothly: Step 1 Yellow, Step 2 Warm Gold, Step 3 Bright Green!
      const lights = this.liveStation.userData.sigLights || [];
      lights.forEach((l, i) => {
        const activeIdx = step === 1 ? 1 : (step === 2 ? 1 : 2);
        l.mesh.material.emissive.setHex(i === activeIdx ? l.hex : 0x000000);
      });
      if (step === 1) {
        if (this.cb.onSfx) this.cb.onSfx("tick_soft");
        if (this.cb.onFeedback) this.cb.onFeedback("Deep balloon breath IN... feel calm & steady!", "বেলুনের মতো ধীরে ধীরে লম্বা শ্বাস নাও...");
      } else if (step === 2) {
        if (this.cb.onSfx) this.cb.onSfx("correct_chime");
        if (this.cb.onFeedback) this.cb.onFeedback("Breathe OUT slowly... Rocket fuel charged 100%!", "আস্তে আস্তে শ্বাস ছাড়ো... রকেটের জ্বালানি পূর্ণ!");
      } else {
        if (this.cb.onSfx) this.cb.onSfx("rocket_launch");
        this._spawnBurst(new THREE.Vector3(this.liveStation.position.x + 1.12, 1.2, this.liveStation.position.z), 0xff9f1c);
        if (this.cb.onFeedback) this.cb.onFeedback("GREEN LIGHT! BLAST OFF! Patience Champion!", "সবুজ বাতি! রকেট উড়লো! তুমি ধৈর্যের চ্যাম্পিয়ন!");
      }
      this._checkMissionComplete();
    }

    _artStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      this._focusActionCam(this.liveStation.position, 1.5);
      this.taskAnim = { type: "art", timer: 0.95, duration: 0.95, obj: this.liveStation, data: { step: this.missionProgress, painted: false } };
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      const en = ["Painting rainbow arch!", "Drawing sunny house!", "Adding golden star stickers! Masterpiece!"];
      const bn = ["রংধনু আঁকা হচ্ছে!", "সূর্য আর ঘর আঁকা হচ্ছে!", "সোনালী তারা স্টিকার বসানো শেষ!"];
      if (this.cb.onFeedback) this.cb.onFeedback(en[Math.min(2, this.missionProgress - 1)], bn[Math.min(2, this.missionProgress - 1)]);
      this._checkMissionComplete();
    }

    _playdoughStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      const step = this.missionProgress;
      this._focusActionCam(this.liveStation.position, 1.4);
      const slab = this.liveStation.userData.slab;
      const fromSy = slab ? slab.scale.y : 1;
      const toSy = Math.max(0.42, 1 - step * 0.18);
      const fromSxz = slab ? slab.scale.x : 1;
      const toSxz = 1 + step * 0.11;
      this.taskAnim = { type: "playdough", timer: 0.85, duration: 0.85, obj: this.liveStation, data: { step, fromSy, toSy, fromSxz, toSxz } };
      this._spawnBurst(new THREE.Vector3(this.liveStation.position.x, 1.1, this.liveStation.position.z), 0xf472b6);
      if (this.cb.onSfx) this.cb.onSfx("stamp_slam");
      if (this.cb.onFeedback) this.cb.onFeedback(`Shape cutout #${step} stamped!`, `ছাঁচ দিয়ে আকার #${step} তৈরি হলো!`);
      this._checkMissionComplete();
    }

    _musicStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      this._focusActionCam(this.liveStation.position, 1.45);
      this.taskAnim = { type: "music", timer: 0.95, duration: 0.95, obj: this.liveStation, data: {} };
      for (let i = 0; i < 10; i++) {
        const note = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), new THREE.MeshBasicMaterial({ color: [0xffd447, 0x38f2ff, 0xf472b6][i % 3] }));
        note.position.set(this.liveStation.position.x + (Math.random() - 0.5) * 1.5, 1.2, this.liveStation.position.z + (Math.random() - 0.5) * 1.2);
        this.scene.add(note);
        this.particles3d.push({ mesh: note, vx: (Math.random() - 0.5) * 1.1, vy: 2.8 + Math.random() * 1.7, vz: (Math.random() - 0.5) * 1.1, life: 1.05, floatUp: true });
      }
      if (this.cb.onSfx) this.cb.onSfx(this.missionProgress >= this.missionGoal ? "fanfare" : "correct_chime");
      const en = ["Spotlight ON! Great rhythm!", "Louder & clearer pitch!", "Standing ovation! Super communicator!"];
      const bn = ["মঞ্চে আলো জ্বলেছে! দারুণ ছন্দ!", "খুব সুন্দর ও স্পষ্ট উপস্থাপনা!", "সবাই হাততালি দিচ্ছে! সুপার স্পিকার!"];
      if (this.cb.onFeedback) this.cb.onFeedback(en[Math.min(2, this.missionProgress - 1)], bn[Math.min(2, this.missionProgress - 1)]);
      this._checkMissionComplete();
    }

    _bankStep() {
      if (!this.liveStation) return;
      const prevFrac = Math.min(1, this.missionProgress / this.missionGoal);
      this.missionProgress++;
      const nextFrac = Math.min(1, this.missionProgress / this.missionGoal);
      this._focusActionCam(this.liveStation.position, 1.55);
      this.taskAnim = {
        type: "bank", timer: 1.0, duration: 1.0, obj: this.liveStation,
        data: { prevFrac, nextFrac, step: this.missionProgress, targetJarX: this.missionProgress % 2 === 1 ? -1.45 : 1.45 },
      };
      this._spawnBurst(new THREE.Vector3(this.liveStation.position.x, 1.25, this.liveStation.position.z), 0xffd447);
      if (this.cb.onSfx) this.cb.onSfx("coin_ding");
      const en = ["Dial spinning! Coin dropped into Save Jar!", "Coins stacking up smoothly!", "Vault UNLOCKED! Smart CEO CFO!"];
      const bn = ["ভল্ট ঘুরছে! জমানোর বয়ামে কয়েন পড়ছে!", "সুন্দরভাবে কয়েন জমছে!", "ভল্ট খুলে গেছে! স্মার্ট সিইও হিসাবরক্ষক!"];
      if (this.cb.onFeedback) this.cb.onFeedback(en[Math.min(2, this.missionProgress - 1)], bn[Math.min(2, this.missionProgress - 1)]);
      this._checkMissionComplete();
    }

    _checkoutStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      const idx = this.missionProgress - 1;
      const items = this.liveStation.userData.beltItems || [];
      const cur = items[idx];
      this._focusActionCam(this.liveStation.position, 1.4);
      this.taskAnim = {
        type: "checkout", timer: 0.9, duration: 0.9, obj: this.liveStation,
        data: { item: cur, startX: cur ? cur.position.x : -0.6 },
      };
      if (this.cb.onSfx) this.cb.onSfx("coin_ding");
      if (this.cb.onFeedback) this.cb.onFeedback(`Beep! Scanning item ${this.missionProgress}/${this.missionGoal} into bag!`, `বিপ! জিনিস ${this.missionProgress}/${this.missionGoal} ব্যাগে ভরা হচ্ছে!`);
      this._checkMissionComplete();
    }

    _rampStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      this._focusActionCam(this.liveStation.position, 1.55);
      this.taskAnim = { type: "ramp", timer: 1.15, duration: 1.15, obj: this.liveStation, data: {} };
      if (this.cb.onSfx) this.cb.onSfx("curtain_whoosh");
      if (this.cb.onFeedback) this.cb.onFeedback(`Zoom! Bridge test #${this.missionProgress} passed!`, `ঝুম! ব্রিজ ও ঢাল পরীক্ষা #${this.missionProgress} সফল!`);
      this._checkMissionComplete();
    }

    _scienceStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      const idx = this.missionProgress - 1;
      const objs = this.liveStation.userData.testObjs || [];
      const targetObj = objs[idx];
      this._focusActionCam(this.liveStation.position, 1.5);
      this.taskAnim = {
        type: "science", timer: 1.05, duration: 1.05, obj: this.liveStation,
        data: { targetObj, splashed: false },
      };
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      const en = ["Splash! Ball FLOATS right back up!", "Splash! Apple FLOATS too!", "Plop! Coins SINK to the bottom! Great science!"];
      const bn = ["ছপাৎ! বলটা পানিতে ভেসে উঠেছে!", "ছপাৎ! আপেলটাও ভাসছে!", "টুপ! কয়েনটা নিচে ডুবে গেছে! দারুণ বিজ্ঞান!"];
      if (this.cb.onFeedback) this.cb.onFeedback(en[Math.min(2, idx)], bn[Math.min(2, idx)]);
      this._checkMissionComplete();
    }

    _cookStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      const step = this.missionProgress;
      this._focusActionCam(this.liveStation.position, 1.5);
      const slices = this.liveStation.userData.slices || [];
      const sl = slices[step - 1];
      if (sl) { sl.visible = true; sl.scale.setScalar(0.05); }
      this.taskAnim = { type: "cook", timer: 1.0, duration: 1.0, obj: this.liveStation, data: { step, slice: sl } };
      this._spawnBurst(new THREE.Vector3(this.liveStation.position.x, 1.35, this.liveStation.position.z), 0xffd447);
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      const en = ["Stirring batter smoothly!", "Slicing healthy fruit!", "Chef snack ready to serve!"];
      const bn = ["সুন্দর করে ব্যাটার মেশানো হচ্ছে!", "ফল কাটা ও সাজানো হচ্ছে!", "ছোট্ট শেফের নাস্তা একদম তৈরি!"];
      if (this.cb.onFeedback) this.cb.onFeedback(en[Math.min(2, step - 1)], bn[Math.min(2, step - 1)]);
      this._checkMissionComplete();
    }

    _laundryStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      const idx = this.missionProgress - 1;
      const hung = this.liveStation.userData.hungItems || [];
      const item = hung[idx];
      this._focusActionCam(this.liveStation.position, 1.45);
      if (item) {
        const dest = new THREE.Vector3(-0.68 + idx * 0.68, 1.15, -0.35);
        item.visible = true;
        item.position.set(0, 0.55, 0.55); // Start inside hamper
        this._addArcAnim(item, new THREE.Vector3(0, 0.55, 0.55), dest, 0.95, 0.65, 1.0, true);
      }
      this.taskAnim = { type: "laundry", timer: 0.8, duration: 0.8, obj: this.liveStation, data: { item } };
      this._spawnBurst(new THREE.Vector3(this.liveStation.position.x, 1.5, this.liveStation.position.z - 0.3), 0x818cf8);
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      if (this.cb.onFeedback) this.cb.onFeedback(`Neatly hung & folded (${this.missionProgress}/${this.missionGoal})!`, `সুন্দর করে গুছিয়ে রাখা হলো (${this.missionProgress}/${this.missionGoal})!`);
      this._checkMissionComplete();
    }

    _pourStep() {
      if (!this.liveStation) return;
      const prevFrac = Math.min(1, this.missionProgress / this.missionGoal);
      this.missionProgress++;
      const nextFrac = Math.min(1, this.missionProgress / this.missionGoal);
      this._focusActionCam(this.liveStation.position, 1.5);
      this.taskAnim = { type: "pour", timer: 0.95, duration: 0.95, obj: this.liveStation, data: { prevFrac, nextFrac, dropTick: 0 } };
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      if (this.missionProgress < this.missionGoal && this.cb.onFeedback) {
        this.cb.onFeedback(`Pouring carefully... (${this.missionProgress}/${this.missionGoal})`, `সাবধানে ঢালা হচ্ছে... (${this.missionProgress}/${this.missionGoal})`);
      }
      this._checkMissionComplete();
    }

    _sweepStep() {
      this.missionProgress++;
      this._focusActionCam(this.targetRing.position, 1.45);
      const start = (this.missionProgress - 1) * 2;
      const batch = [];
      for (let i = start; i < start + 2 && i < this.sweepCrumbs.length; i++) {
        batch.push({ mesh: this.sweepCrumbs[i], from: this.sweepCrumbs[i].position.clone() });
      }
      this.taskAnim = { type: "sweep", timer: 0.85, duration: 0.85, obj: this.sweepBroom, data: { batch } };
      this._spawnBurst(this.targetRing.position, 0xffd447);
      if (this.cb.onSfx) this.cb.onSfx("curtain_whoosh");
      this._checkMissionComplete();
    }

    _wipeStep() {
      const fromRem = Math.max(0.02, 1 - this.missionProgress / this.missionGoal);
      this.missionProgress++;
      const toRem = Math.max(0.01, 1 - this.missionProgress / this.missionGoal);
      this._focusActionCam(this.targetRing.position, 1.4);
      this.taskAnim = { type: "wipe", timer: 0.8, duration: 0.8, obj: this.wipeSponge, data: { fromRem, toRem, done: this.missionProgress >= this.missionGoal } };
      this._spawnBurst(this.targetRing.position, 0x38bdf8);
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      this._checkMissionComplete();
    }

    _washStep() {
      if (!this.liveStation) return;
      this.missionProgress++;
      this._focusActionCam(this.liveStation.position, 1.55);
      this.taskAnim = { type: "wash", timer: 1.0, duration: 1.0, obj: this.liveStation, data: { bubbleTick: 0 } };
      if (this.liveStation.userData.stream) this.liveStation.userData.stream.visible = true;
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      const stepsEn = ["Wet & Soap!", "Scrub Bubbles!", "Rinse & Dry! Sparkling clean!"];
      const stepsBn = ["পানি ও সাবান!", "ফেনা করে ঘষো!", "ধুয়ে মুছে ঝকঝকে!"];
      if (this.cb.onFeedback) this.cb.onFeedback(stepsEn[Math.min(2, this.missionProgress - 1)], stepsBn[Math.min(2, this.missionProgress - 1)]);
      this._checkMissionComplete();
    }

    _plantStep() {
      if (!this.liveStation) return;
      const prevFrac = Math.min(1, this.missionProgress / this.missionGoal);
      this.missionProgress++;
      const nextFrac = Math.min(1, this.missionProgress / this.missionGoal);
      this._focusActionCam(this.liveStation.position, 1.5);
      this.taskAnim = { type: "plant", timer: 0.95, duration: 0.95, obj: this.liveStation, data: { prevFrac, nextFrac, dropTick: 0 } };
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      this._checkMissionComplete();
    }

    _exerciseStep() {
      this.exerciseStep++;
      this.missionProgress++;
      const moveTypes = ["ex_stretch", "ex_jump", "ex_spin"];
      const mt = moveTypes[(this.exerciseStep - 1) % 3];
      this.taskAnim = { type: mt, timer: 0.95, duration: 0.95, obj: this.player, data: {} };
      if (mt === "ex_jump") { this.jumpVel = 7.8; this.player.userData.squash = 0.84; }
      this._spawnBurst(this.player.position, 0x06d6a0);
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      this._checkMissionComplete();
    }

    toggleDrive(forceExit) {
      if (this.isDriving || forceExit) {
        if (!this.isDriving) return;
        this.isDriving = false;
        this.car.userData.speed = 0;
        this.scene.add(this.player);
        this.player.position.set(this.car.position.x - 2.0, 0, this.car.position.z);
        this.player.rotation.y = this.car.rotation.y;
        this.player.userData.squash = 0.86;
        if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      } else {
        this._dropCarried(false);
        this.isDriving = true;
        this.car.userData.driverSeat.add(this.player);
        this.player.position.set(0, 0, 0);
        this.player.rotation.set(0, 0, 0);
        if (this.cb.onSfx) this.cb.onSfx("curtain_whoosh");
        if (this.cb.onFeedback) this.cb.onFeedback("Driving Baby CEO Convertible! Cruise Palm Avenue!", "বেবি সিইও গাড়ি চালু! রাস্তা দিয়ে পার্ক, ব্যাংক, দোকান বা অফিসে চালাও!");
      }
    }

    _grabProp(prop) {
      this.carriedProp = prop;
      this.player.userData.carryAnchor.add(prop);
      prop.position.set(0, 0, 0);
      prop.scale.setScalar(0.85);
      this.player.userData.squash = 0.9;
      if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      if (this.cb.onFeedback) this.cb.onFeedback("Got it! Walk to the glowing green circle and tap Place!", "ধরেছো! সবুজ আলোর জায়গায় গিয়ে 'এখানে রাখো' ট্যাপ করো!");
    }

    _dropCarried(removeCompletely) {
      if (!this.carriedProp) return;
      const p = this.carriedProp;
      this.carriedProp = null;
      if (removeCompletely) {
        if (p.parent) p.parent.remove(p);
      } else {
        this.missionGroup.add(p);
        p.position.set(this.player.position.x + Math.sin(this.player.rotation.y) * 1.1, 0.03, this.player.position.z + Math.cos(this.player.rotation.y) * 1.1);
        p.scale.setScalar(1.25);
      }
    }

    _deliverProp() {
      if (!this.carriedProp) return;
      const p = this.carriedProp;
      const startW = new THREE.Vector3();
      p.getWorldPosition(startW);
      this.carriedProp = null;
      this.missionGroup.add(p);
      p.position.copy(startW);
      let dest;
      if (this.targetRing.userData.isServe && this.serveSlots[this.missionProgress]) {
        const slot = this.serveSlots[this.missionProgress];
        dest = new THREE.Vector3(slot.position.x, 0.12, slot.position.z);
        slot.userData.filled = true;
      } else {
        const offset = (this.missionProgress - 1) * 0.65;
        dest = new THREE.Vector3(this.targetRing.position.x + offset, 0.08, this.targetRing.position.z);
      }
      this._addArcAnim(p, startW, dest, 0.85, 0.45, 1.0, true);
      p.userData.kind = "placed";
      this._focusActionCam(this.targetRing.position, 1.15);
      this._spawnBurst(dest, 0x06d6a0);
      this.missionProgress++;
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      this._checkMissionComplete();
    }

    _sortDropProp(bin) {
      if (!this.carriedProp) return;
      const p = this.carriedProp;
      const side = bin.userData.side;
      const ok = this.sortRule === "color"
        ? (side === "left" && p.userData.sortColor === "red") || (side === "right" && p.userData.sortColor === "blue")
        : (side === "left" && p.userData.sortShape === "round") || (side === "right" && p.userData.sortShape === "square");

      if (ok) {
        this.carriedProp = null;
        if (p.parent) p.parent.remove(p);
        p.visible = false;
        this._spawnBurst(bin.position, 0xffd447);
        this.missionProgress++;
        if (this.cb.onSfx) this.cb.onSfx("correct_chime");
        if (this.missionProgress === 2 && this.sortRule === "color") {
          this.sortRule = "shape";
          if (this.cb.onSfx) this.cb.onSfx("curtain_whoosh");
          if (this.sortBins) {
            this.sortBins[0].userData.mesh.material.color.setHex(0x7b61ff);
            this.sortBins[1].userData.mesh.material.color.setHex(0x00b4d8);
          }
          if (this.cb.onFeedback) this.cb.onFeedback("RULE FLIP! Now sort by SHAPE: Round Left, Square Right!", "নিয়ম বদল! এবার আকার দেখে রাখো—গোল বামে, চারকোনা ডানে!");
        }
        this._checkMissionComplete();
      } else {
        if (this.cb.onSfx) this.cb.onSfx("try_again");
        if (this.cb.onFeedback) this.cb.onFeedback("Oops! Try the other bin!", "অন্য ঝুড়িতে দিয়ে দেখো বস!");
      }
    }

    _pickDecision(ped) {
      if (this.cb.onSfx) this.cb.onSfx("gavel_knock");
      this._focusActionCam(ped.position, 1.25);
      this._spawnBurst(ped.position, 0xffd447);
      const chosen = Props3D.createProp(ped.userData.propType || "gavel");
      chosen.scale.setScalar(0.75);
      this._dropCarried(true);
      this.carriedProp = chosen;
      this.player.userData.carryAnchor.add(chosen);
      this.player.userData.squash = 0.86;
      this.missionProgress = this.missionGoal;
      this._checkMissionComplete();
    }

    _buildStep() {
      const matG = this.targetRing;
      if (!matG) return;
      this._focusActionCam(matG.position, 1.3);
      const plist = matG.userData.propList || ["block_sq_red", "block_sq_blue"];
      const piece = Props3D.createProp(plist[this.missionProgress % plist.length]);
      const dest = new THREE.Vector3(matG.position.x, 0.1 + this.missionProgress * 0.56, matG.position.z);
      const start = new THREE.Vector3(dest.x, dest.y + 2.4, dest.z);
      piece.position.copy(start);
      piece.scale.setScalar(1.3);
      this.missionGroup.add(piece);
      this._addArcAnim(piece, start, dest, 0.0, 0.52, 1.3, true);
      this._spawnBurst(dest, 0x38bdf8);
      this.missionProgress++;
      if (this.cb.onSfx) this.cb.onSfx("correct_chime");
      this._checkMissionComplete();
    }

    _talkNpcStep() {
      if (!this.targetRing) return;
      this._focusActionCam(this.targetRing.position, 1.35);
      this.waveTimer = 1.0;
      this.npcBallAnim = 1.0;
      this._spawnBurst(this.targetRing.position, 0xec4899);
      this.missionProgress++;
      if (this.cb.onSfx) this.cb.onSfx(this.missionProgress >= this.missionGoal ? "fanfare" : "correct_chime");
      if (this.missionProgress < this.missionGoal && this.cb.onFeedback) {
        this.cb.onFeedback("Friendly wave! Now tap Take Turn to finish together!", "দারুণ শুভেচ্ছা! এবার একসাথে শেষ ধাপটি করো!");
      }
      this._checkMissionComplete();
    }

    _checkMissionComplete() {
      if (this.cb.onMissionHUD) this.cb.onMissionHUD(this.getMissionStatusText());
      if (this.missionProgress >= this.missionGoal) {
        this.triggerCelebration();
        if (this.cb.onMission3DComplete) this.cb.onMission3DComplete();
      }
    }

    triggerCelebration() {
      this.celebTimer = 1.8;
      this.player.userData.squash = 0.82;
      this._spawnBurst(this.player.position, 0xffd447);
    }

    launch3DRocket() {
      this.rocketLaunchAnim = 2.4;
      if (this.cb.onSfx) this.cb.onSfx("rocket_launch");
    }

    jumpAndWave() {
      if (this.playerY <= 0.01) {
        this.jumpVel = 7.4;
        this.waveTimer = 0.75;
        this.player.userData.squash = 0.85;
        if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      }
    }

    _spawnDrops(origin, colorHex) {
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: colorHex || 0x38bdf8 }));
        m.position.set(origin.x + (Math.random() - 0.5) * 0.16, origin.y + Math.random() * 0.2, origin.z + (Math.random() - 0.5) * 0.16);
        this.scene.add(m);
        this.particles3d.push({ mesh: m, vx: -0.35 + (Math.random() - 0.5) * 0.4, vy: -1.4, vz: (Math.random() - 0.5) * 0.35, life: 0.48 });
      }
    }

    _spawnBurst(origin, colorHex) {
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), new THREE.MeshBasicMaterial({ color: colorHex || 0xffd447 }));
        m.position.set(origin.x, (origin.y || 0.4) + 0.6, origin.z);
        this.scene.add(m);
        this.particles3d.push({
          mesh: m, vx: (Math.random() - 0.5) * 4.5, vy: 2.5 + Math.random() * 3.8, vz: (Math.random() - 0.5) * 4.5, life: 0.9,
        });
      }
    }

    // ---------------------------------------------------------
    // Pixar-Style Secondary Motion: Breathing, Eye Blinking & Squash-Stretch
    // ---------------------------------------------------------
    _animateCharacterLife(ch, dt, t, isMoving) {
      if (!ch || !ch.userData) return;
      const ud = ch.userData;
      // Natural eye blink every 2.4–4.6s
      if (ud.eyeGroups) {
        ud.blinkTimer -= dt;
        let eyeSy = 1.0;
        if (ud.blinkTimer < 0) {
          if (ud.blinkTimer > -0.14) eyeSy = 0.12;
          else ud.blinkTimer = 2.4 + Math.random() * 2.4;
        }
        for (let i = 0; i < ud.eyeGroups.length; i++) ud.eyeGroups[i].scale.y = eyeSy;
      }
      // Subtle organic breathing on torso & head
      if (ud.torso && ud.baseTorsoY !== undefined) {
        const breath = Math.sin(t * 2.6 + (ch.id % 7)) * 0.024;
        ud.torso.position.y = ud.baseTorsoY + breath;
        if (ud.head && ud.baseHeadY !== undefined) {
          ud.head.position.y = ud.baseHeadY + breath * 1.15;
          if (!isMoving) {
            ud.head.rotation.y = damp(ud.head.rotation.y, Math.sin(t * 0.9 + ch.id) * 0.18, 4, dt);
          } else {
            ud.head.rotation.y = damp(ud.head.rotation.y, 0, 8, dt);
          }
        }
      }
      // Elastic Squash & Stretch Recovery
      if (ud.squash !== undefined) {
        ud.squash = damp(ud.squash, 1.0, 11, dt);
        const bs = ud.baseScale || 1.0;
        const inv = 1 / Math.sqrt(Math.max(0.6, ud.squash));
        ch.scale.set(bs * inv, bs * ud.squash, bs * inv);
      }
    }

    // ---------------------------------------------------------
    // Room & Office Designer API
    // ---------------------------------------------------------
    setDesignMode(on) {
      this.designMode = !!on;
      if (this.designMode && this.isDriving) this.toggleDrive(true);
      this._updateDesignSelectionRing();
    }

    loadDesignLayout(list) {
      while (this.designGroup.children.length > 0) this.designGroup.remove(this.designGroup.children[0]);
      this.designObjects = [];
      (list || []).forEach((item) => {
        const mesh = Props3D.createDesignFurniture(item.id, item.color);
        mesh.position.set(item.x, 0.03, item.z);
        mesh.rotation.y = item.rot || 0;
        this.designGroup.add(mesh);
        this.designObjects.push({ data: Object.assign({}, item), mesh });
      });
      this.selectedDesignIdx = this.designObjects.length - 1;
      this._updateDesignSelectionRing();
    }

    getDesignLayout() { return this.designObjects.map((o) => o.data); }

    placeDesignItem(itemId) {
      const def = Props3D.DESIGN_ITEMS.find((x) => x.id === itemId) || Props3D.DESIGN_ITEMS[0];
      const fx = this.player.position.x + Math.sin(this.player.rotation.y) * 2.2;
      const fz = this.player.position.z + Math.cos(this.player.rotation.y) * 2.2;
      const data = { id: def.id, x: Math.round(fx * 2) / 2, z: Math.round(fz * 2) / 2, rot: 0, color: def.defaultColor };
      const mesh = Props3D.createDesignFurniture(data.id, data.color);
      mesh.position.set(data.x, 0.03, data.z);
      this.designGroup.add(mesh);
      this.designObjects.push({ data, mesh });
      this.selectedDesignIdx = this.designObjects.length - 1;
      this._updateDesignSelectionRing();
      this._spawnBurst(mesh.position, 0x06d6a0);
      if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      return this.getDesignLayout();
    }

    rotateDesignItem() {
      const o = this.designObjects[this.selectedDesignIdx];
      if (!o) return this.getDesignLayout();
      o.data.rot = (o.data.rot || 0) + Math.PI / 4;
      o.mesh.rotation.y = o.data.rot;
      if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      return this.getDesignLayout();
    }

    recolorDesignItem() {
      const o = this.designObjects[this.selectedDesignIdx];
      if (!o) return this.getDesignLayout();
      const idx = DESIGN_COLORS.indexOf(o.data.color);
      o.data.color = DESIGN_COLORS[(idx + 1) % DESIGN_COLORS.length];
      this.designGroup.remove(o.mesh);
      o.mesh = Props3D.createDesignFurniture(o.data.id, o.data.color);
      o.mesh.position.set(o.data.x, 0.03, o.data.z);
      o.mesh.rotation.y = o.data.rot || 0;
      this.designGroup.add(o.mesh);
      if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      return this.getDesignLayout();
    }

    deleteSelectedDesignItem() {
      const o = this.designObjects[this.selectedDesignIdx];
      if (!o) return this.getDesignLayout();
      this.designGroup.remove(o.mesh);
      this.designObjects.splice(this.selectedDesignIdx, 1);
      this.selectedDesignIdx = this.designObjects.length - 1;
      this._updateDesignSelectionRing();
      if (this.cb.onSfx) this.cb.onSfx("btn_pop");
      return this.getDesignLayout();
    }

    _updateDesignSelectionRing() {
      const o = this.designMode ? this.designObjects[this.selectedDesignIdx] : null;
      if (o) { this.designSelRing.position.set(o.data.x, 0.08, o.data.z); this.designSelRing.visible = true; }
      else { this.designSelRing.visible = false; }
    }

    _bindCameraAndTap() {
      const dom = this.renderer.domElement;
      let dragging = false, startX = 0, startY = 0, lastX = 0, lastY = 0;
      dom.addEventListener("pointerdown", (e) => { dragging = true; startX = lastX = e.clientX; startY = lastY = e.clientY; });
      window.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        this.camYaw -= dx * 0.0065;
        this.camPitch = Math.max(0.24, Math.min(1.08, this.camPitch + dy * 0.0045));
      });
      window.addEventListener("pointerup", (e) => {
        if (!dragging) return;
        dragging = false;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < 10) this._handleTap3D(e.clientX, e.clientY);
      });
    }

    _handleTap3D(clientX, clientY) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      if (this.designMode) {
        const hits = this.raycaster.intersectObjects(this.designObjects.map((o) => o.mesh), true);
        if (hits.length > 0) {
          let obj = hits[0].object;
          while (obj.parent && obj.parent !== this.designGroup) obj = obj.parent;
          const idx = this.designObjects.findIndex((o) => o.mesh === obj);
          if (idx >= 0) { this.selectedDesignIdx = idx; this._updateDesignSelectionRing(); if (this.cb.onSfx) this.cb.onSfx("btn_pop"); return; }
        }
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const pt = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(plane, pt) && this.designObjects[this.selectedDesignIdx]) {
          const o = this.designObjects[this.selectedDesignIdx];
          o.data.x = Math.max(-25, Math.min(46, Math.round(pt.x * 2) / 2));
          o.data.z = Math.max(-30, Math.min(33, Math.round(pt.z * 2) / 2));
          o.mesh.position.set(o.data.x, 0.03, o.data.z);
          this._updateDesignSelectionRing();
          if (this.cb.onDesignChanged) this.cb.onDesignChanged(this.getDesignLayout());
        }
        return;
      }

      const missionHits = this.raycaster.intersectObjects(this.missionGroup.children, true);
      if (missionHits.length > 0) {
        let obj = missionHits[0].object;
        while (obj.parent && obj.parent !== this.missionGroup) obj = obj.parent;
        if (obj.userData && obj.userData.kind === "choice") { this._pickDecision(obj); return; }
      }
      const carHits = this.raycaster.intersectObject(this.car, true);
      if (carHits.length > 0 && this.player.position.distanceTo(this.car.position) < 5.5) this.toggleDrive();
    }

    resetCamera() { this.camYaw = 0; this.camPitch = 0.52; }
    setJoystick(x, y) { this.joyX = x; this.joyY = y; }
    setMinimapCanvas(canvas) { this.minimapCanvas = canvas; }

    _collides(nx, nz) {
      if (nx < -25.2 || nx > 46.2 || nz < -33.5 || nz > 34.5) return true;
      for (let i = 0; i < this.wallBoxes.length; i++) {
        const b = this.wallBoxes[i];
        if (nx > b.minX && nx < b.maxX && nz > b.minZ && nz < b.maxZ) return true;
      }
      return false;
    }

    onResize() {
      if (!this.container) return;
      const w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    }

    _drawMinimap() {
      const c = this.minimapCanvas;
      if (!c) return;
      const ctx = c.getContext("2d");
      const w = c.width, h = c.height;
      ctx.clearRect(0, 0, w, h);
      const mx = (x) => ((x + 30) / 80) * w;
      const mz = (z) => ((z + 36) / 72) * h;

      ctx.fillStyle = "#2d7a47"; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#363c4f"; ctx.fillRect(mx(2.8), 0, mx(13.2) - mx(2.8), h);
      ctx.fillStyle = "#fef3c7"; ctx.fillRect(mx(-26), mz(-31), mx(-2) - mx(-26), mz(18) - mz(-31));
      ctx.fillStyle = "#f472b6"; ctx.fillRect(mx(-14), mz(-31), mx(-2) - mx(-14), mz(-18) - mz(-31));
      ctx.fillStyle = "#818cf8"; ctx.fillRect(mx(-26), mz(-31), mx(-14) - mx(-26), mz(-18) - mz(-31));
      ctx.fillStyle = "#4338ca"; ctx.fillRect(mx(-24), mz(20), mx(-4) - mx(-24), mz(31) - mz(20));
      ctx.fillStyle = "#4ade80"; ctx.fillRect(mx(18), mz(-32), mx(36) - mx(18), mz(-17) - mz(-32));
      ctx.fillStyle = "#f5b700"; ctx.fillRect(mx(18), mz(-16), mx(34) - mx(18), mz(-4) - mz(-16));
      ctx.fillStyle = "#ec4899"; ctx.fillRect(mx(18), mz(-2.5), mx(33) - mx(18), mz(8.5) - mz(-2.5));
      ctx.fillStyle = "#0ea5e9"; ctx.fillRect(mx(33), mz(-4.5), mx(47) - mx(33), mz(10.5) - mz(-4.5));
      ctx.fillStyle = "#3b82f6"; ctx.fillRect(mx(18), mz(11), mx(34) - mx(18), mz(25) - mz(11));
      ctx.fillStyle = "#334155"; ctx.fillRect(mx(18), mz(25), mx(34) - mx(18), mz(34) - mz(25));

      if (this.aiCar) {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(mx(this.aiCar.position.x), mz(this.aiCar.position.z), 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#ff3b5c";
      ctx.beginPath(); ctx.arc(mx(this.car.position.x), mz(this.car.position.z), 3.0, 0, Math.PI * 2); ctx.fill();

      if (this.beacon.visible) {
        ctx.fillStyle = "#ffd447";
        ctx.beginPath(); ctx.arc(mx(this.beacon.position.x), mz(this.beacon.position.z), 4.5, 0, Math.PI * 2); ctx.fill();
      }

      const refPos = this.isDriving ? this.car.position : this.player.position;
      ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#102042"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx(refPos.x), mz(refPos.z), 4.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    animate() {
      requestAnimationFrame(() => this.animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const t = this.clock.elapsedTime;

      let ix = this.joyX, iy = this.joyY;
      if (this.keys.KeyA || this.keys.ArrowLeft) ix = -1;
      if (this.keys.KeyD || this.keys.ArrowRight) ix = 1;
      if (this.keys.KeyW || this.keys.ArrowUp) iy = -1;
      if (this.keys.KeyS || this.keys.ArrowDown) iy = 1;
      const mag = Math.min(1, Math.hypot(ix, iy));

      // --- Driving vs Walking with Smooth Suspension & Organic Gait ---
      if (this.isDriving) {
        const targetSpd = -iy * 15.5;
        this.car.userData.speed = damp(this.car.userData.speed, targetSpd, 5.5, dt);
        const spd = this.car.userData.speed;
        if (Math.abs(spd) > 0.25) this.car.rotation.y -= ix * dt * 2.4 * (spd >= 0 ? 1 : -1);
        const nx = this.car.position.x + Math.sin(this.car.rotation.y) * spd * dt;
        const nz = this.car.position.z + Math.cos(this.car.rotation.y) * spd * dt;
        const inHouse = nx < 0.2 && nz > -32 && nz < 19;
        if (!inHouse && !this._collides(nx, nz)) { this.car.position.x = nx; this.car.position.z = nz; }
        else { this.car.userData.speed *= -0.25; }
        this.car.userData.wheels.forEach((w) => { w.rotation.x += spd * dt * 1.8; });
        // Suspension pitch & corner lean
        this.car.rotation.x = damp(this.car.rotation.x, (targetSpd - spd) * 0.008, 8, dt);
        this.car.rotation.z = damp(this.car.rotation.z, Math.abs(spd) > 1 ? ix * 0.065 : 0, 8, dt);
      } else {
        this.car.rotation.x = damp(this.car.rotation.x, 0, 8, dt);
        this.car.rotation.z = damp(this.car.rotation.z, 0, 8, dt);
        const walking = mag > 0.08;
        if (walking) {
          const moveAngle = Math.atan2(ix, iy) + this.camYaw;
          const speed = 7.6 * mag;
          const vx = Math.sin(moveAngle) * speed * dt;
          const vz = Math.cos(moveAngle) * speed * dt;
          if (!this._collides(this.player.position.x + vx, this.player.position.z)) this.player.position.x += vx;
          if (!this._collides(this.player.position.x, this.player.position.z + vz)) this.player.position.z += vz;
          let diff = moveAngle - this.player.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.player.rotation.y += diff * (1 - Math.exp(-13 * dt));

          this.player.userData.animPhase += dt * 12.5 * mag;
          const sw = Math.sin(this.player.userData.animPhase) * 0.65;
          this.player.userData.leftLeg.rotation.x = sw;
          this.player.userData.rightLeg.rotation.x = -sw;
          this.player.userData.leftArm.rotation.x = -sw * 0.8;
          this.player.userData.rightArm.rotation.x = this.carriedProp ? -0.95 : sw * 0.8;
          // Subtle bouncy run stride & lean
          this.player.rotation.x = damp(this.player.rotation.x, 0.09 * mag, 10, dt);
        } else {
          this.player.userData.leftLeg.rotation.x = damp(this.player.userData.leftLeg.rotation.x, 0, 11, dt);
          this.player.userData.rightLeg.rotation.x = damp(this.player.userData.rightLeg.rotation.x, 0, 11, dt);
          this.player.userData.leftArm.rotation.x = damp(this.player.userData.leftArm.rotation.x, 0, 10, dt);
          this.player.userData.rightArm.rotation.x = damp(this.player.userData.rightArm.rotation.x, this.carriedProp ? -0.95 : 0, 10, dt);
          this.player.rotation.x = damp(this.player.rotation.x, 0, 10, dt);
        }

        if (this.celebTimer > 0) {
          this.celebTimer -= dt;
          this.player.position.y = Math.abs(Math.sin(t * 11)) * 0.85;
          this.player.userData.leftArm.rotation.z = damp(this.player.userData.leftArm.rotation.z, 2.6, 14, dt);
          this.player.userData.rightArm.rotation.z = damp(this.player.userData.rightArm.rotation.z, -2.6, 14, dt);
        } else {
          this.player.userData.leftArm.rotation.z = damp(this.player.userData.leftArm.rotation.z, 0, 10, dt);
          const targetRightZ = this.waveTimer > 0 ? -2.3 + Math.sin(t * 18) * 0.35 : 0;
          this.player.userData.rightArm.rotation.z = damp(this.player.userData.rightArm.rotation.z, targetRightZ, 12, dt);
          if (this.waveTimer > 0) this.waveTimer -= dt;
          if (this.playerY > 0 || this.jumpVel > 0) {
            this.playerY += this.jumpVel * dt;
            this.jumpVel -= 20 * dt;
            if (this.playerY <= 0) {
              this.playerY = 0;
              this.jumpVel = 0;
              this.player.userData.squash = 0.83; // Elastic landing squash!
            }
          }
          const runBob = (walking && this.playerY <= 0.01) ? Math.abs(Math.sin(this.player.userData.animPhase)) * 0.08 : 0;
          this.player.position.y = this.playerY + runBob;
        }
        this._animateCharacterLife(this.player, dt, t, walking);
      }

      // --- Smooth Parabolic Arc & Bounce-Landing Prop Animations ---
      for (let i = this.arcAnims.length - 1; i >= 0; i--) {
        const a = this.arcAnims[i];
        a.t += dt / a.dur;
        const p = clamp01(a.t);
        const ep = a.bounceEnd && a.arcH === 0 ? easeOutBounce(p) : easeInOutCubic(p);
        a.mesh.position.lerpVectors(a.from, a.to, ep);
        if (a.arcH > 0) a.mesh.position.y += Math.sin(p * Math.PI) * a.arcH;
        const sc = a.endScale * (p > 0.8 && a.bounceEnd ? (1 + Math.sin((p - 0.8) / 0.2 * Math.PI) * 0.16) : 1);
        a.mesh.scale.setScalar(sc);
        if (p >= 1) {
          a.mesh.position.copy(a.to);
          a.mesh.scale.setScalar(a.endScale);
          this.arcAnims.splice(i, 1);
        }
      }

      // --- ALL 22 PERFECTED PHYSICAL 3D TASK ANIMATIONS ---
      if (this.taskAnim.timer > 0) {
        this.taskAnim.timer -= dt;
        const p = clamp01(1 - Math.max(0, this.taskAnim.timer / Math.max(0.01, this.taskAnim.duration)));
        const sinP = Math.sin(p * Math.PI);
        const stObj = this.taskAnim.obj;
        const d = this.taskAnim.data || {};

        if (this.taskAnim.type === "memory" && stObj && stObj.userData.cups) {
          const cups = stObj.userData.cups;
          const prize = stObj.userData.prize;
          if (d.step === 1) {
            // Smoothly lift all 3 cups to peek at hidden star, then lower back down
            const lift = sinP * 0.85;
            cups.forEach((c) => { c.position.y = 0.84 + lift; });
            if (prize) { prize.rotation.y += dt * 5; prize.position.y = 0.84 + sinP * 0.22; }
          } else if (d.step === 2) {
            // Smooth circular arc cup shuffle in 3D!
            const ang = easeInOutCubic(p) * Math.PI;
            cups[0].position.set(-0.44 - Math.cos(ang) * 0.44, 0.84, Math.sin(ang) * 0.45);
            cups[1].position.set(-0.44 + Math.cos(ang) * 0.44, 0.84, -Math.sin(ang) * 0.45);
            cups[2].position.set(0.88, 0.84 + sinP * 0.14, 0);
            if (prize) prize.position.set(cups[1].position.x, 0.84, cups[1].position.z);
          } else {
            // Grand Reveal: cups rise with easeOutBack & star floats triumphantly!
            const lift = easeOutBack(p) * 0.92;
            cups.forEach((c) => { c.position.y = 0.84 + lift; });
            if (prize) { prize.position.y = 0.84 + easeOutBack(p) * 0.65; prize.rotation.y += dt * 8; }
          }

        } else if (this.taskAnim.type === "patience" && stObj && stObj.userData.breathOrb) {
          const orb = stObj.userData.breathOrb;
          const om = stObj.userData.orbMat;
          const r1 = stObj.userData.ring1;
          const r2 = stObj.userData.ring2;
          const rk = stObj.userData.miniRocket;
          if (d.step === 1) {
            const sc = 1 + easeInOutCubic(p) * 0.55;
            orb.scale.setScalar(sc);
            om.color.setHex(0x38bdf8);
            this.player.userData.leftArm.rotation.z = 1.65 * easeInOutCubic(p);
            this.player.userData.rightArm.rotation.z = -1.65 * easeInOutCubic(p);
            r1.rotation.z += dt * 3.5; r2.rotation.y += dt * 4.0;
          } else if (d.step === 2) {
            const sc = 1.55 - easeInOutCubic(p) * 0.45;
            orb.scale.setScalar(sc);
            om.color.setHex(0xffd447);
            this.player.userData.leftArm.rotation.z = 1.65 * (1 - easeInOutCubic(p));
            this.player.userData.rightArm.rotation.z = -1.65 * (1 - easeInOutCubic(p));
            r1.rotation.z += dt * 7.0; r2.rotation.y += dt * 8.0;
          } else {
            // Step 3: Green Light Mini-Rocket Liftoff + Exhaust Flame Trail!
            om.color.setHex(0x06d6a0);
            orb.scale.setScalar(1.1 + sinP * 0.35);
            r1.rotation.z += dt * 12; r2.rotation.y += dt * 14;
            if (rk) {
              rk.position.y = stObj.userData.baseRocketY + easeInOutCubic(p) * 8.5;
              if (Math.random() < 0.75) {
                const fl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0xff9f1c : 0xffd447 }));
                fl.position.set(stObj.position.x + rk.position.x + (Math.random() - 0.5) * 0.25, stObj.position.y + rk.position.y, stObj.position.z + rk.position.z);
                this.scene.add(fl);
                this.particles3d.push({ mesh: fl, vx: (Math.random() - 0.5) * 1.2, vy: -2.2, vz: (Math.random() - 0.5) * 1.2, life: 0.4 });
              }
            }
          }

        } else if (this.taskAnim.type === "art" && stObj && stObj.userData.brush) {
          const br = stObj.userData.brush;
          br.position.x = Math.sin(p * Math.PI * 4) * 0.52;
          br.position.y = 1.65 + Math.cos(p * Math.PI * 3) * 0.28;
          br.rotation.z = Math.sin(p * Math.PI * 6) * 0.25;
          this.player.userData.rightArm.rotation.x = -1.2 + Math.sin(p * Math.PI * 4) * 0.25;
          if (p > 0.45 && !d.painted) {
            d.painted = true;
            if (stObj.userData.drawStage) stObj.userData.drawStage(d.step);
            this._spawnBurst(new THREE.Vector3(stObj.position.x, 1.6, stObj.position.z + 0.2), [0xef476f, 0xffd447, 0x38bdf8][(d.step - 1) % 3]);
          }

        } else if (this.taskAnim.type === "playdough" && stObj && stObj.userData.cutter) {
          stObj.userData.cutter.position.y = 1.48 - sinP * 0.46;
          this.player.userData.rightArm.rotation.x = -0.8 - sinP * 0.42;
          const slab = stObj.userData.slab;
          if (slab) {
            const ep = easeOutCubic(p);
            slab.scale.y = d.fromSy + (d.toSy - d.fromSy) * ep;
            const sxz = d.fromSxz + (d.toSxz - d.fromSxz) * ep;
            slab.scale.x = slab.scale.z = sxz;
          }
          const cuts = stObj.userData.cutouts || [];
          const cm = cuts[d.step - 1];
          if (cm && p > 0.35) {
            cm.visible = true;
            cm.scale.setScalar(easeOutBack((p - 0.35) / 0.65));
          }

        } else if (this.taskAnim.type === "music" && stObj && stObj.userData.waveRing) {
          const wr = stObj.userData.waveRing;
          wr.scale.setScalar(1 + easeOutCubic(p) * 3.0);
          wr.material.opacity = (1 - p) * 0.88;
          if (stObj.userData.drum) stObj.userData.drum.scale.set(1 + sinP * 0.16, 1 - sinP * 0.1, 1 + sinP * 0.16);
          if (stObj.userData.spotCone) stObj.userData.spotCone.material.opacity = 0.16 + sinP * 0.24;
          this.player.userData.leftArm.rotation.x = -0.9 + Math.sin(t * 24) * 0.38;
          this.player.userData.rightArm.rotation.x = -0.9 - Math.sin(t * 24) * 0.38;

        } else if (this.taskAnim.type === "bank" && stObj && stObj.userData.dial) {
          stObj.userData.dial.rotation.z += dt * 8.5;
          const ep = easeOutCubic(p);
          const frac = d.prevFrac + (d.nextFrac - d.prevFrac) * ep;
          const jars = stObj.userData.jarCoins || [];
          jars.forEach((j, idx) => {
            const f = idx === 0 ? frac : Math.min(1, frac * 0.65);
            j.scale.y = 0.08 + f * 0.92;
            j.position.y = 0.1 + f * 0.30;
          });
          // Flying 3D gold coin arc into jar!
          const fc = stObj.userData.flyingCoin;
          if (fc) {
            fc.visible = p < 0.88;
            fc.position.set(d.targetJarX * ep, 0.75 + Math.sin(p * Math.PI) * 1.1, 1.35 * (1 - ep) + 0.45 * ep);
            fc.rotation.z += dt * 14;
          }
          if (this.missionProgress >= this.missionGoal && stObj.userData.doorPivot) {
            stObj.userData.doorPivot.rotation.y = easeOutBack(p) * 1.65;
          }

        } else if (this.taskAnim.type === "checkout" && stObj && stObj.userData.laser) {
          // Phase 1 (0..0.5): glide along conveyor to scanner; Phase 2 (0.5..1): red laser + arc into pink bag!
          const it = d.item;
          if (p < 0.5) {
            const u = easeInOutCubic(p / 0.5);
            if (it) it.position.set(d.startX + (0.2 - d.startX) * u, 0.88, 0);
            stObj.userData.laser.material.opacity = p > 0.35 ? ((p - 0.35) / 0.15) * 0.9 : 0;
          } else {
            const u = (p - 0.5) / 0.5;
            stObj.userData.laser.material.opacity = (1 - u) * 0.9;
            if (it) {
              it.position.set(0.2 + 0.95 * u, 0.88 + Math.sin(u * Math.PI) * 0.65 + u * 0.15, 0);
              it.scale.setScalar(1.0 - u * 0.35);
            }
            if (stObj.userData.bag) {
              const bPop = u > 0.7 ? Math.sin((u - 0.7) / 0.3 * Math.PI) * 0.18 : 0;
              stObj.userData.bag.scale.set(1 + bPop, 1 - bPop * 0.5, 1 + bPop);
            }
          }

        } else if (this.taskAnim.type === "ramp" && stObj && stObj.userData.testCar) {
          const car = stObj.userData.testCar;
          if (p < 0.62) {
            const u = p / 0.62;
            const acc = u * u; // Realistic gravity acceleration down ramp!
            car.position.set(-2.1 + acc * 2.4, 1.18 - acc * 0.88, 0);
            car.rotation.z = -0.34;
          } else {
            const u = easeOutCubic((p - 0.62) / 0.38);
            const hop = Math.sin(clamp01((p - 0.62) / 0.16) * Math.PI) * 0.14;
            car.position.set(0.3 + u * 1.75, 0.30 + hop, 0);
            car.rotation.z = damp(car.rotation.z, 0, 18, dt);
          }

        } else if (this.taskAnim.type === "science" && stObj) {
          const to = d.targetObj;
          if (to) {
            if (p < 0.42) {
              // Drop from above into water
              const u = (p / 0.42) * (p / 0.42);
              to.mesh.position.y = 1.88 - u * 0.62;
            } else {
              if (!d.splashed) {
                d.splashed = true;
                this._spawnDrops(new THREE.Vector3(stObj.position.x + to.x, 1.52, stObj.position.z), 0x38bdf8);
              }
              const u = (p - 0.42) / 0.58;
              if (stObj.userData.splashRing) {
                stObj.userData.splashRing.position.x = to.x;
                stObj.userData.splashRing.scale.setScalar(1 + u * 2.6);
                stObj.userData.splashRing.material.opacity = (1 - u) * 0.8;
              }
              if (to.floats) {
                to.mesh.position.y = 1.26 + easeOutBack(u) * 0.18;
              } else {
                to.mesh.position.y = 1.26 - easeOutCubic(u) * 0.48;
              }
              to.tested = true;
            }
          }

        } else if (this.taskAnim.type === "cook" && stObj && stObj.userData.spoonPivot) {
          stObj.userData.spoonPivot.rotation.y += dt * 12;
          this.player.userData.rightArm.rotation.x = -0.95 + Math.sin(t * 18) * 0.22;
          if (d.slice) d.slice.scale.setScalar(easeOutBack(p));
          if (stObj.userData.batter) {
            stObj.userData.batter.position.y = 1.24 + (d.step - 1 + easeOutCubic(p)) * 0.04;
          }
          // Gentle warm steam puff rising from mixing bowl
          if (Math.random() < 0.25) {
            const stPuff = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }));
            stPuff.position.set(stObj.position.x - 0.42 + (Math.random() - 0.5) * 0.3, 1.38, stObj.position.z + (Math.random() - 0.5) * 0.3);
            this.scene.add(stPuff);
            this.particles3d.push({ mesh: stPuff, vx: (Math.random() - 0.5) * 0.2, vy: 1.1, vz: (Math.random() - 0.5) * 0.2, life: 0.75, floatUp: true });
          }

        } else if (this.taskAnim.type === "laundry") {
          this.player.userData.leftArm.rotation.x = -1.15 * sinP;
          this.player.userData.rightArm.rotation.x = -1.15 * sinP;

        } else if (this.taskAnim.type === "pour" && stObj && stObj.userData.pitcherPivot) {
          stObj.userData.pitcherPivot.rotation.z = sinP * 1.08;
          const liq = stObj.userData.liquid;
          const frac = d.prevFrac + (d.nextFrac - d.prevFrac) * easeInOutCubic(p);
          if (liq) { liq.scale.y = 0.08 + frac * 0.92; liq.position.y = 0.80 + (frac * 0.27); }
          if (p > 0.2 && p < 0.8 && Math.random() < 0.55) {
            const col = stObj.userData.isDry ? 0xe9c46a : 0x38bdf8;
            this._spawnDrops(new THREE.Vector3(stObj.position.x - 0.28, 1.55, stObj.position.z), col);
          }

        } else if (this.taskAnim.type === "plant" && stObj && stObj.userData.canPivot) {
          stObj.userData.canPivot.rotation.z = sinP * 0.88;
          const frac = d.prevFrac + (d.nextFrac - d.prevFrac) * easeOutBack(p);
          if (stObj.userData.plantGroup) stObj.userData.plantGroup.scale.setScalar(0.55 + frac * 0.85);
          if (stObj.userData.blooms && frac >= 0.55) {
            stObj.userData.blooms.scale.setScalar(clamp01((frac - 0.5) * 2.0));
          }
          if (p > 0.2 && p < 0.8 && Math.random() < 0.55) {
            this._spawnDrops(new THREE.Vector3(stObj.position.x + 0.15, 1.48, stObj.position.z), 0x38bdf8);
          }

        } else if (this.taskAnim.type === "sweep" && stObj) {
          stObj.position.x = Math.sin(p * Math.PI * 4) * 0.75;
          stObj.rotation.z = Math.sin(p * Math.PI * 4) * 0.34;
          this.player.userData.rightArm.rotation.x = -0.8 + Math.sin(p * Math.PI * 4) * 0.42;
          // Smoothly glide crumbs into dustpan instead of snapping!
          const ep = easeInOutCubic(p);
          (d.batch || []).forEach((b) => {
            b.mesh.position.lerpVectors(b.from, new THREE.Vector3(0, 0.14, -1.05), ep);
            b.mesh.scale.setScalar(1 - ep * 0.52);
          });

        } else if (this.taskAnim.type === "wipe" && stObj) {
          stObj.position.x = Math.sin(p * Math.PI * 4) * 0.6;
          stObj.position.z = Math.sin(p * Math.PI * 8) * 0.32; // Smooth figure-8 scrub!
          this.player.userData.rightArm.rotation.x = -0.75;
          if (this.wipePuddle) {
            const curR = d.fromRem + (d.toRem - d.fromRem) * easeOutCubic(p);
            this.wipePuddle.scale.set(curR, 1, curR);
            if (d.done && p > 0.92) this.wipePuddle.visible = false;
          }

        } else if (this.taskAnim.type === "wash") {
          this.player.userData.leftArm.rotation.x = -0.9 + Math.sin(t * 24) * 0.25;
          this.player.userData.rightArm.rotation.x = -0.9 - Math.sin(t * 24) * 0.25;
          if (stObj && stObj.userData.stream) {
            stObj.userData.stream.scale.x = stObj.userData.stream.scale.z = 1 + Math.sin(t * 32) * 0.15;
            if (this.taskAnim.timer <= 0) stObj.userData.stream.visible = false;
          }
          if (Math.random() < 0.45 && stObj) {
            const b = new THREE.Mesh(
              new THREE.SphereGeometry(0.09 + Math.random() * 0.06, 8, 8),
              new THREE.MeshStandardMaterial({ color: 0xbef2ff, transparent: true, opacity: 0.72, roughness: 0.05 })
            );
            b.position.set(stObj.position.x + (Math.random() - 0.5) * 0.7, 1.12, stObj.position.z + (Math.random() - 0.5) * 0.45);
            this.scene.add(b);
            this.particles3d.push({ mesh: b, vx: (Math.random() - 0.5) * 1.0, vy: 2.2 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 1.0, life: 1.0, floatUp: true });
          }

        } else if (this.taskAnim.type === "ex_stretch") {
          this.player.userData.leftArm.rotation.z = 2.85 * sinP;
          this.player.userData.rightArm.rotation.z = -2.85 * sinP;
          this.player.position.y = sinP * 0.28;
        } else if (this.taskAnim.type === "ex_jump") {
          this.player.userData.leftArm.rotation.z = 2.4 * sinP;
          this.player.userData.rightArm.rotation.z = -2.4 * sinP;
        } else if (this.taskAnim.type === "ex_spin") {
          this.player.rotation.y += dt * 10.5;
        }
      }

      // Gentle ambient motion on live stations (floating science objects, swaying hung clothes, rotating patience rings)
      if (this.liveStation && this.liveStation.userData) {
        if (this.liveStation.userData.testObjs) {
          this.liveStation.userData.testObjs.forEach((to, i) => {
            if (to.tested && to.floats) to.mesh.position.y = 1.44 + Math.sin(t * 3.5 + i) * 0.05;
          });
        }
        if (this.liveStation.userData.hungItems) {
          this.liveStation.userData.hungItems.forEach((it, i) => {
            if (it.visible) it.rotation.z = Math.sin(t * 2.2 + i) * 0.045;
          });
        }
        if (this.liveStation.userData.ring1 && this.taskAnim.type !== "patience") {
          this.liveStation.userData.ring1.rotation.z += dt * 0.8;
          this.liveStation.userData.ring2.rotation.y += dt * 1.1;
          this.liveStation.userData.breathOrb.scale.setScalar(1 + Math.sin(t * 1.4) * 0.14);
        }
        if (this.liveStation.userData.star && this.taskAnim.type !== "memory") {
          this.liveStation.userData.star.rotation.y += dt * 2.2;
        }
      }

      // --- Living Walking NPCs (Smooth Turn, Wave, Breathing & Blinking!) ---
      const anchor = this.isDriving ? this.car.position : this.player.position;
      const isNpcMission = this.activeMission && this.activeMission.scene3d && this.activeMission.scene3d.interaction === "npc";
      const activeNpcKey = isNpcMission ? this.activeMission.scene3d.npc : "";

      ["mom", "dad", "friend"].forEach((k) => {
        const npc = this.npcs[k];
        const pat = this.npcPatrols[k];
        if (!npc || !pat) return;
        const dist = npc.position.distanceTo(anchor);
        const isStopped = dist < 4.5 || k === activeNpcKey;
        if (isStopped) {
          npc.lookAt(anchor.x, 0, anchor.z);
          if (npc.userData.leftLeg) npc.userData.leftLeg.rotation.x = damp(npc.userData.leftLeg.rotation.x, 0, 10, dt);
          if (npc.userData.rightLeg) npc.userData.rightLeg.rotation.x = damp(npc.userData.rightLeg.rotation.x, 0, 10, dt);
          if (npc.userData.rightArm) {
            const waveGoal = dist < 4.5 ? -2.2 + Math.sin(t * 10) * 0.3 : 0;
            npc.userData.rightArm.rotation.z = damp(npc.userData.rightArm.rotation.z, waveGoal, 10, dt);
          }
        } else {
          if (npc.userData.rightArm) npc.userData.rightArm.rotation.z = damp(npc.userData.rightArm.rotation.z, 0, 10, dt);
          if (pat.circle) {
            pat.angle += dt * pat.speed;
            const nx = pat.circle.cx + Math.cos(pat.angle) * pat.circle.r;
            const nz = pat.circle.cz + Math.sin(pat.angle) * pat.circle.r;
            npc.lookAt(nx, 0, nz);
            npc.position.set(nx, 0, nz);
          } else {
            pat.t += dt * pat.speed;
            const u = (Math.sin(pat.t) + 1) * 0.5;
            const nx = pat.a.x + (pat.b.x - pat.a.x) * u;
            const nz = pat.a.z + (pat.b.z - pat.a.z) * u;
            npc.lookAt(nx, 0, nz);
            npc.position.set(nx, 0, nz);
          }
          const sw = Math.sin(t * 7) * 0.45;
          if (npc.userData.leftLeg) npc.userData.leftLeg.rotation.x = sw;
          if (npc.userData.rightLeg) npc.userData.rightLeg.rotation.x = -sw;
        }
        this._animateCharacterLife(npc, dt, t, !isStopped);
      });
      if (this.npcs.shopkeeper) this._animateCharacterLife(this.npcs.shopkeeper, dt, t, false);

      if (this.npcBall && this.npcBallAnim > 0) {
        this.npcBallAnim = Math.max(0, this.npcBallAnim - dt * 1.25);
        const arc = Math.sin(this.npcBallAnim * Math.PI);
        this.npcBall.position.z = 0.9 + arc * 2.1;
        this.npcBall.position.y = 0.1 + Math.abs(Math.sin(this.npcBallAnim * Math.PI * 2)) * 0.65;
        this.npcBall.rotation.x += dt * 9;
      }

      // Living AI City Cruiser
      if (this.aiCar) {
        const dPlayer = this.aiCar.position.distanceTo(anchor);
        const dCar = this.aiCar.position.distanceTo(this.car.position);
        const blocked = (dPlayer < 5.2 && Math.abs(anchor.x - 10.6) < 2.8) || (dCar < 5.5 && Math.abs(this.car.position.x - 10.6) < 2.8);
        if (!blocked) {
          const spd = 7.2;
          this.aiCar.position.z += this.aiCarDir * spd * dt;
          this.aiCar.rotation.y = this.aiCarDir > 0 ? 0 : Math.PI;
          if (this.aiCar.position.z > 30) this.aiCarDir = -1;
          if (this.aiCar.position.z < -30) this.aiCarDir = 1;
          this.aiCar.userData.wheels.forEach((w) => { w.rotation.x += spd * dt * 1.6; });
        }
      }

      // Butterflies
      this.butterflies.forEach((b) => {
        const a = t * 0.9 + b.phase;
        b.mesh.position.set(26 + Math.cos(a) * b.r, 1.9 + Math.sin(t * 3 + b.phase) * 0.45, -24 + Math.sin(a) * b.r);
        b.mesh.rotation.y = -a;
        const flap = Math.sin(t * 20 + b.phase) * 0.85;
        b.mesh.userData.lw.rotation.y = flap;
        b.mesh.userData.rw.rotation.y = -flap;
      });

      // Chip Robot
      this.chip.position.x = damp(this.chip.position.x, anchor.x + 1.45, 3.8, dt);
      this.chip.position.z = damp(this.chip.position.z, anchor.z - 1.05, 3.8, dt);
      this.chip.position.y = 1.85 + Math.sin(t * 3.2) * 0.22;
      this.chip.lookAt(anchor.x, 1.5, anchor.z);

      if (this.npcs.puppy) {
        if (this.npcs.puppy.userData.tail) this.npcs.puppy.userData.tail.rotation.z = Math.sin(t * 12) * 0.45;
        if (this.puppyFollows && !this.isDriving && this.npcs.puppy.position.distanceTo(this.player.position) > 2.2) {
          this.npcs.puppy.position.x = damp(this.npcs.puppy.position.x, this.player.position.x - 1.6, 2.8, dt);
          this.npcs.puppy.position.z = damp(this.npcs.puppy.position.z, this.player.position.z + 1.2, 2.8, dt);
          this.npcs.puppy.lookAt(this.player.position.x, 0, this.player.position.z);
        }
      }

      for (let i = 0; i < this.palms.length; i++) this.palms[i].rotation.z = Math.sin(t * 1.4 + i) * 0.06;

      this.beacon.rotation.y += dt * 0.8;
      this.guideArrow.position.set(anchor.x, 2.75 + Math.sin(t * 4) * 0.14, anchor.z);
      const dxB = this.beacon.position.x - anchor.x, dzB = this.beacon.position.z - anchor.z;
      this.guideArrow.visible = Math.hypot(dxB, dzB) > 4.2 && !this.designMode;
      this.guideArrow.rotation.y = Math.atan2(dxB, dzB);

      for (const sp of this.spawnedProps) {
        if (sp.userData && sp.userData.bobTarget) {
          sp.userData.bobTarget.rotation.y += dt * 1.1;
          sp.userData.bobTarget.position.y = 0.62 + Math.sin(t * 3.0) * 0.08;
        }
      }
      if (this.targetRing && this.targetRing.userData && this.targetRing.userData.marker) {
        this.targetRing.userData.marker.rotation.y += dt * 2.0;
        this.targetRing.userData.marker.position.y = 1.25 + Math.sin(t * 3.5) * 0.16;
      }

      // 3D HQ Rocket Launch
      if (this.rocketLaunchAnim && this.rocketLaunchAnim > 0) {
        this.rocketLaunchAnim -= dt;
        this.hqRocket.position.y += dt * 16;
        if (Math.random() < 0.7) {
          const fl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 6), new THREE.MeshBasicMaterial({ color: Math.random() > 0.5 ? 0xff9f1c : 0xffd447 }));
          fl.position.set(this.hqRocket.position.x + (Math.random() - 0.5) * 0.5, this.hqRocket.position.y, this.hqRocket.position.z + (Math.random() - 0.5) * 0.5);
          this.scene.add(fl);
          this.particles3d.push({ mesh: fl, vx: (Math.random() - 0.5) * 2, vy: -3.5, vz: (Math.random() - 0.5) * 2, life: 0.45 });
        }
        if (this.rocketLaunchAnim <= 0) this.hqRocket.position.y = 0.06;
      }

      // 3D Particles
      for (let i = this.particles3d.length - 1; i >= 0; i--) {
        const p = this.particles3d[i];
        p.life -= dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        if (!p.floatUp) p.vy -= 9.5 * dt;
        p.mesh.scale.setScalar(Math.max(0.01, p.life));
        if (p.life <= 0) { this.scene.remove(p.mesh); this.particles3d.splice(i, 1); }
      }

      // --- Frame-Rate Independent Silky Smooth Camera + Close-Up Action-Cam ---
      let targetFX = anchor.x, targetFY = 1.3, targetFZ = anchor.z;
      let targetDist = this.isDriving ? 14.5 : (this.designMode ? 15.0 : this.camDist);
      let targetPitch = this.camPitch;
      let yawOffset = 0;

      if (this.actionCamTimer > 0 && !this.isDriving && !this.designMode) {
        this.actionCamTimer -= dt;
        targetFX = (anchor.x + this.actionCamTarget.x) * 0.5;
        targetFZ = (anchor.z + this.actionCamTarget.z) * 0.5;
        targetFY = 1.15;
        targetDist = 5.6;
        targetPitch = 0.36;
      }
      if (this.celebTimer > 0) yawOffset = Math.sin(t * 2.2) * 0.25;

      this.curCamDist = damp(this.curCamDist, targetDist, 6.5, dt);
      this.curCamPitch = damp(this.curCamPitch, targetPitch, 6.5, dt);
      this.curCamFocus.x = damp(this.curCamFocus.x, targetFX, 8.0, dt);
      this.curCamFocus.y = damp(this.curCamFocus.y, targetFY, 8.0, dt);
      this.curCamFocus.z = damp(this.curCamFocus.z, targetFZ, 8.0, dt);

      const effYaw = this.camYaw + yawOffset;
      const cx = this.curCamFocus.x + Math.sin(effYaw) * Math.cos(this.curCamPitch) * this.curCamDist;
      const cy = Math.sin(this.curCamPitch) * this.curCamDist + 1.25;
      const cz = this.curCamFocus.z + Math.cos(effYaw) * Math.cos(this.curCamPitch) * this.curCamDist;
      this.camera.position.set(
        damp(this.camera.position.x, cx, 9.0, dt),
        damp(this.camera.position.y, cy, 9.0, dt),
        damp(this.camera.position.z, cz, 9.0, dt)
      );
      this.camera.lookAt(this.curCamFocus);

      this.renderer.render(this.scene, this.camera);
      this._drawMinimap();
      if (this.cb.onFrameTick) this.cb.onFrameTick();
    }
  }

  global.BabyCEOWorld = BabyCEOWorld;
})(window);
