import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============================================
// CẤU HÌNH GAME
// ============================================
const CONFIG = {
    // Xe bán tải
    truck: {
        maxSpeed: 100,
        acceleration: 25,
        brakeForce: 50,
        turnSpeed: 1.2,
        turnSpeedAtMax: 0.35,
        mass: 8000,
        wheelBase: 4.5,
        wheelRadius: 0.6,
        fuelCapacity: 1000,
        fuelConsumption: 0.04,
        maxHealth: 1000,
        // Vị trí cốp xe (container)
        containerOffset: new THREE.Vector3(0, 2.8, -2.5),
        containerSize: new THREE.Vector3(2.6, 2.8, 8),
        cabinRoofPos: new THREE.Vector3(0, 3.3, 4.2),
        ladderPos: new THREE.Vector3(-1.5, 1.5, 2.8)
    },
    // Người chơi
    player: {
        height: 1.8,
        radius: 0.35,
        moveSpeed: 5.5,
        runSpeed: 9,
        jumpForce: 8,
        gravity: 22,
        maxHealth: 100,
        maxStamina: 100,
        staminaRegen: 15,
        staminaDrain: 25,
        interactionRange: 2.5,
        climbSpeed: 3,
        cameraOffset: new THREE.Vector3(0, 1.6, 0)
    },
    // Người lái H
    driverH: {
        skill: 0.85,
        fatigueRate: 0.0001,
        maxFatigue: 100,
        personalities: ['cautious', 'normal', 'aggressive']
    },
    // World procedural
    world: {
        chunkSize: 400,
        renderDistance: 2,
        roadWidth: 12,
        shoulderWidth: 4,
        segmentLength: 40,
        curveIntensity: 0.025,
        elevationChange: 0.006,
        biomeSize: 1500,
        lootDensity: 0.0008,
        enemyDensity: 0.0003,
        treeDensity: 0.0025,
        buildingDensity: 0.0006
    },
    // Camera
    camera: {
        fov: 75,
        near: 0.1,
        far: 3000,
        thirdPersonDist: 5,
        thirdPersonHeight: 2.5,
        lerp: 0.15,
        fovDriving: 85
    },
    // Loot tables
    loot: {
        common: [
            { id: 'scrap_metal', name: 'Kim loại rách', icon: '⚙', weight: 0.5, value: 10, maxStack: 50 },
            { id: 'cloth', name: 'Vải bạt', icon: '🧵', weight: 0.2, value: 5, maxStack: 50 },
            { id: 'plastic', name: 'Nhựa tái chế', icon: '♳', weight: 0.1, value: 3, maxStack: 50 },
            { id: 'water_dirty', name: 'Nước bẩn', icon: '💧', weight: 0.5, value: 8, maxStack: 20 },
            { id: 'food_can', name: 'Hộp ăn khô', icon: '🥫', weight: 0.4, value: 15, maxStack: 20 }
        ],
        uncommon: [
            { id: 'fuel_can', name: 'Bình xăng', icon: '⛽', weight: 2, value: 50, maxStack: 5 },
            { id: 'medkit', name: 'Hộp y tế', icon: '🩹', weight: 0.5, value: 80, maxStack: 10 },
            { id: 'ammo_box', name: 'Hộp đạn', icon: '📦', weight: 1, value: 60, maxStack: 10 },
            { id: 'battery', name: 'Pin', icon: '🔋', weight: 0.3, value: 40, maxStack: 20 },
            { id: 'electronics', name: 'Linh kiện điện', icon: '🔧', weight: 0.2, value: 100, maxStack: 20 }
        ],
        rare: [
            { id: 'engine_part', name: 'Phụ tùng động cơ', icon: '⚙', weight: 5, value: 500, maxStack: 3 },
            { id: 'weapon_pistol', name: 'Súng lục', icon: '🔫', weight: 1, value: 1000, maxStack: 1 },
            { id: 'armor_plate', name: 'Tấm giáp', icon: '🛡', weight: 3, value: 800, maxStack: 5 },
            { id: 'radio', name: 'Bộ đàm', icon: '📻', weight: 0.5, value: 1200, maxStack: 2 },
            { id: 'map_fragment', name: 'Mảnh bản đồ', icon: '🗺', weight: 0.1, value: 2000, maxStack: 10 }
        ],
        containers: [
            { type: 'crate', name: 'Hộp gỗ', icon: '📦', health: 20, lootTable: 'common', lootCount: [1, 3] },
            { type: 'military_crate', name: 'Hộp quân sự', icon: '🎒', health: 50, lootTable: 'uncommon', lootCount: [1, 2] },
            { type: 'safe', name: 'Két sắt', icon: '🔒', health: 100, lootTable: 'rare', lootCount: [1, 1] },
            { type: 'fuel_truck', name: 'Xe cộ xăng', icon: '⛽', health: 200, lootTable: 'fuel', lootCount: [10, 20] },
            { type: 'car_wreck', name: 'Xe hỏng', icon: '🚗', health: 30, lootTable: 'common', lootCount: [1, 2] }
        ]
    },
    // Enemies
    enemies: {
        types: [
            { id: 'walker', name: 'Kẻ lang thang', health: 50, damage: 10, speed: 2, range: 1.5, loot: 'common' },
            { id: 'runner', name: 'Kẻ săn mồi', health: 30, damage: 15, speed: 6, range: 2, loot: 'common' },
            { id: 'brute', name: 'Quái khổng lồ', health: 300, damage: 35, speed: 1.5, range: 3, loot: 'uncommon' },
            { id: 'bandit', name: 'Kẻ cướp', health: 100, damage: 20, speed: 4, range: 25, loot: 'uncommon', ranged: true }
        ]
    }
};

// ============================================
// TRẠNG THÁI GAME
// ============================================
const state = {
    // Player
    player: {
        position: new THREE.Vector3(0, 2.8, -2), // Trên cốp xe
        velocity: new THREE.Vector3(0, 0, 0),
        rotation: new THREE.Euler(0, 0, 0),
        onGround: true,
        onTruck: true,
        inVehicle: false, // true = đang lái
        seat: null, // 'driver' or 'passenger'
        health: 100,
        maxHealth: 100,
        stamina: 100,
        maxStamina: 100,
        isRunning: false,
        isClimbing: false,
        climbTarget: null
    },
    // Truck
    truck: {
        position: new THREE.Vector3(0, 0, 0),
        rotation: new THREE.Euler(0, 0, 0),
        velocity: new THREE.Vector3(0, 0, 0),
        speed: 0,
        gear: 1,
        fuel: 1000,
        health: 1000,
        maxHealth: 1000,
        engineOn: true,
        steeringAngle: 0,
        wheelRotation: 0,
        driver: 'player' // 'player' or 'H'
    },
    // Driver H
    driverH: {
        isDriving: false,
        fatigue: 0,
        targetSpeed: 50,
        position: new THREE.Vector3(0, 2.2, 3.8), // Trong cabin
        state: 'idle' // idle, driving, resting
    },
    // World
    world: {
        chunks: new Map(),
        currentChunk: new THREE.Vector2(0, 0),
        roadPath: [],
        roadSegments: [],
        totalDistance: 0,
        lootContainers: [],
        enemies: [],
        particles: { dust: null, gas: null }
    },
    // Input
    input: {
        move: new THREE.Vector2(0, 0),
        joystickActive: false,
        joystickId: null,
        jump: false,
        interact: false,
        attack: false,
        run: false,
        // Truck controls
        truckGas: false,
        truckBrake: false,
        truckSteer: 0,
        // UI
        inventoryOpen: false
    },
    // Camera
    camera: {
        mode: 'third', // 'third', 'first', 'truck'
        target: null,
        offset: new THREE.Vector3(0, 2.5, 5),
        shake: 0
    },
    // Game
    game: {
        isPaused: false,
        isLoading: true,
        startTime: 0,
        lastUpdate: 0,
        deltaTime: 0
    },
    // Inventory
    inventory: {
        backpack: [], // 20 slots
        backpackSize: 20,
        truckStorage: [], // 40 slots
        truckStorageSize: 40,
        selectedSlot: -1,
        activeTab: 'backpack'
    },
    // Interaction
    interaction: {
        target: null,
        promptVisible: false,
        promptText: '',
        promptIcon: ''
    },
    // Loot
    loot: {
        promptVisible: false,
        targetContainer: null
    }
};

// ============================================
// THREE.JS CORE
// ============================================
let scene, camera, renderer, clock;
let truckMesh, truckGroup;
let playerMesh, playerGroup;
let driverHMesh;
let roadGroup, environmentGroup;
let animationId;
let minimapCtx, minimapCanvas;

// Materials cache
const materials = {};

// ============================================
// KHỞI TẠO
// ============================================
async function init() {
    // Scene
    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0d0d1a, 50, 1200);
    scene.background = new THREE.Color(0x0d0d1a);

    // Camera
    camera = new THREE.PerspectiveCamera(
        CONFIG.camera.fov,
        window.innerWidth / window.innerHeight,
        CONFIG.camera.near,
        CONFIG.camera.far
    );

    // Renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    document.getElementById('game-container').appendChild(renderer.domElement);

    // Clock
    clock = new THREE.Clock();

    // Init systems
    createMaterials();
    setupLighting();
    createTruck();
    createPlayer();
    createDriverH();
    generateInitialWorld();
    createEnvironment();
    setupMinimap();
    setupInput();
    setupUI();
    setupResize();

    // Hide loading
    state.game.isLoading = false;
    document.getElementById('loading-screen').classList.add('hidden');

    // Start loop
    state.game.startTime = performance.now();
    state.game.lastUpdate = state.game.startTime;
    animate();
}

// ============================================
// MATERIALS
// ============================================
function createMaterials() {
    materials.body = new THREE.MeshStandardMaterial({ color: 0x0d1b2a, roughness: 0.6, metalness: 0.4 });
    materials.cabin = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.5, metalness: 0.5 });
    materials.accent = new THREE.MeshStandardMaterial({ color: 0x00ffff, roughness: 0.2, metalness: 0.8, emissive: 0x00ffff, emissiveIntensity: 0.3 });
    materials.wheel = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9, metalness: 0.1 });
    materials.rim = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.3, metalness: 0.7 });
    materials.glass = new THREE.MeshPhysicalMaterial({ color: 0x00ffff, roughness: 0.1, metalness: 0, transmission: 0.8, thickness: 0.01, transparent: true, opacity: 0.3, ior: 1.5 });
    materials.light = new THREE.MeshBasicMaterial({ color: 0xffffee });
    materials.brakeLight = new THREE.MeshBasicMaterial({ color: 0xff0040, transparent: true, opacity: 0.2 });
    materials.exhaust = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8, metalness: 0.2 });
    materials.chassis = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7, metalness: 0.3 });
    materials.road = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9, metalness: 0.1 });
    materials.shoulder = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 1, metalness: 0 });
    materials.line = new THREE.MeshStandardMaterial({ color: 0xffff00, roughness: 0.1, metalness: 0, emissive: 0xffff00, emissiveIntensity: 0.5 });
    materials.centerLine = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0 });
    materials.ground = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1, metalness: 0 });
    materials.skin = new THREE.MeshStandardMaterial({ color: 0xffdbac, roughness: 0.7, metalness: 0.1 });
    materials.cloth = new THREE.MeshStandardMaterial({ color: 0x1a1a2e, roughness: 0.6, metalness: 0.2 });
    materials.lootCommon = new THREE.MeshStandardMaterial({ color: 0x88aa88, roughness: 0.6, metalness: 0.2, emissive: 0x00ff44, emissiveIntensity: 0.2 });
    materials.lootUncommon = new THREE.MeshStandardMaterial({ color: 0x4488ff, roughness: 0.5, metalness: 0.3, emissive: 0x0044ff, emissiveIntensity: 0.3 });
    materials.lootRare = new THREE.MeshStandardMaterial({ color: 0xff44aa, roughness: 0.4, metalness: 0.4, emissive: 0xff00aa, emissiveIntensity: 0.4 });
    materials.enemy = new THREE.MeshStandardMaterial({ color: 0xaa2222, roughness: 0.7, metalness: 0.1 });
    materials.container = {
        crate: new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.8, metalness: 0.1 }),
        military: new THREE.MeshStandardMaterial({ color: 0x2a3a2a, roughness: 0.6, metalness: 0.3 }),
        safe: new THREE.MeshStandardMaterial({ color: 0x1a1a2a, roughness: 0.4, metalness: 0.6 }),
        fuel: new THREE.MeshStandardMaterial({ color: 0xaa4411, roughness: 0.5, metalness: 0.4, emissive: 0xff4400, emissiveIntensity: 0.1 }),
        car: new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7, metalness: 0.3 })
    };
}

