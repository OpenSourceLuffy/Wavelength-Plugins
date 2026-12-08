// Play history - the page part: a History button under Now Playing that lists what the radio played lately.
(() => {
  const me = wavelength.plugin(document.currentScript.dataset.plugin);
  const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 1 1-7.4 5M4 4v5h5M12 8v4.5l3 2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const when = (t) => new Date(t * 1000).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });
  let box = null;
  wavelength.addButton({ id: "historyBtn", label: "History", icon, onClick: open });
  async function open() {
    box = document.createElement("div"); box.className = "ph-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Play history");
    box.innerHTML = `<div class="ph-in"><div class="ph-top"><h2>Played lately</h2><button class="pill ghost" data-x>Done</button></div><ul class="ph-list"><li>Loading…</li></ul>
      <button class="pill ghost ph-clear" data-clear>Clear the history</button></div>`;
    box.onclick = async (e) => {
      if (e.target === box || e.target.closest("[data-x]")) close();
      if (e.target.closest("[data-clear]") && confirm("Clear the play history?")) { await me.api("/clear", { method: "POST" }); fill(); }
    };
    document.body.appendChild(box); fill();
  }
  async function fill() {
    const ul = box.querySelector(".ph-list");
    try {
      const d = await (await me.api("/recent?n=200")).json();
      ul.innerHTML = d.songs.length ? d.songs.map((s) => `<li>${s.art ? `<img src="${esc(s.art)}" alt="" loading="lazy">` : "<span></span>"}
        <div><b>${esc(s.title)}</b><small>${esc(s.artist)} · ${esc(s.station)}</small></div><time>${when(s.time)}</time></li>`).join("")
        : "<li>Nothing yet - songs show up here as they play to someone.</li>";
    } catch (e) { ul.innerHTML = "<li>Couldn't reach the radio.</li>"; }
  }
  function close() { if (box) box.remove(); box = null; }
})();
