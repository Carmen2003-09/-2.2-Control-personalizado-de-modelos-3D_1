import * as THREE from 'three';

import Stats from 'three/addons/libs/stats.module.js';

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

const manager = new THREE.LoadingManager();

let camera, scene, renderer, stats, object, loader, guiMorphsFolder;
let mixer;
let activeAction, previousAction;

const animationsMap = {}; // Guardará las animaciones cargadas

const clock = new THREE.Clock();

const params = {
    asset: 'Waving Gesture'
};

const assets = [
    'Waving Gesture',
    'Standing Torch Jump',
    'Catwalk Idle To Twist R',
    'Bboy Hip Hop Move',
    'Arm Stretching',
];

init();

function init() {

    const container = document.createElement('div');
    document.body.appendChild(container);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
    camera.position.set(100, 200, 300);

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa0a0a0);
    scene.fog = new THREE.Fog(0xa0a0a0, 200, 1000);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 5);
    hemiLight.position.set(0, 200, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 5);
    dirLight.position.set(0, 200, 100);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 180;
    dirLight.shadow.camera.bottom = -100;
    dirLight.shadow.camera.left = -120;
    dirLight.shadow.camera.right = 120;
    scene.add(dirLight);

    // ground
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2000, 2000),
        new THREE.MeshPhongMaterial({ color: 0x999999, depthWrite: false })
    );
    mesh.rotation.x = - Math.PI / 2;
    mesh.receiveShadow = true;
    scene.add(mesh);

    const grid = new THREE.GridHelper(2000, 20, 0x000000, 0x000000);
    grid.material.opacity = 0.2;
    grid.material.transparent = true;
    scene.add(grid);

    loader = new FBXLoader(manager);

    // 1️⃣ Cargar el modelo base (T-pose)
    loader.load('models/fbx/T-pose/akai_e_espiritu.fbx', function (group) {
        object = group;
        scene.add(object);

        mixer = new THREE.AnimationMixer(object);

        // 2️⃣ Cargar las animaciones en paralelo
        assets.forEach((animName) => {
            loader.load('models/fbx/animations/' + animName + '.fbx', function (anim) {
                const clip = anim.animations[0];
                const action = mixer.clipAction(clip);
                animationsMap[animName] = action;

                if (animName === params.asset) {
                    // Reproducir la animación inicial
                    activeAction = action;
                    activeAction.play();
                }
            });
        });
    });

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setAnimationLoop(animate);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 100, 0);
    controls.update();

    window.addEventListener('resize', onWindowResize);

    // stats
    stats = new Stats();
    container.appendChild(stats.dom);

    const gui = new GUI();
    gui.add(params, 'asset', assets).onChange(function (value) {
        fadeToAction(value);
    });

    guiMorphsFolder = gui.addFolder('Morphs').hide();

    /**
     * ======================================================
     * 🔥 CAMBIO AÑADIDO: Captura de teclado (1–5)
     * ======================================================
     * - Al presionar una tecla entre 1 y 5:
     *    → Se selecciona la animación correspondiente.
     *    → Se actualiza `params.asset` (refresca GUI).
     *    → Se hace crossFadeTo para transición suave.
     */
    window.addEventListener('keydown', (event) => {
        const num = parseInt(event.key);
        if (num >= 1 && num <= 5) {
            const selectedAsset = assets[num - 1];
            params.asset = selectedAsset;
            fadeToAction(selectedAsset);
        }
    });

}

/**
 * ✨ Función para cambiar de animación con transición suave
 */
function fadeToAction(name) {
    previousAction = activeAction;
    activeAction = animationsMap[name];

    if (previousAction !== activeAction) {
        if (previousAction) {
            previousAction.fadeOut(0.5); // transición de salida
        }
        activeAction.reset().fadeIn(0.5).play(); // transición de entrada
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);
    renderer.render(scene, camera);
    stats.update();
}
