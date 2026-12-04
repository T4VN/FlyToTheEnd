/**
 * FLY TO THE END - 6 Procedural 3D Aircraft Models (Three.js)
 * Ported directly from FlyToTheEnd-Modern/src/plane-models.ts & src/skins.ts
 * for live 3D previews and 360° interactive inspection on the landing page.
 */
(function () {
  'use strict';

  if (typeof THREE === 'undefined') return;

  const FIXED = {
    brown: 0x59332e,
    dark: 0x23190f,
    skin: 0xf5986e,
    hair: 0x1f140c,
    glass: 0x9fd8ef,
    metal: 0x64748b,
    gold: 0xfacc15,
  };

  const PLANE_MODELS = [
    {
      id: 'vietnam_gold',
      model: 'red_star',
      nameVi: 'Đỏ – Sao Vàng',
      typeVi: 'Cánh đơn sao vàng',
      unlockVi: 'Mặc định • Miễn phí',
      handlingVi: 'Cân bằng (0.016)',
      bodyColor: 0xdc2626,
      accentColor: 0xfacc15,
      wingColor: 0xb91c1c,
    },
    {
      id: 'classic_teal',
      model: 'classic',
      nameVi: 'Cánh Quạt Cổ Điển',
      typeVi: 'Cánh quạt cổ điển',
      unlockVi: 'Mặc định • Miễn phí',
      handlingVi: 'Cân bằng (0.016)',
      bodyColor: 0x68c3c0,
      accentColor: 0xd8d0d1,
      wingColor: 0x68c3c0,
    },
    {
      id: 'halong_emerald',
      model: 'seaplane',
      nameVi: 'Thủy Phi Cơ Hạ Long',
      typeVi: 'Thủy phi cơ có phao',
      unlockVi: '2.000m hoặc 150 xu',
      handlingVi: 'Đầm & êm (0.013)',
      bodyColor: 0x0d9488,
      accentColor: 0xfef3c7,
      wingColor: 0x14b8a6,
    },
    {
      id: 'silver_cloud',
      model: 'biplane',
      nameVi: 'Hai Tầng Cánh Mây Bạc',
      typeVi: 'Hai tầng cánh',
      unlockVi: '4.000m hoặc 300 xu',
      handlingVi: 'Ổn định (0.014)',
      bodyColor: 0x94a3b8,
      accentColor: 0x38bdf8,
      wingColor: 0xe2e8f0,
    },
    {
      id: 'phuquoc_sunset',
      model: 'helicopter',
      nameVi: 'Trực Thăng Phú Quốc',
      typeVi: 'Trực thăng du lịch',
      unlockVi: '6.000m hoặc 450 xu',
      handlingVi: 'Linh hoạt (0.019)',
      bodyColor: 0xf97316,
      accentColor: 0xfde047,
      wingColor: 0xec4899,
    },
    {
      id: 'stealth_obsidian',
      model: 'jet',
      nameVi: 'Phản Lực Bóng Đêm',
      typeVi: 'Phản lực cánh tam giác',
      unlockVi: '10.000m hoặc 700 xu',
      handlingVi: 'Siêu nhạy (0.022)',
      bodyColor: 0x1e293b,
      accentColor: 0x22d3ee,
      wingColor: 0x334155,
    },
  ];

  const NOSE_ROT = [0, 0, -Math.PI / 2];
  const TAIL_ROT = [0, 0, Math.PI / 2];

  function makeMat(color, emissiveHex, emissiveIntensity) {
    const opts = { color: color, flatShading: true };
    if (emissiveHex) {
      opts.emissive = emissiveHex;
      opts.emissiveIntensity = emissiveIntensity || 0.7;
    }
    return new THREE.MeshLambertMaterial(opts);
  }

  function taperedBox(w, h, d, top, bottom, side, xSegs) {
    const g = new THREE.BoxGeometry(w, h, d, xSegs || 1, 1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) >= 0) continue;
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      if (py > 0) pos.setY(i, py - top);
      if (py < 0) pos.setY(i, py + bottom);
      if (pz > 0) pos.setZ(i, pz - side);
      if (pz < 0) pos.setZ(i, pz + side);
    }
    g.computeVertexNormals();
    return g;
  }

  function noseCone(radius, length, segs) {
    return new THREE.ConeGeometry(radius, length, segs, 1);
  }

  /** Swept trapezoidal tail fin using only BoxGeometry (no Shape/ExtrudeGeometry needed). */
  function sweptFin(baseW, topW, h, depth, sweepBack) {
    const g = new THREE.BoxGeometry(baseW, h, depth, 1, 1, 1);
    const pos = g.attributes.position;
    const halfTop = topW / 2;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0) {
        const px = pos.getX(i);
        pos.setX(i, (px > 0 ? halfTop : -halfTop) - sweepBack);
      }
    }
    g.computeVertexNormals();
    return g;
  }

  /** Swept delta wing in the XZ plane using only BoxGeometry. */
  function deltaWing(length, span, thickness, tipLength) {
    const g = new THREE.BoxGeometry(length, thickness, span, 1, 1, 2);
    const pos = g.attributes.position;
    const rearX = -length / 2;
    const tipFrontX = rearX + tipLength;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      if (px > 0 && Math.abs(pz) > 1) {
        pos.setX(i, tipFrontX);
      }
    }
    g.computeVertexNormals();
    return g;
  }

  /** Five-point 3D star assembled from primitives (works with minimal Three.js bundle). */
  function addStarDecal(addFn, r, depth, opts) {
    const at = opts.at || [0, 0, 0];
    const rot = opts.rot || [0, 0, 0];
    const starGroup = new THREE.Object3D();
    starGroup.position.set(at[0], at[1], at[2]);
    starGroup.rotation.set(rot[0], rot[1], rot[2]);
    const mat = addFn.getAccentMat();
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.44, r * 0.44, depth, 5), mat);
    hub.rotation.x = Math.PI / 2;
    starGroup.add(hub);
    const spikeGeom = new THREE.ConeGeometry(r * 0.34, r * 0.95, 4);
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / 5;
      const spike = new THREE.Mesh(spikeGeom, mat);
      spike.position.set(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, 0);
      spike.rotation.z = a - Math.PI / 2;
      spike.scale.set(1, 1, Math.max(0.15, depth / (r * 0.65)));
      starGroup.add(spike);
    }
    addFn.root.add(starGroup);
  }

  function createBuilder(skin, accentEmissive) {
    const root = new THREE.Object3D();
    const spinner = new THREE.Object3D();
    const mats = {
      body: makeMat(skin.bodyColor),
      accent: accentEmissive ? makeMat(skin.accentColor, skin.accentColor, 0.7) : makeMat(skin.accentColor),
      wing: makeMat(skin.wingColor),
    };
    const fixedMats = Object.create(null);

    function getFixedMat(color) {
      const key = color || FIXED.dark;
      if (!fixedMats[key]) fixedMats[key] = makeMat(key);
      return fixedMats[key];
    }

    function add(group, geom, o) {
      const opts = o || {};
      const mat = group === 'fixed' || group === 'spin' ? getFixedMat(opts.color) : mats[group];
      const mesh = new THREE.Mesh(geom, mat);
      if (opts.at) mesh.position.set(opts.at[0], opts.at[1], opts.at[2]);
      if (opts.rot) mesh.rotation.set(opts.rot[0], opts.rot[1], opts.rot[2]);
      if (opts.scale) mesh.scale.set(opts.scale[0], opts.scale[1], opts.scale[2]);
      if (group === 'spin') spinner.add(mesh);
      else root.add(mesh);
      return mesh;
    }

    function addPilotHead(at) {
      const x = at[0], y = at[1], z = at[2];
      add('fixed', new THREE.BoxGeometry(10, 10, 10), { at: [x, y, z], color: FIXED.skin });
      add('fixed', new THREE.BoxGeometry(12, 4, 12), { at: [x - 2, y + 6, z], color: FIXED.hair });
      add('fixed', new THREE.BoxGeometry(2, 8, 10), { at: [x - 6, y + 1, z], color: FIXED.hair });
      add('fixed', new THREE.BoxGeometry(3, 4, 11), { at: [x + 5, y + 1, z], color: FIXED.brown });
    }

    function addPropeller(bladeLen, bladeW, hubR, hubLen, blades) {
      add('spin', noseCone(hubR, hubLen, 10), { at: [hubLen / 2, 0, 0], rot: NOSE_ROT, color: FIXED.brown });
      for (let i = 0; i < blades; i++) {
        const blade = new THREE.BoxGeometry(1.5, bladeLen, bladeW);
        blade.translate(0, blades === 2 ? 0 : bladeLen / 2, 0);
        const a = blades === 2 ? (i * Math.PI) / 2 : (i * 2 * Math.PI) / blades;
        add('spin', blade, { at: [hubLen * 0.4, 0, 0], rot: [a, 0, 0], color: FIXED.dark });
      }
    }

    function finish(spinnerAt, spinAxis) {
      if (spinnerAt && spinner.children.length > 0) {
        spinner.position.set(spinnerAt[0], spinnerAt[1], spinnerAt[2]);
        root.add(spinner);
        root.userData._anim = { spinner: spinner, spinAxis: spinAxis || 'x' };
      } else {
        root.userData._anim = { spinner: null, spinAxis: 'x' };
      }
      return root;
    }

    return {
      root: root,
      getAccentMat: function () { return mats.accent; },
      add: add,
      addPilotHead: addPilotHead,
      addPropeller: addPropeller,
      finish: finish,
    };
  }

  function buildClassic(skin) {
    const b = createBuilder(skin, false);
    b.add('body', taperedBox(80, 50, 50, 10, 30, 20));
    [25, -25].forEach(function (z) { b.add('body', new THREE.BoxGeometry(30, 15, 10), { at: [25, -20, z] }); });
    b.add('accent', noseCone(20, 50, 16), { at: [50, 0, 0], rot: NOSE_ROT });
    b.add('wing', new THREE.BoxGeometry(5, 20, 30), { at: [-40, 20, 0] });
    b.add('wing', new THREE.BoxGeometry(30, 5, 120), { at: [0, 15, 0] });
    b.add('fixed', new THREE.BoxGeometry(3, 15, 20), { at: [5, 27, 0], color: FIXED.glass });
    [25, -25].forEach(function (z) { b.add('fixed', new THREE.BoxGeometry(24, 24, 4), { at: [25, -28, z], color: FIXED.dark }); });
    b.add('fixed', new THREE.BoxGeometry(15, 15, 15), { at: [-8, 15, 0], color: FIXED.brown });
    b.addPilotHead([-10, 27, 0]);
    b.add('spin', taperedBox(20, 10, 10, 5, 5, 5), { color: FIXED.brown });
    [0, Math.PI / 2].forEach(function (a) { b.add('spin', new THREE.BoxGeometry(1, 80, 10), { at: [8, 0, 0], rot: [a, 0, 0], color: FIXED.dark }); });
    return b.finish([60, 0, 0], 'x');
  }

  function buildRedStar(skin) {
    const b = createBuilder(skin, false);
    b.add('body', taperedBox(96, 40, 40, 6, 22, 14, 2));
    b.add('body', sweptFin(22, 10, 30, 4, 8), { at: [-41, 29, 0] });
    b.add('accent', new THREE.CylinderGeometry(16, 20, 16, 16), { at: [56, 0, 0], rot: NOSE_ROT });
    [20.8, -20.8].forEach(function (z) { addStarDecal(b, 11, 1.5, { at: [22, 1, z] }); });
    [2.6, -2.6].forEach(function (z) { addStarDecal(b, 6, 1.2, { at: [-46, 34, z] }); });
    [44, -44].forEach(function (z) { addStarDecal(b, 11, 1.2, { at: [8, -4.9, z], rot: [-Math.PI / 2, 0, 0] }); });
    b.add('wing', new THREE.BoxGeometry(36, 5, 132), { at: [6, -8, 0] });
    b.add('wing', new THREE.BoxGeometry(18, 4, 52), { at: [-44, 4, 0] });
    b.add('fixed', new THREE.SphereGeometry(14, 10, 6), { at: [4, 20, 0], scale: [1.5, 0.8, 0.85], color: FIXED.glass });
    [17, -17].forEach(function (z) { b.add('fixed', new THREE.BoxGeometry(14, 3, 3), { at: [40, -12, z], color: FIXED.metal }); });
    b.add('spin', noseCone(10, 18, 12), { at: [9, 0, 0], rot: NOSE_ROT, color: FIXED.gold });
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.BoxGeometry(2, 36, 7);
      blade.translate(0, 18, 0);
      b.add('spin', blade, { at: [4, 0, 0], rot: [(i * 2 * Math.PI) / 3, 0, 0], color: FIXED.dark });
    }
    return b.finish([66, 0, 0], 'x');
  }

  function buildSeaplane(skin) {
    const b = createBuilder(skin, false);
    b.add('body', taperedBox(84, 44, 36, 4, 24, 10, 2), { at: [0, 4, 0] });
    b.add('body', new THREE.BoxGeometry(22, 28, 4), { at: [-38, 28, 0] });
    b.add('accent', new THREE.CylinderGeometry(16, 18, 14, 14), { at: [48, 4, 0], rot: NOSE_ROT });
    [26, -26].forEach(function (z) {
      b.add('accent', new THREE.BoxGeometry(80, 10, 12), { at: [0, -44, z] });
      b.add('accent', noseCone(7, 14, 8), { at: [47, -44, z], rot: NOSE_ROT });
    });
    b.add('wing', new THREE.BoxGeometry(32, 5, 140), { at: [2, 30, 0] });
    b.add('wing', new THREE.BoxGeometry(14, 4, 46), { at: [-40, 12, 0] });
    [22, -22].forEach(function (z) {
      [16, -14].forEach(function (x) { b.add('fixed', new THREE.BoxGeometry(3, 26, 3), { at: [x, -29, z], color: FIXED.dark }); });
    });
    [34, -34].forEach(function (z) { b.add('fixed', new THREE.BoxGeometry(3, 42, 3), { at: [6, 14, z], rot: [z > 0 ? 0.85 : -0.85, 0, 0], color: FIXED.dark }); });
    [18.4, -18.4].forEach(function (z) { b.add('fixed', new THREE.BoxGeometry(24, 10, 1), { at: [10, 14, z], color: FIXED.glass }); });
    b.add('fixed', new THREE.BoxGeometry(2, 12, 26), { at: [26, 18, 0], color: FIXED.glass });
    b.addPropeller(76, 8, 8, 14, 2);
    return b.finish([56, 4, 0], 'x');
  }

  function buildBiplane(skin) {
    const b = createBuilder(skin, false);
    b.add('body', taperedBox(78, 38, 34, 4, 20, 12, 2));
    b.add('body', new THREE.BoxGeometry(20, 26, 4), { at: [-36, 22, 0] });
    b.add('accent', new THREE.CylinderGeometry(17, 19, 14, 16), { at: [44, 0, 0], rot: NOSE_ROT });
    b.add('accent', new THREE.BoxGeometry(8, 40, 36), { at: [12, 0, 0] });
    b.add('wing', new THREE.BoxGeometry(30, 4, 124), { at: [6, 34, 0] });
    b.add('wing', new THREE.BoxGeometry(28, 4, 116), { at: [2, -14, 0] });
    b.add('wing', new THREE.BoxGeometry(14, 3, 44), { at: [-38, 8, 0] });
    [46, -46].forEach(function (z) {
      [14, -2].forEach(function (x) { b.add('fixed', new THREE.BoxGeometry(2.5, 46, 2.5), { at: [x, 10, z], color: FIXED.dark }); });
    });
    [9, -9].forEach(function (z) { b.add('fixed', new THREE.BoxGeometry(2, 16, 2), { at: [10, 26, z], color: FIXED.dark }); });
    [16, -16].forEach(function (z) {
      b.add('fixed', new THREE.BoxGeometry(2, 18, 2), { at: [14, -24, z], color: FIXED.dark });
      b.add('fixed', new THREE.CylinderGeometry(10, 10, 4, 12), { at: [14, -34, z], rot: [Math.PI / 2, 0, 0], color: FIXED.dark });
    });
    b.addPilotHead([-6, 22, 0]);
    b.addPropeller(72, 8, 7, 12, 2);
    return b.finish([52, 0, 0], 'x');
  }

  function buildHelicopter(skin) {
    const b = createBuilder(skin, false);
    b.add('body', new THREE.SphereGeometry(26, 12, 8), { at: [8, 0, 0], scale: [1.25, 0.95, 0.85] });
    b.add('body', new THREE.CylinderGeometry(4, 9, 60, 8), { at: [-50, 6, 0], rot: TAIL_ROT });
    b.add('accent', new THREE.BoxGeometry(16, 24, 3), { at: [-76, 16, 0] });
    b.add('accent', new THREE.BoxGeometry(30, 10, 20), { at: [-4, 24, 0] });
    b.add('wing', new THREE.BoxGeometry(10, 3, 30), { at: [-68, 6, 0] });
    [20.5, -20.5].forEach(function (z) { b.add('wing', new THREE.BoxGeometry(30, 6, 1), { at: [6, -8, z] }); });
    b.add('fixed', new THREE.SphereGeometry(16, 10, 6), { at: [24, 6, 0], scale: [1, 0.8, 0.9], color: FIXED.glass });
    [18, -18].forEach(function (z) {
      b.add('fixed', new THREE.BoxGeometry(70, 3, 3), { at: [6, -38, z], color: FIXED.dark });
      [22, -8].forEach(function (x) { b.add('fixed', new THREE.BoxGeometry(2, 14, 2), { at: [x, -30, z * 0.9], color: FIXED.dark }); });
    });
    b.add('fixed', new THREE.CylinderGeometry(3, 3, 12, 6), { at: [0, 33, 0], color: FIXED.metal });
    b.add('fixed', new THREE.BoxGeometry(2, 22, 4), { at: [-80, 10, 4], color: FIXED.dark });
    b.add('spin', new THREE.CylinderGeometry(5, 5, 4, 8), { color: FIXED.metal });
    b.add('spin', new THREE.BoxGeometry(124, 1.5, 8), { color: FIXED.dark });
    b.add('spin', new THREE.BoxGeometry(8, 1.5, 124), { color: FIXED.dark });
    return b.finish([0, 40, 0], 'y');
  }

  function buildJet(skin) {
    const b = createBuilder(skin, true);
    b.add('body', taperedBox(90, 24, 22, 4, 4, 4, 2), { at: [-5, 0, 0] });
    b.add('body', noseCone(16, 40, 4), { at: [60, 0, 0], rot: [Math.PI / 4, 0, -Math.PI / 2] });
    b.add('accent', new THREE.CylinderGeometry(9, 11, 10, 12), { at: [-55, 0, 0], rot: TAIL_ROT });
    [11.2, -11.2].forEach(function (z) { b.add('accent', new THREE.BoxGeometry(22, 4, 1), { at: [12, 3, z] }); });
    b.add('wing', deltaWing(68, 112, 3, 10), { at: [-14, -4, 0] });
    b.add('wing', sweptFin(30, 10, 34, 3, 12), { at: [-33, 27, 0] });
    b.add('wing', new THREE.BoxGeometry(14, 2, 36), { at: [-44, 0, 0] });
    b.add('fixed', new THREE.SphereGeometry(10, 10, 6), { at: [22, 11, 0], scale: [2.2, 0.9, 0.9], color: FIXED.glass });
    [13, -13].forEach(function (z) { b.add('fixed', new THREE.BoxGeometry(18, 10, 6), { at: [8, -4, z], color: FIXED.dark }); });
    return b.finish(null, 'x');
  }

  const BUILDERS = {
    red_star: buildRedStar,
    classic: buildClassic,
    seaplane: buildSeaplane,
    biplane: buildBiplane,
    helicopter: buildHelicopter,
    jet: buildJet,
  };

  function buildById(id) {
    const skin = PLANE_MODELS.find(function (p) { return p.id === id; });
    if (!skin || !BUILDERS[skin.model]) return null;
    return BUILDERS[skin.model](skin);
  }

  function animatePlane(mesh, time) {
    if (!mesh) return;
    const anim = mesh.userData && mesh.userData._anim;
    if (!anim) return;
    const t = typeof time === 'number' ? time : performance.now();
    if (anim.spinner) {
      if (anim.spinAxis === 'y') {
        anim.spinner.rotation.y = t * 0.018;
      } else {
        anim.spinner.rotation.x = t * 0.022;
      }
    }
  }

  window.GamePlanesCatalog = {
    list: PLANE_MODELS,
    buildById: buildById,
    animate: animatePlane,
  };
})();
