"use strict";

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("darkhanFullscreen")) return;

    const footer = document.querySelector(".footer-nav");

    if (!footer) return;

    const button = document.createElement("button");

    button.id = "darkhanFullscreen";
    button.type = "button";
    button.className = "btn darkhan-fullscreen-btn";
    button.textContent = "⛶ Толық экран";

    const next = document.getElementById("next");

    if (next) {
        next.before(button);
    } else {
        footer.appendChild(button);
    }

    button.addEventListener("click", async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            console.error("Толық экран қатесі:",error);
            alert("Толық экран ашылмады. F11 пернесін пайдаланып көр.");
        }
    });

    document.addEventListener("fullscreenchange", () => {
        button.textContent = document.fullscreenElement
            ? "⤢ Шығу"
            : "⛶ Толық экран";
    });
});