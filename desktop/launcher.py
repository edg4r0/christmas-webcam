"""Desktop controller for the bundled loopback server."""
import asyncio
import updates
import threading
from queue import Queue
import os
from pathlib import Path
import subprocess
import sys
import tkinter as tk
from tkinter import messagebox
import webbrowser

from aiohttp import web
from server import HOST, PORT, create_app

URL = f"http://{HOST}:{PORT}/"
ROOT = Path(sys._MEIPASS) if getattr(sys, "frozen", False) else Path(__file__).resolve().parents[1]


def preview():
    # Use the installed browser for camera permissions and GPU acceleration.
    paths = []
    if sys.platform == "win32":
        for var in ("ProgramFiles", "ProgramFiles(x86)", "LOCALAPPDATA"):
            if os.getenv(var):
                for exe in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
                    paths.append(Path(os.environ[var]) / exe)
    elif sys.platform == "darwin":
        for name in ("Google Chrome", "Microsoft Edge"):
            paths.append(Path(f"/Applications/{name}.app/Contents/MacOS/{name}"))
    for exe in paths:
        if exe.is_file():
            try:
                subprocess.Popen([str(exe), "--app=" + URL])
                return
            except OSError:
                continue
    if not webbrowser.open(URL):
        messagebox.showinfo("Open JollyCam", f"Visit {URL} in Chrome or Edge.")


async def launch():
    check = "--self-test" in sys.argv
    runner = web.AppRunner(create_app(ROOT / "dist"))
    await runner.setup()
    try:
        await web.TCPSite(runner, HOST, PORT).start()
        if check:
            import pyvirtualcam
            from aiohttp import ClientSession
            async with ClientSession() as client:
                async with client.get(URL) as response:
                    if 'name="jollycam-bridge"' not in await response.text():
                        raise RuntimeError("Missing bridge marker")
            return
        root = tk.Tk()
        root.title("JollyCam")
        root.configure(bg="#182234", padx=24, pady=22)
        root.resizable(False, False)
        for text, size in [
            ("JollyCam is running", 19),
            ("1. Choose your physical webcam in the preview.\n2. Select Use in calls → Start virtual camera.\n3. Choose OBS Virtual Camera in Zoom.", 12),
            ("Keep this window and the preview open.\nQuit OBS before starting the output.", 11),
        ]:
            tk.Label(root, text=text, justify="left", bg="#182234", fg="white",
                     font=("Arial", size)).pack(anchor="w", pady=7)
        messages = Queue()
        status = tk.StringVar(value=f"v{updates.VERSION}")
        tk.Label(root, textvariable=status, fg="#c5e8db", bg="#182234").pack(anchor="w")
        done = asyncio.Event()
        restart = None
        enabled = getattr(sys, "frozen", False) and not (updates.CACHE / "disabled").exists()

        def download():
            try:
                tag = updates.stage(lambda msg: messages.put(("progress", msg)))
                messages.put(("ready", tag) if tag else ("result", "Up to date"))
            except Exception:
                messages.put(("result", "Update failed · check your connection and retry"))

        def check_updates():
            check_button.configure(state="disabled")
            status.set(f"v{updates.VERSION} · Checking for updates…")
            threading.Thread(target=download, daemon=True).start()

        def install(tag):
            nonlocal restart
            if messagebox.askokcancel("Install " + tag,
                    "Restart JollyCam now? This stops virtual camera output. Save any recording first."):
                restart = tag
                done.set()

        check_button = tk.Button(root, text="Check for updates", command=check_updates)
        if enabled:
            check_button.pack(anchor="w", pady=5)
            check_updates()
        elif getattr(sys, "frozen", False):
            status.set(f"v{updates.VERSION} · Updates disabled")
        tk.Button(root, text="Open preview", command=preview).pack(side="left", pady=12)
        tk.Button(root, text="Stop and quit", command=done.set).pack(side="right")
        root.protocol("WM_DELETE_WINDOW", done.set)
        root.update()
        preview()
        while not done.is_set():
            while not messages.empty():
                event, value = messages.get_nowait()
                if event == "ready":
                    check_button.configure(text="Install and restart", state="normal",
                                           command=lambda tag=value: install(tag))
                    value += " ready"
                elif event == "result":
                    check_button.configure(state="normal")
                status.set(f"v{updates.VERSION} · {value}")
            root.update()
            await asyncio.sleep(.04)
        root.destroy()
        return restart
    finally:
        await runner.cleanup()


if __name__ == "__main__":
    try:
        switched = False
        if getattr(sys, "frozen", False) and "--self-test" not in sys.argv:
            try:
                switched = updates.switch()
            except OSError:
                pass
        while not switched:
            requested = asyncio.run(launch())
            if not requested:
                break
            # The old server must release its port before the new self-test.
            try:
                switched = updates.switch(requested)
            except OSError:
                switched = False
            if not switched:
                messagebox.showerror("JollyCam", "The update could not start. Reopening this version.")
    except OSError as exc:
        if "--self-test" in sys.argv:
            raise
        messagebox.showerror("JollyCam", f"Could not start the local server. Close any other JollyCam window and try again.\n{exc}")
