// GTA mode - a Wavelength page plugin: the GTA games' themes (colours in gta-mode.css), "Match the Game", and the
// home page's shelves - GTA VI and GTA V first, the older games under Classics. The name, wording and the DJ's 10 s
// are this plugin's "defaults" in plugin.json.
(() => {
  // [theme id, the collection (game) it's for, its short name on the card]
  const GAMES = [["gta6", "GTA VI"], ["gta5", "GTA V"], ["eflc", "GTA IV Episodes from Liberty City", "Episodes from LC"],
    ["gta4", "GTA IV"], ["vcs", "GTA Vice City Stories"], ["lcs", "GTA Liberty City Stories"], ["sa", "GTA San Andreas"],
    ["vc", "GTA Vice City"], ["gta3", "GTA III"], ["gta2", "GTA II"], ["gta1", "GTA", "GTA (1997)"]];
  const THEME_OF = Object.fromEntries(GAMES.map(([id, game]) => [game, id]));

  wavelength.addThemes(GAMES.map(([id, game, short]) => ({ id, name: `${game} theme`, short: short || game, collection: game })));
  wavelength.setThemeMatch({ name: "Match the Game", note: "The theme of the playing station's game", pick: (st) => THEME_OF[st.game] });

  const NEW = ["GTA VI", "GTA V"];
  wavelength.setShelves((stations) => {
    const classics = [...new Map(stations.filter((s) => !NEW.includes(s.game)).map((s) => [s.game, s.year || 0])).entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return [
      { section: "GTA VI", title: "Stations", test: (s) => s.game === "GTA VI" && s.kind !== "podcast" },   // (music and talk together)
      { section: "GTA VI", title: "Podcasts", test: (s) => s.game === "GTA VI" && s.kind === "podcast" },
      { section: "GTA V", title: "Stations", test: (s) => s.game === "GTA V" && s.kind !== "podcast" },
      // (the older games: a shelf each, newest first)
      ...classics.map(([g, y]) => ({ section: "Classics", title: g + (y ? ` (${y})` : ""), test: (s) => s.game === g && s.kind !== "podcast", collection: g, year: y || "" })),
    ];
  });
})();
