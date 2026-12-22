import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================
// CẤU HÌNH GAME
// ============================================
const CONFIG = {
    // Xe bán tải
    truck: {
        maxSpeed: 120,           // km/h
        acceleration: 30,        // km/h/s
        brakeForce: 60,          // km/h/s
        turnSpeed: 1.5,          // rad/s tại tốc độ thấp
        turnSpeedAtMax: 0.4,     // rad/s tại tốc độ tối đa
        mass: 8000,              // kg
        wheelBase: 4.5,          // m
        wheelRadius: 0.6,
        fuelCapacity: 1000,      // lit
        fuelConsumption: 0.05,   // lit/m tại tốc độ max
        damageThreshold: 50,     // km/h va chạm gây sát thương
        maxHealth: 1000
    },
    // Người lái H
    driverH: {
        name: "H",
        skill: 0.85,             // 0-1: kỹ năng lái
        reactionTime: 0.3,       // s
        fatigueRate: 0.0001,     // /m
        maxFatigue: 100,
        restRecovery: 0.5        // /s khi nghỉ
    },
    // Map procedural
    world: {
        chunkSize: 500,          // m
        renderDistance: 3,       // chunks
        roadWidth: 12,           // m
        shoulderWidth: 4,        // m
        segmentLength: 50,       // m mỗi segment đường
        curveIntensity: 0.02,    // độ cong đường
        elevationChange: 0.005,  // độ dốc
        biomeSize: 2000,         // m mỗi biome
        objectDensity: 0.003,    // vật thể/m²
        treeDensity: 0.002,
        buildingDensity: 0.0005
    },
    // Camera
    camera: {
        fov: 75,
        near: 0.1,
        far: 5000,
        chaseDistance: 15,
        chaseHeight: 5,
        chaseLerp: 0.1,
        firstPersonOffset: new THREE.Vector3(0, 2.5, 1)
    },
    // Môi trường
    environment: {
        fogColor: 0x1a1a2e,
        fogNear: 100,
        fogFar: 1500,
        ambientLight: 0x404060,
        ambientIntensity: 0.5,
        sunColor: 0xffeecc,
        sunIntensity: 1.2,
        sunPosition: new THREE.Vector3(100, 200, 50)
    }
};

// ============================================
// TRẠNG THÁI GAME
// ============================================
const state = {
    // Xe
    truck: {
        position: new THREE.Vector3(0, 0, 0),
        rotation: new THREE.Euler(0, 0, 0),
        velocity: new THREE.Vector3(0, 0, 0),
        speed: 0,                // km/h
        gear: 1,                 // 0=R, 1=D, 2=D2, 3=D3
        fuel: CONFIG.truck.fuelCapacity,
        health: CONFIG.truck.maxHealth,
        engineOn: true,
        steeringAngle: 0,
        wheelRotation: 0
    },
    // Người lái H
    driverH: {
        isDriving: false,
        fatigue: 0,
        targetSpeed: 60,
        targetLane: 0,           // -1 trái, 0 giữa, 1 phải
        lastDecision: 0,
        personality: 'cautious'  // cautious, normal, aggressive
    },
    // World
    world: {
        chunks: new Map(),       // key: "x,z" -> chunk data
        currentChunk: new THREE.Vector2(0, 0),
        roadPath: [],            // các điểm đường
        roadSegments: [],        // segment đã tạo mesh
        totalDistance: 0,
        biomes: []
    },
    // Input
    input: {
        forward: false,
        backward: false,
        left: false,
        right: false,
        brake: false,
        boost: false,
        cameraMode: 0,           // 0=chase, 1=first-person, 2=top-down
        requestDriverH: false
    },
    // Game
    game: {
        isPaused: false,
        isLoading: true,
        startTime: 0,
        lastUpdate: 0
    }
};

// ============================================
// THREE.JS CORE
// ============================================
let scene, camera, renderer, clock;
let truckMesh, truckGroup;
let driverHMesh;
let roadMesh, roadGroup;
let environmentGroup;
let animationId;

// ============================================
// KHỞI TẠO
// ============================================
async function init() {
    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(CONFIG.environment.fogColor, CONFIG.environment.fogNear, CONFIG.environment.fogFar);
    scene.background = new THREE.Color(CONFIG.environment.fogColor);

    // Camera
    camera = new THREE.PerspectiveCamera(
        CONFIG.camera.fov,
        window.innerWidth / window.innerHeight,
        CONFIG.camera.near,
        CONFIG.camera.far
    );

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    document.getElementById('game-container').appendChild(renderer.domElement);

    // Clock
    clock = new THREE.Clock();

    // Ánh sáng
    setupLighting();

    // Tạo xe bán tải
    createTruck();

    // Tạo người lái H
    createDriverH();

    // Tạo map ban đầu
    generateInitialWorld();

    // Môi trường
    createEnvironment();

    // Event listeners
    setupInput();
    setupResize();

    // Ẩn loading
    state.game.isLoading = false;
    document.getElementById('loading-screen').classList.add('hidden');

    // Bắt đầu loop
    state.game.startTime = performance.now();
    state.game.lastUpdate = state.game.startTime;
    animate();
}

// ============================================
// ÁNH SÁNG
// ============================================
function setupLighting() {
    // Ambient
    const ambient = new THREE.AmbientLight(CONFIG.environment.ambientLight, CONFIG.environment.ambientIntensity);
    scene.add(ambient);

    // Sun (Directional)
    const sun = new THREE.DirectionalLight(CONFIG.environment.sunColor, CONFIG.environment.sunIntensity);
    sun.position.copy(CONFIG.environment.sunPosition);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 500;
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    // Hemisphere cho màu trời/đất
    const hemi = new THREE.HemisphereLight(0x88ccff, 0x443322, 0.3);
    scene.add(hemi);
}

