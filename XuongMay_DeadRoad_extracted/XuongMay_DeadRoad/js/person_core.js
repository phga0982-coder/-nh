/* Extracted verbatim from XuongMay_V13_3D engine3d.js (personGeosDetailed + loft helpers) */
(function(global){
  "use strict";
  function C(hex){ return new THREE.Color(hex); }
  function hs(s){ var h=0,i; s=String(s); for(i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return Math.abs(h); }
var personMat=null, PCACHE={};
function newTarget(){ return {v:[],n:[],c:[],i:[],cnt:0}; }
function _mixHex(h1,h2,t){ var c1=new THREE.Color(h1), c2=new THREE.Color(h2); c1.lerp(c2,t); return '#'+c1.getHexString(); }
function tAdd(T,geo,hex,sx,sy,sz,tx,ty,tz,rx,ry,rz,aoMul){
  var col=C(hex), aoBase=(aoMul===undefined?1.0:aoMul);
  if(sx!==1||sy!==1||sz!==1) geo.scale(sx,sy,sz);
  if(rx) geo.rotateX(rx);
  if(ry) geo.rotateY(ry);
  if(rz) geo.rotateZ(rz);
  geo.translate(tx,ty,tz);
  var p=geo.attributes.position.array, nn=geo.attributes.normal.array, ix=geo.index?geo.index.array:null, i, vc=p.length/3;
  for(i=0;i<p.length;i++){ T.v.push(p[i]); T.n.push(nn[i]); }
  for(i=0;i<vc;i++){ T.c.push(col.r*aoBase,col.g*aoBase,col.b*aoBase); }
  if(ix){ for(i=0;i<ix.length;i++) T.i.push(ix[i]+T.cnt); } else { for(i=0;i<vc;i++) T.i.push(i+T.cnt); }
  T.cnt+=vc; geo.dispose();
}
function tGeo(T){ var g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(T.v,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(T.n,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(T.c,3)); g.setIndex(T.i); g.computeBoundingSphere(); return g; }
function sph(T,hex,r,sx,sy,sz,x,y,z,seg,ao){ tAdd(T,new THREE.SphereGeometry(r,seg||10,Math.max(6,Math.round((seg||10)*0.75))),hex,sx,sy,sz,x,y,z,0,0,0,ao); }
function cyL(T,hex,rt,rb,h,x,y,z,sx,sz,seg,ao){ tAdd(T,new THREE.CylinderGeometry(rt,rb,h,seg||12),hex,sx||1,1,sz||1,x,y,z,0,0,0,ao); }
function bxx(T,hex,w,h,d,x,y,z,rx,ry,rz,ao){ tAdd(T,new THREE.BoxGeometry(w,h,d),hex,1,1,1,x,y,z,rx,ry,rz,ao); }
function shade(hex,k){ var c=new THREE.Color(hex); c.multiplyScalar(k); return '#'+c.getHexString(); }
var PATS=['plain','stripeH','stripeV','print','jersey','hoodie','tee','polo','plain','stripeH','tee','flannel','workshirt'];
function lighten(hex,k){ var c=new THREE.Color(hex); c.lerp(new THREE.Color('#ffffff'),k); return '#'+c.getHexString(); }
function _pCap(T,hex,rT,rB,h,x,y,z,sx,sz,seg,ao){
  var s=seg||10, kX=sx||1, kZ=sz||1;
  cyL(T,hex,rT,rB,h,x,y,z,kX,kZ,s,ao);
  sph(T,hex,rT,kX,0.88,kZ,x,y+h*0.5,z,s,ao);
  sph(T,hex,rB,kX,0.88,kZ,x,y-h*0.5,z,s,ao);
}
function _pEl(T,hex,r,sx,sy,sz,x,y,z,seg,ao){ sph(T,hex,r,sx,sy,sz,x,y,z,seg||10,ao); }

// Seamless rounded-block / stylized multi-ring loft with clean surface normals
function _loft(T,rings,rSegs,opts){
  opts=opts||{};
  var nr=rings.length, ns=rSegs||12, stride=ns+1, base=T.cnt;
  var pos=new Float32Array(nr*stride*3), nrm=new Float32Array(nr*stride*3), col=new Float32Array(nr*stride*3);
  var i, j;
  for(i=0;i<nr;i++){
    var rg=rings[i], c=C(rg.col||'#ffffff'), ao=(rg.ao===undefined?1.0:rg.ao);
    var cx=rg.cx||0, cz=rg.cz||0, rx=rg.rx, rz=(rg.rz===undefined?rx:rg.rz);
    var bf=rg.bf||0, bb=rg.bb||0, sq=rg.sq||0, fold=rg.fold||0, bust=rg.bust||0, spine=rg.spine||0;
    for(j=0;j<=ns;j++){
      var jj=(j===ns?0:j), a=jj/ns*Math.PI*2, ca=Math.cos(a), sa=Math.sin(a);
      var sp=sq>0?(1+sq*(Math.pow(Math.abs(ca*sa)*2,1.25)-0.32)):1;
      var dx=ca*rx*sp, dz=sa*rz*sp;
      if(sa>0&&bf) dz+=bf*Math.pow(sa,1.35)*(1-0.25*Math.abs(ca));
      if(sa<0&&bb) dz-=bb*Math.pow(-sa,1.35)*(1-0.22*Math.abs(ca));
      if(sa>0&&bust){
        var bx=Math.abs(ca), bProfile=Math.max(0,Math.sin(Math.min(1,bx*1.25)*Math.PI));
        dz+=bust*Math.pow(sa,1.65)*(0.25+0.85*bProfile);
      }
      if(sa<0&&spine) dz+=spine*Math.pow(-sa,2.0)*Math.exp(-ca*ca*14);
      if(fold){ var dr=1+fold*Math.cos(a*(rg.foldN||6)+i*0.35); dx*=dr; dz*=dr; }
      var vx=cx+dx, vy=rg.y, vz=cz+dz;
      if(rg.sculpt){
        var sc=rg.sculpt(vx,vy,vz,ca,sa,a);
        if(sc){ vx=sc[0]; vy=sc[1]; vz=sc[2]; }
      }
      var idx=(i*stride+j)*3;
      pos[idx]=vx; pos[idx+1]=vy; pos[idx+2]=vz;
      var fShade=ao*(fold?(1-0.025*Math.cos(a*(rg.foldN||6))):1);
      if(rg.colFn){
        var fc=C(rg.colFn(ca,sa,vx,vz));
        col[idx]=fc.r*fShade; col[idx+1]=fc.g*fShade; col[idx+2]=fc.b*fShade;
      } else {
        col[idx]=c.r*fShade; col[idx+1]=c.g*fShade; col[idx+2]=c.b*fShade;
      }
    }
  }
  var tris=[];
  function addTri(a,b,c){
    tris.push(a,b,c);
    var a3=a*3, b3=b*3, c3=c*3;
    var ux=pos[b3]-pos[a3], uy=pos[b3+1]-pos[a3+1], uz=pos[b3+2]-pos[a3+2];
    var vx=pos[c3]-pos[a3], vy=pos[c3+1]-pos[a3+1], vz=pos[c3+2]-pos[a3+2];
    var nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
    nrm[a3]+=nx; nrm[a3+1]+=ny; nrm[a3+2]+=nz;
    nrm[b3]+=nx; nrm[b3+1]+=ny; nrm[b3+2]+=nz;
    nrm[c3]+=nx; nrm[c3+1]+=ny; nrm[c3+2]+=nz;
  }
  for(i=0;i<nr-1;i++){
    for(j=0;j<ns;j++){
      var p00=i*stride+j, p01=i*stride+j+1, p10=(i+1)*stride+j, p11=(i+1)*stride+j+1;
      addTri(p00,p10,p11);
      addTri(p00,p11,p01);
    }
  }
  var extraVerts=[];
  function addPole(ringIdx,yDrop,colHex,aoVal,isTop){
    var rg=rings[ringIdx], c=C(colHex||rg.col||'#ffffff'), ao=(aoVal===undefined?(rg.ao===undefined?1:rg.ao):aoVal);
    var pIdx=nr*stride+extraVerts.length;
    extraVerts.push({x:rg.cx||0, y:rg.y+yDrop, z:rg.cz||0, r:c.r*ao, g:c.g*ao, b:c.b*ao, nx:0, ny:isTop?1:-1, nz:0});
    for(j=0;j<ns;j++){
      var a=ringIdx*stride+j, b=ringIdx*stride+j+1;
      if(isTop) tris.push(a,pIdx,b);
      else tris.push(a,b,pIdx);
    }
  }
  for(i=0;i<nr;i++){
    var i0=(i*stride)*3, iN=(i*stride+ns)*3;
    var sx=nrm[i0]+nrm[iN], sy=nrm[i0+1]+nrm[iN+1], sz=nrm[i0+2]+nrm[iN+2];
    nrm[i0]=nrm[iN]=sx; nrm[i0+1]=nrm[iN+1]=sy; nrm[i0+2]=nrm[iN+2]=sz;
  }
  if(opts.capBot!==false) addPole(0,-(opts.capBotDrop||0),opts.capBotCol,opts.capBotAo,false);
  if(opts.capTop!==false) addPole(nr-1,+(opts.capTopDrop||0),opts.capTopCol,opts.capTopAo,true);
  var totalVerts=nr*stride+extraVerts.length;
  for(i=0;i<nr*stride;i++){
    var k3=i*3, ln=Math.hypot(nrm[k3],nrm[k3+1],nrm[k3+2])||1;
    T.v.push(pos[k3],pos[k3+1],pos[k3+2]);
    T.n.push(nrm[k3]/ln,nrm[k3+1]/ln,nrm[k3+2]/ln);
    T.c.push(col[k3],col[k3+1],col[k3+2]);
  }
  for(i=0;i<extraVerts.length;i++){
    var ev=extraVerts[i];
    T.v.push(ev.x,ev.y,ev.z); T.n.push(ev.nx,ev.ny,ev.nz); T.c.push(ev.r,ev.g,ev.b);
  }
  for(i=0;i<tris.length;i++) T.i.push(tris[i]+base);
  T.cnt+=totalVerts;
}

function personGeosDetailed(shirt,pants,skin,hair,style,female,pat){
  var hv=hs(shirt+pants+hair+style+(female?1:0)); pat=pat||PATS[hv%PATS.length]; if(style==='uniform') pat='uniform';
  var key=['dtw1',shirt,pants,skin,hair,style,female?1:0,pat].join('|'); if(PCACHE[key]) return PCACHE[key];
  var PV=newTarget(), TR=newTarget(), HD=newTarget(), LL=newTarget(), LR=newTarget(), SL=newTarget(), SR=newTarget(), AL=newTarget(), AR=newTarget(), FL=newTarget(), FR=newTarget();
  var skinD=shade(skin,0.88), i;
  var acc=(hv%2)?shade(shirt,0.62):lighten(shirt,0.45);
  var shortSl=(pat==='tee'||pat==='jersey'||pat==='polo'||(pat==='print'&&hv%2===0)||(pat==='stripeH'&&hv%3===0)||(pat==='uniform'));
  var shorts=(pat==='jersey'||(hv%5===0&&!female)), skirt=(pat==='uniform'&&female)||(female&&hv%4===0&&pat!=='jersey');
  var SH=pat==='uniform'?'#ebe7df':shirt, SHD=shade(SH,0.82), SHL=lighten(SH,0.12), PT=pants, PTD=shade(PT,0.80);
  var isF=!!female;

  // === 1. CRISP STYLIZED PELVIS / HIPS & BELT ===
  var hipW=isF?0.166:0.158, hipD=isF?0.106:0.102, hx=isF?0.088:0.092;
  _loft(PV,[
    {y:0.820,rx:hipW*0.80,rz:hipD*0.84,col:PTD,ao:0.90,sq:0.28},
    {y:0.875,rx:hipW*1.00,rz:hipD*0.98,col:PT,ao:0.96,sq:0.32},
    {y:0.935,rx:hipW*0.98,rz:hipD*0.96,col:PT,ao:1.00,sq:0.32},
    {y:0.982,rx:hipW*0.93,rz:hipD*0.92,col:PTD,ao:0.94,sq:0.30}
  ],12,{capBotDrop:0.014,capTopDrop:0.010});
  _pEl(PV,PTD,1,0.076,0.064,0.076,-hx,0.888,0,8,0.92);
  _pEl(PV,PTD,1,0.076,0.064,0.076,hx,0.888,0,8,0.92);
  // Crisp stylized belt & metallic buckle
  _loft(PV,[
    {y:0.952,rx:hipW*0.98,rz:hipD*0.97,col:'#231f1c',ao:0.96,sq:0.32},
    {y:0.980,rx:hipW*0.97,rz:hipD*0.96,col:'#2f2924',ao:1.00,sq:0.32}
  ],12,{capBot:false,capTop:false});
  bxx(PV,'#d6b35c',0.044,0.024,0.014,0,0.966,hipD*0.92+0.008,0,0,0,1.02);
  if(skirt){
    _loft(PV,[
      {y:0.625,rx:hipW*1.28,rz:hipD*1.36,col:PTD,ao:0.94,sq:0.26,fold:0.025,foldN:8},
      {y:0.790,rx:hipW*1.12,rz:hipD*1.16,col:PT,ao:0.98,sq:0.28,fold:0.015,foldN:8},
      {y:0.955,rx:hipW*0.98,rz:hipD*0.97,col:PT,ao:0.98,sq:0.30}
    ],14,{capBotDrop:0.008,capTop:false});
  }

  // === 2. DUDE THEFT WARS ATHLETIC V-TAPER TORSO & CRISP NECK (torsoP at y=0.942) ===
  var wR=isF?0.130:0.146, cR=isF?0.160:0.186, sR=isF?0.168:0.194, ax=isF?0.188:0.210;
  var stripH=(pat==='stripeH'), stripV=(pat==='stripeV'), isJacket=(pat==='flannel'||pat==='workshirt'), isHood=(pat==='hoodie'), isPolo=(pat==='polo'||pat==='uniform');
  function torsoCol(baseHex,band){
    return function(ca,sa,vx,vz){
      if(isJacket&&sa>0.55&&Math.abs(ca)<0.36) return '#f1efe9';
      if(stripV&&Math.abs(Math.sin(vx*34))>0.82) return acc;
      if(pat==='jersey'&&Math.abs(ca)>0.86) return acc;
      if(pat==='jersey'&&band&&sa<-0.55&&Math.abs(ca)<0.45) return '#f2eee6';
      return baseHex;
    };
  }
  _loft(TR,[
    {y:-0.006,rx:wR*1.00,rz:wR*0.68,col:SHD,ao:0.90,sq:0.30},
    {y:0.085,rx:wR*1.02,rz:wR*0.69,col:SH,ao:0.96,sq:0.32,colFn:torsoCol(SH,false)},
    {y:0.210,rx:(wR+cR)*0.50,rz:cR*0.60,col:SH,ao:0.99,sq:0.34,colFn:torsoCol(stripH?acc:SH,true)},
    {y:0.345,rx:cR*0.99,rz:cR*0.61,col:SH,ao:1.00,sq:0.36,bust:isF?0.026:0,colFn:torsoCol(SH,false)},
    {y:0.440,rx:sR*1.00,rz:cR*0.54,col:SH,ao:1.00,sq:0.34,colFn:torsoCol(stripH?acc:SH,true)},
    {y:0.486,rx:sR*0.62,rz:0.072,col:SHD,ao:0.94,sq:0.18},
    {y:0.502,rx:isF?0.054:0.060,rz:isF?0.052:0.058,cz:0.002,col:skinD,ao:0.90},
    {y:0.568,rx:isF?0.049:0.055,rz:isF?0.048:0.054,cz:0.004,col:skin,ao:0.94}
  ],12,{capBotDrop:0.008,capTopDrop:0.006});
  // Clean shoulder caps
  _pEl(TR,SH,1,0.052,0.050,0.050,-ax*0.92,0.444,0.002,8,0.97);
  _pEl(TR,SH,1,0.052,0.050,0.050,ax*0.92,0.444,0.002,8,0.97);
  // Crisp stylized outfit details
  if(pat==='print'){
    bxx(TR,acc,0.115,0.092,0.014,0,0.320,cR*0.60,0,0,0,1.0);
    bxx(TR,lighten(acc,0.45),0.072,0.030,0.015,0,0.332,cR*0.605,0,0,0,1.02);
  } else if(isHood){
    _loft(TR,[
      {y:0.458,rx:0.102,rz:0.082,cz:-0.032,col:SHD,ao:0.94,sq:0.24},
      {y:0.508,rx:0.092,rz:0.074,cz:-0.038,col:SH,ao:0.98,sq:0.24}
    ],10,{capBotDrop:0.008,capTopDrop:0.010});
    bxx(TR,SHD,0.165,0.082,0.024,0,0.120,wR*0.68,0,0,0,0.95);
    bxx(TR,'#f2efe8',0.010,0.095,0.010,-0.032,0.395,cR*0.61,0,0,0.05,1.0);
    bxx(TR,'#f2efe8',0.010,0.095,0.010,0.032,0.395,cR*0.61,0,0,-0.05,1.0);
  } else if(isPolo){
    _loft(TR,[
      {y:0.482,rx:0.076,rz:0.070,cz:0.002,col:pat==='uniform'?PT:SHD,ao:0.96},
      {y:0.508,rx:0.068,rz:0.064,cz:0.002,col:pat==='uniform'?PT:SHL,ao:1.00}
    ],10,{capBot:false,capTopDrop:0.005});
    if(pat==='uniform'){
      bxx(TR,'#b32626',0.026,0.155,0.014,0,0.365,cR*0.60,0,0,0,1.0);
      bxx(TR,'#921e1e',0.030,0.024,0.018,0,0.452,cR*0.58,0,0,0,0.98);
    }
  } else if(isJacket){
    bxx(TR,SHD,0.022,0.38,0.016,-0.054,0.255,cR*0.59,0,0,0,0.96);
    bxx(TR,SHD,0.022,0.38,0.016,0.054,0.255,cR*0.59,0,0,0,0.96);
  }
  if(hv%5===0){
    var bagCol=['#2d3a4b','#6b472f','#26483a','#4a3859'][hv%4];
    _loft(TR,[
      {y:0.155,rx:0.108,rz:0.052,cz:-cR*0.60-0.036,col:shade(bagCol,0.88),ao:0.92,sq:0.30},
      {y:0.300,rx:0.114,rz:0.056,cz:-cR*0.60-0.040,col:bagCol,ao:1.00,sq:0.30},
      {y:0.430,rx:0.098,rz:0.044,cz:-cR*0.60-0.030,col:shade(bagCol,0.86),ao:0.96,sq:0.26}
    ],10,{capBotDrop:0.010,capTopDrop:0.010});
    [-0.076,0.076].forEach(function(sx2){ bxx(TR,shade(bagCol,0.72),0.028,0.30,0.016,sx2,0.30,cR*0.54,0,0,0,0.96); });
  }

  // === 3. DUDE THEFT WARS CLEAN STYLIZED HEAD & EXPRESSIVE FACE (headP at y=0.556) ===
  var hcy=0.118, hw=isF?0.093:0.100, hh=isF?0.116:0.120, hd=isF?0.099:0.104;
  // Clean upper-neck collar transition inside torso neck
  _loft(HD,[
    {y:-0.020,rx:isF?0.046:0.052,rz:isF?0.046:0.052,col:skinD,ao:0.90},
    {y:0.026,rx:isF?0.048:0.054,rz:isF?0.048:0.054,col:skin,ao:0.94}
  ],10,{capBotDrop:0.006,capTopDrop:0.004});
  // Clean rounded-square Dude Theft Wars head (flat readable face plane + tapered jaw + smooth crown)
  _loft(HD,[
    {y:hcy-hh*0.92,rx:hw*0.72,rz:hd*0.74,cz:0.006,col:skinD,ao:0.90,sq:0.32},
    {y:hcy-hh*0.58,rx:hw*0.90,rz:hd*0.90,cz:0.004,col:skin,ao:0.96,sq:0.36},
    {y:hcy-hh*0.10,rx:hw*1.00,rz:hd*0.96,cz:0.000,col:skin,ao:1.00,sq:0.38},
    {y:hcy+hh*0.42,rx:hw*0.99,rz:hd*0.96,cz:-0.002,col:skin,ao:1.00,sq:0.36},
    {y:hcy+hh*0.80,rx:hw*0.82,rz:hd*0.82,cz:-0.004,col:skin,ao:0.98,sq:0.28}
  ],12,{capBotDrop:0.006,capTopDrop:0.012,capBotCol:skinD,capBotAo:0.86});

  // Clean stylized ears
  [-1,1].forEach(function(sx){
    bxx(HD,skinD,0.020,0.040,0.024,sx*(hw*0.95),hcy-0.004,-0.004,0,0,0,0.95);
  });
  // Classic Dude Theft Wars clean wedge nose (crisp, zero weird nostril dots)
  tAdd(HD,new THREE.CylinderGeometry(0.005,0.013,0.036,4),skinD,0.9,1,1.15,0,hcy-0.006,hd*0.96,-0.16,Math.PI/4,0,0.98);
  // Crisp stylized mouth / expressive smirk / smile
  var mouthCol=isF?_mixHex(skin,'#c85252',0.55):'#4e2b24';
  var smirk=(!isF&&(hv%3===1))?0.055:0;
  bxx(HD,mouthCol,0.034,0.0065,0.007,0,hcy-0.046,hd*0.92,0,0,smirk,0.96);
  // Optional clean Dude Theft Wars goatee / mustache on some male NPCs
  if(!isF&&hv%6===0){
    bxx(HD,hair,0.036,0.008,0.008,0,hcy-0.036,hd*0.925,0,0,0,0.96);
    bxx(HD,hair,0.026,0.018,0.009,0,hcy-0.068,hd*0.90,0,0,0,0.96);
  }
  // Bold expressive Dude Theft Wars eyes + brows OR iconic sunglasses
  var shades=(style==='glasses'||(hv%5===1&&!isF));
  if(shades){
    [-hw*0.35,hw*0.35].forEach(function(ex){
      bxx(HD,'#13161d',0.040,0.024,0.014,ex,hcy+0.014,hd*0.94,0,0,0,1.0);
      bxx(HD,'#475569',0.010,0.018,0.004,ex-0.008,hcy+0.015,hd*0.955,0,0,0.35,1.02);
    });
    bxx(HD,'#13161d',0.024,0.007,0.012,0,hcy+0.018,hd*0.945,0,0,0,1.0);
    bxx(HD,'#13161d',0.008,0.007,0.088,-hw*0.92,hcy+0.018,hd*0.44,0,0,0,1.0);
    bxx(HD,'#13161d',0.008,0.007,0.088,hw*0.92,hcy+0.018,hd*0.44,0,0,0,1.0);
  } else {
    var browTilt=(hv%3===0?0.09:(hv%3===1?-0.08:0.0));
    [-hw*0.33,hw*0.33].forEach(function(ex){
      var sx2=(ex<0?-1:1), ez=hd*0.915;
      // Clean white sclera oval
      _pEl(HD,'#f8fafc',1,0.017,0.0115,0.005,ex,hcy+0.012,ez,8,1.0);
      // Bold crisp pupil + tiny catchlight
      _pEl(HD,'#18181b',1,0.0092,0.0092,0.005,ex,hcy+0.012,ez+0.0032,8,1.0);
      _pEl(HD,'#ffffff',1,0.0028,0.0028,0.003,ex+0.003,hcy+0.015,ez+0.0068,5,1.05);
      // Bold expressive eyebrow
      bxx(HD,hair,0.032,0.0080,0.008,ex,hcy+0.033,ez+0.004,0,0,sx2*browTilt,0.98);
    });
  }

  // === 4. BOLD MOLDED STYLIZED HAIR & CAPS ===
  var hairD=shade(hair,0.84), hairL=lighten(hair,0.08);
  if(style==='cap'||style==='beanie'){
    var capCol=style==='beanie'?'#181c24':shade(SH,0.74), capBr=shade(capCol,0.78), back=(hv%3===2);
    _loft(HD,[
      {y:hcy+hh*0.26,rx:hw*1.06,rz:hd*1.04,cz:-0.003,col:capCol,ao:0.96,sq:0.34},
      {y:hcy+hh*0.72,rx:hw*0.98,rz:hd*0.96,cz:-0.004,col:capCol,ao:1.00,sq:0.30},
      {y:hcy+hh*0.96,rx:hw*0.60,rz:hd*0.60,cz:-0.005,col:capBr,ao:1.02,sq:0.22}
    ],12,{capBot:false,capTopDrop:style==='beanie'?0.022:0.010,capTopCol:capBr});
    if(style==='beanie'){
      _loft(HD,[
        {y:hcy+hh*0.20,rx:hw*1.11,rz:hd*1.09,cz:-0.002,col:capBr,ao:0.94,sq:0.34},
        {y:hcy+hh*0.44,rx:hw*1.09,rz:hd*1.07,cz:-0.002,col:capCol,ao:1.00,sq:0.34}
      ],12,{capBotDrop:0.004,capTop:false});
    } else {
      bxx(HD,capBr,hw*1.48,0.015,0.072,0,hcy+hh*0.28,back?-(hd*1.08):(hd*1.08),back?-0.08:0.08,0,0,0.98);
    }
    bxx(HD,hairD,hw*1.76,0.048,0.056,0,hcy+0.004,-hd*0.72,0,0,0,0.94);
  } else {
    // Cohesive molded crown & nape cap
    _loft(HD,[
      {y:hcy+hh*0.18,rx:hw*1.05,rz:hd*1.00,cz:-0.018,col:hairD,ao:0.92,sq:0.34},
      {y:hcy+hh*0.56,rx:hw*1.08,rz:hd*1.04,cz:-0.008,col:hair,ao:0.98,sq:0.36},
      {y:hcy+hh*0.92,rx:hw*0.92,rz:hd*0.90,cz:-0.006,col:hairL,ao:1.02,sq:0.28}
    ],12,{capBot:false,capTopDrop:0.010});
    [-1,1].forEach(function(sx){ bxx(HD,hairD,0.018,0.048,0.030,sx*(hw*0.96),hcy+0.022,-0.006,0,0,0,0.94); });
    if(style==='bob'){
      _loft(HD,[
        {y:hcy-0.056,rx:hw*1.12,rz:hd*0.94,cz:-0.022,col:hairD,ao:0.92,sq:0.32},
        {y:hcy+0.042,rx:hw*1.10,rz:hd*1.00,cz:-0.012,col:hair,ao:0.98,sq:0.34}
      ],12,{capBot:false,capTop:false});
    } else if(style==='long'){
      _loft(HD,[
        {y:hcy-0.172,rx:hw*1.04,rz:0.042,cz:-hd*0.64,col:hairD,ao:0.90,sq:0.26},
        {y:hcy+0.035,rx:hw*1.08,rz:0.050,cz:-hd*0.52,col:hair,ao:0.98,sq:0.30}
      ],10,{capBotDrop:0.008,capTop:false});
      [-1,1].forEach(function(sx){ bxx(HD,hair,0.030,0.135,0.040,sx*(hw*0.94),hcy-0.038,-0.008,0,0,0,0.96); });
    } else if(style==='bun'){
      _pEl(HD,hair,1,0.046,0.042,0.046,0,hcy+hh*0.86,-hd*0.90,10,1.0);
      bxx(HD,shade(SH,0.75),0.056,0.014,0.056,0,hcy+hh*0.72,-hd*0.88,0,0,0,0.98);
    } else if(style==='ponytail'){
      bxx(HD,shade(SH,0.75),0.038,0.024,0.026,0,hcy+0.040,-hd*0.98,0,0,0,0.96);
      _loft(HD,[
        {y:hcy-0.105,rx:0.018,rz:0.018,cz:-hd*1.12,col:hairD,ao:0.92},
        {y:hcy+0.032,rx:0.026,rz:0.026,cz:-hd*1.02,col:hair,ao:0.98}
      ],10,{capBotDrop:0.010,capTop:false});
    } else if(style==='curly'){
      _loft(HD,[
        {y:hcy+hh*0.48,rx:hw*1.18,rz:hd*1.14,cz:0.004,col:hair,ao:0.98,sq:0.24},
        {y:hcy+hh*0.98,rx:hw*1.08,rz:hd*1.06,cz:0.002,col:hairL,ao:1.02,sq:0.22}
      ],12,{capBot:false,capTopDrop:0.016});
    } else if(style==='sidepart'){
      // Sleek swept stylized quiff/side-part
      bxx(HD,hairL,hw*1.58,0.046,0.095,-0.012,hcy+hh*0.84,0.026,-0.08,0,0.12,1.02);
    } else {
      // Iconic Jack / Dude Theft Wars brushed-up pompadour quiff
      bxx(HD,hairL,hw*1.42,0.056,0.086,0,hcy+hh*0.88,0.032,-0.16,0,0,1.02);
      bxx(HD,hair,hw*1.52,0.034,0.082,0,hcy+hh*0.76,-0.015,0,0,0,0.98);
    }
  }

  // === 5. CLEAN STYLIZED LEGS & CHUNKY SNEAKERS (hip y=0.900, thigh 0.450, shin+shoe 0.450 -> ground 0.000) ===
  var shoeCol=(hv%3===0)?'#dc2626':(hv%3===1?'#2563eb':'#1e293b'), shoeD=shade(shoeCol,0.78);
  var thR=isF?0.072:0.076, knR=isF?0.050:0.054, akR=0.038;
  [[LL,SL],[LR,SR]].forEach(function(p){
    var T=p[0], S2=p[1], sock=pat==='jersey'?SH:'#f1f5f9';
    _loft(T,[
      {y:-0.450,rx:knR,rz:knR*1.02,col:shorts?skin:PT,ao:0.95,sq:0.24},
      {y:-0.230,rx:thR*0.92,rz:thR*0.94,col:shorts?skin:PT,ao:0.99,sq:0.24},
      {y:-0.010,rx:thR*1.02,rz:thR*1.04,col:PT,ao:0.96,sq:0.26}
    ],10,{capBotDrop:0.018,capTopDrop:0.020});
    if(shorts){
      _loft(T,[
        {y:-0.230,rx:thR*0.94,rz:thR*0.96,col:PTD,ao:0.92,sq:0.24},
        {y:-0.195,rx:thR*0.96,rz:thR*0.98,col:PT,ao:0.98,sq:0.24}
      ],10,{capBot:false,capTop:false});
    }
    _loft(S2,[
      {y:-0.355,rx:akR,rz:akR*1.04,col:shorts?sock:PTD,ao:0.94,sq:0.22},
      {y:-0.155,rx:knR*0.98,rz:knR*1.00,col:shorts?skin:PT,ao:1.00,sq:0.24},
      {y:0.004,rx:knR*0.94,rz:knR*0.96,col:shorts?skin:PT,ao:0.95,sq:0.24}
    ],10,{capBotDrop:0.008,capTopDrop:0.018});
    if(shorts){
      _loft(S2,[
        {y:-0.355,rx:akR*1.04,rz:akR*1.08,col:sock,ao:0.95,sq:0.22},
        {y:-0.255,rx:akR*1.12,rz:akR*1.16,col:sock,ao:1.00,sq:0.22}
      ],10,{capBot:false,capTop:false});
    }
    // Chunky Dude Theft Wars skate sneaker (thick crisp white sole strictly at y=-0.450 -> ground y=0.000)
    _loft(S2,[
      {y:-0.450,rx:0.054,rz:0.118,cz:0.044,col:'#e2e8f0',ao:0.92,sq:0.34},
      {y:-0.420,rx:0.056,rz:0.120,cz:0.044,col:'#f8fafc',ao:1.00,sq:0.34},
      {y:-0.416,rx:0.054,rz:0.114,cz:0.040,col:shoeCol,ao:0.98,sq:0.32},
      {y:-0.365,rx:0.044,rz:0.064,cz:0.006,col:shoeD,ao:0.95,sq:0.26}
    ],10,{capBotDrop:0,capTopDrop:0.006,capBotCol:'#cbd5e1',capBotAo:0.86});
    bxx(S2,'#f8fafc',0.066,0.022,0.036,0,-0.402,0.132,0,0,0,1.0);
    bxx(S2,'#f8fafc',0.042,0.024,0.022,0,-0.376,0.056,-0.25,0,0,1.0);
  });

  // === 6. CRISP STYLIZED ARMS & DUDE-STYLE MITTEN HANDS (upper 0.290, forearm 0.240, hand 0.135) ===
  var armR=isF?0.045:0.052, elR=isF?0.036:0.042, wrR=isF?0.028:0.032;
  [[AL,FL,-1],[AR,FR,1]].forEach(function(p){
    var T=p[0], F=p[1], sd=p[2];
    if(shortSl){
      _loft(T,[
        {y:-0.135,rx:armR*0.94,rz:armR*0.94,col:SHD,ao:0.92,sq:0.24},
        {y:0.002,rx:armR*1.04,rz:armR*1.04,col:SH,ao:0.98,sq:0.24}
      ],10,{capBotDrop:0.008,capTopDrop:0.020});
      _loft(T,[
        {y:-0.290,rx:elR*0.96,rz:elR*0.96,col:skin,ao:0.96,sq:0.22},
        {y:-0.125,rx:armR*0.84,rz:armR*0.86,col:skinD,ao:0.92,sq:0.22}
      ],10,{capBotDrop:0.016,capTopDrop:0.008});
      _loft(F,[
        {y:-0.240,rx:wrR,rz:wrR*0.88,col:skin,ao:0.97,sq:0.22},
        {y:-0.065,rx:elR*0.98,rz:elR*0.94,col:skin,ao:1.00,sq:0.22},
        {y:0.000,rx:elR*0.92,rz:elR*0.90,col:skin,ao:0.95,sq:0.22}
      ],10,{capBotDrop:0.008,capTopDrop:0.014});
    } else {
      _loft(T,[
        {y:-0.290,rx:elR*1.02,rz:elR*1.02,col:SH,ao:0.95,sq:0.24},
        {y:0.002,rx:armR*1.05,rz:armR*1.05,col:SH,ao:0.98,sq:0.24}
      ],10,{capBotDrop:0.016,capTopDrop:0.020});
      _loft(F,[
        {y:-0.236,rx:wrR*1.12,rz:wrR*1.00,col:SHD,ao:0.94,sq:0.24},
        {y:-0.065,rx:elR*1.04,rz:elR*1.00,col:SH,ao:1.00,sq:0.24},
        {y:0.000,rx:elR*0.98,rz:elR*0.96,col:SH,ao:0.96,sq:0.24}
      ],10,{capBotDrop:0.006,capTopDrop:0.014});
    }
    if(sd===-1&&hv%2===0){ cyL(F,'#1e293b',wrR*1.10,wrR*1.10,0.018,0,-0.228,0,1.02,0.88,8); }
    // Classic Dude Theft Wars stylized mitten-block hand (palm + finger block + angled thumb)
    _loft(F,[
      {y:-0.378,rx:0.024,rz:0.013,cz:0.010,col:skinD,ao:0.94,sq:0.32},
      {y:-0.312,rx:isF?0.032:0.036,rz:0.018,cz:0.004,col:skin,ao:0.99,sq:0.34},
      {y:-0.242,rx:wrR*0.96,rz:wrR*0.84,cz:0,col:skinD,ao:0.95,sq:0.26}
    ],10,{capBotDrop:0.006,capTopDrop:0.005});
    bxx(F,skinD,0.018,0.044,0.018,-sd*0.032,-0.296,0.014,-0.25,0,sd*-0.32,0.96);
  });
  var out={pelvis:tGeo(PV),torso:tGeo(TR),head:tGeo(HD),legL:tGeo(LL),legR:tGeo(LR),shinL:tGeo(SL),shinR:tGeo(SR),armL:tGeo(AL),armR:tGeo(AR),foreL:tGeo(FL),foreR:tGeo(FR)};
  PCACHE[key]=out; return out;
}

  var SKINS = ["#f2d6bd","#ecc9a8","#e5be98","#f5dfc8"];
  var HAIRS = ["#14151a","#1c1c22","#242024","#2c2017","#14151a","#3e291e","#4f3326","#2f251e"];
  var _blobTex = null, _blobGeo = null, _blobMat = null;

  function ensureMat(){
    if(!personMat){
      personMat = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.84, metalness:0.0, envMapIntensity:0.22});
    }
    return personMat;
  }

  function makeBlob(){
    if(!_blobTex){
      var bc = document.createElement("canvas"); bc.width = bc.height = 64;
      var ctx = bc.getContext("2d");
      var gr = ctx.createRadialGradient(32,32,4,32,32,30);
      gr.addColorStop(0,"rgba(0,0,0,0.44)");
      gr.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle = gr; ctx.fillRect(0,0,64,64);
      _blobTex = new THREE.CanvasTexture(bc);
    }
    if(!_blobGeo){
      _blobGeo = new THREE.PlaneGeometry(0.9,0.9);
      _blobMat = new THREE.MeshBasicMaterial({map:_blobTex, transparent:true, depthWrite:false});
    }
    var b = new THREE.Mesh(_blobGeo, _blobMat);
    b.rotation.x = -Math.PI/2; b.position.y = 0.025; b.renderOrder = 1;
    return b;
  }

  function makePerson(shirt, pants, skin, hair, style, female, scl, pat){
    ensureMat();
    var G = personGeosDetailed(shirt, pants, skin, hair, style, female, pat);
    var g = new THREE.Group(), p = {g:g};
    var isFem = !!female;
    function mesh(geo, parent){
      var m = new THREE.Mesh(geo, personMat);
      m.castShadow = true; m.receiveShadow = false;
      parent.add(m); return m;
    }
    mesh(G.pelvis, g);
    var torsoP = new THREE.Group(); torsoP.position.set(0,0.942,0); g.add(torsoP); mesh(G.torso, torsoP); p.torsoP = torsoP;
    var headP = new THREE.Group(); headP.position.set(0,0.556,0); torsoP.add(headP); mesh(G.head, headP); p.headP = headP;
    function pivotOn(par, geo, x, y){ var pv = new THREE.Group(); pv.position.set(x,y,0); par.add(pv); mesh(geo, pv); return pv; }
    var hx = isFem ? 0.088 : 0.092, ax = isFem ? 0.188 : 0.210;
    p.legL = pivotOn(g, G.legL, -hx, 0.900); p.legR = pivotOn(g, G.legR, hx, 0.900);
    p.armL = pivotOn(torsoP, G.armL, -ax, 0.448); p.armR = pivotOn(torsoP, G.armR, ax, 0.448);
    function sub(geo, par, y){ var pv = new THREE.Group(); pv.position.set(0,y,0); par.add(pv); mesh(geo, pv); return pv; }
    p.shinL = sub(G.shinL, p.legL, -0.450); p.shinR = sub(G.shinR, p.legR, -0.450);
    p.foreL = sub(G.foreL, p.armL, -0.290); p.foreR = sub(G.foreR, p.armR, -0.290);
    var s = scl || 1.0; g.scale.set(s,s,s);
    var blob = makeBlob(); g.add(blob); p.blob = blob;
    p.phase = Math.random()*6.28;
    return p;
  }

  function makeGunMesh(kind){
    var g = new THREE.Group();
    var mDark = new THREE.MeshStandardMaterial({color:0x1b2029, roughness:0.42, metalness:0.75});
    var mMetal = new THREE.MeshStandardMaterial({color:0x525d6c, roughness:0.35, metalness:0.85});
    var mWood = new THREE.MeshStandardMaterial({color:0x6b3f1d, roughness:0.78, metalness:0.05});
    if(kind === "shotgun"){
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.065,0.09,0.42), mDark); body.position.set(0,0,0.12); g.add(body);
      var barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022,0.022,0.52,8), mMetal); barrel.rotation.x = Math.PI/2; barrel.position.set(0,0.032,0.36); g.add(barrel);
      var tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017,0.017,0.40,8), mDark); tube.rotation.x = Math.PI/2; tube.position.set(0,-0.008,0.31); g.add(tube);
      var pump = new THREE.Mesh(new THREE.BoxGeometry(0.058,0.055,0.17), mWood); pump.position.set(0,-0.015,0.28); g.add(pump);
      var stock = new THREE.Mesh(new THREE.BoxGeometry(0.052,0.095,0.28), mWood); stock.position.set(0,-0.035,-0.16); stock.rotation.x = 0.14; g.add(stock);
      g.userData.muzzle = new THREE.Vector3(0,0.035,0.65);
    } else if(kind === "pistol"){
      var slide = new THREE.Mesh(new THREE.BoxGeometry(0.044,0.058,0.21), mMetal); slide.position.set(0,0.02,0.10); g.add(slide);
      var frame = new THREE.Mesh(new THREE.BoxGeometry(0.040,0.034,0.19), mDark); frame.position.set(0,-0.015,0.08); g.add(frame);
      var grip = new THREE.Mesh(new THREE.BoxGeometry(0.038,0.11,0.055), mDark); grip.position.set(0,-0.065,0.0); grip.rotation.x = -0.22; g.add(grip);
      g.userData.muzzle = new THREE.Vector3(0,0.02,0.24);
    } else {
      // Heavy iron-studded bat
      var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019,0.022,0.32,8), mWood); handle.position.set(0,0.16,0); g.add(handle);
      var head = new THREE.Mesh(new THREE.CylinderGeometry(0.040,0.024,0.52,10), mMetal); head.position.set(0,0.56,0); g.add(head);
      var band = new THREE.Mesh(new THREE.CylinderGeometry(0.043,0.043,0.05,10), new THREE.MeshStandardMaterial({color:0xb45309,roughness:0.4,metalness:0.8})); band.position.set(0,0.72,0); g.add(band);
      g.userData.muzzle = new THREE.Vector3(0,0.75,0);
    }
    return g;
  }

  function makeLabelSprite(text, bgColor, textColor){
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 96;
    var ctx = cv.getContext("2d");
    ctx.clearRect(0,0,256,96);
    ctx.fillStyle = bgColor || "rgba(15,23,42,0.88)";
    var r = 20, x = 28, y = 14, w = 200, h = 64;
    ctx.beginPath();
    ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r); ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    ctx.lineTo(x+r,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 4; ctx.stroke();
    ctx.font = "bold 36px 'Be Vietnam Pro', sans-serif";
    ctx.fillStyle = textColor || "#fef3c7";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 47);
    var tex = new THREE.CanvasTexture(cv);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthTest:false}));
    sp.scale.set(1.15, 0.43, 1);
    return sp;
  }

  function makeDemon(type){
    var cfg = {
      walker:  {shirt:"#3b161b", pants:"#1f1618", skin:"#7f5656", hair:"#120b0c", scl:1.03, eye:0xff2a2a, horn:0x2b1111, hornL:0.20, pat:"flannel", hp:55, speed:4.0, dmg:10, gold:15, label:"Quỷ Lang"},
      runner:  {shirt:"#591212", pants:"#1a1214", skin:"#a8382d", hair:"#1a0707", scl:0.98, eye:0xff8a00, horn:0x1a0909, hornL:0.24, pat:"tee",     hp:38, speed:7.4, dmg:8,  gold:20, label:"Quỷ Chạy"},
      spitter: {shirt:"#1e1b4b", pants:"#0f172a", skin:"#4c4d7a", hair:"#0b091a", scl:1.02, eye:0x38bdf8, horn:0x1e293b, hornL:0.28, pat:"hoodie",  hp:60, speed:3.6, dmg:12, gold:25, label:"Quỷ Phun"},
      brute:   {shirt:"#1c1917", pants:"#0c0a09", skin:"#4a1c1c", hair:"#090404", scl:1.58, eye:0xff5500, horn:0x240c0c, hornL:0.38, pat:"workshirt",hp:240,speed:3.3, dmg:24, gold:75, label:"Quỷ Khổng Lồ"},
      boss:    {shirt:"#0f0507", pants:"#090405", skin:"#3a0d14", hair:"#050202", scl:2.05, eye:0xff0044, horn:0x1f0308, hornL:0.55, pat:"workshirt",hp:780,speed:3.8, dmg:32, gold:250,label:"CHÚA QUỶ"}
    }[type] || null;
    if(!cfg) cfg = {shirt:"#3b161b", pants:"#1f1618", skin:"#7f5656", hair:"#120b0c", scl:1.03, eye:0xff2a2a, horn:0x2b1111, hornL:0.20, pat:"flannel", hp:55, speed:4.0, dmg:10, gold:15, label:"Quỷ Lang"};
    var p = makePerson(cfg.shirt, cfg.pants, cfg.skin, cfg.hair, "short", false, cfg.scl, cfg.pat);
    // Glowing demonic eyes
    var eyeMat = new THREE.MeshBasicMaterial({color:cfg.eye});
    [-0.036, 0.036].forEach(function(ex){
      var e = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.016, 0.016), eyeMat);
      e.position.set(ex, 0.132, 0.104);
      p.headP.add(e);
    });
    // Curved devil horns
    var hornMat = new THREE.MeshStandardMaterial({color:cfg.horn, roughness:0.38, metalness:0.22});
    [-1, 1].forEach(function(sd){
      var h1 = new THREE.Mesh(new THREE.ConeGeometry(0.028, cfg.hornL, 6), hornMat);
      h1.position.set(sd*0.072, 0.235, 0.015);
      h1.rotation.z = -sd * 0.58;
      h1.rotation.x = 0.26;
      p.headP.add(h1);
      if(type === "brute" || type === "boss"){
        var h2 = new THREE.Mesh(new THREE.ConeGeometry(0.018, cfg.hornL*0.7, 5), new THREE.MeshBasicMaterial({color:cfg.eye}));
        h2.position.set(sd*0.13, 0.29, 0.05);
        h2.rotation.z = -sd * 0.35;
        h2.rotation.x = 0.45;
        p.headP.add(h2);
      }
    });
    // Glowing lava/cursed core on torso for Brute / Boss / Spitter
    if(type === "brute" || type === "boss" || type === "spitter"){
      var coreMat = new THREE.MeshBasicMaterial({color:cfg.eye});
      var core = new THREE.Mesh(new THREE.OctahedronGeometry(type==="boss"?0.11:0.068, 0), coreMat);
      core.position.set(0, 0.30, 0.115);
      p.torsoP.add(core);
      // Shoulder spikes
      [-1, 1].forEach(function(sd){
        var spk = new THREE.Mesh(new THREE.ConeGeometry(0.055, type==="boss"?0.26:0.18, 5), hornMat);
        spk.position.set(sd*0.24, 0.49, 0);
        spk.rotation.z = -sd * 0.85;
        p.torsoP.add(spk);
      });
    }
    // Claws on both forearms
    var clawMat = new THREE.MeshStandardMaterial({color:type==="boss"?0xff2244:0x1b1010, roughness:0.35, metalness:0.4});
    [p.foreL, p.foreR].forEach(function(fr){
      var cl = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.13, 4), clawMat);
      cl.position.set(0, -0.39, 0.04);
      cl.rotation.x = Math.PI * 0.72;
      fr.add(cl);
    });
    p.demonType = type;
    p.hp = cfg.hp;
    p.maxHp = cfg.hp;
    p.speed = cfg.speed;
    p.dmg = cfg.dmg;
    p.gold = cfg.gold;
    p.label = cfg.label;
    p.eyeMat = eyeMat;
    return p;
  }

  function animateWalk(p, t, moving, speedMul){
    if(!p) return;
    var s = speedMul || 1;
    if(moving){
      var sw = Math.sin(t * 7.5 * s);
      var cw = Math.cos(t * 7.5 * s);
      p.legL.rotation.x = sw * 0.58;
      p.legR.rotation.x = -sw * 0.58;
      p.shinL.rotation.x = Math.max(0, -cw * 0.52);
      p.shinR.rotation.x = Math.max(0, cw * 0.52);
      p.armL.rotation.x = -sw * 0.45;
      p.armR.rotation.x = sw * 0.45;
      p.foreL.rotation.x = -0.25;
      p.foreR.rotation.x = -0.25;
      p.torsoP.rotation.y = sw * 0.08;
      p.g.position.y = Math.abs(sw) * 0.035;
    } else {
      p.legL.rotation.x *= 0.85; p.legR.rotation.x *= 0.85;
      p.shinL.rotation.x *= 0.85; p.shinR.rotation.x *= 0.85;
      p.torsoP.rotation.y *= 0.85;
      p.g.position.y = 0;
    }
  }

  global.XM_PERSON = {
    SKINS: SKINS, HAIRS: HAIRS,
    makePerson: makePerson,
    makeDemon: makeDemon,
    makeGunMesh: makeGunMesh,
    makeLabelSprite: makeLabelSprite,
    animateWalk: animateWalk,
    shade: shade, lighten: lighten
  };
})(window);
