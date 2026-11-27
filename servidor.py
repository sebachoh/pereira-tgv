#!/usr/bin/env python3
"""Servidor local para «Pereira en TGV M».

Sirve la carpeta desde la que se lanza y pide al navegador que no guarde nada en caché,
para que cada recarga muestre siempre la última versión de los archivos.

    python3 servidor.py [puerto]
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class SinCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def log_message(self, fmt, *args):  # silencio: solo molestaría en la terminal
        pass


if __name__ == "__main__":
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    servidor = ThreadingHTTPServer(("127.0.0.1", puerto), partial(SinCache))
    print(f"Pereira en TGV M · http://localhost:{puerto}/  (Ctrl+C para salir)")
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
