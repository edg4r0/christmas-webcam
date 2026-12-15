# Use JollyCam as a virtual webcam

This optional local server sends your finished 1280 × 720 video to a virtual camera at up to 30 fps. Choose that camera in Zoom, Meet, Teams, or another video app. Your meeting app handles the microphone.

## Set up a virtual camera

- **Windows** — Install [OBS Studio](https://obsproject.com/) with its Virtual Camera component.
- **macOS** — Install the current OBS Studio. Open OBS, click **Start Virtual Camera**, approve the camera extension if prompted, click **Stop Virtual Camera**, then quit OBS.
- **Linux** — Set up a writable [v4l2loopback](https://github.com/umlaeute/v4l2loopback) device. For browser video calls, enable the module's `exclusive_caps=1` option.

Only one program can drive OBS Virtual Camera at a time. Leave OBS closed when using this server.

## Start the local app

Use Python 3.11 or 3.12. From the repository root, build the web app if you don't already have a `dist` directory.

```sh
npm ci
npm run build
```

Install the Python dependencies once in a virtual environment.

**Windows PowerShell**

```powershell
py -3.12 -m venv bridge/.venv
.\bridge\.venv\Scripts\python.exe -m pip install -r bridge/requirements.txt
.\bridge\.venv\Scripts\python.exe bridge/server.py
```

**macOS or Linux**

```sh
python3 -m venv bridge/.venv
bridge/.venv/bin/python -m pip install -r bridge/requirements.txt
bridge/.venv/bin/python bridge/server.py
```

For future sessions, run only the last command. Rebuild after changing the web app.

1. Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/) on the same computer. Keep the terminal open.
2. Click **Start camera** and allow access to your physical webcam. Check the input in **Camera settings** if you see the virtual camera instead.
3. Choose **Use in calls → Start virtual camera**. Select the device JollyCam reports in your meeting app.
4. Keep JollyCam visible in a separate window. Browsers can suspend video or throttle background tabs.
5. When finished, choose **Use in calls → Stop virtual camera** or click **Stop camera**. Press Ctrl+C in the terminal to exit the server.

If the virtual camera fails to start, check the terminal for the driver error. Close any other program sending video to that device and retry. If the button is missing, check the URL and reload the page after restarting the server.

## Privacy and testing

The server listens on IPv4 loopback only. It checks the host, WebSocket origin and requested path. The page verifies the server session before sending frames. It sends rendered video to the local camera driver only while output is enabled. It saves no images or recordings. Programs with permission to read your virtual camera can receive the feed.

To exercise the local socket, origin checks and video conversion with a simulated camera, run this in the Python environment from the repository root.

```sh
python -m unittest discover -s bridge -v
```
