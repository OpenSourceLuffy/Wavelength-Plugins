"""The server part: loaded once when the radio starts, with full access to it. Remove "server" from plugin.json if
you don't need it. Standard library only - or put pure-Python packages in a "lib" folder next to this file."""


def setup(radio):
    @radio.on("listener")
    def listener(d):
        radio.log(f"{d['station']}: {d['change']} ({d['listeners']} now)")

    @radio.route("/ping")   # (answered at /api/plugin/my-plugin/ping)
    def ping(req):
        return {"answer": f"pong - {len(radio.stations())} stations, {sum(radio.listeners().values())} listening"}
