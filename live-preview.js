
const liveCanvas = document.getElementById("live-screen");

if (liveCanvas && window.html2canvas) {
    const liveContext = liveCanvas.getContext("2d");

    // Deux canvas tampons
    const bufferA = document.createElement("canvas");
    const bufferB = document.createElement("canvas");

    const contextA = bufferA.getContext("2d");
    const contextB = bufferB.getContext("2d");

    const MAX_LEVELS = 3;

    let capturing = false;
    let previewTimer = null;

    async function updateLivePreview() {
        if (capturing) return;

        capturing = true;

        try {
            const width = window.innerWidth;
            const height = window.innerHeight;

            const screenshot = await html2canvas(document.body, {
                x: 0,
                y: window.scrollY,
                width: width,
                height: height,
                windowWidth: width,
                windowHeight: height,
                scrollX: 0,
                scrollY: 0,
                scale: 0.4,
                backgroundColor: null,
                useCORS: true,
                logging: false,
                ignoreElements: (element) =>
                    element.id === "live-screen"
            });

            const targetWidth = liveCanvas.clientWidth;
            const targetHeight = liveCanvas.clientHeight;

            if (!targetWidth || !targetHeight) return;

            const canvasWidth = targetWidth * 2;
            const canvasHeight = targetHeight * 2;

            // Dimensionner les tampons
            bufferA.width = canvasWidth;
            bufferA.height = canvasHeight;
            bufferB.width = canvasWidth;
            bufferB.height = canvasHeight;

            // Capture initiale
            contextA.clearRect(0, 0, canvasWidth, canvasHeight);

            contextA.drawImage(
                screenshot,
                0, 0,
                canvasWidth,
                canvasHeight
            );

            // Ajouter le rendu Three.js
            const threeCanvas = document.querySelector(
                "#terrain-preview canvas"
            );

            if (threeCanvas) {
                const rect = threeCanvas.getBoundingClientRect();

                contextA.drawImage(
                    threeCanvas,
                    rect.left * canvasWidth / width,
                    rect.top * canvasHeight / height,
                    rect.width * canvasWidth / width,
                    rect.height * canvasHeight / height
                );
            }

            // Position réelle de la miniature dans la page
            const rect = liveCanvas.getBoundingClientRect();

            const ratioX = rect.left / width;
            const ratioY = rect.top / height;
            const ratioW = rect.width / width;
            const ratioH = rect.height / height;

            let x = ratioX * canvasWidth;
            let y = ratioY * canvasHeight;
            let w = ratioW * canvasWidth;
            let h = ratioH * canvasHeight;

            // Première image
            let source = bufferA;
            let destination = bufferB;

            // Générations récursives
            for (let level = 0; level < MAX_LEVELS; level++) {

                const destinationContext =
                    destination === bufferA ? contextA : contextB;

                destinationContext.clearRect(
                    0, 0,
                    canvasWidth,
                    canvasHeight
                );

                // Copier l'image précédente
                destinationContext.drawImage(source, 0, 0);

                // Réinsérer cette image dans la miniature
                destinationContext.drawImage(
                    source,
                    0, 0,
                    canvasWidth,
                    canvasHeight,
                    x, y, w, h
                );

                // Position du niveau suivant
                const nextX = x + ratioX * w;
                const nextY = y + ratioY * h;
                const nextW = w * ratioW;
                const nextH = h * ratioH;

                // Échanger les tampons
                const temp = source;
                source = destination;
                destination = temp;

                x = nextX;
                y = nextY;
                w = nextW;
                h = nextH;
            }

            // Dimensionner le canvas visible AVANT de dessiner
            liveCanvas.width = canvasWidth;
            liveCanvas.height = canvasHeight;

            // Affichage final
            liveContext.clearRect(
                0, 0,
                canvasWidth,
                canvasHeight
            );

            liveContext.drawImage(source, 0, 0);

        } catch (error) {
            console.error("Erreur de capture :", error);
        } finally {
            capturing = false;
        }
    }

    function schedulePreview() {
        if (previewTimer) return;

        previewTimer = setTimeout(() => {
            previewTimer = null;
            updateLivePreview();
        }, 30);
    }

    window.addEventListener("scroll", schedulePreview, {
        passive: true
    });

    window.addEventListener("resize", schedulePreview);

    setInterval(schedulePreview, 100);

    updateLivePreview();
}
