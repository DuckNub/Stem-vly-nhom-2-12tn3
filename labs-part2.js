/* ============================================================================
   LAB-12 // KHÍ LÍ TƯỞNG — FILE 3: labs-part2.js
   Phòng thí nghiệm 06 → 10 (Nồi áp suất, Bình xịt, Hũ mứt, Động cơ/Túi khí, Gói snack)
   Đặt cùng thư mục với index.html và labs-part1.js
   ============================================================================ */
(function () {
  'use strict';

  window.IDEAL_GAS_LABS = window.IDEAL_GAS_LABS || {};
  const LABS = window.IDEAL_GAS_LABS;
  const R_GAS = 8.314;

  // ==========================================================================
  // LAB 06: NỒI ÁP SUẤT NẤU NHANH HƠN (ĐỊNH LUẬT GAY-LUSSAC — ĐẲNG TÍCH)
  // ==========================================================================
  LABS.gaylussac_cooker = {
    id: 'gaylussac_cooker',
    number: '06',
    shortTitle: 'Nồi áp suất nấu nhanh hơn',
    title: 'Nồi áp suất nấu chín nhanh nhờ tăng Điểm sôi',
    law: 'Định luật Gay-Lussac (Đẳng tích)',
    lawTag: 'p / T = hằng số',
    formula: 'V = const  ⇒  T tăng → p tăng (~2 atm) → T_sôi ≈ 120°C',
    bg: 0x10141b,
    fogColor: 0x10141b,
    fogDensity: 0.018,
    camera: { theta: 0.52, phi: 1.22, radius: 7.4, target: [0, 0.25, 0] },
    summary:
      'Vung nồi khóa kín giữ thể tích không đổi. Khi đun, nhiệt độ tăng làm áp suất khí và hơi nước bên trong tăng cao (~2 atm), kéo theo nhiệt độ sôi của nước tăng lên khoảng 120°C giúp thức ăn chín nhừ rất nhanh.',
    deepPhysics:
      'Nước chỉ sôi khi áp suất hơi bão hòa bằng áp suất khí đè lên mặt thoáng. Ở nồi thường (nắp hở), áp suất cố định ở 1 atm nên nước sôi ở 100°C và không thể nóng hơn. Khi khóa kín nồi áp suất, khối khí và hơi nước bị nhốt trong thể tích cố định (đẳng tích) khiến áp suất tăng nhanh lên ~202 kPa (≈ 2 atm). Dưới áp suất này, điểm sôi của nước tăng lên ~120.2°C, làm tốc độ phản ứng làm chín thực phẩm tăng gấp 2–3 lần. Van tạ trên nắp sẽ tự rung và xì hơi để ổn định áp suất an toàn.',
    controls: [
      { id: 'heatPower', label: 'Công suất bếp từ', min: 0, max: 100, step: 2, default: 65, unit: '%', decimals: 0 },
      { id: 'lidLocked', label: 'Khóa kín vung nồi (Đẳng tích)', kind: 'toggle', default: true }
    ],
    actions: [
      { id: 'maxHeat', label: 'Đun tối đa 100%' },
      { id: 'releaseSteam', label: 'Xả van giảm áp', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Áp suất & Điểm sôi (p – T)',
      xLabel: 'T (°C)',
      yLabel: 'p (kPa)',
      xMin: 20,
      xMax: 130,
      yMin: 90,
      yMax: 225,
      curve(params) {
        const pts = [];
        for (let tc = 25; tc <= 125; tc += 4) {
          let p = 101.325 * ((tc + 273.15) / 298.15);
          if (tc > 80) {
            // Antoine-like vapor pressure contribution above 80°C
            p = Math.max(p, 101.325 * Math.exp(13.2 * (1 - 373.15 / (tc + 273.15))));
          }
          if (!params.lidLocked) p = 101.325;
          pts.push({ x: tc, y: Math.min(205, p) });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.T_K - 273.15, y: tel.P_kPa };
      }
    },
    challenge: {
      prompt: 'Khóa kín vung nồi và đun để nâng áp suất bên trong đạt mức làm việc (~200 kPa) khiến nhiệt độ sôi đạt từ 119°C trở lên (van an toàn bắt đầu xì hơi).',
      hint: 'Bật "Khóa kín vung nồi" và kéo công suất bếp từ lên trên 75%, chờ vài giây cho nồi đạt áp suất chuẩn.',
      check(params, tel) {
        const tc = tel.T_K - 273.15;
        const prog = window.LabKit.clamp((tc - 95) / 24, 0, 1);
        const passed = params.lidLocked && tc >= 119.0 && tel.P_kPa >= 192;
        return {
          progress: params.lidLocked ? prog : prog * 0.3,
          passed,
          statusText: passed ? 'Đạt chuẩn 120°C (~2 atm) — Nấu siêu tốc!' : `Nhiệt độ hiện tại: ${tc.toFixed(1)}°C (cần ≥ 119°C)`
        };
      }
    },

    compute(params, dt, state) {
      if (state.tempC === undefined) {
        state.tempC = 28;
        state.venting = 0;
        state.manualVent = 0;
      }

      const maxTemp = params.lidLocked ? 120.5 : 100.0;
      const heatRate = (params.heatPower / 100) * 18.5;
      const coolRate = (state.tempC - 25) * 0.085 + (state.manualVent > 0 ? 32 : 0);

      state.tempC += (heatRate - coolRate) * dt;
      state.tempC = window.LabKit.clamp(state.tempC, 25, maxTemp);

      if (state.manualVent > 0) {
        state.manualVent = Math.max(0, state.manualVent - dt);
      }

      const T_K = state.tempC + 273.15;
      const V_L = 6.0;

      // Pressure calculation: closed pot combines trapped heated air + steam vapor pressure up to regulator cap (203 kPa)
      let P_kPa = 101.325;
      if (params.lidLocked) {
        const dryAirP = 101.325 * (T_K / 298.15);
        const steamP = state.tempC > 75 ? 101.325 * Math.exp(13.2 * (1 - 373.15 / T_K)) : 0;
        P_kPa = Math.min(203.0, Math.max(dryAirP, steamP));
        if (state.manualVent > 0) {
          P_kPa = window.LabKit.lerp(P_kPa, 108, 0.55);
        }
      }

      // Boiling point of water as a function of current ambient pressure inside pot
      const T_boilC = 100 + 28.8 * Math.log(Math.max(1.0, P_kPa / 101.325));
      const isBoiling = state.tempC >= T_boilC - 1.2 && params.heatPower > 15;
      const autoVent = params.lidLocked && P_kPa >= 196 && params.heatPower > 25;
      state.venting = (autoVent || state.manualVent > 0) ? 1 : 0;

      let status = 'NORMAL';
      let statusLabel = 'ĐANG GIA NHIỆT NỒI';
      let callout = `Nhiệt độ trong nồi: ${state.tempC.toFixed(1)}°C · Điểm sôi nước ở áp suất này là ${T_boilC.toFixed(1)}°C.`;

      if (!params.lidLocked && isBoiling) {
        statusLabel = 'NẮP MỞ — SÔI Ở 100°C (1 ATM)';
        callout = 'Nắp không khóa kín nên hơi nước thoát tự do: áp suất giữ ở 101.3 kPa và nước chỉ sôi tối đa ở 100°C.';
      } else if (autoVent) {
        status = 'WARNING';
        statusLabel = 'ĐẠT ÁP SUẤT 2 ATM · VAN XÌ HƠI ỔN ĐỊNH';
        callout = `Khóa kín đẳng tích đã đẩy áp suất lên ${P_kPa.toFixed(0)} kPa (~2 atm), nâng nhiệt độ sôi lên ${T_boilC.toFixed(1)}°C! Van tạ đang xì hơi giữ mức an toàn.`;
      } else if (state.manualVent > 0) {
        status = 'WARNING';
        statusLabel = 'ĐANG XẢ ÁP SUẤT AN TOÀN';
        callout = 'Mở van xả nhanh giúp áp suất giảm về bằng khí quyển (101.3 kPa) trước khi mở nắp nồi.';
      }

      return {
        P_kPa,
        V_L,
        T_K,
        tempC: state.tempC,
        T_boilC,
        isBoiling,
        venting: state.venting,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Điểm sôi nước', value: T_boilC.toFixed(1), unit: '°C' },
          { label: 'Tốc độ chín', value: (Math.pow(2, (state.tempC - 100) / 10)).toFixed(1), unit: '× chuẩn' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // 1. Sleek Glass-Ceramic Induction Cooktop
      const stoveBase = new THREE.Mesh(
        Kit.geo.roundedCylinder(2.55, 0.34, 0.08, 56),
        Kit.materials.brushedSteel(0x20252e)
      );
      stoveBase.position.y = -1.92;
      stoveBase.receiveShadow = true;
      group.add(stoveBase);

      const glassTop = new THREE.Mesh(
        Kit.geo.roundedCylinder(2.38, 0.08, 0.02, 56),
        new THREE.MeshPhysicalMaterial({ color: 0x0e1116, roughness: 0.1, metalness: 0.2, clearcoat: 1.0 })
      );
      glassTop.position.y = -1.72;
      group.add(glassTop);

      // Dual glowing induction coils
      const coilMat = new THREE.MeshStandardMaterial({
        color: 0x3b120e,
        emissive: 0xff3b14,
        emissiveIntensity: 0,
        roughness: 0.3
      });
      const coil1 = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.045, 10, 52), coilMat);
      coil1.rotation.x = Math.PI / 2;
      coil1.position.y = -1.67;
      const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.04, 10, 40), coilMat);
      coil2.rotation.x = Math.PI / 2;
      coil2.position.y = -1.67;
      group.add(coil1, coil2);

      // 2. Sculpted Stainless Steel Pressure Cooker Pot (LatheGeometry)
      const steelMat = Kit.materials.brushedSteel(0xdde4ec);
      steelMat.transparent = true;
      steelMat.opacity = 1.0;

      const potGeo = Kit.geo.lathe([
        [0.01, -1.64], [1.46, -1.64], [1.62, -1.52], [1.68, -1.15],
        [1.72, 0.45], [1.74, 0.72], [1.84, 0.80], [1.84, 0.90], [1.66, 0.90]
      ], 60);
      const potMesh = new THREE.Mesh(potGeo, steelMat);
      potMesh.castShadow = true;
      group.add(potMesh);

      // Heavy Tri-ply Copper-Core Bottom Skirt
      const copperBase = new THREE.Mesh(
        Kit.geo.roundedCylinder(1.56, 0.24, 0.06, 48),
        new THREE.MeshStandardMaterial({ color: 0xc27442, metalness: 0.9, roughness: 0.24 })
      );
      copperBase.position.y = -1.52;
      group.add(copperBase);

      // Ergonomic Bakelite Side Handles (Curved tubes)
      const bakeliteMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.42, metalness: 0.08 });
      [-1, 1].forEach(side => {
        const hCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 1.68, 0.55, 0.26),
          new THREE.Vector3(side * 2.28, 0.62, 0.22),
          new THREE.Vector3(side * 2.38, 0.45, 0.0),
          new THREE.Vector3(side * 2.28, 0.28, -0.22),
          new THREE.Vector3(side * 1.68, 0.32, -0.26)
        ]);
        const handle = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 22, 0.095, 12, false), bakeliteMat);
        group.add(handle);
      });

      // Silicone Sealing Gasket Ring
      const gasket = new THREE.Mesh(
        new THREE.TorusGeometry(1.74, 0.055, 12, 56),
        new THREE.MeshStandardMaterial({ color: 0xd6401e, roughness: 0.65 })
      );
      gasket.rotation.x = Math.PI / 2;
      gasket.position.y = 0.91;
      group.add(gasket);

      // 3. Domed Locking Lid Assembly (lifts & tilts slightly when unlocked!)
      const lidGroup = new THREE.Group();
      lidGroup.position.y = 0.94;
      group.add(lidGroup);

      const lidMat = Kit.materials.chrome(0xe4ebf2);
      lidMat.transparent = true;
      lidMat.opacity = 1.0;

      const lidGeo = Kit.geo.lathe([
        [1.86, 0.0], [1.86, 0.14], [1.74, 0.26], [1.32, 0.46],
        [0.72, 0.58], [0.01, 0.62]
      ], 60);
      const lidMesh = new THREE.Mesh(lidGeo, lidMat);
      lidMesh.castShadow = true;
      lidGroup.add(lidMesh);

      // Top Locking Bridge Handle
      const bridgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.35, 0.42, 0),
        new THREE.Vector3(-0.95, 0.88, 0),
        new THREE.Vector3(0.95, 0.88, 0),
        new THREE.Vector3(1.35, 0.42, 0)
      ]);
      const bridgeHandle = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 24, 0.11, 14, false), bakeliteMat);
      lidGroup.add(bridgeHandle);

      // Brass/Chrome Weighted Regulator Jiggler Valve
      const valveStem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.32, 20),
        Kit.materials.chrome()
      );
      valveStem.position.set(0.45, 0.66, 0.45);
      lidGroup.add(valveStem);

      const jiggler = new THREE.Mesh(
        Kit.geo.lathe([
          [0.01, 0], [0.18, 0], [0.22, 0.12], [0.16, 0.34], [0.20, 0.42], [0.01, 0.44]
        ], 28),
        new THREE.MeshStandardMaterial({ color: 0xc99c52, metalness: 0.9, roughness: 0.22 })
      );
      jiggler.position.set(0.45, 0.72, 0.45);
      lidGroup.add(jiggler);

      // Pop-up Red Pressure Indicator Pin
      const popPin = new THREE.Mesh(
        Kit.geo.capsule(0.06, 0.2, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xe63925, roughness: 0.35 })
      );
      popPin.position.set(-0.55, 0.54, 0.48);
      lidGroup.add(popPin);

      // Mounted Analog Pressure Gauge on front of lid
      const dialGroup = new THREE.Group();
      dialGroup.position.set(0, 0.52, 1.18);
      dialGroup.rotation.x = -0.35;
      const dRim = new THREE.Mesh(Kit.geo.roundedCylinder(0.42, 0.15, 0.03, 32), Kit.materials.chrome());
      dRim.rotation.x = Math.PI / 2;
      const dFace = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.6 }));
      dFace.position.z = 0.08;
      const dNeedlePivot = new THREE.Group();
      dNeedlePivot.position.z = 0.095;
      const dNeedle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.015), new THREE.MeshStandardMaterial({ color: 0xd6401e }));
      dNeedle.position.y = 0.11;
      dNeedlePivot.add(dNeedle);
      dialGroup.add(dRim, dFace, dNeedlePivot);
      lidGroup.add(dialGroup);

      // 4. Boiling Broth & Soup Contents inside Pot (seen in X-Ray)
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: 0xf0a846,
        roughness: 0.15,
        clearcoat: 0.8,
        transparent: true,
        opacity: 0.52,
        depthWrite: false
      });
      const broth = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.52, 1.15, 40), waterMat);
      broth.position.y = -0.82;
      group.add(broth);

      // Pressurized Steam Molecules in headspace above broth
      const steamCloud = new Kit.GasCloud({
        count: 115,
        moleculeRadius: 0.048,
        shape: 'cylinder',
        bounds: { r: 1.52, yMin: -0.2, yMax: 1.05 },
        center: [0, 0, 0]
      });
      group.add(steamCloud.mesh);

      // High-velocity Steam Jet Particles from regulator valve
      const steamJet = new Kit.ParticleSystem({ count: 160, size: 0.42, opacity: 0.72, additive: true });
      group.add(steamJet.points);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'maxHeat') {
            params.heatPower = 100;
            params.lidLocked = true;
          } else if (actionId === 'releaseSteam') {
            state.manualVent = 2.6;
            params.heatPower = 0;
          }
        },
        update(params, tel, dt, elapsed, xray) {
          const heatNorm = params.heatPower / 100;
          coilMat.emissiveIntensity = heatNorm * 2.5;

          // Lid locked tight vs slightly ajar when unlocked
          const targetLidY = params.lidLocked ? 0.94 : 1.38;
          const targetLidRotZ = params.lidLocked ? 0 : 0.14;
          lidGroup.position.y = Kit.lerp(lidGroup.position.y, targetLidY, 1 - Math.exp(-6 * dt));
          lidGroup.rotation.z = Kit.lerp(lidGroup.rotation.z, targetLidRotZ, 1 - Math.exp(-6 * dt));

          // Pop-up safety pin rises with pressure
          const pNorm = Kit.clamp((tel.P_kPa - 101.3) / 102, 0, 1);
          popPin.position.y = 0.52 + pNorm * 0.22;

          // Analog dial needle
          dNeedlePivot.rotation.z = Kit.lerp(2.1, -2.1, pNorm);

          // Jiggler valve vibration & high-pressure steam plume!
          if (tel.venting) {
            jiggler.position.y = 0.78 + Math.abs(Math.sin(elapsed * 42)) * 0.08;
            jiggler.rotation.z = Math.sin(elapsed * 55) * 0.16;
            for (let s = 0; s < 5; s++) {
              steamJet.spawn(
                0.45 + (Math.random() - 0.5) * 0.1,
                lidGroup.position.y + 1.12,
                0.45 + (Math.random() - 0.5) * 0.1,
                (Math.random() - 0.5) * 0.65,
                3.4 + Math.random() * 1.8,
                (Math.random() - 0.5) * 0.65,
                0.95, 0.92, 0.96, 1.0
              );
            }
          } else {
            jiggler.position.y = 0.72;
            jiggler.rotation.z = 0;
            if (!params.lidLocked && tel.isBoiling) {
              // Gentle open-pot boiling steam
              for (let s = 0; s < 2; s++) {
                const ang = Math.random() * Math.PI * 2;
                steamJet.spawn(
                  Math.cos(ang) * 1.2, 1.05, Math.sin(ang) * 1.2,
                  (Math.random() - 0.5) * 0.3, 1.2 + Math.random() * 0.7, (Math.random() - 0.5) * 0.3,
                  1.4, 0.88, 0.93, 0.98
                );
              }
            }
          }
          steamJet.step(dt, 0.3, 0.98);

          // X-ray transparency
          steelMat.opacity = xray ? 0.22 : 1.0;
          lidMat.opacity = xray ? 0.28 : 1.0;
          broth.visible = xray;

          // Gas molecule cloud density scales with steam pressure
          const activeMols = Math.round(45 + pNorm * 70);
          steamCloud.update(dt, tel.T_K, activeMols, xray, 0.95);
        }
      };
    }
  };

  // ==========================================================================
  // LAB 07: BÌNH XỊT KHÍ NÉN LẠNH ĐI KHI PHUN & NỔ KHI GẦN LỬA
  // ==========================================================================
  LABS.combined_aerosol = {
    id: 'combined_aerosol',
    number: '07',
    shortTitle: 'Bình xịt lạnh đi & gần lửa',
    title: 'Bình xịt Khí nén: Lạnh toát khi phun & Nguy hiểm gần lửa',
    law: 'Định luật Kết hợp & Giãn nở khí',
    lawTag: 'pV = nRT (Đẳng tích / Đoạn nhiệt)',
    formula: 'Phun: n↓, giãn nở → T↓ (Đóng tuyết)  |  Gần lửa: V=const, T↑ → p↑↑ (Nổ)',
    bg: 0x0e131b,
    fogColor: 0x0e131b,
    fogDensity: 0.019,
    camera: { theta: 0.45, phi: 1.32, radius: 7.1, target: [0, 0.1, 0] },
    summary:
      'Bấm giữ vòi xịt lâu khiến khí nén thoát ra giãn nở đột ngột, làm giảm áp suất và nhiệt độ thân lon đến mức đóng sương giá lạnh buốt. Ngược lại, đặt lon gần nguồn lửa làm áp suất đẳng tích tăng vọt gây nổ.',
    deepPhysics:
      'Bên trong bình xịt là khí đẩy nén ở áp suất cao (~450–650 kPa) trong vỏ nhôm cứng có thể tích không đổi (V = 0.40 L). Khi bấm xịt lâu, khí giãn nở nhanh (gần đoạn nhiệt) và chất đẩy hóa hơi thu nhiệt mạnh từ vỏ lon, kéo nhiệt độ vỏ tụt xuống dưới 0°C tạo lớp sương giá trắng. Ngược lại, nếu để gần lửa (> 50°C), khí bị đốt nóng đẳng tích (p/T = const) cộng với áp suất hơi bão hòa tăng theo hàm mũ sẽ vượt ngưỡng chịu đựng 1150 kPa làm nổ tung vỏ nhôm.',
    controls: [
      { id: 'spraying', label: 'Bấm giữ vòi xịt phun khí', kind: 'toggle', default: false },
      { id: 'ambientC', label: 'Nhiệt độ môi trường / Gần lửa', min: 15, max: 110, step: 1, default: 25, unit: '°C', decimals: 0 }
    ],
    actions: [
      { id: 'sprayFreeze', label: 'Xịt liên tục tạo sương giá' },
      { id: 'nearFlame', label: 'Đặt gần lửa 98°C', secondary: true },
      { id: 'freshCan', label: 'Thay bình xịt mới', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Áp suất theo Nhiệt độ thân lon (p – T)',
      xLabel: 'T (°C)',
      yLabel: 'p (kPa)',
      xMin: -15,
      xMax: 110,
      yMin: 100,
      yMax: 1250,
      curve(params, tel, state) {
        const fill = state.fillFrac !== undefined ? state.fillFrac : 1.0;
        const pts = [];
        for (let tc = -10; tc <= 105; tc += 5) {
          const p = (101.3 + 480 * fill * ((tc + 273.15) / 298.15)) * (tc > 45 ? Math.exp((tc - 45) * 0.0135) : 1);
          pts.push({ x: tc, y: Math.min(1250, p) });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.canTempC, y: tel.P_kPa };
      }
    },
    challenge: {
      prompt: 'Bấm giữ vòi xịt phun khí nén liên tục để quan sát hiện tượng giãn nở làm lạnh, hạ nhiệt độ thân lon xuống dưới 4°C (sương giá bám trắng vỏ lon).',
      hint: 'Giữ nhiệt độ môi trường bình thường (~25°C) và bật "Bấm giữ vòi xịt phun khí" trong vài giây.',
      check(params, tel) {
        const prog = window.LabKit.clamp((25 - tel.canTempC) / 21, 0, 1);
        const passed = tel.canTempC <= 4.0 && !tel.exploded;
        return {
          progress: prog,
          passed,
          statusText: passed ? 'Thân lon lạnh buốt đóng sương giá!' : `Nhiệt độ lon: ${tel.canTempC.toFixed(1)}°C (cần ≤ 4°C)`
        };
      }
    },

    compute(params, dt, state) {
      if (state.canTempC === undefined) {
        state.canTempC = 25;
        state.fillFrac = 1.0;
        state.exploded = false;
        state.justExploded = false;
      }

      if (!state.exploded) {
        if (params.spraying && state.fillFrac > 0.08) {
          // Rapid expansion + vaporization cooling
          state.fillFrac = Math.max(0.08, state.fillFrac - dt * 0.075);
          state.canTempC -= dt * 7.2;
          state.canTempC = Math.max(-9.5, state.canTempC);
        } else {
          // Heat exchange toward ambient / fire temperature
          const rate = params.ambientC > 45 ? 0.55 : 0.28;
          state.canTempC = window.LabKit.lerp(state.canTempC, params.ambientC, 1 - Math.exp(-rate * dt));
        }
      }

      const T_K = state.canTempC + 273.15;
      const V_L = 0.40;
      const vaporBoost = state.canTempC > 45 ? Math.exp((state.canTempC - 45) * 0.0135) : 1.0;
      let P_kPa = 101.325 + 480 * state.fillFrac * (T_K / 298.15) * vaporBoost;

      if (P_kPa >= 1150 && !state.exploded) {
        state.exploded = true;
        state.justExploded = true;
      }
      if (state.exploded) {
        P_kPa = 101.325;
      }

      const frostLevel = window.LabKit.clamp((12 - state.canTempC) / 16, 0, 1);

      let status = 'NORMAL';
      let statusLabel = 'BÌNH XỊT Ở TRẠNG THÁI ỔN ĐỊNH';
      let callout = `Áp suất khí nén trong lon: ${P_kPa.toFixed(0)} kPa · Lượng khí còn lại: ${(state.fillFrac * 100).toFixed(0)}%.`;

      if (state.exploded) {
        status = 'CRITICAL';
        statusLabel = 'BÌNH XỊT ĐÃ PHÁT NỔ DO NHIỆT ĐỘ CAO!';
        callout = 'Đặt bình xịt gần lửa làm khí nén nóng lên đẳng tích, áp suất vượt ngưỡng 1150 kPa xé rách vỏ nhôm! Bấm "Thay bình xịt mới" để thử lại.';
      } else if (state.canTempC > 50) {
        status = 'CRITICAL';
        statusLabel = 'NGUY HIỂM: VƯỢT NGƯỠNG AN TOÀN 50°C!';
        callout = `Thân lon đã nóng tới ${state.canTempC.toFixed(1)}°C, áp suất tăng vọt lên ${P_kPa.toFixed(0)} kPa (ngưỡng nổ: 1150 kPa). Cấm để gần lửa!`;
      } else if (params.spraying && state.fillFrac > 0.09) {
        status = frostLevel > 0.35 ? 'WARNING' : 'NORMAL';
        statusLabel = frostLevel > 0.35 ? 'ĐÓNG SƯƠNG GIÁ LẠNH BUỐT!' : 'ĐANG PHUN — GIÃN NỞ HẠ NHIỆT';
        callout = `Khí thoát ra giãn nở đột ngột lấy nhiệt từ thân lon → nhiệt độ tụt còn ${state.canTempC.toFixed(1)}°C (độ bám sương giá: ${(frostLevel * 100).toFixed(0)}%).`;
      }

      return {
        P_kPa,
        V_L,
        T_K,
        canTempC: state.canTempC,
        fillFrac: state.fillFrac,
        frostLevel,
        exploded: state.exploded,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Lượng khí nén', value: (state.fillFrac * 100).toFixed(0), unit: '%' },
          { label: 'Độ phủ sương giá', value: (frostLevel * 100).toFixed(0), unit: '%' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // Studio lab bench top
      const bench = new THREE.Mesh(
        Kit.geo.roundedCylinder(3.4, 0.28, 0.06, 56),
        Kit.materials.brushedSteel(0x232933)
      );
      bench.position.y = -2.18;
      bench.receiveShadow = true;
      group.add(bench);

      // Main Aerosol Can Group
      const canGroup = new THREE.Group();
      group.add(canGroup);

      // Cylindrical Labelled Body
      const bodyMat = new THREE.MeshStandardMaterial({
        map: Kit.textures.aerosolLabel(),
        metalness: 0.62,
        roughness: 0.28,
        transparent: true,
        opacity: 1.0
      });
      const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 3.05, 56, 1, false), bodyMat);
      canBody.position.y = -0.45;
      canBody.castShadow = true;
      canGroup.add(canBody);

      // Brushed Aluminum Domed Shoulder & Bottom Rim (LatheGeometry)
      const metalMat = Kit.materials.chrome(0xdce3ec);
      metalMat.transparent = true;
      metalMat.opacity = 1.0;

      const domeGeo = Kit.geo.lathe([
        [0.92, 1.07], [0.95, 1.12], [0.90, 1.24], [0.72, 1.48],
        [0.44, 1.66], [0.34, 1.72], [0.34, 1.84], [0.22, 1.84]
      ], 48);
      const canDome = new THREE.Mesh(domeGeo, metalMat);
      canGroup.add(canDome);

      const bottomRim = new THREE.Mesh(new THREE.TorusGeometry(0.90, 0.045, 12, 48), metalMat);
      bottomRim.rotation.x = Math.PI / 2;
      bottomRim.position.y = -1.98;
      canGroup.add(bottomRim);

      // Frost Ice Crystal Overlay Sleeve (fades in when cold!)
      const frostMat = new THREE.MeshStandardMaterial({
        map: Kit.textures.frost(),
        color: 0xe6f8ff,
        emissive: 0x3b8ea8,
        emissiveIntensity: 0.25,
        roughness: 0.72,
        metalness: 0.05,
        transparent: true,
        opacity: 0.0,
        depthWrite: false
      });
      const frostSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.935, 0.935, 3.02, 48, 1, true), frostMat);
      frostSleeve.position.y = -0.45;
      canGroup.add(frostSleeve);

      // Sculpted Spray Actuator Cap (depresses when spraying)
      const capGroup = new THREE.Group();
      capGroup.position.y = 1.94;
      const capBody = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.28, 0.36, 0.05, 32),
        new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.35 })
      );
      const nozzleTip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.14, 16),
        new THREE.MeshStandardMaterial({ color: 0xd6401e, roughness: 0.3 })
      );
      nozzleTip.rotation.z = Math.PI / 2;
      nozzleTip.position.set(0.26, 0.04, 0);
      capGroup.add(capBody, nozzleTip);
      canGroup.add(capGroup);

      // Internal Dip Tube (visible in X-ray)
      const dipTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 3.65, 12),
        new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.65 })
      );
      dipTube.position.y = -0.1;
      canGroup.add(dipTube);

      // Side Bunsen Heat Source Burner (ignites when ambientC > 40°C)
      const burnerGroup = new THREE.Group();
      burnerGroup.position.set(-2.05, -2.02, 0.35);
      const bBase = new THREE.Mesh(Kit.geo.roundedCylinder(0.55, 0.16, 0.04, 32), Kit.materials.brushedSteel(0x3a424d));
      const bTube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.05, 24), Kit.materials.chrome(0xc89a4e));
      bTube.position.y = 0.58;
      const flameOut = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.05, 20),
        new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      flameOut.position.set(0.18, 1.48, -0.05);
      flameOut.rotation.z = -0.35;
      const flameIn = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.62, 16),
        new THREE.MeshBasicMaterial({ color: 0x80d4ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      flameIn.position.set(0.12, 1.32, -0.04);
      flameIn.rotation.z = -0.35;
      const fireLight = new THREE.PointLight(0xff7722, 0, 8);
      fireLight.position.set(0.25, 1.6, 0);
      burnerGroup.add(bBase, bTube, flameOut, flameIn, fireLight);
      group.add(burnerGroup);

      // Internal Gas Cloud
      const canCloud = new Kit.GasCloud({
        count: 110,
        moleculeRadius: 0.042,
        shape: 'cylinder',
        bounds: { r: 0.82, yMin: -1.85, yMax: 1.0 },
        center: [0, 0, 0]
      });
      canGroup.add(canCloud.mesh);

      // Spray Mist, Cold Vapor & Explosion Particles
      const sprayFX = new Kit.ParticleSystem({ count: 180, size: 0.28, opacity: 0.72, additive: true });
      group.add(sprayFX.points);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'sprayFreeze') {
            params.ambientC = 25;
            params.spraying = true;
          } else if (actionId === 'nearFlame') {
            params.spraying = false;
            params.ambientC = 102;
          } else if (actionId === 'freshCan') {
            state.exploded = false;
            state.justExploded = false;
            state.canTempC = 25;
            state.fillFrac = 1.0;
            params.spraying = false;
            params.ambientC = 25;
          }
        },
        update(params, tel, dt, elapsed, xray, state) {
          // Nozzle actuation & pressurized spray cone
          const activeSpray = params.spraying && tel.fillFrac > 0.09 && !tel.exploded;
          capGroup.position.y = Kit.lerp(capGroup.position.y, activeSpray ? 1.84 : 1.94, 1 - Math.exp(-16 * dt));

          if (activeSpray) {
            for (let s = 0; s < 6; s++) {
              sprayFX.spawn(
                0.34, 1.88, 0,
                4.2 + Math.random() * 2.2,
                (Math.random() - 0.5) * 1.15,
                (Math.random() - 0.5) * 1.15,
                0.58, 0.78, 0.95, 1.0
              );
            }
          }

          // Cold sinking mist when frosted
          if (tel.frostLevel > 0.25 && !tel.exploded) {
            const ang = Math.random() * Math.PI * 2;
            sprayFX.spawn(
              Math.cos(ang) * 0.98, -0.3 + Math.random() * 1.2, Math.sin(ang) * 0.98,
              Math.cos(ang) * 0.25, -0.85, Math.sin(ang) * 0.25,
              1.1, 0.72, 0.93, 1.0
            );
          }

          // Side fire burner intensity
          const fireNorm = Kit.clamp((params.ambientC - 38) / 62, 0, 1);
          const flick = 0.88 + Math.sin(elapsed * 34) * 0.12;
          burnerGroup.visible = fireNorm > 0.01;
          flameOut.scale.set(0.6 + fireNorm * 0.7, (0.35 + fireNorm * 1.1) * flick, 0.6 + fireNorm * 0.7);
          flameIn.scale.set(0.6 + fireNorm * 0.6, (0.35 + fireNorm * 0.95) * flick, 0.6 + fireNorm * 0.6);
          fireLight.intensity = fireNorm * 3.4 * flick;

          // Can bulge & rumble near burst pressure, or exploded state
          if (tel.exploded) {
            canBody.scale.set(1.24, 0.92, 1.18);
            canDome.position.set(0.35, 0.55, -0.2);
            canDome.rotation.z = -0.58;
            capGroup.position.set(0.85, 2.35, -0.35);
            capGroup.rotation.z = -0.95;
            if (state.justExploded) {
              state.justExploded = false;
              for (let i = 0; i < 65; i++) {
                const a = Math.random() * Math.PI * 2;
                const up = (Math.random() - 0.2) * 5;
                sprayFX.spawn(
                  0, 0.2, 0,
                  Math.cos(a) * (3 + Math.random() * 4.5), up, Math.sin(a) * (3 + Math.random() * 4.5),
                  1.0, 1.0, 0.55 + Math.random() * 0.3, 0.16
                );
              }
            }
          } else {
            const stress = Kit.clamp((tel.P_kPa - 700) / 450, 0, 1);
            const shake = stress > 0.25 ? Math.sin(elapsed * 58) * stress * 0.045 : 0;
            canGroup.position.set(shake, 0, shake * 0.5);
            canBody.scale.set(1 + stress * 0.06, 1, 1 + stress * 0.06);
            canDome.position.set(0, 0, 0);
            canDome.rotation.z = 0;
            capGroup.rotation.z = 0;
            bodyMat.emissive.setRGB(stress * 0.35, stress * 0.06, 0);
          }

          frostMat.opacity = tel.exploded ? 0 : tel.frostLevel * 0.88;
          bodyMat.opacity = xray ? 0.24 : 1.0;
          metalMat.opacity = xray ? 0.28 : 1.0;
          dipTube.visible = xray;

          sprayFX.step(dt, -0.25, 0.96);

          // Update internal gas cloud
          const activeMols = tel.exploded ? 12 : Math.round(18 + tel.fillFrac * 92);
          canCloud.update(dt, tel.T_K, activeMols, xray, 0.94);
        }
      };
    }
  };

  // ==========================================================================
  // LAB 08: HŨ THỦY TINH / LỌ MỨT KHÓ MỞ KHI LẤY TỪ TỦ LẠNH (GAY-LUSSAC)
  // ==========================================================================
  LABS.gaylussac_jar = {
    id: 'gaylussac_jar',
    number: '08',
    shortTitle: 'Hũ mứt tủ lạnh khó mở',
    title: 'Hũ mứt tủ lạnh khó mở & Mẹo dội Nước nóng',
    law: 'Định luật Gay-Lussac (Đẳng tích)',
    lawTag: 'p / T = hằng số',
    formula: 'T↓ ⇒ p_trong < p_kq  ⇒  F_ép = (p_kq − p_trong) · S',
    bg: 0x0f141c,
    fogColor: 0x0f141c,
    fogDensity: 0.019,
    camera: { theta: 0.48, phi: 1.24, radius: 6.9, target: [0, 0.15, 0] },
    summary:
      'Khoảng không khí kín phía trên mặt mứt bị lạnh đi trong tủ lạnh khiến áp suất tụt thấp hơn khí quyển bên ngoài, ép chặt nắp sắt vào miệng lọ. Chỉ cần dội nước nóng lên nắp để khí nóng lên là mở ra nhẹ tênh.',
    deepPhysics:
      'Lọ mứt đóng nắp kín ở nhiệt độ phòng (~25°C, p₀ = 101.3 kPa). Khi để trong tủ lạnh 4°C, lớp không khí kẹt trong khoảng trống cố định trên mặt mứt nguội đi đẳng tích theo định luật Gay-Lussac: p_trong = 101.3 × (277.15 / 298.15) ≈ 94.2 kPa. Độ chênh áp Δp ≈ 7.1 kPa tác dụng lên diện tích mặt nắp (S ≈ 45 cm²) tạo ra lực nén khí quyển hơn 32 N (tương đương vật nặng ~3.3 kg đè lên nắp) cộng thêm gioăng cao su co cứng. Dội nước nóng (60–80°C) làm khí bên trong giãn nở tăng áp suất vượt 101.3 kPa và làm nắp kim loại nở nhẹ giúp mở nắp dễ dàng.',
    controls: [
      { id: 'waterC', label: 'Nhiệt độ nước dội / Môi trường', min: 2, max: 85, step: 1, default: 4, unit: '°C', decimals: 0 },
      { id: 'pourWater', label: 'Mở vòi dội nước lên nắp', kind: 'toggle', default: false }
    ],
    actions: [
      { id: 'tryOpen', label: 'Thử vặn mở nắp hũ' },
      { id: 'chillAgain', label: 'Cất lại vào tủ lạnh 4°C', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Đẳng tích không khí cổ lọ (p – T)',
      xLabel: 'T (K)',
      yLabel: 'p (kPa)',
      xMin: 270,
      xMax: 355,
      yMin: 88,
      yMax: 120,
      curve() {
        const pts = [];
        for (let T = 274; T <= 350; T += 4) {
          pts.push({ x: T, y: 101.325 * (T / 298.15) });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.T_K, y: tel.P_kPa };
      }
    },
    challenge: {
      prompt: 'Làm ấm phần khí trên mặt mứt bằng cách dội nước nóng lên nắp cho đến khi áp suất trong lọ ≥ 101 kPa, sau đó bấm "Thử vặn mở nắp hũ" để bật mở nắp thành công!',
      hint: 'Kéo Nhiệt độ nước lên > 55°C, bật "Mở vòi dội nước lên nắp" chờ áp suất cân bằng rồi bấm "Thử vặn mở nắp hũ".',
      check(params, tel) {
        const pressProg = window.LabKit.clamp((tel.P_kPa - 94.2) / 7.2, 0, 0.75);
        const passed = !!tel.isOpen;
        return {
          progress: passed ? 1 : pressProg,
          passed,
          statusText: passed ? 'Đã bật mở nắp hũ mứt nhẹ tênh!' : (tel.P_kPa >= 100.5 ? 'Áp suất đã cân bằng — Hãy bấm "Thử vặn mở nắp"!' : `p_trong = ${tel.P_kPa.toFixed(1)} kPa (cần ≥ 100.5 kPa)`)
        };
      }
    },

    compute(params, dt, state) {
      if (state.airTempC === undefined) {
        state.airTempC = 4.0;
        state.isOpen = false;
        state.strainTimer = 0;
        state.openAnim = 0;
      }

      if (!state.isOpen) {
        const targetC = params.pourWater ? params.waterC : (params.waterC < 15 ? params.waterC : 20);
        const heatTransfer = params.pourWater ? 1.45 : 0.16;
        state.airTempC = window.LabKit.lerp(state.airTempC, targetC, 1 - Math.exp(-heatTransfer * dt));
      }

      if (state.strainTimer > 0) {
        state.strainTimer = Math.max(0, state.strainTimer - dt);
      }
      state.openAnim = window.LabKit.lerp(state.openAnim, state.isOpen ? 1 : 0, 1 - Math.exp(-5.5 * dt));

      const T_K = state.airTempC + 273.15;
      const V_L = 0.12; // 120 mL headspace above strawberry jam
      const P_kPa = state.isOpen ? 101.325 : 101.325 * (T_K / 298.15);

      const dP = Math.max(0, 101.325 - P_kPa); // Vacuum clamping pressure
      const lidArea = 0.0046; // m^2 (~7.6 cm diameter)
      const clampForceN = dP * 1000 * lidArea;

      let status = 'NORMAL';
      let statusLabel = state.isOpen ? 'NẮP HŨ ĐÃ MỞ THÀNH CÔNG!' : 'ÁP SUẤT CÂN BẰNG — DỄ MỞ';
      let callout = `Nhiệt độ khí cổ lọ: ${state.airTempC.toFixed(1)}°C · Áp suất trong lọ: ${P_kPa.toFixed(1)} kPa.`;

      if (state.isOpen) {
        callout = 'Áp suất trong hũ đã cân bằng với khí quyển bên ngoài (101.3 kPa), lực ép chân không biến mất → mở nắp nhẹ tênh!';
      } else if (state.strainTimer > 0) {
        status = 'CRITICAL';
        statusLabel = 'KẸT CỨNG! KHÔNG THỂ VẶN MỞ NẮP!';
        callout = `Không khí bên ngoài (101.3 kPa) đang ép nắp chặt với lực ${clampForceN.toFixed(1)} N do p_trong chỉ có ${P_kPa.toFixed(1)} kPa. Hãy dội nước nóng lên nắp!`;
      } else if (P_kPa < 99.5) {
        status = 'WARNING';
        statusLabel = `NẮP BỊ ÉP CHẶT (${clampForceN.toFixed(1)} N)`;
        callout = `Khí cổ lọ lạnh (${state.airTempC.toFixed(1)}°C) làm p_trong = ${P_kPa.toFixed(1)} kPa < 101.3 kPa → khí quyển đè chặt nắp xuống miệng lọ.`;
      } else {
        callout = `Nhiệt độ khí cổ lọ đã tăng lên ${state.airTempC.toFixed(1)}°C (p = ${P_kPa.toFixed(1)} kPa) — bấm "Thử vặn mở nắp hũ" ngay!`;
      }

      return {
        P_kPa,
        V_L,
        T_K,
        airTempC: state.airTempC,
        clampForceN,
        isOpen: state.isOpen,
        openAnim: state.openAnim,
        strainTimer: state.strainTimer,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Lực khí quyển ép nắp', value: clampForceN.toFixed(1), unit: 'N' },
          { label: 'Trạng thái nắp', value: state.isOpen ? 'ĐÃ MỞ' : (P_kPa < 99.5 ? 'KẸT CHẶT' : 'SẴN SÀNG'), unit: '' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // Kitchen countertop stone slab
      const counter = new THREE.Mesh(
        Kit.geo.roundedCylinder(3.3, 0.3, 0.06, 56),
        Kit.materials.brushedSteel(0x28303b)
      );
      counter.position.y = -2.08;
      counter.receiveShadow = true;
      group.add(counter);

      // 1. Thick Borosilicate Glass Jam Jar (LatheGeometry with smooth rounded shoulder & threaded neck)
      const jarGeo = Kit.geo.lathe([
        [0.01, -1.92], [1.12, -1.92], [1.26, -1.78], [1.28, 0.38],
        [1.18, 0.72], [0.94, 0.96], [0.92, 1.24], [0.96, 1.28], [0.88, 1.32], [0.85, 0.96]
      ], 56);
      const glassMat = Kit.materials.glass(0xe6f5ff, 0.28);
      const jarMesh = new THREE.Mesh(jarGeo, glassMat);
      group.add(jarMesh);

      // Glass threads on jar neck
      for (let i = 0; i < 2; i++) {
        const thr = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.025, 10, 44), glassMat);
        thr.rotation.x = Math.PI / 2;
        thr.position.y = 1.04 + i * 0.14;
        group.add(thr);
      }

      // 2. Rich Textured Strawberry Jam Fill inside Jar (leaves clear headspace from y=0.25 to y=1.28!)
      const jamMat = new THREE.MeshPhysicalMaterial({
        map: Kit.textures.jam(),
        roughness: 0.18,
        metalness: 0.02,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
        transparent: true,
        opacity: 0.95
      });
      const jamBody = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.16, 2.04, 48), jamMat);
      jamBody.position.y = -0.82;
      group.add(jamBody);

      // Glossy jam meniscus top surface
      const jamTop = new THREE.Mesh(
        new THREE.CircleGeometry(1.18, 48),
        new THREE.MeshPhysicalMaterial({ color: 0x7d1024, roughness: 0.1, clearcoat: 1.0 })
      );
      jamTop.rotation.x = -Math.PI / 2;
      jamTop.position.y = 0.205;
      group.add(jamTop);

      // Subtle cold condensation frost ring on jar glass when cold
      const chillMat = new THREE.MeshStandardMaterial({
        map: Kit.textures.frost(),
        color: 0xdff6ff,
        transparent: true,
        opacity: 0.35,
        depthWrite: false
      });
      const chillCoat = new THREE.Mesh(new THREE.CylinderGeometry(1.29, 1.29, 2.05, 48, 1, true), chillMat);
      chillCoat.position.y = -0.72;
      group.add(chillCoat);

      // 3. Gold/Brass Twist-Off Metal Lid with Center Vacuum Safety Button
      const lidGroup = new THREE.Group();
      lidGroup.position.y = 1.24;
      group.add(lidGroup);

      const lidMat = new THREE.MeshStandardMaterial({
        color: 0xd8a848,
        map: Kit.textures.brushedMetal(),
        metalness: 0.86,
        roughness: 0.24,
        transparent: true,
        opacity: 1.0
      });
      const lidBody = new THREE.Mesh(
        Kit.geo.lathe([
          [1.04, -0.22], [1.05, 0.12], [0.98, 0.20], [0.42, 0.21], [0.01, 0.20]
        ], 52),
        lidMat
      );
      lidBody.castShadow = true;
      lidGroup.add(lidBody);

      // Knurled grip ribs around lid edge
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), lidMat);
        lug.position.set(Math.cos(a) * 1.045, -0.05, Math.sin(a) * 1.045);
        lidGroup.add(lug);
      }

      // Vacuum Pop-Button at center of lid (sunken concave when vacuum-sealed, popped up when equalized!)
      const safetyBtn = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.32, 0.07, 0.02, 32),
        new THREE.MeshStandardMaterial({ color: 0xb82e24, metalness: 0.4, roughness: 0.32 })
      );
      safetyBtn.position.y = 0.20;
      lidGroup.add(safetyBtn);

      // 4. Curved Stainless Kitchen Tap Spout above Jar (for pouring hot water)
      const tapGroup = new THREE.Group();
      const tapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, 2.95, 0),
        new THREE.Vector3(-1.1, 3.15, 0),
        new THREE.Vector3(-0.18, 2.95, 0),
        new THREE.Vector3(0.0, 2.55, 0)
      ]);
      const tapPipe = new THREE.Mesh(new THREE.TubeGeometry(tapCurve, 26, 0.11, 16, false), Kit.materials.chrome());
      tapGroup.add(tapPipe);
      group.add(tapGroup);

      // Shimmering pouring water stream cylinder
      const streamMat = new THREE.MeshPhysicalMaterial({
        color: 0x7dd3fc,
        emissive: 0x164e63,
        emissiveIntensity: 0.25,
        roughness: 0.06,
        transparent: true,
        opacity: 0.62
      });
      const waterStream = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 1.25, 20), streamMat);
      waterStream.position.set(0, 1.98, 0);
      waterStream.visible = false;
      group.add(waterStream);

      // 5. Opposing 3D Force Vectors: External Atmospheric Pressure DOWN vs Internal Headspace Pressure UP
      const arrowAtmL = new Kit.ForceArrow(0xff6b42, 0.045);
      const arrowAtmR = new Kit.ForceArrow(0xff6b42, 0.045);
      const arrowIn = new Kit.ForceArrow(0x22d3ee, 0.05);
      group.add(arrowAtmL.group, arrowAtmR.group, arrowIn.group);

      // Headspace Air Molecule Cloud (trapped between jam surface y=0.22 and lid y=1.22)
      const headCloud = new Kit.GasCloud({
        count: 85,
        moleculeRadius: 0.042,
        shape: 'cylinder',
        bounds: { r: 0.84, yMin: 0.28, yMax: 1.18 },
        center: [0, 0, 0]
      });
      group.add(headCloud.mesh);

      // Hot water splash & rising steam particles
      const waterFX = new Kit.ParticleSystem({ count: 130, size: 0.28, opacity: 0.65, additive: true });
      group.add(waterFX.points);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'tryOpen') {
            const T_K = state.airTempC + 273.15;
            const P_in = 101.325 * (T_K / 298.15);
            if (P_in >= 99.6) {
              state.isOpen = true;
              params.pourWater = false;
            } else {
              state.strainTimer = 1.3;
            }
          } else if (actionId === 'chillAgain') {
            state.isOpen = false;
            state.airTempC = 4.0;
            params.waterC = 4;
            params.pourWater = false;
          }
        },
        update(params, tel, dt, elapsed, xray) {
          // Condensation frost fades away as jar warms up
          chillMat.opacity = Kit.clamp((15 - tel.airTempC) / 14, 0, 0.45);

          // Lid animation: straining jitter when stuck, smooth twist-and-lift when opened
          const strainShake = tel.strainTimer > 0 ? Math.sin(elapsed * 50) * 0.08 : 0;
          lidGroup.position.y = 1.24 + tel.openAnim * 1.05;
          lidGroup.rotation.y = tel.openAnim * 2.8 + strainShake;
          lidGroup.rotation.z = tel.openAnim * 0.16;

          // Safety vacuum dimple pops UP once P >= 99.6 kPa
          safetyBtn.position.y = (tel.P_kPa >= 99.6 || tel.isOpen) ? 0.225 : 0.175;
          safetyBtn.material.color.setHex((tel.P_kPa >= 99.6 || tel.isOpen) ? 0x22c55e : 0xb82e24);

          // Pouring hot water stream & steam
          const pouring = params.pourWater && !tel.isOpen;
          waterStream.visible = pouring;
          if (pouring) {
            const warm = Kit.clamp((params.waterC - 30) / 55, 0, 1);
            streamMat.color.setRGB(Kit.lerp(0.42, 0.82, warm), Kit.lerp(0.82, 0.94, warm), 1.0);
            for (let s = 0; s < 4; s++) {
              const a = Math.random() * Math.PI * 2;
              waterFX.spawn(
                Math.cos(a) * 0.85, 1.44, Math.sin(a) * 0.85,
                Math.cos(a) * (0.6 + Math.random() * 0.5), 0.35, Math.sin(a) * (0.6 + Math.random() * 0.5),
                0.55, 0.72, 0.92, 1.0
              );
            }
            if (params.waterC > 48) {
              waterFX.spawn(
                (Math.random() - 0.5) * 1.4, 1.5, (Math.random() - 0.5) * 1.4,
                (Math.random() - 0.5) * 0.3, 1.2 + Math.random() * 0.6, (Math.random() - 0.5) * 0.3,
                1.2, 0.94, 0.96, 1.0
              );
            }
          }
          waterFX.step(dt, -1.8, 0.97);

          // Opposing pressure vectors
          const showVec = !tel.isOpen;
          const atmLen = 1.25;
          const inLen = Kit.clamp(1.25 * (tel.P_kPa / 101.325), 0.7, 1.65);
          arrowAtmL.setVector(new THREE.Vector3(-0.72, 2.65, 0), new THREE.Vector3(0, -1, 0), showVec ? atmLen : 0);
          arrowAtmR.setVector(new THREE.Vector3(0.72, 2.65, 0), new THREE.Vector3(0, -1, 0), showVec ? atmLen : 0);
          arrowIn.setVector(new THREE.Vector3(0, 0.38, 0), new THREE.Vector3(0, 1, 0), showVec ? inLen * 0.72 : 0);

          // X-ray transparency
          lidMat.opacity = xray ? 0.35 : 1.0;
          jamMat.opacity = xray ? 0.35 : 0.95;

          // Update headspace gas cloud
          headCloud.setBounds({ r: 0.84, yMin: 0.28, yMax: tel.isOpen ? 1.85 : 1.16 }, [0, 0, 0]);
          headCloud.update(dt, tel.T_K, 85, true, xray ? 0.96 : 0.65);
        }
      };
    }
  };

  // ==========================================================================
  // LAB 09: XI-LANH ĐỘNG CƠ ĐỐT TRONG 4 KỲ & TÚI KHÍ Ô TÔ (pV = nRT)
  // ==========================================================================
  LABS.eos_engine = {
    id: 'eos_engine',
    number: '09',
    shortTitle: 'Động cơ đốt trong & Túi khí',
    title: 'Động cơ đốt trong 4 kỳ & Túi khí Ô tô',
    law: 'Phương trình trạng thái Khí lí tưởng',
    lawTag: 'p · V = n · R · T',
    formula: 'p · V = n · R · T   (Nổ nhiên liệu T↑↑  |  Túi khí n↑↑)',
    bg: 0x0e1117,
    fogColor: 0x0e1117,
    fogDensity: 0.017,
    camera: { theta: 0.42, phi: 1.32, radius: 7.8, target: [0, 0.05, 0] },
    summary:
      'Trong xi-lanh động cơ, pít-tông nén mạnh hỗn hợp xăng–không khí rồi bugi đánh lửa đốt cháy: nhiệt độ tăng vọt đẩy áp suất đạt cực đại sinh công quay trục khuỷu. Với túi khí ô tô, phản ứng hóa học sinh lượng khí N₂ (n tăng đột biến) bơm phồng túi trong vài chục mili-giây.',
    deepPhysics:
      'Cả hai ứng dụng đều minh họa hoàn hảo phương trình trạng thái pV = nRT: (1) Trong động cơ 4 kỳ (Nạp → Nén → Nổ → Xả), ở cuối kỳ Nén thể tích giảm 9 lần, khi bugi đánh lửa nhiệt độ tăng vọt lên > 2000 K làm áp suất khí đốt tăng cực đại (~3500–4500 kPa) đẩy mạnh pít-tông sinh công cơ học. (2) Trong túi khí ô tô, va chạm kích nổ viên NaN₃ giải phóng nhanh ~2.4 mol khí N₂ nóng (2NaN₃ → 2Na + 3N₂), số mol n tăng đột ngột làm thể tích túi phồng đạt ~60 L chỉ trong ~35 ms để bảo vệ người lái.',
    controls: [
      { id: 'rpm', label: 'Tốc độ mô phỏng động cơ', min: 0, max: 120, step: 2, default: 34, unit: 'v/p', decimals: 0 },
      { id: 'crankDeg', label: 'Góc trục khuỷu (Khi dừng = 0)', min: 0, max: 720, step: 2, default: 180, unit: '°', decimals: 0 },
      { id: 'airbagMode', label: 'Chế độ Túi khí Ô tô (n↑↑)', kind: 'toggle', default: false }
    ],
    actions: [
      { id: 'jumpIgnition', label: 'Nhảy tới kỳ Nổ (Bugi đánh lửa)' },
      { id: 'deployAirbag', label: 'Kích nổ Túi khí Ô tô', secondary: true }
    ],
    graph: {
      title: 'Chu trình Otto (p – V) / Túi khí',
      xLabel: 'V (L)',
      yLabel: 'p (kPa)',
      xMin: 0.0,
      xMax: 0.60,
      yMin: 0,
      yMax: 4200,
      curve(params) {
        if (params.airbagMode) {
          // Simple inflation curve mapped cleanly inside graph bounds
          const pts = [];
          for (let i = 0; i <= 25; i++) {
            const frac = i / 25;
            pts.push({ x: 0.05 + frac * 0.50, y: 120 + Math.sin(frac * Math.PI) * 1850 });
          }
          return pts;
        }
        // Ideal Otto Cycle loop (V_tdc = 0.06 L, V_bdc = 0.54 L)
        const pts = [];
        // 1->2 Compression (0.54 -> 0.06)
        for (let i = 0; i <= 18; i++) {
          const v = 0.54 - (i / 18) * 0.48;
          pts.push({ x: v, y: 101.3 * Math.pow(0.54 / v, 1.32) });
        }
        // 2->3 Constant-V Ignition
        pts.push({ x: 0.06, y: 3850 });
        // 3->4 Power Expansion (0.06 -> 0.54)
        for (let i = 1; i <= 18; i++) {
          const v = 0.06 + (i / 18) * 0.48;
          pts.push({ x: v, y: 3850 * Math.pow(0.06 / v, 1.32) });
        }
        // 4->1 Exhaust back to atm
        pts.push({ x: 0.54, y: 101.3 });
        return pts;
      },
      point(params, tel) {
        if (params.airbagMode) {
          return { x: 0.05 + (tel.V_L / 65) * 0.50, y: Math.min(4100, tel.P_kPa * 10) };
        }
        return { x: tel.V_L, y: Math.min(4150, tel.P_kPa) };
      }
    },
    challenge: {
      prompt: 'Quan sát đỉnh áp suất kỳ Nổ của động cơ (p > 2500 kPa) VÀ thử chuyển sang chế độ kích nổ Túi khí ô tô bung phồng trên 50 lít!',
      hint: 'Để động cơ chạy qua góc 360° (hoặc bấm "Nhảy tới kỳ Nổ"), sau đó bấm "Kích nổ Túi khí Ô tô".',
      check(params, tel, state) {
        if (!params.airbagMode && tel.P_kPa >= 2500) state.sawIgnition = true;
        if (params.airbagMode && tel.V_L >= 50) state.sawAirbag = true;
        const prog = (state.sawIgnition ? 0.5 : 0) + (state.sawAirbag ? 0.5 : 0);
        const passed = !!(state.sawIgnition && state.sawAirbag);
        return {
          progress: prog,
          passed,
          statusText: passed
            ? 'Hoàn thành cả Động cơ đốt trong & Túi khí!'
            : (!state.sawIgnition ? 'Cần quan sát kỳ Nổ động cơ (> 2500 kPa)' : 'Cần bấm "Kích nổ Túi khí Ô tô"')
        };
      }
    },

    compute(params, dt, state) {
      if (state.angleDeg === undefined) {
        state.angleDeg = params.crankDeg;
        state.airbagT = 0;
        state.airbagDeployed = false;
      }

      if (params.airbagMode) {
        if (state.airbagDeployed) {
          state.airbagT = Math.min(1.0, state.airbagT + dt * 2.4); // Slow-mo 0.4s deployment so user sees inflation clearly
        } else {
          state.airbagT = Math.max(0, state.airbagT - dt * 3.0);
        }
        const inf = window.LabKit.smoothstep(0, 1, state.airbagT);
        const n_mol = 0.08 + inf * 2.35; // 2NaN3 -> 3N2 rapid gas generation
        const V_L = 1.5 + inf * 58.5; // Inflates from 1.5 L folded to 60 L cushion
        const T_K = 298 + Math.sin(inf * Math.PI) * 320 + inf * 120; // Exothermic reaction cools slightly as it expands
        const P_kPa = (n_mol * R_GAS * T_K) / V_L;

        return {
          P_kPa,
          V_L,
          T_K,
          n_mol,
          inf,
          strokeName: state.airbagDeployed ? 'TÚI KHÍ ĐÃ BUNG ĐẦY N₂' : 'CHỜ VA CHẠM / KÍCH NỔ',
          status: state.airbagDeployed ? 'WARNING' : 'NORMAL',
          statusLabel: state.airbagDeployed ? 'PHẢN ỨNG SINH KHÍ N₂ (n↑↑ → V↑↑)' : 'CHẾ ĐỘ TÚI KHÍ Ô TÔ SẴN SÀNG',
          callout: state.airbagDeployed
            ? `Viên NaN₃ giải phóng nhanh ${n_mol.toFixed(2)} mol khí N₂ nóng → theo pV = nRT túi bung đầy ${V_L.toFixed(1)} lít để đệm giảm chấn!`
            : 'Bấm nút "Kích nổ Túi khí Ô tô" để quan sát khí N₂ sinh ra đột ngột bơm phồng túi theo phương trình pV = nRT.',
          extraMetrics: [
            { label: 'Số mol khí N₂ (n)', value: n_mol.toFixed(2), unit: 'mol' },
            { label: 'Độ bung túi khí', value: (inf * 100).toFixed(0), unit: '%' }
          ]
        };
      }

      // 4-Stroke Engine Kinematics & Thermodynamics (0..720 degrees)
      if (params.rpm > 0) {
        // Scaled angular velocity so 34 RPM is crisp slow-motion (~120 deg/sec)
        state.angleDeg = (state.angleDeg + params.rpm * 4.2 * dt) % 720;
      } else {
        state.angleDeg = params.crankDeg;
      }

      const deg = state.angleDeg;
      const rad = (deg * Math.PI) / 180;
      // Piston position s in [0 (TDC top) .. 1 (BDC bottom)]
      const s = 0.5 * (1 - Math.cos(rad));
      const V_tdc = 0.06; // 60 mL clearance volume
      const V_disp = 0.48; // 480 mL swept volume
      const V_L = V_tdc + s * V_disp;

      let strokeName = 'KỲ 1: NẠP';
      let P_kPa = 96;
      let T_K = 320;
      let sparkOn = false;
      let combustion = 0;

      if (deg < 180) {
        strokeName = 'KỲ 1: NẠP HỖN HỢP';
        P_kPa = 92 + 9 * Math.cos(rad);
        T_K = 315;
      } else if (deg < 360) {
        strokeName = 'KỲ 2: NÉN ÁP SUẤT CAO';
        const compRatio = 0.54 / V_L;
        P_kPa = 101.3 * Math.pow(compRatio, 1.32);
        T_K = 315 * Math.pow(compRatio, 0.32);
        if (deg > 350) sparkOn = true;
      } else if (deg < 540) {
        strokeName = 'KỲ 3: NỔ — SINH CÔNG!';
        const burnProgress = window.LabKit.smoothstep(358, 378, deg);
        if (deg < 376) sparkOn = true;
        combustion = Math.exp(-(deg - 372) * (deg - 372) / 1200);
        const compRatio = 0.54 / V_L;
        const pComp = 101.3 * Math.pow(compRatio, 1.32);
        const pExp = 3950 * Math.pow(V_tdc / V_L, 1.32);
        P_kPa = window.LabKit.lerp(pComp, pExp, burnProgress);
        const tComp = 315 * Math.pow(compRatio, 0.32);
        const tExp = 2380 * Math.pow(V_tdc / V_L, 0.32);
        T_K = window.LabKit.lerp(tComp, tExp, burnProgress);
      } else {
        strokeName = 'KỲ 4: XẢ KHÍ THẢI';
        const blowdown = window.LabKit.smoothstep(540, 575, deg);
        P_kPa = window.LabKit.lerp(240, 112, blowdown);
        T_K = window.LabKit.lerp(1150, 720, blowdown);
      }

      const status = (deg >= 355 && deg <= 440) ? 'CRITICAL' : (deg >= 260 && deg < 355 ? 'WARNING' : 'NORMAL');
      const callout = deg >= 355 && deg <= 450
        ? `BUGI ĐÁNH LỬA! Nhiệt độ khí đốt tăng vọt lên ${(T_K - 273).toFixed(0)}°C → áp suất cực đại ${P_kPa.toFixed(0)} kPa đẩy pít-tông đi xuống sinh công!`
        : `${strokeName} (Góc trục khuỷu ${deg.toFixed(0)}°): V = ${(V_L * 1000).toFixed(0)} mL · p = ${P_kPa.toFixed(0)} kPa.`;

      return {
        P_kPa,
        V_L,
        T_K,
        deg,
        rad,
        sparkOn,
        combustion,
        strokeName,
        status,
        statusLabel: strokeName,
        callout,
        extraMetrics: [
          { label: 'Góc trục khuỷu', value: deg.toFixed(0), unit: '°' },
          { label: 'Tỉ số nén ε', value: (0.54 / V_L).toFixed(1), unit: ':1' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // ========================================================
      // SUB-SCENE A: 4-STROKE INTERNAL COMBUSTION ENGINE CUTAWAY
      // ========================================================
      const engineGroup = new THREE.Group();
      group.add(engineGroup);

      // Machined Aluminum Crankcase Pedestal
      const crankcase = new THREE.Mesh(
        Kit.geo.roundedCylinder(1.65, 1.35, 0.08, 48),
        Kit.materials.brushedSteel(0x2a313c)
      );
      crankcase.rotation.x = Math.PI / 2;
      crankcase.position.set(0, -1.55, -0.58);
      engineGroup.add(crankcase);

      // Transparent Optical Sapphire Cylinder Sleeve (so piston & combustion are crystal clear!)
      const cylSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(1.06, 1.06, 2.55, 48, 1, true),
        Kit.materials.glass(0xdbeeff, 0.24)
      );
      cylSleeve.position.y = 0.72;
      engineGroup.add(cylSleeve);

      // Machined Cooling Fins wrapping rear half of cylinder (cutaway aesthetic!)
      const finMat = Kit.materials.brushedSteel(0x7c8694);
      for (let i = 0; i < 7; i++) {
        const fin = new THREE.Mesh(
          new THREE.CylinderGeometry(1.36, 1.36, 0.06, 40, 1, false, Math.PI * 0.72, Math.PI * 1.56),
          finMat
        );
        fin.position.y = -0.25 + i * 0.34;
        engineGroup.add(fin);
      }

      // Sculpted Cylinder Head Block
      const cylHead = new THREE.Mesh(
        Kit.geo.roundedCylinder(1.22, 0.42, 0.06, 44),
        Kit.materials.brushedSteel(0x9ca6b5)
      );
      cylHead.position.y = 2.18;
      engineGroup.add(cylHead);

      // Intake Valve (Left - Cool Teal/Blue) & Exhaust Valve (Right - Warm Orange)
      function makeValve(colorHex) {
        const vg = new THREE.Group();
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 16), Kit.materials.chrome());
        stem.position.y = 0.42;
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 24), new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.75, roughness: 0.25 }));
        head.rotation.x = Math.PI;
        const spring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 20), Kit.materials.chrome(0xa8b4c2));
        spring.rotation.x = Math.PI / 2;
        spring.position.y = 0.58;
        vg.add(stem, head, spring);
        return vg;
      }
      const intakeValve = makeValve(0x22a6c4);
      intakeValve.position.set(-0.48, 1.96, 0);
      const exhaustValve = makeValve(0xd65322);
      exhaustValve.position.set(0.48, 1.96, 0);
      engineGroup.add(intakeValve, exhaustValve);

      // Ceramic Spark Plug at Center + Ignition Glow Sphere + PointLight
      const sparkCeramic = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.11, 0.56, 0.03, 20),
        new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.25 })
      );
      sparkCeramic.position.y = 2.55;
      const sparkTip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 12), Kit.materials.chrome());
      sparkTip.position.y = 1.92;
      const sparkFlash = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      sparkFlash.position.y = 1.78;
      const combLight = new THREE.PointLight(0xff7b1c, 0, 7);
      combLight.position.set(0, 1.55, 0.2);
      engineGroup.add(sparkCeramic, sparkTip, sparkFlash, combLight);

      // Translucent Combustion Chamber Glow Volume
      const chamberGlowMat = new THREE.MeshBasicMaterial({
        color: 0xff6b1a,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const chamberGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 1.0, 32), chamberGlowMat);
      engineGroup.add(chamberGlow);

      // Sculpted Aluminum Piston with 3 Compression Rings
      const pistonGroup = new THREE.Group();
      const pistonCrown = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.97, 0.72, 0.05, 44),
        Kit.materials.chrome(0xd8e0ea)
      );
      pistonGroup.add(pistonCrown);
      for (let r = 0; r < 3; r++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.978, 0.022, 8, 44),
          new THREE.MeshStandardMaterial({ color: 0x262b33, metalness: 0.85, roughness: 0.25 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.22 - r * 0.12;
        pistonGroup.add(ring);
      }
      engineGroup.add(pistonGroup);

      // Forged Steel Connecting Rod (exact slider-crank kinematic link!)
      const crankCenterY = -1.55;
      const crankR = 0.62;
      const rodLen = 1.72;

      const conRodGroup = new THREE.Group();
      const rodBeam = new THREE.Mesh(
        Kit.geo.capsule(0.095, rodLen - 0.16, 8, 16),
        Kit.materials.brushedSteel(0xbcc6d4)
      );
      const rodBigEnd = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 10, 24), Kit.materials.brushedSteel(0x9ca6b5));
      rodBigEnd.position.y = -rodLen * 0.5;
      const rodSmallEnd = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.045, 10, 20), Kit.materials.brushedSteel(0x9ca6b5));
      rodSmallEnd.position.y = rodLen * 0.5;
      conRodGroup.add(rodBeam, rodBigEnd, rodSmallEnd);
      engineGroup.add(conRodGroup);

      // Counterweighted Rotating Crankshaft
      const crankGroup = new THREE.Group();
      crankGroup.position.set(0, crankCenterY, 0);
      const crankHub = new THREE.Mesh(Kit.geo.roundedCylinder(0.28, 0.56, 0.04, 28), Kit.materials.chrome());
      crankHub.rotation.x = Math.PI / 2;
      const crankWeb = new THREE.Mesh(
        Kit.geo.capsule(0.32, 0.72, 10, 20),
        Kit.materials.brushedSteel(0x4b5360)
      );
      crankWeb.position.set(0, -0.14, -0.14);
      const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 20), Kit.materials.chrome(0xf0f4f8));
      crankPin.rotation.x = Math.PI / 2;
      crankPin.position.set(0, crankR, 0);
      crankGroup.add(crankHub, crankWeb, crankPin);
      engineGroup.add(crankGroup);

      // Gas Cloud inside Cylinder Combustion Chamber
      const cylCloud = new Kit.GasCloud({
        count: 100,
        moleculeRadius: 0.044,
        shape: 'cylinder',
        bounds: { r: 0.90, yMin: 0.4, yMax: 1.9 },
        center: [0, 0, 0]
      });
      engineGroup.add(cylCloud.mesh);

      // Exhaust & Ignition Flame Particles
      const exhaustFX = new Kit.ParticleSystem({ count: 90, size: 0.3, opacity: 0.75, additive: true });
      engineGroup.add(exhaustFX.points);

      // ========================================================
      // SUB-SCENE B: AUTOMOTIVE STEERING WHEEL & AIRBAG MODULE
      // ========================================================
      const airbagGroup = new THREE.Group();
      airbagGroup.visible = false;
      group.add(airbagGroup);

      // Steering Wheel Rim + 3 Spokes + Column
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.52, metalness: 0.15 });
      const steeringRim = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.14, 18, 56), wheelMat);
      steeringRim.position.z = -0.35;
      airbagGroup.add(steeringRim);

      [Math.PI, -Math.PI / 2, 0].forEach(ang => {
        const sp = new THREE.Mesh(Kit.geo.capsule(0.11, 1.35, 8, 16), Kit.materials.brushedSteel(0x636c7a));
        sp.position.set(Math.cos(ang) * 0.92, Math.sin(ang) * 0.92, -0.35);
        sp.rotation.z = ang - Math.PI / 2;
        airbagGroup.add(sp);
      });

      const column = new THREE.Mesh(Kit.geo.roundedCylinder(0.42, 1.5, 0.06, 28), wheelMat);
      column.rotation.x = Math.PI / 2;
      column.position.z = -1.1;
      airbagGroup.add(column);

      // Central Inflator Hub (NaN3 Pyrotechnic Generator)
      const inflator = new THREE.Mesh(
        Kit.geo.roundedCylinder(0.58, 0.36, 0.08, 36),
        Kit.materials.brushedSteel(0x3a424d)
      );
      inflator.rotation.x = Math.PI / 2;
      inflator.position.z = -0.22;
      airbagGroup.add(inflator);

      // Sculpted Woven Nylon Airbag Cushion (scales dynamically from stowed to 60 L cushion!)
      const bagGeo = new THREE.SphereGeometry(1.48, 44, 34);
      const bagPos = bagGeo.attributes.position;
      for (let i = 0; i < bagPos.count; i++) {
        const x = bagPos.getX(i), y = bagPos.getY(i), z = bagPos.getZ(i);
        // Slightly flattened front face like a real driver airbag
        bagPos.setXYZ(i, x * 1.05, y * 0.98, z * 0.68);
      }
      bagGeo.computeVertexNormals();
      const bagMat = new THREE.MeshStandardMaterial({
        color: 0xebe8df,
        roughness: 0.72,
        metalness: 0.02,
        transparent: true,
        opacity: 0.96
      });
      const bagMesh = new THREE.Mesh(bagGeo, bagMat);
      bagMesh.position.z = 0.1;
      airbagGroup.add(bagMesh);

      const bagCloud = new Kit.GasCloud({
        count: 110,
        moleculeRadius: 0.052,
        shape: 'sphere',
        bounds: { rx: 1.35, ry: 1.25, rz: 0.85 },
        center: [0, 0, 0.75]
      });
      airbagGroup.add(bagCloud.mesh);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'jumpIgnition') {
            params.airbagMode = false;
            params.rpm = 18;
            state.angleDeg = 354;
          } else if (actionId === 'deployAirbag') {
            params.airbagMode = true;
            state.airbagDeployed = !state.airbagDeployed;
            if (state.airbagDeployed) state.airbagT = 0;
          }
        },
        update(params, tel, dt, elapsed, xray) {
          engineGroup.visible = !params.airbagMode;
          airbagGroup.visible = !!params.airbagMode;

          if (params.airbagMode) {
            const inf = tel.inf || 0;
            const s = Kit.lerp(0.18, 1.0, inf);
            bagMesh.scale.set(s, s, Kit.lerp(0.12, 1.0, inf));
            bagMesh.position.z = Kit.lerp(-0.12, 0.78, inf);
            bagMat.opacity = xray ? 0.28 : 0.96;

            bagCloud.setBounds({ rx: 1.35 * s, ry: 1.25 * s, rz: 0.82 * s }, [0, 0, bagMesh.position.z]);
            const mols = Math.round(12 + inf * 98);
            bagCloud.update(dt, tel.T_K, mols, xray || inf > 0.05, xray ? 0.95 : 0.35);
            return;
          }

          // Exact Slider-Crank Kinematics for 4-Stroke Engine
          const rad = tel.rad;
          // Crank rotates clockwise when viewed from front: pin at (+r*sin(rad), +r*cos(rad))
          const xc = crankR * Math.sin(rad);
          const yc = crankR * Math.cos(rad);
          const pinY = crankCenterY + yc;
          const wristY = pinY + Math.sqrt(Math.max(0.01, rodLen * rodLen - xc * xc));

          crankGroup.rotation.z = -rad;
          pistonGroup.position.y = wristY + 0.14;

          conRodGroup.position.set(xc * 0.5, (pinY + wristY) * 0.5, 0);
          conRodGroup.rotation.z = Math.asin(Kit.clamp(xc / rodLen, -0.98, 0.98));

          // Synchronous Valve Timing (Intake opens 0..180°, Exhaust opens 540..720°)
          const deg = tel.deg;
          const inLift = deg < 180 ? Math.sin((deg / 180) * Math.PI) * 0.28 : 0;
          const exLift = deg >= 540 ? Math.sin(((deg - 540) / 180) * Math.PI) * 0.28 : 0;
          intakeValve.position.y = 1.96 - inLift;
          exhaustValve.position.y = 1.96 - exLift;

          // Spark Plug Arc & Combustion Glow
          sparkFlash.material.opacity = tel.sparkOn ? (0.75 + Math.random() * 0.25) : 0;
          sparkFlash.scale.setScalar(tel.sparkOn ? (0.85 + Math.random() * 0.45) : 0.1);
          combLight.intensity = tel.combustion * 5.2 + (tel.sparkOn ? 1.8 : 0);

          const pistonTopY = pistonGroup.position.y + 0.36;
          const headBotY = 1.96;
          const chH = Math.max(0.08, headBotY - pistonTopY);
          chamberGlow.scale.y = chH;
          chamberGlow.position.y = pistonTopY + chH * 0.5;
          chamberGlowMat.opacity = tel.combustion * 0.65;

          // Exhaust plume particles during Exhaust stroke
          if (exLift > 0.08) {
            exhaustFX.spawn(
              0.85, 2.25, 0,
              1.6 + Math.random() * 1.2, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4,
              0.75, 0.72, 0.75, 0.8
            );
          }
          exhaustFX.step(dt, 0.2, 0.96);

          // Update Gas Molecules tightly bound between piston top and cylinder head
          cylCloud.setBounds({ r: 0.88, yMin: pistonTopY + 0.04, yMax: headBotY - 0.04 }, [0, 0, 0]);
          cylCloud.update(dt, tel.T_K, 100, true, xray ? 0.96 : 0.75);
        }
      };
    }
  };

  // ==========================================================================
  // LAB 10: GÓI SNACK PHỒNG CĂNG KHI ĐI MÁY BAY / LEO NÚI (ĐỊNH LUẬT BOYLE)
  // ==========================================================================
  LABS.boyle_snack = {
    id: 'boyle_snack',
    number: '10',
    shortTitle: 'Gói snack phồng trên máy bay',
    title: 'Gói Snack phồng căng khi lên Máy bay / Núi cao',
    law: 'Định luật Boyle (Đẳng nhiệt)',
    lawTag: 'p · V = hằng số',
    formula: 'h↑ ⇒ p_kq↓  ⇒  V_túi = (p₀ · V₀) / p_kq  tăng phồng căng',
    bg: 0x0b1726,
    fogColor: 0x0b1726,
    fogDensity: 0.015,
    camera: { theta: 0.36, phi: 1.36, radius: 6.8, target: [0, 0.05, 0] },
    summary:
      'Gói snack được bơm khí Nitơ (N₂) và hàn kín ở mặt đất (101.3 kPa). Khi lên núi cao hoặc đi máy bay, áp suất khí quyển xung quanh giảm xuống khiến khối khí bên trong giãn nở đẩy vỏ túi căng phồng như sắp nổ.',
    deepPhysics:
      'Áp suất khí quyển giảm theo độ cao theo công thức khí áp p(h) = p₀·e^(−h/8.5) (với h tính bằng km). Ở độ cao khoang hành khách máy bay (~2.4 km áp suất cabin, p ≈ 75 kPa), thể tích khí Nitơ trong gói snack tăng ~35% làm vỏ túi căng phồng tròn trịa. Nếu không có hệ thống điều áp khoang (lên tới 8–10 km, p ≈ 26–35 kPa), vỏ túi đạt giới hạn giãn tối đa (~0.92 L), độ chênh áp Δp = p_trong − p_ngoài vượt giới hạn đường hàn mép (~34 kPa) sẽ làm gói snack phát nổ!',
    controls: [
      { id: 'altitudeKm', label: 'Độ cao so với mực nước biển', min: 0, max: 10.0, step: 0.1, default: 0.0, unit: 'km', decimals: 1 },
      { id: 'cabinPress', label: 'Khoang máy bay có điều áp (≤ 2.4 km)', kind: 'toggle', default: false }
    ],
    actions: [
      { id: 'fansipan', label: 'Đỉnh Fansipan (3.1 km)' },
      { id: 'cruiseHigh', label: 'Bay 9.0 km (Không điều áp)', secondary: true },
      { id: 'seaLevel', label: 'Đổi gói mới ở mặt đất', secondary: true }
    ],
    graph: {
      title: 'Đồ thị Đẳng nhiệt (p_ngoài – V gói snack)',
      xLabel: 'V (L)',
      yLabel: 'p (kPa)',
      xMin: 0.4,
      xMax: 1.05,
      yMin: 20,
      yMax: 115,
      curve() {
        const pts = [];
        const PV = 101.325 * 0.50;
        for (let i = 0; i <= 40; i++) {
          const v = 0.46 + (i / 40) * 0.50;
          pts.push({ x: v, y: PV / v });
        }
        return pts;
      },
      point(params, tel) {
        return { x: tel.V_L, y: tel.P_in };
      }
    },
    challenge: {
      prompt: 'Tắt chế độ điều áp khoang, đưa gói snack lên độ cao lớn để gói phồng căng vượt 0.80 lít (hoặc xem nó nổ tung ở độ cao > 7.8 km)!',
      hint: 'Đảm bảo "Khoang máy bay có điều áp" đang TẮT và kéo Độ cao lên trên 4.5 km.',
      check(params, tel) {
        const prog = window.LabKit.clamp((tel.V_L - 0.50) / 0.30, 0, 1);
        const passed = tel.V_L >= 0.80 || tel.burst;
        return {
          progress: passed ? 1 : prog,
          passed,
          statusText: passed
            ? (tel.burst ? 'Gói snack đã nổ tung vì chênh áp quá lớn!' : 'Gói snack đã phồng căng vượt 0.80 L!')
            : `Thể tích hiện tại: ${tel.V_L.toFixed(2)} L (cần ≥ 0.80 L)`
        };
      }
    },

    compute(params, dt, state) {
      if (state.simAlt === undefined) {
        state.simAlt = 0;
        state.burst = false;
        state.justBurst = false;
      }

      state.simAlt = window.LabKit.lerp(state.simAlt, params.altitudeKm, 1 - Math.exp(-5 * dt));
      const effAlt = params.cabinPress ? Math.min(state.simAlt, 2.4) : state.simAlt;

      const T_K = 295.15; // 22°C cabin/ambient
      const P_out = 101.325 * Math.exp(-effAlt / 8.5); // Ambient pressure outside bag

      const V0 = 0.50; // Sealed at sea level (0.50 L)
      const V_max = 0.92; // Max taut foil pouch volume before tensile wall stops expansion
      const V_ideal = (101.325 * V0) / P_out;

      let V_L = Math.min(V_max, V_ideal);
      let P_in = (101.325 * V0) / V_L; // Internal bag pressure
      let dP = Math.max(0, P_in - P_out);

      if (dP >= 15.5 && !state.burst) {
        // Bursts around ~7.8 km unpressurized
        state.burst = true;
        state.justBurst = true;
      }
      if (state.burst) {
        P_in = P_out;
        V_L = 0.52;
        dP = 0;
      }

      const inflateNorm = state.burst ? 0.15 : window.LabKit.clamp((V_L - 0.48) / (V_max - 0.48), 0, 1);

      let status = 'NORMAL';
      let statusLabel = `ĐỘ CAO ${state.simAlt.toFixed(1)} KM · p_kq = ${P_out.toFixed(1)} kPa`;
      let callout = `Ở độ cao ${state.simAlt.toFixed(1)} km${params.cabinPress ? ' (khoang điều áp)' : ''}, áp suất bên ngoài là ${P_out.toFixed(1)} kPa → khí N₂ giãn nở tới ${V_L.toFixed(2)} L.`;

      if (state.burst) {
        status = 'CRITICAL';
        statusLabel = 'BÙM! ĐƯỜNG HÀN TÚI SNACK ĐÃ RÁCH NỔ!';
        callout = 'Độ chênh áp giữa khí N₂ bên trong và không khí loãng bên ngoài vượt giới hạn chịu kéo của mép hàn, làm gói snack nổ tung!';
      } else if (dP > 6.5) {
        status = 'CRITICAL';
        statusLabel = 'TÚI CĂNG CỰC ĐẠI — SẮP NỔ TUNG!';
        callout = `Vỏ túi đã căng hết cỡ (${V_L.toFixed(2)} L) nhưng p_ngoài tụt còn ${P_out.toFixed(1)} kPa → độ chênh áp Δp = +${dP.toFixed(1)} kPa đang kéo căng đường hàn!`;
      } else if (inflateNorm > 0.35) {
        status = 'WARNING';
        statusLabel = 'GÓI SNACK PHỒNG CĂNG RÕ RỆT';
        callout = `Áp suất khí quyển giảm xuống ${P_out.toFixed(1)} kPa làm khí Nitơ bên trong giãn nở phồng căng gấp ${(V_L / V0).toFixed(2)} lần so với mặt đất.`;
      }

      return {
        P_kPa: P_out,
        P_in,
        P_out,
        V_L,
        T_K,
        dP,
        effAlt,
        inflateNorm,
        burst: state.burst,
        status,
        statusLabel,
        callout,
        extraMetrics: [
          { label: 'Áp suất trong túi', value: P_in.toFixed(1), unit: 'kPa' },
          { label: 'Chênh áp mép hàn Δp', value: '+' + dP.toFixed(1), unit: 'kPa' }
        ]
      };
    },

    build(scene, Kit) {
      const group = new THREE.Group();

      // Atmospheric Drifting Cloud Layer (descends as altitude rises)
      const cloudMat = new THREE.MeshStandardMaterial({
        color: 0xd9e8f7,
        roughness: 0.95,
        transparent: true,
        opacity: 0.42
      });
      const clouds = [];
      for (let i = 0; i < 8; i++) {
        const c = new THREE.Group();
        const ang = (i / 8) * Math.PI * 2;
        const rad = 3.8 + (i % 2) * 1.4;
        c.position.set(Math.cos(ang) * rad, -2.4 + (i % 3) * 0.9, Math.sin(ang) * rad - 2.2);
        for (let k = 0; k < 3; k++) {
          const p = new THREE.Mesh(new THREE.SphereGeometry(0.65 + k * 0.12, 12, 10), cloudMat);
          p.position.set((k - 1) * 0.58, (k % 2) * 0.12, 0);
          p.scale.set(1.4, 0.55, 0.9);
          c.add(p);
        }
        clouds.push(c);
        group.add(c);
      }

      // High-Resolution Sculptable Metallic Foil Snack Bag!
      // BoxGeometry maps SnackFoil texture cleanly onto both Front (+Z) and Back (-Z) faces
      const bagW = 1.95, bagH = 2.68, bagD = 0.28;
      const bagGeo = new THREE.BoxGeometry(bagW, bagH, bagD, 24, 34, 4);
      const bagBasePos = new Float32Array(bagGeo.attributes.position.array);

      const bagMat = new THREE.MeshPhysicalMaterial({
        map: Kit.textures.snackFoil(),
        metalness: 0.42,
        roughness: 0.26,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
        transparent: true,
        opacity: 1.0
      });
      const bagMesh = new THREE.Mesh(bagGeo, bagMat);
      bagMesh.castShadow = true;
      group.add(bagMesh);

      // Flying Golden Potato Chips (burst out of top seam when ruptured!)
      const chips = [];
      const chipGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.025, 16);
      const chipPosAttr = chipGeo.attributes.position;
      for (let i = 0; i < chipPosAttr.count; i++) {
        const cx = chipPosAttr.getX(i), cz = chipPosAttr.getZ(i);
        // Hyperbolic paraboloid saddle curve like a real potato chip!
        chipPosAttr.setY(i, chipPosAttr.getY(i) + (cx * cx - cz * cz) * 1.4);
      }
      chipGeo.computeVertexNormals();
      const chipMat = new THREE.MeshStandardMaterial({ color: 0xf4c042, roughness: 0.58, metalness: 0.05 });
      for (let i = 0; i < 18; i++) {
        const cm = new THREE.Mesh(chipGeo, chipMat);
        cm.visible = false;
        group.add(cm);
        chips.push({
          mesh: cm,
          vel: new THREE.Vector3(),
          rotV: new THREE.Vector3()
        });
      }

      // External Atmospheric Pressure Arrows (shrink visually as altitude increases!)
      const arrowExtL = new Kit.ForceArrow(0x38bdf8, 0.045);
      const arrowExtR = new Kit.ForceArrow(0x38bdf8, 0.045);
      group.add(arrowExtL.group, arrowExtR.group);

      // Internal N2 Molecule Cloud inside Snack Bag
      const n2Cloud = new Kit.GasCloud({
        count: 95,
        moleculeRadius: 0.045,
        shape: 'box',
        bounds: { hx: 0.72, hy: 0.95, hz: 0.25 },
        center: [0, 0, 0]
      });
      group.add(n2Cloud.mesh);

      // Burst N2 gas puff particles
      const burstFX = new Kit.ParticleSystem({ count: 90, size: 0.34, opacity: 0.75, additive: true });
      group.add(burstFX.points);

      return {
        group,
        onAction(actionId, params, state) {
          if (actionId === 'fansipan') {
            params.cabinPress = false;
            params.altitudeKm = 3.1;
          } else if (actionId === 'cruiseHigh') {
            params.cabinPress = false;
            params.altitudeKm = 9.0;
          } else if (actionId === 'seaLevel') {
            state.burst = false;
            state.justBurst = false;
            params.altitudeKm = 0.0;
            state.simAlt = 0.0;
            chips.forEach(c => { c.mesh.visible = false; });
          }
        },
        update(params, tel, dt, elapsed, xray, state) {
          // Gentle floating rotation
          bagMesh.rotation.y = Math.sin(elapsed * 0.75) * 0.28;
          bagMesh.position.y = Math.sin(elapsed * 1.5) * 0.07;

          // Sky backdrop darkens subtly into upper stratosphere as altitude climbs
          const altNorm = Kit.clamp(tel.effAlt / 10.0, 0, 1);
          scene.background.setRGB(
            Kit.lerp(0.06, 0.02, altNorm),
            Kit.lerp(0.13, 0.04, altNorm),
            Kit.lerp(0.22, 0.11, altNorm)
          );

          // Clouds drift lower beneath bag at high altitude
          clouds.forEach((c, idx) => {
            c.position.y = -1.2 - altNorm * 2.8 + (idx % 3) * 0.55;
            c.position.x += Math.sin(elapsed * 0.15 + idx) * 0.002;
          });

          // Parametric Real-Time Pillow Inflation of the Snack Foil Mesh!
          const inf = tel.inflateNorm; // 0 (relaxed) .. 1 (ballooned tight)
          const bulgeDepth = Kit.lerp(0.26, 0.96, inf);
          const pos = bagGeo.attributes.position;
          const halfW = bagW * 0.5;
          const halfH = bagH * 0.5;
          const halfD = bagD * 0.5;

          for (let i = 0; i < pos.count; i++) {
            const bx = bagBasePos[i * 3];
            const by = bagBasePos[i * 3 + 1];
            const bz = bagBasePos[i * 3 + 2];

            const nx = bx / halfW; // -1..1
            const ny = by / halfH; // -1..1
            const nz = bz / halfD; // -1..1

            let x = bx;
            let y = by;
            let z = bz;

            const absY = Math.abs(ny);
            if (absY > 0.85) {
              // Top and bottom heat-crimped foil flanges stay pinched flat with tiny zigzag ridges
              const crimp = Math.sin(nx * 28) * 0.015;
              z = nz * 0.018 + crimp;
              // If burst, tear top seam wide open!
              if (tel.burst && ny > 0.85) {
                const tear = Math.max(0, 1 - Math.abs(nx) * 1.25);
                z += Math.sign(nz || 1) * tear * 0.42;
                y += tear * 0.14;
              }
            } else {
              // Smooth pillow dome profile across body
              const vy = Math.cos((absY / 0.85) * Math.PI * 0.5);
              const vx = Math.cos(Math.abs(nx) * Math.PI * 0.46);
              const pillow = Math.pow(vy, 0.72) * Math.pow(vx, 0.65);

              // Subtle realistic foil wrinkles when deflated, stretched completely smooth when inflated!
              const wrinkle = (1 - inf) * Math.sin(nx * 9 + ny * 7) * 0.028 * pillow;

              // Inextensible foil pulls width/height slightly inward as it balloons in Z
              x = bx * (1 - inf * 0.075 * pillow);
              y = by * (1 - inf * 0.04 * pillow);
              z = Math.sign(nz || 1) * (0.04 + pillow * bulgeDepth + wrinkle) * Math.abs(nz);
            }
            pos.setXYZ(i, x, y, z);
          }
          pos.needsUpdate = true;
          bagGeo.computeVertexNormals();

          // Subtle stress tremor right before bursting
          if (!tel.burst && tel.dP > 7.5) {
            const trem = (tel.dP - 7.5) * 0.004;
            bagMesh.position.x = Math.sin(elapsed * 62) * trem;
          } else {
            bagMesh.position.x = 0;
          }

          // Trigger Burst Chips & Nitrogen Puff!
          if (state.justBurst) {
            state.justBurst = false;
            chips.forEach(c => {
              c.mesh.visible = true;
              c.mesh.position.set((Math.random() - 0.5) * 0.7, 1.25, (Math.random() - 0.5) * 0.3);
              c.vel.set((Math.random() - 0.5) * 3.8, 2.2 + Math.random() * 2.8, (Math.random() - 0.5) * 3.2);
              c.rotV.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
            });
            for (let k = 0; k < 45; k++) {
              burstFX.spawn(
                (Math.random() - 0.5) * 0.6, 1.32, 0,
                (Math.random() - 0.5) * 3.5, 1.8 + Math.random() * 3.2, (Math.random() - 0.5) * 3.5,
                0.85, 0.85, 0.95, 1.0
              );
            }
          }

          // Animate flying potato chips
          if (tel.burst) {
            chips.forEach(c => {
              if (!c.mesh.visible) return;
              c.vel.y -= 6.5 * dt;
              c.mesh.position.addScaledVector(c.vel, dt);
              c.mesh.rotation.x += c.rotV.x * dt;
              c.mesh.rotation.y += c.rotV.y * dt;
              c.mesh.rotation.z += c.rotV.z * dt;
              if (c.mesh.position.y < -4.5) c.mesh.visible = false;
            });
          }
          burstFX.step(dt, -0.5, 0.96);

          // External Atmospheric Pressure Arrows (shrink as altitude increases!)
          const extLen = Kit.clamp(1.25 * (tel.P_out / 101.325), 0.28, 1.25);
          arrowExtL.setVector(new THREE.Vector3(-2.35, 0, 0), new THREE.Vector3(1, 0, 0), extLen);
          arrowExtR.setVector(new THREE.Vector3(2.35, 0, 0), new THREE.Vector3(-1, 0, 0), extLen);

          bagMat.opacity = xray ? 0.28 : 1.0;

          // Update internal N2 cloud inside snack pouch
          n2Cloud.setBounds({ hx: 0.76, hy: 0.96, hz: Math.max(0.16, bulgeDepth * 0.75) }, [0, bagMesh.position.y, 0]);
          n2Cloud.update(dt, tel.T_K, tel.burst ? 18 : 95, xray, 0.95);
        }
      };
    }
  };
})();