// ============================================
// XE BÁN TẢI
// ============================================
function createTruck() {
    truckGroup = new THREE.Group();
    truckGroup.name = 'truck';

    // Màu sắc xe
    const colors = {
        cabin: 0x1a1a2e,
        body: 0x0d1b2a,
        accent: 0x00ffff,
        wheel: 0x111111,
        wheelRim: 0x333333,
        glass: 0x00ffff,
        light: 0xffffee,
        brakeLight: 0xff0040,
        exhaust: 0x222222,
        chassis: 0x111111
    };

    // Materials
    const matBody = new THREE.MeshStandardMaterial({ color: colors.body, roughness: 0.6, metalness: 0.4 });
    const matCabin = new THREE.MeshStandardMaterial({ color: colors.cabin, roughness: 0.5, metalness: 0.5 });
    const matAccent = new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.2, metalness: 0.8, emissive: colors.accent, emissiveIntensity: 0.3 });
    const matWheel = new THREE.MeshStandardMaterial({ color: colors.wheel, roughness: 0.9, metalness: 0.1 });
    const matRim = new THREE.MeshStandardMaterial({ color: colors.wheelRim, roughness: 0.3, metalness: 0.7 });
    const matGlass = new THREE.MeshPhysicalMaterial({ color: colors.glass, roughness: 0.1, metalness: 0, transmission: 0.8, thickness: 0.01, transparent: true, opacity: 0.3, ior: 1.5 });
    const matLight = new THREE.MeshBasicMaterial({ color: colors.light });
    const matBrakeLight = new THREE.MeshBasicMaterial({ color: colors.brakeLight });
    const matExhaust = new THREE.MeshStandardMaterial({ color: colors.exhaust, roughness: 0.8, metalness: 0.2 });
    const matChassis = new THREE.MeshStandardMaterial({ color: colors.chassis, roughness: 0.7, metalness: 0.3 });

    // === KHUNG CHẤSIS ===
    const chassisGeo = new THREE.BoxGeometry(0.8, 0.4, 12);
    const chassis = new THREE.Mesh(chassisGeo, matChassis);
    chassis.position.set(0, 0.5, -1);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    truckGroup.add(chassis);

    // === CABIN (Buồng lái) ===
    // Thân cabin
    const cabinBodyGeo = new THREE.BoxGeometry(2.5, 2.2, 3);
    const cabinBody = new THREE.Mesh(cabinBodyGeo, matCabin);
    cabinBody.position.set(0, 1.8, 4);
    cabinBody.castShadow = true;
    truckGroup.add(cabinBody);

    // Mặt trước cabin (nghiêng)
    const cabinFrontGeo = new THREE.BoxGeometry(2.5, 2.2, 1.5);
    const cabinFront = new THREE.Mesh(cabinFrontGeo, matCabin);
    cabinFront.position.set(0, 1.8, 5.5);
    cabinFront.rotation.x = -0.3;
    cabinFront.castShadow = true;
    truckGroup.add(cabinFront);

    // Mái cabin
    const cabinRoofGeo = new THREE.BoxGeometry(2.6, 0.3, 3.5);
    const cabinRoof = new THREE.Mesh(cabinRoofGeo, matAccent);
    cabinRoof.position.set(0, 3.0, 4.2);
    cabinRoof.castShadow = true;
    truckGroup.add(cabinRoof);

    // Kính chắn gió
    const windshieldGeo = new THREE.BoxGeometry(2.3, 1.5, 0.1);
    const windshield = new THREE.Mesh(windshieldGeo, matGlass);
    windshield.position.set(0, 2.3, 5.7);
    windshield.rotation.x = -0.35;
    truckGroup.add(windshield);

    // Kính bên
    const sideWindowGeo = new THREE.BoxGeometry(0.1, 1, 1.5);
    const leftWindow = new THREE.Mesh(sideWindowGeo, matGlass);
    leftWindow.position.set(-1.3, 2.1, 4.2);
    truckGroup.add(leftWindow);
    const rightWindow = leftWindow.clone();
    rightWindow.position.x = 1.3;
    truckGroup.add(rightWindow);

    // Kính sau cabin
    const rearWindowGeo = new THREE.BoxGeometry(2.3, 1.2, 0.1);
    const rearWindow = new THREE.Mesh(rearWindowGeo, matGlass);
    rearWindow.position.set(0, 2.2, 2.8);
    truckGroup.add(rearWindow);

    // === THÂN XE (Container/Thùng) ===
    const containerGeo = new THREE.BoxGeometry(2.6, 2.8, 8);
    const container = new THREE.Mesh(containerGeo, matBody);
    container.position.set(0, 1.7, -2.5);
    container.castShadow = true;
    truckGroup.add(container);

    // Vân(container)
    for (let i = 0; i < 4; i++) {
        const ribGeo = new THREE.BoxGeometry(2.7, 0.1, 0.1);
        const rib = new THREE.Mesh(ribGeo, matAccent);
        rib.position.set(0, 1.7 + (i - 1.5) * 0.7, -2.5);
        rib.castShadow = true;
        truckGroup.add(rib);
    }

    // === BÁNH XE ===
    const wheelPositions = [
        // Trước
        { x: -1.3, z: 4.5 },
        { x: 1.3, z: 4.5 },
        // Giữa (trục 1)
        { x: -1.3, z: 0.5 },
        { x: 1.3, z: 0.5 },
        // Sau (trục 2)
        { x: -1.3, z: -3.5 },
        { x: 1.3, z: -3.5 }
    ];

    const wheelGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16);
    const rimGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.42, 12);

    wheelPositions.forEach((pos, i) => {
        const wheelGroup = new THREE.Group();

        // Lốp
        const tire = new THREE.Mesh(wheelGeo, matWheel);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        tire.receiveShadow = true;
        wheelGroup.add(tire);

        // Vỏ
        const rim = new THREE.Mesh(rimGeo, matRim);
        rim.rotation.z = Math.PI / 2;
        rim.castShadow = true;
        wheelGroup.add(rim);

        // Phanh (đĩa)
        const brakeGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.05, 12);
        const brakeMat = new THREE.MeshStandardMaterial({ color: 0x444, roughness: 0.5, metalness: 0.6 });
        const brake = new THREE.Mesh(brakeGeo, brakeMat);
        brake.rotation.z = Math.PI / 2;
        brake.position.x = pos.x > 0 ? 0.22 : -0.22;
        wheelGroup.add(brake);

        wheelGroup.position.set(pos.x, 0.6, pos.z);
        wheelGroup.userData = { index: i, isFront: i < 2, isSteering: i < 2 };
        truckGroup.add(wheelGroup);

        state.truck.wheels = state.truck.wheels || [];
        state.truck.wheels.push(wheelGroup);
    });

    // === ĐÈN PHA ===
    const headlightGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const leftHeadlight = new THREE.Mesh(headlightGeo, matLight);
    leftHeadlight.position.set(-1.0, 1.3, 6.2);
    truckGroup.add(leftHeadlight);

    const rightHeadlight = leftHeadlight.clone();
    rightHeadlight.position.x = 1.0;
    truckGroup.add(rightHeadlight);

    // Light thực sự
    const headlightL = new THREE.SpotLight(0xffffee, 500, 100, Math.PI / 6, 0.3, 1);
    headlightL.position.set(-1.0, 1.3, 6.2);
    headlightL.target.position.set(-1.0, 0, 20);
    headlightL.castShadow = true;
    headlightL.shadow.mapSize.width = 512;
    headlightL.shadow.mapSize.height = 512;
    truckGroup.add(headlightL);
    truckGroup.add(headlightL.target);

    const headlightR = headlightL.clone();
    headlightR.position.x = 1.0;
    headlightR.target.position.x = 1.0;
    truckGroup.add(headlightR);
    truckGroup.add(headlightR.target);

    state.truck.headlights = [headlightL, headlightR];

    // === ĐÈN PHANH ===
    const brakeLightGeo = new THREE.BoxGeometry(0.4, 0.15, 0.05);
    const leftBrakeLight = new THREE.Mesh(brakeLightGeo, matBrakeLight);
    leftBrakeLight.position.set(-1.1, 1.5, -6.5);
    truckGroup.add(leftBrakeLight);

    const rightBrakeLight = leftBrakeLight.clone();
    rightBrakeLight.position.x = 1.1;
    truckGroup.add(rightBrakeLight);

    state.truck.brakeLights = [leftBrakeLight, rightBrakeLight];

    // === XẢ KHÍ ===
    const exhaustGeo = new THREE.CylinderGeometry(0.15, 0.1, 1.5, 8);
    const exhaust1 = new THREE.Mesh(exhaustGeo, matExhaust);
    exhaust1.position.set(-1.0, 1.5, 5.8);
    exhaust1.rotation.x = -0.2;
    truckGroup.add(exhaust1);

    const exhaust2 = exhaust1.clone();
    exhaust2.position.x = 1.0;
    truckGroup.add(exhaust2);

    state.truck.exhausts = [exhaust1, exhaust2];

    // === CẦN GÁC SỐ (để H ngồi) ===
    const shifterGeo = new THREE.CylinderGeometry(0.03, 0.05, 0.4, 8);
    const shifter = new THREE.Mesh(shifterGeo, matAccent);
    shifter.position.set(0.8, 1.2, 3.5);
    truckGroup.add(shifter);

    // === VỊ TRÍ BAN ĐẦU ===
    truckGroup.position.set(0, 0, 0);
    scene.add(truckGroup);

    truckMesh = truckGroup;
}

