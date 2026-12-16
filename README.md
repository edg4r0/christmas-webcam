# JollyCam 🎄

Turn your webcam into a Christmas photo booth. Try 50 looks, loop a video behind you or wear a tracked costume in a video call.

![JollyCam showing the scrollable Characters gallery](docs/jollycam.png)

## Windows and macOS

[Download the desktop release](https://github.com/edg4r0/christmas-webcam/releases/latest) for Windows x64, Apple silicon or Intel Macs. These are unsigned packages. See [START-HERE](desktop/START-HERE.txt) for setup.

Install [OBS Studio](https://obsproject.com/) for its virtual camera driver and quit OBS. Launch JollyCam, select your physical webcam and choose **Use in calls → Start virtual camera**. Select **OBS Virtual Camera** in Zoom. Keep the controller and preview open.

## Run from source

Use [Node.js 24 LTS](https://nodejs.org/) and a recent Chrome or Edge browser with WebGL enabled.

```sh
git clone https://github.com/edg4r0/christmas-webcam.git
cd christmas-webcam
npm ci
npm run dev
```

Open the localhost link printed in the terminal. Click **Start camera** and allow camera access. The first run downloads three MediaPipe models from Google and checks their SHA-256 digests. The browser loads models, fonts, and artwork from the same server as the app.

For a production build, run `npm run build` followed by `npm run preview`. The resulting `dist/` folder can also be served from a static HTTPS site. Camera access requires localhost or HTTPS. Opening the HTML file directly won’t work.

If you have a prebuilt download containing `dist/`, you can skip npm and run `python start.py` with Python 3.11 or newer. Use `python3` on macOS or Linux, or `py` on Windows.

## Choose a filter

Scroll through **Characters** or **Masks** and click a tile. The numbers on the active group show its keyboard shortcuts. Click the same tile again to remove it, or use **Reset** or **0** to clear all looks.

The first eight **Masks** are Round Specs, Knit Cap, Green Grouch, Happy Helper, Cranky Santa, Home Alone, Gift Dad and Silent Scream. Select Gift Dad or Silent Scream to activate a two-look group using keys 1 and 2. Silent Scream follows head movement and keeps its fixed expression.

| Key | Characters 1–6 | Characters 13–18 | Masks 9–14 | Masks 15–20 | Masks 21–26 |
| --- | --- | --- | --- | --- | --- |
| 1 | Santa | Grumpy Yeti | Santa Claus | Belsnickel | Krampus |
| 2 | Reindeer | Tinker Elf | Mrs. Claus | Snow Queen | Father Christmas |
| 3 | Elf | Scrooge | Ebenezer Scrooge | Toymaker Elf | Christmas Past |
| 4 | Snowman | Nutcracker | Nutcracker | St. Nicholas | Caroler |
| 5 | Gingerbread | Jack Frost | Jacob Marley | Sugar Plum | Haunted Toy |
| 6 | Party Specs | Sugar Plum Fairy | Ghost of Christmas Present (Yule Spirit) | Old Man Winter | Mall Santa |

| Key | Characters 7–12 | Characters 19–24 |
| --- | --- | --- |
| 1 | Cocoa Beanie | Polar Bear |
| 2 | Holly Wreath | Holly Fox |
| 3 | Tree Lights | Snow Penguin |
| 4 | Gift Box | Christmas Mouse |
| 5 | Candle Crown | Winter Owl |
| 6 | Jingle Bells | Santa Paws |

Open [Masks 15–20](https://jollycam.edortiz82.chatgpt.site/?pack=legends) for Belsnickel or [Masks](https://jollycam.edortiz82.chatgpt.site/?pack=masks) and try blinking, glancing sideways, lifting your eyebrows, smiling and opening your mouth. The masks follow your nose and move with your head. Tracking runs on your device. These are visual effects and cannot guarantee anonymity.

Use **Mask size** to expand the Christmas masks or gingerbread face. Use **Hat height** to adjust headwear. Drag right to raise it or use the adjacent Reset button to restore the default. Try **Toy Workshop**, **Dickens’ London** or **Midnight Express** for a new backdrop. See [art credits](public/credits.txt) for generated imagery.

[Preview the original 30 Christmas filters on a simulated face](docs/christmas-fit.png)

[See the eighteen Christmas masks blink, smile and turn](docs/mask-expressions.png)

Switching collections keeps the same numbered selection. Add `?pack=characters` to the app URL to open directly in Characters.

### Camera controls

- Use the toolbar below the preview to start or stop your camera, take a photo, record or connect to a call. Close the side panel for more preview space.
- Open **Effects** for Faces, Costumes, Voice and Keepsakes. In **Video**, adjust snowfall from 0 to 100%. Press **S** to toggle your chosen amount.
- Open **Video** and select **Add video** to choose a browser-compatible video such as MP4 or WebM. Videos loop silently. Pause to hold a frame or choose another scene to stop playback. **None** shows your real surroundings.
- Costumes follow each person's shoulders, elbows and wrists. Short tracking gaps hold the last arm position. Face areas stay clear of sleeves and collars.
- **M** mirrors the camera, **S** toggles animated snow, **F** toggles full screen and **P** downloads the finished frame as a 1280 × 720 PNG.
- The speaker button enables short bell sounds on your device. Under **Video → Choose camera**, click **Allow camera access** if device names are hidden. Choose your webcam and press **Use camera & start**. Refresh the list after connecting a USB webcam. Switching devices stops any active recording and call output.
- The tracker follows up to three faces. Use good lighting and leave room above your head for hats.

## Video calls

**OBS Studio** works with the browser app. Click **Use in calls → Open clean view**. Add the **JollyCam Output** window as a Window Capture source in OBS. Crop the browser frame if needed, fit the source to the canvas, start OBS Virtual Camera and select that camera in your meeting. Keep JollyCam visible in a separate window to avoid background-tab throttling.

**Direct virtual camera** is an optional [Python bridge](bridge/README.md) for an installed OBS Virtual Camera driver or Linux v4l2loopback. It runs on your computer and sends the rendered frames to the driver. Only one program can drive a virtual camera at a time.

## Privacy

JollyCam runs face, pose and person detection in a local web worker. Webcam frames, landmarks and imported artwork stay on your device. The worker restricts fetch requests to the app’s origin. The microphone defaults to off. Selecting an audio option and pressing **Record** requests microphone access. The browser stops the microphone on stop or after 60 seconds. Video, GIF and card exports are local downloads. Stopping the camera releases the input and closes the call output.

Virtual camera feeds are available to other programs allowed to access that camera. A meeting or streaming app can transmit the feed when you choose it.

## Tests

```sh
npm test
npx playwright install chromium
npm run test:browser
```

The first command checks costume fitting, player matching and eyebrow timing. Browser tests use a simulated camera and the production build to check model loading, photo export, local requests, the clean output window, camera release, permission denial, mobile layout, collection shortcuts, background effects and looping video backgrounds. Set `CHROMIUM_PATH` to use an existing Chromium executable. See the [bridge guide](bridge/README.md) for Python tests.

## Credits

The idea for webcam effects came from [Nicovic17/webcam_memes](https://github.com/Nicovic17/webcam_memes). JollyCam is an independent implementation with original Canvas costumes, sixteen AI-generated scenes, eight jackets and twenty-six AI-generated character portraits, and synthesized sound effects. It includes no files from the reference project.

Tracking uses Google’s [MediaPipe Tasks](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) and the official [selfie segmentation](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter) models. Icons come from Lucide. Nunito, Fredoka One and Lobster Two are bundled via Fontsource. The build places third-party notices in `dist/licenses/`.

## Costumes

In **Effects → Costumes**, choose from eight classic outfits, Grinch fur and eight novelty knits. Select the same tile again to take it off. **Match face** chooses a jacket automatically. Enabling a costume loads the [MediaPipe pose model](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) on demand. Show your shoulders for the best fit. The outfits follow the shoulders and fall back to face size if tracking is uncertain. Each sleeve follows the shoulder, elbow and wrist independently. Step back so all six joints are visible. The renderer eases between measurements and returns a hidden arm to a resting pose after a short hold. Use **Jacket size** to adjust the width and **Collar height** to move the neckline. **Reset fit** restores both sliders.

### Scenes and background effects

The scrollable **Video** gallery includes sixteen scenes. All built-in scenes stay animated. Devices requesting reduced motion get a slower pace. Extra particle effects are optional.

| Scene | Action |
| --- | --- |
| Santa’s Toy Floor | A toy train rolls past the department store throne. |
| Midnight High-Rise | A helicopter sweeps its light across the skyline beside a burning tower. |
| Curlicue Village | A gift sled races down a twisting street. |
| Felt North Pole | A herd bounds past a miniature workshop in stop motion. |
| Puppet Carol | Two animal puppets sing from their songbooks. |
| Christmas Morning | A puppy pushes open a wrapped present and peeks out. |
| Toy Workshop | A clockwork robot rolls around the workroom. |
| Dickens’ London | A horse-drawn carriage pauses on the snowy street. |
| Northern Lights | A snowy owl swoops across the aurora. |
| Snowy Village | Fireworks rise above the rooftops. |
| Office Party | Coworkers dance and toast while paper tumbles from the copier. |
| Home for Christmas | A delivery van carries a Christmas tree past the house. |
| Snowed In | A passenger jet takes off outside the terminal windows. |

Choose Golden sparkles, Holiday confetti, Floating embers or Fairy lights to animate the background behind you. Select **No extra effects** to remove the overlay. Snowfall and Snow globe have separate controls.

### Generate a background

In **Video**, describe a scene and choose **Generate in ChatGPT**. Send the prepared prompt in the new tab. Copy the generated image and paste it back into JollyCam with Video open. ChatGPT may require sign-in and image generation access. JollyCam sends only the scene prompt to ChatGPT.

### Recording and voice

Open [Masks 21–26](https://jollycam.edortiz82.chatgpt.site/?pack=tales). Turn on **Costumes** and try bending one elbow or waving. Try **Sleigh Ride**, **Christmas Morning**, **Snowed In** and **Office Party** under Backgrounds.

![Simulated raised and bent sleeves on three characters](docs/sleeves.png)

Open **Effects → Voice** for recording audio. Open **Effects → Keepsakes** to save GIFs and holiday cards.

- **Record** captures the 1280 × 720 output for up to one minute. Chrome and Edge normally download WebM. With permission you can include natural speech, Santa, Elf, Ghost echo, Toy robot, North Pole radio, Yeti, Sugarplum mouse or Frosty shiver. These effects apply only to the recording. Video calls use the audio selected in your meeting app.
- **3s GIF** creates a silent 480 × 270 loop. Encoding uses [gifenc](https://github.com/mattdesl/gifenc) in a local worker.
- **Save card** exports a mugshot, elf employee review, surveillance report or Belsnickel’s tribunal PNG. Captions are random.
- Try **Tangled kitten** and **Snow globe** with or without a mask. The classic Santa beard grows with your smile.

## Belsnickel’s verdict

Open [Masks 15–20](https://jollycam.edortiz82.chatgpt.site/?pack=legends) and start the camera. Up to three people share the selected look by default. Each face has independent expression tracking. Keep faces separated and well lit. Players who overlap or leave the frame can lose their verdicts.

Select Belsnickel with **1**. Relax your eyebrows, then raise them for a moment to draw a random **Impish** or **Admirable** badge. Lower them before trying again after the 4.5-second cooldown. **Judge everyone** immediately deals a new result to everyone in view. The badges stay in photos and call output until cleared, replaced or the filter changes. Results are random and make no assessment of the people on camera.

The masks use landmark depth to adjust the portrait and its lighting as each head turns. They are textured effects, so strong side profiles and occlusions can still break the illusion.

## Desktop updates

Install v1.1.0 manually once if you have v1.0.0. Packaged launchers check GitHub for stable releases on startup and download the matching ZIP in the background. JollyCam compares its size and SHA-256 digest with GitHub's release metadata before staging it in your user profile. Reopen the launcher when the controller shows the update is ready. The launcher tests the replacement before starting it and keeps your original installation. See [START-HERE](desktop/START-HERE.txt) for disabling updates and rolling back. Downloads rely on GitHub over HTTPS and are unsigned.
