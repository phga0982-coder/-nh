/* Procedural Web Audio SFX for Demon Road */
(function(global){
  'use strict';
  var ctx = null;
  var muted = false;
  var engineOsc = null, engineGain = null;

  function ensure(){
    if(muted) return null;
    if(!ctx){
      var AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      ctx = new AC();
    }
    if(ctx.state === 'suspended') ctx.resume().catch(function(){});
    return ctx;
  }

  function noiseBurst(dur, freq, q, vol){
    var c = ensure(); if(!c) return;
    var buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    var d = buf.getChannelData(0);
    for(var i = 0; i < d.length; i++) d[i] = Math.random()*2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var flt = c.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = freq; flt.Q.value = q || 1;
    var g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(flt); flt.connect(g); g.connect(c.destination);
    src.start();
  }

  function tone(type, f0, f1, dur, vol){
    var c = ensure(); if(!c) return;
    var o = c.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), c.currentTime + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }

  function playShotgun(){ noiseBurst(0.24, 520, 0.7, 0.34); tone('sawtooth', 140, 38, 0.22, 0.22); }
  function playPistol(){  noiseBurst(0.11, 1400, 1.1, 0.22); tone('triangle', 280, 90, 0.09, 0.14); }
  function playBat(){     noiseBurst(0.10, 320, 1.4, 0.18); tone('sine', 190, 65, 0.11, 0.22); }
  function playReload(){  tone('square', 620, 420, 0.06, 0.08); setTimeout(function(){ tone('square', 880, 660, 0.07, 0.09); }, 140); }
  function playHit(){     tone('triangle', 180, 75, 0.07, 0.16); }
  function playKill(){    tone('sawtooth', 260, 52, 0.26, 0.16); }
  function playLoot(){    tone('sine', 520, 780, 0.10, 0.12); setTimeout(function(){ tone('sine', 780, 1040, 0.14, 0.12); }, 70); }
  function playHurt(){    noiseBurst(0.18, 220, 1.0, 0.25); tone('sawtooth', 120, 48, 0.2, 0.18); }
  function playHorn(){    tone('sawtooth', 330, 326, 0.26, 0.08); tone('sawtooth', 415, 412, 0.26, 0.08); }
  function playTurret(){  noiseBurst(0.08, 1900, 1.2, 0.10); }
  function playVictory(){ [523,659,784,1046].forEach(function(f,i){ setTimeout(function(){ tone('triangle', f, f*1.01, 0.35, 0.16); }, i*140); }); }

  function updateEngine(speedRatio, active){
    if(muted || !active){
      if(engineGain) engineGain.gain.value = 0;
      return;
    }
    var c = ensure(); if(!c) return;
    if(!engineOsc){
      engineOsc = c.createOscillator();
      engineOsc.type = 'sawtooth';
      var flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 140;
      engineGain = c.createGain(); engineGain.gain.value = 0.025;
      engineOsc.connect(flt); flt.connect(engineGain); engineGain.connect(c.destination);
      engineOsc.start();
    }
    engineOsc.frequency.setTargetAtTime(42 + speedRatio * 56, c.currentTime, 0.1);
    engineGain.gain.setTargetAtTime(0.018 + speedRatio * 0.032, c.currentTime, 0.1);
  }

  function toggleMute(){
    muted = !muted;
    if(muted && engineGain) engineGain.gain.value = 0;
    return muted;
  }

  // Resume the AudioContext on first user interaction (fixes black screen on load)
  // Browsers block AudioContext until the user clicks/taps.
  function resume(){
    var c = ensure();
    if(c && c.state === 'suspended'){
      c.resume().catch(function(){});
    }
    return !!c;
  }

  global.XM_AUDIO = {
    playShotgun: playShotgun,
    playPistol: playPistol,
    playBat: playBat,
    playReload: playReload,
    playHit: playHit,
    playKill: playKill,
    playLoot: playLoot,
    playHurt: playHurt,
    playHorn: playHorn,
    playTurret: playTurret,
    playVictory: playVictory,
    updateEngine: updateEngine,
    toggleMute: toggleMute,
    resume: resume
  };
})(window);