// ============================================
// NGƯỜI LÁI H
// ============================================
function createDriverH() {
    driverHMesh = new THREE.Group();
    driverHMesh.name = 'driverH';

    const skinColor = 0xffdbac;
    const clothColor = 0x1a1a2e;
    const accentColor = 0x00ffff;

    const matSkin = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.7, metalness: 0.1 });
    const matCloth = new THREE.MeshStandardMaterial({ color: clothColor, roughness: 0.6, metalness: 0.2 });
    const matAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.2, metalness: 0.8 });

    // Đầu
    const headGeo = new THREE.SphereGeometry(0.22, 16, 16);
    const head = new THREE.Mesh(headGeo, matSkin);
    head.position.set(0, 0.45, 0);
    head.castShadow = true;
    driverHMesh.add(head);

    // Mũ bảo hiểm
    const helmetGeo = new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const helmet = new THREE.Mesh(helmetGeo, matAccent);
    helmet.position.set(0, 0.48, 0);
    helmet.rotation.x = -Math.PI / 2;
    driverHMesh.add(helmet);

    // Kính bảo hiểm
    const visorGeo = new THREE.BoxGeometry(0.3, 0.15, 0.05);
    const visor = new THREE.Mesh(visorGeo, new THREE.MeshPhysicalMaterial({ color: 0x000, roughness: 0.1, metalness: 0, transmission: 0.5, transparent: true, opacity: 0.5 }));
    visor.position.set(0, 0.4, 0.25);
    driverHMesh.add(visor);

    // Cổ
    const neckGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.15, 8);
    const neck = new THREE.Mesh(neckGeo, matSkin);
    neck.position.set(0, 0.25, 0);
    driverHMesh.add(neck);

    // Thân (áo khoác)
    const torsoGeo = new THREE.BoxGeometry(0.5, 0.5, 0.25);
    const torso = new THREE.Mesh(torsoGeo, matCloth);
    torso.position.set(0, -0.1, 0);
    torso.castShadow = true;
    driverHMesh.add(torso);

    // Tay trái (cầm vô lăng)
    const upperArmGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.3, 8);
    const lowerArmGeo = new THREE.CylinderGeometry(0.05, 0.04, 0.25, 8);

    const leftUpperArm = new THREE.Mesh(upperArmGeo, matSkin);
    leftUpperArm.position.set(-0.3, 0.1, 0.05);
    leftUpperArm.rotation.z = 0.3;
    leftUpperArm.rotation.x = -0.5;
    driverHMesh.add(leftUpperArm);

    const leftLowerArm = new THREE.Mesh(lowerArmGeo, matSkin);
    leftLowerArm.position.set(-0.45, -0.05, 0.15);
    leftLowerArm.rotation.z = 0.3;
    leftLowerArm.rotation.x = -0.2;
    driverHMesh.add(leftLowerArm);

    // Tay phải
    const rightUpperArm = new THREE.Mesh(upperArmGeo, matSkin);
    rightUpperArm.position.set(0.3, 0.1, 0.05);
    rightUpperArm.rotation.z = -0.3;
    rightUpperArm.rotation.x = -0.5;
    driverHMesh.add(rightUpperArm);

    const rightLowerArm = new THREE.Mesh(lowerArmGeo, matSkin);
    rightLowerArm.position.set(0.45, -0.05, 0.15);
    rightLowerArm.rotation.z = -0.3;
    rightLowerArm.rotation.x = -0.2;
    driverHMesh.add(rightLowerArm);

    // Chân
    const legGeo = new THREE.CylinderGeometry(0.07, 0.05, 0.4, 8);
    const leftLeg = new THREE.Mesh(legGeo, matCloth);
    leftLeg.position.set(-0.12, -0.5, 0.1);
    driverHMesh.add(leftLeg);

    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.12;
    driverHMesh.add(rightLeg);

    // Vị trí trong cabin
    driverHMesh.position.set(0, 2.2, 3.8);
    driverHMesh.rotation.y = Math.PI; // Hướng về phía trước xe

    // Thêm vào truck group
    truckGroup.add(driverHMesh);

    // Tag cho animation
    driverHMesh.userData = {
        leftUpperArm, leftLowerArm,
        rightUpperArm, rightLowerArm,
        leftLeg, rightLeg,
        head, helmet, visor
    };
}

// ============================================
// TẠO MAP PROCEDURAL
// ============================================
function generateInitialWorld() {
    roadGroup = new THREE.Group();
    roadGroup.name = 'road';
    scene.add(roadGroup);

    environmentGroup = new THREE.Group();
    environmentGroup.name = 'environment';
    scene.add(environmentGroup);

    // Tạo đường thẳng ban đầu
    generateRoadPath(0, 5000);

    // Tạo mesh đường
    buildRoadMesh();

    // Tạo chunk ban đầu
    generateChunksAround(0, 0);
}

function generateRoadPath(startZ, length) {
    const segments = Math.ceil(length / CONFIG.world.segmentLength);
    let lastPoint = new THREE.Vector3(0, 0, startZ);
    let lastDirection = new THREE.Vector3(0, 0, -1); // Đi theo -Z
    let accumulatedCurve = 0;

    for (let i = 0; i < segments; i++) {
        // Tính độ cong ngẫu nhiên
        const curveVariation = (Math.random() - 0.5) * CONFIG.world.curveIntensity * 2;
        accumulatedCurve += curveVariation;
        // Giới hạn độ cong tích lũy
        accumulatedCurve = THREE.MathUtils.clamp(accumulatedCurve, -0.5, 0.5);

        // Tạo quaternion xoay
        const quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), accumulatedCurve * 0.1);
        lastDirection.clone().applyQuaternion(quat).normalize();

        // Điểm mới
        const newPoint = lastPoint.clone().addScaledVector(lastDirection, CONFIG.world.segmentLength);

        // Độ dốc
        const elevationVariation = (Math.random() - 0.5) * CONFIG.world.elevationChange * 2;
        newPoint.y += elevationVariation * CONFIG.world.segmentLength;
        newPoint.y = Math.max(-5, Math.min(50, newPoint.y)); // Giới hạn độ cao

        // Lưu segment
        state.world.roadPath.push({
            point: newPoint.clone(),
            direction: lastDirection.clone(),
            width: CONFIG.world.roadWidth,
            shoulderWidth: CONFIG.world.shoulderWidth,
            segmentIndex: i,
            biome: getBiomeAt(newPoint.z)
        });

        lastPoint = newPoint;
    }
}