// ============================================
// LIGHTING
// ============================================
function setupLighting() {
    const ambient = new THREE.AmbientLight(0x404060, 0.5);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffeecc, 1.2);
    sun.position.set(100, 200, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 400;
    sun.shadow.camera.left = -80;
    sun.shadow.camera.right = 80;
    sun.shadow.camera.top = 80;
    sun.shadow.camera.bottom = -80;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const hemi = new THREE.HemisphereLight(0x88ccff, 0x443322, 0.3);
    scene.add(hemi);

    // Point lights for atmosphere
    for (let i = 0; i < 4; i++) {
        const pl = new THREE.PointLight(0x00ffff, 0.5, 50);
        pl.position.set((Math.random()-0.5)*200, 10, (Math.random()-0.5)*200);
        scene.add(pl);
    }
}

// ============================================
// XE BÁN TẢI
// ============================================
function createTruck() {
    truckGroup = new THREE.Group();
    truckGroup.name = 'truck';

    const cfg = CONFIG.truck;

    // === CHASSIS ===
    const chassisGeo = new THREE.BoxGeometry(0.8, 0.4, 12);
    const chassis = new THREE.Mesh(chassisGeo, materials.chassis);
    chassis.position.set(0, 0.5, -1);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    truckGroup.add(chassis);

    // === CABIN ===
    // Body
    const cabinBodyGeo = new THREE.BoxGeometry(2.5, 2.2, 3);
    const cabinBody = new THREE.Mesh(cabinBodyGeo, materials.cabin);
    cabinBody.position.set(0, 1.8, 4);
    cabinBody.castShadow = true;
    truckGroup.add(cabinBody);

    // Front (slanted)
    const cabinFrontGeo = new THREE.BoxGeometry(2.5, 2.2, 1.5);
    const cabinFront = new THREE.Mesh(cabinFrontGeo, materials.cabin);
    cabinFront.position.set(0, 1.8, 5.5);
    cabinFront.rotation.x = -0.3;
    cabinFront.castShadow = true;
    truckGroup.add(cabinFront);

    // Roof
    const cabinRoofGeo = new THREE.BoxGeometry(2.6, 0.3, 3.5);
    const cabinRoof = new THREE.Mesh(cabinRoofGeo, materials.accent);
    cabinRoof.position.set(0, 3.0, 4.2);
    cabinRoof.castShadow = true;
    truckGroup.add(cabinRoof);

    // Windshield
    const wsGeo = new THREE.BoxGeometry(2.3, 1.5, 0.1);
    const windshield = new THREE.Mesh(wsGeo, materials.glass);
    windshield.position.set(0, 2.3, 5.7);
    windshield.rotation.x = -0.35;
    truckGroup.add(windshield);

    // Side windows
    const swGeo = new THREE.BoxGeometry(0.1, 1, 1.5);
    const leftWin = new THREE.Mesh(swGeo, materials.glass);
    leftWin.position.set(-1.3, 2.1, 4.2);
    truckGroup.add(leftWin);
    const rightWin = leftWin.clone();
    rightWin.position.x = 1.3;
    truckGroup.add(rightWin);

    // Rear window
    const rwGeo = new THREE.BoxGeometry(2.3, 1.2, 0.1);
    const rearWin = new THREE.Mesh(rwGeo, materials.glass);
    rearWin.position.set(0, 2.2, 2.8);
    truckGroup.add(rearWin);

    // Ladder (leo lên cabin/cốp)
    const ladderGeo = new THREE.BoxGeometry(0.4, 2.5, 0.1);
    const ladder = new THREE.Mesh(ladderGeo, materials.accent);
    ladder.position.set(-1.5, 1.5, 2.8);
    ladder.castShadow = true;
    ladder.userData = { isLadder: true };
    truckGroup.add(ladder);

    // Ladder rungs
    for (let i = 0; i < 5; i++) {
        const rungGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6);
        const rung = new THREE.Mesh(rungGeo, materials.accent);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(-1.5, 0.5 + i * 0.5, 2.9);
        truckGroup.add(rung);
    }

    // === CONTAINER (Cốp) ===
    const contGeo = new THREE.BoxGeometry(2.6, 2.8, 8);
    const container = new THREE.Mesh(contGeo, materials.body);
    container.position.set(0, 1.7, -2.5);
    container.castShadow = true;
    container.receiveShadow = true;
    container.userData = { isContainer: true };
    truckGroup.add(container);

    // Container ribs
    for (let i = 0; i < 4; i++) {
        const ribGeo = new THREE.BoxGeometry(2.7, 0.1, 0.1);
        const rib = new THREE.Mesh(ribGeo, materials.accent);
        rib.position.set(0, 1.7 + (i - 1.5) * 0.7, -2.5);
        rib.castShadow = true;
        truckGroup.add(rib);
    }

    // Container top railings (để người chơi đứng)
    const railGeo = new THREE.BoxGeometry(2.8, 0.1, 8.2);
    const topRail = new THREE.Mesh(railGeo, materials.accent);
    topRail.position.set(0, 3.2, -2.5);
    topRail.castShadow = true;
    truckGroup.add(topRail);

    const sideRailGeo = new THREE.BoxGeometry(0.1, 0.5, 8.2);
    const leftRail = new THREE.Mesh(sideRailGeo, materials.accent);
    leftRail.position.set(-1.4, 3.0, -2.5);
    truckGroup.add(leftRail);
    const rightRail = leftRail.clone();
    rightRail.position.x = 1.4;
    truckGroup.add(rightRail);

    // === WHEELS ===
    const wheelPositions = [
        { x: -1.3, z: 4.5, steering: true },
        { x: 1.3, z: 4.5, steering: true },
        { x: -1.3, z: 0.5, steering: false },
        { x: 1.3, z: 0.5, steering: false },
        { x: -1.3, z: -3.5, steering: false },
        { x: 1.3, z: -3.5, steering: false }
    ];

    const wheelGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.4, 16);
    const rimGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.42, 12);

    state.truck.wheels = [];
    wheelPositions.forEach((pos, i) => {
        const wg = new THREE.Group();
        const tire = new THREE.Mesh(wheelGeo, materials.wheel);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        tire.receiveShadow = true;
        wg.add(tire);

        const rim = new THREE.Mesh(rimGeo, materials.rim);
        rim.rotation.z = Math.PI / 2;
        rim.castShadow = true;
        wg.add(rim);

        // Brake disc
        const brakeGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.05, 12);
        const brake = new THREE.Mesh(brakeGeo, new THREE.MeshStandardMaterial({ color: 0x444, roughness: 0.5, metalness: 0.6 }));
        brake.rotation.z = Math.PI / 2;
        brake.position.x = pos.x > 0 ? 0.22 : -0.22;
        wg.add(brake);

        wg.position.set(pos.x, 0.6, pos.z);
        wg.userData = { index: i, isFront: i < 2, isSteering: pos.steering };
        truckGroup.add(wg);
        state.truck.wheels.push(wg);
    });

    // === LIGHTS ===
    // Headlights
    const hlGeo = new THREE.SphereGeometry(0.15, 16, 16);
    const leftHL = new THREE.Mesh(hlGeo, materials.light);
    leftHL.position.set(-1.0, 1.3, 6.2);
    truckGroup.add(leftHL);
    const rightHL = leftHL.clone();
    rightHL.position.x = 1.0;
    truckGroup.add(rightHL);

    const headlightL = new THREE.SpotLight(0xffffee, 800, 120, Math.PI/6, 0.3, 1);
    headlightL.position.set(-1.0, 1.3, 6.2);
    headlightL.target.position.set(-1.0, 0, 20);
    headlightL.castShadow = true;
    headlightL.shadow.mapSize.set(512, 512);
    truckGroup.add(headlightL);
    truckGroup.add(headlightL.target);

    const headlightR = headlightL.clone();
    headlightR.position.x = 1.0;
    headlightR.target.position.x = 1.0;
    truckGroup.add(headlightR);
    truckGroup.add(headlightR.target);

    state.truck.headlights = [headlightL, headlightR];

    // Brake lights
    const blGeo = new THREE.BoxGeometry(0.4, 0.15, 0.05);
    const leftBL = new THREE.Mesh(blGeo, materials.brakeLight);
    leftBL.position.set(-1.1, 1.5, -6.5);
    truckGroup.add(leftBL);
    const rightBL = leftBL.clone();
    rightBL.position.x = 1.1;
    truckGroup.add(rightBL);
    state.truck.brakeLights = [leftBL, rightBL];

    // Exhaust
    const exGeo = new THREE.CylinderGeometry(0.15, 0.1, 1.5, 8);
    const ex1 = new THREE.Mesh(exGeo, materials.exhaust);
    ex1.position.set(-1.0, 1.5, 5.8);
    ex1.rotation.x = -0.2;
    truckGroup.add(ex1);
    const ex2 = ex1.clone();
    ex2.position.x = 1.0;
    truckGroup.add(ex2);
    state.truck.exhausts = [ex1, ex2];

    // Seat positions
    state.truck.driverSeat = new THREE.Vector3(-0.7, 1.2, 3.8);
    state.truck.passengerSeat = new THREE.Vector3(0.7, 1.2, 3.8);

    truckGroup.position.set(0, 0, 0);
    scene.add(truckGroup);
    truckMesh = truckGroup;
}

// ============================================
// NGƯỜI CHƠI (PLAYER)
// ============================================
function createPlayer() {
    playerGroup = new THREE.Group();
    playerGroup.name = 'player';

    const matSkin = materials.skin;
    const matCloth = materials.cloth;
    const matAccent = materials.accent;

    // Head
    const headGeo = new THREE.SphereGeometry(0.2, 16, 16);
    const head = new THREE.Mesh(headGeo, matSkin);
    head.position.set(0, 0.85, 0);
    head.castShadow = true;
    playerGroup.add(head);

    // Helmet/Cap
    const hatGeo = new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI*2, 0, Math.PI/2);
    const hat = new THREE.Mesh(hatGeo, matAccent);
    hat.position.set(0, 0.88, 0);
    hat.rotation.x = -Math.PI/2;
    playerGroup.add(hat);

    // Goggles
    const gogGeo = new THREE.TorusGeometry(0.12, 0.02, 8, 16);
    const goggles = new THREE.Mesh(gogGeo, new THREE.MeshStandardMaterial({ color: 0x000, roughness: 0.2, metalness: 0.8 }));
    goggles.position.set(0, 0.85, 0.2);
    goggles.rotation.x = Math.PI/2;
    playerGroup.add(goggles);

    // Body
    const bodyGeo = new THREE.CapsuleGeometry(0.25, 0.5, 4, 8);
    const body = new THREE.Mesh(bodyGeo, matCloth);
    body.position.set(0, 0.35, 0);
    body.castShadow = true;
    playerGroup.add(body);

    // Backpack
    const bpGeo = new THREE.BoxGeometry(0.35, 0.45, 0.15);
    const backpack = new THREE.Mesh(bpGeo, new THREE.MeshStandardMaterial({ color: 0x2a2a3a, roughness: 0.6, metalness: 0.2 }));
    backpack.position.set(0, 0.35, -0.3);
    playerGroup.add(backpack);

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.07, 0.4, 4, 8);
    const leftArm = new THREE.Mesh(armGeo, matSkin);
    leftArm.position.set(-0.35, 0.4, 0);
    leftArm.rotation.z = 0.2;
    playerGroup.add(leftArm);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.35;
    rightArm.rotation.z = -0.2;
    playerGroup.add(rightArm);

    // Legs
    const legGeo = new THREE.CapsuleGeometry(0.09, 0.45, 4, 8);
    const leftLeg = new THREE.Mesh(legGeo, matCloth);
    leftLeg.position.set(-0.12, -0.4, 0);
    playerGroup.add(leftLeg);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.12;
    playerGroup.add(rightLeg);

    // Store refs for animation
    playerGroup.userData = { head, hat, goggles, body, backpack, leftArm, rightArm, leftLeg, rightLeg };

    // Initial position on truck container
    playerGroup.position.set(0, 3.5, -2);
    scene.add(playerGroup);
    playerMesh = playerGroup;

    // Collision capsule
    state.player.collider = {
        radius: CONFIG.player.radius,
        halfHeight: CONFIG.player.height / 2
    };
}

