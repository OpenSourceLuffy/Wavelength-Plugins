// The page part: runs in each listener's browser, after the page. Remove "page" from plugin.json if you don't need it.
(() => {
  const me = wavelength.plugin(document.currentScript.dataset.plugin);   // (this plugin: its id, settings, api())
  wavelength.on("song", (song) => wavelength.toast(`${me.settings.greeting}: ${song.title} - ${song.artist}`));
  wavelength.addButton({ label: "Ping", onClick: async () => wavelength.toast((await (await me.api("/ping")).json()).answer) });
})();