function getBiomeAt(z) {
    const biomeIndex = Math.floor(Math.abs(z) / CONFIG.world.biomeSize) % 4;
    const biomes = ['wasteland', 'forest', 'ruined_city', 'industrial'];
    return biomes[biomeIndex];
}

function buildRoadMesh() {
    // Xóa mesh cũ
    while (roadGroup.children.length > 0) {
        const child = roadGroup.children[0];
        roadGroup.remove(child);
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
            else child.material.dispose();
        }
    }
    state.world.roadSegments = [];

    // Materials đường
    const roadMat = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        roughness: 0.9,
        metalness: 0.1
    });
    const shoulderMat = new THREE.MeshStandardMaterial({
        color: 0x2a2a2a,
        roughness: 1,
        metalness: 0
    });
    const lineMat = new THREE.MeshStandardMaterial({
        color: 0xffff00,
        roughness: 0.1,
        metalness: 0,
        emissive: 0xffff00,
        emissiveIntensity: 0.5
    });
    const centerLineMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0
    });

    const path = state.world.roadPath;
    const totalWidth = CONFIG.world.roadWidth + CONFIG.world.shoulderWidth * 2;

    for (let i = 0; i < path.length - 1; i++) {
        const curr = path[i];
        const next = path[i + 1];

        // Tính vector pháp tuyến
        const forward = new THREE.Vector3().subVectors(next.point, curr.point).normalize();
        const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();
        const up = new THREE.Vector3(0, 1, 0);

        // 4 góc của segment đường
        const halfRoad = CONFIG.world.roadWidth / 2;
        const halfTotal = totalWidth / 2;

        const currLeft = curr.point.clone().addScaledVector(right, -halfTotal);
        const currRight = curr.point.clone().addScaledVector(right, halfTotal);
        const currRoadLeft = curr.point.clone().addScaledVector(right, -halfRoad);
        const currRoadRight = curr.point.clone().addScaledVector(right, halfRoad);

        const nextLeft = next.point.clone().addScaledVector(right, -halfTotal);
        const nextRight = next.point.clone().addScaledVector(right, halfTotal);
        const nextRoadLeft = next.point.clone().addScaledVector(right, -halfRoad);
        const nextRoadRight = next.point.clone().addScaledVector(right, halfRoad);

        // Geometry mặt đường
        const roadGeo = new THREE.BufferGeometry();
        const vertices = new Float32Array([
            // Mặt đường chính
            currRoadLeft.x, currRoadLeft.y, currRoadLeft.z,
            currRoadRight.x, currRoadRight.y, currRoadRight.z,
            nextRoadLeft.x, nextRoadLeft.y, nextRoadLeft.z,
            nextRoadRight.x, nextRoadRight.y, nextRoadRight.z,
            // Váy trái
            currLeft.x, currLeft.y, currLeft.z,
            currRoadLeft.x, currRoadLeft.y, currRoadLeft.z,
            nextLeft.x, nextLeft.y, nextLeft.z,
            nextRoadLeft.x, nextRoadLeft.y, nextRoadLeft.z,
            // Váy phải
            currRoadRight.x, currRoadRight.y, currRoadRight.z,
            currRight.x, currRight.y, currRight.z,
            nextRoadRight.x, nextRoadRight.y, nextRoadRight.z,
            nextRight.x, nextRight.y, nextRight.z
        ]);
        roadGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
        roadGeo.computeVertexNormals();

        // UV
        const uvs = new Float32Array(vertices.length / 3 * 2);
        for (let v = 0; v < vertices.length / 3; v++) {
            uvs[v * 2] = (v % 2) * 1;
            uvs[v * 2 + 1] = Math.floor(v / 2) * 0.5;
        }
        roadGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

        // Chỉ số
        const indices = [
            0, 2, 1, 1, 2, 3,        // Mặt đường
            4, 6, 5, 5, 6, 7,        // Váy trái
            8, 10, 9, 9, 10, 11      // Váy phải
        ];
        roadGeo.setIndex(indices);

        // Material theo biome
        let segmentMat = roadMat;
        if (curr.biome === 'forest') segmentMat = new THREE.MeshStandardMaterial({ color: 0x1a2a1a, roughness: 0.9, metalness: 0.1 });
        else if (curr.biome === 'ruined_city') segmentMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8, metalness: 0.2 });
        else if (curr.biome === 'industrial') segmentMat = new THREE.MeshStandardMaterial({ color: 0x2a1a1a, roughness: 0.8, metalness: 0.3 });

        const segmentMesh = new THREE.Mesh(roadGeo, segmentMat);
        segmentMesh.receiveShadow = true;
        segmentMesh.userData = { segmentIndex: i, biome: curr.biome };
        roadGroup.add(segmentMesh);
        state.world.roadSegments.push(segmentMesh);

        // Vạch kẻ đường (mỗi 10 segment)
        if (i % 10 === 0) {
            createRoadMarkings(curr, next, right, up, lineMat, centerLineMat);
        }
    }
}

function createRoadMarkings(curr, next, right, up, lineMat, centerLineMat) {
    const halfRoad = CONFIG.world.roadWidth / 2;
    const offset = 0.05;

    // Vạch giữa (đứt quãng)
    const centerGeo = new THREE.BoxGeometry(0.15, 0.05, 3);
    const centerMesh = new THREE.Mesh(centerGeo, centerLineMat);
    const midPoint = new THREE.Vector3().addVectors(curr.point, next.point).multiplyScalar(0.5);
    centerMesh.position.copy(midPoint).addScaledVector(up, offset);
    centerMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3().subVectors(next.point, curr.point).normalize());
    centerMesh.rotation.y += Math.PI / 2;
    roadGroup.add(centerMesh);

    // Vạch bên (liền mạch)
    const sideGeo = new THREE.BoxGeometry(0.1, 0.05, CONFIG.world.segmentLength);
    const leftLine = new THREE.Mesh(sideGeo, lineMat);
    leftLine.position.copy(curr.point).addScaledVector(right, -halfRoad + 0.2).addScaledVector(up, offset);
    leftLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), new THREE.Vector3().subVectors(next.point, curr.point).normalize());
    leftLine.rotation.y += Math.PI / 2;
    roadGroup.add(leftLine);

    const rightLine = leftLine.clone();
    rightLine.position.copy(curr.point).addScaledVector(right, halfRoad - 0.2).addScaledVector(up, offset);
    roadGroup.add(rightLine);
}

function generateChunksAround(centerX, centerZ) {
    const chunkSize = CONFIG.world.chunkSize;
    const renderDist = CONFIG.world.renderDistance;

    for (let cx = -renderDist; cx <= renderDist; cx++) {
        for (let cz = -renderDist; cz <= renderDist; cz++) {
            const chunkX = Math.floor((centerX + cx * chunkSize) / chunkSize) * chunkSize;
            const chunkZ = Math.floor((centerZ + cz * chunkSize) / chunkSize) * chunkSize;
            const key = `${chunkX},${chunkZ}`;

            if (!state.world.chunks.has(key)) {
                generateChunk(chunkX, chunkZ);
            }
        }
    }

    // Xóa chunk quá xa
    const truckZ = state.truck.position.z;
    state.world.chunks.forEach((chunk, key) => {
        const [cx, cz] = key.split(',').map(Number);
        if (Math.abs(cz - truckZ) > (renderDist + 1) * chunkSize) {
            removeChunk(key);
        }
    });
}

