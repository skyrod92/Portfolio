import * as THREE from "three";

const container = document.getElementById("blackhole-scene");

if (container) {
    /* -----------------------------------------------------
       0. CONFIGURATION
    ----------------------------------------------------- */

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

    camera.position.set(0, 0, 9.5);

    const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance"
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

    renderer.setSize(container.clientWidth, container.clientHeight);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    container.appendChild(renderer.domElement);

    const blackHole = new THREE.Group();
    blackHole.position.set(2.5, 0, 0);

    scene.add(blackHole);

    /* -----------------------------------------------------
       1. HALO GRAVITATIONNEL
    ----------------------------------------------------- */

    const haloMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,

        vertexShader: `
            varying vec2 vUv;

            void main() {
                vUv = uv;

                gl_Position = projectionMatrix
                    * modelViewMatrix
                    * vec4(position, 1.0);
            }
        `,

        fragmentShader: `
            varying vec2 vUv;

            void main() {
                vec2 p = (vUv - 0.5) * 2.0;
                float d = length(p);

                float innerGlow = exp(-pow((d - 0.34) * 7.0, 2.0));
                float outerGlow = exp(-pow((d - 0.62) * 4.0, 2.0));
                float wideGlow = exp(-d * 3.2);

                float glow = innerGlow * 0.42
                           + outerGlow * 0.24
                           + wideGlow * 0.12;

                vec3 blue = vec3(0.20, 0.42, 0.72);
                vec3 white = vec3(0.78, 0.88, 1.0);

                vec3 color = mix(blue, white, innerGlow);

                gl_FragColor = vec4(color, glow);
            }
        `
    });

    const halo = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), haloMaterial);

    halo.position.z = -0.8;
    blackHole.add(halo);

    /* -----------------------------------------------------
       2. DISQUE D'ACCRÉTION
    ----------------------------------------------------- */

    const diskGeometry = new THREE.RingGeometry(1.02, 3.15, 420, 16);

    const diskMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,

        uniforms: {
            uTime: { value: 0 },
            uOpacity: { value: 1 }
        },

        vertexShader: `
            varying vec3 vPosition;

            void main() {
                vPosition = position;

                gl_Position = projectionMatrix
                    * modelViewMatrix
                    * vec4(position, 1.0);
            }
        `,

        fragmentShader: `
            varying vec3 vPosition;

            uniform float uTime;
            uniform float uOpacity;

            float hash(vec2 p) {
                return fract(
                    sin(dot(p, vec2(127.1, 311.7)))
                    * 43758.5453
                );
            }

            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);

                f = f * f * (3.0 - 2.0 * f);

                float a = hash(i);
                float b = hash(i + vec2(1.0, 0.0));
                float c = hash(i + vec2(0.0, 1.0));
                float d = hash(i + vec2(1.0, 1.0));

                return mix(
                    mix(a, b, f.x),
                    mix(c, d, f.x),
                    f.y
                );
            }

            void main() {
                float radius = length(vPosition.xy);
                float angle = atan(vPosition.y, vPosition.x);

                float r = clamp(
                    (radius - 1.02) / 2.13,
                    0.0,
                    1.0
                );

                float innerFade = smoothstep(0.0, 0.10, r);
                float outerFade = 1.0 - smoothstep(0.78, 1.0, r);

                float n1 = noise(vec2(
                    angle * 9.0 + uTime * 0.22,
                    r * 22.0 - uTime * 0.45
                ));

                float n2 = noise(vec2(
                    angle * 22.0 - uTime * 0.35,
                    r * 48.0 + uTime * 0.25
                ));

                float n3 = noise(vec2(
                    angle * 5.0 + uTime * 0.12,
                    r * 10.0
                ));

                float turbulence = n1 * 0.5
                                 + n2 * 0.3
                                 + n3 * 0.2;

                float spiral = angle * 4.0
                    - r * 19.0
                    + turbulence * 5.0
                    + uTime * 0.55;

                float filaments = pow(
                    max(0.0, sin(spiral)),
                    5.0
                );

                float fineDetail = pow(
                    max(0.0, sin(spiral * 2.3 + n2 * 4.0)),
                    9.0
                );

                float heat = exp(-r * 3.6);

                float brightness =
                    0.20
                    + turbulence * 0.65
                    + filaments * 0.75
                    + fineDetail * 0.30;

                brightness *= 0.48 + heat * 1.55;
                brightness *= innerFade * outerFade;

                float doppler = 0.68 + 0.48 * cos(angle - 0.55);
                brightness *= doppler;

                vec3 deepRed = vec3(0.65, 0.055, 0.018);
                vec3 orange = vec3(1.0, 0.25, 0.035);
                vec3 gold = vec3(1.0, 0.68, 0.24);
                vec3 hotWhite = vec3(1.0, 0.94, 0.78);

                vec3 color = mix(deepRed, orange, heat);

                color = mix(
                    color,
                    gold,
                    clamp(heat + turbulence * 0.35, 0.0, 1.0)
                );

                color = mix(
                    color,
                    hotWhite,
                    clamp(filaments * 0.75 + heat * 0.35, 0.0, 0.9)
                );

                color = mix(
                    color,
                    vec3(0.45, 0.62, 0.9),
                    smoothstep(0.72, 1.0, r) * 0.22
                );

                float alpha = brightness * uOpacity;

                gl_FragColor = vec4(
                    color * brightness,
                    alpha
                );
            }
        `
    });

    const disk = new THREE.Mesh(diskGeometry, diskMaterial);

    disk.rotation.x = 1.12;
    disk.rotation.z = -0.28;
    disk.position.z = 0.05;

    blackHole.add(disk);

    /* -----------------------------------------------------
       3. COUCHE INTERNE DU DISQUE
    ----------------------------------------------------- */

    const innerDiskMaterial = diskMaterial.clone();

    innerDiskMaterial.uniforms = {
        uTime: { value: 0 },
        uOpacity: { value: 0.48 }
    };

    const innerDisk = new THREE.Mesh(new THREE.RingGeometry(1.08, 2.12, 320, 12), innerDiskMaterial);

    innerDisk.rotation.copy(disk.rotation);
    innerDisk.rotation.z += 0.035;
    innerDisk.position.z = 0.09;

    blackHole.add(innerDisk);

    /* -----------------------------------------------------
       4. HORIZON DES ÉVÉNEMENTS
    ----------------------------------------------------- */

    const horizon = new THREE.Mesh(
        new THREE.SphereGeometry(0.93, 128, 128),
        new THREE.MeshBasicMaterial({
            color: 0x000000
        })
    );

    horizon.position.z = 0.2;

    blackHole.add(horizon);

    /* -----------------------------------------------------
       5. ANNEAU DE PHOTONS
    ----------------------------------------------------- */

    const photonMaterial = new THREE.MeshBasicMaterial({
        color: 0xffe6c2,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const photonRing = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.014, 16, 256), photonMaterial);

    photonRing.rotation.x = 1.12;
    photonRing.rotation.z = -0.28;
    photonRing.position.z = 0.25;

    blackHole.add(photonRing);

    /* -----------------------------------------------------
       6. COURONNE LUMINEUSE
    ----------------------------------------------------- */

    const coronaMaterial = new THREE.MeshBasicMaterial({
        color: 0xffa45d,
        transparent: true,
        opacity: 0.15,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const corona = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.075, 20, 220), coronaMaterial);

    corona.rotation.copy(photonRing.rotation);
    corona.position.z = 0.16;

    blackHole.add(corona);

    /* -----------------------------------------------------
       7. JETS RELATIVISTES
    ----------------------------------------------------- */

    const jetGroup = new THREE.Group();

    jetGroup.rotation.copy(disk.rotation);

    blackHole.add(jetGroup);

    const jetMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,

        uniforms: {
            uTime: { value: 0 },
            uDirection: { value: 1 }
        },

        vertexShader: `
            varying vec2 vUv;

            void main() {
                vUv = uv;

                gl_Position = projectionMatrix
                    * modelViewMatrix
                    * vec4(position, 1.0);
            }
        `,

        fragmentShader: `
            varying vec2 vUv;

            uniform float uTime;
            uniform float uDirection;

            float hash(vec2 p) {
                return fract(
                    sin(dot(p, vec2(127.1, 311.7)))
                    * 43758.5453
                );
            }

            float noise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);

                f = f * f * (3.0 - 2.0 * f);

                return mix(
                    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                    f.y
                );
            }

            void main() {
                float y = vUv.y;
                float x = vUv.x * 2.0 - 1.0;

                float flow = noise(vec2(
                    x * 7.0 + uTime * 0.18,
                    y * 12.0 - uTime * 0.45
                ));

                float width = 0.055 + y * 0.25;

                float core = exp(
                    -pow(x / width, 2.0) * 2.0
                );

                float turbulence = flow * 0.65 + 0.35;

                float fade = smoothstep(0.0, 0.16, y)
                    * (1.0 - smoothstep(0.78, 1.0, y));

                float brightness = core * turbulence * fade;

                vec3 blue = vec3(0.16, 0.42, 0.95);
                vec3 cyan = vec3(0.55, 0.82, 1.0);
                vec3 white = vec3(0.94, 0.97, 1.0);

                vec3 color = mix(blue, cyan, flow);
                color = mix(color, white, core * 0.8);

                gl_FragColor = vec4(
                    color * brightness,
                    brightness * 0.85
                );
            }
        `
    });

    function createJet(direction) {
        const geometry = new THREE.PlaneGeometry(0.75, 4.2, 32, 64);

        const material = jetMaterial.clone();

        material.uniforms = THREE.UniformsUtils.clone(jetMaterial.uniforms);

        material.uniforms.uDirection.value = direction;

        const jet = new THREE.Mesh(geometry, material);

        jet.rotation.x = (direction * Math.PI) / 2;

        jet.position.set(0, 0, direction * 2.1);

        jetGroup.add(jet);

        return jet;
    }

    const upperJet = createJet(1);
    const lowerJet = createJet(-1);

    /* -----------------------------------------------------
       8. PARTICULES DE PLASMA
    ----------------------------------------------------- */

    const plasmaCount = 70000;
    const clusterCount = 110;

    const plasmaPositions = new Float32Array(plasmaCount * 3);

    const plasmaSizes = new Float32Array(plasmaCount);

    const plasmaColors = new Float32Array(plasmaCount * 3);

    const plasmaPhases = new Float32Array(plasmaCount);

    const plasmaOpacities = new Float32Array(plasmaCount);

    const plasmaData = [];

    const plasmaPalette = [
        new THREE.Color("orange"), // orange rouge
        new THREE.Color("#ff6a00"), // orange intense
        new THREE.Color("#ff9d24"), // orange lumineux
        new THREE.Color("#ffc15a"), // ambre
        new THREE.Color("#ffe0a0"), // jaune pâle
        new THREE.Color("#fff1d6") // blanc chaud
    ];

    function randomGaussian() {
        const u = Math.max(Math.random(), 0.000001);
        const v = Math.random();

        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    /* -----------------------------------------------------
   9. CRÉATION DES AMAS SPHÉRIQUES
----------------------------------------------------- */

    const plasmaClusters = [];

    for (let i = 0; i < clusterCount; i++) {
        plasmaClusters.push({
            theta: Math.random() * Math.PI * 2,
            phi: Math.acos(2 * Math.random() - 1),
            spread: 0.035 + Math.random() * 0.075,
            radius: 1.05 + Math.random() * 0.45,
            speed: 0.015,
            color: plasmaPalette[Math.floor(Math.random() * plasmaPalette.length)]
        });
    }

    /* -----------------------------------------------------
   10. INITIALISATION DES PARTICULES EN SPHÈRE
----------------------------------------------------- */

    for (let i = 0; i < plasmaCount; i++) {
        const clustered = Math.random() > 0.14;

        let theta;
        let phi;
        let radius;
        let color;

        if (clustered) {
            const cluster = plasmaClusters[Math.floor(Math.random() * clusterCount)];

            theta = cluster.theta + randomGaussian() * cluster.spread;

            phi = cluster.phi + randomGaussian() * cluster.spread;

            phi = THREE.MathUtils.clamp(phi, 0.025, Math.PI - 0.025);

            radius = cluster.radius + randomGaussian() * 0.035;

            color = cluster.color.clone();
        } else {
            theta = Math.random() * Math.PI * 2;
            phi = Math.acos(2 * Math.random() - 1);

            radius = 1.05 + Math.random() * 0.55;

            color = plasmaPalette[Math.floor(Math.random() * plasmaPalette.length)].clone();
        }

        radius = Math.max(radius, 0.97);

        color.multiplyScalar(0.8 + Math.random() * 0.5);

        const sinPhi = Math.sin(phi);

        const initialPosition = new THREE.Vector3(
            radius * sinPhi * Math.cos(theta),
            radius * Math.cos(phi),
            radius * sinPhi * Math.sin(theta)
        );

        const initialVelocity = new THREE.Vector3(-Math.sin(theta) * 0.015, 0, Math.cos(theta) * 0.015);

        plasmaData.push({
            position: initialPosition.clone(),
            initialPosition: initialPosition.clone(),
            velocity: initialVelocity,
            escaped: false,
            life: Math.random(),
            opacity: 1
        });

        plasmaSizes[i] = 0.1 + Math.random() * 0.35;

        plasmaPhases[i] = Math.random() * Math.PI * 2;

        plasmaOpacities[i] = 1.0;

        plasmaColors[i * 3] = color.r;
        plasmaColors[i * 3 + 1] = color.g;
        plasmaColors[i * 3 + 2] = color.b;
    }

    /* -----------------------------------------------------
       11. GÉOMÉTRIE DES PARTICULES
    ----------------------------------------------------- */

    const plasmaGeometry = new THREE.BufferGeometry();

    plasmaGeometry.setAttribute("position", new THREE.BufferAttribute(plasmaPositions, 3));

    plasmaGeometry.setAttribute("aSize", new THREE.BufferAttribute(plasmaSizes, 1));

    plasmaGeometry.setAttribute("aColor", new THREE.BufferAttribute(plasmaColors, 3));

    plasmaGeometry.setAttribute("aPhase", new THREE.BufferAttribute(plasmaPhases, 1));

    plasmaGeometry.setAttribute("aOpacity", new THREE.BufferAttribute(plasmaOpacities, 1));

    plasmaGeometry.attributes.position.setUsage(THREE.DynamicDrawUsage);

    /* -----------------------------------------------------
       12. SHADER DES PARTICULES
    ----------------------------------------------------- */

    const plasmaMaterial = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.AdditiveBlending,

        uniforms: {
            uTime: { value: 0 }
        },

        vertexShader: `
            attribute float aSize;
            attribute vec3 aColor;
            attribute float aPhase;

            uniform float uTime;

            varying vec3 vColor;
            varying float vTwinkle;

            attribute float aOpacity;
            varying float vOpacity;

            void main() {
                vColor = aColor;

                vTwinkle = 0.72 + 0.28 * sin(
                    uTime * 3.0 + aPhase
                );

                vOpacity = aOpacity;

                vec4 mvPosition = modelViewMatrix
                    * vec4(position, 1.0);

                gl_PointSize = clamp(
                    aSize * (260.0 / max(1.0, -mvPosition.z)),
                    1.0,
                    12.0
                );

                gl_Position = projectionMatrix * mvPosition;
            }
        `,

        fragmentShader: `
            varying vec3 vColor;
            varying float vTwinkle;

            varying float vOpacity;

            void main() {
                vec2 p = gl_PointCoord - 0.5;

                float d = length(p) * 2.0;

                float halo = exp(-d * 5.5);

                float core = 1.0 - smoothstep(
                    0.0,
                    0.42,
                    d
                );

                float alpha = (
                    halo * 0.7
                    + core * 0.9
                ) * vTwinkle;

                vec3 color = vColor * (
                    0.65
                    + core * 2.3
                    + halo * 0.4
                );

                gl_FragColor = vec4(
                    color,
                    alpha * vOpacity * 0.9
                );
            }
        `
    });

    /* -----------------------------------------------------
       13. NUAGE DE PLASMA
    ----------------------------------------------------- */

    const plasmaCloud = new THREE.Points(plasmaGeometry, plasmaMaterial);

    // Même repère local que le trou noir et les jets
    plasmaCloud.position.set(0, 0, 0);

    blackHole.add(plasmaCloud);

    /* -----------------------------------------------------
   14. PHYSIQUE DU PLASMA
----------------------------------------------------- */

    const jetInfluenceRadius = 0.85;
    const ringInfluenceRadius = 0.55;

    const jetPullStrength = 0.12;
    const ringPullStrength = 0.18;

    // Axes du disque et des jets
    const diskAxisX = new THREE.Vector3(1, 0, 0).applyEuler(disk.rotation).normalize();

    const diskAxisY = new THREE.Vector3(0, 1, 0).applyEuler(disk.rotation).normalize();

    const diskNormal = new THREE.Vector3(0, 0, 1).applyEuler(disk.rotation).normalize();

    const jetAxis = diskNormal.clone();

    const temp = new THREE.Vector3();
    const jetPoint = new THREE.Vector3();
    const ringPoint = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const acceleration = new THREE.Vector3();

    function respawnParticle(p) {
        // Retour à la position exacte du départ
        p.position.copy(p.initialPosition);

        // Réinitialisation de la trajectoire
        tangent.crossVectors(diskNormal, p.position).normalize();

        p.velocity.copy(tangent).multiplyScalar(0.025);

        // Réinitialisation de l'animation
        p.escaped = false;
        p.life = 0;
        p.opacity = 0;
    }

    function updatePlasma(time, delta = 0.016) {
        const positions = plasmaGeometry.attributes.position.array;

        for (let i = 0; i < plasmaCount; i++) {
            const p = plasmaData[i];

            const pos = p.position;
            const vel = p.velocity;

            acceleration.set(0, 0, 0);

            // A. INFLUENCE DES JETS

            const axialDistance = pos.dot(jetAxis);

            jetPoint.copy(jetAxis).multiplyScalar(axialDistance);

            temp.copy(pos).sub(jetPoint);

            const distanceToJet = temp.length();

            const jetInfluence = 1 - THREE.MathUtils.smoothstep(distanceToJet, 0.12, jetInfluenceRadius);

            if (jetInfluence > 0 && Math.abs(axialDistance) < 4.2) {
                const direction = axialDistance >= 0 ? 1 : -1;

                if (distanceToJet > 0.001) {
                    acceleration.addScaledVector(temp, -jetPullStrength * jetInfluence);
                }

                if (distanceToJet < 0.18 && !p.escaped) {
                    p.escaped = true;
                }

                if (p.escaped) {
                    acceleration.addScaledVector(jetAxis, direction * 0.035 * jetInfluence);
                }
            }

            // B. INFLUENCE DU DISQUE

            const height = pos.dot(diskNormal);

            ringPoint.copy(pos).addScaledVector(diskNormal, -height);

            const ringRadius = ringPoint.length();

            if (!p.escaped && ringRadius > 1.02 && ringRadius < 3.15) {
                const ringInfluence = 1 - THREE.MathUtils.smoothstep(Math.abs(height), 0.03, ringInfluenceRadius);

                if (ringInfluence > 0) {
                    acceleration.addScaledVector(diskNormal, -height * ringPullStrength * ringInfluence);

                    tangent.crossVectors(diskNormal, ringPoint).normalize();

                    acceleration.addScaledVector(tangent, ringInfluence * 0.015);
                }
            }

            // C. INTÉGRATION

            vel.addScaledVector(acceleration, delta);

            vel.multiplyScalar(0.9995);

            const maxSpeed = p.escaped ? 0.35 : 0.16;

            if (vel.length() > maxSpeed) {
                vel.setLength(maxSpeed);
            }

            pos.addScaledVector(vel, delta);

            // D. PROTECTION DE L'HORIZON

            const currentRadius = pos.length();

            if (currentRadius < 0.945) {
                if (currentRadius > 0.0001) {
                    pos.normalize().multiplyScalar(0.945);
                } else {
                    pos.set(0.945, 0, 0);
                }
            }

            // E. RENOUVELLEMENT CONTINU DES PARTICULES

            p.life += delta * 0.01;

            // Réapparition après éjection ou durée de vie
            if (pos.length() > 5.0 || p.life > 1.0) {
                respawnParticle(p);
            }

            // Apparition progressive
            p.opacity = Math.min(1, p.opacity + delta * 0.8);

            // F. MISE À JOUR GPU

            positions[i * 3] = pos.x;
            positions[i * 3 + 1] = pos.y;
            positions[i * 3 + 2] = pos.z;
            plasmaOpacities[i] = p.opacity;
        }

        plasmaGeometry.attributes.position.needsUpdate = true;
        plasmaGeometry.attributes.aOpacity.needsUpdate = true;
    }

    updatePlasma(0, 0);

    /* -----------------------------------------------------
       15. CHAMP D'ÉTOILES
    ----------------------------------------------------- */

    const starCount = 1800;

    const starPositions = new Float32Array(starCount * 3);

    const starSizes = new Float32Array(starCount);

    const starGeometry = new THREE.BufferGeometry();

    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));

    starGeometry.setAttribute("size", new THREE.BufferAttribute(starSizes, 1));

    function generateStars() {
        const aspect = container.clientWidth / container.clientHeight;

        const tanFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));

        for (let i = 0; i < starCount; i++) {
            const i3 = i * 3;

            const z = -4 - Math.random() * 10;

            const distance = camera.position.z - z;

            const viewHeight = 2 * tanFov * distance;
            const viewWidth = viewHeight * aspect;

            starPositions[i3] = (Math.random() - 0.5) * viewWidth;

            starPositions[i3 + 1] = (Math.random() - 0.5) * viewHeight;

            starPositions[i3 + 2] = z;

            starSizes[i] = 0.35 + Math.random() * 1.3;
        }

        starGeometry.attributes.position.needsUpdate = true;
    }

    const starMaterial = new THREE.PointsMaterial({
        color: 0xc5d9ef,
        size: 0.025,
        transparent: true,
        opacity: 0.7,
        sizeAttenuation: true,
        depthWrite: false
    });

    const stars = new THREE.Points(starGeometry, starMaterial);

    scene.add(stars);

    generateStars();

    /* -----------------------------------------------------
   16. ANIMATION ET VISIBILITÉ
----------------------------------------------------- */

    let animationFrame = null;

    let isInView = false;
    let pageVisible = !document.hidden;

    let lastFrameTime = 0;
    let elapsedTime = 0;

    function animate(now) {
        animationFrame = null;

        if (!isInView || !pageVisible) return;

        const delta = lastFrameTime === 0 ? 0.016 : Math.min((now - lastFrameTime) / 1000, 0.04);

        lastFrameTime = now;
        elapsedTime += delta;

        const time = elapsedTime;

        if (!prefersReducedMotion) {
            diskMaterial.uniforms.uTime.value = time;
            innerDiskMaterial.uniforms.uTime.value = time * 1.12;

            disk.rotateZ(delta * 0.012);
            innerDisk.rotateZ(delta * 0.018);

            photonRing.rotation.z += delta * 0.009;

            stars.rotation.z += delta * 0.002;

            blackHole.rotation.y = Math.sin(time * 0.22) * 0.025;

            coronaMaterial.opacity = 0.13 + Math.sin(time * 1.4) * 0.045;

            photonMaterial.opacity = 0.88 + Math.sin(time * 2.0) * 0.1;

            upperJet.material.uniforms.uTime.value = time;
            lowerJet.material.uniforms.uTime.value = time;

            plasmaMaterial.uniforms.uTime.value = time;

            updatePlasma(time, delta);
        }

        renderer.render(scene, camera);

        if (!prefersReducedMotion) {
            animationFrame = requestAnimationFrame(animate);
        }
    }

    function startAnimation() {
        if (animationFrame !== null) return;
        if (!isInView || !pageVisible) return;

        lastFrameTime = 0;

        animationFrame = requestAnimationFrame(animate);
    }

    function stopAnimation() {
        if (animationFrame !== null) {
            cancelAnimationFrame(animationFrame);
            animationFrame = null;
        }

        lastFrameTime = 0;
    }

    /* Observer de la slide entière */
    const visibilityTarget = document.querySelector("#contact") || container;

    const visibilityObserver = new IntersectionObserver(
        (entries) => {
            const visible = entries[0].isIntersecting;

            isInView = visible;

            if (isInView && pageVisible) {
                startAnimation();
            } else {
                stopAnimation();
            }
        },
        {
            threshold: 0
        }
    );

    visibilityObserver.observe(visibilityTarget);

    /* État initial */
    const rect = visibilityTarget.getBoundingClientRect();

    isInView = rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;

    startAnimation();

    /* Onglet navigateur */
    function handleVisibilityChange() {
        pageVisible = !document.hidden;

        if (pageVisible && isInView) {
            startAnimation();
        } else {
            stopAnimation();
        }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    /* -----------------------------------------------------
       17. RESPONSIVE
    ----------------------------------------------------- */

    function resize() {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;

        camera.updateProjectionMatrix();

        renderer.setSize(width, height);

        generateStars();
    }

    const resizeObserver = new ResizeObserver(resize);

    resizeObserver.observe(container);

    resize();

    /* -----------------------------------------------------
       19. NETTOYAGE
    ----------------------------------------------------- */

    window.addEventListener(
        "pagehide",
        () => {
            stopAnimation();

            visibilityObserver.disconnect();

            document.removeEventListener("visibilitychange", handleVisibilityChange);

            cancelAnimationFrame(animationFrame);

            resizeObserver.disconnect();

            halo.geometry.dispose();
            haloMaterial.dispose();

            diskGeometry.dispose();
            diskMaterial.dispose();

            innerDisk.geometry.dispose();
            innerDiskMaterial.dispose();

            horizon.geometry.dispose();
            horizon.material.dispose();

            photonRing.geometry.dispose();
            photonMaterial.dispose();

            corona.geometry.dispose();
            coronaMaterial.dispose();

            jetMaterial.dispose();

            upperJet.geometry.dispose();
            upperJet.material.dispose();

            lowerJet.geometry.dispose();
            lowerJet.material.dispose();

            plasmaGeometry.dispose();
            plasmaMaterial.dispose();

            starGeometry.dispose();
            starMaterial.dispose();

            renderer.dispose();

            renderer.domElement.remove();
        },
        { once: true }
    );
}
