
const liveCanvas = document.getElementById("live-screen");

if (liveCanvas && window.html2canvas) {
    const liveContext = liveCanvas.getContext("2d");

    const bufferA = document.createElement("canvas");
    const bufferB = document.createElement("canvas");

    const contextA = bufferA.getContext("2d");
    const contextB = bufferB.getContext("2d");

    const MAX_LEVELS = 3;
    const CAPTURE_SCALE = 0.3;
    const REFRESH_RATE = 100;

    let capturing = false;
    let previewTimer = null;
    let isVisible = false;
    let destroyed = false;

    let canvasWidth = 0;
    let canvasHeight = 0;

    function resizeBuffers(width, height) {
        if (canvasWidth === width && canvasHeight === height) return;

        canvasWidth = width;
        canvasHeight = height;

        bufferA.width = width;
        bufferA.height = height;

        bufferB.width = width;
        bufferB.height = height;

        liveCanvas.width = width;
        liveCanvas.height = height;
    }

    async function updateLivePreview() {
        if (
            capturing ||
            !isVisible ||
            document.hidden ||
            destroyed
        ) return;

        capturing = true;

        try {
            const width = window.innerWidth;
            const height = window.innerHeight;

            const targetWidth = liveCanvas.clientWidth;
            const targetHeight = liveCanvas.clientHeight;

            if (!targetWidth || !targetHeight) return;

            const outputWidth = Math.round(targetWidth * 2);
            const outputHeight = Math.round(targetHeight * 2);

            resizeBuffers(outputWidth, outputHeight);

            const screenshot = await html2canvas(document.body, {
                x: 0,
                y: window.scrollY,
                width,
                height,
                windowWidth: width,
                windowHeight: height,
                scrollX: 0,
                scrollY: 0,
                scale: CAPTURE_SCALE,
                backgroundColor: null,
                useCORS: true,
                logging: false,
                ignoreElements: element =>
                    element.id === "live-screen"
            });

            // La carte a pu devenir invisible pendant la capture.
            if (!isVisible || document.hidden || destroyed) return;

            contextA.clearRect(0, 0, canvasWidth, canvasHeight);

            contextA.drawImage(
                screenshot,
                0, 0,
                canvasWidth,
                canvasHeight
            );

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

            const rect = liveCanvas.getBoundingClientRect();

            const ratioX = rect.left / width;
            const ratioY = rect.top / height;
            const ratioW = rect.width / width;
            const ratioH = rect.height / height;

            let x = ratioX * canvasWidth;
            let y = ratioY * canvasHeight;
            let w = ratioW * canvasWidth;
            let h = ratioH * canvasHeight;

            let source = bufferA;
            let destination = bufferB;

            for (let level = 0; level < MAX_LEVELS; level++) {
                const destinationContext =
                    destination === bufferA ? contextA : contextB;

                destinationContext.clearRect(
                    0, 0,
                    canvasWidth,
                    canvasHeight
                );

                destinationContext.drawImage(source, 0, 0);

                destinationContext.drawImage(
                    source,
                    0, 0,
                    canvasWidth,
                    canvasHeight,
                    x, y, w, h
                );

                const nextX = x + ratioX * w;
                const nextY = y + ratioY * h;
                const nextW = w * ratioW;
                const nextH = h * ratioH;

                const temp = source;
                source = destination;
                destination = temp;

                x = nextX;
                y = nextY;
                w = nextW;
                h = nextH;
            }

            if (!isVisible || document.hidden || destroyed) return;

            liveContext.clearRect(0, 0, canvasWidth, canvasHeight);
            liveContext.drawImage(source, 0, 0);

        } catch (error) {
            console.error("Erreur de capture optimisée :", error);
        } finally {
            capturing = false;
        }
    }

    function schedulePreview() {
        if (
            previewTimer ||
            !isVisible ||
            document.hidden ||
            destroyed
        ) return;

        previewTimer = setTimeout(() => {
            previewTimer = null;
            updateLivePreview();
        }, 30);
    }

    function startPreview() {
        if (destroyed || !isVisible || document.hidden) return;

        schedulePreview();
    }

    function stopPreview() {
        if (previewTimer !== null) {
            clearTimeout(previewTimer);
            previewTimer = null;
        }
    }

    // Détecte l'entrée et la sortie de la carte du viewport.
    const visibilityObserver = new IntersectionObserver(entries => {
        const entry = entries[0];
        isVisible = entry.isIntersecting && entry.intersectionRatio > 0;

        if (isVisible && !document.hidden) {
            startPreview();
        } else {
            stopPreview();
        }
    }, {
        threshold: 0
    });

    visibilityObserver.observe(liveCanvas);

    window.addEventListener("scroll", schedulePreview, {
        passive: true
    });

    window.addEventListener("resize", schedulePreview);

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopPreview();
        } else if (isVisible) {
            startPreview();
        }
    });

    // Rafraîchissement uniquement si la carte est visible.
    const refreshInterval = setInterval(() => {
        if (isVisible && !document.hidden) {
            schedulePreview();
        }
    }, REFRESH_RATE);

    // Nettoyage si le script est retiré de la page.
    window.addEventListener("pagehide", () => {
        destroyed = true;
        stopPreview();
        clearInterval(refreshInterval);
        visibilityObserver.disconnect();
    }, { once: true });
}
