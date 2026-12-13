
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";

import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";


/* =========================================
   CONFIGURATION
   ========================================= */

const container = document.querySelector("#object-viewer");
const canvas = document.querySelector("#object-canvas");
const loading = document.querySelector("#object-loading");

if (container && canvas) {

    // Scène
    const scene = new THREE.Scene();

    // Caméra
    const camera = new THREE.PerspectiveCamera(
        35,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    camera.position.set(0, 0, 4);

    // Rendu
    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;


    /* =====================================
       ÉCLAIRAGE
       ===================================== */

    const ambientLight = new THREE.AmbientLight(
        0xffffff,
        1.5
    );

    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        3
    );

    mainLight.position.set(3, 4, 5);
    scene.add(mainLight);

    const greenLight = new THREE.PointLight(
        0xd7ff70,
        15,
        10
    );

    greenLight.position.set(-3, 1, 2);
    scene.add(greenLight);

    const backLight = new THREE.DirectionalLight(
        0x8db8c8,
        2
    );

    backLight.position.set(-2, 2, -4);
    scene.add(backLight);


    /* =====================================
       CONTRÔLES
       ===================================== */

    const controls = new OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // Rotation automatique
    controls.autoRotate = true;
    controls.autoRotateSpeed = 2;

    // Autorise la manipulation à la souris
    controls.enableZoom = true;

    // Limite le zoom
    controls.minDistance = 2;
    controls.maxDistance = 7;

    // Empêche de retourner complètement l'objet
    controls.minPolarAngle = Math.PI / 4;
    controls.maxPolarAngle = Math.PI * 3 / 4;


    /* =====================================
       CHARGEMENT DU MODÈLE 3D
       ===================================== */

    const loader = new GLTFLoader();

    let model = null;

    // Remplace ce chemin par celui de ton fichier
    const modelPath = "models/mon-objet.glb";

    loader.load(
        modelPath,

        (gltf) => {

            model = gltf.scene;

            // Calcul des dimensions du modèle
            const box = new THREE.Box3().setFromObject(model);

            const center = box.getCenter(
                new THREE.Vector3()
            );

            const size = box.getSize(
                new THREE.Vector3()
            );

            // Centre automatiquement l'objet
            model.position.sub(center);

            // Ajuste sa taille dans la scène
            const maxDimension = Math.max(
                size.x,
                size.y,
                size.z
            );

            if (maxDimension > 0) {
                const scale = 2 / maxDimension;
                model.scale.setScalar(scale);
            }

            // Ajoute le modèle à la scène
            scene.add(model);

            // Cache le message de chargement
            if (loading) {
                loading.classList.add("hidden");
            }

            console.log("Modèle 3D chargé avec succès !");
        },

        undefined,

        (error) => {

            console.error(
                "Impossible de charger le modèle 3D :",
                error
            );

            if (loading) {
                loading.textContent =
                    "Impossible de charger le modèle 3D";
            }
        }
    );


    /* =====================================
       REDIMENSIONNEMENT
       ===================================== */

    function resizeRenderer() {

        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
    }

    const resizeObserver = new ResizeObserver(
        resizeRenderer
    );

    resizeObserver.observe(container);


    /* =====================================
       ANIMATION
       ===================================== */

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    if (reducedMotion.matches) {
        controls.autoRotate = false;
    }

    reducedMotion.addEventListener("change", (event) => {
        controls.autoRotate = !event.matches;
    });

    function animate() {

        requestAnimationFrame(animate);

        controls.update();

        renderer.render(scene, camera);
    }

    animate();
}
