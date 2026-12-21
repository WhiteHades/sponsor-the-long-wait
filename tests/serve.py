"""Serve app/ for the tests (http.server's queue of 5 drops connections under load). python tests/serve.py PORT"""
import functools, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Server(ThreadingHTTPServer):
    request_queue_size = 256


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


Server(("127.0.0.1", int(sys.argv[1])), functools.partial(Quiet, directory=str(Path(__file__).parents[1] / "app"))).serve_forever()
