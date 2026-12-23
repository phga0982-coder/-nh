/* Main Game Engine — Đường Quỷ: Chuyến Xe Cùng H (Dead Rails-style pickup vs demons) */
(function(){
  'use strict';

  var ROUTE_LEN = 5000; // A (z=0) -> B (z=-5000)
  var ROAD_HALF = 7.2;
  var CHUNK_LEN = 120;

  var CHECKPOINTS = [
    { dist: 0,    name: 'Điểm A · Xưởng Máy',         msg: 'H: "Lên cốp xe đi [E], rồi bảo tôi lái [G] nhé!"', shops: 2, wave: 0 },
    { dist: 900,  name: 'Thị Trấn Tạp Hóa',           msg: 'H: "Tới Thị Trấn Tạp Hóa rồi! Có xăng & đạn trong quán."', shops: 4, wave: 4 },
    { dist: 1800, name: 'Ngã Ba Sửa Xe',              msg: 'H: "Cẩn thận! Ngã Ba Sửa Xe có Quỷ Khổng Lồ!"', shops: 4, wave: 5, brute: true },
    { dist: 2700, name: 'Phố Chợ Cổ',                 msg: 'H: "Phố Chợ Cổ bỏ hoang — tranh thủ gom đồ nâng cấp xe [U]!"', shops: 6, wave: 7, brute: true },
    { dist: 3600, name: 'Xưởng Điện Tử Bỏ Hoang',    msg: 'H: "Trời sập tối rồi... Bật đèn pha, bầy quỷ đang ùa tới!"', shops: 5, wave: 8, brute: true },
    { dist: 4400, name: 'Đèo Quỷ · Trùm Xuất Hiện',   msg: 'H: "CHÚA QUỶ ĐANG CHẶN ĐƯỜNG! Hạ nó để mở lối tới Điểm B!"', shops: 2, wave: 6, boss: true },
    { dist: 5000, name: 'Điểm B · Pháo Đài An Toàn', msg: 'H: "TỚI RỒI! CHÚNG TA THOÁT KHỎI ĐƯỜNG QUỶ RỒI!"', shops: 0, wave: 0 }
  ];

  var WEAPONS = [
    { id: 'shotgun', name: 'Shotgun',  mag: 6,  pellets: 6, spread: 0.09, dmg: 26, cd: 0.68, reload: 1.4, range: 36 },
    { id: 'pistol',  name: 'Súng lục', mag: 12, pellets: 1, spread: 0.025,dmg: 32, cd: 0.24, reload: 1.0, range: 52 },
    { id: 'bat',     name: 'Gậy sắt',  mag: 0,  pellets: 1, spread: 0,    dmg: 48, cd: 0.44, reload: 0,   range: 3.4 }
  ];

  // Three.js core
  var renderer, scene, camera, sunLight, hemiLight, ambLight;
  var truck, player, playerGunMesh = null;
  var chunks = {};
  var housesCol = [];
  var demons = [];
  var pickups = [];
  var tracers = [];
  var projectiles = [];
  var sparks = [];

  // Game state
  var state = null;
  var keys = {};
  var mouseLocked = false;
  var isDragging = false;
  var lastMouse = { x: 0, y: 0 };
  var firing = false;
  var lastTime = 0;
  var animT = 0;
  var titleAngle = 0;
  var hSayTimer = 0;
  var lastCheckpointIdx = 0;

  // UI refs
  var $ = function(id){ return document.getElementById(id); };

  function resetState(){
    return {
      mode: 'title', // title | playing | paused | upgrade | victory | gameover
      dist: 0,
      truckX: 0,
      truckZ: 0,
      truckSpeed: 0,
      truckDriving: false,
      truckHp: 120,
      truckMaxHp: 120,
      fuel: 100,
      maxFuel: 100,
      fuelCans: 2,
      gold: 40,
      kills: 0,
      medkits: 2,
      playerHp: 100,
      playerMaxHp: 100,
      onTruck: true, // Start right in the big pickup bed ready for action!
      localX: 0,
      localZ: 1.75,
      worldX: 0,
      worldZ: 1.75,
      yaw: 0, // facing forward (-Z) toward Point B over the pickup cab
      pitch: -0.05,
      weaponIdx: 0,
      mag: [6, 12, 0],
      reserveAmmo: 48,
      reloadTimer: 0,
      fireCd: 0,
      swingTimer: 0,
      turretCd: 0,
      hGunCd: 0,
      spawnTimer: 1.8,
      hurtFlash: 0,
      hitMarker: 0,
      shake: 0,
      upgrades: { ram: false, turret: false, turbo: false, tank: false },
      triggeredCp: {},
      bossSpawned: false,
      bossAlive: false
    };
  }

  function hSay(text, dur){
    var el = $('h-chat');
    if(!el) return;
    el.textContent = text;
    el.classList.add('show');
    hSayTimer = dur || 4.8;
  }

  function toast(text, kind){
    var box = $('toasts'); if(!box) return;
    var d = document.createElement('div');
    d.className = 'toast ' + (kind || 'info');
    d.textContent = text;
    box.appendChild(d);
    setTimeout(function(){ d.classList.add('out'); }, 2200);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, 2700);
  }

  function initThree(){
    var canvas = $('game-canvas');
    var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (window.innerWidth < 768);
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !isMobile, powerPreference: 'high-performance', alpha: false });
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = !isMobile;
    if(!isMobile){ renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x88b4d8);
    scene.fog = new THREE.FogExp2(0x88b4d8, 0.0082);

    camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.15, 220);

    // Lighting
    hemiLight = new THREE.HemisphereLight(0xdceeff, 0x6b5b4a, 0.72);
    scene.add(hemiLight);

    ambLight = new THREE.AmbientLight(0xfff5e6, 0.25);
    scene.add(ambLight);

    sunLight = new THREE.DirectionalLight(0xfff1d6, 1.15);
    sunLight.position.set(28, 42, 18);
    var isMobile2 = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (window.innerWidth < 768);
    sunLight.castShadow = !isMobile2;
    sunLight.shadow.mapSize.set(isMobile2 ? 256 : 1024, isMobile2 ? 256 : 1024);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 140;
    var sc = 42;
    sunLight.shadow.camera.left = -sc; sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc; sunLight.shadow.camera.bottom = -sc;
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Start Gate (A) & Final Fortress (B)
    var gateA = XM_HOUSES.buildStartGate();
    gateA.position.set(0, 0, -10);
    scene.add(gateA);

    var fortB = XM_HOUSES.buildFinishFortress();
    fortB.position.set(0, 0, -ROUTE_LEN);
    scene.add(fortB);

    // Big-trunk pickup truck with H
    truck = XM_TRUCK.buildPickupTruck();
    scene.add(truck.group);

    // Player character (exact XuongMay_V13_3D human model!)
    player = XM_PERSON.makePerson('#0284c7', '#1e293b', XM_PERSON.SKINS[0], '#14151a', 'short', false, 1.0, 'hoodie');
    scene.add(player.g);

    attachWeaponMesh();
    window.addEventListener('resize', onResize);
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function(){}); } catch(e){}
  }

  function attachWeaponMesh(){
    if(playerGunMesh && playerGunMesh.parent) playerGunMesh.parent.remove(playerGunMesh);
    var w = WEAPONS[state ? state.weaponIdx : 0];
    playerGunMesh = XM_PERSON.makeGunMesh(w.id);
    if(w.id === 'bat'){
      playerGunMesh.position.set(0, -0.34, 0.04);
      playerGunMesh.rotation.x = Math.PI * 0.5;
    } else {
      playerGunMesh.position.set(0.02, -0.30, 0.06);
      playerGunMesh.rotation.x = -Math.PI * 0.5;
    }
    player.foreR.add(playerGunMesh);
  }

  function onResize(){
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // === CHUNK STREAMING (Road + Upgraded Houses + Trees + Loot) ===
  var roadTex = null;
  function getRoadTex(){
    if(roadTex) return roadTex;
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
    var g = cv.getContext('2d');
    g.fillStyle = '#383c42'; g.fillRect(0, 0, 256, 512);
    // asphalt grain
    for(var i = 0; i < 1800; i++){
      var v = 42 + Math.floor(Math.random()*36);
      g.fillStyle = 'rgba('+v+','+v+','+v+',0.35)';
      g.fillRect(Math.random()*256, Math.random()*512, 2, 2);
    }
    // outer white lane lines
    g.fillStyle = 'rgba(241,245,249,0.75)';
    g.fillRect(10, 0, 6, 512);
    g.fillRect(240, 0, 6, 512);
    // dashed yellow center line
    g.fillStyle = '#eab308';
    for(var y = 0; y < 512; y += 64){
      g.fillRect(124, y + 10, 8, 36);
    }
    roadTex = new THREE.CanvasTexture(cv);
    roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 5);
    return roadTex;
  }

  var groundMat = new THREE.MeshStandardMaterial({ color: 0x7c6e54, roughness: 0.96 });
  var roadMat   = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, map: null });
  var poleMat   = new THREE.MeshStandardMaterial({ color: 0x4b4238, roughness: 0.9 });
  var shoulderMat = new THREE.MeshStandardMaterial({ color: 0x9c8e72, roughness: 0.95 });

  function getCheckpointForChunk(zCenter){
    var dist = -zCenter;
    for(var i = 0; i < CHECKPOINTS.length; i++){
      if(Math.abs(dist - CHECKPOINTS[i].dist) < CHUNK_LEN * 0.65) return CHECKPOINTS[i];
    }
    return null;
  }

  function buildChunk(idx){
    if(chunks[idx]) return;
    if(!roadMat.map) roadMat.map = getRoadTex();
    var grp = new THREE.Group();
    var zStart = -idx * CHUNK_LEN;
    var zMid = zStart - CHUNK_LEN / 2;
    var chunkCols = [];
    var chunkPickups = [];

    // Wide terrain ground
    var gMesh = new THREE.Mesh(new THREE.PlaneGeometry(170, CHUNK_LEN), groundMat);
    gMesh.rotation.x = -Math.PI/2;
    gMesh.position.set(0, -0.02, zMid);
    gMesh.receiveShadow = true;
    grp.add(gMesh);

    // Asphalt highway + dirt shoulders
    var rMesh = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF * 2, CHUNK_LEN), roadMat);
    rMesh.rotation.x = -Math.PI/2;
    rMesh.position.set(0, 0.01, zMid);
    rMesh.receiveShadow = true;
    grp.add(rMesh);

    [-1, 1].forEach(function(sd){
      var sh = new THREE.Mesh(new THREE.PlaneGeometry(4.2, CHUNK_LEN), shoulderMat);
      sh.rotation.x = -Math.PI/2;
      sh.position.set(sd * (ROAD_HALF + 2.1), 0.0, zMid);
      sh.receiveShadow = true;
      grp.add(sh);
    });

    // Utility poles along right side
    for(var pz = 15; pz < CHUNK_LEN; pz += 38){
      var wz = zStart - pz;
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 7.2, 6), poleMat);
      pole.position.set(ROAD_HALF + 1.8, 3.6, wz);
      pole.castShadow = true;
      grp.add(pole);
      var arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.14), poleMat);
      arm.position.set(ROAD_HALF + 1.1, 6.9, wz);
      grp.add(arm);
    }

    // Determine if this chunk is a town/checkpoint or rural highway
    var cp = getCheckpointForChunk(zMid);
    var seedBase = Math.abs(idx * 131 + 17);
    var houseCount = cp ? Math.max(2, cp.shops) : (idx > 0 && idx * CHUNK_LEN < ROUTE_LEN ? 2 : 0);

    if(idx === 0){
      // Starter village houses at Point A (right behind/beside start)
      [-1, 1].forEach(function(sd, si){
        var hs = XM_HOUSES.buildUpgradedHouse({
          seed: 10 + si,
          shop: true,
          shopData: XM_HOUSES.SHOPK[si === 0 ? 3 : 0], // Sửa Xe & Tạp Hóa
          floors: 2,
          openFront: true
        });
        hs.group.position.set(sd * (ROAD_HALF + 8.6), 0, -24);
        hs.group.rotation.y = sd < 0 ? Math.PI/2 : -Math.PI/2;
        grp.add(hs.group);
        chunkCols.push({ x: hs.group.position.x, z: -24, hw: hs.d/2, hd: hs.w/2 });
        spawnLootAt(grp, chunkPickups, sd * (ROAD_HALF + 4.4), -24, si === 0 ? 'fuel' : 'ammo');
      });
    } else if(idx * CHUNK_LEN < ROUTE_LEN){
      for(var hi = 0; hi < houseCount; hi++){
        var sd = (hi % 2 === 0) ? -1 : 1;
        var slot = Math.floor(hi / 2);
        var zPos = zStart - 22 - slot * 24 - (hi % 2) * 8;
        if(zPos < -ROUTE_LEN + 40) continue;
        var isShop = cp ? true : ((seedBase + hi) % 2 === 0);
        var hObj = XM_HOUSES.buildUpgradedHouse({
          seed: seedBase + hi * 17,
          shop: isShop,
          shopData: XM_HOUSES.SHOPK[(seedBase + hi * 3) % XM_HOUSES.SHOPK.length],
          floors: ((seedBase + hi) % 3 === 0) ? 2 : 1,
          openFront: isShop
        });
        var xPos = sd * (ROAD_HALF + 8.2 + (isShop ? 0.0 : 1.8));
        hObj.group.position.set(xPos, 0, zPos);
        hObj.group.rotation.y = sd < 0 ? Math.PI/2 : -Math.PI/2;
        grp.add(hObj.group);
        chunkCols.push({ x: xPos, z: zPos, hw: hObj.d/2 + 0.2, hd: hObj.w/2 + 0.2 });

        // Spawn glowing loot near shopfront / roadside!
        var lootTypes = ['fuel', 'ammo', 'med', 'gold'];
        var lt = lootTypes[(seedBase + hi) % lootTypes.length];
        if(cp && hi === 0) lt = 'fuel';
        if(cp && hi === 1) lt = 'ammo';
        var lx = sd * (ROAD_HALF + 3.6);
        spawnLootAt(grp, chunkPickups, lx, zPos, lt);
      }
    }

    // Roadside trees & bushes
    for(var ti = 0; ti < 10; ti++){
      var tsd = (ti % 2 === 0) ? -1 : 1;
      var tx = tsd * (ROAD_HALF + 16 + ((ti * 19 + seedBase) % 28));
      var tz = zStart - 6 - ((ti * 13) % (CHUNK_LEN - 12));
      var tree = XM_HOUSES.buildRoadTree(seedBase + ti * 7);
      tree.position.set(tx, 0, tz);
      grp.add(tree);
    }

    scene.add(grp);
    chunks[idx] = { group: grp, cols: chunkCols, pickups: chunkPickups };
    for(var c = 0; c < chunkCols.length; c++) housesCol.push(chunkCols[c]);
  }

  function spawnLootAt(parent, list, x, z, type){
    var cfg = {
      fuel: { col: 0xef4444, h: 0.52, w: 0.36, d: 0.24, label: '⛽ XĂNG' },
      ammo: { col: 0x84cc16, h: 0.34, w: 0.46, d: 0.30, label: '🔫 ĐẠN' },
      med:  { col: 0xf8fafc, h: 0.30, w: 0.42, d: 0.32, label: '✚ Y TẾ' },
      gold: { col: 0xfbbf24, h: 0.36, w: 0.36, d: 0.36, label: '★ VÀNG' }
    }[type];
    var g = new THREE.Group();
    g.position.set(x, 0.55, z);
    var m = new THREE.Mesh(
      new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d),
      new THREE.MeshStandardMaterial({ color: cfg.col, emissive: cfg.col, emissiveIntensity: 0.38, roughness: 0.35, metalness: 0.35 })
    );
    m.castShadow = true;
    g.add(m);
    if(type === 'med'){
      var red = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      var c1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.34), red);
      var c2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.34), red);
      g.add(c1); g.add(c2);
    }
    var sp = XM_PERSON.makeLabelSprite(cfg.label, 'rgba(15,23,42,0.82)', '#fef9c3');
    sp.scale.set(1.05, 0.38, 1);
    sp.position.y = 0.72;
    g.add(sp);
    // Glowing ground ring
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.60, 16),
      new THREE.MeshBasicMaterial({ color: cfg.col, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI/2;
    ring.position.y = -0.50;
    g.add(ring);
    parent.add(g);
    var obj = { mesh: g, x: x, z: z, type: type, taken: false, phase: Math.random() * 6.28 };
    list.push(obj);
    pickups.push(obj);
  }

  function manageChunks(){
    var curIdx = Math.max(0, Math.floor(-state.truckZ / CHUNK_LEN));
    for(var i = Math.max(0, curIdx - 1); i <= curIdx + 2; i++){
      if(i * CHUNK_LEN <= ROUTE_LEN + 240) buildChunk(i);
    }
    Object.keys(chunks).forEach(function(k){
      var idx = parseInt(k, 10);
      if(idx < curIdx - 2 || idx > curIdx + 3){
        var ch = chunks[k];
        scene.remove(ch.group);
        ch.pickups.forEach(function(p){
          var pi = pickups.indexOf(p);
          if(pi >= 0) pickups.splice(pi, 1);
        });
        ch.cols.forEach(function(c){
          var ci = housesCol.indexOf(c);
          if(ci >= 0) housesCol.splice(ci, 1);
        });
        delete chunks[k];
      }
    });
  }

  // === DEMONS ===
  function spawnDemon(type, x, z){
    var d = XM_PERSON.makeDemon(type);
    d.g.position.set(x, 0, z);
    // Health bar above demon
    var bg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.12), new THREE.MeshBasicMaterial({color:0x111827, side:THREE.DoubleSide}));
    bg.position.set(0, 2.15, 0);
    d.g.add(bg);
    var fg = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.08), new THREE.MeshBasicMaterial({color:type==='boss'?0xff0044:0xef4444, side:THREE.DoubleSide}));
    fg.position.set(0, 2.15, 0.01);
    d.g.add(fg);
    d.hpBar = fg;
    d.hpBarBg = bg;
    d.atkCd = 0;
    d.spitCd = 2.0 + Math.random()*1.5;
    scene.add(d.g);
    demons.push(d);
    if(type === 'boss') state.bossAlive = true;
    return d;
  }

  function spawnWave(count, zCenter, includeBrute, includeBoss){
    var types = ['walker', 'walker', 'runner', 'spitter'];
    for(var i = 0; i < count; i++){
      var side = (i % 2 === 0) ? -1 : 1;
      var x = side * (ROAD_HALF + 3 + Math.random() * 14);
      var z = zCenter + (Math.random() - 0.5) * 32;
      var t = types[Math.floor(Math.random() * types.length)];
      spawnDemon(t, x, z);
    }
    if(includeBrute) spawnDemon('brute', (Math.random()>0.5?1:-1)*5.5, zCenter - 12);
    if(includeBoss && !state.bossSpawned){
      state.bossSpawned = true;
      spawnDemon('boss', 0, zCenter - 18);
      hSay('H: "CHÚA QUỶ XUẤT HIỆN! BẮN LIÊN TỤC!"', 6.0);
      toast('⚠ CHÚA QUỶ XUẤT HIỆN!', 'danger');
    }
  }

  // === TRACERS & SPARKS ===
  function addTracer(from, to, color){
    var geo = new THREE.BufferGeometry().setFromPoints([from, to]);
    var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color || 0xffe49e, transparent: true, opacity: 0.9 }));
    scene.add(line);
    tracers.push({ line: line, life: 0.07 });
  }

  function addSpark(pos, color, count){
    var mat = new THREE.MeshBasicMaterial({ color: color || 0xff4422 });
    var geo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    for(var i = 0; i < (count || 6); i++){
      var m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      scene.add(m);
      sparks.push({
        mesh: m,
        vx: (Math.random()-0.5)*7,
        vy: 2 + Math.random()*5,
        vz: (Math.random()-0.5)*7,
        life: 0.35 + Math.random()*0.25
      });
    }
  }

  // === COMBAT ===
  function getAimOrigin(){
    return camera.position.clone();
  }
  function getAimDir(){
    var dir = new THREE.Vector3(0, 0, -1);
    dir.applyQuaternion(camera.quaternion).normalize();
    return dir;
  }

  function damageDemon(d, dmg, hitPos){
    d.hp -= dmg;
    state.hitMarker = 0.16;
    if(hitPos) addSpark(hitPos, d.demonType === 'boss' ? 0xff0066 : 0xff3b30, 5);
    XM_AUDIO.playHit();
    if(d.hpBar){
      var ratio = Math.max(0, d.hp / d.maxHp);
      d.hpBar.scale.x = Math.max(0.01, ratio);
      d.hpBar.position.x = -0.42 * (1 - ratio);
    }
    if(d.hp <= 0){
      scene.remove(d.g);
      var idx = demons.indexOf(d);
      if(idx >= 0) demons.splice(idx, 1);
      state.kills++;
      state.gold += d.gold;
      XM_AUDIO.playKill();
      addSpark(d.g.position.clone().add(new THREE.Vector3(0,1.0,0)), 0xef4444, 14);
      if(d.demonType === 'boss'){
        state.bossAlive = false;
        toast('🏆 ĐÃ HẠ CHÚA QUỶ! +250 VÀNG', 'gold');
        hSay('H: "HẠ ĐƯỢC NÓ RỒI! PHÓNG THẲNG TỚI ĐIỂM B!"', 6);
      }
      // Small chance to drop bonus fuel/ammo
      if(Math.random() < 0.25){
        var curIdx = Math.max(0, Math.floor(-state.truckZ / CHUNK_LEN));
        if(chunks[curIdx]) spawnLootAt(chunks[curIdx].group, chunks[curIdx].pickups, d.g.position.x, d.g.position.z, Math.random()<0.4?'fuel':'ammo');
      }
    }
  }

  function fireWeapon(){
    if(state.mode !== 'playing' || state.fireCd > 0 || state.reloadTimer > 0) return;
    var w = WEAPONS[state.weaponIdx];

    if(w.id === 'bat'){
      state.fireCd = w.cd;
      state.swingTimer = 0.22;
      XM_AUDIO.playBat();
      var pPos = new THREE.Vector3(state.worldX, 1.2, state.worldZ);
      var fwd = getAimDir();
      for(var i = demons.length - 1; i >= 0; i--){
        var d = demons[i];
        var dv = d.g.position.clone().add(new THREE.Vector3(0,1.0,0)).sub(pPos);
        if(dv.length() <= w.range + 0.8 && dv.normalize().dot(fwd) > 0.25){
          damageDemon(d, w.dmg, d.g.position.clone().add(new THREE.Vector3(0,1.1,0)));
        }
      }
      return;
    }

    if(state.mag[state.weaponIdx] <= 0){
      startReload();
      return;
    }

    state.mag[state.weaponIdx]--;
    state.fireCd = w.cd;
    state.shake = Math.max(state.shake, w.id === 'shotgun' ? 0.14 : 0.05);
    if(w.id === 'shotgun') XM_AUDIO.playShotgun();
    else XM_AUDIO.playPistol();

    var origin = getAimOrigin();
    var baseDir = getAimDir();

    for(var p = 0; p < w.pellets; p++){
      var dir = baseDir.clone();
      dir.x += (Math.random() - 0.5) * w.spread;
      dir.y += (Math.random() - 0.5) * w.spread;
      dir.z += (Math.random() - 0.5) * w.spread;
      dir.normalize();

      var bestT = w.range;
      var bestD = null;
      for(var j = 0; j < demons.length; j++){
        var dm = demons[j];
        var r = dm.demonType === 'boss' ? 1.5 : (dm.demonType === 'brute' ? 1.1 : 0.78);
        var center = dm.g.position.clone().add(new THREE.Vector3(0, dm.demonType==='boss'?1.9:1.1, 0));
        var toC = center.sub(origin);
        var proj = toC.dot(dir);
        if(proj > 0 && proj < bestT){
          var perpSq = toC.lengthSq() - proj * proj;
          if(perpSq <= r * r){
            bestT = proj;
            bestD = dm;
          }
        }
      }
      var endPt = origin.clone().addScaledVector(dir, bestT);
      addTracer(origin.clone().addScaledVector(dir, 1.1).add(new THREE.Vector3(0,-0.25,0)), endPt, w.id==='shotgun'?0xffd27d:0xfff3b0);
      if(bestD) damageDemon(bestD, w.dmg, endPt);
    }

    if(state.mag[state.weaponIdx] === 0 && state.reserveAmmo > 0) startReload();
  }

  function startReload(){
    var w = WEAPONS[state.weaponIdx];
    if(w.id === 'bat' || state.reloadTimer > 0) return;
    if(state.mag[state.weaponIdx] >= w.mag || state.reserveAmmo <= 0) return;
    state.reloadTimer = w.reload;
    XM_AUDIO.playReload();
    toast('Đang nạp đạn ' + w.name + '...', 'info');
  }

  function switchWeapon(idx){
    if(idx < 0 || idx >= WEAPONS.length || state.weaponIdx === idx) return;
    state.weaponIdx = idx;
    state.reloadTimer = 0;
    attachWeaponMesh();
    toast('Vũ khí: ' + WEAPONS[idx].name, 'info');
  }

  function useMedkit(){
    if(state.medkits <= 0 || state.playerHp >= state.playerMaxHp) return;
    state.medkits--;
    state.playerHp = Math.min(state.playerMaxHp, state.playerHp + 45);
    XM_AUDIO.playLoot();
    toast('Đã dùng hộp y tế (+45 HP)', 'good');
    truck.rebuildCargoVisuals(state);
  }

  function refuelTruck(){
    if(state.fuelCans <= 0 || state.fuel >= state.maxFuel - 2) return;
    state.fuelCans--;
    state.fuel = Math.min(state.maxFuel, state.fuel + 45);
    XM_AUDIO.playLoot();
    hSay('H: "Đầy xăng rồi! Sẵn sàng phóng tiếp!"', 3.5);
    toast('Đã đổ xăng (+45 Xăng)', 'good');
    truck.rebuildCargoVisuals(state);
  }

  function toggleDrive(){
    if(state.mode !== 'playing') return;
    if(state.fuel <= 0){
      hSay('H: "Hết xăng rồi bạn ơi! Đổ xăng [F] hoặc đi tìm quanh quán!"', 4.5);
      toast('Hết xăng! Nhấn [F] để đổ bình xăng dự phòng.', 'danger');
      return;
    }
    state.truckDriving = !state.truckDriving;
    XM_AUDIO.playHorn();
    if(state.truckDriving){
      hSay('H: "Bám chắc cốp xe nhé, xuất phát!"', 3.2);
    } else {
      hSay('H: "Đã phanh dừng! Xuống gom đồ [E] đi!"', 3.2);
    }
  }

  function toggleBoard(){
    if(state.mode !== 'playing') return;
    if(state.onTruck){
      state.onTruck = false;
      state.worldX = state.truckX + 2.4;
      state.worldZ = state.truckZ + 1.8;
      toast('Đã xuống khỏi xe bán tải', 'info');
    } else {
      var dist = Math.hypot(state.worldX - state.truckX, state.worldZ - (state.truckZ + 1.8));
      if(dist <= 5.2){
        state.onTruck = true;
        state.localX = 0;
        state.localZ = 1.8;
        toast('Đã leo lên cốp xe của H', 'good');
      } else {
        toast('Hãy lại gần đuôi xe bán tải để lên cốp [E]', 'info');
      }
    }
  }

  // === UPGRADE MODAL ===
  function openUpgrade(){
    if(state.mode === 'upgrade'){ state.mode = 'playing'; $('upgrade-modal').style.display = 'none'; return; }
    if(state.mode !== 'playing') return;
    state.mode = 'upgrade';
    if(document.pointerLockElement) document.exitPointerLock();
    renderUpgradeModal();
    $('upgrade-modal').style.display = 'flex';
  }

  function renderUpgradeModal(){
    $('upg-gold').textContent = state.gold;
    var items = [
      { key: 'ram',    title: 'Giáp Mũi Xe Có Gai', desc: '+80 Máu xe · Húc chết quỷ ngay trên đường!', cost: 80 },
      { key: 'turret', title: 'Súng Máy Tự Động Trên Nóc', desc: 'Tự động khóa mục tiêu & bắn quỷ bám đuôi xe!', cost: 130 },
      { key: 'turbo',  title: 'Động Cơ Turbo', desc: '+35% tốc độ xe · Tiết kiệm 25% xăng!', cost: 100 },
      { key: 'tank',   title: 'Bình Xăng Phụ', desc: '+60 Xăng tối đa · Đổ đầy thêm 50 xăng!', cost: 70 }
    ];
    var html = '';
    items.forEach(function(it){
      var owned = state.upgrades[it.key];
      html += '<div class="upg-card' + (owned ? ' owned' : '') + '">'
        + '<div><b>' + it.title + '</b><p>' + it.desc + '</p></div>'
        + (owned
          ? '<span class="upg-badge">ĐÃ LẮP</span>'
          : '<button class="btn-buy" data-upg="' + it.key + '" data-cost="' + it.cost + '"' + (state.gold < it.cost ? ' disabled' : '') + '>' + it.cost + ' Vàng</button>')
        + '</div>';
    });
    // Quick repair & ammo pack
    html += '<div class="upg-card"><div><b>Sửa chữa xe bán tải</b><p>Hồi phục +60 Máu xe ngay lập tức</p></div>'
      + '<button class="btn-buy" data-upg="repair" data-cost="35"' + (state.gold < 35 ? ' disabled' : '') + '>35 Vàng</button></div>';
    html += '<div class="upg-card"><div><b>Mua hòm đạn lớn</b><p>+32 viên đạn dự trữ</p></div>'
      + '<button class="btn-buy" data-upg="ammo" data-cost="30"' + (state.gold < 30 ? ' disabled' : '') + '>30 Vàng</button></div>';
    $('upg-list').innerHTML = html;
    $('upg-list').querySelectorAll('.btn-buy').forEach(function(b){
      b.onclick = function(){
        var k = b.getAttribute('data-upg');
        var c = parseInt(b.getAttribute('data-cost'), 10);
        if(state.gold < c) return;
        state.gold -= c;
        XM_AUDIO.playLoot();
        if(k === 'repair'){ state.truckHp = Math.min(state.truckMaxHp, state.truckHp + 60); }
        else if(k === 'ammo'){ state.reserveAmmo += 32; truck.rebuildCargoVisuals(state); }
        else {
          state.upgrades[k] = true;
          if(k === 'ram'){ state.truckMaxHp += 80; state.truckHp += 80; truck.spikeGroup.visible = true; hSay('H: "Mũi xe lắp gai rồi! Quỷ tới là húc bay!"', 4); }
          if(k === 'turret'){ truck.turretGroup.visible = true; hSay('H: "Súng nóc sẵn sàng! Để nó yểm trợ!"', 4); }
          if(k === 'tank'){ state.maxFuel += 60; state.fuel = Math.min(state.maxFuel, state.fuel + 50); }
          if(k === 'turbo'){ hSay('H: "Turbo bật rồi, nghe tiếng máy đã chưa!"', 4); }
        }
        renderUpgradeModal();
      };
    });
  }

  // === DYNAMIC DAY -> SUNSET -> NIGHT LIGHTING ===
  function updateAtmosphere(){
    var t = Math.min(1, state.dist / ROUTE_LEN);
    // 0.0 -> 0.45 Day, 0.45 -> 0.72 Sunset, 0.72 -> 1.0 Night/Blood Moon
    var sky, fogC, sunI, hemiI, winGlow, hlI;
    if(t < 0.45){
      var k = t / 0.45;
      sky = new THREE.Color(0x88b4d8).lerp(new THREE.Color(0xc98a5b), k * 0.45);
      sunI = 1.18 - k * 0.22; hemiI = 0.72 - k * 0.14; winGlow = 0.25 + k * 0.4; hlI = 0.6 + k * 0.8;
    } else if(t < 0.72){
      var k2 = (t - 0.45) / 0.27;
      sky = new THREE.Color(0xaa9378).lerp(new THREE.Color(0x281b2e), k2);
      sunI = 0.96 * (1 - k2 * 0.65); hemiI = 0.58 * (1 - k2 * 0.55); winGlow = 0.65 + k2 * 0.9; hlI = 1.4 + k2 * 2.2;
    } else {
      var k3 = (t - 0.72) / 0.28;
      sky = new THREE.Color(0x281b2e).lerp(new THREE.Color(0x160f1d), k3);
      sunI = 0.34; hemiI = 0.28; winGlow = 1.65; hlI = 3.6;
    }
    fogC = sky;
    scene.background.copy(sky);
    scene.fog.color.copy(fogC);
    scene.fog.density = t > 0.7 ? 0.0115 : 0.0078;
    sunLight.intensity = sunI;
    hemiLight.intensity = hemiI;
    truck.headlight.intensity = hlI;
    truck.rearLight.intensity = t > 0.6 ? 1.5 : 0.75;
    XM_HOUSES.setNightGlow(winGlow);
  }

  // === UPDATE LOOP ===
  function update(dt){
    animT += dt;
    player.headP.visible = (state.mode !== 'playing');
    if(state.mode === 'title'){
      titleAngle += dt * 0.22;
      var cx = Math.sin(titleAngle) * 11.5;
      var cz = Math.cos(titleAngle) * 11.5 + 1.0;
      camera.position.set(cx, 4.6, cz);
      camera.lookAt(0, 1.5, -1.2);
      return;
    }
    if(state.mode !== 'playing'){
      XM_AUDIO.updateEngine(0, false);
      return;
    }

    // Timers
    if(state.fireCd > 0) state.fireCd -= dt;
    if(state.swingTimer > 0) state.swingTimer -= dt;
    if(state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt * 2.2);
    if(state.hitMarker > 0) state.hitMarker = Math.max(0, state.hitMarker - dt);
    if(state.shake > 0) state.shake = Math.max(0, state.shake - dt * 0.8);
    if(hSayTimer > 0){ hSayTimer -= dt; if(hSayTimer <= 0) $('h-chat').classList.remove('show'); }

    if(state.reloadTimer > 0){
      state.reloadTimer -= dt;
      if(state.reloadTimer <= 0){
        var w = WEAPONS[state.weaponIdx];
        var need = w.mag - state.mag[state.weaponIdx];
        var take = Math.min(need, state.reserveAmmo);
        state.mag[state.weaponIdx] += take;
        state.reserveAmmo -= take;
        truck.rebuildCargoVisuals(state);
      }
    }

    if(firing) fireWeapon();

    // Truck movement (Companion H driving!)
    var maxSpd = state.upgrades.turbo ? 19.5 : 14.2;
    if(state.truckDriving && state.fuel > 0 && state.truckHp > 0 && state.dist < ROUTE_LEN){
      state.truckSpeed = Math.min(maxSpd, state.truckSpeed + dt * 7.2);
      var burnRate = state.upgrades.turbo ? 1.15 : 1.52;
      state.fuel = Math.max(0, state.fuel - dt * burnRate);
      if(state.fuel <= 18 && Math.random() < dt * 0.25) hSay('H: "Sắp hết xăng rồi! Tìm bình xăng hoặc nhấn [F]!"', 3.5);
      if(state.fuel <= 0){ state.truckDriving = false; hSay('H: "Chết máy vì hết xăng rồi!"', 4.5); }
    } else {
      state.truckSpeed = Math.max(0, state.truckSpeed - dt * 13.0);
    }

    state.truckZ -= state.truckSpeed * dt;
    state.dist = Math.min(ROUTE_LEN, -state.truckZ);
    truck.group.position.set(state.truckX, Math.sin(animT * 22) * (state.truckSpeed > 1 ? 0.018 : 0), state.truckZ);
    truck.brakeMat.color.setHex(state.truckDriving ? 0x551111 : 0xff2222);
    truck.wheels.forEach(function(wh){ wh.rotation.x -= state.truckSpeed * dt * 2.1; });
    truck.tailgate.rotation.x = state.onTruck ? 0.2 : 1.25;
    XM_AUDIO.updateEngine(state.truckSpeed / maxSpd, state.truckSpeed > 0.5);

    // Move sun light with truck for consistent shadows
    sunLight.position.set(state.truckX + 28, 42, state.truckZ + 18);
    sunLight.target.position.set(state.truckX, 0, state.truckZ - 12);

    // Player movement
    var fwd = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw));
    var right = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    var mv = new THREE.Vector3();
    if(keys['KeyW']) mv.add(fwd);
    if(keys['KeyS']) mv.sub(fwd);
    if(keys['KeyD']) mv.add(right);
    if(keys['KeyA']) mv.sub(right);
    var moving = mv.lengthSq() > 0;
    if(moving) mv.normalize();

    if(state.onTruck){
      var pSpd = 4.2;
      state.localX = Math.max(-0.85, Math.min(0.85, state.localX + mv.x * pSpd * dt));
      state.localZ = Math.max(0.55, Math.min(3.05, state.localZ + mv.z * pSpd * dt));
      state.worldX = state.truckX + state.localX;
      state.worldZ = state.truckZ + state.localZ;
      player.g.position.set(state.worldX, 0.90, state.worldZ);
    } else {
      var wSpd = (keys['ShiftLeft'] || keys['ShiftRight']) ? 8.2 : 5.6;
      var nx = state.worldX + mv.x * wSpd * dt;
      var nz = state.worldZ + mv.z * wSpd * dt;
      nx = Math.max(-34, Math.min(34, nx));
      // simple house collision
      var blocked = false;
      for(var ci = 0; ci < housesCol.length; ci++){
        var hc = housesCol[ci];
        if(Math.abs(nx - hc.x) < hc.hw + 0.5 && Math.abs(nz - hc.z) < hc.hd + 0.5){ blocked = true; break; }
      }
      if(!blocked){ state.worldX = nx; state.worldZ = nz; }
      player.g.position.set(state.worldX, 0, state.worldZ);
    }
    player.g.rotation.y = state.yaw + Math.PI;
    XM_PERSON.animateWalk(player, animT, moving, 1.15);
    // Aim arm pose
    if(state.swingTimer > 0){
      player.armR.rotation.x = -1.6 + (0.22 - state.swingTimer) * 9.5;
    } else {
      player.armR.rotation.x = -1.35 + state.pitch * 0.7;
      player.foreR.rotation.x = -0.18;
    }

    // Camera (First-person-ish / crisp over-cab view, zero roll tilt!)
    var camY = state.onTruck ? 2.90 : 1.72;
    var shakeX = (Math.random()-0.5) * state.shake;
    var shakeY = (Math.random()-0.5) * state.shake;
    camera.position.set(state.worldX + shakeX, camY + shakeY, state.worldZ);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = state.yaw;
    camera.rotation.x = state.pitch;
    camera.rotation.z = 0;

    // Stream chunks & update atmosphere
    manageChunks();
    updateAtmosphere();

    // Checkpoints
    for(var cpi = 1; cpi < CHECKPOINTS.length; cpi++){
      var cp = CHECKPOINTS[cpi];
      if(!state.triggeredCp[cpi] && state.dist >= cp.dist - 55){
        state.triggeredCp[cpi] = true;
        lastCheckpointIdx = cpi;
        hSay(cp.msg, 6.2);
        toast('📍 ' + cp.name, 'gold');
        if(cp.wave > 0) spawnWave(cp.wave, state.truckZ - 34, cp.brute, cp.boss);
      }
    }

    // Victory at Point B!
    if(state.dist >= ROUTE_LEN - 8){
      state.mode = 'victory';
      state.truckDriving = false;
      if(document.pointerLockElement) document.exitPointerLock();
      XM_AUDIO.playVictory();
      showEndScreen(true);
      return;
    }

    // Ambient demon spawns along the highway
    state.spawnTimer -= dt;
    if(state.spawnTimer <= 0 && demons.length < 18 && state.dist > 60 && state.dist < ROUTE_LEN - 120){
      var hard = state.dist / ROUTE_LEN;
      state.spawnTimer = 4.6 - hard * 1.9;
      var cnt = 2 + Math.floor(Math.random() * 2 + hard * 2);
      var zSp = state.truckZ - (state.truckDriving ? 48 : 30);
      spawnWave(cnt, zSp, Math.random() < hard * 0.25, false);
    }

    // Update Pickups
    for(var pi = pickups.length - 1; pi >= 0; pi--){
      var pk = pickups[pi];
      if(pk.taken) continue;
      pk.mesh.rotation.y += dt * 1.8;
      pk.mesh.position.y = 0.56 + Math.sin(animT * 3.0 + pk.phase) * 0.12;
      var distToPlayer = Math.hypot(pk.x - state.worldX, pk.z - state.worldZ);
      var distToTruck = Math.hypot(pk.x - state.truckX, pk.z - state.truckZ);
      if(distToPlayer < 2.2 || (state.onTruck && distToTruck < 4.5 && !state.truckDriving)){
        pk.taken = true;
        if(pk.mesh.parent) pk.mesh.parent.remove(pk.mesh);
        pickups.splice(pi, 1);
        XM_AUDIO.playLoot();
        if(pk.type === 'fuel'){ state.fuelCans++; toast('+1 Bình Xăng (Cốp xe) · Nhấn [F] để đổ', 'good'); }
        if(pk.type === 'ammo'){ state.reserveAmmo += 18; toast('+18 Viên Đạn', 'good'); }
        if(pk.type === 'med'){ state.medkits++; toast('+1 Hộp Y Tế · Nhấn [Q] để dùng', 'good'); }
        if(pk.type === 'gold'){ state.gold += 30; toast('+30 Vàng / Phế liệu', 'gold'); }
        truck.rebuildCargoVisuals(state);
      }
    }

    // Companion H auto-fire + Roof Auto-Turret
    state.hGunCd -= dt;
    if(state.hGunCd <= 0 && demons.length > 0){
      var nearH = findClosestDemon(state.truckX, state.truckZ - 0.8, 22);
      if(nearH){
        state.hGunCd = 1.35;
        XM_AUDIO.playPistol();
        var fromH = new THREE.Vector3(state.truckX - 0.6, 1.65, state.truckZ - 0.6);
        var toH = nearH.g.position.clone().add(new THREE.Vector3(0, 1.2, 0));
        addTracer(fromH, toH, 0x93c5fd);
        damageDemon(nearH, 16, toH);
      }
    }
    if(state.upgrades.turret){
      state.turretCd -= dt;
      var tTgt = findClosestDemon(state.truckX, state.truckZ, 30);
      if(tTgt){
        truck.turretHead.lookAt(tTgt.g.position.x, 2.7, tTgt.g.position.z);
        if(state.turretCd <= 0){
          state.turretCd = 0.28;
          XM_AUDIO.playTurret();
          var fromT = new THREE.Vector3(state.truckX, 2.72, state.truckZ + 0.5);
          var toT = tTgt.g.position.clone().add(new THREE.Vector3(0, 1.2, 0));
          addTracer(fromT, toT, 0xfef08a);
          damageDemon(tTgt, 18, toT);
        }
      }
    }

    // Update Demons AI & Truck Ramming
    for(var di = demons.length - 1; di >= 0; di--){
      var d = demons[di];
      var targetX = state.onTruck ? state.truckX : state.worldX;
      var targetZ = state.onTruck ? state.truckZ + 1.4 : state.worldZ;
      var dx = targetX - d.g.position.x;
      var dz = targetZ - d.g.position.z;
      var dist = Math.hypot(dx, dz);

      // Remove demons left very far behind
      if(d.g.position.z - state.truckZ > 65){
        scene.remove(d.g); demons.splice(di, 1); continue;
      }

      // Truck front ram collision!
      var rdx = Math.abs(d.g.position.x - state.truckX);
      var rdz = d.g.position.z - (state.truckZ - 3.3);
      if(state.truckSpeed > 6 && rdx < 1.8 && Math.abs(rdz) < 1.5){
        var ramDmg = state.upgrades.ram ? 160 : 85;
        damageDemon(d, ramDmg, d.g.position.clone().add(new THREE.Vector3(0,1.0,0)));
        if(d.hp <= 0) continue;
      }

      // Move toward target
      if(dist > (d.demonType === 'spitter' ? 14 : 1.9)){
        var spd = d.speed;
        d.g.position.x += (dx / dist) * spd * dt;
        d.g.position.z += (dz / dist) * spd * dt;
        XM_PERSON.animateWalk(d, animT + di, true, spd / 4.2);
      } else {
        XM_PERSON.animateWalk(d, animT + di, false, 1);
      }
      d.g.rotation.y = Math.atan2(dx, dz);
      // Billboard health bar to camera
      if(d.hpBar){ d.hpBar.lookAt(camera.position); d.hpBarBg.lookAt(camera.position); }

      // Spitter ranged fireball
      if(d.demonType === 'spitter' && dist < 26){
        d.spitCd -= dt;
        if(d.spitCd <= 0){
          d.spitCd = 3.0;
          var fb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({color:0x38bdf8}));
          fb.position.set(d.g.position.x, 1.5, d.g.position.z);
          var dirF = new THREE.Vector3(dx, 0.2, dz).normalize();
          scene.add(fb);
          projectiles.push({ mesh: fb, vx: dirF.x * 16, vy: 0, vz: dirF.z * 16, dmg: d.dmg, life: 2.5 });
        }
      }

      // Melee attack
      d.atkCd -= dt;
      if(dist < (d.demonType === 'boss' ? 3.2 : 2.3) && d.atkCd <= 0){
        d.atkCd = 1.15;
        if(state.onTruck){
          state.truckHp = Math.max(0, state.truckHp - d.dmg * 0.7);
          state.playerHp = Math.max(0, state.playerHp - d.dmg * 0.45);
        } else {
          state.playerHp = Math.max(0, state.playerHp - d.dmg);
        }
        state.hurtFlash = 0.75;
        state.shake = Math.max(state.shake, 0.12);
        XM_AUDIO.playHurt();
      }
    }

    // Update enemy projectiles
    for(var pji = projectiles.length - 1; pji >= 0; pji--){
      var pj = projectiles[pji];
      pj.life -= dt;
      pj.mesh.position.x += pj.vx * dt;
      pj.mesh.position.z += pj.vz * dt;
      if(Math.hypot(pj.mesh.position.x - state.worldX, pj.mesh.position.z - state.worldZ) < 1.3){
        state.playerHp = Math.max(0, state.playerHp - pj.dmg);
        state.hurtFlash = 0.65;
        XM_AUDIO.playHurt();
        pj.life = 0;
      }
      if(pj.life <= 0){ scene.remove(pj.mesh); projectiles.splice(pji, 1); }
    }

    // Tracers & sparks
    for(var ti2 = tracers.length - 1; ti2 >= 0; ti2--){
      tracers[ti2].life -= dt;
      if(tracers[ti2].life <= 0){ scene.remove(tracers[ti2].line); tracers.splice(ti2, 1); }
    }
    for(var si2 = sparks.length - 1; si2 >= 0; si2--){
      var sp = sparks[si2];
      sp.life -= dt; sp.vy -= 14 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y = Math.max(0.05, sp.mesh.position.y + sp.vy * dt);
      sp.mesh.position.z += sp.vz * dt;
      if(sp.life <= 0){ scene.remove(sp.mesh); sparks.splice(si2, 1); }
    }

    // Check game over
    if(state.playerHp <= 0 || state.truckHp <= 0){
      state.mode = 'gameover';
      state.truckDriving = false;
      if(document.pointerLockElement) document.exitPointerLock();
      showEndScreen(false);
    }
  }

  function findClosestDemon(x, z, maxR){
    var best = null, bestD = maxR;
    for(var i = 0; i < demons.length; i++){
      var dm = demons[i];
      var d = Math.hypot(dm.g.position.x - x, dm.g.position.z - z);
      if(d < bestD){ bestD = d; best = dm; }
    }
    return best;
  }

  function updateHUD(){
    if(!state) return;
    var pct = Math.min(100, (state.dist / ROUTE_LEN) * 100);
    $('route-fill').style.width = pct.toFixed(1) + '%';
    $('route-truck').style.left = pct.toFixed(1) + '%';
    $('dist-text').textContent = Math.floor(state.dist) + ' / ' + ROUTE_LEN + 'm';
    $('zone-text').textContent = CHECKPOINTS[lastCheckpointIdx].name;
    $('time-badge').textContent = pct < 45 ? '☀ Ban ngày' : (pct < 72 ? '🌇 Hoàng hôn' : '☾ Đêm Quỷ');

    $('fuel-val').textContent = Math.round(state.fuel) + '/' + state.maxFuel;
    $('fuel-bar').style.width = Math.max(0, (state.fuel / state.maxFuel) * 100) + '%';
    $('truck-hp-val').textContent = Math.round(state.truckHp) + '/' + state.truckMaxHp;
    $('truck-hp-bar').style.width = Math.max(0, (state.truckHp / state.truckMaxHp) * 100) + '%';
    $('gold-val').textContent = state.gold;
    $('kill-val').textContent = state.kills;

    $('hp-val').textContent = Math.round(state.playerHp) + '/' + state.playerMaxHp;
    $('hp-bar').style.width = Math.max(0, (state.playerHp / state.playerMaxHp) * 100) + '%';

    var w = WEAPONS[state.weaponIdx];
    $('weapon-name').textContent = w.name;
    $('ammo-val').textContent = w.id === 'bat' ? '∞' : (state.mag[state.weaponIdx] + ' / ' + state.reserveAmmo);
    $('cargo-info').textContent = '⛽ ' + state.fuelCans + ' · ✚ ' + state.medkits;
    $('btn-drive').textContent = state.truckDriving ? '[G] Dừng xe' : '[G] H lái tiếp';
    $('btn-drive').classList.toggle('active', state.truckDriving);
    $('btn-board').textContent = state.onTruck ? '[E] Xuống xe' : '[E] Lên cốp xe';

    $('hurt-vignette').style.opacity = state.hurtFlash.toFixed(2);
    $('crosshair').classList.toggle('hit', state.hitMarker > 0);
  }

  function showEndScreen(win){
    var m = $('end-screen');
    m.style.display = 'flex';
    $('end-title').textContent = win ? '🎉 CHIẾN THẮNG! ĐÃ TỚI ĐIỂM B' : '💀 THẤT BẠI TRÊN ĐƯỜNG QUỶ';
    $('end-sub').textContent = win
      ? 'Bạn và H đã lái chiếc xe bán tải vượt qua 5.000m đầy ác quỷ tới Pháo Đài An Toàn!'
      : (state.truckHp <= 0 ? 'Xe bán tải của H đã bị bầy quỷ phá hủy...' : 'Bạn đã gục ngã giữa đường...');
    $('end-stats').textContent = 'Quãng đường: ' + Math.floor(state.dist) + 'm  ·  Quỷ đã hạ: ' + state.kills + '  ·  Vàng: ' + state.gold;
  }

  function startGame(){
    // Clear previous entities
    demons.forEach(function(d){ scene.remove(d.g); }); demons = [];
    projectiles.forEach(function(p){ scene.remove(p.mesh); }); projectiles = [];
    tracers.forEach(function(t){ scene.remove(t.line); }); tracers = [];
    sparks.forEach(function(s){ scene.remove(s.mesh); }); sparks = [];
    Object.keys(chunks).forEach(function(k){ scene.remove(chunks[k].group); });
    chunks = {}; housesCol = []; pickups = [];

    state = resetState();
    lastCheckpointIdx = 0;
    state.mode = 'playing';
    truck.spikeGroup.visible = false;
    truck.turretGroup.visible = false;
    truck.group.position.set(0, 0, 0);
    truck.rebuildCargoVisuals(state);
    attachWeaponMesh();
    manageChunks();
    updateAtmosphere();

    // Starter demon scouts a bit down the road
    spawnDemon('walker', -3.5, -48);
    spawnDemon('walker', 3.8, -58);

    $('title-screen').style.display = 'none';
    $('end-screen').style.display = 'none';
    $('upgrade-modal').style.display = 'none';
    $('hud').style.display = 'block';
    hSay('H: "Sẵn sàng rồi! Nhấn [G] để tôi lái xe từ A tới B, bạn bắn quỷ từ cốp xe nhé!"', 6.5);
    XM_AUDIO.playHorn();
  }

  function loop(now){
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    if(state){
      update(dt);
      updateHUD();
    }
    renderer.render(scene, camera);
  }

  function bindInputs(){
    window.addEventListener('keydown', function(e){
      if(e.repeat) return;
      keys[e.code] = true;
      if(!state || state.mode !== 'playing'){
        if(e.code === 'Escape' && state && state.mode === 'upgrade') openUpgrade();
        return;
      }
      if(e.code === 'KeyG') toggleDrive();
      else if(e.code === 'KeyE') toggleBoard();
      else if(e.code === 'KeyR') startReload();
      else if(e.code === 'KeyQ') useMedkit();
      else if(e.code === 'KeyF') refuelTruck();
      else if(e.code === 'KeyU') openUpgrade();
      else if(e.code === 'Digit1') switchWeapon(0);
      else if(e.code === 'Digit2') switchWeapon(1);
      else if(e.code === 'Digit3') switchWeapon(2);
    });
    window.addEventListener('keyup', function(e){ keys[e.code] = false; });

    var cv = $('game-canvas');
    cv.addEventListener('mousedown', function(e){
      if(!state || state.mode !== 'playing') return;
      if(e.button === 0){
        firing = true;
        fireWeapon();
      }
      isDragging = true;
      lastMouse.x = e.clientX; lastMouse.y = e.clientY;
      // Optional pointer lock for smooth FPS aiming
      if(cv.requestPointerLock && document.pointerLockElement !== cv){
        try { cv.requestPointerLock(); } catch(_){}
      }
    });
    window.addEventListener('mouseup', function(){ firing = false; isDragging = false; });
    document.addEventListener('pointerlockchange', function(){
      mouseLocked = (document.pointerLockElement === cv);
    });
    window.addEventListener('mousemove', function(e){
      if(!state || state.mode !== 'playing') return;
      if(mouseLocked){
        state.yaw -= e.movementX * 0.0024;
        state.pitch = Math.max(-0.65, Math.min(0.65, state.pitch - e.movementY * 0.0022));
      } else if(isDragging){
        state.yaw -= (e.clientX - lastMouse.x) * 0.0055;
        state.pitch = Math.max(-0.65, Math.min(0.65, state.pitch - (e.clientY - lastMouse.y) * 0.0045));
        lastMouse.x = e.clientX; lastMouse.y = e.clientY;
      }
    });
    window.addEventListener('wheel', function(e){
      if(!state || state.mode !== 'playing') return;
      var next = (state.weaponIdx + (e.deltaY > 0 ? 1 : 2)) % WEAPONS.length;
      switchWeapon(next);
    });

    $('btn-play').onclick = startGame;
    $('btn-retry').onclick = startGame;
    $('btn-drive').onclick = toggleDrive;
    $('btn-board').onclick = toggleBoard;
    $('btn-upgrade').onclick = openUpgrade;
    $('btn-close-upg').onclick = openUpgrade;
    $('btn-mute').onclick = function(){
      var m = XM_AUDIO.toggleMute();
      $('btn-mute').textContent = m ? '🔇' : '🔊';
    };
  }

  window.addEventListener('DOMContentLoaded', function(){
    state = resetState();
    initThree();
    manageChunks();
    updateAtmosphere();
    bindInputs();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  });
})();
