"""Launch a prebuilt JollyCam on localhost using only Python's standard library."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


class StudioFiles(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".wasm": "application/wasm", ".js": "text/javascript"}

    def end_headers(self):
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        super().end_headers()


if __name__ == "__main__":
    dist = Path(__file__).resolve().parent / "dist"
    if not (dist / "index.html").is_file():
        raise SystemExit("Build JollyCam with npm ci and npm run build first.")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(StudioFiles, directory=dist)) as server:
        url = f"http://127.0.0.1:{server.server_port}/"
        print(f"Open {url} and press Start camera. Press Ctrl+C here to quit.", flush=True)
        webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
