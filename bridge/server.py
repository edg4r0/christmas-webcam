"""Optional loopback-only web server and virtual camera sink for JollyCam."""

import io
import mimetypes
import re
import secrets
from pathlib import Path

import numpy as np
from aiohttp import WSMsgType, web
from PIL import Image

HOST = "127.0.0.1"
PORT = 8765
SIZE = (1280, 720)
DIST = Path(__file__).resolve().parents[1] / "dist"


def open_camera():
    import pyvirtualcam

    return pyvirtualcam.Camera(width=SIZE[0], height=SIZE[1], fps=30)


def decode_frame(data):
    with Image.open(io.BytesIO(data), formats=("JPEG",)) as image:
        if image.size != SIZE:
            raise ValueError("Unexpected frame dimensions")
        return np.asarray(image.convert("RGB"))


@web.middleware
async def local_only(request, handler):
    # Check the actual listener as well as Host to reject DNS rebinding.
    host, port = request.transport.get_extra_info("sockname")[:2]
    authority = f"{HOST}:{port}"
    if (host != HOST or request.remote != HOST
            or request.headers.getall("Host", []) != [authority]):
        raise web.HTTPForbidden()
    origins = request.headers.getall("Origin", [])
    if origins or request.path == "/bridge/feed":
        if origins != [f"http://{authority}"]:
            raise web.HTTPForbidden()
    response = await handler(request)
    response.headers.update({
        "Content-Security-Policy": "frame-ancestors 'none'",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
    })
    return response


def create_app(dist=DIST, camera_factory=open_camera):
    dist = dist.resolve()
    # A page left open from an old process must never stream to a new listener.
    nonce = secrets.token_urlsafe(32)
    marker = f'<meta name="jollycam-bridge" content="{nonce}">'
    page = (dist / "index.html").read_text(encoding="utf-8").replace(
        "</head>", marker + "</head>", 1)
    active = None

    async def index(request):
        return web.Response(text=page, content_type="text/html",
                            headers={"Cache-Control": "no-store"})

    async def asset(request):
        path = request.match_info["asset"]
        if not re.fullmatch(r"[A-Za-z0-9_.\-/]+", path):
            raise web.HTTPNotFound()
        if any(part.startswith(".") or not part for part in path.split("/")):
            raise web.HTTPNotFound()
        file = (dist / path).resolve()
        if not file.is_relative_to(dist) or not file.is_file():
            raise web.HTTPNotFound()
        return web.FileResponse(file)

    async def feed(request):
        nonlocal active
        if request.raw_path != "/bridge/feed":
            raise web.HTTPForbidden()
        ws = web.WebSocketResponse(compress=False, max_msg_size=2_000_000,
                                   receive_timeout=15)
        await ws.prepare(request)
        if active is not None:
            await ws.send_str("busy")
            await ws.close()
            return ws
        active = ws
        try:
            with camera_factory() as camera:
                await ws.send_json({"device": camera.device, "nonce": nonce})
                async for message in ws:
                    if message.type != WSMsgType.BINARY:
                        break
                    camera.send(decode_frame(message.data))
                    # Request one new frame at a time to keep latency bounded.
                    await ws.send_str("ok")
        except (TimeoutError, ConnectionError):
            pass
        except Exception as error:
            print(f"Virtual camera failed: {error}")
            if not ws.closed:
                await ws.send_str("failed")
        finally:
            active = None
            await ws.close()
        return ws

    async def shutdown(app):
        if active is not None:
            await active.close(code=1001)

    # Windows system associations can map these types to text/plain.
    mimetypes.add_type("text/javascript", ".js")
    mimetypes.add_type("application/wasm", ".wasm")
    app = web.Application(middlewares=[local_only])
    app.on_shutdown.append(shutdown)
    app.router.add_get("/", index)
    app.router.add_get("/index.html", index)
    app.router.add_get("/bridge/feed", feed, allow_head=False)
    app.router.add_get("/{asset:.*}", asset)
    return app


if __name__ == "__main__":
    if not (DIST / "index.html").is_file():
        raise SystemExit("Run npm run build in the project folder first.")
    web.run_app(create_app(), host=HOST, port=PORT)
