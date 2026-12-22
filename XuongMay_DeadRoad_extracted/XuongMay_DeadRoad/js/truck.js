/* Big-Trunk Pickup Truck (Xe Bán Tải Cốp To) driven by Companion H */
(function(global){
  'use strict';

  function buildPickupTruck(){
    var g = new THREE.Group();
    // Forward direction is -Z (heading from A at z=0 toward B at z=-5000)

    var paintMat  = new THREE.MeshStandardMaterial({color:0xb84a27, roughness:0.38, metalness:0.42}); // Burnt orange-rust utility pickup
    var darkTrim  = new THREE.MeshStandardMaterial({color:0x1b2028, roughness:0.65, metalness:0.45});
    var chromeMat = new THREE.MeshStandardMaterial({color:0xcbd5e1, roughness:0.25, metalness:0.85});
    var bedWood   = new THREE.MeshStandardMaterial({color:0x5e4128, roughness:0.88, metalness:0.05});
    var glassMat  = new THREE.MeshStandardMaterial({color:0x88b8d8, roughness:0.12, metalness:0.75, transparent:true, opacity:0.62});
    var tireMat   = new THREE.MeshStandardMaterial({color:0x16181d, roughness:0.92, metalness:0.05});
    var headMat   = new THREE.MeshBasicMaterial({color:0xfff6c8});
    var brakeMat  = new THREE.MeshBasicMaterial({color:0x661111});
    var ledMat    = new THREE.MeshBasicMaterial({color:0xe0f2fe});

    function b(w,h,d, x,y,z, m, rx, ry, rz){
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), m);
      mesh.position.set(x,y,z);
      if(rx) mesh.rotation.x = rx;
      if(ry) mesh.rotation.y = ry;
      if(rz) mesh.rotation.z = rz;
      mesh.castShadow = true; mesh.receiveShadow = true;
      g.add(mesh); return mesh;
    }

    // Chassis frame underneath
    b(1.95, 0.28, 6.4, 0, 0.56, 0.0, darkTrim);

    // === FRONT HOOD & ENGINE BAY (-Z front) ===
    b(2.26, 0.72, 1.85, 0, 1.02, -2.35, paintMat);
    // Raised hood scoop
    b(1.10, 0.12, 1.20, 0, 1.42, -2.30, darkTrim);
    // Front grille
    b(1.88, 0.52, 0.10, 0, 1.02, -3.28, darkTrim);
    for(var gi = -1; gi <= 1; gi++){
      b(1.80, 0.05, 0.12, 0, 0.88 + gi*0.14, -3.30, chromeMat);
    }
    // Headlights
    b(0.36, 0.22, 0.10, -0.82, 1.06, -3.29, headMat);
    b(0.36, 0.22, 0.10, 0.82, 1.06, -3.29, headMat);
    // Heavy front bumper + bull-bar ram
    b(2.38, 0.30, 0.32, 0, 0.68, -3.40, darkTrim);
    var ramGroup = new THREE.Group();
    b(1.95, 0.08, 0.08, 0, 1.18, -3.52, darkTrim);
    [-0.78, 0.78, -0.32, 0.32].forEach(function(rx){
      var bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.09), darkTrim);
      bar.position.set(rx, 0.96, -3.50); bar.castShadow = true; ramGroup.add(bar);
    });
    // Upgradable armor spikes (hidden until upgraded)
    var spikeGroup = new THREE.Group();
    spikeGroup.visible = false;
    var spikeMat = new THREE.MeshStandardMaterial({color:0x94a3b8, roughness:0.3, metalness:0.9});
    for(var si = -3; si <= 3; si++){
      var sp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 4), spikeMat);
      sp.rotation.x = -Math.PI/2;
      sp.position.set(si * 0.30, 0.74, -3.72);
      spikeGroup.add(sp);
    }
    ramGroup.add(spikeGroup);
    g.add(ramGroup);

    // === CAB (H sits inside on the left driver seat!) ===
    // Cab floor, lower rear bulkhead + wide glass window so H is clearly visible from the cargo bed!
    b(2.26, 0.22, 1.65, 0, 0.74, -0.68, darkTrim);
    b(2.26, 0.56, 0.14, 0, 1.12, 0.08, paintMat); // Lower bulkhead
    b(0.24, 0.72, 0.14, -1.01, 1.76, 0.08, paintMat); // Left rear pillar
    b(0.24, 0.72, 0.14, 1.01, 1.76, 0.08, paintMat);  // Right rear pillar
    b(1.78, 0.72, 0.04, 0, 1.76, 0.09, new THREE.MeshStandardMaterial({color:0x93c5fd, roughness:0.15, metalness:0.4, transparent:true, opacity:0.22})); // Clear rear window
    b(2.20, 0.14, 1.62, 0, 2.18, -0.64, paintMat); // Roof
    // Roof steel rack
    b(1.90, 0.06, 0.06, 0, 2.30, -1.25, darkTrim);
    b(1.90, 0.06, 0.06, 0, 2.30, -0.05, darkTrim);
    b(0.06, 0.06, 1.25, -0.95, 2.30, -0.65, darkTrim);
    b(0.06, 0.06, 1.25, 0.95, 2.30, -0.65, darkTrim);
    // Windshield & side pillars
    var ws = b(2.04, 0.78, 0.06, 0, 1.76, -1.46, glassMat, -0.34);
    [-1.08, 1.08].forEach(function(px){
      b(0.10, 0.84, 0.10, px, 1.76, -1.38, darkTrim, -0.34);
      b(0.10, 0.84, 0.12, px, 1.76, 0.05, paintMat);
      // Lower side doors
      b(0.10, 0.62, 1.50, px, 1.08, -0.68, paintMat);
      // Side mirrors
      b(0.28, 0.16, 0.08, px + (px>0?0.16:-0.16), 1.44, -1.16, darkTrim);
    });
    // Dashboard & steering wheel
    b(1.95, 0.34, 0.36, 0, 1.26, -1.24, darkTrim);
    var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 14), darkTrim);
    wheel.position.set(-0.52, 1.38, -1.00);
    wheel.rotation.x = 0.55;
    g.add(wheel);
    // Seats
    b(0.58, 0.18, 0.54, -0.52, 0.90, -0.52, darkTrim);
    b(0.58, 0.56, 0.14, -0.52, 1.24, -0.28, darkTrim);
    b(0.58, 0.18, 0.54, 0.52, 0.90, -0.52, darkTrim);
    b(0.58, 0.56, 0.14, 0.52, 1.24, -0.28, darkTrim);

    // === BIG REAR CARGO BED ("CỐP TO" — Player stands & shoots here!) ===
    // Spacious floor: width 2.36m, length 3.25m (from z=0.15 to z=3.40)
    b(2.38, 0.18, 3.28, 0, 0.78, 1.78, bedWood);
    // Metal bed slats
    for(var sl = -3; sl <= 3; sl++){
      b(0.05, 0.03, 3.16, sl * 0.30, 0.88, 1.78, darkTrim);
    }
    // Tall sturdy left & right cargo sidewalls with fenders
    [-1.16, 1.16].forEach(function(sx){
      b(0.14, 0.72, 3.28, sx, 1.18, 1.78, paintMat);
      b(0.18, 0.07, 3.30, sx, 1.56, 1.78, darkTrim); // top rail cap
      // Wheel arch flare
      b(0.18, 0.22, 1.18, sx + (sx>0?0.06:-0.06), 0.76, 1.75, darkTrim);
      b(0.18, 0.22, 1.18, sx + (sx>0?0.06:-0.06), 0.76, -2.05, darkTrim);
    });
    // Rear drop-down tailgate
    var tailgate = new THREE.Group();
    tailgate.position.set(0, 0.82, 3.40);
    var tgMesh = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.68, 0.12), paintMat);
    tgMesh.position.set(0, 0.34, 0); tgMesh.castShadow = true; tgMesh.receiveShadow = true;
    tailgate.add(tgMesh);
    var tgCap = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.07, 0.16), darkTrim);
    tgCap.position.set(0, 0.70, 0); tailgate.add(tgCap);
    g.add(tailgate);
    // Rear bumper & brake lights
    b(2.42, 0.26, 0.28, 0, 0.62, 3.48, darkTrim);
    b(0.32, 0.22, 0.08, -0.96, 1.12, 3.44, brakeMat);
    b(0.32, 0.22, 0.08, 0.96, 1.12, 3.44, brakeMat);
    // Roll bar behind cab + 4 sleek side/top LED floodlights (keeps center view clear!)
    [-1.06, 1.06].forEach(function(rx){
      var rb = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.28, 8), darkTrim);
      rb.position.set(rx, 1.92, 0.34); g.add(rb);
      var diag = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.38, 8), darkTrim);
      diag.position.set(rx, 1.82, 0.90); diag.rotation.x = 0.78; g.add(diag);
    });
    b(2.22, 0.07, 0.07, 0, 2.54, 0.34, darkTrim);
    [-0.86, -0.58, 0.58, 0.86].forEach(function(lx){
      b(0.20, 0.11, 0.09, lx, 2.62, 0.32, ledMat);
    });
    // Mounted spare tire on front-right edge of cargo bed
    var spare = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 14), tireMat);
    spare.rotation.z = Math.PI/2;
    spare.position.set(0.95, 1.24, 0.72);
    g.add(spare);

    // === PHYSICAL CARGO SLOTS inside "Cốp To" ===
    var cargoGroup = new THREE.Group();
    g.add(cargoGroup);
    function rebuildCargoVisuals(state){
      while(cargoGroup.children.length) cargoGroup.remove(cargoGroup.children[0]);
      var idx = 0;
      function place(w2,h2,d2, col, metal){
        var row = Math.floor(idx / 3);
        var colIdx = idx % 3;
        var px = -0.64 + colIdx * 0.64;
        var pz = 0.85 + row * 0.66;
        if(pz > 3.1) return;
        var m = new THREE.Mesh(new THREE.BoxGeometry(w2,h2,d2), new THREE.MeshStandardMaterial({color:col, roughness:0.5, metalness:metal||0.2}));
        m.position.set(px, 0.88 + h2/2, pz);
        m.castShadow = true;
        cargoGroup.add(m);
        idx++;
      }
      var nFuel = Math.min(4, state.fuelCans || 0);
      for(var i = 0; i < nFuel; i++) place(0.34, 0.44, 0.22, 0xdc2626, 0.4);
      var nMed = Math.min(3, state.medkits || 0);
      for(var j = 0; j < nMed; j++) place(0.36, 0.24, 0.28, 0xf8fafc, 0.1);
      var nAmmo = Math.min(3, Math.floor((state.reserveAmmo || 0) / 16));
      for(var k = 0; k < nAmmo; k++) place(0.42, 0.28, 0.28, 0x365314, 0.5);
    }

    // === AUTO TURRET MOUNT (Upgrade!) ===
    var turretGroup = new THREE.Group();
    turretGroup.position.set(0, 2.52, 0.50);
    turretGroup.visible = false;
    var tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 10), darkTrim);
    turretGroup.add(tBase);
    var tHead = new THREE.Group();
    tHead.position.y = 0.20;
    var tBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.56), darkTrim);
    tHead.add(tBody);
    var tBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 8), chromeMat);
    tBarrel.rotation.x = Math.PI/2;
    tBarrel.position.set(0, 0.02, -0.58);
    tHead.add(tBarrel);
    turretGroup.add(tHead);
    g.add(turretGroup);

    // === 4 CHUNKY OFF-ROAD WHEELS ===
    var wheels = [];
    [[-1.18, -2.05], [1.18, -2.05], [-1.18, 1.75], [1.18, 1.75]].forEach(function(pos){
      var wg = new THREE.Group();
      wg.position.set(pos[0], 0.48, pos[1]);
      var tire = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.34, 16), tireMat);
      tire.rotation.z = Math.PI/2; tire.castShadow = true; wg.add(tire);
      var rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.36, 8), chromeMat);
      rim.rotation.z = Math.PI/2; wg.add(rim);
      g.add(wg);
      wheels.push(wg);
    });

    // === REAL HEADLIGHT SPOTLIGHTS ===
    var headlight = new THREE.SpotLight(0xfff1c4, 1.8, 56, Math.PI / 5.5, 0.55, 1.2);
    headlight.position.set(0, 1.25, -3.25);
    headlight.target.position.set(0, 0.2, -26);
    g.add(headlight);
    g.add(headlight.target);

    // Rear work light illuminating the cargo bed & chasing demons
    var rearLight = new THREE.PointLight(0xffedd5, 0.75, 18);
    rearLight.position.set(0, 2.7, 1.8);
    g.add(rearLight);

    // === COMPANION H SEATED IN DRIVER SEAT (exact XuongMay_V13_3D human model!) ===
    var driverH = global.XM_PERSON.makePerson('#d97706', '#1e293b', global.XM_PERSON.SKINS[1], '#14151a', 'cap', false, 0.94, 'workshirt');
    driverH.g.position.set(-0.52, 0.16, -0.58);
    driverH.g.rotation.y = Math.PI; // facing -Z forward!
    driverH.legL.rotation.x = -1.35; driverH.legR.rotation.x = -1.35;
    driverH.shinL.rotation.x = 1.25; driverH.shinR.rotation.x = 1.25;
    driverH.armL.rotation.x = -1.05; driverH.armR.rotation.x = -1.05;
    driverH.foreL.rotation.x = -0.35; driverH.foreR.rotation.x = -0.35;
    if(driverH.blob) driverH.blob.visible = false;
    var badgeH = global.XM_PERSON.makeLabelSprite('H · Lái xe', 'rgba(15,23,42,0.88)', '#fef08a');
    badgeH.position.set(0, 2.28, 0);
    driverH.g.add(badgeH);
    g.add(driverH.g);

    return {
      group: g,
      wheels: wheels,
      brakeMat: brakeMat,
      headlight: headlight,
      rearLight: rearLight,
      tailgate: tailgate,
      spikeGroup: spikeGroup,
      turretGroup: turretGroup,
      turretHead: tHead,
      driverH: driverH,
      wheelMesh: wheel,
      rebuildCargoVisuals: rebuildCargoVisuals
    };
  }

  global.XM_TRUCK = { buildPickupTruck: buildPickupTruck };
})(window);