function generateChunk(chunkX, chunkZ) {
    const key = `${chunkX},${chunkZ}`;
    const chunk = {
        x: chunkX,
        z: chunkZ,
        objects: [],
        trees: [],
        buildings: [],
        biome: getBiomeAt(chunkZ)
    };

    const biome = chunk.biome;
    const area = CONFIG.world.chunkSize * CONFIG.world.chunkSize;

    // Đặt vật thể theo biome
    const densities = getBiomeDensities(biome);

    // Cây
    const treeCount = Math.floor(area * densities.trees);
    for (let i = 0; i < treeCount; i++) {
        const x = chunkX + (Math.random() - 0.5) * CONFIG.world.chunkSize;
        const z = chunkZ + (Math.random() - 0.5) * CONFIG.world.chunkSize;
        // Chỉ đặt ngoài đường
        if (isValidTreePosition(x, z)) {
            const tree = createTree(biome);
            tree.position.set(x, 0, z);
            tree.rotation.y = Math.random() * Math.PI * 2;
            environmentGroup.add(tree);
            chunk.trees.push(tree);
        }
    }

    // Đồ đạc (hòm, xe hỏng, rác)
    const objectCount = Math.floor(area * densities.objects);
    for (let i = 0; i < objectCount; i++) {
        const x = chunkX + (Math.random() - 0.5) * CONFIG.world.chunkSize;
        const z = chunkZ + (Math.random() - 0.5) * CONFIG.world.chunkSize;
        if (isValidObjectPosition(x, z)) {
            const obj = createDebris(biome);
            obj.position.set(x, 0, z);
            obj.rotation.y = Math.random() * Math.PI * 2;
            environmentGroup.add(obj);
            chunk.objects.push(obj);
        }
    }

    // Tòa nhà/kiến trúc (biome city/industrial)
    if (biome === 'ruined_city' || biome === 'industrial') {
        const buildingCount = Math.floor(area * densities.buildings);
        for (let i = 0; i < buildingCount; i++) {
            const x = chunkX + (Math.random() - 0.5) * CONFIG.world.chunkSize;
            const z = chunkZ + (Math.random() - 0.5) * CONFIG.world.chunkSize;
            if (isValidBuildingPosition(x, z)) {
                const building = createBuilding(biome);
                building.position.set(x, 0, z);
                building.rotation.y = Math.random() * Math.PI * 2;
                environmentGroup.add(building);
                chunk.buildings.push(building);
            }
        }
    }

    state.world.chunks.set(key, chunk);
}

function getBiomeDensities(biome) {
    const base = {
        trees: CONFIG.world.treeDensity,
        objects: CONFIG.world.objectDensity,
        buildings: CONFIG.world.buildingDensity
    };

    switch (biome) {
        case 'forest': return { ...base, trees: base.trees * 5, objects: base.objects * 0.5 };
        case 'ruined_city': return { ...base, trees: base.trees * 0.2, objects: base.objects * 2, buildings: base.buildings * 10 };
        case 'industrial': return { ...base, trees: base.trees * 0.1, objects: base.objects * 3, buildings: base.buildings * 5 };
        default: return base; // wasteland
    }
}

function isValidTreePosition(x, z) {
    // Kiểm tra khoảng cách từ đường
    const nearestRoadDist = getDistanceToRoad(x, z);
    return nearestRoadDist > CONFIG.world.roadWidth / 2 + 5;
}

function isValidObjectPosition(x, z) {
    const nearestRoadDist = getDistanceToRoad(x, z);
    return nearestRoadDist > CONFIG.world.roadWidth / 2 + 3;
}

function isValidBuildingPosition(x, z) {
    const nearestRoadDist = getDistanceToRoad(x, z);
    return nearestRoadDist > CONFIG.world.roadWidth / 2 + 20;
}

function getDistanceToRoad(x, z) {
    let minDist = Infinity;
    const path = state.world.roadPath;
    for (let i = 0; i < path.length - 1; i++) {
        const p1 = path[i].point;
        const p2 = path[i + 1].point;
        const dist = distancePointToSegment(new THREE.Vector3(x, 0, z), p1, p2);
        minDist = Math.min(minDist, dist);
    }
    return minDist;
}

function distancePointToSegment(point, segStart, segEnd) {
    const line = new THREE.Vector3().subVectors(segEnd, segStart);
    const lenSq = line.lengthSq();
    if (lenSq === 0) return point.distanceTo(segStart);

    const t = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(point, segStart).dot(line) / lenSq));
    const projection = new THREE.Vector3().addVectors(segStart, line.multiplyScalar(t));
    return point.distanceTo(projection);
}

function createTree(biome) {
    const group = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.9, metalness: 0.1 });
    let leavesColor = 0x1a3d1a;

    if (biome === 'forest') leavesColor = 0x0d2818;
    else if (biome === 'ruined_city') leavesColor = 0x1a1a1a;
    else if (biome === 'industrial') leavesColor = 0x1a1a2a;

    const leavesMat = new THREE.MeshStandardMaterial({ color: leavesColor, roughness: 0.8, metalness: 0.1 });

    const height = 5 + Math.random() * 10;
    const trunkHeight = height * 0.4;
    const trunkRadius = 0.3 + Math.random() * 0.3;

    // Thân cây
    const trunkGeo = new THREE.CylinderGeometry(trunkRadius * 0.5, trunkRadius, trunkHeight, 8);
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);

    // Lá
    const layers = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < layers; i++) {
        const layerHeight = (height - trunkHeight) / layers;
        const radius = trunkRadius * (2 - i * 0.3) * (0.8 + Math.random() * 0.4);
        const leafGeo = new THREE.ConeGeometry(radius, layerHeight, 8);
        const leaf = new THREE.Mesh(leafGeo, leavesMat);
        leaf.position.y = trunkHeight + layerHeight / 2 + i * layerHeight;
        leaf.castShadow = true;
        leaf.receiveShadow = true;
        group.add(leaf);
    }

    return group;
}

