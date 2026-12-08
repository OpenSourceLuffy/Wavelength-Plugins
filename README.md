# Wavelength plugins

Plugins for [Wavelength](https://github.com/OpenSourceLuffy/Wavelength), the self-hosted radio. This repository is
Wavelength's official plugin source: every radio lists it under **Settings → Plugins → Sources** to start with.

| Plugin | | What it does |
|---|---|---|
| [Sleep timer](plugins/sleep-timer) | Page | A **Sleep** button under Now Playing: the radio stops after 15, 30, 45... minutes. |
| [GTA mode](plugins/gta-mode) | Page | For GTA radio rips: the GTA games' themes and Match the Game, GTA VI / GTA V first with the older games under Classics, GTA wording, "GTA Radio" as the name. No GTA logo: upload your own. |
| [Play history](plugins/play-history) | Page + server | Notes every song the radio plays to someone, on every station; a **History** button under Now Playing lists them. |

## Installing a plugin

In Wavelength: **Settings → Plugins → Available**, then **Install**. A page plugin shows up when the page is reloaded.
A plugin with a server part needs **Restart now**, which shows at the top of the Plugins screen. Each plugin can be
switched off, set up (**Settings**), updated and uninstalled from the **Installed** tab.

By hand: unzip a plugin into the radio's cache, as `cache/plugins/<id>/` with its `plugin.json` inside, and restart
the radio.

> **Server plugins run on the radio itself**, as Python, with the same access the radio has: your music, its cache,
> your network. Only install them from authors you trust, the same as Jellyfin plugins. Page plugins run in each
> listener's browser. If one breaks the page, open it as `http://<radio>/?safe=1`: plugins and custom code are left
> out, so you can switch the broken one off.

## Writing a plugin

Copy [`template/`](template) and rename it. A plugin is a folder with a `plugin.json`:

```json
{
  "id": "my-plugin",
  "name": "My plugin",
  "version": "0.1.0",
  "description": "What it does.",
  "author": "you",
  "url": "https://github.com/you/your-repo",
  "min_wavelength": "1.0.0",
  "page": { "js": ["plugin.js"], "css": ["plugin.css"] },
  "server": "server.py",
  "settings": [
    { "key": "greeting", "label": "Greeting", "type": "text", "default": "Hello", "help": "Shown under the field" }
  ]
}
```

- `defaults` (optional) sets defaults your own settings always override:
  - `brand_name`: the radio's name;
  - `dj_over_max`: 4–12, how far the DJ may talk into a song without timed lyrics;
  - `words`: `{"like-one": "like the game", "like-all": "like the games"}`.

  A plugin can be only this.
- `id` must match the folder name. It can use lowercase letters, numbers and dashes.
- `page`, `server` or both. A plugin needs at least one of them.
- `settings` appear under the plugin's **Settings** button. Each has a `type`:
  - `text` or `number`;
  - `bool`, which shows a switch;
  - `select`, which needs `"options": [...]`;
  - `secret`, which is never sent to the page and shows as a password field.

### The page part

The radio adds the plugin's `css` to the page and runs its `js` after the page's own script. Every event listener
gets a plain object, and a plugin that throws an error is logged without stopping the page.

```js
const me = wavelength.plugin(document.currentScript.dataset.plugin);  // { id, name, version, settings, api(path, options) }

wavelength.on("ready", () => {});         // the page and every plugin have loaded
wavelength.on("song", (s) => {});         // what's playing changed: { title, artist, album, art, station, station_id, collection, podcast }
wavelength.on("station", (st) => {});     // another station was picked
wavelength.on("play", () => {}); wavelength.on("pause", () => {});
wavelength.on("stations", () => {});      // the station list was refreshed

wavelength.stations();  wavelength.station();  wavelength.nowPlaying();  wavelength.playing();
wavelength.play("station-id");  wavelength.stop();
wavelength.toast("A short message");
wavelength.addThemes([{ id: "neon", name: "Neon theme", short: "Neon", collection: "My Collection" }]);  // colours: your CSS, [data-theme="neon"] { --bg: …; }
wavelength.setThemeMatch({ name: "Match the Collection", note: "…", pick: (station) => "neon" });   // the "Match" card
wavelength.setShelves((stations) => [{ section: "Classics", title: "My shelf", test: (s) => s.game === "X" }]);   // the home page's rows
wavelength.addButton({ id, label, icon: "<svg …>", onClick });   // a button under Now Playing's controls
me.api("/ping").then((r) => r.json());   // the plugin's own server routes (POST and other changes send the radio's password)
```

Style with the theme's colours so the plugin fits every theme: `var(--bg)`, `var(--bg-2)`, `var(--card)`,
`var(--ink)`, `var(--ink-2)`, `var(--line)`, `var(--accent)` and `var(--on-accent)`.

### The server part

`server.py` is loaded once, when the radio starts. Its `setup(radio)` is called with:

```python
def setup(radio):
    radio.id, radio.version, radio.data_dir   # data_dir: cache/plugin-data/<id> - kept when the plugin is updated or removed
    radio.settings()                          # this plugin's settings, secrets included
    radio.log("a line in the radio's log")

    @radio.on("song")        # a new song on a station someone's listening to
    def song(d): ...         # { station, station_id, collection, title, artist, album, year, is_song, length, art, listeners }
    @radio.on("listener")    # { station, station_id, change: "joined" | "left", listeners, who }
    def listener(d): ...
    @radio.on("report")      # "Report a problem": { station, who, note }
    def report(d): ...

    @radio.route("/recent")                     # GET /api/plugin/<id>/recent
    def recent(req): return {"songs": []}       # a dict / list (sent as JSON), a str, bytes, or (status, content type, body)
    @radio.route("/clear", methods=("POST",))   # anything but GET needs the radio's password when one is set
    def clear(req): ...                         # req: { method, path, query, headers, body, json }

    radio.every(60, lambda: ...)                # every minute (at least 5 s), in its own thread
    radio.stations(); radio.now_playing("station-id"); radio.listeners()
```

Each event and route runs in its own thread, so take a lock around shared files. Use the standard library only, or
put pure-Python packages in a `lib/` folder next to `server.py`. If `setup` raises an error, the plugin shows
**Didn't start** with the error, and the radio carries on without it.

## Publishing

`index.json` is what Wavelength reads. `build.py` makes it:

```sh
python3 build.py      # zips each plugins/<id> into dist/ and writes index.json (with each zip's sha256)
```

Bump a plugin's `version` when you change it, so radios offer **Update**. Then run `build.py` and commit `dist/` and
`index.json`. A check on every push fails if you forget.

Your own source works the same way: host an `index.json` anywhere, in this format, and add its address under
**Sources**:

```json
{ "name": "My plugins", "plugins": [
  { "id": "my-plugin", "name": "My plugin", "version": "0.1.0", "description": "…", "author": "you",
    "page": true, "server": false, "min_wavelength": "1.0.0",
    "download": "dist/my-plugin-0.1.0.zip", "sha256": "…" } ] }
```

`download` can be a full address or one relative to the `index.json`. `sha256` is optional but checked when given.

## License

MIT, see [LICENSE](LICENSE).
