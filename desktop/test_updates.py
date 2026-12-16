import hashlib
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import updates


class Updates(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        cache = patch.object(updates, "CACHE", Path(temp.name))
        cache.start()
        self.addCleanup(cache.stop)
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w") as archive:
            archive.writestr(updates.EXE.as_posix(), "test")
        self.data = data.getvalue()
        self.asset = dict(name=updates.NAME, size=len(self.data),
                          digest="sha256:" + hashlib.sha256(self.data).hexdigest(),
                          browser_download_url=f"https://github.com/{updates.REPO}/releases/download/v1.10.0/{updates.NAME}")

    def stage(self, progress=None):
        meta = dict(tag_name="v1.10.0", assets=[self.asset], draft=False, prerelease=False)
        with patch.object(updates, "fetch", side_effect=[io.BytesIO(json.dumps(meta).encode()), io.BytesIO(self.data)]):
            return updates.stage(progress)

    def test_stage_and_switch(self):
        log = []
        self.assertEqual(self.stage(log.append), "v1.10.0")
        self.assertIn("100%", log[-2])
        self.assertEqual(self.stage(), "v1.10.0")
        self.assertTrue((updates.CACHE / "v1.10.0" / updates.EXE).exists())
        with patch.object(subprocess, "run") as probe, patch.object(subprocess, "Popen") as start:
            self.assertFalse(updates.switch("v1.9.0"))
            probe.assert_not_called()
            probe.side_effect = subprocess.CalledProcessError(1, "probe")
            self.assertFalse(updates.switch())
            start.assert_not_called()
            probe.side_effect = None
            self.assertTrue(updates.switch("v1.10.0"))
            start.assert_called_once()

    def test_bad_digest(self):
        self.asset["digest"] = "sha256:" + "0"*64
        with self.assertRaises(ValueError):
            self.stage()
        self.assertFalse(updates.switch())

    def test_version(self):
        for tag in ("v"+updates.VERSION, "v1.0.0", "../v9.0.0", "v3.0.0-alpha"):
            self.assertFalse(updates.newer(tag))