function createDebris(biome) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
        color: biome === 'industrial' ? 0x3a2a1a : 0x2a2a2a,
        roughness: 0.8,
        metalness: 0.3
    });

    const types = ['box', 'barrel', 'tire', 'pipe', 'scrap'];
    const type = types[Math.floor(Math.random() * types.length)];

    switch (type) {
        case 'box': {
            const geo = new THREE.BoxGeometry(1 + Math.random(), 1 + Math.random(), 1 + Math.random());
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = mesh.geometry.parameters.height / 2;
            mesh.castShadow = true;
            group.add(mesh);
            break;
        }
        case 'barrel': {
            const geo = new THREE.CylinderGeometry(0.4, 0.4, 0.8, 12);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 0.4;
            mesh.castShadow = true;
            group.add(mesh);
            break;
        }
        case 'tire': {
            const geo = new THREE.TorusGeometry(0.5, 0.15, 8, 16);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 0.5;
            mesh.rotation.x = Math.PI / 2;
            mesh.castShadow = true;
            group.add(mesh);
            break;
        }
        case 'pipe': {
            const geo = new THREE.CylinderGeometry(0.2, 0.2, 3 + Math.random() * 2, 8);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = mesh.geometry.parameters.height / 2;
            mesh.rotation.z = (Math.random() - 0.5) * 0.5;
            mesh.castShadow = true;
            group.add(mesh);
            break;
        }
        case 'scrap': {
            // Ghép nhiều mảnh nhỏ
            for (let i = 0; i < 5; i++) {
                const geo = new THREE.BoxGeometry(0.3 + Math.random() * 0.5, 0.1 + Math.random() * 0.3, 0.3 + Math.random() * 0.5);
                const mesh = new THREE.Mesh(geo, mat);
                mesh.position.set(
                    (Math.random() - 0.5) * 1.5,
                    0.2 + Math.random() * 0.5,
                    (Math.random() - 0.5) * 1.5
                );
                mesh.rotation.set(Math.random(), Math.random(), Math.random());
                mesh.castShadow = true;
                group.add(mesh);
            }
            break;
        }
    }

    return group;
}

function createBuilding(biome) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
        color: biome === 'industrial' ? 0x2a2a3a : 0x1a1a1a,
        roughness: 0.7,
        metalness: 0.4
    });
    const windowMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const brokenWindowMat = new THREE.MeshBasicMaterial({ color: 0x331111 });

    const width = 10 + Math.random() * 20;
    const depth = 10 + Math.random() * 20;
    const height = 10 + Math.random() * 30;
    const floors = Math.floor(height / 4);

    // Thân tòa nhà
    const bodyGeo = new THREE.BoxGeometry(width, height, depth);
    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Cửa sổ
    const windowGeo = new THREE.PlaneGeometry(1.5, 2);
    for (let f = 0; f < floors; f++) {
        const y = f * 4 + 2;
        // 4 mặt
        for (let side = 0; side < 4; side++) {
            const windowsPerSide = Math.floor((side % 2 === 0 ? width : depth) / 3);
            for (let w = 0; w < windowsPerSide; w++) {
                if (Math.random() > 0.3) { // 70% có cửa sổ
                    const win = new THREE.Mesh(windowGeo, Math.random() > 0.6 ? windowMat : brokenWindowMat);
                    const offset = (w - windowsPerSide / 2 + 0.5) * 3;

                    if (side === 0) { // Front
                        win.position.set(offset, y, depth / 2 + 0.01);
                    } else if (side === 1) { // Right
                        win.position.set(width / 2 + 0.01, y, -offset);
                        win.rotation.y = -Math.PI / 2;
                    } else if (side === 2) { // Back
                        win.position.set(-offset, y, -depth / 2 - 0.01);
                        win.rotation.y = Math.PI;
                    } else { // Left
                        win.position.set(-width / 2 - 0.01, y, offset);
                        win.rotation.y = Math.PI / 2;
                    }
                    group.add(win);
                }
            }
        }
    }

    // Mái nhà
    const roofGeo = new THREE.BoxGeometry(width + 1, 0.5, depth + 1);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8, metalness: 0.2 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = height + 0.25;
    roof.castShadow = true;
    group.add(roof);

    // Anten/sàn thượng
    if (Math.random() > 0.5) {
        const antennaGeo = new THREE.CylinderGeometry(0.05, 0.05, 3, 4);
        const antenna = new THREE.Mesh(antennaGeo, new THREE.MeshStandardMaterial({ color: 0x444, roughness: 0.5, metalness: 0.8 }));
        antenna.position.set((Math.random() - 0.5) * width * 0.5, height + 2, (Math.random() - 0.5) * depth * 0.5);
        group.add(antenna);
    }

    return group;
}

function removeChunk(key) {
    const chunk = state.world.chunks.get(key);
    if (!chunk) return;

    [...chunk.trees, ...chunk.objects, ...chunk.buildings].forEach(obj => {
        environmentGroup.remove(obj);
        obj.traverse(child => {
            if (child.geometry) child.geometry.dispose();
            if (child.material) {
                if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
                else child.material.dispose();
            }
        });
    });

    state.world.chunks.delete(key);
}

// ============================================
// MÔI TRƯỜNG (BẬU TRỜI, SƯƠNG, KHÍ GAS)
// ============================================
function createEnvironment() {
    // Sương mù bụi (particles)
    createDustParticles();

    // Mặt đất nền (ground plane lớn)
    createGroundPlane();

    // Khí gas/bụi bay
    createAtmosphereParticles();
}

function createDustParticles() {
    const count = 2000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 2000;
        positions[i * 3 + 1] = Math.random() * 50;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;
        sizes[i] = 0.1 + Math.random() * 0.5;
        alphas[i] = Math.random() * 0.3;
        velocities[i * 3] = (Math.random() - 0.5) * 0.5;
        velocities[i * 3 + 1] = -0.01 - Math.random() * 0.05;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('alpha', new THREE.BufferAttribute(alphas, 1));
    geo.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));

    const mat = new THREE.PointsMaterial({
        color: 0x887766,
        size: 1,
        transparent: true,
        opacity: 0.4,
        vertexColors: false,
        sizeAttenuation: true,
        depthWrite: false
    });

    const particles = new THREE.Points(geo, mat);
    particles.userData = { type: 'dust', basePositions: positions.slice() };
    environmentGroup.add(particles);
    state.world.dustParticles = particles;
}

function createGroundPlane() {
    // Mặt đất lớn bên dưới đường
    const size = 10000;
    const geo = new THREE.PlaneGeometry(size, size, 50, 50);
    const posAttr = geo.getAttribute('position');

    // Thêm nhiễu độ cao
    for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const noise = Math.sin(x * 0.01) * Math.cos(y * 0.01) * 2 +
                      Math.sin(x * 0.05) * Math.cos(y * 0.05) * 0.5;
        posAttr.setZ(i, noise);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
        color: 0x1a1a1a,
        roughness: 1,
        metalness: 0,
        wireframe: false
    });

    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    ground.receiveShadow = true;
    environmentGroup.add(ground);
    state.world.groundPlane = ground;
}

function createAtmosphereParticles() {
    const count = 500;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 500;
        positions[i * 3 + 1] = Math.random() * 100;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 500;
        sizes[i] = 0.5 + Math.random() * 2;
        // Màu gas độc
        const hue = 0.3 + Math.random() * 0.1; // Xanh lá->vàng
        const color = new THREE.Color().setHSL(hue, 0.5, 0.3 + Math.random() * 0.3);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
        size: 1,
        transparent: true,
        opacity: 0.3,
        vertexColors: true,
        sizeAttenuation: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(geo, mat);
    particles.userData = { type: 'gas', time: 0 };
    environmentGroup.add(particles);
    state.world.gasParticles = particles;
}

