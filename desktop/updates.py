"""Stage a verified stable release beside the current installation."""
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import ssl
import subprocess
import sys
import tempfile
from urllib.request import Request, urlopen
import zipfile

import certifi

VERSION = "1.2.0"
REPO = "edg4r0/christmas-webcam"
MAC = sys.platform == "darwin"
TARGET = ("macOS-Apple-Silicon" if platform.machine() == "arm64" else "macOS-Intel") if MAC else "Windows-x64"
NAME = f"JollyCam-{TARGET}.zip"
BASE = Path.home() / "Library/Application Support" if MAC else Path(os.environ.get("LOCALAPPDATA", Path.home()))
CACHE = BASE / "JollyCam" / TARGET
EXE = Path("JollyCam.app/Contents/MacOS/JollyCam" if MAC else "JollyCam/JollyCam.exe")


def newer(tag):
    return bool(re.fullmatch(r"v[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}", tag)) and (
        tuple(map(int, tag[1:].split("."))) > tuple(map(int, VERSION.split("."))))


def fetch(url):
    return urlopen(Request(url, headers={"User-Agent": "JollyCam/" + VERSION}),
                   context=ssl.create_default_context(cafile=certifi.where()), timeout=20)


def stage(progress=None):
    with fetch(f"https://api.github.com/repos/{REPO}/releases/latest") as response:
        data = json.load(response)
    tag = data["tag_name"]
    if data["draft"] or data["prerelease"] or not newer(tag):
        return None
    asset = next(a for a in data["assets"] if a["name"] == NAME)
    url = f"https://github.com/{REPO}/releases/download/{tag}/{NAME}"
    if (asset["browser_download_url"] != url or not 0 < asset["size"] <= 500_000_000
            or not re.fullmatch("sha256:[a-f0-9]{64}", asset["digest"])):
        raise ValueError("Unexpected release metadata")
    CACHE.mkdir(parents=True, exist_ok=True)
    if (CACHE / tag / EXE).is_file() and (CACHE / tag / ".verified").is_file():
        if (CACHE / tag / ".verified").read_text() == asset["digest"]:
            return tag
    with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
        root = Path(tmp)
        archive = root / NAME
        digest = hashlib.sha256()
        percent = -1
        with fetch(url) as response, archive.open("wb") as out:
            while block := response.read(256 * 1024):
                if out.tell() + len(block) > asset["size"]:
                    raise ValueError("Unexpected size")
                digest.update(block)
                out.write(block)
                value = out.tell() * 100 // asset["size"]
                if progress and value != percent:
                    percent = value
                    progress(f"Downloading {tag} · {percent}%")
        if progress:
            progress("Verifying and unpacking…")
        if archive.stat().st_size != asset["size"] or "sha256:" + digest.hexdigest() != asset["digest"]:
            raise ValueError("Checksum mismatch")
        dest = root / "app"
        dest.mkdir()
        with zipfile.ZipFile(archive) as z:
            if any(Path(n).is_absolute() or ".." in Path(n).parts for n in z.namelist()):
                raise ValueError("Unsafe path")
            if MAC:
                subprocess.run(["/usr/bin/ditto", "-x", "-k", str(archive), str(dest)], check=True)
            else:
                z.extractall(dest)
        if not (dest / EXE).is_file():
            raise ValueError("Missing program")
        (dest / ".verified").write_text(asset["digest"])
        dest.rename(CACHE / tag)
    return tag


def switch(requested=None):
    # Probe the replacement before handing off. The original stays intact.
    if not CACHE.is_dir() or (CACHE / "disabled").exists():
        return False
    tags = sorted((d.name for d in CACHE.iterdir() if newer(d.name)),
                  key=lambda t: tuple(map(int, t[1:].split("."))), reverse=True)
    for tag in tags:
        if requested is not None and requested != tag:
            continue
        exe = CACHE / tag / EXE
        env = dict(os.environ, PYINSTALLER_RESET_ENVIRONMENT="1")
        try:
            subprocess.run([str(exe), "--self-test"], env=env, check=True, timeout=60)
            subprocess.Popen([str(exe)], env=env)
            return True
        except (OSError, subprocess.SubprocessError):
            continue
    return False
