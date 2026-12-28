/* ============================================================================
   LAB-12 // KHÍ LÍ TƯỞNG — FILE 2: labs-part1.js
   Phòng thí nghiệm 01 → 05 (Hô hấp, Bong bóng đáy biển, Lốp xe, Khinh khí cầu, Bóng bàn)
   Đặt cùng thư mục với index.html
   ============================================================================ */
(function () {
  'use strict';

  window.IDEAL_GAS_LABS = window.IDEAL_GAS_LABS || {};
  const LABS = window.IDEAL_GAS_LABS;
  const R_GAS = 8.314;

  // ==========================================================================
  // LAB 01: HÔ HẤP CỦA CON NGƯỜI (ĐỊNH LUẬT BOYLE — ĐẲNG NHIỆT)
  // ==========================================================================
  LABS.boyle_lungs = {
    id: 'boyle_lungs',
    number: '01',
    shortTitle: 'Hô hấp của con người',
    title: 'Cơ chế Hô hấp của Phổi người',
    law: 'Định luật Boyle (Đẳng nhiệt)',
    lawTag: 'p · V = hằng số',
    formula: 'p₁ · V₁ = p₂ · V₂   (T = 37°C = 310.15 K)',
    bg: 0x0c1118,
    fogColor: 0x0c1118,
    fogDensity: 0.022,
    camera: { theta: 0.22, phi: 1.38, radius: 7.4, target: [0, 0.15, 0] },
    summary:
      'Khi hít vào, cơ hoành hạ xuống làm thể tích lồng ngực tăng lên, áp suất khí trong phổi giảm thấp hơn áp suất khí quyển (101.3 kPa) nên không khí tự tràn vào. Khi thở ra thì ngược lại.',
    deepPhysics:
      'Ở nhiệt độ cơ thể không đổi (T = 310.15 K), theo định luật Boyle, thể tích khoang phổi tăng sẽ làm áp suất phế nang giảm tỉ lệ nghịch. Độ chênh áp suất Δp = p_phổi − p_kq dù chỉ khoảng ±0.3 đến ±2.0 kPa đã đủ tạo dòng khí lưu thông liên tục qua khí quản. Bật chế độ "Đóng thanh quản (Nín thở)" để thấy rõ đường cong đẳng nhiệt p·V = const kín hoàn toàn.',
    controls: [
      { id: 'diaphragm', label: 'Độ hạ cơ hoành (Hít vào)', min: 0, max: 100, step: 1, default: 25, unit: '%', decimals: 0 },
      { id: 'autoBreathe', label: 'Nhịp thở tự động', kind: 'toggle', default: true },
      { id: 'holdBreath', label: 'Đóng thanh quản (Hệ kín p·V)', kind: 'toggle', default: false }
    ],
    actions: [
      { id: 'inhale', label: 'Hít sâu tối đa' },
      { id: 'exhale', label: 'Thở ra hết sức', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Đẳng nhiệt (p – V)',
      xLabel: 'V (lít)',
      yLabel: 'p (kPa)',
      xMin: 2.0,
      xMax: 3.4,
      yMin: 70,
      yMax: 135,
      curve(params) {
        const pts = [];
        const PV = 101.325 * 2.55; // Baseline neutral lung PV
        for (let i = 0; i <= 40; i++) {
          const v = 2.1 + (i / 40) * 1.2;
          pts.push({ x: v, y: params.holdBreath ? PV / v : 101.325 });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.V_L, y: tel.P_kPa };
      }
    },
    challenge: {
      prompt: 'Tắt "Nhịp thở tự động", bật "Đóng thanh quản" rồi hạ cơ hoành xuống trên 85% để giảm áp suất phổi xuống dưới 86 kPa.',
      hint: 'Khi thanh quản đóng (hệ kín), tăng V lên > 3.0 L sẽ kéo p tụt mạnh theo p₁V₁ = p₂V₂.',
      check(params, tel) {
        const closed = params.holdBreath && !params.autoBreathe;
        const dropProg = window.LabKit.clamp((101.3 - tel.P_kPa) / (101.3 - 86.0), 0, 1);
        const passed = closed && tel.P_kPa <= 86.0;
        return {
          progress: closed ? dropProg : dropProg * 0.35,
          passed,
          statusText: passed ? 'Đạt trạng thái áp suất âm sâu!' : `p hiện tại: ${tel.P_kPa.toFixed(1)} kPa (cần ≤ 86 kPa)`
        };
      }
    },

    compute(params, dt, state) {
      const T_K = 310.15; // 37°C
      if (state.phase === undefined) {
        state.phase = 0;
        state.effDiaph = params.diaphragm / 100;
        state.prevV = 2.55;
        state.flowRate = 0;
      }

      let targetD = params.diaphragm / 100;
      if (params.autoBreathe) {
        state.phase += dt * 1.55;
        targetD = 0.5 - 0.5 * Math.cos(state.phase);
      }

      const k = 1 - Math.exp(-7.5 * dt);
      state.effDiaph = window.LabKit.lerp(state.effDiaph, targetD, k);

      // Lung volume from 2.20 L (exhaled) to 3.20 L (deep inhale)
      const V_L = 2.20 + state.effDiaph * 1.00;
      const dVdt = (V_L - state.prevV) / Math.max(dt, 0.005);
      state.prevV = V_L;

      let P_kPa;
      let flow = 0;
      if (params.holdBreath) {
        // Pure closed-system Boyle's law anchored at V_neutral = 2.55 L
        P_kPa = (101.325 * 2.55) / V_L;
        flow = 0;
      } else {
        // Open airway: alveolar pressure drops below atm during inhale, rises above during exhale
        const deltaP = -dVdt * 3.8;
        P_kPa = 101.325 + window.LabKit.clamp(deltaP, -6.5, 6.5);
        flow = dVdt; // positive = inhaling, negative = exhaling
      }
      state.flowRate = window.LabKit.lerp(state.flowRate, flow, 1 - Math.exp(-8 * dt));

      const dP = P_kPa - 101.325;
      let status = 'NORMAL';
      let statusLabel = 'HÔ HẤP CÂN BẰNG';
      let callout = 'Áp suất phổi đang cân bằng với áp suất khí quyển bên ngoài (101.3 kPa).';

      if (params.holdBreath) {
        if (dP < -10) {
          status = 'WARNING';
          statusLabel = 'ÁP SUẤT ÂM MẠNH (HỆ KÍN)';
          callout = `Thanh quản đóng kín: thể tích lồng ngực mở rộng lên ${V_L.toFixed(2)} L làm áp suất tụt còn ${P_kPa.toFixed(1)} kPa theo đúng định luật Boyle.`;
        } else if (dP > 10) {
          status = 'WARNING';
          statusLabel = 'ÁP SUẤT NÉN CAO (HỆ KÍN)';
          callout = `Thanh quản đóng kín: cơ hoành đẩy lên ép thể tích còn ${V_L.toFixed(2)} L, áp suất tăng lên ${P_kPa.toFixed(1)} kPa.`;
        } else {
          callout = 'Đang bật chế độ hệ kín (nín thở): thay đổi thanh trượt cơ hoành để quan sát p · V = hằng số.';
        }
      } else if (dP < -0.22) {
        statusLabel = 'ĐANG HÍT VÀO (p_phổi < p_kq)';
        callout = `Cơ hoành hạ xuống → V tăng (${V_L.toFixed(2)} L) → áp suất phế nang giảm còn ${P_kPa.toFixed(2)} kPa < 101.3 kPa → không khí tràn vào phổi.`;
      } else if (dP > 0.22) {
        statusLabel = 'ĐANG THỞ RA (p_phổi > p_kq)';
        callout = `Cơ hoành nâng lên → V giảm (${V_L.toFixed(2)} L) → áp suất phế nang tăng lên ${P_kPa.toFixed(2)} kPa > 101.3 kPa → đẩy không khí ra ngoài.`;
      }

      return {
        P_kPa,
        V_L,
        T_K,
        effDiaph: state.effDiaph,
        flowRate: state.flowRate,
        dP,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Độ chênh Δp', value: (dP >= 0 ? '+' : '') + dP.toFixed(2), unit: 'kPa' },
          { label: 'Lưu lượng khí', value: (state.flowRate * 60).toFixed(1), unit: 'L/phút' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // Precision studio laboratory pedestal
      const basePedestal = new THREE.Mesh(
        Kit.geo.roundedCylinder(2.55, 0.34, 0.08, 56),
        Kit.materials.brushedSteel(0x2d3440)
      );
      basePedestal.position.y = -2.25;
      basePedestal.receiveShadow = true;
      group.add(basePedestal);

      const brassRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.38, 0.032, 14, 64),
        new THREE.MeshStandardMaterial({ color: 0xc99c57, metalness: 0.88, roughness: 0.25 })
      );
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = -2.07;
      group.add(brassRing);

      // Transparent borosilicate thoracic bell-jar (medical physics chamber)
      const chamberGeo = Kit.geo.lathe([
        [2.25, -2.05], [2.28, -1.95], [2.26, 1.55], [2.05, 2.05],
        [1.55, 2.38], [0.55, 2.52], [0.52, 2.75], [0.62, 2.78]
      ], 56);
      const chamberMat = Kit.materials.glass(0xdbefff, 0.16);
      const chamber = new THREE.Mesh(chamberGeo, chamberMat);
      group.add(chamber);

      // Top sealing collar
      const topCollar = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.66, 0.24, 0.04, 36),
        Kit.materials.brushedSteel(0xb9c3d0)
      );
      topCollar.position.y = 2.68;
      group.add(topCollar);

      // Anatomical Spine & Curved Ribcage (TubeGeometry — organic, sleek)
      const boneMat = new THREE.MeshStandardMaterial({
        color: 0xe6dfd0,
        roughness: 0.48,
        metalness: 0.06,
        transparent: true,
        opacity: 0.72
      });
      const spineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 2.1, -1.05),
        new THREE.Vector3(0, 1.0, -1.18),
        new THREE.Vector3(0, -0.3, -1.12),
        new THREE.Vector3(0, -1.4, -0.95)
      ]);
      const spine = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 24, 0.11, 14, false), boneMat);
      group.add(spine);

      const ribsGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const y = 1.48 - i * 0.42;
        const w = 1.38 + Math.sin((i / 5) * Math.PI) * 0.36;
        const dFront = 0.72 + Math.sin((i / 5) * Math.PI) * 0.22;
        [-1, 1].forEach(side => {
          const pts = [
            new THREE.Vector3(side * 0.1, y + 0.08, -1.08),
            new THREE.Vector3(side * (w * 0.75), y + 0.02, -0.78),
            new THREE.Vector3(side * w, y - 0.12, -0.05),
            new THREE.Vector3(side * (w * 0.78), y - 0.22, dFront * 0.72),
            new THREE.Vector3(side * 0.22, y - 0.24, dFront)
          ];
          const ribMesh = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.036, 10, false),
            boneMat
          );
          ribsGroup.add(ribMesh);
        });
      }
      group.add(ribsGroup);

      // Trachea & Bronchi with cartilaginous rings
      const airwayMat = new THREE.MeshPhysicalMaterial({
        color: 0xd9b8b4,
        roughness: 0.36,
        metalness: 0.05,
        clearcoat: 0.45,
        transparent: true,
        opacity: 0.85
      });
      const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 1.55, 24), airwayMat);
      trachea.position.set(0, 2.08, -0.08);
      group.add(trachea);

      // Cartilage rings
      for (let i = 0; i < 7; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 10, 28), boneMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 2.52 - i * 0.18, -0.08);
        group.add(ring);
      }

      // Left & right main bronchi
      [-1, 1].forEach(side => {
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 1.38, -0.08),
          new THREE.Vector3(side * 0.42, 1.12, -0.06),
          new THREE.Vector3(side * 0.78, 0.78, 0.0)
        ]);
        const bronchus = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 16, 0.12, 14, false), airwayMat);
        group.add(bronchus);
      });

      // Sculpted organic Lung Lobes (asymmetric anatomical shape via vertex sculpting)
      function createLungMesh(side) {
        const geo = new THREE.SphereGeometry(0.86, 40, 32);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let x = pos.getX(i);
          let y = pos.getY(i);
          let z = pos.getZ(i);
          // Elongate vertically, taper at top apex
          const ny = y / 0.86; // -1 to 1
          const topTaper = 1.0 - Math.max(0, ny) * 0.36;
          x *= 0.78 * topTaper;
          z *= 0.86 * topTaper;
          y *= 1.36;
          // Flatten medial (inner) wall facing heart
          if (x * side < 0) {
            x *= 0.56;
          }
          // Cardiac notch on left lung (side === 1 in viewer frame)
          if (side === 1 && y < 0.05 && x < 0.1) {
            x += 0.18 * (1 - Math.abs(y) / 1.2);
          }
          // Concave base resting over curved diaphragm
          if (y < -0.68) {
            const rBase = Math.hypot(x, z);
            y += Math.max(0, 0.35 - rBase * 0.35);
          }
          pos.setXYZ(i, x, y, z);
        }
        geo.computeVertexNormals();
        return geo;
      }

      const lungMat = new THREE.MeshPhysicalMaterial({
        color: 0xd96b78,
        emissive: 0x3b1019,
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.75,
        clearcoatRoughness: 0.18,
        transparent: true,
        opacity: 0.86
      });

      const leftLung = new THREE.Mesh(createLungMesh(-1), lungMat);
      leftLung.position.set(-0.76, 0.35, 0.02);
      leftLung.castShadow = true;

      const rightLung = new THREE.Mesh(createLungMesh(1), lungMat);
      rightLung.position.set(0.76, 0.35, 0.02);
      rightLung.castShadow = true;
      group.add(leftLung, rightLung);

      // Dome-shaped muscular Diaphragm (dynamic vertex mesh)
      const diaphGeo = new THREE.CylinderGeometry(2.12, 2.18, 0.16, 48, 8, false);
      const diaphBaseY = new Float32Array(diaphGeo.attributes.position.count);
      for (let i = 0; i < diaphBaseY.length; i++) {
        diaphBaseY[i] = diaphGeo.attributes.position.getY(i);
      }
      const diaphMat = new THREE.MeshPhysicalMaterial({
        color: 0xb63d48,
        roughness: 0.45,
        metalness: 0.05,
        clearcoat: 0.3
      });
      const diaphragmMesh = new THREE.Mesh(diaphGeo, diaphMat);
      diaphragmMesh.position.y = -1.25;
      group.add(diaphragmMesh);

      // Mechanical linkage rod beneath diaphragm
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.9, 16),
        Kit.materials.chrome(0xdce4ee)
      );
      rod.position.y = -1.75;
      group.add(rod);

      // Glottis / Airway valve cap (closes when holdBreath is active)
      const valveDisk = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.24, 0.07, 0.02, 24),
        new THREE.MeshStandardMaterial({ color: 0xe6492d, metalness: 0.5, roughness: 0.3 })
      );
      valveDisk.position.set(0, 2.84, -0.08);
      group.add(valveDisk);

      // Side precision Manometer column showing ΔP visually
      const manoGroup = new THREE.Group();
      manoGroup.position.set(2.95, -0.35, 0);
      const manoFrame = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.22, 3.1, 0.05, 24),
        Kit.materials.glass(0xcceeff, 0.25)
      );
      manoGroup.add(manoFrame);
      const manoCapBot = new THREE.Mesh(Kit.geo.roundedCylinder(0.28, 0.16, 0.03, 24), Kit.materials.brushedSteel(0x5b6472));
      manoCapBot.position.y = -1.55;
      const manoCapTop = manoCapBot.clone();
      manoCapTop.position.y = 1.55;
      manoGroup.add(manoCapBot, manoCapTop);

      const manoLiquid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 1.5, 20),
        new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0c7c7b, emissiveIntensity: 0.45, roughness: 0.2 })
      );
      manoLiquid.position.y = -0.75;
      manoGroup.add(manoLiquid);
      group.add(manoGroup);

      // Gas molecules inside both lungs
      const cloudLeft = new Kit.GasCloud({
        count: 75,
        moleculeRadius: 0.044,
        shape: 'sphere',
        bounds: { rx: 0.52, ry: 0.92, rz: 0.54 },
        center: [-0.76, 0.35, 0.02]
      });
      const cloudRight = new Kit.GasCloud({
        count: 75,
        moleculeRadius: 0.044,
        shape: 'sphere',
        bounds: { rx: 0.52, ry: 0.92, rz: 0.54 },
        center: [0.76, 0.35, 0.02]
      });
      group.add(cloudLeft.mesh, cloudRight.mesh);

      // Airflow particle stream through trachea
      const airflow = new Kit.ParticleSystem({ count: 90, size: 0.24, opacity: 0.85, additive: true });
      group.add(airflow.points);

      return {
        group,
        onAction(actionId, params) {
          params.autoBreathe = false;
          if (actionId === 'inhale') params.diaphragm = 100;
          if (actionId === 'exhale') params.diaphragm = 0;
        },
        update(params, tel, dt, elapsed, xray) {
          const d = tel.effDiaph; // 0 (exhaled) .. 1 (inhaled)

          // Deform diaphragm: domes high when relaxed (d=0), flattens low when contracted (d=1)
          const pos = diaphGeo.attributes.position;
          const domeHeight = Kit.lerp(0.68, 0.04, d);
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            const rNorm = Math.min(1, Math.hypot(x, z) / 2.15);
            const dome = Math.cos(rNorm * Math.PI * 0.5) * domeHeight;
            pos.setY(i, diaphBaseY[i] + dome);
          }
          pos.needsUpdate = true;
          diaphGeo.computeVertexNormals();
          diaphragmMesh.position.y = Kit.lerp(-1.12, -1.62, d);
          rod.position.y = diaphragmMesh.position.y - 0.38;

          // Expand lungs & ribcage smoothly with volume
          const volScale = Math.cbrt(tel.V_L / 2.55);
          leftLung.scale.set(volScale, volScale * (0.96 + d * 0.1), volScale);
          rightLung.scale.set(volScale, volScale * (0.96 + d * 0.1), volScale);
          leftLung.position.y = 0.42 - d * 0.14;
          rightLung.position.y = 0.42 - d * 0.14;
          ribsGroup.scale.set(0.95 + d * 0.11, 1.0, 0.94 + d * 0.12);

          // X-ray visibility
          lungMat.opacity = xray ? 0.24 : 0.84;
          boneMat.opacity = xray ? 0.22 : 0.72;

          // Glottis closed visual
          valveDisk.visible = !!params.holdBreath;

          // Manometer column responds to ΔP
          const normH = Kit.clamp(0.5 + tel.dP / 34, 0.08, 0.96);
          const colH = normH * 2.85;
          manoLiquid.scale.y = colH / 1.5;
          manoLiquid.position.y = -1.45 + colH * 0.5;
          manoLiquid.material.color.setHex(tel.dP < -0.4 ? 0x38bdf8 : (tel.dP > 0.4 ? 0xf97316 : 0x22d3ee));

          // Update internal gas clouds
          const rx = 0.48 * volScale, ry = 0.88 * volScale, rz = 0.50 * volScale;
          cloudLeft.setBounds({ rx, ry, rz }, [-0.76, leftLung.position.y, 0.02]);
          cloudRight.setBounds({ rx, ry, rz }, [0.76, rightLung.position.y, 0.02]);
          const molCount = params.holdBreath ? 55 : Math.round(45 + d * 30);
          cloudLeft.update(dt, tel.T_K, molCount, xray || true, xray ? 0.95 : 0.32);
          cloudRight.update(dt, tel.T_K, molCount, xray || true, xray ? 0.95 : 0.32);

          // Spawn airflow particles along trachea when breathing
          if (!params.holdBreath && Math.abs(tel.flowRate) > 0.06) {
            const inhaling = tel.flowRate > 0;
            const spawnCount = Math.min(4, Math.ceil(Math.abs(tel.flowRate) * 4));
            for (let s = 0; s < spawnCount; s++) {
              const rxJ = (Math.random() - 0.5) * 0.18;
              const rzJ = (Math.random() - 0.5) * 0.18 - 0.08;
              if (inhaling) {
                airflow.spawn(rxJ, 3.25, rzJ, rxJ * 0.2, -2.8 - Math.random() * 1.0, 0, 0.72, 0.35, 0.88, 1.0);
              } else {
                airflow.spawn(rxJ, 1.32, rzJ, rxJ * 0.3, 2.8 + Math.random() * 1.0, 0, 0.72, 1.0, 0.62, 0.32);
              }
            }
          }
          airflow.step(dt, 0, 0.99);
        }
      };
    }
  };

  // ==========================================================================
  // LAB 02: BONG BÓNG KHÍ NỔI LÊN TỪ ĐÁY HỒ / BIỂN (ĐỊNH LUẬT BOYLE)
  // ==========================================================================
  LABS.boyle_bubbles = {
    id: 'boyle_bubbles',
    number: '02',
    shortTitle: 'Bong bóng khí nổi từ đáy biển',
    title: 'Bong bóng khí nổi từ Đáy biển & Rủi ro Thợ lặn',
    law: 'Định luật Boyle (Đẳng nhiệt)',
    lawTag: 'p = p₀ + ρgh',
    formula: 'p(h) · V(h) = p₀ · V₀   với  p(h) = p₀ + ρ·g·h',
    bg: 0x051824,
    fogColor: 0x051824,
    fogDensity: 0.026,
    camera: { theta: 0.32, phi: 1.42, radius: 9.2, target: [0, 0.15, 0] },
    summary:
      'Bong bóng khí dưới đáy sâu chịu áp suất nước rất lớn nên nhỏ xíu. Càng nổi lên gần mặt nước, áp suất thủy tĩnh giảm làm bong bóng phồng to lên theo định luật Boyle.',
    deepPhysics:
      'Cứ lặn sâu thêm 10 mét nước biển, áp suất thủy tĩnh ρ·g·h tăng thêm khoảng 1 atm (≈ 100.5 kPa). Ở độ sâu 40 m, áp suất đạt ~5 atm nên thể tích bọt khí chỉ bằng 1/5 lúc chạm mặt nước (bán kính tăng gấp ∛5 ≈ 1.71 lần). Vì vậy thợ lặn tuyệt đối không được nín thở khi ngoi lên nhanh: khí trong phổi giãn nở đột ngột có thể gây rách phế nang (chấn thương áp suất phổi).',
    controls: [
      { id: 'depth', label: 'Độ sâu h dưới mặt nước', min: 0, max: 40, step: 0.5, default: 36, unit: 'm', decimals: 1 },
      { id: 'autoRise', label: 'Thả nổi tự động lên mặt biển', kind: 'toggle', default: false },
      { id: 'diverHold', label: 'Mô phỏng phổi thợ lặn (Nín thở)', kind: 'toggle', default: false }
    ],
    actions: [
      { id: 'dropDeep', label: 'Đưa xuống đáy 40 m' },
      { id: 'toSurface', label: 'Ngoi lên mặt nước 0 m', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Đẳng nhiệt (p – V bọt khí)',
      xLabel: 'V (mL)',
      yLabel: 'p (kPa)',
      xMin: 0,
      xMax: 60,
      yMin: 80,
      yMax: 540,
      curve() {
        const pts = [];
        const PV = 101.325 * 50; // V0 = 50 mL at surface
        for (let i = 0; i <= 45; i++) {
          const v = 9.5 + (i / 45) * 44;
          pts.push({ x: v, y: PV / v });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.V_L * 1000, y: tel.P_kPa };
      }
    },
    challenge: {
      prompt: 'Đưa bong bóng từ độ sâu đáy lên vị trí mà thể tích bong bóng tăng lên ít nhất gấp 4 lần so với ở đáy 40 m (V ≥ 40 mL).',
      hint: 'Giảm độ sâu h xuống dưới 2.6 m (hoặc bật "Thả nổi tự động") để áp suất giảm gần về 1 atm.',
      check(params, tel) {
        const vMl = tel.V_L * 1000;
        const prog = window.LabKit.clamp((vMl - 10) / 30, 0, 1);
        const passed = vMl >= 40.0;
        return {
          progress: prog,
          passed,
          statusText: passed ? 'Bong bóng đã giãn nở > 4 lần!' : `V hiện tại: ${vMl.toFixed(1)} mL (cần ≥ 40 mL)`
        };
      }
    },

    compute(params, dt, state) {
      const T_K = 293.15; // 20°C water
      const rho = 1025; // seawater kg/m^3
      const g = 9.81;
      const P0 = 101.325; // kPa

      if (state.simDepth === undefined) {
        state.simDepth = params.depth;
        state.holdStartDepth = params.depth;
        state.prevHold = false;
      }

      if (params.autoRise) {
        state.simDepth -= dt * 5.2;
        if (state.simDepth <= 0) state.simDepth = 40;
      } else {
        state.simDepth = window.LabKit.lerp(state.simDepth, params.depth, 1 - Math.exp(-9 * dt));
      }

      // Track where diver started holding breath
      if (params.diverHold && !state.prevHold) {
        state.holdStartDepth = state.simDepth;
      }
      state.prevHold = params.diverHold;

      const h = window.LabKit.clamp(state.simDepth, 0, 40);
      const P_kPa = P0 + (rho * g * h) / 1000;
      const V0_L = 0.050; // 50 mL at surface
      const V_L = (P0 * V0_L) / P_kPa;
      const radiusRatio = Math.cbrt(V_L / (P0 * V0_L / (P0 + (rho * g * 40) / 1000)));

      // Diver lung overexpansion factor if holding breath while ascending
      const P_start = P0 + (rho * g * state.holdStartDepth) / 1000;
      const lungExpansion = params.diverHold ? P_start / P_kPa : 1.0;

      let status = 'NORMAL';
      let statusLabel = `ĐỘ SÂU ${h.toFixed(1)} m · ${(P_kPa / P0).toFixed(2)} ATM`;
      let callout = `Ở độ sâu ${h.toFixed(1)} m, áp suất nước là ${P_kPa.toFixed(1)} kPa. Thể tích bọt khí bằng ${(V_L * 1000).toFixed(1)} mL (đường kính gấp ${radiusRatio.toFixed(2)}× so với ở đáy 40 m).`;

      if (params.diverHold && lungExpansion > 1.45) {
        status = 'CRITICAL';
        statusLabel = 'NGUY HIỂM: RÁCH PHỔI DO GIÃN NỞ KHÍ!';
        callout = `Thợ lặn nín thở từ ${state.holdStartDepth.toFixed(0)} m lên ${h.toFixed(1)} m khiến khí trong phổi giãn nở gấp ${lungExpansion.toFixed(2)} lần! Phải thở ra liên tục khi ngoi lên.`;
      } else if (params.diverHold && lungExpansion > 1.18) {
        status = 'WARNING';
        statusLabel = 'CẢNH BÁO: ÁP SUẤT PHỔI ĐANG TĂNG CĂNG';
        callout = `Khí trong phổi thợ lặn đã giãn nở gấp ${lungExpansion.toFixed(2)} lần. Tuyệt đối không nín thở khi ngoi lên mặt nước!`;
      }

      return {
        P_kPa,
        V_L,
        T_K,
        depth: h,
        radiusRatio,
        lungExpansion,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Độ sâu h', value: h.toFixed(1), unit: 'm' },
          { label: 'Tỉ lệ V / V_đáy', value: (V_L / 0.01007).toFixed(2), unit: 'lần' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // 1. Sculpted Ocean Floor with animated caustic texture (NO blocky ground)
      const seabedGeo = new THREE.PlaneGeometry(14, 14, 48, 48);
      seabedGeo.rotateX(-Math.PI / 2);
      const sbPos = seabedGeo.attributes.position;
      for (let i = 0; i < sbPos.count; i++) {
        const x = sbPos.getX(i), z = sbPos.getZ(i);
        const h = Math.sin(x * 0.7) * 0.22 + Math.cos(z * 0.65) * 0.2 + Math.sin((x + z) * 1.4) * 0.08;
        sbPos.setY(i, h);
      }
      seabedGeo.computeVertexNormals();
      const causticsTex = Kit.textures.caustics();
      const seabed = new THREE.Mesh(
        seabedGeo,
        new THREE.MeshStandardMaterial({
          map: causticsTex,
          color: 0x7cb8c9,
          roughness: 0.88,
          metalness: 0.04
        })
      );
      seabed.position.y = -3.15;
      seabed.receiveShadow = true;
      group.add(seabed);

      // Organic sea rocks & sculpted coral mounds around the diffuser
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x203744, roughness: 0.9, metalness: 0.05 });
      const rockSpecs = [
        [-2.2, -2.95, -1.4, 0.85, 0.55, 0.72],
        [2.3, -2.92, -1.1, 0.95, 0.62, 0.8],
        [-1.6, -3.0, 1.5, 0.55, 0.35, 0.5],
        [1.9, -2.98, 1.3, 0.65, 0.42, 0.55]
      ];
      rockSpecs.forEach(([x, y, z, sx, sy, sz], idx) => {
        const rGeo = new THREE.IcosahedronGeometry(1, 2);
        const rp = rGeo.attributes.position;
        for (let i = 0; i < rp.count; i++) {
          const vx = rp.getX(i), vy = rp.getY(i), vz = rp.getZ(i);
          const n = 1 + 0.16 * Math.sin(vx * 3.1 + idx) * Math.cos(vy * 2.7) * Math.sin(vz * 3.4);
          rp.setXYZ(i, vx * sx * n, vy * sy * n, vz * sz * n);
        }
        rGeo.computeVertexNormals();
        const rock = new THREE.Mesh(rGeo, rockMat);
        rock.position.set(x, y, z);
        group.add(rock);
      });

      // 2. Sculpted Brass Scuba Air Diffuser Manifold on seabed
      const diffuserGroup = new THREE.Group();
      diffuserGroup.position.set(0, -2.95, 0);
      const diffBody = new THREE.Mesh(
        Kit.geo.lathe([
          [0.01, 0], [0.58, 0], [0.62, 0.12], [0.46, 0.24],
          [0.42, 0.46], [0.22, 0.56], [0.16, 0.64], [0.01, 0.64]
        ], 36),
        new THREE.MeshStandardMaterial({ color: 0xc2984e, metalness: 0.85, roughness: 0.28 })
      );
      diffuserGroup.add(diffBody);
      const hoseCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.45, 0.28, 0),
        new THREE.Vector3(1.1, 0.18, 0.35),
        new THREE.Vector3(2.2, -0.05, 0.9)
      ]);
      const hose = new THREE.Mesh(
        new THREE.TubeGeometry(hoseCurve, 20, 0.065, 12, false),
        new THREE.MeshStandardMaterial({ color: 0x1a2026, roughness: 0.65 })
      );
      diffuserGroup.add(hose);
      group.add(diffuserGroup);

      // 3. Animated Shimmering Water Surface at y = +3.15 (Depth 0 m)
      const surfaceGeo = new THREE.PlaneGeometry(14, 14, 44, 44);
      surfaceGeo.rotateX(-Math.PI / 2);
      const surfaceMat = new THREE.MeshPhysicalMaterial({
        color: 0x5be2ff,
        emissive: 0x0b4b66,
        emissiveIntensity: 0.35,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide
      });
      const waterSurface = new THREE.Mesh(surfaceGeo, surfaceMat);
      waterSurface.position.y = 3.15;
      group.add(waterSurface);

      // Volumetric underwater sunbeams (soft additive light shafts)
      const raysGroup = new THREE.Group();
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0x62d9f8,
        transparent: true,
        opacity: 0.065,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });
      [[-1.8, -0.5, 0.18], [0.6, -1.2, -0.14], [2.1, 0.4, 0.1]].forEach(([rx, rz, tilt]) => {
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 1.45, 6.4, 24, 1, true), rayMat);
        cone.position.set(rx, 0.1, rz);
        cone.rotation.z = tilt;
        raysGroup.add(cone);
      });
      group.add(raysGroup);

      // 4. Precision Hydrostatic Depth Gauge Pole (0m -> 40m) on the left
      const poleGroup = new THREE.Group();
      poleGroup.position.set(-2.65, 0, 0);
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 6.1, 16),
        Kit.materials.brushedSteel(0x9fb2c4)
      );
      poleGroup.add(pole);

      const tickMat = new THREE.MeshStandardMaterial({ color: 0x38e2d8, emissive: 0x16807c, emissiveIntensity: 0.5 });
      for (let d = 0; d <= 40; d += 10) {
        const ty = Kit.lerp(2.7, -2.5, d / 40);
        const tick = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 24), tickMat);
        tick.rotation.x = Math.PI / 2;
        tick.position.y = ty;
        poleGroup.add(tick);
      }
      // Sliding depth laser ring tracking hero bubble
      const depthPointer = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.032, 12, 28),
        new THREE.MeshStandardMaterial({ color: 0xff6b42, emissive: 0xd6401e, emissiveIntensity: 0.7 })
      );
      depthPointer.rotation.x = Math.PI / 2;
      poleGroup.add(depthPointer);
      group.add(poleGroup);

      // 5. HERO IRIDESCENT BUBBLE (high-res smooth sphere with real-time fluid wobble!)
      const heroGeo = new THREE.SphereGeometry(0.68, 48, 36);
      const heroBasePos = new Float32Array(heroGeo.attributes.position.array);
      const heroMat = new THREE.MeshPhysicalMaterial({
        color: 0xdcf7ff,
        emissive: 0x1a6885,
        emissiveIntensity: 0.25,
        metalness: 0.08,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        reflectivity: 1.0,
        transparent: true,
        opacity: 0.48,
        depthWrite: false
      });
      const heroBubble = new THREE.Mesh(heroGeo, heroMat);
      group.add(heroBubble);

      // Inner specular halo ring inside hero bubble for glassy realism
      const rimHalo = new THREE.Mesh(
        new THREE.SphereGeometry(0.66, 32, 24),
        new THREE.MeshBasicMaterial({
          color: 0xa5f3fc,
          transparent: true,
          opacity: 0.14,
          wireframe: false,
          side: THREE.BackSide,
          depthWrite: false
        })
      );
      heroBubble.add(rimHalo);

      // Internal gas molecules inside Hero Bubble (packed tight at 40m, spread wide at 0m!)
      const bubbleCloud = new Kit.GasCloud({
        count: 90,
        moleculeRadius: 0.032,
        shape: 'sphere',
        bounds: { r: 0.45 },
        center: [0, 0, 0]
      });
      group.add(bubbleCloud.mesh);

      // 6. Continuous Stream of 24 Secondary Realistic Rising Bubbles (exact Boyle scaling!)
      const subBubbles = [];
      const subGeo = new THREE.SphereGeometry(1, 20, 16);
      const subMat = new THREE.MeshPhysicalMaterial({
        color: 0xd8f6ff,
        metalness: 0.05,
        roughness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.42,
        depthWrite: false
      });
      for (let i = 0; i < 24; i++) {
        const m = new THREE.Mesh(subGeo, subMat);
        const phase = Math.random();
        const angle = Math.random() * Math.PI * 2;
        const spread = 0.55 + Math.random() * 1.45;
        subBubbles.push({
          mesh: m,
          t: phase,
          speed: 0.09 + Math.random() * 0.07,
          baseR: 0.055 + Math.random() * 0.065,
          ox: Math.cos(angle) * spread,
          oz: Math.sin(angle) * spread,
          wobbleFreq: 2.0 + Math.random() * 2.5,
          wobblePhase: Math.random() * Math.PI * 2
        });
        group.add(m);
      }

      // 7. Optional Diver Lung Indicator Sac (visible when diverHold toggle is ON)
      const diverSacGroup = new THREE.Group();
      diverSacGroup.position.set(2.25, 0, 0.2);
      const sacMat = new THREE.MeshPhysicalMaterial({
        color: 0xe36b78,
        emissive: 0x45121a,
        emissiveIntensity: 0.3,
        roughness: 0.28,
        clearcoat: 0.7,
        transparent: true,
        opacity: 0.88
      });
      const sacL = new THREE.Mesh(Kit.geo.capsule(0.26, 0.45, 10, 22), sacMat);
      sacL.position.x = -0.26;
      const sacR = new THREE.Mesh(Kit.geo.capsule(0.26, 0.45, 10, 22), sacMat);
      sacR.position.x = 0.26;
      const sacRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.025, 10, 32),
        new THREE.MeshStandardMaterial({ color: 0xf0a228, emissive: 0x804b08, emissiveIntensity: 0.4 })
      );
      diverSacGroup.add(sacL, sacR, sacRing);
      diverSacGroup.visible = false;
      group.add(diverSacGroup);

      return {
        group,
        onAction(actionId, params, state) {
          params.autoRise = false;
          if (actionId === 'dropDeep') {
            params.depth = 40;
            state.simDepth = 40;
          } else if (actionId === 'toSurface') {
            params.depth = 0;
            state.simDepth = 0;
          }
        },
        update(params, tel, dt, elapsed, xray) {
          // Scroll seabed caustics subtly
          causticsTex.offset.x = Math.sin(elapsed * 0.22) * 0.08;
          causticsTex.offset.y = Math.cos(elapsed * 0.18) * 0.08;

          // Animate water surface ripples
          const sp = surfaceGeo.attributes.position;
          for (let i = 0; i < sp.count; i++) {
            const x = sp.getX(i), z = sp.getZ(i);
            const wy = Math.sin(x * 1.1 + elapsed * 2.1) * 0.08 + Math.cos(z * 1.3 - elapsed * 1.7) * 0.07;
            sp.setY(i, wy);
          }
          sp.needsUpdate = true;
          surfaceGeo.computeVertexNormals();

          // Hero bubble vertical position mapped cleanly from depth 40m (y=-2.3) to 0m (y=+2.4)
          const heroY = Kit.lerp(2.4, -2.3, tel.depth / 40);
          heroBubble.position.set(
            Math.sin(elapsed * 1.6) * 0.12,
            heroY,
            Math.cos(elapsed * 1.3) * 0.09
          );
          depthPointer.position.y = heroY;

          // Physical Boyle scale: radius ~ V^(1/3)
          const rScale = Kit.lerp(0.62, 1.38, (tel.radiusRatio - 1.0) / 0.71);
          // Real fluid oblate oscillation (bigger bubbles wobble more horizontally!)
          const hp = heroGeo.attributes.position;
          const oblate = 0.06 + (rScale - 0.62) * 0.11;
          for (let i = 0; i < hp.count; i++) {
            const bx = heroBasePos[i * 3];
            const by = heroBasePos[i * 3 + 1];
            const bz = heroBasePos[i * 3 + 2];
            const wave = 1 + Math.sin(by * 5.0 + elapsed * 5.2) * oblate * 0.55;
            const flattenY = 1 - oblate * 0.85;
            const widenXZ = 1 + oblate * 0.45;
            hp.setXYZ(i, bx * widenXZ * wave, by * flattenY, bz * widenXZ * wave);
          }
          hp.needsUpdate = true;
          heroGeo.computeVertexNormals();
          heroBubble.scale.setScalar(rScale);
          heroMat.opacity = xray ? 0.22 : 0.46;

          // Update internal gas cloud inside hero bubble
          const cloudR = 0.62 * rScale;
          bubbleCloud.setBounds({ r: cloudR }, [heroBubble.position.x, heroBubble.position.y, heroBubble.position.z]);
          bubbleCloud.update(dt, tel.T_K, 90, true, xray ? 0.96 : 0.62);

          // Update 24 background rising bubbles with exact Boyle expansion
          for (let i = 0; i < subBubbles.length; i++) {
            const b = subBubbles[i];
            b.t += dt * b.speed;
            if (b.t >= 1) b.t -= 1;
            const by = Kit.lerp(-2.35, 2.95, b.t);
            const depthAtB = (1 - b.t) * 40;
            const pAtB = 101.325 + (1025 * 9.81 * depthAtB) / 1000;
            const boyleR = b.baseR * Math.cbrt(503.5 / pAtB);
            const wx = b.ox + Math.sin(elapsed * b.wobbleFreq + b.wobblePhase) * 0.18;
            const wz = b.oz + Math.cos(elapsed * b.wobbleFreq * 0.8 + b.wobblePhase) * 0.18;
            b.mesh.position.set(wx, by, wz);
            b.mesh.scale.set(boyleR * 1.06, boyleR * 0.92, boyleR * 1.06);
          }

          // Diver Lung warning sac
          diverSacGroup.visible = !!params.diverHold;
          if (params.diverHold) {
            diverSacGroup.position.y = heroY;
            const s = Kit.clamp(Math.cbrt(tel.lungExpansion), 0.72, 1.55);
            sacL.scale.setScalar(s);
            sacR.scale.setScalar(s);
            const danger = tel.lungExpansion > 1.4;
            sacMat.color.setHex(danger ? 0xff2a3c : (tel.lungExpansion > 1.18 ? 0xf59e0b : 0xe36b78));
            sacMat.emissive.setHex(danger ? 0x990f1d : 0x45121a);
          }
        }
      };
    }
  };

  // ==========================================================================
  // LAB 03: ÁP SUẤT LỐP XE THAY ĐỔI THEO MÙA (ĐỊNH LUẬT GAY-LUSSAC — ĐẲNG TÍCH)
  // ==========================================================================
  LABS.gaylussac_tire = {
    id: 'gaylussac_tire',
    number: '03',
    shortTitle: 'Áp suất lốp xe theo mùa',
    title: 'Áp suất Lốp xe thay đổi theo Mùa & Nhiệt độ',
    law: 'Định luật Gay-Lussac (Đẳng tích)',
    lawTag: 'p / T = hằng số',
    formula: 'p₁ / T₁ = p₂ / T₂   (V ≈ 32 lít không đổi)',
    bg: 0x11151c,
    fogColor: 0x11151c,
    fogDensity: 0.018,
    camera: { theta: 0.62, phi: 1.32, radius: 7.4, target: [0, -0.1, 0] },
    summary:
      'Lốp xe bơm căng vào mùa hè, sang mùa đông lạnh sẽ tự xẹp mềm dù không bị thủng vì thể tích vỏ lốp gần như cố định nên nhiệt độ giảm kéo áp suất tụt theo. Ngược lại, chạy tốc độ cao trời nắng dễ gây nổ lốp.',
    deepPhysics:
      'Vì lớp bố thép và cao su giữ thể tích buồng khí trong lốp gần như không đổi (V ≈ 32 L), quá trình biến đổi trạng thái khí là đẳng tích: p / T = const (với T tính bằng Kelvin). Cứ giảm 10°C, áp suất khí tuyệt đối trong lốp giảm khoảng 3.4% (tương đương tụt ~11 kPa ≈ 1.6 PSI). Khi chạy đường dài mùa hè, ma sát lăn đẩy nhiệt độ khí trong lốp lên trên 85°C khiến áp suất vượt ngưỡng chịu tải của thành lốp.',
    controls: [
      { id: 'ambientC', label: 'Nhiệt độ môi trường (Mùa)', min: -25, max: 50, step: 1, default: 25, unit: '°C', decimals: 0 },
      { id: 'speedKmh', label: 'Tốc độ chạy xe (Ma sát nóng lốp)', min: 0, max: 150, step: 5, default: 0, unit: 'km/h', decimals: 0 }
    ],
    actions: [
      { id: 'winter', label: 'Mùa đông (-20°C)' },
      { id: 'summerRush', label: 'Cao tốc trưa hè', secondary: true },
      { id: 'replaceTire', label: 'Bơm chuẩn / Thay lốp', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Đẳng tích (p – T)',
      xLabel: 'T (K)',
      yLabel: 'p (kPa)',
      xMin: 240,
      xMax: 410,
      yMin: 240,
      yMax: 470,
      curve() {
        const pts = [];
        const slope = 341.3 / 298.15; // P0 = 341.3 kPa abs at 25°C
        for (let T = 245; T <= 400; T += 5) {
          pts.push({ x: T, y: slope * T });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.T_K, y: tel.P_kPa };
      }
    },
    challenge: {
      prompt: 'Đưa lốp xe vào điều kiện mùa đông lạnh sao cho áp suất tuyệt đối tụt xuống dưới 300 kPa (lốp xẹp mềm thấy rõ), sau đó thử tăng tốc chạy cao tốc nóng để quan sát ngưỡng cảnh báo.',
      hint: 'Kéo Nhiệt độ môi trường xuống dưới -12°C (giữ tốc độ = 0 km/h) để áp suất xuống dưới 300 kPa.',
      check(params, tel, state) {
        if (tel.P_kPa < 300) state.hitCold = true;
        if (tel.P_kPa > 395) state.hitHot = true;
        const prog = (state.hitCold ? 0.5 : window.LabKit.clamp((341 - tel.P_kPa) / 42, 0, 0.45))
          + (state.hitHot ? 0.5 : window.LabKit.clamp((tel.P_kPa - 341) / 55, 0, 0.45));
        const passed = !!(state.hitCold && state.hitHot);
        return {
          progress: prog,
          passed,
          statusText: passed
            ? 'Hoàn thành cả 2 cực Mùa đông & Cao tốc nóng!'
            : (!state.hitCold ? 'Bước 1: Hạ nhiệt độ để p < 300 kPa' : 'Bước 2: Tăng nhiệt/tốc độ để p > 395 kPa')
        };
      }
    },

    compute(params, dt, state) {
      if (state.tireTempC === undefined) {
        state.tireTempC = params.ambientC;
        state.blown = false;
        state.wheelAngle = 0;
      }

      // Rolling friction heating raises internal tire gas temp above ambient
      const frictionHeat = Math.pow(params.speedKmh / 100, 1.55) * 34;
      const targetTempC = params.ambientC + frictionHeat;
      state.tireTempC = window.LabKit.lerp(state.tireTempC, targetTempC, 1 - Math.exp(-3.2 * dt));

      const T_K = state.tireTempC + 273.15;
      const V_L = 32.0; // Fixed tire air cavity
      const P_ref = 341.325; // 240 kPa gauge + 101.325 atm at 25°C
      const T_ref = 298.15;

      let P_kPa = P_ref * (T_K / T_ref);
      if (P_kPa >= 425 && !state.blown) {
        state.blown = true;
        state.justBlew = true;
      }
      if (state.blown) {
        P_kPa = 101.325;
      } else {
        state.wheelAngle -= (params.speedKmh / 18) * dt;
      }

      const gaugeBar = Math.max(0, (P_kPa - 101.325) / 100);
      const gaugePsi = gaugeBar * 14.5038;

      let status = 'NORMAL';
      let statusLabel = 'ÁP SUẤT LỐP CHUẨN AN TOÀN';
      let callout = `Nhiệt độ khí trong lốp ${state.tireTempC.toFixed(1)}°C → áp suất tuyệt đối ${P_kPa.toFixed(1)} kPa (áp suất dư ${gaugeBar.toFixed(2)} bar).`;

      if (state.blown) {
        status = 'CRITICAL';
        statusLabel = 'NỔ LỐP DO QUÁ ÁP SUẤT!';
        callout = 'Nhiệt độ lốp tăng quá cao làm áp suất khí đẳng tích vượt ngưỡng chịu đựng (425 kPa) gây nổ lốp! Bấm "Bơm chuẩn / Thay lốp" để phục hồi.';
      } else if (P_kPa > 395) {
        status = 'CRITICAL';
        statusLabel = 'NGUY CƠ NỔ LỐP RẤT CAO!';
        callout = `Chạy ${params.speedKmh} km/h dưới trời ${params.ambientC}°C đẩy nhiệt độ khí lên ${state.tireTempC.toFixed(1)}°C (p = ${P_kPa.toFixed(0)} kPa). Ngưỡng nổ: 425 kPa!`;
      } else if (P_kPa < 308) {
        status = 'WARNING';
        statusLabel = 'LỐP NON HƠI DO TRỜI LẠNH';
        callout = `Không khí lạnh làm phân tử khí chuyển động chậm lại → áp suất tụt còn ${P_kPa.toFixed(1)} kPa (${gaugePsi.toFixed(1)} PSI), thành lốp xẹp mềm dù không thủng.`;
      }

      return {
        P_kPa,
        V_L,
        T_K,
        tireTempC: state.tireTempC,
        gaugeBar,
        gaugePsi,
        blown: state.blown,
        wheelAngle: state.wheelAngle,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Áp suất dư (Đồng hồ)', value: gaugeBar.toFixed(2), unit: 'bar' },
          { label: 'Chỉ số PSI', value: gaugePsi.toFixed(1), unit: 'PSI' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // Textured Asphalt Road Pad
      const roadTex = Kit.textures.asphalt();
      const road = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.35, 6.2),
        new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92, metalness: 0.04 })
      );
      road.position.y = -2.28;
      road.receiveShadow = true;
      group.add(road);

      // Wheel Assembly Pivot
      const wheelPivot = new THREE.Group();
      wheelPivot.position.y = 0.02;
      group.add(wheelPivot);

      const spinGroup = new THREE.Group();
      wheelPivot.add(spinGroup);

      // Sculpted Tire Carcass via LatheGeometry rotated around Z axis (realistic profile!)
      const tireProfile = [
        [1.18, -0.56], [1.28, -0.66], [1.56, -0.70], [1.86, -0.66],
        [2.05, -0.54], [2.12, -0.34], [2.14, 0.0],
        [2.12, 0.34], [2.05, 0.54], [1.86, 0.66],
        [1.56, 0.70], [1.28, 0.66], [1.18, 0.56], [1.18, -0.56]
      ];
      const tireGeo = Kit.geo.lathe(tireProfile, 64);
      tireGeo.rotateX(Math.PI / 2); // Align tire axle along Z
      const tireMat = new THREE.MeshStandardMaterial({
        color: 0x26292f,
        map: Kit.textures.tireTread(),
        roughness: 0.78,
        metalness: 0.08,
        transparent: true,
        opacity: 1.0
      });
      const tireMesh = new THREE.Mesh(tireGeo, tireMat);
      tireMesh.castShadow = true;
      spinGroup.add(tireMesh);

      // Sidewall decorative subtle ridges
      [-0.65, 0.65].forEach(z => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.58, 0.022, 10, 56),
          new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.85 })
        );
        ring.position.z = z;
        spinGroup.add(ring);
      });

      // Machined 5-Spoke Alloy Rim
      const rimMat = Kit.materials.brushedSteel(0xdde4ec);
      const rimBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(1.22, 1.22, 1.12, 48, 1, true),
        rimMat
      );
      rimBarrel.rotation.x = Math.PI / 2;
      spinGroup.add(rimBarrel);

      const rimLipFront = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.06, 14, 52), Kit.materials.chrome());
      rimLipFront.position.z = 0.54;
      const rimLipBack = rimLipFront.clone();
      rimLipBack.position.z = -0.54;
      spinGroup.add(rimLipFront, rimLipBack);

      // Central hub & 5 sculpted twin spokes
      const hub = new THREE.Mesh(Kit.geo.roundedCylinder(0.36, 0.42, 0.05, 32), rimMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.25;
      spinGroup.add(hub);

      const lugMat = Kit.materials.chrome(0xf5f8fc);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spoke = new THREE.Mesh(Kit.geo.capsule(0.085, 0.88, 8, 16), rimMat);
        spoke.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.34);
        spoke.rotation.z = a - Math.PI / 2;
        spinGroup.add(spoke);

        const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 10), lugMat);
        lug.rotation.x = Math.PI / 2;
        lug.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.46);
        spinGroup.add(lug);
      }

      // Brake Rotor & Red Brake Caliper (stationary behind spokes)
      const rotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.88, 0.08, 40),
        new THREE.MeshStandardMaterial({ color: 0x89929e, metalness: 0.9, roughness: 0.34 })
      );
      rotor.rotation.x = Math.PI / 2;
      rotor.position.z = 0.06;
      wheelPivot.add(rotor);

      const caliper = new THREE.Mesh(
        Kit.geo.capsule(0.18, 0.44, 10, 18),
        new THREE.MeshStandardMaterial({ color: 0xd6361c, metalness: 0.45, roughness: 0.32 })
      );
      caliper.position.set(-0.74, 0.24, 0.12);
      caliper.rotation.z = 0.32;
      wheelPivot.add(caliper);

      // Analog Brass/Chrome Pressure Gauge standing beside tire
      const gaugeGroup = new THREE.Group();
      gaugeGroup.position.set(2.95, -0.75, 0.55);
      const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.35, 16), Kit.materials.brushedSteel(0x525a66));
      gPost.position.y = -0.68;
      const gCase = new THREE.Mesh(Kit.geo.roundedCylinder(0.62, 0.22, 0.04, 36), Kit.materials.chrome(0xc8d0da));
      gCase.rotation.x = Math.PI / 2;
      const gFace = new THREE.Mesh(
        new THREE.CircleGeometry(0.54, 36),
        new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.6 })
      );
      gFace.position.z = 0.12;
      const gNeedlePivot = new THREE.Group();
      gNeedlePivot.position.z = 0.14;
      const needle = new THREE.Mesh(
        new THREE.BoxGeometry(0.032, 0.42, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xd6401e, emissive: 0x8a1e0a, emissiveIntensity: 0.4 })
      );
      needle.position.y = 0.16;
      gNeedlePivot.add(needle);
      gaugeGroup.add(gPost, gCase, gFace, gNeedlePivot);
      group.add(gaugeGroup);

      // Internal Gas Cloud circulating inside the hollow toroidal tire cavity
      const tireCloud = new Kit.GasCloud({
        count: 110,
        moleculeRadius: 0.052,
        shape: 'box',
        bounds: { hx: 1.85, hy: 1.85, hz: 0.42 },
        center: [0, 0.02, 0]
      });
      group.add(tireCloud.mesh);

      // Weather & Blowout Particles (snowflakes / heat steam / rupture burst)
      const weatherFX = new Kit.ParticleSystem({ count: 140, size: 0.22, opacity: 0.82, additive: false });
      group.add(weatherFX.points);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'winter') {
            params.ambientC = -20;
            params.speedKmh = 0;
          } else if (actionId === 'summerRush') {
            params.ambientC = 44;
            params.speedKmh = 140;
          } else if (actionId === 'replaceTire') {
            state.blown = false;
            state.justBlew = false;
            params.ambientC = 25;
            params.speedKmh = 0;
            state.tireTempC = 25;
          }
        },
        update(params, tel, dt, elapsed, xray, state) {
          // Scroll asphalt road when driving
          if (!tel.blown && params.speedKmh > 0) {
            roadTex.offset.x += (params.speedKmh / 55) * dt;
          }
          spinGroup.rotation.z = tel.wheelAngle;

          // Tire sag in cold low-pressure vs taut bulge in hot high-pressure vs blown flat!
          if (tel.blown) {
            wheelPivot.position.y = -0.42;
            wheelPivot.rotation.z = 0.09;
            tireMesh.scale.set(1.06, 0.78, 1.15);
            if (state.justBlew) {
              state.justBlew = false;
              for (let i = 0; i < 45; i++) {
                const a = Math.random() * Math.PI * 2;
                weatherFX.spawn(
                  Math.cos(a) * 1.4, Math.sin(a) * 1.4, (Math.random() - 0.5) * 0.6,
                  Math.cos(a) * (3 + Math.random() * 4), Math.sin(a) * (3 + Math.random() * 4), (Math.random() - 0.5) * 3,
                  0.9, 0.95, 0.7, 0.45
                );
              }
            }
          } else {
            wheelPivot.rotation.z = 0;
            const pressNorm = Kit.clamp((tel.P_kPa - 270) / 145, 0, 1);
            const sag = (1 - pressNorm) * 0.14;
            wheelPivot.position.y = 0.02 - sag;
            tireMesh.scale.set(1 + sag * 0.35, 1 - sag * 0.45, 1 + pressNorm * 0.04);
          }

          // Tire thermal emissive tint & X-Ray translucency
          const hotNorm = Kit.clamp((tel.tireTempC - 45) / 55, 0, 1);
          tireMat.emissive.setRGB(hotNorm * 0.35, hotNorm * 0.07, 0);
          tireMat.opacity = xray ? 0.28 : 1.0;

          // Analog gauge needle rotation (-130° to +130°)
          const needleNorm = Kit.clamp((tel.P_kPa - 100) / 340, 0, 1);
          gNeedlePivot.rotation.z = Kit.lerp(2.2, -2.2, needleNorm);

          // Snowflakes in cold winter (< 2°C) or heat wisps when tire very hot (> 65°C)
          if (params.ambientC <= 2) {
            for (let s = 0; s < 2; s++) {
              weatherFX.spawn(
                (Math.random() - 0.5) * 9, 3.6, (Math.random() - 0.5) * 5,
                -0.3 + Math.random() * 0.6, -1.2 - Math.random() * 0.8, 0,
                3.6, 0.88, 0.96, 1.0
              );
            }
          } else if (tel.tireTempC > 65 && !tel.blown) {
            weatherFX.spawn(
              (Math.random() - 0.5) * 2.2, 1.6, (Math.random() - 0.5) * 0.8,
              (Math.random() - 0.5) * 0.3, 1.4 + Math.random() * 0.8, 0,
              1.1, 1.0, 0.58, 0.25
            );
          }
          weatherFX.step(dt, 0, 0.99);

          // Update internal gas molecules constrained inside tire donut ring
          tireCloud.update(dt, tel.T_K, tel.blown ? 18 : 110, xray, 0.92);
          if (xray) {
            // Keep molecules nicely within the tire ring radius [1.28 .. 1.98]
            for (let i = 0; i < tireCloud.positions.length; i++) {
              const p = tireCloud.positions[i];
              const r = Math.hypot(p.x, p.y) || 0.001;
              if (r < 1.28) { p.x = (p.x / r) * 1.32; p.y = (p.y / r) * 1.32; }
              if (r > 1.96) { p.x = (p.x / r) * 1.92; p.y = (p.y / r) * 1.92; }
            }
          }
        }
      };
    }
  };

  // ==========================================================================
  // LAB 04: KHINH KHÍ CẦU BAY LÊN (ĐỊNH LUẬT CHARLES — ĐẲNG ÁP)
  // ==========================================================================
  LABS.charles_balloon = {
    id: 'charles_balloon',
    number: '04',
    shortTitle: 'Khinh khí cầu bay lên',
    title: 'Khinh khí cầu bay lên nhờ Không khí nóng',
    law: 'Định luật Charles (Đẳng áp)',
    lawTag: 'V / T = hằng số',
    formula: 'V₁ / T₁ = V₂ / T₂   ⇒   ρ_trong = ρ_ngoài · (T_ngoài / T_trong)',
    bg: 0x0e1d2e,
    fogColor: 0x0e1d2e,
    fogDensity: 0.015,
    camera: { theta: 0.35, phi: 1.34, radius: 9.8, target: [0, 0.4, 0] },
    summary:
      'Đốt lửa bên dưới làm không khí trong khoang bóng nóng lên, giãn nở và phần khí dư thoát ra ngoài đáy mở. Khối lượng khí trong bóng nhẹ hơn không khí lạnh bên ngoài → lực đẩy Ác-si-mét nâng khinh khí cầu bay lên.',
    deepPhysics:
      'Vì đáy khoang bóng thông với khí quyển nên áp suất bên trong luôn bằng áp suất khí quyển bên ngoài (quá trình đẳng áp). Theo định luật Charles, khi nhiệt độ T tăng, thể tích khối khí tăng tỉ lệ thuận và đẩy bớt không khí ra ngoài làm khối lượng riêng giảm: ρ_trong = ρ_ngoài·(T_ngoài/T_trong). Khi lực đẩy Ác-si-mét F_A = ρ_ngoài·V·g vượt tổng trọng lực P = (m_vỏ + ρ_trong·V)·g, khinh khí cầu bắt đầu cất cánh.',
    controls: [
      { id: 'burner', label: 'Công suất đầu đốt gas', min: 0, max: 100, step: 1, default: 28, unit: '%', decimals: 0 },
      { id: 'ambientC', label: 'Nhiệt độ không khí bên ngoài', min: 0, max: 35, step: 1, default: 20, unit: '°C', decimals: 0 }
    ],
    actions: [
      { id: 'fullBurn', label: 'Đốt hết ga cất cánh' },
      { id: 'coolDown', label: 'Tắt bếp hạ cánh', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Đẳng áp (V giãn nở – T)',
      xLabel: 'T (K)',
      yLabel: 'V (m³)',
      xMin: 270,
      xMax: 420,
      yMin: 2200,
      yMax: 3800,
      curve(params) {
        const T0 = params.ambientC + 273.15;
        const pts = [];
        for (let T = 275; T <= 415; T += 5) {
          pts.push({ x: T, y: 2600 * (T / T0) });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.T_K, y: tel.V_expanded_m3 };
      }
    },
    challenge: {
      prompt: 'Điều khiển đầu đốt để làm nóng khí trong khoang bóng và nâng khinh khí cầu đạt độ cao tối thiểu 120 m.',
      hint: 'Đẩy công suất đầu đốt lên trên 65% để nhiệt độ trong bóng vượt 92°C giúp F_A > Trọng lực P.',
      check(params, tel) {
        const prog = window.LabKit.clamp(tel.altitude / 120, 0, 1);
        const passed = tel.altitude >= 120;
        return {
          progress: prog,
          passed,
          statusText: passed ? 'Đã cất cánh vượt 120 m thành công!' : `Độ cao hiện tại: ${tel.altitude.toFixed(0)} m / 120 m`
        };
      }
    },

    compute(params, dt, state) {
      const V_env = 2600; // m^3 envelope volume
      const m_shell = 620; // kg (envelope + basket + passengers)
      const g = 9.81;

      if (state.T_inC === undefined) {
        state.T_inC = params.ambientC + 15;
        state.altitude = 0;
        state.velY = 0;
      }

      // Thermal balance: burner heats internal air, convective loss cools it toward ambient
      const targetTempC = params.ambientC + params.burner * 1.15;
      state.T_inC = window.LabKit.lerp(state.T_inC, targetTempC, 1 - Math.exp(-1.1 * dt));

      const T_outK = params.ambientC + 273.15;
      const T_inK = state.T_inC + 273.15;
      const P_kPa = 101.325 * Math.exp(-state.altitude / 8500);

      // Densities (kg/m^3)
      const rho_out = (P_kPa * 1000 * 0.02897) / (R_GAS * T_outK);
      const rho_in = rho_out * (T_outK / T_inK);

      // Forces (kN)
      const F_A = (rho_out * V_env * g) / 1000;
      const W_total = ((m_shell + rho_in * V_env) * g) / 1000;
      const netF = F_A - W_total;

      // Vertical dynamics
      const totalMass = m_shell + rho_in * V_env;
      const acc = (netF * 1000) / totalMass;
      state.velY += (acc - state.velY * 0.35) * dt;
      state.altitude += state.velY * dt * 16;
      if (state.altitude < 0) {
        state.altitude = 0;
        state.velY = Math.max(0, state.velY);
      }
      if (state.altitude > 320) {
        state.altitude = 320;
        state.velY = Math.min(0, state.velY);
      }

      const V_expanded_m3 = V_env * (T_inK / T_outK);
      const airEscapedPct = (1 - T_outK / T_inK) * 100;

      let status = 'NORMAL';
      let statusLabel = state.altitude > 2 ? `ĐANG BAY · ĐỘ CAO ${state.altitude.toFixed(0)} m` : 'ĐANG ĐẬU TRÊN MẶT ĐẤT';
      let callout = `Nhiệt độ trong bóng ${state.T_inC.toFixed(1)}°C → khối lượng riêng giảm còn ${rho_in.toFixed(3)} kg/m³ (${airEscapedPct.toFixed(1)}% khí đã giãn nở thoát ra ngoài).`;

      if (netF > 0.35) {
        statusLabel = 'LỰC ĐẨY ÁC-SI-MÉT > TRỌNG LỰC (BAY LÊN)';
        callout = `F_A = ${F_A.toFixed(2)} kN > P = ${W_total.toFixed(2)} kN → hợp lực hướng lên +${netF.toFixed(2)} kN nâng khinh khí cầu bay cao!`;
      } else if (state.T_inC > 122) {
        status = 'WARNING';
        statusLabel = 'CẢNH BÁO NHIỆT ĐỘ VẢI BÓNG CAO';
        callout = 'Nhiệt độ đỉnh bóng đã vượt 122°C — nên giảm bớt ga đầu đốt để tránh hư hại lớp vải chịu nhiệt.';
      }

      return {
        P_kPa,
        V_L: V_expanded_m3, // show in m^3 scale or clear extra
        T_K: T_inK,
        T_inC: state.T_inC,
        rho_in,
        rho_out,
        F_A,
        W_total,
        netF,
        altitude: state.altitude,
        V_expanded_m3,
        airEscapedPct,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Lực đẩy F_A / P', value: `${F_A.toFixed(1)} / ${W_total.toFixed(1)}`, unit: 'kN' },
          { label: 'Độ cao bay', value: state.altitude.toFixed(0), unit: 'm' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // Scenic ground plateau (scrolls down when flying high)
      const groundGroup = new THREE.Group();
      const terrain = new THREE.Mesh(
        new THREE.CylinderGeometry(8.5, 9.5, 0.5, 48),
        new THREE.MeshStandardMaterial({ color: 0x254233, roughness: 0.92 })
      );
      terrain.position.y = -3.65;
      terrain.receiveShadow = true;
      groundGroup.add(terrain);

      const launchPad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 2.0, 0.14, 36),
        new THREE.MeshStandardMaterial({ color: 0x4b535e, roughness: 0.85 })
      );
      launchPad.position.y = -3.35;
      groundGroup.add(launchPad);
      group.add(groundGroup);

      // Soft sculpted cloud puffs drifting past to convey altitude
      const cloudGroup = new THREE.Group();
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xdbe9f6,
        roughness: 0.95,
        transparent: true,
        opacity: 0.55
      });
      const clouds = [];
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Group();
        const a = (i / 10) * Math.PI * 2;
        const r = 4.2 + (i % 3) * 1.6;
        c.position.set(Math.cos(a) * r, -1.5 + i * 1.1, Math.sin(a) * r - 1.5);
        for (let k = 0; k < 3; k++) {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(0.55 + k * 0.14, 14, 12), cloudMat);
          puff.position.set((k - 1) * 0.55, (k % 2) * 0.16, 0);
          puff.scale.set(1.25, 0.72, 0.95);
          c.add(puff);
        }
        clouds.push(c);
        cloudGroup.add(c);
      }
      group.add(cloudGroup);

      // Main Hot Air Balloon Assembly
      const balloonGroup = new THREE.Group();
      group.add(balloonGroup);

      // Authentic Teardrop Envelope via LatheGeometry + 16-gore Nylon Texture
      const envPoints = [
        [0.48, -1.12], [0.58, -0.82], [0.88, -0.35], [1.34, 0.25],
        [1.76, 0.95], [1.96, 1.65], [1.94, 2.25], [1.68, 2.82],
        [1.18, 3.28], [0.58, 3.55], [0.005, 3.64]
      ];
      const envGeo = Kit.geo.lathe(envPoints, 64);
      const envMat = new THREE.MeshStandardMaterial({
        map: Kit.textures.balloonGores(),
        roughness: 0.58,
        metalness: 0.04,
        emissive: 0xff6b1a,
        emissiveIntensity: 0.0,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.97
      });
      const envelope = new THREE.Mesh(envGeo, envMat);
      envelope.castShadow = true;
      balloonGroup.add(envelope);

      // Bottom Nomex heat-resistant skirt collar
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.51, 0.48, 0.24, 32, 1, true),
        new THREE.MeshStandardMaterial({ color: 0x1d2229, roughness: 0.75, side: THREE.DoubleSide })
      );
      skirt.position.y = -1.2;
      balloonGroup.add(skirt);

      // Stainless steel burner frame & propane coils
      const burnerRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.03, 10, 24),
        Kit.materials.chrome(0xd8e0ea)
      );
      burnerRing.rotation.x = Math.PI / 2;
      burnerRing.position.y = -1.52;
      balloonGroup.add(burnerRing);

      // Multi-layered 3D Flame + Flickering PointLight inside balloon
      const outerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.95, 20),
        new THREE.MeshBasicMaterial({ color: 0xff7b1c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      outerFlame.position.y = -1.04;
      const innerFlame = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.58, 16),
        new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      innerFlame.position.y = -1.16;
      balloonGroup.add(outerFlame, innerFlame);

      const burnerLight = new THREE.PointLight(0xff8429, 0.5, 9);
      burnerLight.position.set(0, -0.55, 0);
      balloonGroup.add(burnerLight);

      // 4 Taut Suspension Cables + Woven Wicker Basket
      const cableMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.8, roughness: 0.3 });
      [[-0.34, -0.34], [0.34, -0.34], [0.34, 0.34], [-0.34, 0.34]].forEach(([cx, cz]) => {
        const cCurve = new THREE.LineCurve3(
          new THREE.Vector3(cx * 1.15, -1.2, cz * 1.15),
          new THREE.Vector3(cx * 0.92, -2.08, cz * 0.92)
        );
        const cable = new THREE.Mesh(new THREE.TubeGeometry(cCurve, 4, 0.015, 6, false), cableMat);
        balloonGroup.add(cable);
      });

      const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.68, 0.84),
        new THREE.MeshStandardMaterial({ map: Kit.textures.woodWicker(), roughness: 0.85 })
      );
      basket.position.y = -2.42;
      basket.castShadow = true;
      const basketRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.045, 8, 4),
        new THREE.MeshStandardMaterial({ color: 0x3b2412, roughness: 0.75 })
      );
      basketRim.rotation.x = Math.PI / 2;
      basketRim.rotation.z = Math.PI / 4;
      basketRim.position.y = -2.08;
      balloonGroup.add(basket, basketRim);

      // Internal Gas Molecules (fewer molecules inside when hot = lower density!)
      const hotAirCloud = new Kit.GasCloud({
        count: 100,
        moleculeRadius: 0.06,
        shape: 'sphere',
        bounds: { rx: 1.55, ry: 1.65, rz: 1.55 },
        center: [0, 1.65, 0]
      });
      balloonGroup.add(hotAirCloud.mesh);

      // Rising Flame & Warm Exhaust Spark Particles
      const fireFX = new Kit.ParticleSystem({ count: 70, size: 0.28, opacity: 0.85, additive: true });
      balloonGroup.add(fireFX.points);

      // Crisp 3D Force Vectors: Buoyancy F_A (Teal Up) & Weight P (Coral Down)
      const arrowFa = new Kit.ForceArrow(0x22d3ee, 0.055);
      const arrowWeight = new Kit.ForceArrow(0xff6b42, 0.055);
      group.add(arrowFa.group, arrowWeight.group);

      return {
        group,
        onAction(actionId, params) {
          if (actionId === 'fullBurn') params.burner = 92;
          if (actionId === 'coolDown') params.burner = 0;
        },
        update(params, tel, dt, elapsed, xray) {
          // Gentle bobbing & altitude lift visual
          const altNorm = Kit.clamp(tel.altitude / 220, 0, 1);
          balloonGroup.position.y = Kit.lerp(-0.48, 0.95, altNorm) + Math.sin(elapsed * 1.4) * 0.08;
          balloonGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.14;

          // Scroll ground down & clouds downward as balloon climbs
          groundGroup.position.y = -altNorm * 7.5;
          clouds.forEach((c, idx) => {
            c.position.y -= (tel.netF > 0.1 ? tel.netF * 0.35 : 0.02) * dt;
            c.position.x += Math.sin(elapsed * 0.2 + idx) * 0.002;
            if (c.position.y < -5.2) c.position.y = 6.2;
            if (c.position.y > 6.4) c.position.y = -5.0;
          });

          // Burner flame & interior lantern glow
          const burn = params.burner / 100;
          const flicker = 0.86 + Math.sin(elapsed * 32) * 0.14;
          outerFlame.visible = burn > 0.02;
          innerFlame.visible = burn > 0.02;
          outerFlame.scale.set(0.5 + burn * 0.75, (0.25 + burn * 1.1) * flicker, 0.5 + burn * 0.75);
          innerFlame.scale.set(0.5 + burn * 0.65, (0.25 + burn * 1.0) * flicker, 0.5 + burn * 0.65);
          burnerLight.intensity = burn * 3.8 * flicker;
          envMat.emissiveIntensity = burn * 0.32 * flicker;
          envMat.opacity = xray ? 0.25 : 0.97;

          if (burn > 0.08) {
            for (let k = 0; k < 2; k++) {
              fireFX.spawn(
                (Math.random() - 0.5) * 0.22, -1.42, (Math.random() - 0.5) * 0.22,
                (Math.random() - 0.5) * 0.25, 1.8 + burn * 2.2, (Math.random() - 0.5) * 0.25,
                0.55, 1.0, 0.62, 0.18
              );
            }
          }
          fireFX.step(dt, 0, 0.97);

          // Density-proportional gas molecules (fewer molecules when hot!)
          const densityRatio = Kit.clamp(tel.rho_in / tel.rho_out, 0.55, 1.0);
          const molCount = Math.round(100 * densityRatio);
          hotAirCloud.update(dt, tel.T_K, molCount, xray, 0.92);

          // Update Force Arrows right beside balloon
          const origin = new THREE.Vector3(2.75, balloonGroup.position.y + 1.15, 0);
          const faLen = Kit.clamp((tel.F_A - 22) * 0.26, 0.8, 3.0);
          const wLen = Kit.clamp((tel.W_total - 22) * 0.26, 0.8, 3.0);
          arrowFa.setVector(origin, new THREE.Vector3(0, 1, 0), faLen);
          arrowWeight.setVector(origin, new THREE.Vector3(0, -1, 0), wLen);
        }
      };
    }
  };

  // ==========================================================================
  // LAB 05: BÓNG BÀN BỊ MÓP NHÚNG NƯỚC NÓNG (ĐỊNH LUẬT CHARLES — ĐẲNG ÁP)
  // ==========================================================================
  LABS.charles_pingpong = {
    id: 'charles_pingpong',
    number: '05',
    shortTitle: 'Bóng bàn móp nhúng nước nóng',
    title: 'Phục hồi Bóng bàn bị móp bằng Nước nóng',
    law: 'Định luật Charles (Đẳng áp)',
    lawTag: 'V / T = hằng số',
    formula: 'V₁ / T₁ = V₂ / T₂   (Khí giãn nở đẩy vỏ nhựa bung tròn)',
    bg: 0x0f141c,
    fogColor: 0x0f141c,
    fogDensity: 0.02,
    camera: { theta: 0.42, phi: 1.24, radius: 6.8, target: [0, 0.25, 0] },
    summary:
      'Quả bóng bàn bị bẹp (vỏ chưa nứt) khi thả vào cốc nước nóng sẽ tự phồng tròn trở lại. Nhiệt độ cao làm khối khí kín bên trong giãn nở mạnh, đẩy phần vỏ nhựa bị lõm bung ra.',
    deepPhysics:
      'Vỏ quả bóng bàn làm từ nhựa ABS/celluloid mỏng kín khí nên lượng khí bên trong cố định. Khi nhúng vào nước nóng (70–95°C), nhiệt truyền qua vỏ làm khí bên trong nóng lên, động năng phân tử tăng mạnh và va chạm dồn dập vào thành vỏ. Theo định luật Charles (giãn nở đẳng áp gần áp suất khí quyển), thể tích khối khí tăng thêm ~20–25%, tạo lực đẩy đủ lớn vượt ngưỡng biến dạng của vỏ nhựa đang mềm ra vì nhiệt, bật phồng quả bóng về hình cầu ban đầu.',
    controls: [
      { id: 'waterC', label: 'Nhiệt độ nước trong cốc', min: 20, max: 98, step: 1, default: 24, unit: '°C', decimals: 0 },
      { id: 'submerged', label: 'Nhúng bóng vào nước', kind: 'toggle', default: true }
    ],
    actions: [
      { id: 'pourHot', label: 'Đổ nước sôi 92°C' },
      { id: 'dentAgain', label: 'Làm móp bóng lại', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Thể tích bóng theo Nhiệt độ (V – T)',
      xLabel: 'T (K)',
      yLabel: 'V (mL)',
      xMin: 290,
      xMax: 375,
      yMin: 24,
      yMax: 36,
      curve() {
        const pts = [];
        for (let T = 293; T <= 370; T += 3) {
          const v = Math.min(33.5, 26.8 * (T / 293.15));
          pts.push({ x: T, y: v });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.T_K, y: tel.V_L * 1000 };
      }
    },
    challenge: {
      prompt: 'Nhúng quả bóng bàn bị móp vào nước và đun nóng nước để phục hồi hoàn toàn vết móp (Độ phục hồi ≥ 98%).',
      hint: 'Giữ chế độ "Nhúng bóng vào nước" bật, sau đó kéo nhiệt độ nước lên trên 78°C và chờ vài giây.',
      check(params, tel) {
        const recovery = (1 - tel.dentAmount) * 100;
        const passed = recovery >= 98;
        return {
          progress: window.LabKit.clamp(recovery / 100, 0, 1),
          passed,
          statusText: passed ? 'Quả bóng đã bung tròn hoàn hảo!' : `Độ phục hồi vỏ bóng: ${recovery.toFixed(0)}%`
        };
      }
    },

    compute(params, dt, state) {
      if (state.ballTempC === undefined) {
        state.ballTempC = 24;
        state.dentAmount = 1.0; // 1.0 = deeply dented, 0.0 = perfectly round
      }

      const targetBallC = params.submerged ? params.waterC : 24;
      state.ballTempC = window.LabKit.lerp(state.ballTempC, targetBallC, 1 - Math.exp(-1.8 * dt));

      // Pop dent out smoothly once internal air heats past 56°C -> fully restored around 78°C
      if (state.ballTempC > 54 && state.dentAmount > 0) {
        const popRate = window.LabKit.smoothstep(54, 86, state.ballTempC) * 0.95;
        state.dentAmount = Math.max(0, state.dentAmount - popRate * dt);
      }

      const T_K = state.ballTempC + 273.15;
      const V_mL = 33.5 - state.dentAmount * 6.7; // 26.8 mL dented -> 33.5 mL round
      const V_L = V_mL / 1000;
      // Internal pressure rises slightly above atm while pushing against dent, then equilibrates once popped
      const P_kPa = 101.325 * (T_K / 297.15) * (26.8 / V_mL);

      let status = 'NORMAL';
      let statusLabel = state.dentAmount < 0.03 ? 'BÓNG ĐÃ PHỒNG TRÒN HOÀN TOÀN' : 'BÓNG ĐANG BỊ MÓP';
      let callout = `Nhiệt độ khí trong bóng: ${state.ballTempC.toFixed(1)}°C. Tăng nhiệt độ nước lên > 65°C để khí giãn nở đẩy vết lõm bung ra.`;

      if (state.dentAmount < 0.03) {
        callout = `Vết móp đã bật phồng hoàn toàn! Thể tích bóng trở lại chuẩn 33.5 mL nhờ khối khí bên trong giãn nở đẳng áp ở ${state.ballTempC.toFixed(1)}°C.`;
      } else if (state.ballTempC > 55 && params.submerged) {
        status = 'WARNING';
        statusLabel = 'ĐANG GIÃN NỞ — BẬT PHỒNG VỎ BÓNG!';
        callout = `Khí nóng (${state.ballTempC.toFixed(1)}°C) đang đẩy mạnh thành vỏ từ bên trong (đã phục hồi ${((1 - state.dentAmount) * 100).toFixed(0)}%).`;
      }

      return {
        P_kPa,
        V_L,
        T_K,
        ballTempC: state.ballTempC,
        dentAmount: state.dentAmount,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Phục hồi vết móp', value: ((1 - state.dentAmount) * 100).toFixed(0), unit: '%' },
          { label: 'Nhiệt độ nước', value: params.waterC.toFixed(0), unit: '°C' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // 1. Sleek Ceramic Laboratory Hotplate Base
      const hotplate = new THREE.Mesh(
        Kit.geo.roundedCylinder(2.15, 0.42, 0.07, 48),
        Kit.materials.brushedSteel(0x2a313c)
      );
      hotplate.position.y = -2.05;
      hotplate.receiveShadow = true;
      group.add(hotplate);

      const ceramicTop = new THREE.Mesh(
        Kit.geo.roundedCylinder(1.86, 0.08, 0.02, 48),
        new THREE.MeshStandardMaterial({ color: 0xe6e3da, roughness: 0.22, metalness: 0.05 })
      );
      ceramicTop.position.y = -1.82;
      group.add(ceramicTop);

      // Glowing heating coil ring under beaker
      const heatRingMat = new THREE.MeshStandardMaterial({
        color: 0x331814,
        emissive: 0xff3b14,
        emissiveIntensity: 0.0,
        roughness: 0.35
      });
      const heatRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.055, 12, 48), heatRingMat);
      heatRing.rotation.x = Math.PI / 2;
      heatRing.position.y = -1.78;
      group.add(heatRing);

      // 2. Borosilicate Laboratory Glass Beaker (LatheGeometry with smooth flared pour rim)
      const beakerGeo = Kit.geo.lathe([
        [0.01, -1.76], [1.44, -1.76], [1.54, -1.66], [1.56, 1.38],
        [1.68, 1.54], [1.62, 1.58], [1.48, 1.38], [1.46, -1.64], [0.01, -1.66]
      ], 56);
      const beaker = new THREE.Mesh(beakerGeo, Kit.materials.glass(0xe2f4ff, 0.24));
      group.add(beaker);

      // Graduated volume markings on beaker exterior
      const markMat = new THREE.MeshBasicMaterial({ color: 0xeef6ff, transparent: true, opacity: 0.55 });
      for (let i = 0; i < 4; i++) {
        const mRing = new THREE.Mesh(new THREE.TorusGeometry(1.565, 0.009, 6, 40, Math.PI * 0.35), markMat);
        mRing.rotation.x = Math.PI / 2;
        mRing.rotation.z = -Math.PI * 0.175;
        mRing.position.y = -1.1 + i * 0.62;
        group.add(mRing);
      }

      // 3. Shimmering Animated Water Volume inside Beaker
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x073b56,
        emissiveIntensity: 0.22,
        roughness: 0.08,
        metalness: 0.04,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.44,
        depthWrite: false
      });
      const waterBody = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.44, 2.38, 44), waterMat);
      waterBody.position.y = -0.46;
      group.add(waterBody);

      const waterTop = new THREE.Mesh(new THREE.CircleGeometry(1.44, 44), waterMat);
      waterTop.rotation.x = -Math.PI / 2;
      waterTop.position.y = 0.73;
      group.add(waterTop);

      // 4. High-Resolution Ping-Pong Ball with Real-Time Vertex Dent Deformation!
      const ballRadius = 0.68;
      const ballGeo = new THREE.SphereGeometry(ballRadius, 56, 44);
      const ballBasePos = new Float32Array(ballGeo.attributes.position.array);
      const dentDir = new THREE.Vector3(0.45, 0.52, 0.72).normalize();

      const ballMat = new THREE.MeshPhysicalMaterial({
        color: 0xf7a22d, // Classic competition orange-amber celluloid ball (high contrast!)
        roughness: 0.32,
        metalness: 0.02,
        clearcoat: 0.55,
        clearcoatRoughness: 0.25,
        transparent: true,
        opacity: 1.0
      });
      const ballMesh = new THREE.Mesh(ballGeo, ballMat);
      ballMesh.castShadow = true;
      group.add(ballMesh);

      // Subtle equatorial seam line on the ping-pong ball
      const seam = new THREE.Mesh(
        new THREE.TorusGeometry(ballRadius * 1.003, 0.008, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xd17e15, transparent: true, opacity: 0.45 })
      );
      ballMesh.add(seam);

      // Stainless-steel laboratory submerger ring/spoon
      const ladleGroup = new THREE.Group();
      const ladleRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.028, 12, 32), Kit.materials.chrome());
      ladleRing.rotation.x = Math.PI / 2;
      const handleCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.56, 0, 0),
        new THREE.Vector3(0.76, 0.55, 0),
        new THREE.Vector3(0.92, 2.25, 0),
        new THREE.Vector3(1.18, 2.55, 0)
      ]);
      const ladleHandle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 20, 0.032, 10, false), Kit.materials.chrome());
      ladleGroup.add(ladleRing, ladleHandle);
      group.add(ladleGroup);

      // Internal Gas Cloud inside the Ping-Pong Ball
      const ballCloud = new Kit.GasCloud({
        count: 75,
        moleculeRadius: 0.036,
        shape: 'sphere',
        bounds: { r: 0.52 },
        center: [0, 0, 0]
      });
      group.add(ballCloud.mesh);

      // Rising Steam & Boiling Micro-Bubbles
      const steamFX = new Kit.ParticleSystem({ count: 110, size: 0.38, opacity: 0.55, additive: true });
      group.add(steamFX.points);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'pourHot') {
            params.waterC = 92;
            params.submerged = true;
          } else if (actionId === 'dentAgain') {
            params.waterC = 22;
            state.ballTempC = 22;
            state.dentAmount = 1.0;
          }
        },
        update(params, tel, dt, elapsed, xray) {
          const heatNorm = Kit.clamp((params.waterC - 25) / 70, 0, 1);
          heatRingMat.emissiveIntensity = heatNorm * 2.2;

          // Subtle water color tint (cool blue -> warm aqua)
          waterMat.color.setRGB(
            Kit.lerp(0.22, 0.42, heatNorm),
            Kit.lerp(0.74, 0.84, heatNorm),
            Kit.lerp(0.97, 0.94, heatNorm)
          );

          // Position ball submerged in water or lifted above beaker
          const targetY = params.submerged ? (0.12 + Math.sin(elapsed * 2.3) * 0.06) : 2.15;
          ballMesh.position.y = Kit.lerp(ballMesh.position.y, targetY, 1 - Math.exp(-6 * dt));
          ballMesh.rotation.y = Math.sin(elapsed * 0.7) * 0.25;
          ladleGroup.position.y = ballMesh.position.y + 0.62;

          // Real-time Gaussian Dent Deformation on the Ping-Pong Ball Mesh!
          const pos = ballGeo.attributes.position;
          const dAmt = tel.dentAmount;
          for (let i = 0; i < pos.count; i++) {
            const bx = ballBasePos[i * 3];
            const by = ballBasePos[i * 3 + 1];
            const bz = ballBasePos[i * 3 + 2];
            // Alignment with dent direction
            const dot = (bx * dentDir.x + by * dentDir.y + bz * dentDir.z) / ballRadius;
            let disp = 0;
            if (dot > 0.32 && dAmt > 0.001) {
              const t = (dot - 0.32) / 0.68; // 0 at rim, 1 at center of dent
              // Smooth bell-shaped inward collapse with slight crisp crease ridge at edge
              const ridge = Math.sin(t * Math.PI) * 0.04 * dAmt;
              const cave = Math.pow(t, 1.65) * 0.42 * dAmt;
              disp = ridge - cave;
            }
            const factor = (ballRadius + disp) / ballRadius;
            pos.setXYZ(i, bx * factor, by * factor, bz * factor);
          }
          pos.needsUpdate = true;
          ballGeo.computeVertexNormals();

          ballMat.opacity = xray ? 0.28 : 1.0;

          // Internal gas cloud tracks ball position
          ballCloud.setBounds({ r: 0.56 - dAmt * 0.1 }, [0, ballMesh.position.y, 0]);
          ballCloud.update(dt, tel.T_K, 75, xray, 0.95);

          // Steam rising from hot water (> 50°C)
          if (params.waterC > 50) {
            const rate = Math.ceil(((params.waterC - 50) / 48) * 3);
            for (let s = 0; s < rate; s++) {
              const ang = Math.random() * Math.PI * 2;
              const rr = Math.random() * 1.15;
              steamFX.spawn(
                Math.cos(ang) * rr, 0.76, Math.sin(ang) * rr,
                (Math.random() - 0.5) * 0.25, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 0.25,
                1.5, 0.85, 0.94, 1.0
              );
            }
          }
          steamFX.step(dt, 0, 0.985);
        }
      };
    }
  };
})();