// ============================================
// DRIVER H
// ============================================
function createDriverH() {
    driverHMesh = new THREE.Group();
    driverHMesh.name = 'driverH';

    const matSkin = materials.skin;
    const matCloth = materials.cloth;
    const matAccent = materials.accent;

    // Head
    const headGeo = new THREE.SphereGeometry(0.22, 16, 16);
    const head = new THREE.Mesh(headGeo, matSkin);
    head.position.set(0, 0.45, 0);
    head.castShadow = true;
    driverHMesh.add(head);

    // Helmet
    const helmetGeo = new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI*2, 0, Math.PI/2);
    const helmet = new THREE.Mesh(helmetGeo, matAccent);
    helmet.position.set(0, 0.48, 0);
    helmet.rotation.x = -Math.PI/2;
    driverHMesh.add(helmet);

    // Visor
    const visorGeo = new THREE.BoxGeometry(0.3, 0.15, 0.05);
    const visor = new THREE.Mesh(visorGeo, new THREE.MeshPhysicalMaterial({ color: 0x000, roughness: 0.1, metalness: 0, transmission: 0.5, transparent: true, opacity: 0.5 }));
    visor.position.set(0, 0.4, 0.25);
    driverHMesh.add(visor);

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.15, 8);
    const neck = new THREE.Mesh(neckGeo, matSkin);
    neck.position.set(0, 0.25, 0);
    driverHMesh.add(neck);

    // Torso
    const torsoGeo = new THREE.BoxGeometry(0.5, 0.5, 0.25);
    const torso = new THREE.Mesh(torsoGeo, matCloth);
    torso.position.set(0, -0.1, 0);
    torso.castShadow = true;
    driverHMesh.add(torso);

    // Arms
    const uArmGeo = new THREE.CylinderGeometry(0.06, 0.05, 0.3, 8);
    const lArmGeo = new THREE.CylinderGeometry(0.05, 0.04, 0.25, 8);
    const leftUpper = new THREE.Mesh(uArmGeo, matSkin);
    leftUpper.position.set(-0.3, 0.1, 0.05);
    leftUpper.rotation.z = 0.3; leftUpper.rotation.x = -0.5;
    driverHMesh.add(leftUpper);
    const leftLower = new THREE.Mesh(lArmGeo, matSkin);
    leftLower.position.set(-0.45, -0.05, 0.15);
    leftLower.rotation.z = 0.3; leftLower.rotation.x = -0.2;
    driverHMesh.add(leftLower);

    const rightUpper = new THREE.Mesh(uArmGeo, matSkin);
    rightUpper.position.set(0.3, 0.1, 0.05);
    rightUpper.rotation.z = -0.3; rightUpper.rotation.x = -0.5;
    driverHMesh.add(rightUpper);
    const rightLower = new THREE.Mesh(lArmGeo, matSkin);
    rightLower.position.set(0.45, -0.05, 0.15);
    rightLower.rotation.z = -0.3; rightLower.rotation.x = -0.2;
    driverHMesh.add(rightLower);

    // Legs
    const legGeo = new THREE.CylinderGeometry(0.07, 0.05, 0.4, 8);
    const leftLeg = new THREE.Mesh(legGeo, matCloth);
    leftLeg.position.set(-0.12, -0.5, 0.1);
    driverHMesh.add(leftLeg);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.12;
    driverHMesh.add(rightLeg);

    // Position in cabin (passenger seat initially)
    driverHMesh.position.set(0.7, 2.2, 3.8);
    driverHMesh.rotation.y = Math.PI;
    driverHMesh.visible = false; // Hidden when player drives

    truckGroup.add(driverHMesh);

    driverHMesh.userData = { leftUpper, leftLower, rightUpper, rightLower, leftLeg, rightLeg, head, helmet, visor };
}

// ============================================
// WORLD PROCEDURAL
// ============================================
function generateInitialWorld() {
    roadGroup = new THREE.Group(); roadGroup.name = 'road'; scene.add(roadGroup);
    environmentGroup = new THREE.Group(); environmentGroup.name = 'env'; scene.add(environmentGroup);

    generateRoadPath(0, 8000);
    buildRoadMesh();
    generateChunksAround(0, 0);
}

function generateRoadPath(startZ, length) {
    const segments = Math.ceil(length / CONFIG.world.segmentLength);
    let lastPoint = new THREE.Vector3(0, 0, startZ);
    let lastDir = new THREE.Vector3(0, 0, -1);
    let accumulatedCurve = 0;

    for (let i = 0; i < segments; i++) {
        const curveVar = (Math.random() - 0.5) * CONFIG.world.curveIntensity * 2;
        accumulatedCurve += curveVar;
        accumulatedCurve = THREE.MathUtils.clamp(accumulatedCurve, -0.6, 0.6);

        const quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), accumulatedCurve * 0.1);
        lastDir.clone().applyQuaternion(quat).normalize();

        const newPoint = lastPoint.clone().addScaledVector(lastDir, CONFIG.world.segmentLength);
        const elevVar = (Math.random() - 0.5) * CONFIG.world.elevationChange * 2;
        newPoint.y += elevVar * CONFIG.world.segmentLength;
        newPoint.y = Math.max(-5, Math.min(50, newPoint.y));

        state.world.roadPath.push({
            point: newPoint.clone(),
            direction: lastDir.clone(),
            width: CONFIG.world.roadWidth,
            shoulderWidth: CONFIG.world.shoulderWidth,
            segmentIndex: i,
            biome: getBiomeAt(newPoint.z)
        });
        lastPoint = newPoint;
    }
}

function getBiomeAt(z) {
    const idx = Math.floor(Math.abs(z) / CONFIG.world.biomeSize) % 4;
    return ['wasteland', 'forest', 'ruined_city', 'industrial'][idx];
}

function buildRoadMesh() {
    while (roadGroup.children.length) {
        const c = roadGroup.children[0];
        roadGroup.remove(c);
        c.geometry?.dispose();
        if (Array.isArray(c.material)) c.material.forEach(m => m.dispose());
        else c.material?.dispose();
    }
    state.world.roadSegments = [];

    const path = state.world.roadPath;
    const halfRoad = CONFIG.world.roadWidth / 2;
    const halfTotal = halfRoad + CONFIG.world.shoulderWidth;

    for (let i = 0; i < path.length - 1; i++) {
        const curr = path[i], next = path[i+1];
        const forward = new THREE.Vector3().subVectors(next.point, curr.point).normalize();
        const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0), forward).normalize();

        const currLeft = curr.point.clone().addScaledVector(right, -halfTotal);
        const currRight = curr.point.clone().addScaledVector(right, halfTotal);
        const currRoadL = curr.point.clone().addScaledVector(right, -halfRoad);
        const currRoadR = curr.point.clone().addScaledVector(right, halfRoad);
        const nextLeft = next.point.clone().addScaledVector(right, -halfTotal);
        const nextRight = next.point.clone().addScaledVector(right, halfTotal);
        const nextRoadL = next.point.clone().addScaledVector(right, -halfRoad);
        const nextRoadR = next.point.clone().addScaledVector(right, halfRoad);

        const geo = new THREE.BufferGeometry();
        const verts = new Float32Array([
            currRoadL.x, currRoadL.y, currRoadL.z, currRoadR.x, currRoadR.y, currRoadR.z,
            nextRoadL.x, nextRoadL.y, nextRoadL.z, nextRoadR.x, nextRoadR.y, nextRoadR.z,
            currLeft.x, currLeft.y, currLeft.z, currRoadL.x, currRoadL.y, currRoadL.z,
            nextLeft.x, nextLeft.y, nextLeft.z, nextRoadL.x, nextRoadL.y, nextRoadL.z,
            currRoadR.x, currRoadR.y, currRoadR.z, currRight.x, currRight.y, currRight.z,
            nextRoadR.x, nextRoadR.y, nextRoadR.z, nextRight.x, nextRight.y, nextRight.z
        ]);
        geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        geo.computeVertexNormals();

        const mat = getRoadMaterial(curr.biome);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.receiveShadow = true;
        mesh.userData = { segmentIndex: i, biome: curr.biome };
        roadGroup.add(mesh);
        state.world.roadSegments.push(mesh);

        // Road markings
        if (i % 8 === 0) createMarkings(curr, next, right);
    }
}

function getRoadMaterial(biome) {
    switch(biome) {
        case 'forest': return new THREE.MeshStandardMaterial({ color: 0x1a2a1a, roughness: 0.9, metalness: 0.1 });
        case 'ruined_city': return new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8, metalness: 0.2 });
        case 'industrial': return new THREE.MeshStandardMaterial({ color: 0x2a1a1a, roughness: 0.8, metalness: 0.3 });
        default: return materials.road;
    }
}

function createMarkings(curr, next, right) {
    const halfRoad = CONFIG.world.roadWidth / 2;
    const up = new THREE.Vector3(0, 0.05, 0);
    const forward = new THREE.Vector3().subVectors(next.point, curr.point).normalize();
    const len = curr.point.distanceTo(next.point);

    // Center dashed
    const cenGeo = new THREE.BoxGeometry(0.15, 0.05, 3);
    const cenMesh = new THREE.Mesh(cenGeo, materials.centerLine);
    const mid = new THREE.Vector3().addVectors(curr.point, next.point).multiplyScalar(0.5).add(up);
    cenMesh.position.copy(mid);
    cenMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1), forward);
    cenMesh.rotation.y += Math.PI/2;
    roadGroup.add(cenMesh);

    // Side lines
    const sideGeo = new THREE.BoxGeometry(0.1, 0.05, len);
    const leftLine = new THREE.Mesh(sideGeo, materials.line);
    leftLine.position.copy(curr.point).addScaledVector(right, -halfRoad+0.2).add(up);
    leftLine.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1), forward);
    leftLine.rotation.y += Math.PI/2;
    roadGroup.add(leftLine);
    const rightLine = leftLine.clone();
    rightLine.position.copy(curr.point).addScaledVector(right, halfRoad-0.2).add(up);
    roadGroup.add(rightLine);
}

function generateChunksAround(cx, cz) {
    const chunkSize = CONFIG.world.chunkSize;
    const dist = CONFIG.world.renderDistance;

    for (let x = -dist; x <= dist; x++) {
        for (let z = -dist; z <= dist; z++) {
            const chunkX = Math.floor((cx + x*chunkSize)/chunkSize)*chunkSize;
            const chunkZ = Math.floor((cz + z*chunkSize)/chunkSize)*chunkSize;
            const key = `${chunkX},${chunkZ}`;
            if (!state.world.chunks.has(key)) generateChunk(chunkX, chunkZ);
        }
    }

    // Cleanup far chunks
    const truckZ = state.truck.position.z;
    state.world.chunks.forEach((chunk, key) => {
        const [ckx, ckz] = key.split(',').map(Number);
        if (Math.abs(ckz - truckZ) > (dist+1)*chunkSize) removeChunk(key);
    });
}

