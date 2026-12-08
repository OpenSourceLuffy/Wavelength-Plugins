// Sleep timer - a Wavelength page plugin: a "Sleep" button under Now Playing; pick how long, and the radio stops then.
(() => {
  const me = wavelength.plugin(document.currentScript.dataset.plugin);
  const choices = String(me.settings.choices || "15, 30, 45, 60, 90").split(",").map((x) => parseInt(x, 10)).filter((x) => x > 0 && x <= 600);
  const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="currentColor"/></svg>';
  let endsAt = 0, timer = null, menu = null;
  const btn = wavelength.addButton({ id: "sleepBtn", label: "Sleep", icon, onClick: () => (menu ? closeMenu() : openMenu()) });
  const label = (t) => { btn.querySelector("span").textContent = t; };
  const left = () => Math.max(0, endsAt - Date.now());
  const mmss = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  function tick() {
    if (!endsAt) return;
    if (left() <= 0) { cancel(); if (wavelength.playing()) { wavelength.stop(); wavelength.toast("Sleep timer: the radio stopped. Good night."); } return; }
    label(`Sleep ${mmss(left())}`);
  }
  function start(min) {
    endsAt = Date.now() + min * 60000; btn.classList.add("on");
    clearInterval(timer); timer = setInterval(tick, 1000); tick();
    wavelength.toast(`The radio stops in ${min} minutes.`);
  }
  function cancel() { endsAt = 0; clearInterval(timer); btn.classList.remove("on"); label("Sleep"); }
  function openMenu() {
    menu = document.createElement("div"); menu.className = "sleep-menu"; menu.setAttribute("role", "menu");
    menu.innerHTML = choices.map((m) => `<button role="menuitem" data-min="${m}">${m} min</button>`).join("")
      + (endsAt ? `<button role="menuitem" data-min="0">Turn off</button>` : "");
    menu.onclick = (e) => { const b = e.target.closest("[data-min]"); if (!b) return; +b.dataset.min ? start(+b.dataset.min) : cancel(); closeMenu(); };
    btn.after(menu);
  }
  function closeMenu() { if (menu) menu.remove(); menu = null; }
})();
