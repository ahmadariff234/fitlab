"""FitLab — jalankan dengan python main.py"""
import os
import sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import webbrowser
import urllib.request

ROOT = Path(__file__).resolve().parent / "dist"
class Site(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".mjs": "text/javascript", ".js":"text/javascript", ".wasm":"application/wasm",
                      ".csv":"text/csv; charset=utf-8", ".task":"application/octet-stream"}
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def list_directory(self):
        return self.send_error(404)
    def end_headers(self):
        self.send_header("Permissions-Policy", "camera=(self), microphone=()")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()
    def log_message(self, *args):
        pass

if __name__ == "__main__":
    import hashlib
    model = ROOT / "vendor" / "outfit.tflite"
    digest = "c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0"
    if not model.exists() or hashlib.sha256(model.read_bytes()).hexdigest() != digest:
        parts = ROOT.parent / "model-parts"
        data = b"".join((parts / f"outfit-{i:02d}").read_bytes() for i in range(3))
        if hashlib.sha256(data).hexdigest() != digest:
            raise SystemExit("Model tidak lengkap. Semak folder model-parts.")
        model.write_bytes(data)
    for port in range(8765,8780):
        url=f"http://127.0.0.1:{port}/"
        try:
            server=ThreadingHTTPServer(("127.0.0.1",port),Site)
            break
        except OSError:
            try:
                with urllib.request.urlopen(url+"size.mjs",timeout=0.5) as resp:
                    if resp.read()==(ROOT/"size.mjs").read_bytes():
                        print("FitLab sudah aktif di",url)
                        if "--no-browser" not in sys.argv: webbrowser.open(url)
                        sys.exit()
            except OSError:
                continue
    else:
        raise SystemExit("Tiada port kosong untuk FitLab.")
    print("FitLab",url,"  |  Ctrl+C untuk berhenti",flush=True)
    if "--no-browser" not in sys.argv: webbrowser.open(url)
    with server:
        try: server.serve_forever()
        except KeyboardInterrupt: pass