function generateChunk(chunkX, chunkZ) {
    const key = `${chunkX},${chunkZ}`;
    const biome = getBiomeAt(chunkZ);
    const densities = getBiomeDensities(biome);
    const area = CONFIG.world.chunkSize * CONFIG.world.chunkSize;

    const chunk = { x: chunkX, z: chunkZ, biome, objects: [], containers: [], enemies: [], trees: [], buildings: [] };

    // Trees
    const treeCount = Math.floor(area * densities.trees);
    for (let i=0; i<treeCount; i++) {
        const x = chunkX + (Math.random()-0.5)*CONFIG.world.chunkSize;
        const z = chunkZ + (Math.random()-0.5)*CONFIG.world.chunkSize;
        if (getDistanceToRoad(x,z) > CONFIG.world.roadWidth/2 + 5) {
            const t = createTree(biome);
            t.position.set(x, 0, z);
            t.rotation.y = Math.random()*Math.PI*2;
            environmentGroup.add(t);
            chunk.trees.push(t);
        }
    }

    // Loot containers
    const containerCount = Math.floor(area * densities.containers);
    for (let i=0; i<containerCount; i++) {
        const x = chunkX + (Math.random()-0.5)*CONFIG.world.chunkSize;
        const z = chunkZ + (Math.random()-0.5)*CONFIG.world.chunkSize;
        if (getDistanceToRoad(x,z) > CONFIG.world.roadWidth/2 + 3) {
            const c = createLootContainer(biome);
            c.position.set(x, 0, z);
            c.rotation.y = Math.random()*Math.PI*2;
            environmentGroup.add(c);
            chunk.containers.push(c);
            state.world.lootContainers.push(c);
        }
    }

    // Enemies
    const enemyCount = Math.floor(area * densities.enemies);
    for (let i=0; i<enemyCount; i++) {
        const x = chunkX + (Math.random()-0.5)*CONFIG.world.chunkSize;
        const z = chunkZ + (Math.random()-0.5)*CONFIG.world.chunkSize;
        if (getDistanceToRoad(x,z) > CONFIG.world.roadWidth/2 + 10) {
            const e = createEnemy(biome);
            e.position.set(x, 1, z);
            environmentGroup.add(e);
            chunk.enemies.push(e);
            state.world.enemies.push(e);
        }
    }

    // Buildings
    if (biome === 'ruined_city' || biome === 'industrial') {
        const bCount = Math.floor(area * densities.buildings);
        for (let i=0; i<bCount; i++) {
            const x = chunkX + (Math.random()-0.5)*CONFIG.world.chunkSize;
            const z = chunkZ + (Math.random()-0.5)*CONFIG.world.chunkSize;
            if (getDistanceToRoad(x,z) > CONFIG.world.roadWidth/2 + 20) {
                const b = createBuilding(biome);
                b.position.set(x, 0, z);
                b.rotation.y = Math.random()*Math.PI*2;
                environmentGroup.add(b);
                chunk.buildings.push(b);
            }
        }
    }

    state.world.chunks.set(key, chunk);
}

function getBiomeDensities(biome) {
    const base = { trees: CONFIG.world.treeDensity, containers: CONFIG.world.lootDensity, enemies: CONFIG.world.enemyDensity, buildings: CONFIG.world.buildingDensity };
    switch(biome) {
        case 'forest': return { ...base, trees: base.trees*5, containers: base.containers*0.5 };
        case 'ruined_city': return { ...base, trees: base.trees*0.2, containers: base.containers*3, enemies: base.enemies*2, buildings: base.buildings*10 };
        case 'industrial': return { ...base, trees: base.trees*0.1, containers: base.containers*4, enemies: base.enemies*1.5, buildings: base.buildings*5 };
        default: return base;
    }
}

function getDistanceToRoad(x, z) {
    let min = Infinity;
    const p = new THREE.Vector3(x, 0, z);
    for (let i=0; i<state.world.roadPath.length-1; i++) {
        const d = distancePointToSegment(p, state.world.roadPath[i].point, state.world.roadPath[i+1].point);
        min = Math.min(min, d);
    }
    return min;
}

function distancePointToSegment(point, s, e) {
    const line = new THREE.Vector3().subVectors(e, s);
    const lenSq = line.lengthSq();
    if (lenSq === 0) return point.distanceTo(s);
    const t = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(point, s).dot(line) / lenSq));
    const proj = new THREE.Vector3().addVectors(s, line.multiplyScalar(t));
    return point.distanceTo(proj);
}

function removeChunk(key) {
    const chunk = state.world.chunks.get(key);
    if (!chunk) return;
    [...chunk.trees, ...chunk.containers, ...chunk.enemies, ...chunk.buildings, ...chunk.objects].forEach(obj => {
        environmentGroup.remove(obj);
        obj.traverse(c => { c.geometry?.dispose(); if (Array.isArray(c.material)) c.material.forEach(m=>m.dispose()); else c.material?.dispose(); });
    });
    chunk.containers.forEach(c => state.world.lootContainers = state.world.lootContainers.filter(x=>x!==c));
    chunk.enemies.forEach(e => state.world.enemies = state.world.enemies.filter(x=>x!==e));
    state.world.chunks.delete(key);
}

// ============================================
// ENVIRONMENT OBJECTS
// ============================================
function createTree(biome) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2314, roughness: 0.9, metalness: 0.1 });
    let leafColor = 0x1a3d1a;
    if (biome==='forest') leafColor = 0x0d2818;
    else if (biome==='ruined_city') leafColor = 0x1a1a1a;
    else if (biome==='industrial') leafColor = 0x1a1a2a;
    const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.8, metalness: 0.1 });

    const h = 5 + Math.random()*10;
    const th = h * 0.4;
    const tr = 0.3 + Math.random()*0.3;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(tr*0.5, tr, th, 8), trunkMat);
    trunk.position.y = th/2; trunk.castShadow = true; trunk.receiveShadow = true;
    g.add(trunk);

    const layers = 3 + Math.floor(Math.random()*3);
    for (let i=0; i<layers; i++) {
        const lh = (h-th)/layers;
        const r = tr * (2-i*0.3) * (0.8+Math.random()*0.4);
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(r, lh, 8), leafMat);
        leaf.position.y = th + lh/2 + i*lh;
        leaf.castShadow = true; leaf.receiveShadow = true;
        g.add(leaf);
    }
    return g;
}

function createLootContainer(biome) {
    const types = ['crate', 'military_crate', 'safe', 'fuel_truck', 'car_wreck'];
    // Weight by biome
    let weights = [0.5, 0.2, 0.05, 0.15, 0.1];
    if (biome==='ruined_city') weights = [0.3, 0.3, 0.1, 0.1, 0.2];
    if (biome==='industrial') weights = [0.2, 0.2, 0.05, 0.3, 0.25];

    const rand = Math.random();
    let sum = 0, type = 'crate';
    for (let i=0; i<weights.length; i++) { sum += weights[i]; if (rand < sum) { type = types[i]; break; } }

    const data = CONFIG.loot.containers.find(c => c.type === type);
    const g = new THREE.Group();
    g.userData = { isContainer: true, containerType: type, health: data.health, maxHealth: data.health, looted: false, lootTable: data.lootTable, lootCount: data.lootCount };

    const mat = materials.container[type] || materials.container.crate;

    switch(type) {
        case 'crate': {
            const geo = new THREE.BoxGeometry(1, 1, 1);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 0.5; mesh.castShadow = true;
            g.add(mesh);
            // Metal bands
            for (let i=0; i<4; i++) {
                const band = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 1.05), materials.accent);
                band.position.y = 0.2 + i*0.2;
                g.add(band);
            }
            break;
        }
        case 'military_crate': {
            const geo = new THREE.BoxGeometry(1.2, 0.8, 1.2);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 0.4; mesh.castShadow = true;
            g.add(mesh);
            // Lid
            const lid = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 1.25), materials.accent);
            lid.position.y = 0.85; lid.userData = { isLid: true };
            g.add(lid);
            break;
        }
        case 'safe': {
            const geo = new THREE.BoxGeometry(0.8, 1.2, 0.8);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = 0.6; mesh.castShadow = true;
            g.add(mesh);
            // Door
            const door = new THREE.Mesh(new THREE.BoxGeometry(0.81, 1.1, 0.1), materials.accent);
            door.position.set(0, 0.6, 0.45); door.userData = { isDoor: true };
            g.add(door);
            // Dial
            const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16), materials.accent);
            dial.position.set(0, 0.2, 0.5); dial.rotation.x = Math.PI/2;
            g.add(dial);
            break;
        }
        case 'fuel_truck': {
            // Tanker trailer
            const tankGeo = new THREE.CylinderGeometry(1.2, 1.2, 6, 12);
            const tank = new THREE.Mesh(tankGeo, mat);
            tank.rotation.z = Math.PI/2; tank.position.y = 1.8; tank.castShadow = true;
            g.add(tank);
            // Hazard sign
            const sign = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
            sign.position.set(0, 1.8, 3.1);
            g.add(sign);
            break;
        }
        case 'car_wreck': {
            const bodyGeo = new THREE.BoxGeometry(1.8, 0.8, 3.5);
            const body = new THREE.Mesh(bodyGeo, mat);
            body.position.y = 0.6; body.castShadow = true;
            g.add(body);
            // Wheels (flat)
            for (let wx of [-1,1]) for (let wz of [-1.2,1.2]) {
                const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.2, 8), materials.wheel);
                w.rotation.z = Math.PI/2; w.position.set(wx*0.9, 0.35, wz*1.5);
                g.add(w);
            }
            break;
        }
    }

    // Glow effect
    const glowGeo = new THREE.SphereGeometry(1.5, 16, 16);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.05, depthWrite: false });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.y = 1;
    g.add(glow);
    g.userData.glow = glow;

    return g;
}

function createEnemy(biome) {
    const types = CONFIG.enemies.types;
    // Weight by biome
    let weights = [0.5, 0.2, 0.1, 0.2];
    if (biome==='ruined_city') weights = [0.3, 0.2, 0.1, 0.4];
    if (biome==='industrial') weights = [0.2, 0.3, 0.2, 0.3];

    const rand = Math.random();
    let sum = 0, type = types[0];
    for (let i=0; i<weights.length; i++) { sum += weights[i]; if (rand < sum) { type = types[i]; break; } }

    const g = new THREE.Group();
    g.userData = { ...type, maxHealth: type.health, health: type.health, lastAttack: 0, state: 'wander', target: null };

    const mat = materials.enemy.clone();
    mat.color.setHSL(0, 0.5, 0.3 + Math.random()*0.2);

    // Body
    const bodyGeo = new THREE.CapsuleGeometry(0.35, 0.7, 4, 8);
    const body = new THREE.Mesh(bodyGeo, mat);
    body.position.y = 1.05; body.castShadow = true;
    g.add(body);

    // Head
    const headGeo = new THREE.SphereGeometry(0.2, 16, 16);
    const head = new THREE.Mesh(headGeo, mat);
    head.position.y = 1.65; head.castShadow = true;
    g.add(head);

    // Arms
    const armGeo = new THREE.CapsuleGeometry(0.08, 0.5, 4, 8);
    const leftArm = new THREE.Mesh(armGeo, mat);
    leftArm.position.set(-0.45, 1.1, 0); leftArm.rotation.z = 0.3;
    g.add(leftArm);
    const rightArm = leftArm.clone();
    rightArm.position.x = 0.45; rightArm.rotation.z = -0.3;
    g.add(rightArm);

    // Legs
    const legGeo = new THREE.CapsuleGeometry(0.1, 0.6, 4, 8);
    const leftLeg = new THREE.Mesh(legGeo, mat);
    leftLeg.position.set(-0.15, 0.4, 0);
    g.add(leftLeg);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.15;
    g.add(rightLeg);

    // Ranged weapon for bandits
    if (type.ranged) {
        const gunGeo = new THREE.BoxGeometry(0.1, 0.1, 0.6);
        const gun = new THREE.Mesh(gunGeo, new THREE.MeshStandardMaterial({ color: 0x222, roughness: 0.5, metalness: 0.7 }));
        gun.position.set(0.3, 1.2, 0.3);
        rightArm.add(gun);
        g.userData.gun = gun;
    }

    g.userData.meshRefs = { body, head, leftArm, rightArm, leftLeg, rightLeg };
    return g;
}

