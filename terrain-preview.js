import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const container = document.querySelector("#terrain-preview");

if (!container) {
    console.error("Conteneur #terrain-preview introuvable.");
} else {
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(35, container.clientWidth / container.clientHeight, 0.1, 100000);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    // Éclairage
    // Éclairage ambiant
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));

    // Lumière principale
    const mainLight = new THREE.DirectionalLight(0xffffff, 2);
    mainLight.position.set(5, 10, 7);
    scene.add(mainLight);

    // Lumière secondaire
    const fillLight = new THREE.DirectionalLight(0xbdb08a, 0.5);
    fillLight.position.set(-5, 3, -5);
    scene.add(fillLight);

    // Chargement du terrain
    const loader = new GLTFLoader();

    let terrain = null;

    loader.load(
        "./Terrain.glb?v=" + Date.now(),
        (gltf) => {
            terrain = gltf.scene;

            //Fix eclairage

            // 1. Récupérer les meshes AVANT de créer les wirecubes
            const meshes = [];

            terrain.traverse((child) => {
                if (child.isMesh && child.geometry) {
                    meshes.push(child);
                }
            });

            // 2. Traiter chaque mesh individuellement
            meshes.forEach((child, index) => {
                // Correction des matériaux
                const materials = Array.isArray(child.material) ? child.material : [child.material];

                materials.forEach((mat) => {
                    if (mat.isMeshStandardMaterial) {
                        mat.emissive.set(0x000000);
                        mat.emissiveIntensity = 0;
                        mat.color.set(0x999999);
                        mat.roughness = 0.9;
                        mat.metalness = 0;
                        mat.needsUpdate = true;

                        mat.polygonOffset = true;
                        mat.polygonOffsetFactor = 1;
                        mat.polygonOffsetUnits = 1;
                        mat.needsUpdate = true;
                    }
                });

                // Wireframe du mesh
                const meshWireGeometry = new THREE.WireframeGeometry(child.geometry);

                const meshWireMaterial = new THREE.LineBasicMaterial({
                    color: 0xd7ff70,
                    depthTest: true,
                    depthWrite: false,
                    transparent: true,
                    opacity: 0.6
                });

                const meshWireframe = new THREE.LineSegments(meshWireGeometry, meshWireMaterial);

                meshWireframe.renderOrder = 2;

                child.add(meshWireframe);

                // Calcul des dimensions exactes de la géométrie
                child.geometry.computeBoundingBox();

                const bounds = child.geometry.boundingBox;

                if (!bounds) return;

                const size = new THREE.Vector3();
                const center = new THREE.Vector3();

                bounds.getSize(size);
                bounds.getCenter(center);

                // Création du wirecube
                const boxGeometry = new THREE.BoxGeometry(size.x, size.x * (index === 0 ? 0.075 : 0.15), size.z);

                // Ne conserver que les arêtes du cube
                const wireGeometry = new THREE.EdgesGeometry(boxGeometry);

                const wireMaterial = new THREE.LineBasicMaterial({
                    color: 0xd7ff70,
                    depthTest: true,
                    depthWrite: false,
                    transparent: true,
                    opacity: 0.9
                });

                const wireCube = new THREE.LineSegments(wireGeometry, wireMaterial);

                // Position locale du mesh
                wireCube.position.set(center.x, 0, center.z);

                wireCube.renderOrder = 10;

                // Attachement au mesh
                child.add(wireCube);
            });

            console.log("Meshes détectés :", meshes.length);
            console.log("Wirecubes de debug créés :", meshes.length);

            terrain.updateMatrixWorld(true);

            // Calcul des dimensions
            const box = new THREE.Box3().setFromObject(terrain);
            const center = box.getCenter(new THREE.Vector3());
            const sphere = box.getBoundingSphere(new THREE.Sphere());

            // Centrage
            terrain.position.sub(center);
            scene.add(terrain);

            // Cadrage
            const radius = Math.max(sphere.radius, 0.1);

            const distance = (radius / Math.sin(THREE.MathUtils.degToRad(35 / 2))) * 0.1;

            camera.position.set(-distance, distance * 0.75, -distance);

            camera.lookAt(0, 0, 0);

            camera.near = Math.max(0.01, radius / 1000);
            camera.far = radius * 20;
            camera.updateProjectionMatrix();

            console.log("Terrain chargé avec succès !");
        },
        undefined,
        (error) => {
            console.error("Erreur de chargement du terrain :", error);
        }
    );

    // Adaptation de la taille
    const resizeObserver = new ResizeObserver(() => {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
    });

    resizeObserver.observe(container);

    // Animation

    // Animation uniquement lorsque le terrain est visible
    const clock = new THREE.Clock();

    let animationFrame = null;
    let isVisible = false;
    let isPageVisible = !document.hidden;

    function animate() {
        animationFrame = null;

        if (!isVisible || !isPageVisible) return;

        const delta = Math.min(clock.getDelta(), 0.05);

        if (terrain) {
            terrain.rotation.y += 0.09 * delta;
        }

        renderer.render(scene, camera);

        animationFrame = requestAnimationFrame(animate);
    }

    function startAnimation() {
        if (!isVisible || !isPageVisible || animationFrame !== null) return;

        clock.start();
        animationFrame = requestAnimationFrame(animate);
    }

    function stopAnimation() {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        clock.stop();
    }

    // Détection de visibilité dans la fenêtre
    const visibilityObserver = new IntersectionObserver(
        (entries) => {
            isVisible = entries[0].isIntersecting;

            if (isVisible && isPageVisible) {
                startAnimation();
            } else {
                stopAnimation();
            }
        },
        {
            threshold: 0
        }
    );

    visibilityObserver.observe(container);

    // Arrêt lorsque l'onglet est masqué
    document.addEventListener("visibilitychange", () => {
        isPageVisible = !document.hidden;

        if (isVisible && isPageVisible) {
            startAnimation();
        } else {
            stopAnimation();
        }
    });

    // Premier rendu uniquement si visible
    if (container.getBoundingClientRect().bottom > 0 && container.getBoundingClientRect().top < window.innerHeight) {
        isVisible = true;
        startAnimation();
    }

    // Nettoyage
    window.addEventListener(
        "pagehide",
        () => {
            stopAnimation();
            visibilityObserver.disconnect();
            resizeObserver.disconnect();
        },
        { once: true }
    );
}
