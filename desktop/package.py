"""Run from repository root after the Vite build."""
import importlib.metadata
from pathlib import Path
import platform
import subprocess
import sys
import zipfile

target = sys.argv[1]
mac = platform.system() == "Darwin"
out = Path("build/desktop")
out.mkdir(parents=True, exist_ok=True)
notices = out / "notices"
notices.mkdir(exist_ok=True)
for pkg in importlib.metadata.distributions():
    for f in pkg.files or []:
        if f.name.lower().startswith(("license", "copying", "notice")) and ".dist-info/" in str(f):
            (notices / (pkg.name + "-" + f.name)).write_bytes(f.locate().read_bytes())
subprocess.run([
    sys.executable, "-m", "PyInstaller", "--noconfirm", "--windowed",
    "--name", "JollyCam", "--paths", "bridge", "--distpath", str(out),
    "--workpath", "build/work", "--specpath", str(out),
    "--add-data", str(Path("dist").resolve()) + ":dist",
    "--add-data", str(notices.resolve()) + ":notices",
    "--collect-all", "pyvirtualcam", "--hidden-import", "PIL.JpegImagePlugin",
    "desktop/launcher.py"
], check=True)
app = out / ("JollyCam.app" if mac else "JollyCam")
exe = app / ("Contents/MacOS/JollyCam" if mac else "JollyCam.exe")
subprocess.run([str(exe), "--self-test"], check=True, timeout=60)
archive = out / f"JollyCam-{target}.zip"
if mac:
    subprocess.run(["ditto", "-c", "-k", "--keepParent", str(app), str(archive)], check=True)
else:
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as z:
        for f in app.rglob("*"):
            if f.is_file():
                z.write(f, f.relative_to(out))
with zipfile.ZipFile(archive, "a") as z:
    z.write("desktop/START-HERE.txt", "START-HERE.txt")