function createBuilding(biome) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: biome==='industrial'?0x2a2a3a:0x1a1a1a, roughness: 0.7, metalness: 0.4 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0x111 });
    const brokenWinMat = new THREE.MeshBasicMaterial({ color: 0x331111 });

    const w = 10+Math.random()*20, d = 10+Math.random()*20, h = 10+Math.random()*30;
    const floors = Math.floor(h/4);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    body.position.y = h/2; body.castShadow = true; body.receiveShadow = true;
    g.add(body);

    const winGeo = new THREE.PlaneGeometry(1.5, 2);
    for (let f=0; f<floors; f++) {
        const y = f*4+2;
        for (let side=0; side<4; side++) {
            const count = Math.floor((side%2===0?w:d)/3);
            for (let i=0; i<count; i++) if (Math.random()>0.3) {
                const win = new THREE.Mesh(winGeo, Math.random()>0.6?winMat:brokenWinMat);
                const off = (i-count/2+0.5)*3;
                if (side===0) win.position.set(off, y, d/2+0.01);
                else if (side===1) { win.position.set(w/2+0.01, y, -off); win.rotation.y=-Math.PI/2; }
                else if (side===2) { win.position.set(-off, y, -d/2-0.01); win.rotation.y=Math.PI; }
                else { win.position.set(-w/2-0.01, y, off); win.rotation.y=Math.PI/2; }
                g.add(win);
            }
        }
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w+1, 0.5, d+1), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8, metalness: 0.2 }));
    roof.position.y = h+0.25; roof.castShadow = true;
    g.add(roof);

    return g;
}

function createEnvironment() {
    // Dust particles
    const dustCount = 1500;
    const dustGeo = new THREE.BufferGeometry();
    const dPos = new Float32Array(dustCount*3), dSize = new Float32Array(dustCount), dAlpha = new Float32Array(dustCount), dVel = new Float32Array(dustCount*3);
    for (let i=0; i<dustCount; i++) {
        dPos[i*3] = (Math.random()-0.5)*2000; dPos[i*3+1] = Math.random()*50; dPos[i*3+2] = (Math.random()-0.5)*2000;
        dSize[i] = 0.1+Math.random()*0.5; dAlpha[i] = Math.random()*0.3;
        dVel[i*3] = (Math.random()-0.5)*0.5; dVel[i*3+1] = -0.01-Math.random()*0.05; dVel[i*3+2] = (Math.random()-0.5)*0.5;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos,3));
    dustGeo.setAttribute('size', new THREE.BufferAttribute(dSize,1));
    dustGeo.setAttribute('alpha', new THREE.BufferAttribute(dAlpha,1));
    dustGeo.setAttribute('velocity', new THREE.BufferAttribute(dVel,3));
    const dustMat = new THREE.PointsMaterial({ color: 0x887766, size: 1, transparent: true, opacity: 0.4, vertexColors: false, sizeAttenuation: true, depthWrite: false });
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.userData = { type: 'dust' };
    environmentGroup.add(dust);
    state.world.particles.dust = dust;

    // Gas particles
    const gasCount = 300;
    const gasGeo = new THREE.BufferGeometry();
    const gPos = new Float32Array(gasCount*3), gSize = new Float32Array(gasCount), gCol = new Float32Array(gasCount*3);
    for (let i=0; i<gasCount; i++) {
        gPos[i*3] = (Math.random()-0.5)*500; gPos[i*3+1] = Math.random()*100; gPos[i*3+2] = (Math.random()-0.5)*500;
        gSize[i] = 0.5+Math.random()*2;
        const hue = 0.3+Math.random()*0.1;
        const c = new THREE.Color().setHSL(hue, 0.5, 0.3+Math.random()*0.3);
        gCol[i*3]=c.r; gCol[i*3+1]=c.g; gCol[i*3+2]=c.b;
    }
    gasGeo.setAttribute('position', new THREE.BufferAttribute(gPos,3));
    gasGeo.setAttribute('size', new THREE.BufferAttribute(gSize,1));
    gasGeo.setAttribute('color', new THREE.BufferAttribute(gCol,3));
    const gasMat = new THREE.PointsMaterial({ size: 1, transparent: true, opacity: 0.3, vertexColors: true, sizeAttenuation: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const gas = new THREE.Points(gasGeo, gasMat);
    gas.userData = { type: 'gas', time: 0 };
    environmentGroup.add(gas);
    state.world.particles.gas = gas;

    // Ground plane
    const gndGeo = new THREE.PlaneGeometry(10000, 10000, 50, 50);
    const posAttr = gndGeo.getAttribute('position');
    for (let i=0; i<posAttr.count; i++) {
        const x = posAttr.getX(i), y = posAttr.getY(i);
        posAttr.setZ(i, Math.sin(x*0.01)*Math.cos(y*0.01)*2 + Math.sin(x*0.05)*Math.cos(y*0.05)*0.5);
    }
    gndGeo.computeVertexNormals();
    const ground = new THREE.Mesh(gndGeo, materials.ground);
    ground.rotation.x = -Math.PI/2; ground.position.y = -2; ground.receiveShadow = true;
    environmentGroup.add(ground);
}

// ============================================
// MINIMAP
// ============================================
function setupMinimap() {
    minimapCanvas = document.getElementById('minimap-canvas');
    minimapCtx = minimapCanvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    minimapCanvas.width = 140 * dpr;
    minimapCanvas.height = 140 * dpr;
    minimapCtx.scale(dpr, dpr);
}

function updateMinimap() {
    const ctx = minimapCtx;
    const size = 140;
    const center = size / 2;
    const scale = 0.05; // 1 unit = 0.05px

    ctx.clearRect(0, 0, size, size);

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, size, size);

    // Road path (last 200 segments)
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const path = state.world.roadPath;
    const truckZ = state.truck.position.z;
    for (let i = Math.max(0, path.length - 200); i < path.length - 1; i++) {
        const p = path[i].point;
        const x = center + p.x * scale;
        const y = center - (p.z - truckZ) * scale;
        if (i === Math.max(0, path.length - 200)) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Road edges
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    for (let i = Math.max(0, path.length - 200); i < path.length - 1; i++) {
        const curr = path[i], next = path[i+1];
        const forward = new THREE.Vector3().subVectors(next.point, curr.point).normalize();
        const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0), forward).normalize();
        const half = CONFIG.world.roadWidth/2 * scale;

        ctx.beginPath();
        for (const p of [curr, next]) {
            const x = center + (p.point.x + right.x * half) * scale;
            const y = center - (p.point.z - truckZ + right.z * half) * scale;
            if (p === curr) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.beginPath();
        for (const p of [curr, next]) {
            const x = center + (p.point.x - right.x * half) * scale;
            const y = center - (p.point.z - truckZ - right.z * half) * scale;
            if (p === curr) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    // Containers
    ctx.fillStyle = '#00ffff';
    state.world.lootContainers.forEach(c => {
        if (!c.userData.looted) {
            const x = center + c.position.x * scale;
            const y = center - (c.position.z - truckZ) * scale;
            if (x>0 && x<size && y>0 && y<size) {
                ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI*2); ctx.fill();
            }
        }
    });

    // Enemies
    ctx.fillStyle = '#ff3366';
    state.world.enemies.forEach(e => {
        const x = center + e.position.x * scale;
        const y = center - (e.position.z - truckZ) * scale;
        if (x>0 && x<size && y>0 && y<size) {
            ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI*2); ctx.fill();
        }
    });

    // Truck
    ctx.fillStyle = '#00ffff';
    const tx = center + state.truck.position.x * scale;
    const ty = center - (state.truck.position.z - truckZ) * scale;
    ctx.beginPath(); ctx.arc(tx, ty, 5, 0, Math.PI*2); ctx.fill();
    // Truck direction
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    const dir = new THREE.Vector3(0,0,-1).applyEuler(state.truck.rotation);
    ctx.lineTo(tx + dir.x * 8, ty - dir.z * 8);
    ctx.stroke();

    // Player
    if (!state.player.inVehicle) {
        ctx.fillStyle = '#ffaa00';
        const px = center + state.player.position.x * scale;
        const py = center - (state.player.position.z - truckZ) * scale;
        ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI*2); ctx.fill();
    }
}

// ============================================
// INPUT SYSTEM
// ============================================
function setupInput() {
    // Touch joystick
    const joystickZone = document.getElementById('joystick-zone');
    const stick = document.getElementById('joystick-stick');
    const baseRect = joystickZone.getBoundingClientRect();
    const baseRadius = baseRect.width / 2;
    const stickRadius = stick.offsetWidth / 2;
    const maxDist = baseRadius - stickRadius;

    function handleTouchStart(e) {
        if (state.game.isPaused) return;
        for (const touch of e.changedTouches) {
            const rect = joystickZone.getBoundingClientRect();
            const x = touch.clientX - rect.left - baseRadius;
            const y = touch.clientY - rect.top - baseRadius;
            if (x*x + y*y <= baseRadius*baseRadius && !state.input.joystickActive) {
                state.input.joystickActive = true;
                state.input.joystickId = touch.identifier;
                updateJoystick(x, y);
                e.preventDefault();
            }
        }
    }

    function handleTouchMove(e) {
        if (!state.input.joystickActive) return;
        for (const touch of e.changedTouches) {
            if (touch.identifier === state.input.joystickId) {
                const rect = joystickZone.getBoundingClientRect();
                const x = touch.clientX - rect.left - baseRadius;
                const y = touch.clientY - rect.top - baseRadius;
                updateJoystick(x, y);
                e.preventDefault();
            }
        }
    }

    function handleTouchEnd(e) {
        for (const touch of e.changedTouches) {
            if (touch.identifier === state.input.joystickId) {
                state.input.joystickActive = false;
                state.input.joystickId = null;
                state.input.move.set(0, 0);
                stick.style.transform = 'translate(0, 0)';
            }
        }
    }

    function updateJoystick(x, y) {
        const dist = Math.sqrt(x*x + y*y);
        if (dist > maxDist) {
            x = (x/dist) * maxDist;
            y = (y/dist) * maxDist;
        }
        stick.style.transform = `translate(${x}px, ${y}px)`;
        state.input.move.set(
            THREE.MathUtils.clamp(x / maxDist, -1, 1),
            THREE.MathUtils.clamp(-y / maxDist, -1, 1)
        );
    }

    joystickZone.addEventListener('touchstart', handleTouchStart, { passive: false });
    joystickZone.addEventListener('touchmove', handleTouchMove, { passive: false });
    joystickZone.addEventListener('touchend', handleTouchEnd);
    joystickZone.addEventListener('touchcancel', handleTouchEnd);

    // Action buttons
    const btnInteract = document.getElementById('btn-interact');
    const btnJump = document.getElementById('btn-jump');
    const btnInventory = document.getElementById('btn-inventory');
    const btnAttack = document.getElementById('btn-attack');
    const btnBrake = document.getElementById('btn-brake');
    const btnGas = document.getElementById('btn-gas');
    const btnSteerLeft = document.getElementById('btn-steer-left');
    const btnSteerRight = document.getElementById('btn-steer-right');
    const btnExitTruck = document.getElementById('btn-exit-truck');

    function addTouchBtn(btn, downFn, upFn) {
        btn.addEventListener('touchstart', e => { e.preventDefault(); downFn(); btn.classList.add('active'); }, { passive: false });
        btn.addEventListener('touchend', e => { e.preventDefault(); upFn(); btn.classList.remove('active'); });
        btn.addEventListener('touchcancel', e => { upFn(); btn.classList.remove('active'); });
        // Mouse support for testing
        btn.addEventListener('mousedown', e => { e.preventDefault(); downFn(); btn.classList.add('active'); });
        btn.addEventListener('mouseup', e => { upFn(); btn.classList.remove('active'); });
        btn.addEventListener('mouseleave', e => { upFn(); btn.classList.remove('active'); });
    }

    addTouchBtn(btnInteract, () => state.input.interact = true, () => state.input.interact = false);
    addTouchBtn(btnJump, () => state.input.jump = true, () => state.input.jump = false);
    addTouchBtn(btnAttack, () => state.input.attack = true, () => state.input.attack = false);
    btnInventory.addEventListener('click', toggleInventory);

    // Truck controls
    addTouchBtn(btnGas, () => state.input.truckGas = true, () => state.input.truckGas = false);
    addTouchBtn(btnBrake, () => state.input.truckBrake = true, () => state.input.truckBrake = false);
    addTouchBtn(btnSteerLeft, () => state.input.truckSteer = -1, () => state.input.truckSteer = 0);
    addTouchBtn(btnSteerRight, () => state.input.truckSteer = 1, () => state.input.truckSteer = 0);
    btnExitTruck.addEventListener('click', exitTruck);

    // Keyboard fallback
    window.addEventListener('keydown', e => {
        if (state.game.isPaused) return;
        switch(e.code) {
            case 'KeyW': state.input.move.y = 1; break;
            case 'KeyS': state.input.move.y = -1; break;
            case 'KeyA': state.input.move.x = -1; break;
            case 'KeyD': state.input.move.x = 1; break;
            case 'ShiftLeft': state.input.run = true; break;
            case 'Space': state.input.jump = true; break;
            case 'KeyE': state.input.interact = true; break;
            case 'KeyF': state.input.attack = true; break;
            case 'Tab': e.preventDefault(); toggleInventory(); break;
            case 'Escape': togglePause(); break;
        }
    });
    window.addEventListener('keyup', e => {
        switch(e.code) {
            case 'KeyW': if (state.input.move.y > 0) state.input.move.y = 0; break;
            case 'KeyS': if (state.input.move.y < 0) state.input.move.y = 0; break;
            case 'KeyA': if (state.input.move.x < 0) state.input.move.x = 0; break;
            case 'KeyD': if (state.input.move.x > 0) state.input.move.x = 0; break;
            case 'ShiftLeft': state.input.run = false; break;
            case 'Space': state.input.jump = false; break;
            case 'KeyE': state.input.interact = false; break;
            case 'KeyF': state.input.attack = false; break;
        }
    });

    // Pause/Resume
    document.getElementById('resume-btn').addEventListener('click', togglePause);
    document.getElementById('restart-btn').addEventListener('click', () => location.reload());
    document.getElementById('inv-close-btn').addEventListener('click', toggleInventory);
    document.querySelectorAll('.inv-tab').forEach(btn => {
        btn.addEventListener('click', () => switchInventoryTab(btn.dataset.tab));
    });
}

