
/* =========================================================
   PORTFOLIO — JAVASCRIPT
   Interactions : scroll, navigation, sphère 3D et lever de soleil
   ========================================================= */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const header = document.querySelector("header");
    const progressBar = document.querySelector("#progress");
    const menuButton = document.querySelector("#menu");
    const navigation = document.querySelector("#nav");
    const visual = document.querySelector(".visual");
    const sphere = document.querySelector(".sphere");
    const aboutSection = document.querySelector("#about");
    const sunrise = document.querySelector(".sunrise");

    /* -----------------------------------------------------
       1. APPARITION DES ÉLÉMENTS AU DÉFILEMENT
       ----------------------------------------------------- */

    const revealElements = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window && !prefersReducedMotion) {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;

                    entry.target.classList.add("visible");
                    observer.unobserve(entry.target);
                });
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -35px 0px"
            }
        );

        revealElements.forEach((element) => {
            revealObserver.observe(element);
        });
    } else {
        // Affiche immédiatement les éléments si l'API n'est pas disponible
        // ou si l'utilisateur préfère limiter les animations.
        revealElements.forEach((element) => {
            element.classList.add("visible");
        });
    }

    /* -----------------------------------------------------
       2. BARRE DE PROGRESSION ET HEADER
       ----------------------------------------------------- */

    let scrollScheduled = false;

    const clamp = (value, min = 0, max = 1) => {
        return Math.min(Math.max(value, min), max);
    };

    const updateScrollEffects = () => {
        const scrollTop =
            window.scrollY || document.documentElement.scrollTop;

        const scrollableHeight =
            document.documentElement.scrollHeight - window.innerHeight;

        const scrollProgress =
            scrollableHeight > 0 ? clamp(scrollTop / scrollableHeight) : 0;

        if (progressBar) {
            progressBar.style.width = `${scrollProgress * 100}%`;
        }

        if (header) {
            header.classList.toggle("scrolled", scrollTop > 40);
        }

        updateSunrise();

        scrollScheduled = false;
    };

    const requestScrollUpdate = () => {
        if (scrollScheduled) return;

        scrollScheduled = true;
        window.requestAnimationFrame(updateScrollEffects);
    };

    window.addEventListener("scroll", requestScrollUpdate, {
        passive: true
    });

    window.addEventListener("resize", requestScrollUpdate, {
        passive: true
    });

    /* -----------------------------------------------------
       3. MENU DE NAVIGATION MOBILE
       ----------------------------------------------------- */

    const closeMenu = () => {
        if (!menuButton || !navigation) return;

        navigation.classList.remove("open");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Ouvrir le menu");
        menuButton.textContent = "☰";
    };

    const openMenu = () => {
        if (!menuButton || !navigation) return;

        navigation.classList.add("open");
        menuButton.setAttribute("aria-expanded", "true");
        menuButton.setAttribute("aria-label", "Fermer le menu");
        menuButton.textContent = "✕";
    };

    if (menuButton && navigation) {
        // Attributs d'accessibilité
        menuButton.setAttribute("type", "button");
        menuButton.setAttribute("aria-controls", "nav");
        menuButton.setAttribute("aria-expanded", "false");
        menuButton.setAttribute("aria-label", "Ouvrir le menu");

        menuButton.addEventListener("click", () => {
            const isOpen =
                navigation.classList.contains("open");

            if (isOpen) {
                closeMenu();
            } else {
                openMenu();
            }
        });

        // Ferme le menu après la sélection d'un lien
        navigation.querySelectorAll("a").forEach((link) => {
            link.addEventListener("click", closeMenu);
        });

        // Ferme le menu avec Échap
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeMenu();
            }
        });

        // Ferme le menu si l'utilisateur clique à l'extérieur
        document.addEventListener("click", (event) => {
            const clickedInsideMenu =
                navigation.contains(event.target) ||
                menuButton.contains(event.target);

            if (!clickedInsideMenu) {
                closeMenu();
            }
        });

        // Ferme le menu lors du passage en affichage desktop
        window.addEventListener("resize", () => {
            if (window.innerWidth > 640) {
                closeMenu();
            }
        });
    }

    /* -----------------------------------------------------
       4. INTERACTION 3D DE LA SPHÈRE
       ----------------------------------------------------- */

    if (visual && sphere && !prefersReducedMotion) {
        const maxRotation = 10;

        visual.addEventListener("pointermove", (event) => {
            // L'effet suit uniquement une souris ou un stylet
            if (event.pointerType === "touch") return;

            const bounds = visual.getBoundingClientRect();

            const relativeX =
                (event.clientX - bounds.left) / bounds.width;

            const relativeY =
                (event.clientY - bounds.top) / bounds.height;

            const rotateY =
                (relativeX - 0.5) * maxRotation * 2;

            const rotateX =
                (0.5 - relativeY) * maxRotation * 2;

            sphere.style.transform =
                `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        });

        visual.addEventListener("pointerleave", () => {
            sphere.style.transform = "";
        });
    }

    /* -----------------------------------------------------
       5. LEVER DE SOLEIL — SECTION JUDO
       ----------------------------------------------------- */

    const updateSunrise = () => {
        if (!aboutSection) return;

        const sectionBounds =
            aboutSection.getBoundingClientRect();

        const sectionHeight =
            sectionBounds.height;

        const viewportHeight =
            window.innerHeight;

        if (sectionHeight <= 0 || viewportHeight <= 0) return;

        // Progression pendant la traversée de la section
        const totalDistance =
            viewportHeight + sectionHeight;

        const travelledDistance =
            viewportHeight - sectionBounds.top;

        const progress = clamp(
            travelledDistance / totalDistance * 2
        );

        // Le soleil remonte progressivement de 100 % à 20 %
        const sunTop = 100 - progress * 80;

        // La lumière apparaît progressivement
        const sunOpacity = clamp(progress * 1.5);

        aboutSection.style.setProperty(
            "--sun-progress",
            progress.toFixed(3)
        );

        if (sunrise) {
            sunrise.style.top = `${sunTop}%`;
            sunrise.style.opacity = sunOpacity.toFixed(3);
        }
    };

    /* -----------------------------------------------------
       6. INITIALISATION
       ----------------------------------------------------- */

    updateScrollEffects();

    // Recalcule les effets après le chargement des ressources
    window.addEventListener("load", requestScrollUpdate, {
        once: true
    });
});
