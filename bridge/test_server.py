"""Loopback integration tests. No physical camera or OBS installation needed."""

import io
import re
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path

from aiohttp import WSServerHandshakeError
from aiohttp.test_utils import TestClient, TestServer
from PIL import Image
from yarl import URL

from server import SIZE, create_app


class BridgeTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        (root / "index.html").write_text("<head></head>")
        (root / "test.wasm").write_bytes(b"fixture")
        self.frames = []
        self.active = False
        self.device = "Test camera"
        self.client = TestClient(TestServer(create_app(root, self.fake_camera)))
        await self.client.start_server()
        self.addAsyncCleanup(self.client.close)
        self.origin = str(self.client.make_url("/").origin())

    @contextmanager
    def fake_camera(self):
        self.active = True
        try:
            yield self
        finally:
            self.active = False

    def send(self, frame):
        self.frames.append(frame)

    async def connect(self):
        return await self.client.ws_connect("/bridge/feed", origin=self.origin)

    async def test_frames_and_release(self):
        page = await self.client.get("/")
        nonce = re.search(r'jollycam-bridge" content="([^"]+)', await page.text())[1]
        self.assertEqual(page.headers["X-Frame-Options"], "DENY")
        self.assertFalse(self.active)
        ws = await self.connect()
        self.assertEqual(await ws.receive_json(), {"nonce": nonce, "device": self.device})
        other = await self.connect()
        self.assertEqual(await other.receive_str(), "busy")
        await other.close()
        self.assertTrue(self.active)
        jpeg = io.BytesIO()
        Image.new("RGB", SIZE, "red").save(jpeg, format="JPEG")
        await ws.send_bytes(jpeg.getvalue())
        self.assertEqual(await ws.receive_str(), "ok")
        frame, = self.frames
        self.assertEqual(frame.shape, (720, 1280, 3))
        self.assertGreater(frame[0, 0, 0], 250)
        self.assertEqual(frame[0, 0, 2], 0)
        await ws.close()
        self.assertFalse(self.active)

    async def test_wrong_resolution_is_rejected(self):
        ws = await self.connect()
        await ws.receive_json()
        jpeg = io.BytesIO()
        Image.new("RGB", (8, 8)).save(jpeg, format="JPEG")
        await ws.send_bytes(jpeg.getvalue())
        self.assertEqual(await ws.receive_str(), "failed")
        await ws.close()
        self.assertFalse(self.frames)
        self.assertFalse(self.active)

    async def test_origin_and_host(self):
        for origin in (None, "null", "https://example.com", "http://127.0.0.1:1"):
            with self.assertRaises(WSServerHandshakeError) as caught:
                await self.client.ws_connect("/bridge/feed", origin=origin)
            self.assertEqual(caught.exception.status, 403)
        response = await self.client.get("/", headers={"Host": "example.com"})
        self.assertEqual(response.status, 403)
        self.assertFalse(self.active)

    async def test_files(self):
        response = await self.client.get("/test.wasm")
        self.assertEqual(response.content_type, "application/wasm")
        for path in ("/secret", "/.hidden", "/%2e%2e%5csecret"):
            response = await self.client.get(URL(path, encoded=True))
            self.assertEqual(response.status, 404)