function setupUI() {
    // Initial inventory grid
    renderInventory();
}

function setupResize() {
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        setupMinimap();
    });
}

// ============================================
// INVENTORY SYSTEM
// ============================================
function toggleInventory() {
    state.input.inventoryOpen = !state.input.inventoryOpen;
    const panel = document.getElementById('inventory-panel');
    panel.classList.toggle('open', state.input.inventoryOpen);
    if (state.input.inventoryOpen) renderInventory();
}

function switchInventoryTab(tab) {
    state.inventory.activeTab = tab;
    document.querySelectorAll('.inv-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.inv-grid').forEach(g => g.style.display = 'none');
    document.getElementById(`inv-grid-${tab}`).style.display = 'grid';
    renderInventory();
}

function renderInventory() {
    const grids = {
        backpack: document.getElementById('inv-grid-backpack'),
        craft: document.getElementById('inv-grid-craft'),
        truck: document.getElementById('inv-grid-truck')
    };

    // Backpack
    const bpGrid = grids.backpack;
    bpGrid.innerHTML = '';
    const bpSize = state.inventory.backpackSize;
    for (let i=0; i<bpSize; i++) {
        const slot = createInventorySlot(state.inventory.backpack[i], i, 'backpack');
        bpGrid.appendChild(slot);
    }

    // Truck storage
    const tkGrid = grids.truck;
    tkGrid.innerHTML = '';
    const tkSize = state.inventory.truckStorageSize;
    for (let i=0; i<tkSize; i++) {
        const slot = createInventorySlot(state.inventory.truckStorage[i], i, 'truck');
        tkGrid.appendChild(slot);
    }

    // Craft (placeholder)
    const crGrid = grids.craft;
    crGrid.innerHTML = '<div class="inv-empty">Chế tạo: Kết hợp vật phẩm tại đây</div>';
}

function createInventorySlot(item, index, storage) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot' + (item ? ' filled' : '');
    slot.dataset.index = index;
    slot.dataset.storage = storage;

    if (item) {
        const def = getItemDef(item.id);
        const icon = document.createElement('div');
        icon.className = 'inv-slot-icon';
        icon.textContent = def.icon;
        if (def.rarity) icon.style.filter = `drop-shadow(0 0 8px ${getRarityColor(def.rarity)})`;
        slot.appendChild(icon);

        if (item.count > 1) {
            const count = document.createElement('div');
            count.className = 'inv-slot-count';
            count.textContent = item.count;
            slot.appendChild(count);
        }

        if (def.rarity) {
            const rarity = document.createElement('div');
            rarity.className = 'inv-slot-rarity';
            rarity.style.boxShadow = `0 0 8px ${getRarityColor(def.rarity)}, inset 0 0 8px ${getRarityColor(def.rarity)}`;
            slot.appendChild(rarity);
        }

        slot.addEventListener('click', () => handleSlotClick(index, storage, item));
    } else {
        slot.addEventListener('click', () => handleEmptySlotClick(index, storage));
    }

    return slot;
}

function getItemDef(id) {
    for (const cat of ['common', 'uncommon', 'rare']) {
        const found = CONFIG.loot[cat].find(i => i.id === id);
        if (found) return { ...found, rarity: cat };
    }
    return { id, name: id, icon: '?', weight: 1, value: 0, maxStack: 1, rarity: 'common' };
}

function getRarityColor(rarity) {
    switch(rarity) { case 'uncommon': return '#4488ff'; case 'rare': return '#ff44aa'; default: return '#00ff44'; }
}

function handleSlotClick(index, storage, item) {
    // TODO: drag-drop, use, drop, move between storages
    showNotification(`Đã chọn: ${getItemDef(item.id).name} x${item.count}`, 'info');
}

function handleEmptySlotClick(index, storage) {
    // TODO: split stack, move from other storage
}

function addItemToInventory(itemId, count, storage = 'backpack') {
    const def = getItemDef(itemId);
    const inv = storage === 'backpack' ? state.inventory.backpack : state.inventory.truckStorage;
    const maxSize = storage === 'backpack' ? state.inventory.backpackSize : state.inventory.truckStorageSize;

    // Try stack
    for (let i=0; i<inv.length; i++) {
        if (inv[i] && inv[i].id === itemId && inv[i].count < def.maxStack) {
            const add = Math.min(count, def.maxStack - inv[i].count);
            inv[i].count += add;
            count -= add;
            if (count <= 0) { renderInventory(); return true; }
        }
    }
    // New slots
    for (let i=0; i<maxSize; i++) {
        if (!inv[i] && count > 0) {
            const add = Math.min(count, def.maxStack);
            inv[i] = { id: itemId, count: add };
            count -= add;
            if (count <= 0) { renderInventory(); return true; }
        }
    }
    if (count > 0) showNotification('Cốp đầy!', 'warn');
    renderInventory();
    return count === 0;
}

function removeItemFromInventory(itemId, count, storage = 'backpack') {
    const inv = storage === 'backpack' ? state.inventory.backpack : state.inventory.truckStorage;
    for (let i=0; i<inv.length; i++) {
        if (inv[i] && inv[i].id === itemId) {
            const rem = Math.min(count, inv[i].count);
            inv[i].count -= rem;
            count -= rem;
            if (inv[i].count <= 0) inv[i] = null;
            if (count <= 0) { renderInventory(); return true; }
        }
    }
    return false;
}

// ============================================
// INTERACTION / LOOT
// ============================================
function checkInteractions() {
    if (state.player.inVehicle) return;

    const playerPos = state.player.position;
    const range = CONFIG.player.interactionRange;
    let nearestContainer = null;
    let nearestDist = range;
    let nearestLadder = null;
    let nearestLadderDist = range;

    // Check containers
    state.world.lootContainers.forEach(c => {
        if (c.userData.looted) return;
        const d = playerPos.distanceTo(c.position);
        if (d < nearestDist) {
            nearestDist = d;
            nearestContainer = c;
        }
    });

    // Check truck ladder
    if (truckMesh) {
        truckMesh.traverse(obj => {
            if (obj.userData.isLadder) {
                const worldPos = new THREE.Vector3();
                obj.getWorldPosition(worldPos);
                const d = playerPos.distanceTo(worldPos);
                if (d < nearestLadderDist) {
                    nearestLadderDist = d;
                    nearestLadder = obj;
                }
            }
        });
    }

    // Check truck container top (to climb up)
    if (!state.player.onTruck && truckMesh) {
        const containerTop = new THREE.Vector3();
        truckMesh.getWorldPosition(containerTop);
        containerTop.y = 3.5; // container top height
        containerTop.z = state.truck.position.z - 2.5;
        const d = playerPos.distanceTo(containerTop);
        if (d < range) {
            showInteractPrompt('Leo lên cốp', '🚛', containerTop);
            return;
        }
    }

    // Check cabin entry (driver/passenger)
    if (state.player.onTruck && !state.player.inVehicle) {
        const driverSeat = new THREE.Vector3();
        truckMesh.localToWorld(driverSeat.copy(state.truck.driverSeat));
        const d = playerPos.distanceTo(driverSeat);
        if (d < range) {
            showInteractPrompt(state.truck.driver === 'player' ? 'Ngồi ghế phụ' : 'Lái xe', '🚗', driverSeat);
            return;
        }
    }

    // Container interaction
    if (nearestContainer) {
        const def = CONFIG.loot.containers.find(x => x.type === nearestContainer.userData.containerType);
        showLootPrompt(nearestContainer, def.name, def.icon);
        return;
    }

    // Ladder
    if (nearestLadder) {
        showInteractPrompt('Leo lên cabin', '🪜', nearestLadder.getWorldPosition(new THREE.Vector3()));
        return;
    }

    // Hide prompts
    hideInteractPrompt();
    hideLootPrompt();
}

function showInteractPrompt(text, icon, worldPos) {
    state.interaction.promptVisible = true;
    state.interaction.promptText = text;
    state.interaction.promptIcon = icon;
    state.interaction.target = worldPos;

    const el = document.getElementById('interact-prompt');
    document.getElementById('interact-icon').textContent = icon;
    document.getElementById('interact-text').textContent = text;
    el.classList.add('visible');
}

function hideInteractPrompt() {
    if (!state.interaction.promptVisible) return;
    state.interaction.promptVisible = false;
    document.getElementById('interact-prompt').classList.remove('visible');
}

function showLootPrompt(container, name, icon) {
    state.loot.promptVisible = true;
    state.loot.targetContainer = container;

    const el = document.getElementById('loot-prompt');
    document.getElementById('loot-icon').textContent = icon;
    document.getElementById('loot-name').textContent = name;
    document.getElementById('loot-desc').textContent = container.userData.looted ? 'Đã loot' : 'Nhấn để mở';
    el.classList.add('visible');

    document.getElementById('loot-action-btn').onclick = () => lootContainer(container);
}

function hideLootPrompt() {
    if (!state.loot.promptVisible) return;
    state.loot.promptVisible = false;
    state.loot.targetContainer = null;
    document.getElementById('loot-prompt').classList.remove('visible');
}

function lootContainer(container) {
    if (container.userData.looted) { showNotification('Đã loot rồi!', 'warn'); return; }

    const table = container.userData.lootTable;
    const [min, max] = container.userData.lootCount;
    const count = Math.floor(Math.random() * (max - min + 1)) + min;

    const lootPool = CONFIG.loot[table] || CONFIG.loot.common;
    const gained = [];

    for (let i=0; i<count; i++) {
        const item = lootPool[Math.floor(Math.random() * lootPool.length)];
        const added = addItemToInventory(item.id, 1, state.player.onTruck ? 'truck' : 'backpack');
        if (added) gained.push(getItemDef(item.id).name);
    }

    container.userData.looted = true;
    container.userData.glow.material.opacity = 0;
    container.traverse(c => { if (c.userData.isLid || c.userData.isDoor) c.rotation.y = Math.PI/2; });

    showNotification(`Nhặt được: ${gained.join(', ')}`, 'info');
    hideLootPrompt();
    renderInventory();
}

