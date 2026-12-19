(function (global) {
  "use strict";

  const P = {};

  function makeCanvasTex(w, h, drawFn, repeatX, repeatY) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (repeatX || repeatY) tex.repeat.set(repeatX || 1, repeatY || 1);
    return tex;
  }

  P.createTextures = function () {
    const wood = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#d9a066";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#cf9358" : "#dfa86e";
        ctx.fillRect(0, i * 32, w, 30);
        ctx.fillStyle = "#b0763d";
        ctx.fillRect(0, i * 32 + 30, w, 2);
      }
    }, 4, 4);

    const tile = makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#e8f6ff";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#bfe6ff";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillRect(64, 64, 64, 64);
    }, 5, 5);

    const kitchenTile = makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#fff8eb";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffe0b5";
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillRect(64, 64, 64, 64);
    }, 5, 5);

    const grass = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#4cc968";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#5ad877" : "#3eb559";
        ctx.fillRect((i * 37) % w, (i * 53) % h, 10, 10);
      }
    }, 8, 8);

    const road = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#363c4f";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffd447";
      ctx.fillRect(w / 2 - 5, 16, 10, 96);
      ctx.fillRect(w / 2 - 5, 144, 10, 96);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(10, 0, 8, h);
      ctx.fillRect(w - 18, 0, 8, h);
    }, 1, 9);

    const officeFloor = makeCanvasTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#c98b52";
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#be8048" : "#d49860";
        ctx.fillRect(i * 42, 0, 40, h);
      }
    }, 4, 4);

    return { wood, tile, kitchenTile, grass, road, officeFloor };
  };

  P.makeSign = function (text, bgColor, fgColor, w, h) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor || "#1e3c72";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#ffd447";
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = fgColor || "#ffffff";
    ctx.font = "bold 46px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 66);
    const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
    return new THREE.Mesh(new THREE.PlaneGeometry(w || 4.8, h || 1.2), mat);
  };

  function mat(color, rough, metal, emissive) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: rough !== undefined ? rough : 0.55,
      metalness: metal || 0.05,
      emissive: emissive || 0x000000,
    });
  }

  // ---------------------------------------------------------
  // Articulated 3D Characters (8 total: Baby CEO, Chip, Mom, Dad, Friend, Shopkeeper, Puppy, Teddy)
  // ---------------------------------------------------------
  P.createHumanCharacter = function (opts) {
    const o = Object.assign({
      scale: 1,
      skin: 0xf4c29f,
      hair: 0x2b1d14,
      suit: 0x243b6b,
      pants: 0x1d315a,
      tie: 0xe63946,
      shoes: 0xd62828,
      isBaby: false,
      hasDress: false,
      apron: false,
    }, opts || {});

    const root = new THREE.Group();
    const s = o.scale;

    // Torso
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(o.hasDress ? 0.36 : 0.34, o.hasDress ? 0.55 : 0.36, o.isBaby ? 0.65 : 0.95, 14),
      mat(o.suit, 0.5)
    );
    torso.position.y = o.isBaby ? 0.72 : 1.08;
    torso.castShadow = true;
    root.add(torso);

    // Shirt & Tie for Baby CEO or Dad
    if (o.tie) {
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.24, o.isBaby ? 0.52 : 0.68, 0.08), mat(0xffffff, 0.4));
      shirt.position.set(0, torso.position.y + 0.03, 0.31);
      root.add(shirt);
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.11, o.isBaby ? 0.40 : 0.52, 0.1), mat(o.tie, 0.35));
      tie.position.set(0, torso.position.y + 0.02, 0.34);
      root.add(tie);
    }

    if (o.apron) {
      const apr = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.1), mat(0x2ec4b6, 0.5));
      apr.position.set(0, torso.position.y - 0.06, 0.32);
      root.add(apr);
    }

    // Head
    const headR = o.isBaby ? 0.44 : 0.34;
    const head = new THREE.Group();
    head.position.y = torso.position.y + (o.isBaby ? 0.68 : 0.80);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(headR, 18, 16), mat(o.skin, 0.5));
    skull.castShadow = true;
    head.add(skull);

    // Hair cap
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mat(o.hair, 0.6)
    );
    hair.position.y = 0.04;
    head.add(hair);

    // Eyes & Smile
    const eyeMat = mat(0x1b120c, 0.15);
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeGroups = [];
    [-0.14, 0.14].forEach((ex) => {
      const eg = new THREE.Group();
      eg.position.set(ex * (o.isBaby ? 1.15 : 0.9), -0.02, headR * 0.88);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.17, 10, 10), eyeMat);
      eg.add(eye);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.06, 8, 8), shineMat);
      sh.position.set(0.03, 0.04, headR * 0.12);
      eg.add(sh);
      head.add(eg);
      eyeGroups.push(eg);
    });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(headR * 0.22, 0.026, 8, 16, Math.PI), mat(0xc93b4b, 0.3));
    smile.rotation.z = Math.PI;
    smile.position.set(0, -headR * 0.28, headR * 0.88);
    head.add(smile);

    // Crown & Role-Play Hats (toggleable on Baby CEO)
    const crown = new THREE.Group();
    crown.position.y = headR + 0.06;
    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.16, 8), mat(0xffd447, 0.2, 0.65));
    crown.add(cBase);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.15, 6), mat(0xffbe0b, 0.2, 0.7));
      tip.position.set(Math.cos(a) * 0.17, 0.13, Math.sin(a) * 0.17);
      crown.add(tip);
    }
    crown.visible = false;
    head.add(crown);

    const hats = {};
    // Chef hat
    const chef = new THREE.Group();
    chef.position.y = headR + 0.06;
    chef.add(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.24, 12), mat(0xffffff, 0.6)));
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat(0xffffff, 0.6));
    puff.position.y = 0.22;
    chef.add(puff);
    chef.visible = false;
    head.add(chef);
    hats.chef = chef;

    // Builder hard hat
    const builder = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mat(0xffd447, 0.25, 0.2)
    );
    builder.position.y = 0.08;
    builder.visible = false;
    head.add(builder);
    hats.builder = builder;

    // Doctor head mirror
    const doctor = new THREE.Group();
    const band = new THREE.Mesh(new THREE.TorusGeometry(headR * 1.02, 0.03, 6, 18), mat(0x2ec4b6, 0.4));
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.16;
    doctor.add(band);
    const mir = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14), mat(0xe2e8f0, 0.1, 0.85));
    mir.rotation.x = Math.PI / 2;
    mir.position.set(0, 0.16, headR + 0.05);
    doctor.add(mir);
    doctor.visible = false;
    head.add(doctor);
    hats.doctor = doctor;

    // Safety cap
    const safety = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mat(0xff6b35, 0.35)
    );
    safety.position.y = 0.08;
    safety.visible = false;
    head.add(safety);
    hats.safety = safety;

    root.add(head);

    // Arms (pivoted at shoulder)
    const armLen = o.isBaby ? 0.46 : 0.62;
    function makeArm(side) {
      const p = new THREE.Group();
      p.position.set(side * 0.42, torso.position.y + (o.isBaby ? 0.2 : 0.32), 0);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.09, armLen, 10), mat(o.suit, 0.5));
      sleeve.position.y = -armLen / 2;
      sleeve.castShadow = true;
      p.add(sleeve);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mat(o.skin, 0.5));
      hand.position.y = -armLen;
      p.add(hand);
      return p;
    }
    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);
    root.add(leftArm, rightArm);

    // Hand carry anchor on right hand
    const carryAnchor = new THREE.Group();
    carryAnchor.position.set(0, -armLen - 0.1, 0.25);
    rightArm.add(carryAnchor);

    // Legs (pivoted at hip)
    const legLen = o.isBaby ? 0.36 : 0.56;
    function makeLeg(side) {
      const p = new THREE.Group();
      p.position.set(side * 0.16, torso.position.y - (o.isBaby ? 0.3 : 0.45), 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, legLen, 10), mat(o.pants, 0.55));
      leg.position.y = -legLen / 2;
      leg.castShadow = true;
      p.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.32), mat(o.shoes, 0.4));
      shoe.position.set(0, -legLen, 0.05);
      p.add(shoe);
      return p;
    }
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    root.add(leftLeg, rightLeg);

    root.scale.setScalar(s);
    root.userData = {
      head, torso, eyeGroups, leftArm, rightArm, leftLeg, rightLeg, crown, hats, carryAnchor,
      baseScale: s,
      baseTorsoY: torso.position.y,
      baseHeadY: head.position.y,
      animPhase: 0,
      blinkTimer: 2.0 + Math.random() * 2.5,
      squash: 1.0,
    };
    return root;
  };

  P.createChipRobot = function () {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), mat(0xffffff, 0.25, 0.2));
    body.scale.set(1, 1.15, 0.95);
    body.castShadow = true;
    g.add(body);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.24, 18), mat(0x2ec4b6, 0.3, 0.2));
    band.position.y = -0.05;
    g.add(band);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.16), mat(0x0f172a, 0.1, 0.6));
    visor.position.set(0, 0.14, 0.33);
    g.add(visor);

    [-0.13, 0.13].forEach((x) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38f2ff }));
      eye.position.set(x, 0.16, 0.42);
      g.add(eye);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 8, 18), mat(0xffd447, 0.2, 0.7));
      rim.position.set(x, 0.16, 0.43);
      g.add(rim);
    });

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.34, 8), mat(0x2ec4b6, 0.3));
    ant.position.y = 0.62;
    g.add(ant);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), mat(0xffd447, 0.2, 0.6, 0x553300));
    orb.position.y = 0.80;
    g.add(orb);

    const glow = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 12), new THREE.MeshBasicMaterial({ color: 0x38f2ff, transparent: true, opacity: 0.65 }));
    glow.rotation.x = Math.PI;
    glow.position.y = -0.62;
    g.add(glow);

    return g;
  };

  P.createPuppy = function () {
    const g = new THREE.Group();
    const fur = mat(0xd98a4e, 0.7);
    const dark = mat(0x4a2c16, 0.6);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.7), fur);
    body.position.y = 0.36;
    body.castShadow = true;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 12), fur);
    head.position.set(0, 0.6, 0.32);
    g.add(head);
    [-0.2, 0.2].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.14), dark);
      ear.position.set(ex, 0.56, 0.3);
      g.add(ear);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), dark);
    nose.position.set(0, 0.58, 0.56);
    g.add(nose);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 8), fur);
    tail.position.set(0, 0.54, -0.38);
    tail.rotation.x = -0.6;
    g.add(tail);
    [[-0.14, 0.22], [0.14, 0.22], [-0.14, -0.22], [0.14, -0.22]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 8), fur);
      leg.position.set(x, 0.13, z);
      g.add(leg);
    });
    g.userData = { tail };
    return g;
  };

  P.createTeddy = function () {
    const g = new THREE.Group();
    const fur = mat(0xb57442, 0.8);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), fur);
    belly.position.y = 0.36;
    g.add(belly);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), fur);
    head.position.y = 0.78;
    g.add(head);
    [-0.18, 0.18].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), fur);
      ear.position.set(x, 0.98, 0);
      g.add(ear);
    });
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.08), mat(0xef476f, 0.4));
    bow.position.set(0, 0.58, 0.25);
    g.add(bow);
    return g;
  };

  // ---------------------------------------------------------
  // Drivable Vice-City Style Baby CEO Convertible Car
  // ---------------------------------------------------------
  P.createMiniCar = function () {
    const car = new THREE.Group();
    const bodyMat = mat(0xff3b5c, 0.22, 0.45);
    const trimMat = mat(0xffd447, 0.2, 0.7);
    const seatMat = mat(0xfff5e4, 0.65);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 4.0), bodyMat);
    chassis.position.y = 0.66;
    chassis.castShadow = true;
    car.add(chassis);

    const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 4.02), trimMat);
    hoodStripe.position.y = 0.67;
    car.add(hoodStripe);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 1.75), seatMat);
    cabin.position.set(0, 0.92, -0.2);
    car.add(cabin);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.55, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x90e0ef, transparent: true, opacity: 0.68, roughness: 0.1, metalness: 0.3 })
    );
    windshield.position.set(0, 1.24, 0.72);
    windshield.rotation.x = -0.28;
    car.add(windshield);

    const steer = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 16), mat(0x1e293b, 0.4));
    steer.position.set(0, 1.15, 0.45);
    steer.rotation.x = 0.4;
    car.add(steer);

    // Headlights & Taillights
    [-0.72, 0.72].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfff8b0 }));
      hl.position.set(x, 0.72, 2.0);
      car.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xff1e42 }));
      tl.position.set(x, 0.72, -2.02);
      car.add(tl);
    });

    // 4 Spinning Wheels
    const wheels = [];
    const tireMat = mat(0x1f2937, 0.8);
    const hubMat = mat(0xffd447, 0.2, 0.7);
    [[-1.12, 1.25], [1.12, 1.25], [-1.12, -1.25], [1.12, -1.25]].forEach(([x, z]) => {
      const wg = new THREE.Group();
      wg.position.set(x, 0.42, z);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      wg.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.35, 12), hubMat);
      hub.rotation.z = Math.PI / 2;
      wg.add(hub);
      car.add(wg);
      wheels.push(wg);
    });

    const driverSeat = new THREE.Group();
    driverSeat.position.set(0, 0.78, -0.15);
    car.add(driverSeat);

    car.userData = { wheels, driverSeat, speed: 0 };
    return car;
  };

  // ---------------------------------------------------------
  // ~50 Modular Interactive 3D Mission Props
  // ---------------------------------------------------------
  P.createProp = function (type) {
    const g = new THREE.Group();
    const t = type || "block_sq_red";

    switch (t) {
      case "shirt_red":
      case "shirt_blue":
      case "jacket": {
        const col = t === "shirt_red" ? 0xef476f : (t === "jacket" ? 0x2ec4b6 : 0x3d7eff);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.18), mat(col, 0.6));
        body.position.y = 0.42;
        g.add(body);
        [-0.44, 0.44].forEach((x) => {
          const sl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.16), mat(col, 0.6));
          sl.position.set(x, 0.62, 0);
          g.add(sl);
        });
        break;
      }
      case "sock_a":
      case "sock_b":
      case "sock_c": {
        const col = t === "sock_a" ? 0xff9f1c : (t === "sock_b" ? 0x7b61ff : 0x06d6a0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 10), mat(col, 0.7));
        leg.position.y = 0.28;
        g.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.36), mat(col, 0.7));
        foot.position.set(0, 0.1, 0.12);
        g.add(foot);
        break;
      }
      case "shoe_small":
      case "shoe_med":
      case "shoe_big": {
        const sc = t === "shoe_small" ? 0.75 : (t === "shoe_big" ? 1.25 : 1.0);
        const col = t === "shoe_small" ? 0xef476f : (t === "shoe_big" ? 0x1e3c72 : 0x2ec4b6);
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.32 * sc, 0.22 * sc, 0.56 * sc), mat(col, 0.45));
        sh.position.y = 0.12 * sc;
        g.add(sh);
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.35 * sc, 0.07 * sc, 0.59 * sc), mat(0xffffff, 0.5));
        sole.position.y = 0.04 * sc;
        g.add(sole);
        break;
      }
      case "hat_sun":
      case "hat_winter": {
        const col = t === "hat_sun" ? 0xffd447 : 0x7b61ff;
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.07, 16), mat(col, 0.6));
        brim.position.y = 0.1;
        g.add(brim);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(col, 0.6));
        dome.position.y = 0.12;
        g.add(dome);
        break;
      }
      case "backpack": {
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.66, 0.34), mat(0x3d7eff, 0.5));
        pack.position.y = 0.35;
        g.add(pack);
        const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.12), mat(0xffd447, 0.5));
        pocket.position.set(0, 0.22, 0.2);
        g.add(pocket);
        break;
      }
      case "apple": {
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), mat(0xe63946, 0.3));
        a.position.y = 0.26;
        g.add(a);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), mat(0x6c421d, 0.7));
        stem.position.y = 0.54;
        g.add(stem);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.08), mat(0x06d6a0, 0.5));
        leaf.position.set(0.08, 0.56, 0);
        g.add(leaf);
        break;
      }
      case "banana": {
        const b = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 14, Math.PI * 0.85), mat(0xffd447, 0.4));
        b.position.y = 0.25;
        b.rotation.z = -0.3;
        g.add(b);
        break;
      }
      case "orange":
      case "lemon": {
        const o = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), mat(t === "lemon" ? 0xffe66d : 0xff9f1c, 0.4));
        o.position.y = 0.24;
        g.add(o);
        break;
      }
      case "carrot": {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 10), mat(0xff7b00, 0.45));
        c.rotation.z = Math.PI / 2;
        c.position.y = 0.18;
        g.add(c);
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 8), mat(0x06d6a0, 0.5));
        top.rotation.z = -Math.PI / 2;
        top.position.set(-0.32, 0.18, 0);
        g.add(top);
        break;
      }
      case "potato": {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mat(0xc99a6b, 0.8));
        p.scale.set(1.25, 0.85, 0.9);
        p.position.y = 0.22;
        g.add(p);
        break;
      }
      case "plate_snack":
      case "bowl": {
        const pl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.30, t === "bowl" ? 0.28 : 0.10, 16),
          mat(0xffffff, 0.25)
        );
        pl.position.y = t === "bowl" ? 0.16 : 0.07;
        g.add(pl);
        const food = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mat(0xff9f1c, 0.4));
        food.position.set(-0.1, 0.22, 0);
        g.add(food);
        const food2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), mat(0x06d6a0, 0.4));
        food2.position.set(0.12, 0.20, 0.08);
        g.add(food2);
        break;
      }
      case "cup_blue":
      case "cup_red":
      case "cup_water":
      case "pitcher": {
        const col = t === "cup_red" ? 0xef476f : (t === "pitcher" ? 0x00b4d8 : 0x3d7eff);
        const h = t === "pitcher" ? 0.62 : 0.38;
        const r = t === "pitcher" ? 0.24 : 0.18;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.82, h, 14), mat(col, 0.25));
        body.position.y = h / 2 + 0.02;
        g.add(body);
        const water = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.04, 14), mat(0x90e0ef, 0.1));
        water.position.y = h - 0.02;
        g.add(water);
        break;
      }
      case "spoon":
      case "fork":
      case "toothbrush": {
        const col = t === "toothbrush" ? 0x00b4d8 : 0xdbe4ee;
        const stick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.58), mat(col, 0.25, 0.4));
        stick.position.y = 0.08;
        g.add(stick);
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.18), mat(t === "toothbrush" ? 0xffffff : col, 0.3));
        tip.position.set(0, 0.1, 0.26);
        g.add(tip);
        break;
      }
      case "napkin":
      case "towel":
      case "sponge": {
        const col = t === "sponge" ? 0xffd447 : (t === "towel" ? 0x4cc9f0 : 0xffffff);
        const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.38), mat(col, 0.8));
        cloth.position.y = 0.08;
        g.add(cloth);
        break;
      }
      case "puddle": {
        const pud = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.03, 18), mat(0x48cae4, 0.1, 0.2));
        pud.position.y = 0.03;
        g.add(pud);
        break;
      }
      case "broom":
      case "dustpan":
      case "crumbs": {
        if (t === "crumbs") {
          for (let i = 0; i < 6; i++) {
            const c = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), mat(0xd4a373, 0.8));
            c.position.set(Math.cos(i) * 0.25, 0.06, Math.sin(i) * 0.25);
            g.add(c);
          }
        } else {
          const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), mat(0xc98b52, 0.6));
          hdl.position.y = 0.55;
          g.add(hdl);
          const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.16), mat(0xffbe0b, 0.7));
          head.position.y = 0.12;
          g.add(head);
        }
        break;
      }
      case "soap_bar":
      case "bubbles": {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.22), mat(0xf472b6, 0.2));
        sp.position.y = 0.12;
        g.add(sp);
        for (let i = 0; i < 4; i++) {
          const bub = new THREE.Mesh(
            new THREE.SphereGeometry(0.12 + (i % 2) * 0.05, 10, 10),
            new THREE.MeshStandardMaterial({ color: 0xbef2ff, transparent: true, opacity: 0.65, roughness: 0.05 })
          );
          bub.position.set((i - 1.5) * 0.16, 0.36 + (i % 2) * 0.18, 0);
          g.add(bub);
        }
        break;
      }
      case "book_red":
      case "book_blue":
      case "book_green":
      case "sketchpad": {
        const col = t === "book_red" ? 0xe63946 : (t === "book_green" ? 0x06d6a0 : (t === "sketchpad" ? 0xffffff : 0x3d7eff));
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.62), mat(col, 0.5));
        bk.position.y = 0.1;
        g.add(bk);
        const pg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.56), mat(0xfffbeb, 0.7));
        pg.position.set(0.02, 0.1, 0);
        g.add(pg);
        break;
      }
      case "pillow": {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.26, 0.55), mat(0xa78bfa, 0.85));
        pil.position.y = 0.16;
        g.add(pil);
        break;
      }
      case "teddy": {
        g.add(P.createTeddy());
        break;
      }
      case "puppy_prop": {
        g.add(P.createPuppy());
        break;
      }
      case "crayon_red":
      case "crayon_blue": {
        const col = t === "crayon_red" ? 0xef476f : 0x3d7eff;
        const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 10), mat(col, 0.4));
        cr.rotation.z = Math.PI / 2;
        cr.position.y = 0.12;
        g.add(cr);
        break;
      }
      case "toy_car_red":
      case "toy_car_blue": {
        const col = t === "toy_car_red" ? 0xef476f : 0x3d7eff;
        const cb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.66), mat(col, 0.3));
        cb.position.y = 0.18;
        g.add(cb);
        const top = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.34), mat(0xffffff, 0.3));
        top.position.set(0, 0.34, -0.04);
        g.add(top);
        break;
      }
      case "ball": {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 14), mat(0xff9f1c, 0.35));
        b.position.y = 0.30;
        g.add(b);
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.04, 8, 18), mat(0xffffff, 0.3));
        stripe.position.y = 0.30;
        g.add(stripe);
        break;
      }
      case "plant_pot":
      case "flower":
      case "leaf":
      case "watering_can": {
        if (t === "watering_can") {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 12), mat(0x2ec4b6, 0.35));
          can.position.y = 0.22;
          g.add(can);
          const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 8), mat(0x2ec4b6, 0.35));
          spout.rotation.z = -0.8;
          spout.position.set(0.26, 0.3, 0);
          g.add(spout);
        } else {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.3, 12), mat(0xd97706, 0.7));
          pot.position.y = 0.16;
          g.add(pot);
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.30, 12, 10), mat(t === "flower" ? 0xf472b6 : 0x10b981, 0.6));
          bush.position.y = 0.46;
          g.add(bush);
        }
        break;
      }
      case "coin_stack": {
        for (let i = 0; i < 4; i++) {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 16), mat(0xffd447, 0.2, 0.75, 0x332200));
          c.position.y = 0.06 + i * 0.09;
          g.add(c);
        }
        break;
      }
      case "basket":
      case "container_a":
      case "container_b":
      case "puzzle_box": {
        const col = t === "basket" ? 0xff9f1c : (t === "container_b" ? 0x2ec4b6 : 0x7b61ff);
        const bx = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.48), mat(col, 0.5));
        bx.position.y = 0.22;
        g.add(bx);
        break;
      }
      case "briefcase": {
        const br = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.22), mat(0x7c4a21, 0.4, 0.2));
        br.position.y = 0.28;
        g.add(br);
        const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.25), mat(0xffd447, 0.2, 0.8));
        clasp.position.y = 0.36;
        g.add(clasp);
        break;
      }
      case "gavel": {
        const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 8), mat(0x9c5a27, 0.5));
        hdl.rotation.z = Math.PI / 2;
        hdl.position.y = 0.22;
        g.add(hdl);
        const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.36, 12), mat(0x78350f, 0.4));
        hd.position.set(0.22, 0.22, 0);
        g.add(hd);
        break;
      }
      case "trophy": {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.16, 12), mat(0x1e293b, 0.4));
        base.position.y = 0.08;
        g.add(base);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.44, 14), mat(0xffd447, 0.2, 0.8, 0x332200));
        cup.position.y = 0.42;
        g.add(cup);
        break;
      }
      case "rocket": {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.85, 14), mat(0xffffff, 0.3));
        body.position.y = 0.52;
        g.add(body);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 14), mat(0xef476f, 0.3));
        cone.position.y = 1.14;
        g.add(cone);
        const win = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mat(0x38bdf8, 0.1, 0.5));
        win.position.set(0, 0.62, 0.26);
        g.add(win);
        break;
      }
      case "microphone":
      case "drum":
      case "sand_timer":
      case "traffic_light": {
        if (t === "traffic_light") {
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.28), mat(0x1e293b, 0.4));
          box.position.y = 0.55;
          g.add(box);
          [0xef476f, 0xffd447, 0x06d6a0].forEach((c, idx) => {
            const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), new THREE.MeshBasicMaterial({ color: c }));
            l.position.set(0, 0.8 - idx * 0.25, 0.14);
            g.add(l);
          });
        } else {
          const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, 0.72, 10), mat(0x334155, 0.4));
          stand.position.y = 0.36;
          g.add(stand);
          const mic = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), mat(0xffd447, 0.2, 0.7));
          mic.position.y = 0.78;
          g.add(mic);
        }
        break;
      }
      case "pebble": {
        const pCols = [0x94a3b8, 0x64748b, 0xcbd5e1];
        [[-0.16, 0.10, 0.08, 1.2], [0.14, 0.08, -0.08, 0.95], [0.02, 0.09, 0.16, 0.85]].forEach(([px, py, pz, sc], idx) => {
          const st = new THREE.Mesh(new THREE.SphereGeometry(0.16 * sc, 12, 10), mat(pCols[idx], 0.35, 0.1));
          st.scale.set(1.25, 0.62, 1.0);
          st.position.set(px, py, pz);
          g.add(st);
        });
        break;
      }
      case "playdough": {
        const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.22, 18), mat(0xf472b6, 0.65));
        mound.position.y = 0.12;
        g.add(mound);
        const top = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(0xf472b6, 0.65));
        top.position.y = 0.22;
        g.add(top);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.52, 10), mat(0xffd447, 0.45));
        pin.rotation.z = Math.PI / 2;
        pin.position.set(0, 0.44, 0.12);
        g.add(pin);
        break;
      }
      case "flashlight": {
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.48, 12), mat(0xff9f1c, 0.25, 0.55));
        body.rotation.x = Math.PI / 2;
        body.position.y = 0.14;
        g.add(body);
        const headCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.14, 12), mat(0x1e293b, 0.3, 0.6));
        headCap.rotation.x = Math.PI / 2;
        headCap.position.set(0, 0.14, 0.28);
        g.add(headCap);
        const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12), new THREE.MeshBasicMaterial({ color: 0xfff8b0 }));
        lens.rotation.x = Math.PI / 2;
        lens.position.set(0, 0.14, 0.36);
        g.add(lens);
        break;
      }
      case "key_gold": {
        const goldM = mat(0xffd447, 0.18, 0.85, 0x332200);
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), goldM);
        bow.position.set(-0.22, 0.18, 0);
        g.add(bow);
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.05), goldM);
        shaft.position.set(0.14, 0.18, 0);
        g.add(shaft);
        [0.22, 0.32].forEach((tx) => {
          const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.05), goldM);
          tooth.position.set(tx, 0.11, 0);
          g.add(tooth);
        });
        break;
      }
      case "block_round_red":
      case "block_round_blue": {
        const col = t === "block_round_red" ? 0xef476f : 0x3d7eff;
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.36, 18), mat(col, 0.35));
        cyl.position.y = 0.20;
        g.add(cyl);
        g.userData.sortColor = t.includes("red") ? "red" : "blue";
        g.userData.sortShape = "round";
        break;
      }
      case "block_sq_blue":
      case "block_sq_red":
      default: {
        const col = t.includes("blue") ? 0x3d7eff : (t.includes("green") ? 0x06d6a0 : 0xef476f);
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.52), mat(col, 0.35));
        cube.position.y = 0.22;
        g.add(cube);
        g.userData.sortColor = t.includes("blue") ? "blue" : "red";
        g.userData.sortShape = "square";
        break;
      }
    }

    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  };

  // Designer furniture catalog items
  P.DESIGN_ITEMS = [
    { id: "desk", emoji: "🪑", en: "CEO Desk", bn: "সিইও টেবিল", defaultColor: 0xc98b52 },
    { id: "chair", emoji: "💺", en: "Swivel Chair", bn: "ঘোরানো চেয়ার", defaultColor: 0x3d7eff },
    { id: "rug", emoji: "🟣", en: "Star Rug", bn: "তারার কার্পেট", defaultColor: 0x7b61ff },
    { id: "bonsai", emoji: "🌿", en: "Bonsai Plant", bn: "বনসাই গাছ", defaultColor: 0x10b981 },
    { id: "trophy", emoji: "🏆", en: "Gold Trophy", bn: "সোনার ট্রফি", defaultColor: 0xffd447 },
    { id: "bookshelf", emoji: "📚", en: "Bookshelf", bn: "বইয়ের তাক", defaultColor: 0xb0763d },
    { id: "beanbag", emoji: "🟡", en: "Beanbag", bn: "বিনব্যাগ", defaultColor: 0xffbe0b },
    { id: "rocket_deco", emoji: "🚀", en: "Toy Rocket", bn: "খেলনা রকেট", defaultColor: 0xef476f },
    { id: "lamp", emoji: "💡", en: "Glow Lamp", bn: "ল্যাম্প", defaultColor: 0x38bdf8 },
  ];

  P.createDesignFurniture = function (itemId, colorHex) {
    const g = new THREE.Group();
    const c = colorHex || 0x3d7eff;
    switch (itemId) {
      case "desk": {
        const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.3), mat(c, 0.45));
        top.position.y = 1.0;
        g.add(top);
        [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]].forEach(([x, z]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), mat(c, 0.55));
          leg.position.set(x, 0.5, z);
          g.add(leg);
        });
        break;
      }
      case "chair": {
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.9), mat(c, 0.4));
        seat.position.y = 0.6;
        g.add(seat);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.16), mat(c, 0.4));
        back.position.set(0, 1.05, -0.38);
        g.add(back);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.35, 0.58, 10), mat(0x334155, 0.3, 0.6));
        pole.position.y = 0.29;
        g.add(pole);
        break;
      }
      case "rug": {
        const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.04, 24), mat(c, 0.9));
        rug.position.y = 0.03;
        g.add(rug);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.05, 16), mat(0xffd447, 0.85));
        inner.position.y = 0.035;
        g.add(inner);
        break;
      }
      case "bonsai": {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.5, 12), mat(0xb45309, 0.7));
        pot.position.y = 0.25;
        g.add(pot);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.75, 8), mat(0x78350f, 0.8));
        trunk.position.y = 0.72;
        g.add(trunk);
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), mat(c, 0.65));
        crown.scale.set(1.2, 0.75, 1.2);
        crown.position.y = 1.2;
        g.add(crown);
        break;
      }
      case "trophy": {
        const ped = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.9, 0.8), mat(0xffffff, 0.3));
        ped.position.y = 0.45;
        g.add(ped);
        const cup = P.createProp("trophy");
        cup.position.y = 0.9;
        cup.scale.setScalar(1.35);
        g.add(cup);
        break;
      }
      case "bookshelf": {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.1, 0.55), mat(c, 0.55));
        frame.position.y = 1.05;
        g.add(frame);
        [0.55, 1.15, 1.7].forEach((y, i) => {
          const row = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.35), mat([0xef476f, 0x3d7eff, 0x06d6a0][i], 0.5));
          row.position.set(0, y, 0.16);
          g.add(row);
        });
        break;
      }
      case "beanbag": {
        const bag = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), mat(c, 0.85));
        bag.scale.set(1.15, 0.68, 1.15);
        bag.position.y = 0.48;
        g.add(bag);
        break;
      }
      case "rocket_deco": {
        const r = P.createProp("rocket");
        r.scale.setScalar(1.8);
        g.add(r);
        break;
      }
      case "lamp":
      default: {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.25, 1.7, 10), mat(0x334155, 0.4));
        pole.position.y = 0.85;
        g.add(pole);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.5, 14), mat(c, 0.3, 0.1, c));
        shade.position.y = 1.85;
        g.add(shade);
        break;
      }
    }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  };


  // ---------------------------------------------------------
  // v2 Living City & Animated Real-Life Activity Stations
  // ---------------------------------------------------------
  P.createAICruiser = function () {
    const car = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 4.1), mat(0x00b4d8, 0.25, 0.4));
    body.position.y = 0.66;
    body.castShadow = true;
    car.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 2.0), mat(0xffffff, 0.2, 0.2));
    roof.position.set(0, 1.24, -0.15);
    car.add(roof);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.42, 2.04),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.5 })
    );
    glass.position.set(0, 1.22, -0.15);
    car.add(glass);

    const headlights = [];
    [-0.68, 0.68].forEach((x) => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), mEmissive(0xfff5a5));
      hl.position.set(x, 0.72, 2.06);
      car.add(hl);
      headlights.push(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xef476f }));
      tl.position.set(x, 0.72, -2.08);
      car.add(tl);
    });

    const wheels = [];
    const tireMat = mat(0x1f2937, 0.8);
    [[-1.08, 1.28], [1.08, 1.28], [-1.08, -1.28], [1.08, -1.28]].forEach(([x, z]) => {
      const wg = new THREE.Group();
      wg.position.set(x, 0.4, z);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 14), tireMat);
      t.rotation.z = Math.PI / 2;
      wg.add(t);
      car.add(wg);
      wheels.push(wg);
    });
    car.userData = { wheels, headlights };
    return car;
  };

  function mEmissive(col) {
    return new THREE.MeshBasicMaterial({ color: col });
  }

  P.createButterfly = function (colorHex) {
    const g = new THREE.Group();
    const wingMat = new THREE.MeshBasicMaterial({ color: colorHex || 0xffd447, side: THREE.DoubleSide });
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), wingMat);
    lw.position.x = -0.16;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.24), wingMat);
    rw.position.x = 0.16;
    g.add(lw, rw);
    g.userData = { lw, rw };
    return g;
  };

  // Animated 3D Pouring Station (Pitcher + Clear Cup with rising liquid level!)
  P.createPourStation = function (isDry) {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.05, 0.75, 18), mat(0xfef3c7, 0.5));
    stand.position.y = 0.38;
    stand.castShadow = true;
    g.add(stand);

    // Clear receiving cup/bowl
    const cupOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.28, 0.68, 18, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide })
    );
    cupOuter.position.set(-0.35, 1.12, 0);
    g.add(cupOuter);
    // Fill-line red ring
    const lineRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 20), mEmissive(0xef476f));
    lineRing.rotation.x = Math.PI / 2;
    lineRing.position.set(-0.35, 1.32, 0);
    g.add(lineRing);

    // Rising liquid / dry grains cylinder inside cup
    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.25, 0.56, 16),
      mat(isDry ? 0xe9c46a : 0x38bdf8, 0.2)
    );
    liquid.position.set(-0.35, 0.80, 0);
    liquid.scale.y = 0.05;
    g.add(liquid);

    // Tilting Pitcher Pivot
    const pitcherPivot = new THREE.Group();
    pitcherPivot.position.set(0.42, 1.55, 0);
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.66, 14), mat(0x00b4d8, 0.25));
    pitcherPivot.add(jug);
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.24, 10), mat(0x00b4d8, 0.25));
    spout.rotation.z = Math.PI / 2;
    spout.position.set(-0.24, 0.24, 0);
    pitcherPivot.add(spout);
    g.add(pitcherPivot);

    g.userData = { pitcherPivot, liquid, isDry: !!isDry };
    return g;
  };

  // Animated 3D Growing Plant + Tilting Watering Can
  P.createPlantStation = function () {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 0.62, 14), mat(0xd97706, 0.7));
    pot.position.y = 0.31;
    pot.castShadow = true;
    g.add(pot);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 14), mat(0x5c3a21, 0.9));
    soil.position.y = 0.61;
    g.add(soil);

    const plantGroup = new THREE.Group();
    plantGroup.position.y = 0.62;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.95, 10), mat(0x16a34a, 0.6));
    stem.position.y = 0.48;
    plantGroup.add(stem);
    [-0.32, 0.32].forEach((lx) => {
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat(0x22c55e, 0.6));
      lf.scale.set(1.3, 0.4, 0.8);
      lf.position.set(lx, 0.55, 0);
      plantGroup.add(lf);
    });
    const blooms = new THREE.Group();
    blooms.position.y = 1.02;
    [0xf472b6, 0xffd447, 0xa78bfa].forEach((col, i) => {
      const a = (i / 3) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mat(col, 0.4));
      fl.position.set(Math.cos(a) * 0.26, 0.08, Math.sin(a) * 0.26);
      blooms.add(fl);
    });
    blooms.scale.setScalar(0.05);
    plantGroup.add(blooms);
    plantGroup.scale.setScalar(0.55);
    g.add(plantGroup);

    const canPivot = new THREE.Group();
    canPivot.position.set(0.95, 1.5, 0);
    const can = P.createProp("watering_can");
    can.rotation.y = Math.PI;
    canPivot.add(can);
    g.add(canPivot);

    g.userData = { plantGroup, blooms, canPivot };
    return g;
  };

  // Animated 3D Sink Faucet & Running Water Stream (for Handwash / Brush Teeth / Rinse)
  P.createWashStation = function () {
    const g = new THREE.Group();
    const basin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 1.2), mat(0xffffff, 0.25));
    basin.position.y = 0.48;
    basin.castShadow = true;
    g.add(basin);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.16, 16), mat(0xbae6fd, 0.15));
    bowl.position.y = 0.98;
    g.add(bowl);
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 14, Math.PI), mat(0x94a3b8, 0.2, 0.8));
    faucet.position.set(0, 1.32, -0.32);
    faucet.rotation.y = Math.PI / 2;
    g.add(faucet);

    const stream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.085, 0.46, 10),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78, roughness: 0.1 })
    );
    stream.position.set(0, 1.12, -0.1);
    stream.visible = false;
    g.add(stream);

    const soap = P.createProp("soap_bar");
    soap.position.set(0.5, 0.96, 0.2);
    g.add(soap);

    g.userData = { stream };
    return g;
  };


  // ---------------------------------------------------------
  // v3 Multi-Stage Animated 3D Activity Stations (9 New Real-Life Flows!)
  // ---------------------------------------------------------

  // 1. Art & Craft Studio Easel (Dynamic CanvasTexture that visibly paints strokes & stars!)
  P.createArtEaselStation = function () {
    const g = new THREE.Group();
    const wood = mat(0xc98b52, 0.65);
    // Easel A-frame legs
    [[-0.7, 0.25], [0.7, 0.25], [0, -0.65]].forEach(([x, z], i) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.12), wood);
      leg.position.set(x, 1.15, z);
      leg.rotation.x = i === 2 ? 0.28 : -0.14;
      leg.rotation.z = i === 0 ? -0.1 : (i === 1 ? 0.1 : 0);
      leg.castShadow = true;
      g.add(leg);
    });
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.24), wood);
    ledge.position.set(0, 1.05, 0.28);
    g.add(ledge);

    // Dynamic 2D Canvas painted in real time as child completes steps!
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 256;
    const ctx = cv.getContext("2d");
    const tex = new THREE.CanvasTexture(cv);
    const drawStage = (step) => {
      ctx.fillStyle = "#fffdf5";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 248);
      if (step >= 1) {
        // Rainbow arch & sunny sky strokes
        const cols = ["#ef476f", "#ff9f1c", "#ffd447", "#06d6a0", "#3d7eff"];
        cols.forEach((c, idx) => {
          ctx.beginPath();
          ctx.strokeStyle = c;
          ctx.lineWidth = 10;
          ctx.arc(128, 175, 92 - idx * 12, Math.PI, 0);
          ctx.stroke();
        });
      }
      if (step >= 2) {
        // Happy Sun & Cute House
        ctx.fillStyle = "#ffd447";
        ctx.beginPath(); ctx.arc(54, 52, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#3d7eff";
        ctx.fillRect(88, 152, 80, 72);
        ctx.fillStyle = "#ef476f";
        ctx.beginPath(); ctx.moveTo(76, 154); ctx.lineTo(128, 108); ctx.lineTo(180, 154); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffd447";
        ctx.fillRect(116, 182, 24, 42);
      }
      if (step >= 3) {
        // Golden CEO Star Stickers!
        ctx.fillStyle = "#ffbe0b";
        ctx.font = "bold 36px sans-serif";
        ctx.fillText("⭐", 184, 62);
        ctx.fillText("⭐", 196, 114);
        ctx.fillText("⭐", 28, 122);
      }
      tex.needsUpdate = true;
    };
    drawStage(0);

    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.35, 0.08),
      [wood, wood, wood, wood, new THREE.MeshBasicMaterial({ map: tex }), wood]
    );
    board.position.set(0, 1.72, 0.16);
    board.rotation.x = -0.14;
    g.add(board);

    // Animated Paint Brush
    const brush = new THREE.Group();
    const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.65, 8), mat(0xef476f, 0.4));
    hdl.rotation.x = Math.PI / 2;
    brush.add(hdl);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 8), mat(0xffd447, 0.3));
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = -0.38;
    brush.add(tip);
    brush.position.set(0.4, 1.5, 0.52);
    g.add(brush);

    g.userData = { drawStage, brush };
    return g;
  };

  // 2. Craft Playdough & Shape Cutter Table
  P.createPlaydoughStation = function () {
    const g = new THREE.Group();
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 1.4), mat(0xfef3c7, 0.55));
    tbl.position.y = 0.42;
    tbl.castShadow = true;
    g.add(tbl);

    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.28, 18), mat(0xf472b6, 0.65));
    slab.position.set(0, 0.98, 0);
    g.add(slab);

    const cutter = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), mat(0x38bdf8, 0.3));
    cutter.rotation.x = Math.PI / 2;
    cutter.position.set(0, 1.48, 0);
    g.add(cutter);

    const cutouts = [];
    const shapes = [
      new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16),
      new THREE.BoxGeometry(0.32, 0.12, 0.32),
      new THREE.CylinderGeometry(0.22, 0.22, 0.12, 5),
    ];
    const cols = [0xffd447, 0x06d6a0, 0x7b61ff];
    shapes.forEach((geo, idx) => {
      const m = new THREE.Mesh(geo, mat(cols[idx], 0.5));
      m.position.set(-0.65 + idx * 0.65, 0.92, 0.42);
      m.visible = false;
      g.add(m);
      cutouts.push(m);
    });

    g.userData = { slab, cutter, cutouts };
    return g;
  };

  // 3. Spotlight Music & Pitch Stage Station
  P.createMusicStageStation = function () {
    const g = new THREE.Group();
    const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.38, 24), mat(0x7b61ff, 0.4));
    podium.position.y = 0.19;
    podium.castShadow = true;
    g.add(podium);

    const mic = P.createProp("microphone");
    mic.position.set(-0.45, 0.38, -0.35);
    mic.scale.setScalar(1.35);
    g.add(mic);

    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, 0.42, 18), mat(0xef476f, 0.4));
    drum.position.set(0.65, 0.60, -0.2);
    g.add(drum);
    const drumTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 18), mat(0xfffbeb, 0.5));
    drumTop.position.set(0.65, 0.82, -0.2);
    g.add(drumTop);

    // Expanding Neon Soundwave Ring
    const waveRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd447, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    waveRing.rotation.x = -Math.PI / 2;
    waveRing.position.set(0, 0.46, 0);
    g.add(waveRing);

    // Soft Spotlight Cone
    const spotCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 3.8, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    spotCone.position.y = 2.25;
    g.add(spotCone);

    g.userData = { drum, drumTop, waveRing, spotCone };
    return g;
  };

  // 4. Baby CEO Bank Vault & Save/Spend Coin Jars
  P.createBankVaultStation = function () {
    const g = new THREE.Group();
    // Safe Cabinet Body
    const safeBox = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.85, 1.2), mat(0x334155, 0.35, 0.65));
    safeBox.position.set(0, 0.92, -0.5);
    safeBox.castShadow = true;
    g.add(safeBox);

    // Gold Treasure Inside Vault
    const treasure = new THREE.Group();
    treasure.position.set(0, 0.45, -0.4);
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.28), mat(0xffd447, 0.2, 0.85, 0x443300));
      bar.position.set(-0.35 + (i % 2) * 0.68, Math.floor(i / 2) * 0.26, 0);
      treasure.add(bar);
    }
    g.add(treasure);

    // Hinged Vault Door Pivot
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.82, 0.92, 0.12);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.64, 1.66, 0.14), mat(0x475569, 0.3, 0.7));
    door.position.x = 0.82;
    doorPivot.add(door);
    // Spinning Golden Dial Wheel
    const dial = new THREE.Group();
    dial.position.set(0.82, 0, 0.12);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 18), mat(0xffd447, 0.2, 0.85));
    dial.add(wheel);
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.06), mat(0xffd447, 0.2, 0.85));
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.06), mat(0xffd447, 0.2, 0.85));
    dial.add(spoke1, spoke2);
    doorPivot.add(dial);
    g.add(doorPivot);

    // Save & Spend Transparent Coin Jars beside the Vault
    const jarCoins = [];
    [-1.45, 1.45].forEach((jx, jIdx) => {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.78, 16, 1, true),
        new THREE.MeshStandardMaterial({ color: jIdx === 0 ? 0x06d6a0 : 0xff9f1c, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
      );
      jar.position.set(jx, 0.42, 0.45);
      g.add(jar);
      const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.66, 16), mat(0xffd447, 0.2, 0.8, 0x332200));
      fill.position.set(jx, 0.1, 0.45);
      fill.scale.y = 0.08;
      g.add(fill);
      jarCoins.push(fill);
    });

    const flyingCoin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16),
      mat(0xffd447, 0.15, 0.9, 0x553300)
    );
    flyingCoin.rotation.x = Math.PI / 2;
    flyingCoin.visible = false;
    g.add(flyingCoin);
    g.userData = { doorPivot, dial, jarCoins, flyingCoin };
    return g;
  };

  // 5. Mini-Market Checkout Conveyor & Laser Scanner
  P.createCheckoutStation = function () {
    const g = new THREE.Group();
    const belt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 1.15), mat(0x1e293b, 0.55));
    belt.position.y = 0.42;
    belt.castShadow = true;
    g.add(belt);
    const scannerPad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), mat(0x94a3b8, 0.2, 0.7));
    scannerPad.position.set(0.2, 0.86, 0);
    g.add(scannerPad);

    const laser = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.55),
      new THREE.MeshBasicMaterial({ color: 0xff1e42, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    laser.rotation.x = -Math.PI / 2;
    laser.position.set(0.2, 0.95, 0);
    g.add(laser);

    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.55), mat(0xec4899, 0.55));
    bag.position.set(1.15, 0.88, 0);
    g.add(bag);

    const beltItems = [];
    ["apple", "banana", "carrot"].forEach((pt, idx) => {
      const it = P.createProp(pt);
      it.position.set(-1.0 + idx * 0.45, 0.88, 0);
      g.add(it);
      beltItems.push(it);
    });

    g.userData = { laser, beltItems, bag };
    return g;
  };

  // 6. Sloped Engineering Car Ramp & Bridge Span
  P.createCarRampStation = function () {
    const g = new THREE.Group();
    // Sloped ramp plank
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.1), mat(0xf59e0b, 0.55));
    ramp.position.set(-1.1, 0.72, 0);
    ramp.rotation.z = -0.34;
    ramp.castShadow = true;
    g.add(ramp);
    // Support pillar
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.15, 1.0), mat(0x3d7eff, 0.5));
    pil.position.set(-2.2, 0.58, 0);
    g.add(pil);
    // Bridge deck & Garage arch
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.1), mat(0x2ec4b6, 0.5));
    bridge.position.set(1.2, 0.22, 0);
    g.add(bridge);
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.15, 1.3), mat(0xef476f, 0.45));
    archTop.position.set(2.25, 0.65, 0);
    g.add(archTop);

    // Racing Toy Car on the ramp!
    const testCar = P.createProp("toy_car_red");
    testCar.rotation.y = Math.PI / 2;
    testCar.position.set(-2.1, 1.18, 0);
    testCar.scale.setScalar(1.3);
    g.add(testCar);

    g.userData = { testCar };
    return g;
  };

  // 7. Science Lab Float-or-Sink Water Tank & Magnet Bench
  P.createScienceLabStation = function () {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 1.3), mat(0xe2e8f0, 0.4));
    base.position.y = 0.32;
    g.add(base);

    const tank = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.95, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, roughness: 0.08 })
    );
    tank.position.set(0, 1.12, 0);
    g.add(tank);

    // 3 Test objects: Ball (Floats), Apple (Floats), Gold Key/Block (Sinks!)
    const testObjs = [
      { mesh: P.createProp("ball"), floats: true, x: -0.52 },
      { mesh: P.createProp("apple"), floats: true, x: 0.0 },
      { mesh: P.createProp("coin_stack"), floats: false, x: 0.52 },
    ];
    testObjs.forEach((to) => {
      to.mesh.position.set(to.x, 1.88, 0);
      to.mesh.scale.setScalar(0.8);
      g.add(to.mesh);
    });

    const splashRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.24, 18),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(0, 1.54, 0);
    g.add(splashRing);
    g.userData = { testObjs, splashRing };
    return g;
  };

  // 8. Kitchen Prep Mixing Bowl & Fruit Slicing Counter
  P.createCookPrepStation = function () {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 1.3), mat(0xfef3c7, 0.45));
    counter.position.y = 0.45;
    counter.castShadow = true;
    g.add(counter);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.36, 0.42, 18), mat(0xef476f, 0.35));
    bowl.position.set(-0.42, 1.1, 0);
    g.add(bowl);
    const batter = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 16), mat(0xffe066, 0.4));
    batter.position.set(-0.42, 1.24, 0);
    g.add(batter);

    const spoonPivot = new THREE.Group();
    spoonPivot.position.set(-0.42, 1.35, 0);
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 8), mat(0xb0763d, 0.6));
    spoon.position.set(0.18, 0.2, 0);
    spoon.rotation.z = -0.35;
    spoonPivot.add(spoon);
    g.add(spoonPivot);

    // Fruit slicing board & slices that appear step-by-step
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.75), mat(0xc98b52, 0.6));
    board.position.set(0.55, 0.94, 0);
    g.add(board);
    const slices = [];
    for (let i = 0; i < 3; i++) {
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 14), mat(i % 2 === 0 ? 0xffd447 : 0xef476f, 0.4));
      sl.position.set(0.32 + i * 0.24, 1.02, 0);
      sl.visible = false;
      g.add(sl);
      slices.push(sl);
    }

    g.userData = { spoonPivot, batter, slices };
    return g;
  };

  // 9. Laundry & Closet Clothes Rack + Sock Pairing Station
  P.createLaundryRackStation = function () {
    const g = new THREE.Group();
    const poleMat = mat(0x64748b, 0.3, 0.7);
    [-1.1, 1.1].forEach((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.0, 10), poleMat);
      p.position.set(x, 1.0, -0.35);
      g.add(p);
    });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.3, 10), poleMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.95, -0.35);
    g.add(bar);

    const hamper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.72, 16), mat(0xa78bfa, 0.65));
    hamper.position.set(0, 0.36, 0.55);
    g.add(hamper);

    const hungItems = [];
    ["shirt_red", "shirt_blue", "jacket"].forEach((pt, idx) => {
      const it = P.createProp(pt);
      it.position.set(-0.68 + idx * 0.68, 1.15, -0.35);
      it.visible = false;
      g.add(it);
      hungItems.push(it);
    });

    g.userData = { hungItems, hamper };
    return g;
  };


  // ---------------------------------------------------------
  // v4 Direct In-World 3D Stations for Memory (48) & Patience (35)
  // ---------------------------------------------------------

  // 10. 3D Memory Magic Cup & Hidden Treasure Table
  P.createMemoryCupStation = function (propType) {
    const g = new THREE.Group();
    const tblTop = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.38, 0.22, 24), mat(0x7b61ff, 0.35));
    tblTop.position.y = 0.72;
    tblTop.castShadow = true;
    g.add(tblTop);
    const tblBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.72, 0.70, 16), mat(0x5b21b6, 0.45));
    tblBase.position.y = 0.35;
    g.add(tblBase);

    // Hidden glowing treasure star + mission prop
    const prize = new THREE.Group();
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), mat(0xffd447, 0.15, 0.85, 0x553300));
    star.position.y = 0.26;
    prize.add(star);
    if (propType) {
      const mini = P.createProp(propType);
      mini.scale.setScalar(0.55);
      mini.position.y = 0.02;
      prize.add(mini);
    }
    prize.position.set(0, 0.84, 0);
    g.add(prize);

    // 3 Oversized Glossy Magic Cups (Red, Blue, Gold)
    const cupColors = [0xef476f, 0x3d7eff, 0xffbe0b];
    const cups = [];
    const slotX = [-0.88, 0.0, 0.88];
    slotX.forEach((sx, idx) => {
      const cg = new THREE.Group();
      cg.position.set(sx, 0.84, 0);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.62, 18), mat(cupColors[idx], 0.25, 0.15));
      cup.position.y = 0.31;
      cup.castShadow = true;
      cg.add(cup);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), mat(0xffffff, 0.2));
      knob.position.y = 0.65;
      cg.add(knob);
      cg.userData = { slotIdx: idx, startX: sx, targetX: sx };
      g.add(cg);
      cups.push(cg);
    });

    g.userData = { cups, prize, star, slotX, prizeCupIdx: 1 };
    return g;
  };

  // 11. 3D Patience Breathing Lotus Orb + Traffic Signal + Launchable Mini-Rocket
  P.createPatienceLotusStation = function (isRooftop) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.16, 24), mat(0x1e293b, 0.5));
    pad.position.y = 0.08;
    pad.castShadow = true;
    g.add(pad);

    // Central Luminous Breathing Orb (expands smoothly on Inhale, contracts on Exhale)
    const orbMat = new THREE.MeshStandardMaterial({
      color: 0x4ecdc4, transparent: true, opacity: 0.72, roughness: 0.12, emissive: 0x0f766e,
    });
    const breathOrb = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 18), orbMat);
    breathOrb.position.set(0, 1.25, 0);
    g.add(breathOrb);

    // 2 Counter-Rotating Golden Energy Charge Rings
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.045, 8, 28), mat(0xffd447, 0.2, 0.8, 0x332200));
    ring1.position.set(0, 1.25, 0);
    g.add(ring1);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.035, 8, 28), mat(0x38f2ff, 0.2, 0.7, 0x003344));
    ring2.position.set(0, 1.25, 0);
    ring2.rotation.x = Math.PI / 2.5;
    g.add(ring2);

    // Cycling 3D Traffic Signal (Red -> Yellow -> Green!)
    const sigBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.26), mat(0x1e293b, 0.4));
    sigBox.position.set(-1.12, 0.72, -0.2);
    g.add(sigBox);
    const sigLights = [0xef476f, 0xffd447, 0x06d6a0].map((hex, i) => {
      const m = new THREE.MeshStandardMaterial({ color: hex, emissive: i === 0 ? hex : 0x000000, roughness: 0.2 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), m);
      bulb.position.set(-1.12, 0.98 - i * 0.26, -0.05);
      g.add(bulb);
      return { mesh: bulb, hex };
    });

    // Launchable 3D Mini Rocket on the right side!
    const miniRocket = P.createProp("rocket");
    miniRocket.position.set(1.12, 0.16, -0.15);
    miniRocket.scale.setScalar(isRooftop ? 1.25 : 0.95);
    g.add(miniRocket);

    g.userData = { breathOrb, orbMat, ring1, ring2, sigLights, miniRocket, baseRocketY: 0.16 };
    return g;
  };

  global.Props3D = P;
})(window);