// ============================================
// INPUT
// ============================================
function setupInput() {
    window.addEventListener('keydown', (e) => {
        if (state.game.isPaused && e.key !== 'Escape') return;

        switch (e.code) {
            case 'KeyW': state.input.forward = true; break;
            case 'KeyS': state.input.backward = true; break;
            case 'KeyA': state.input.left = true; break;
            case 'KeyD': state.input.right = true; break;
            case 'Space': state.input.brake = true; break;
            case 'ShiftLeft': case 'ShiftRight': state.input.boost = true; break;
            case 'KeyC': state.input.cameraMode = (state.input.cameraMode + 1) % 3; break;
            case 'KeyH': state.input.requestDriverH = true; break;
            case 'Escape': togglePause(); break;
        }
    });

    window.addEventListener('keyup', (e) => {
        switch (e.code) {
            case 'KeyW': state.input.forward = false; break;
            case 'KeyS': state.input.backward = false; break;
            case 'KeyA': state.input.left = false; break;
            case 'KeyD': state.input.right = false; break;
            case 'Space': state.input.brake = false; break;
            case 'ShiftLeft': case 'ShiftRight': state.input.boost = false; break;
            case 'KeyH': state.input.requestDriverH = false; break;
        }
    });

    // UI Buttons
    document.getElementById('resume-btn').addEventListener('click', () => togglePause());
    document.getElementById('restart-btn').addEventListener('click', () => restartGame());
    document.getElementById('quit-btn').addEventListener('click', () => togglePause());
}

function togglePause() {
    state.game.isPaused = !state.game.isPaused;
    document.getElementById('pause-menu').classList.toggle('visible', state.game.isPaused);
    if (!state.game.isPaused) {
        clock.start();
    } else {
        clock.stop();
    }
}

function restartGame() {
    location.reload();
}

function setupResize() {
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// ============================================
// PHYSICS & UPDATE
// ============================================
function updatePhysics(delta) {
    if (state.game.isPaused) return;

    const truck = state.truck;
    const input = state.input;
    const cfg = CONFIG.truck;

    // Động cơ
    if (!truck.engineOn) {
        truck.speed *= 0.99; // Ma sát tự nhiên
    }

    // Tính toán lực
    let engineForce = 0;
    let brakeForce = 0;

    if (truck.engineOn) {
        if (input.forward) engineForce = cfg.acceleration;
        if (input.backward) engineForce = -cfg.acceleration * 0.5;
        if (input.boost && input.forward) engineForce *= 1.5;
    }

    if (input.brake) {
        brakeForce = cfg.brakeForce;
    }

    // Ma sát lăn
    const rollingResistance = 0.5 + truck.speed * 0.01;
    const dragForce = truck.speed * truck.speed * 0.0002;

    // Cập nhật tốc độ (km/h -> m/s)
    const speedMs = truck.speed / 3.6;
    const accelMs = (engineForce - brakeForce * Math.sign(speedMs) - rollingResistance - dragForce) / 3.6;
    truck.speed += accelMs * 3.6 * delta;
    truck.speed = Math.max(-cfg.maxSpeed * 0.3, Math.min(cfg.maxSpeed, truck.speed));

    // Lái
    const speedRatio = Math.abs(truck.speed) / cfg.maxSpeed;
    const currentTurnSpeed = THREE.MathUtils.lerp(cfg.turnSpeed, cfg.turnSpeedAtMax, speedRatio);

    if (input.left) truck.steeringAngle = Math.min(truck.steeringAngle + currentTurnSpeed * delta, 0.6);
    else if (input.right) truck.steeringAngle = Math.max(truck.steeringAngle - currentTurnSpeed * delta, -0.6);
    else truck.steeringAngle *= 0.9; // Tự về giữa

    // Góc lái thực tế giảm theo tốc độ
    const effectiveSteering = truck.steeringAngle * (1 - speedRatio * 0.7);

    // Cập nhật rotation
    if (Math.abs(truck.speed) > 0.5) {
        const turnRadius = cfg.wheelBase / Math.tan(Math.abs(effectiveSteering) + 0.001);
        const angularVelocity = (speedMs / turnRadius) * Math.sign(effectiveSteering) * Math.sign(truck.speed);
        truck.rotation.y += angularVelocity * delta;
    }

    // Cập nhật vị trí
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(truck.rotation);
    truck.position.addScaledVector(forward, speedMs * delta);

    // Giữ trên mặt đất
    truck.position.y = 0;

    // Cập nhật bánh xe
    truck.wheelRotation += speedMs / CONFIG.truck.wheelRadius * delta;
    truck.wheels.forEach((wheel, i) => {
        wheel.rotation.x = truck.wheelRotation;
        if (wheel.userData.isSteering) {
            wheel.rotation.y = effectiveSteering;
        }
    });

    // Nhiên liệu
    const fuelUsed = Math.abs(truck.speed) * cfg.fuelConsumption * delta / 1000;
    truck.fuel = Math.max(0, truck.fuel - fuelUsed);
    if (truck.fuel <= 0) {
        truck.engineOn = false;
    }

    // Khoảng cách
    state.world.totalDistance += Math.abs(speedMs) * delta;

    // Người lái H
    updateDriverH(delta);

    // Camera
    updateCamera(delta);

    // Chunk loading
    updateChunks();

    // Particles
    updateParticles(delta);
}

function updateDriverH(delta) {
    const driver = state.driverH;
    const truck = state.truck;

    // Yêu cầu H lái
    if (state.input.requestDriverH && !driver.isDriving) {
        driver.isDriving = true;
        driver.fatigue = 0;
        updateDriverStatus();
    } else if (state.input.requestDriverH && driver.isDriving) {
        // H đang lái, người chơi có thể can thiệp
    }

    if (driver.isDriving) {
        // AI lái theo đường
        const roadInfo = getRoadInfoAt(truck.position.z);
        if (roadInfo) {
            // Tính góc cần lái để theo đường
            const targetAngle = roadInfo.direction.y; // Yaw của đường
            const currentAngle = truck.rotation.y;
            let diff = targetAngle - currentAngle;
            diff = (diff + Math.PI) % (Math.PI * 2) - Math.PI; // Normalize [-PI, PI]

            // Kỹ năng H ảnh hưởng đến độ mượt
            const steerInput = diff * driver.skill * 2;

            // Giả lập input
            if (steerInput > 0.05) state.input.left = true;
            else if (steerInput < -0.05) state.input.right = true;

            // Giữ tốc độ mục tiêu
            if (truck.speed < driver.targetSpeed - 5) state.input.forward = true;
            else if (truck.speed > driver.targetSpeed + 5) state.input.brake = true;
        }

        // Mệt mỏi
        driver.fatigue += CONFIG.driverH.fatigueRate * Math.abs(truck.speed) * delta;
        if (driver.fatigue > CONFIG.driverH.maxFatigue * 0.8) {
            driver.skill *= 0.999; // Kỹ năng giảm
        }

        // Animation tay H
        animateDriverH();
    }
}

function getRoadInfoAt(z) {
    const path = state.world.roadPath;
    const index = Math.floor(Math.abs(z) / CONFIG.world.segmentLength);
    if (index >= 0 && index < path.length) {
        return path[index];
    }
    return null;
}

function animateDriverH() {
    const driver = driverHMesh;
    if (!driver || !driver.userData.leftUpperArm) return;

    const t = performance.now() * 0.002;
    const steer = state.truck.steeringAngle;

    // Tay trái (cầm vô lăng)
    driver.userData.leftUpperArm.rotation.z = 0.3 + steer * 0.5;
    driver.userData.leftLowerArm.rotation.z = 0.3 + steer * 0.3;

    // Tay phải
    driver.userData.rightUpperArm.rotation.z = -0.3 + steer * 0.5;
    driver.userData.rightLowerArm.rotation.z = -0.3 + steer * 0.3;

    // Đầu nhìn về phía trước
    driver.userData.head.rotation.y = -steer * 0.3;
    driver.userData.helmet.rotation.y = -steer * 0.3;
}

function updateDriverStatus() {
    const el = document.getElementById('driver-status');
    if (state.driverH.isDriving) {
        el.textContent = `H: Đang lái (${Math.round(state.driverH.skill * 100)}%)`;
        el.style.color = '#0f0';
    } else {
        el.textContent = 'H: Sẵn sàng';
        el.style.color = '#0ff';
    }
}

function updateCamera(delta) {
    const mode = state.input.cameraMode;
    const truck = state.truck;
    const cfg = CONFIG.camera;

    let targetPos, targetLookAt;

    if (mode === 0) { // Chase camera
        const offset = new THREE.Vector3(0, cfg.chaseHeight, cfg.chaseDistance);
        offset.applyEuler(truck.rotation);
        targetPos = truck.position.clone().add(offset);
        targetLookAt = truck.position.clone().add(new THREE.Vector3(0, 2, -10).applyEuler(truck.rotation));
    } else if (mode === 1) { // First person
        targetPos = truck.position.clone().add(cfg.firstPersonOffset.clone().applyEuler(truck.rotation));
        targetLookAt = targetPos.clone().add(new THREE.Vector3(0, 0, -1).applyEuler(truck.rotation));
    } else { // Top down
        targetPos = truck.position.clone().add(new THREE.Vector3(0, 50, 0));
        targetLookAt = truck.position.clone();
    }

    // Lerp
    camera.position.lerp(targetPos, cfg.chaseLerp);
    camera.lookAt(targetLookAt);
}

function updateChunks() {
    const truckZ = state.truck.position.z;
    const chunkZ = Math.floor(truckZ / CONFIG.world.chunkSize) * CONFIG.world.chunkSize;

    if (chunkZ !== state.world.currentChunk.y) {
        state.world.currentChunk.set(0, chunkZ);
        generateChunksAround(0, chunkZ);

        // Mở rộng đường nếu cần
        const lastRoadZ = state.world.roadPath[state.world.roadPath.length - 1]?.point.z || 0;
        if (truckZ - lastRoadZ > -1000) { // Đi đến gần cuối đường
            generateRoadPath(lastRoadZ, 2000);
            buildRoadMesh();
        }
    }
}

function updateParticles(delta) {
    // Dust particles
    if (state.world.dustParticles) {
        const geo = state.world.dustParticles.geometry;
        const positions = geo.getAttribute('position');
        const velocities = geo.getAttribute('velocity');
        const alphas = geo.getAttribute('alpha');

        for (let i = 0; i < positions.count; i++) {
            positions.setX(i, positions.getX(i) + velocities.getX(i) * delta * 60);
            positions.setY(i, positions.getY(i) + velocities.getY(i) * delta * 60);
            positions.setZ(i, positions.getZ(i) + velocities.getZ(i) * delta * 60);

            // Reset khi về mặt đất
            if (positions.getY(i) < 0) {
                positions.setY(i, 50);
                positions.setX(i, (Math.random() - 0.5) * 2000);
                positions.setZ(i, (Math.random() - 0.5) * 2000);
                alphas.setX(i, Math.random() * 0.3);
            }
        }
        positions.needsUpdate = true;
    }

    // Gas particles
    if (state.world.gasParticles) {
        const geo = state.world.gasParticles.geometry;
        const positions = geo.getAttribute('position');
        const time = state.world.gasParticles.userData.time += delta;

        for (let i = 0; i < positions.count; i++) {
            positions.setY(i, positions.getY(i) + 0.1 * delta * 60 + Math.sin(time * 2 + i) * 0.05);
            positions.setX(i, positions.getX(i) + Math.sin(time + i) * 0.02);
            positions.setZ(i, positions.getZ(i) + Math.cos(time + i) * 0.02);

            if (positions.getY(i) > 100) {
                positions.setY(i, 0);
                positions.setX(i, (Math.random() - 0.5) * 500);
                positions.setZ(i, (Math.random() - 0.5) * 500);
            }
        }
        positions.needsUpdate = true;
    }
}

// ============================================
// RENDER LOOP
// ============================================
function animate() {
    animationId = requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.1); // Cap delta

    updatePhysics(delta);
    updateUI();
    updateEffects();

    renderer.render(scene, camera);
}