// ============================================
// VEHICLE ENTRY/EXIT
// ============================================
function enterTruck(seat = 'driver') {
    if (state.player.inVehicle) return;

    state.player.inVehicle = true;
    state.player.seat = seat;
    state.player.onTruck = true;

    if (seat === 'driver') {
        state.truck.driver = 'player';
        state.driverH.isDriving = false;
        driverHMesh.visible = false;
        // Move H to passenger
        driverHMesh.position.set(0.7, 2.2, 3.8);
    } else {
        state.truck.driver = 'H';
        state.driverH.isDriving = true;
        driverHMesh.visible = true;
        driverHMesh.position.set(-0.7, 2.2, 3.8);
    }

    // Hide player mesh, attach camera to truck
    playerMesh.visible = false;
    state.camera.mode = 'truck';

    // Show truck controls UI
    document.getElementById('action-zone').style.display = 'none';
    document.getElementById('joystick-zone').style.display = 'none';
    document.getElementById('truck-controls').classList.add('visible');

    showNotification(seat === 'driver' ? 'Bạn đang lái xe' : 'H đang lái xe', 'info');
}

function exitTruck() {
    if (!state.player.inVehicle) return;

    state.player.inVehicle = false;
    state.player.seat = null;

    // Place player on container top
    const exitPos = new THREE.Vector3();
    truckMesh.localToWorld(exitPos.copy(CONFIG.truck.containerOffset));
    exitPos.y = 3.5;
    state.player.position.copy(exitPos);
    state.player.velocity.set(0,0,0);
    state.player.onGround = true;
    state.player.onTruck = true;

    playerMesh.visible = true;
    playerMesh.position.copy(state.player.position);
    state.camera.mode = 'third';

    // Show player controls UI
    document.getElementById('action-zone').style.display = 'flex';
    document.getElementById('joystick-zone').style.display = 'block';
    document.getElementById('truck-controls').classList.remove('visible');

    // H becomes passenger if player was driving
    if (state.truck.driver === 'player') {
        state.truck.driver = 'H';
        state.driverH.isDriving = true;
        driverHMesh.visible = true;
        driverHMesh.position.set(-0.7, 2.2, 3.8);
    }

    showNotification('Đã xuống xe', 'info');
}

function climbLadder() {
    if (state.player.inVehicle) return;
    state.player.isClimbing = true;
    state.player.climbTarget = 'cabin';

    // Animate climb up
    const targetPos = new THREE.Vector3();
    truckMesh.localToWorld(targetPos.copy(state.truck.driverSeat));
    targetPos.y += 0.5;

    // Simple teleport for now
    state.player.position.copy(targetPos);
    playerMesh.position.copy(targetPos);
    state.player.isClimbing = false;

    // Enter as passenger
    enterTruck('passenger');
}

// ============================================
// PLAYER PHYSICS & MOVEMENT
// ============================================
function updatePlayer(delta) {
    if (state.player.inVehicle) return;

    const p = state.player;
    const cfg = CONFIG.player;

    // Gravity
    p.velocity.y -= cfg.gravity * delta;

    // Movement input
    const moveInput = state.input.move.clone();
    if (moveInput.length() > 0) {
        const speed = state.input.run && p.stamina > 10 ? cfg.runSpeed : cfg.moveSpeed;
        if (state.input.run && p.stamina > 10) {
            p.stamina -= cfg.staminaDrain * delta;
            p.isRunning = true;
        } else {
            p.stamina = Math.min(cfg.maxStamina, p.stamina + cfg.staminaRegen * delta);
            p.isRunning = false;
        }

        // Relative to camera
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0; forward.normalize();
        const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0), forward);

        const moveDir = new THREE.Vector3()
            .addScaledVector(forward, -moveInput.y)
            .addScaledVector(right, moveInput.x)
            .normalize();

        p.velocity.x = moveDir.x * speed;
        p.velocity.z = moveDir.z * speed;

        // Rotate player to face movement
        if (moveDir.length() > 0.1) {
            const targetRot = Math.atan2(moveDir.x, moveDir.z);
            p.rotation.y = THREE.MathUtils.lerp(p.rotation.y, targetRot, 0.15);
        }
    } else {
        p.velocity.x *= 0.8;
        p.velocity.z *= 0.8;
        p.stamina = Math.min(cfg.maxStamina, p.stamina + cfg.staminaRegen * delta);
        p.isRunning = false;
    }

    // Jump
    if (state.input.jump && p.onGround) {
        p.velocity.y = cfg.jumpForce;
        p.onGround = false;
    }

    // Apply velocity
    p.position.addScaledVector(p.velocity, delta);

    // Ground collision
    const groundY = getGroundHeight(p.position.x, p.position.z);
    if (p.position.y <= groundY + cfg.height/2) {
        p.position.y = groundY + cfg.height/2;
        p.velocity.y = 0;
        p.onGround = true;
    }

    // Truck collision (stay on container)
    if (p.onTruck && truckMesh) {
        const containerTopY = state.truck.position.y + 3.5;
        if (Math.abs(p.position.y - containerTopY) < 1) {
            p.position.y = containerTopY;
            p.velocity.y = 0;
            p.onGround = true;
        } else {
            p.onTruck = false;
        }
    }

    // World bounds
    p.position.x = THREE.MathUtils.clamp(p.position.x, -5000, 5000);
    p.position.z = THREE.MathUtils.clamp(p.position.z, -5000, 5000);

    // Update mesh
    playerMesh.position.lerp(p.position, 0.2);
    playerMesh.rotation.y = p.rotation.y;
    animatePlayer(delta);
}

function getGroundHeight(x, z) {
    // Sample road height
    let minDist = Infinity, height = 0;
    for (let i=0; i<state.world.roadPath.length-1; i++) {
        const d = distancePointToSegment(new THREE.Vector3(x,0,z), state.world.roadPath[i].point, state.world.roadPath[i+1].point);
        if (d < minDist) {
            minDist = d;
            const t = Math.max(0, Math.min(1, new THREE.Vector3(x,0,z).sub(state.world.roadPath[i].point).dot(
                new THREE.Vector3().subVectors(state.world.roadPath[i+1].point, state.world.roadPath[i].point)
            ) / state.world.roadPath[i].point.distanceToSquared(state.world.roadPath[i+1].point)));
            height = THREE.MathUtils.lerp(state.world.roadPath[i].point.y, state.world.roadPath[i+1].point.y, t);
        }
    }
    // If far from road, use base ground
    if (minDist > CONFIG.world.roadWidth/2 + 10) return -2;
    return height;
}

function animatePlayer(delta) {
    const ud = playerMesh.userData;
    const t = performance.now() * 0.008;
    const moving = state.input.move.length() > 0.1 && state.player.onGround;
    const speed = state.player.isRunning ? 2 : 1;

    if (moving) {
        ud.leftArm.rotation.x = Math.sin(t * speed) * 0.8;
        ud.rightArm.rotation.x = -Math.sin(t * speed) * 0.8;
        ud.leftLeg.rotation.x = -Math.sin(t * speed) * 0.8;
        ud.rightLeg.rotation.x = Math.sin(t * speed) * 0.8;
        ud.body.position.y = Math.abs(Math.sin(t * speed)) * 0.05;
    } else {
        ud.leftArm.rotation.x = THREE.MathUtils.lerp(ud.leftArm.rotation.x, 0.2, 0.1);
        ud.rightArm.rotation.x = THREE.MathUtils.lerp(ud.rightArm.rotation.x, -0.2, 0.1);
        ud.leftLeg.rotation.x = THREE.MathUtils.lerp(ud.leftLeg.rotation.x, 0, 0.1);
        ud.rightLeg.rotation.x = THREE.MathUtils.lerp(ud.rightLeg.rotation.x, 0, 0.1);
        ud.body.position.y = THREE.MathUtils.lerp(ud.body.position.y, 0, 0.1);
    }

    // Head bob
    ud.head.position.y = 0.85 + (moving ? Math.abs(Math.sin(t * speed * 2)) * 0.03 : 0);
}

function animateDriverH() {
    if (!driverHMesh.visible) return;
    const ud = driverHMesh.userData;
    const steer = state.truck.steeringAngle;

    ud.leftUpper.rotation.z = 0.3 + steer * 0.5;
    ud.leftLower.rotation.z = 0.3 + steer * 0.3;
    ud.rightUpper.rotation.z = -0.3 + steer * 0.5;
    ud.rightLower.rotation.z = -0.3 + steer * 0.3;
    ud.head.rotation.y = -steer * 0.3;
    ud.helmet.rotation.y = -steer * 0.3;
}

// ============================================
// TRUCK PHYSICS
// ============================================
function updateTruck(delta) {
    const t = state.truck;
    const cfg = CONFIG.truck;
    const input = state.input;

    // Engine
    if (!t.engineOn) { t.speed *= 0.99; }

    let engineForce = 0, brakeForce = 0;
    if (t.engineOn) {
        if (input.truckGas) engineForce = cfg.acceleration;
        // H driving
        if (t.driver === 'H' && state.driverH.isDriving) {
            if (t.speed < state.driverH.targetSpeed - 5) engineForce = cfg.acceleration;
            else if (t.speed > state.driverH.targetSpeed + 5) brakeForce = cfg.brakeForce;
        }
    }
    if (input.truckBrake) brakeForce = cfg.brakeForce;

    const rolling = 0.5 + Math.abs(t.speed) * 0.01;
    const drag = t.speed * t.speed * 0.0002;
    const speedMs = t.speed / 3.6;
    const accelMs = (engineForce - brakeForce * Math.sign(speedMs || 1) - rolling - drag) / 3.6;
    t.speed += accelMs * 3.6 * delta;
    t.speed = Math.max(-cfg.maxSpeed * 0.3, Math.min(cfg.maxSpeed, t.speed));

    // Steering
    let steerInput = input.truckSteer;
    if (t.driver === 'H' && state.driverH.isDriving) {
        const roadInfo = getRoadInfoAt(t.position.z);
        if (roadInfo) {
            const targetAngle = Math.atan2(roadInfo.direction.x, roadInfo.direction.z);
            let diff = targetAngle - t.rotation.y;
            diff = (diff + Math.PI) % (Math.PI*2) - Math.PI;
            steerInput = diff * state.driverH.skill * 2;
        }
    }

    const speedRatio = Math.abs(t.speed) / cfg.maxSpeed;
    const turnSpeed = THREE.MathUtils.lerp(cfg.turnSpeed, cfg.turnSpeedAtMax, speedRatio);
    t.steeringAngle += steerInput * turnSpeed * delta;
    t.steeringAngle = THREE.MathUtils.clamp(t.steeringAngle, -0.6, 0.6);
    if (!steerInput && t.driver === 'player') t.steeringAngle *= 0.9;

    const effectiveSteer = t.steeringAngle * (1 - speedRatio * 0.7);

    if (Math.abs(t.speed) > 0.5) {
        const turnRadius = cfg.wheelBase / Math.tan(Math.abs(effectiveSteer) + 0.001);
        const angVel = (speedMs / turnRadius) * Math.sign(effectiveSteer) * Math.sign(t.speed);
        t.rotation.y += angVel * delta;
    }

    const forward = new THREE.Vector3(0,0,-1).applyEuler(t.rotation);
    t.position.addScaledVector(forward, speedMs * delta);
    t.position.y = 0;

    // Wheels
    t.wheelRotation += speedMs / cfg.wheelRadius * delta;
    t.wheels.forEach(w => {
        w.rotation.x = t.wheelRotation;
        if (w.userData.isSteering) w.rotation.y = effectiveSteer;
    });

    // Fuel
    t.fuel = Math.max(0, t.fuel - Math.abs(t.speed) * cfg.fuelConsumption * delta / 1000);
    if (t.fuel <= 0) t.engineOn = false;

    // Distance
    state.world.totalDistance += Math.abs(speedMs) * delta;

    // Update mesh
    truckMesh.position.lerp(t.position, 0.1);
    truckMesh.rotation.y = t.rotation.y;

    // Extend road if needed
    const lastRoadZ = state.world.roadPath[state.world.roadPath.length-1]?.point.z || 0;
    if (t.position.z - lastRoadZ > -1500) {
        generateRoadPath(lastRoadZ, 2000);
        buildRoadMesh();
    }
}

