const observer = new IntersectionObserver(
    (entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("visible");
                observer.unobserve(entry.target);
            }
        });
    },
    { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
const progress = document.getElementById("progress");
function updateProgress() {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
}
addEventListener("scroll", updateProgress, { passive: true });
updateProgress();
const menu = document.getElementById("menu"),
    nav = document.getElementById("nav");
menu.addEventListener("click", () => nav.classList.toggle("open"));
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));
const visual = document.querySelector(".visual"),
    sphere = document.querySelector(".sphere");
if (matchMedia("(pointer:fine)").matches) {
    visual.addEventListener("mousemove", (e) => {
        const r = visual.getBoundingClientRect(),
            x = (e.clientX - r.left) / r.width - 0.5,
            y = (e.clientY - r.top) / r.height - 0.5;
        sphere.style.transform = `rotateX(${-y * 14}deg) rotateY(${x * 18}deg)`;
    });
    visual.addEventListener("mouseleave", () => (sphere.style.transform = ""));
}