function updateUI() {
    const truck = state.truck;

    // Tốc độ
    document.getElementById('speed-value').textContent = `${Math.round(Math.abs(truck.speed))} km/h`;

    // Khoảng cách
    const dist = Math.round(state.world.totalDistance);
    document.getElementById('distance-value').textContent = dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${dist} m`;

    // Nhiên liệu
    const fuelPct = (truck.fuel / CONFIG.truck.fuelCapacity * 100).toFixed(0);
    document.getElementById('fuel-value').textContent = `${fuelPct}%`;
    document.getElementById('fuel-fill').style.width = `${fuelPct}%`;
    document.getElementById('fuel-fill').style.background = fuelPct > 30 ? 'linear-gradient(90deg, #0ff, #0f0)' : 'linear-gradient(90deg, #ff6b00, #ff0040)';
    document.getElementById('fuel-value').className = 'hud-value' + (fuelPct < 15 ? ' danger' : fuelPct < 30 ? ' warning' : '');

    // Động cơ
    document.getElementById('engine-status').textContent = `Động cơ: ${truck.engineOn ? 'ON' : 'OFF'}`;
    document.getElementById('engine-status').style.color = truck.engineOn ? '#0f0' : '#f44';

    // Đèn pha
    state.truck.headlights.forEach(l => l.visible = truck.engineOn && (truck.speed > 0 || true));

    // Đèn phanh
    const braking = state.input.brake || truck.speed < -1;
    state.truck.brakeLights.forEach(l => l.visible = braking);
    state.truck.brakeLights.forEach(l => l.material.opacity = braking ? 1 : 0.1);

    // Xả khói
    state.truck.exhausts.forEach((exhaust, i) => {
        exhaust.scale.y = 1 + Math.abs(truck.speed) / CONFIG.truck.maxSpeed * 2;
        exhaust.material.emissiveIntensity = truck.engineOn ? Math.abs(truck.speed) / CONFIG.truck.maxSpeed * 0.5 : 0;
    });
}

function updateEffects() {
    // Chỉ báo sát thương
    const damageEl = document.getElementById('damage-indicator');
    if (state.truck.health < CONFIG.truck.maxHealth * 0.5) {
        damageEl.classList.add('active');
    } else {
        damageEl.classList.remove('active');
    }

    // Rung camera khi tốc độ cao
    if (Math.abs(state.truck.speed) > 80) {
        camera.position.y += Math.sin(performance.now() * 0.01) * 0.02;
        camera.position.x += Math.cos(performance.now() * 0.013) * 0.01;
    }
}

// ============================================
// KHỞI ĐỘNG
// ============================================
init().catch(console.error);