// ============================================
// ENEMIES AI
// ============================================
function updateEnemies(delta) {
    const playerPos = state.player.inVehicle ? state.truck.position : state.player.position;

    state.world.enemies.forEach(e => {
        if (e.userData.health <= 0) return;

        const dist = e.position.distanceTo(playerPos);
        const type = e.userData;

        // State machine
        if (type.state === 'wander') {
            if (dist < 30) { type.state = 'chase'; type.target = playerPos.clone(); }
            else if (Math.random() < 0.002) {
                type.wanderTarget = new THREE.Vector3(
                    e.position.x + (Math.random()-0.5)*20, 0, e.position.z + (Math.random()-0.5)*20
                );
            }
            if (type.wanderTarget) moveTowards(e, type.wanderTarget, type.speed * 0.3, delta);
        } else if (type.state === 'chase') {
            type.target.copy(playerPos);
            if (dist < type.range) {
                type.state = 'attack';
                type.lastAttack = 0;
            } else {
                moveTowards(e, type.target, type.speed, delta);
            }
        } else if (type.state === 'attack') {
            type.lastAttack += delta;
            if (type.lastAttack > (type.ranged ? 2 : 1)) {
                type.lastAttack = 0;
                if (type.ranged) {
                    // Shoot projectile
                    shootProjectile(e, playerPos);
                } else {
                    // Melee
                    if (dist < type.range + 1) damagePlayer(type.damage);
                }
            }
            if (dist > type.range + 5) type.state = 'chase';
        }

        // Face target
        if (type.target) {
            const dir = new THREE.Vector3().subVectors(type.target, e.position).normalize();
            e.rotation.y = Math.atan2(dir.x, dir.z);
        }

        // Animate
        animateEnemy(e, delta);
    });

    // Remove dead
    state.world.enemies = state.world.enemies.filter(e => e.userData.health > 0);
}

function moveTowards(entity, target, speed, delta) {
    const dir = new THREE.Vector3().subVectors(target, entity.position).normalize();
    entity.position.addScaledVector(dir, speed * delta);
    entity.position.y = getGroundHeight(entity.position.x, entity.position.z) + 1;
}

function animateEnemy(e, delta) {
    const refs = e.userData.meshRefs;
    if (!refs) return;
    const t = performance.now() * 0.01;
    const moving = e.userData.state === 'chase';

    if (moving) {
        refs.leftArm.rotation.x = Math.sin(t) * 0.5;
        refs.rightArm.rotation.x = -Math.sin(t) * 0.5;
        refs.leftLeg.rotation.x = -Math.sin(t) * 0.6;
        refs.rightLeg.rotation.x = Math.sin(t) * 0.6;
        refs.body.position.y = Math.abs(Math.sin(t)) * 0.05;
    } else {
        refs.leftArm.rotation.x = THREE.MathUtils.lerp(refs.leftArm.rotation.x, 0, 0.1);
        refs.rightArm.rotation.x = THREE.MathUtils.lerp(refs.rightArm.rotation.x, 0, 0.1);
        refs.leftLeg.rotation.x = THREE.MathUtils.lerp(refs.leftLeg.rotation.x, 0, 0.1);
        refs.rightLeg.rotation.x = THREE.MathUtils.lerp(refs.rightLeg.rotation.x, 0, 0.1);
    }
}

function shootProjectile(enemy, target) {
    // Simple raycast damage
    const dir = new THREE.Vector3().subVectors(target, enemy.position).normalize();
    const ray = new THREE.Raycaster(enemy.position.clone().add(new THREE.Vector3(0,1.5,0)), dir, 0, 30);
    const intersects = ray.intersectObject(playerMesh, true);
    if (intersects.length > 0 && intersects[0].distance < 25) {
        damagePlayer(enemy.userData.damage);
        showNotification('Bị bắn!', 'danger');
    }
    // Visual tracer
    const tracer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 10, 4),
        new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.8 })
    );
    tracer.position.copy(enemy.position).add(new THREE.Vector3(0,1.5,0));
    tracer.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
    tracer.rotation.x = -Math.PI/2;
    scene.add(tracer);
    setTimeout(() => { scene.remove(tracer); tracer.geometry.dispose(); tracer.material.dispose(); }, 100);
}

function damagePlayer(amount) {
    state.player.health = Math.max(0, state.player.health - amount);
    state.camera.shake = 0.3;
    document.getElementById('damage-flash').classList.add('active');
    setTimeout(() => document.getElementById('damage-flash').classList.remove('active'), 200);

    if (state.player.health <= 0) {
        showNotification('Bạn đã chết!', 'danger');
        // TODO: respawn
    }
}

// ============================================
// CAMERA
// ============================================
function updateCamera(delta) {
    const cfg = CONFIG.camera;
    const shake = state.camera.shake;
    state.camera.shake = Math.max(0, shake - delta * 2);

    let targetPos, targetLook;

    if (state.camera.mode === 'truck') {
        // Chase truck
        const offset = new THREE.Vector3(0, cfg.thirdPersonHeight, cfg.thirdPersonDist);
        offset.applyEuler(state.truck.rotation);
        targetPos = state.truck.position.clone().add(offset);
        targetLook = state.truck.position.clone().add(new THREE.Vector3(0, 2, -10).applyEuler(state.truck.rotation));
        camera.fov = THREE.MathUtils.lerp(camera.fov, cfg.fovDriving, 0.1);
    } else if (state.camera.mode === 'first') {
        targetPos = state.player.position.clone().add(cfg.firstPersonOffset || new THREE.Vector3(0,1.6,0));
        targetLook = targetPos.clone().add(new THREE.Vector3(0,0,-1).applyEuler(state.player.rotation));
        camera.fov = THREE.MathUtils.lerp(camera.fov, cfg.fov, 0.1);
    } else {
        // Third person player
        const offset = new THREE.Vector3(0, cfg.thirdPersonHeight, cfg.thirdPersonDist);
        offset.applyEuler(state.player.rotation);
        targetPos = state.player.position.clone().add(offset);
        targetLook = state.player.position.clone().add(new THREE.Vector3(0, 1.5, 0));
        camera.fov = THREE.MathUtils.lerp(camera.fov, cfg.fov, 0.1);
    }

    // Shake
    if (shake > 0) {
        targetPos.x += (Math.random()-0.5) * shake * 2;
        targetPos.y += (Math.random()-0.5) * shake;
    }

    camera.position.lerp(targetPos, cfg.lerp);
    camera.lookAt(targetLook);
    camera.updateProjectionMatrix();
}

// ============================================
// PARTICLES
// ============================================
function updateParticles(delta) {
    // Dust
    const dust = state.world.particles.dust;
    if (dust) {
        const pos = dust.geometry.getAttribute('position');
        const vel = dust.geometry.getAttribute('velocity');
        const alpha = dust.geometry.getAttribute('alpha');
        for (let i=0; i<pos.count; i++) {
            pos.setX(i, pos.getX(i) + vel.getX(i)*delta*60);
            pos.setY(i, pos.getY(i) + vel.getY(i)*delta*60);
            pos.setZ(i, pos.getZ(i) + vel.getZ(i)*delta*60);
            if (pos.getY(i) < 0) {
                pos.setY(i, 50);
                pos.setX(i, (Math.random()-0.5)*2000);
                pos.setZ(i, (Math.random()-0.5)*2000);
                alpha.setX(i, Math.random()*0.3);
            }
        }
        pos.needsUpdate = true;
    }

    // Gas
    const gas = state.world.particles.gas;
    if (gas) {
        const pos = gas.geometry.getAttribute('position');
        gas.userData.time += delta;
        const time = gas.userData.time;
        for (let i=0; i<pos.count; i++) {
            pos.setY(i, pos.getY(i) + 0.1*delta*60 + Math.sin(time*2+i)*0.05);
            pos.setX(i, pos.getX(i) + Math.sin(time+i)*0.02);
            pos.setZ(i, pos.getZ(i) + Math.cos(time+i)*0.02);
            if (pos.getY(i) > 100) {
                pos.setY(i, 0);
                pos.setX(i, (Math.random()-0.5)*500);
                pos.setZ(i, (Math.random()-0.5)*500);
            }
        }
        pos.needsUpdate = true;
    }
}

// ============================================
// CHUNK UPDATES
// ============================================
function updateChunks() {
    const truckZ = state.truck.position.z;
    const chunkZ = Math.floor(truckZ / CONFIG.world.chunkSize) * CONFIG.world.chunkSize;
    if (chunkZ !== state.world.currentChunk.y) {
        state.world.currentChunk.set(0, chunkZ);
        generateChunksAround(0, chunkZ);
    }
}

// ============================================
// UI UPDATES
// ============================================
function updateUI() {
    const t = state.truck, p = state.player;

    // Distance
    document.getElementById('hud-distance').textContent = 
        state.world.totalDistance >= 1000 ? (state.world.totalDistance/1000).toFixed(1)+'km' : Math.round(state.world.totalDistance)+'m';

    // Speed
    document.getElementById('hud-speed').textContent = Math.round(Math.abs(t.speed));

    // Fuel
    const fuelPct = Math.round(t.fuel / cfg.t.fuelCapacity * 100);
    document.getElementById('hud-fuel').textContent = fuelPct + '%';
    document.getElementById('hud-fuel-bar').style.width = fuelPct + '%';
    document.getElementById('hud-fuel-bar').style.background = fuelPct > 30 ? 'linear-gradient(90deg, #00ffff, #00ff88)' : 'linear-gradient(90deg, #ffaa00, #ff3366)';
    document.getElementById('hud-fuel').className = 'hud-value' + (fuelPct < 15 ? ' danger' : fuelPct < 30 ? ' warn' : '');

    // Health
    const hpPct = Math.round(p.health / p.maxHealth * 100);
    document.getElementById('hud-health').textContent = hpPct;
    document.getElementById('hud-health-bar').style.width = hpPct + '%';
    document.getElementById('hud-health').className = 'hud-value' + (hpPct < 25 ? ' danger' : hpPct < 50 ? ' warn' : '');

    // Lights
    t.headlights.forEach(l => l.visible = t.engineOn);
    t.brakeLights.forEach(l => { l.visible = input.truckBrake || t.speed < -1; l.material.opacity = (input.truckBrake || t.speed < -1) ? 1 : 0.1; });
    t.exhausts.forEach(ex => { ex.scale.y = 1 + Math.abs(t.speed)/cfg.t.maxSpeed*2; ex.material.emissiveIntensity = t.engineOn ? Math.abs(t.speed)/cfg.t.maxSpeed*0.5 : 0; });

    // Minimap
    updateMinimap();
}

// ============================================
// NOTIFICATIONS
// ============================================
function showNotification(text, type = 'info') {
    const container = document.getElementById('notifications');
    const notif = document.createElement('div');
    notif.className = 'notification' + (type !== 'info' ? ' ' + type : '');
    notif.textContent = text;
    container.appendChild(notif);
    setTimeout(() => notif.remove(), 3000);
}

// ============================================
// PAUSE
// ============================================
function togglePause() {
    state.game.isPaused = !state.game.isPaused;
    document.getElementById('pause-overlay').classList.toggle('visible', state.game.isPaused);
    if (!state.game.isPaused) clock.start(); else clock.stop();
}

// ============================================
// MAIN LOOP
// ============================================
function animate() {
    animationId = requestAnimationFrame(animate);
    if (state.game.isPaused) return;

    const delta = Math.min(clock.getDelta(), 0.1);
    state.game.deltaTime = delta;

    updatePlayer(delta);
    updateTruck(delta);
    updateEnemies(delta);
    updateCamera(delta);
    updateParticles(delta);
    updateChunks();
    checkInteractions();
    updateUI();

    renderer.render(scene, camera);
}

// Start
init().catch(console.error);