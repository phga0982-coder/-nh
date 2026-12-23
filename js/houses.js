/* Upgraded Vietnamese Houses & Shops based on XuongMay_V13_3D (house.js, SHOPK, HCOL, ACC) */
(function(global){
  'use strict';

  var HCOL = ['#8c7760','#9a846c','#6d685f','#7d6250','#a18b72','#5a5d62','#8f6a52','#6f6e63','#9f8e77','#796857','#64676d','#8c775f'];
  var ACC = ['#b84324','#1f5f70','#c98324','#2c5c43','#543c6e','#254f85','#8a2e38'];
  var SHOPK = [
    {k:'grocery',  n:'TẠP HÓA',       c:'#e5e7eb', a:'#2d5c43', sub:'NƯỚC · ĐỒ KHÔ · ĐỒ DÙNG'},
    {k:'cafe',     n:'CÀ PHÊ',        c:'#fde68a', a:'#6b3f1d', sub:'PHIN SỮA ĐÁ · TRÀ ĐÁ'},
    {k:'eatery',   n:'QUÁN CƠM',      c:'#fecaca', a:'#9e2424', sub:'CƠM TẤM · PHỞ · BÚN BÒ'},
    {k:'repair',   n:'SỬA XE',        c:'#fca5a5', a:'#2e3744', sub:'XĂNG · PHỤ TÙNG · HÀN XÌ'},
    {k:'phone',    n:'ĐIỆN THOẠI',    c:'#bfdbfe', a:'#1e4b9e', sub:'MÁY MỚI · SỬA CHỮA · PHỤ KIỆN'},
    {k:'pharmacy', n:'NHÀ THUỐC',     c:'#bbf7d0', a:'#166534', sub:'THUỐC TÂY · BĂNG GẠC · Y TẾ'},
    {k:'laundry',  n:'GIẶT ỦI',       c:'#c7d2fe', a:'#3730a3', sub:'GIẶT SẤY NHANH · LẤY LIỀN'},
    {k:'conv',     n:'TIỆN LỢI 24H',  c:'#fed7aa', a:'#b94a2c', sub:'MỞ CỬA CẢ ĐÊM · ĐỦ MỌI THỨ'},
    {k:'electro',  n:'SỬA ĐIỆN TỬ',   c:'#e9d5ff', a:'#5b21b6', sub:'XƯỞNG MÁY · LINH KIỆN · PIN'}
  ];

  var _texCache = {};
  var _matCache = {};
  var _windowMats = [];

  function rnd(n){ return Math.random() * n; }
  function mulberry(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function shade(hex, k){ var c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }

  function canvasTex(w, h, fn, rx, ry){
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d'); fn(ctx, w, h);
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx || 1, ry || 1);
    return t;
  }

  function plasterTex(color, seed){
    var k = 'pl|' + color + '|' + seed;
    if(_texCache[k]) return _texCache[k];
    var R = mulberry(seed * 997 + 17);
    var t = canvasTex(256, 256, function(g, w, h){
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      // subtle mottled stucco
      for(var i = 0; i < 160; i++){
        var a = 0.03 + R()*0.05;
        g.fillStyle = R() > 0.5 ? 'rgba(255,250,240,'+a+')' : 'rgba(28,22,16,'+a+')';
        g.fillRect(R()*w, R()*h, 10 + R()*36, 10 + R()*36);
      }
      // vertical rain streaks from top
      for(var s = 0; s < 14; s++){
        g.fillStyle = 'rgba(26,20,14,' + (0.05 + R()*0.11) + ')';
        g.fillRect(R()*w, 0, 2 + R()*6, h * (0.25 + R()*0.55));
      }
      // hairline cracks
      g.strokeStyle = 'rgba(30,24,18,0.22)'; g.lineWidth = 1.2;
      for(var c = 0; c < 6; c++){
        var x = R()*w, y = R()*h;
        g.beginPath(); g.moveTo(x, y);
        for(var j = 0; j < 4; j++){ x += (R()-0.5)*22; y += R()*18; g.lineTo(x, y); }
        g.stroke();
      }
      // bottom damp gradient
      var gr = g.createLinearGradient(0, h*0.65, 0, h);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(22,18,14,0.34)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, 1, 1);
    _texCache[k] = t; return t;
  }

  function brickTex(color, seed){
    var k = 'br|' + color + '|' + seed;
    if(_texCache[k]) return _texCache[k];
    var R = mulberry(seed * 431 + 7);
    var col = new THREE.Color(color);
    var t = canvasTex(256, 256, function(g, w, h){
      g.fillStyle = '#9c9284'; g.fillRect(0, 0, w, h);
      for(var r = 0; r < 16; r++){
        for(var c = -1; c < 8; c++){
          var off = (r % 2) * 16;
          var vv = Math.floor((R()-0.5) * 34);
          var rr = Math.max(0, Math.min(255, Math.round(col.r*255) + vv));
          var gg = Math.max(0, Math.min(255, Math.round(col.g*255) + vv));
          var bb = Math.max(0, Math.min(255, Math.round(col.b*255) + vv));
          g.fillStyle = 'rgb('+rr+','+gg+','+bb+')';
          g.fillRect(c*32 + off + 1, r*16 + 1, 30, 14);
        }
      }
      // peeled plaster patch
      if(seed % 2 === 1){
        g.fillStyle = 'rgba(205,196,180,0.58)';
        g.fillRect(0, 0, w*0.42, h*0.36);
      }
      var gr = g.createLinearGradient(0, h*0.65, 0, h);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(24,18,12,0.38)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, 2, 2);
    _texCache[k] = t; return t;
  }

  function roofTileTex(color, isTin){
    var k = 'rf|' + color + '|' + (isTin ? 1 : 0);
    if(_texCache[k]) return _texCache[k];
    var t = canvasTex(256, 256, function(g, w, h){
      g.fillStyle = color; g.fillRect(0, 0, w, h);
      if(isTin){
        for(var x = 0; x < w; x += 12){
          g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, 0, 4, h);
          g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x+4, 0, 3, h);
        }
        // rust streaks
        for(var i = 0; i < 18; i++){
          g.fillStyle = 'rgba(110,48,22,0.20)';
          g.fillRect(rnd(w), rnd(h), 4+rnd(16), 24+rnd(60));
        }
      } else {
        for(var y = 0; y < h; y += 22){
          for(var x2 = 0; x2 < w; x2 += 24){
            var off = (Math.floor(y/22)%2)*12;
            g.fillStyle = 'rgba(0,0,0,0.16)';
            g.fillRect(x2 + off, y + 18, 24, 4);
            g.fillStyle = 'rgba(255,255,255,0.08)';
            g.fillRect(x2 + off + 2, y + 2, 20, 6);
          }
        }
      }
    }, 2, 2);
    _texCache[k] = t; return t;
  }

  function signTex(title, sub, bg, accent){
    var k = 'sg|' + title + '|' + bg;
    if(_texCache[k]) return _texCache[k];
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 144;
    var g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 512, 144);
    g.strokeStyle = '#fde68a'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 128);
    g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(8, 96, 496, 40);
    g.font = 'bold 54px "Be Vietnam Pro", sans-serif';
    g.fillStyle = '#fff9eb'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6;
    g.fillText(title, 256, 56);
    g.shadowBlur = 0;
    g.font = '600 22px "Be Vietnam Pro", sans-serif';
    g.fillStyle = accent || '#fef08a';
    g.fillText(sub || 'MỞ CỬA', 256, 116);
    var t = new THREE.CanvasTexture(cv);
    _texCache[k] = t; return t;
  }

  function getMat(col, metal, rough, emis, map){
    var k = col+'|'+metal+'|'+rough+'|'+(emis||0)+'|'+(map?map.uuid:'');
    if(!_matCache[k]){
      var o = {color:col, roughness:rough===undefined?0.85:rough, metalness:metal||0};
      if(map){ o.map = map; o.color = 0xffffff; }
      if(emis){ o.emissive = new THREE.Color(emis); o.emissiveIntensity = 0.85; }
      _matCache[k] = new THREE.MeshStandardMaterial(o);
    }
    return _matCache[k];
  }

  function box(grp, x, y, z, w, h, d, m, ry){
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    if(ry) mesh.rotation.y = ry;
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh); return mesh;
  }

  function cyl(grp, x, y, z, rt, rb, h, m, seg){
    var mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    grp.add(mesh); return mesh;
  }

  function addWindow(grp, wx, wy, wz, ww, hh, faceSign, frameMat, shutterMat, lit){
    var g = new THREE.Group();
    g.position.set(wx, wy, wz);
    if(faceSign < 0) g.rotation.y = Math.PI;
    // Recessed sill & lintel
    box(g, 0, -hh/2 - 0.05, 0.07, ww + 0.20, 0.10, 0.22, frameMat);
    box(g, 0, hh/2 + 0.06, 0.06, ww + 0.22, 0.12, 0.20, frameMat);
    // Outer frame
    box(g, -ww/2 - 0.04, 0, 0.03, 0.08, hh + 0.08, 0.10, frameMat);
    box(g, ww/2 + 0.04, 0, 0.03, 0.08, hh + 0.08, 0.10, frameMat);
    // Glass pane (glows warmly at night!)
    var glassMat = lit
      ? new THREE.MeshStandardMaterial({color:0xffdf9e, emissive:0xffb347, emissiveIntensity:0.55, roughness:0.2, metalness:0.3})
      : new THREE.MeshStandardMaterial({color:0x334155, roughness:0.18, metalness:0.65});
    if(lit) _windowMats.push(glassMat);
    box(g, 0, 0, 0.015, ww - 0.02, hh - 0.02, 0.03, glassMat);
    // Mullion crossbars
    box(g, 0, 0, 0.04, 0.05, hh, 0.04, frameMat);
    box(g, 0, 0.06, 0.04, ww, 0.05, 0.04, frameMat);
    // Security iron grille bars
    for(var i = -1; i <= 1; i++){
      box(g, i * ww * 0.28, 0, 0.055, 0.022, hh, 0.022, getMat('#272b33', 0.7, 0.4));
    }
    // Side wooden shutters
    if(shutterMat){
      box(g, -ww/2 - 0.22, 0, 0.05, 0.30, hh, 0.05, shutterMat);
      box(g, ww/2 + 0.22, 0, 0.05, 0.30, hh, 0.05, shutterMat);
    }
    grp.add(g);
  }

  function addBalcony(grp, x, y, z, w, depth, faceSign, slabMat, railMat){
    var g = new THREE.Group();
    g.position.set(x, y, z);
    if(faceSign < 0) g.rotation.y = Math.PI;
    box(g, 0, 0, depth/2, w, 0.16, depth, slabMat);
    // Decorative brackets
    box(g, -w*0.38, -0.18, depth*0.35, 0.14, 0.26, depth*0.65, slabMat);
    box(g, w*0.38, -0.18, depth*0.35, 0.14, 0.26, depth*0.65, slabMat);
    // Iron railing top bar & balusters
    var rh = 0.92;
    box(g, 0, rh, depth - 0.06, w, 0.06, 0.06, railMat);
    box(g, -w/2 + 0.04, rh, depth/2, 0.06, 0.06, depth, railMat);
    box(g, w/2 - 0.04, rh, depth/2, 0.06, 0.06, depth, railMat);
    var nBars = Math.max(5, Math.floor(w / 0.32));
    for(var i = 0; i <= nBars; i++){
      var bx = -w/2 + 0.06 + (i / nBars) * (w - 0.12);
      box(g, bx, rh/2, depth - 0.06, 0.035, rh, 0.035, railMat);
    }
    // Planter box with greenery on balcony
    box(g, -w*0.26, 0.20, depth - 0.22, 0.82, 0.24, 0.26, getMat('#8c4327', 0, 0.85));
    box(g, -w*0.26, 0.42, depth - 0.22, 0.72, 0.28, 0.24, getMat('#2f6e3a', 0, 0.9));
    // AC outdoor unit mounted beside balcony
    box(g, w*0.34, 0.72, 0.22, 0.76, 0.50, 0.28, getMat('#d8dce0', 0.25, 0.5));
    cyl(g, w*0.24, 0.72, 0.37, 0.16, 0.16, 0.03, getMat('#1f2937', 0.5, 0.4), 10);
    g.children[g.children.length-1].rotation.x = Math.PI/2;
    grp.add(g);
  }

  /**
   * Builds an upgraded Vietnamese house/shophouse based on XuongMay_V13_3D.
   * Local coords: faces +Z (front facade at z = +depth/2).
   * Returns { group, width, depth, collider, shopKind, lootSpots }
   */
  function buildUpgradedHouse(opts){
    opts = opts || {};
    var seed = opts.seed || 1;
    var R = mulberry(seed * 733 + 11);
    var w = opts.w || (6.8 + Math.floor(R()*3)*1.2);
    var d = opts.d || 6.6;
    var floors = opts.floors || (R() > 0.42 ? 2 : 1);
    var fh = 3.25;
    var H = floors * fh;
    var isShop = !!opts.shop;
    var openFront = isShop && opts.openFront !== false;
    var shopData = opts.shopData || SHOPK[seed % SHOPK.length];
    var baseCol = isShop ? shopData.c : HCOL[seed % HCOL.length];
    var accCol = isShop ? shopData.a : ACC[seed % ACC.length];
    var useBrick = !isShop && (R() > 0.58);
    var wallMap = useBrick ? brickTex(baseCol, seed) : plasterTex(baseCol, seed);
    var wallMat = getMat(baseCol, 0, 0.88, 0, wallMap);
    var sideMat = getMat(shade(baseCol, 0.88), 0, 0.90);
    var trimMat = getMat('#dfd8cb', 0, 0.82);
    var plinthMat = getMat('#6f6a61', 0, 0.92);
    var ironMat = getMat('#232730', 0.72, 0.38);
    var woodMat = getMat('#5c3d24', 0, 0.84);
    var shutterMat = getMat(shade(accCol, 0.92), 0, 0.80);

    var grp = new THREE.Group();
    var lootSpots = [];
    var frontZ = d / 2;

    if(openFront){
      // Enterable ground floor shop bay (upgraded from XuongMay_V13_3D openFront!)
      box(grp, 0, 0.08, 0, w, 0.16, d, getMat('#d4cdc0', 0, 0.72)); // tiled interior floor
      // Side & rear walls
      box(grp, -w/2 + 0.18, fh/2, 0, 0.36, fh, d, wallMat);
      box(grp, w/2 - 0.18, fh/2, 0, 0.36, fh, d, wallMat);
      box(grp, 0, fh/2, -d/2 + 0.18, w, fh, 0.36, wallMat);
      // Interior ceiling + glowing tube lights
      box(grp, 0, fh - 0.09, 0, w, 0.18, d, trimMat);
      var tubeMat = new THREE.MeshBasicMaterial({color:0xfff4cf});
      box(grp, 0, fh - 0.22, 0.6, w*0.58, 0.06, 0.18, tubeMat);
      box(grp, 0, fh - 0.22, -1.4, w*0.58, 0.06, 0.18, tubeMat);
      // Front columns framing the open shopfront
      box(grp, -w/2 + 0.24, fh/2, frontZ - 0.18, 0.42, fh, 0.42, trimMat);
      box(grp, w/2 - 0.24, fh/2, frontZ - 0.18, 0.42, fh, 0.42, trimMat);
      // Shop counter & side shelves inside
      var cw = Math.min(3.2, w - 2.2);
      box(grp, 0, 0.56, -1.35, cw, 0.96, 0.78, woodMat);
      box(grp, 0, 1.08, -1.35, cw + 0.10, 0.08, 0.86, getMat('#ebe5d9', 0, 0.45));
      [-w/2 + 0.62, w/2 - 0.62].forEach(function(sx, idx){
        box(grp, sx, 0.95, -0.1, 0.48, 1.75, 2.2, woodMat);
        for(var sh = 0; sh < 3; sh++){
          var pCol = [accCol, '#eab308', '#38bdf8', '#ef4444'][(sh + idx) % 4];
          box(grp, sx, 0.50 + sh*0.48, -0.1, 0.42, 0.24, 1.85, getMat(pCol, 0.1, 0.6));
        }
      });
      // Green cross neon sign for pharmacy
      if(shopData.k === 'pharmacy'){
        var crossM = new THREE.MeshBasicMaterial({color:0x22c55e});
        box(grp, w/2 - 0.1, 2.2, frontZ + 0.25, 0.62, 0.18, 0.08, crossM);
        box(grp, w/2 - 0.1, 2.2, frontZ + 0.25, 0.18, 0.62, 0.08, crossM);
      }
      // Interior loot position
      lootSpots.push(new THREE.Vector3(0, 0.22, 0.35));
      lootSpots.push(new THREE.Vector3(0, 1.15, -1.35));

      // Upper floor(s) if floors > 1
      if(floors > 1){
        var uh = (floors - 1) * fh;
        box(grp, 0, fh + uh/2, 0, w, uh, d, wallMat);
      }
    } else {
      // Solid house volume
      box(grp, 0, H/2, 0, w, H, d, wallMat);
      // Recessed front porch / tiled veranda + stone steps
      box(grp, 0, 0.14, frontZ + 0.85, w - 0.4, 0.28, 1.7, plinthMat);
      box(grp, 0, 0.07, frontZ + 1.85, 2.2, 0.14, 0.55, trimMat);
      // Front double wooden door with transom window
      box(grp, -w*0.18, 1.25, frontZ + 0.04, 1.26, 2.28, 0.10, woodMat);
      box(grp, -w*0.18, 1.25, frontZ + 0.08, 0.08, 2.28, 0.06, getMat('#3a2514', 0, 0.8));
      box(grp, -w*0.18, 2.52, frontZ + 0.04, 1.38, 0.28, 0.12, trimMat);
      // Porch canopy & supporting pillars
      box(grp, 0, 2.72, frontZ + 0.90, w - 0.2, 0.18, 1.8, trimMat);
      box(grp, -w*0.42, 1.44, frontZ + 1.56, 0.20, 2.56, 0.20, trimMat);
      box(grp, w*0.42, 1.44, frontZ + 1.56, 0.20, 2.56, 0.20, trimMat);
      // Warm glowing porch lantern
      var lpMat = new THREE.MeshBasicMaterial({color:0xffdca0});
      box(grp, -w*0.18 + 0.92, 1.88, frontZ + 0.14, 0.16, 0.24, 0.16, lpMat);
      // Ground floor window
      addWindow(grp, w*0.24, 1.55, frontZ + 0.02, 1.24, 1.42, 1, trimMat, shutterMat, R() > 0.25);
      // Loot spot on porch
      lootSpots.push(new THREE.Vector3(0.5, 0.35, frontZ + 1.05));
    }

    // Architectural plinth, corner pilasters & floor belt-courses
    box(grp, 0, 0.16, frontZ + 0.04, w + 0.16, 0.32, 0.18, plinthMat);
    box(grp, 0, 0.16, -frontZ - 0.04, w + 0.16, 0.32, 0.18, plinthMat);
    [-1, 1].forEach(function(sd){
      box(grp, sd*(w/2 - 0.04), H/2, frontZ + 0.04, 0.24, H, 0.14, trimMat);
      box(grp, sd*(w/2 - 0.04), H/2, -frontZ - 0.04, 0.24, H, 0.14, trimMat);
    });
    for(var f = 1; f <= floors; f++){
      box(grp, 0, f * fh, 0, w + 0.22, 0.18, d + 0.22, trimMat);
    }

    // Upper floor windows & upgraded balcony
    for(var fl = 2; fl <= floors; fl++){
      var wy = (fl - 1)*fh + 1.65;
      addBalcony(grp, 0, (fl - 1)*fh + 0.06, frontZ + 0.02, w - 0.9, 1.05, 1, trimMat, ironMat);
      addWindow(grp, -w*0.26, wy, frontZ + 0.02, 1.18, 1.44, 1, trimMat, shutterMat, R() > 0.2);
      addWindow(grp, w*0.26, wy, frontZ + 0.02, 1.18, 1.44, 1, trimMat, shutterMat, R() > 0.2);
      // Side windows
      addWindow(grp, w/2 + 0.02, wy, 0.0, 1.10, 1.25, 1, trimMat, null, R() > 0.5);
    }

    // Shop signboard & striped awning
    if(isShop){
      var signM = getMat('#ffffff', 0.1, 0.4, 0, signTex(shopData.n, shopData.sub, accCol, '#fef08a'));
      box(grp, 0, fh + 0.42, frontZ + 0.26, w - 0.35, 1.02, 0.14, signM);
      // Canopy awning sloping forward
      var awG = new THREE.Group();
      awG.position.set(0, fh - 0.52, frontZ + 0.72);
      awG.rotation.x = 0.22;
      box(awG, 0, 0, 0, w - 0.1, 0.08, 1.45, getMat(accCol, 0.1, 0.7));
      var nStripe = Math.max(6, Math.floor(w / 0.68));
      for(var s = 0; s < nStripe; s++){
        var sx = -w/2 + 0.35 + s * ((w - 0.7) / Math.max(1, nStripe - 1));
        box(awG, sx, -0.05, 0.68, 0.34, 0.14, 0.06, getMat(s % 2 ? '#f8fafc' : accCol, 0, 0.8));
      }
      grp.add(awG);
    }

    // Roof: pitched tiled/corrugated gable OR flat parapet with water tank & solar panel
    var useGable = (floors === 1) || (R() > 0.48);
    if(useGable){
      var isTin = R() > 0.52;
      var rfCol = isTin ? (seed%2 ? '#785038' : '#5e6b78') : '#9c4a32';
      var rfTex = roofTileTex(rfCol, isTin);
      var rfMat = getMat(rfCol, isTin?0.45:0.05, isTin?0.55:0.82, 0, rfTex);
      var rise = 1.65;
      var slopeLen = Math.hypot(d/2 + 0.55, rise);
      var ang = Math.atan2(rise, d/2 + 0.55);
      // Front & rear slopes
      var s1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.14, slopeLen), rfMat);
      s1.position.set(0, H + rise/2, (d/2 + 0.55)/2);
      s1.rotation.x = ang; s1.castShadow = true; s1.receiveShadow = true;
      grp.add(s1);
      var s2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.85, 0.14, slopeLen), rfMat);
      s2.position.set(0, H + rise/2, -(d/2 + 0.55)/2);
      s2.rotation.x = -ang; s2.castShadow = true; s2.receiveShadow = true;
      grp.add(s2);
      // Ridge cap
      box(grp, 0, H + rise + 0.08, 0, w + 0.88, 0.16, 0.24, getMat(shade(rfCol, 0.65), 0.3, 0.6));
      // Gable end triangles
      var gShape = new THREE.Shape();
      gShape.moveTo(-d/2, 0); gShape.lineTo(d/2, 0); gShape.lineTo(0, rise); gShape.closePath();
      var gGeo = new THREE.ExtrudeGeometry(gShape, {depth: w, bevelEnabled: false});
      gGeo.rotateY(Math.PI/2); gGeo.translate(-w/2, H, 0);
      var gMesh = new THREE.Mesh(gGeo, sideMat);
      gMesh.castShadow = true; gMesh.receiveShadow = true;
      grp.add(gMesh);
    } else {
      // Flat parapet roof with coping cap, steel water tank stand & solar panel
      box(grp, 0, H + 0.38, frontZ - 0.08, w + 0.18, 0.62, 0.16, trimMat);
      box(grp, 0, H + 0.38, -frontZ + 0.08, w + 0.18, 0.62, 0.16, trimMat);
      box(grp, -w/2 + 0.08, H + 0.38, 0, 0.16, 0.62, d, trimMat);
      box(grp, w/2 - 0.08, H + 0.38, 0, 0.16, 0.62, d, trimMat);
      // Steel 4-leg stand + blue water tank (signature XuongMay_V13_3D detail!)
      var tx = w*0.24, tz = -d*0.18;
      [[-0.36,-0.36],[0.36,-0.36],[-0.36,0.36],[0.36,0.36]].forEach(function(lg){
        box(grp, tx + lg[0], H + 0.56, tz + lg[1], 0.06, 0.92, 0.06, ironMat);
      });
      box(grp, tx, H + 1.04, tz, 0.92, 0.07, 0.92, ironMat);
      cyl(grp, tx, H + 1.66, tz, 0.52, 0.52, 1.22, getMat('#1f5aa6', 0.35, 0.35), 14);
      // Solar panel on roof
      var sp = box(grp, -w*0.22, H + 0.52, 0.4, 2.0, 0.06, 1.2, getMat('#172554', 0.6, 0.25));
      sp.rotation.x = 0.38;
      // TV Antenna mast
      cyl(grp, -w*0.36, H + 1.65, -d*0.32, 0.03, 0.04, 2.6, ironMat, 6);
      box(grp, -w*0.36, H + 2.85, -d*0.32, 1.15, 0.04, 0.04, ironMat);
      box(grp, -w*0.36, H + 2.65, -d*0.32, 0.85, 0.04, 0.04, ironMat);
    }

    // Brick-pillar front fence & potted trees on non-shop houses
    if(!isShop && R() > 0.35){
      var fz = frontZ + 2.35;
      [-w/2, w/2].forEach(function(px){
        box(grp, px, 0.65, fz, 0.36, 1.30, 0.36, plinthMat);
        box(grp, px, 1.34, fz, 0.44, 0.10, 0.44, trimMat);
      });
      box(grp, -w*0.34, 0.52, fz, w*0.30, 0.82, 0.18, trimMat);
      box(grp, w*0.34, 0.52, fz, w*0.30, 0.82, 0.18, trimMat);
    }
    // Side potted bush
    cyl(grp, -w*0.44, 0.28, frontZ + 1.4, 0.26, 0.20, 0.52, getMat('#7c4a21', 0, 0.88), 8);
    box(grp, -w*0.44, 0.84, frontZ + 1.4, 0.64, 0.64, 0.64, getMat('#2c6b36', 0, 0.92));

    return {
      group: grp,
      w: w,
      d: d,
      h: H,
      shopKind: isShop ? shopData.k : null,
      shopName: isShop ? shopData.n : 'Nhà dân',
      lootSpots: lootSpots
    };
  }

  /**
   * Start Gate (Điểm A — Xưởng Máy)
   */
  function buildStartGate(){
    var g = new THREE.Group();
    var metal = getMat('#2c333e', 0.65, 0.45);
    var conc = getMat('#6f6a61', 0, 0.9);
    // Two concrete pylons spanning the highway
    box(g, -9.2, 3.8, 0, 1.4, 7.6, 1.4, conc);
    box(g, 9.2, 3.8, 0, 1.4, 7.6, 1.4, conc);
    box(g, 0, 7.0, 0, 19.8, 1.5, 0.9, metal);
    var signM = getMat('#ffffff', 0.1, 0.4, 0, signTex('ĐIỂM A · XƯỞNG MÁY', 'ĐI TỚI ĐIỂM B (5000M) CÙNG H', '#1e293b', '#fbbf24'));
    box(g, 0, 7.0, 0.48, 14.5, 1.25, 0.12, signM);
    box(g, 0, 7.0, -0.48, 14.5, 1.25, 0.12, signM);
    // Warm gate beacons
    [-8.5, 8.5].forEach(function(bx){
      box(g, bx, 8.0, 0, 0.55, 0.55, 0.55, new THREE.MeshBasicMaterial({color:0xfbbf24}));
    });
    return g;
  }

  /**
   * Final Safe Fortress (Điểm B — Pháo Đài An Toàn)
   */
  function buildFinishFortress(){
    var g = new THREE.Group();
    var conc = getMat('#4b5563', 0.15, 0.85);
    var steel = getMat('#1f2937', 0.72, 0.38);
    var gold = new THREE.MeshBasicMaterial({color:0x34d399});
    // Left & right bastion towers
    [-11, 11].forEach(function(tx){
      box(g, tx, 5.2, 0, 6.2, 10.4, 6.2, conc);
      box(g, tx, 10.7, 0, 6.8, 0.7, 6.8, steel);
      box(g, tx, 12.2, 0, 0.8, 2.2, 0.8, gold);
    });
    // Connecting overhead bunker bridge
    box(g, 0, 7.8, 0, 17.5, 2.2, 4.0, conc);
    // Big bright signboard
    var signM = getMat('#ffffff', 0.1, 0.35, 0, signTex('ĐIỂM B · PHÁO ĐÀI AN TOÀN', 'KHU VỰC CHIẾN THẮNG · ĐÃ THOÁT QUỶ!', '#064e3b', '#6ee7b7'));
    box(g, 0, 7.8, 2.08, 15.5, 1.6, 0.15, signM);
    // Side walls extending outward
    box(g, -28, 3.2, 0, 28, 6.4, 2.0, conc);
    box(g, 28, 3.2, 0, 28, 6.4, 2.0, conc);
    // Green landing flare beacons on the road
    for(var i = -2; i <= 2; i++){
      cyl(g, i * 3.0, 0.18, 6.5, 0.18, 0.22, 0.36, gold, 8);
    }
    return g;
  }

  function buildRoadTree(seed){
    var g = new THREE.Group();
    var R = mulberry(seed * 311 + 5);
    var h = 2.4 + R() * 1.4;
    cyl(g, 0, h/2, 0, 0.14, 0.24, h, getMat('#593f28', 0, 0.94), 7);
    var leafCols = ['#2a5730','#356b38','#40783c','#4a6b31'];
    var lm = getMat(leafCols[seed % leafCols.length], 0, 0.9);
    var c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 + R()*0.35, 0), lm);
    c1.position.set(0, h + 0.65, 0); c1.castShadow = true; g.add(c1);
    var c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), lm);
    c2.position.set(0.45, h + 1.25, 0.25); c2.castShadow = true; g.add(c2);
    return g;
  }

  function setNightGlow(intensity){
    for(var i = 0; i < _windowMats.length; i++){
      _windowMats[i].emissiveIntensity = intensity;
    }
  }

  global.XM_HOUSES = {
    SHOPK: SHOPK,
    buildUpgradedHouse: buildUpgradedHouse,
    buildStartGate: buildStartGate,
    buildFinishFortress: buildFinishFortress,
    buildRoadTree: buildRoadTree,
    setNightGlow: setNightGlow
  };
})(window);
