# JollyCam 🎄

Turn your webcam into a Christmas photo booth. Try 30 gesture-controlled looks, make movie-themed Christmas cards or bring your own artwork into a video call.

![JollyCam showing the snowy village and the Characters collection](docs/jollycam.png)

## Run from source

Use [Node.js 24 LTS](https://nodejs.org/) and a recent Chrome or Edge browser with WebGL enabled.

```sh
git clone https://github.com/edg4r0/christmas-webcam.git
cd christmas-webcam
npm ci
npm run dev
```

Open the localhost link printed in the terminal. Click **Start camera** and allow camera access. The first run downloads four MediaPipe models from Google and checks their SHA-256 digests. The browser loads models, fonts, and artwork from the same server as the app.

For a production build, run `npm run build` followed by `npm run preview`. The resulting `dist/` folder can also be served from a static HTTPS site. Camera access requires localhost or HTTPS. Opening the HTML file directly won’t work.

If you have a prebuilt download containing `dist/`, you can skip npm and run `python start.py` with Python 3.11 or newer. Use `python3` on macOS or Linux, or `py` on Windows.

## Choose a filter

Pick **Classics**, **Characters**, **Legends**, **Masks** or **Tales**. Each tile shows the matching hand sign. Click a tile, press a number, or hold a sign beside your face for about 0.4 seconds. Lower your hand, then repeat the sign to remove the filter. Use **Reset** or **0** to clear it immediately. Turn off **Hand gestures** for manual control.

| Key | Gesture | Classics | Characters | Masks | Legends | Tales |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Spread palm | Santa | Grumpy Yeti | Santa Claus | Belsnickel | Krampus |
| 2 | Peace sign | Reindeer | Tinker Elf | Mrs. Claus | Snow Queen | Father Christmas |
| 3 | Thumbs up | Elf | Scrooge | Ebenezer Scrooge | Toymaker Elf | Christmas Past |
| 4 | Closed fist | Snowman | Nutcracker | Nutcracker | St. Nicholas | Caroler |
| 5 | Index finger up | Gingerbread | Jack Frost | Jacob Marley | Sugar Plum | Haunted Toy |
| 6 | Index and pinky up | Party Specs | Sugar Plum Fairy | Ghost of Christmas Present (Yule Spirit) | Old Man Winter | Mall Santa |

Open [Legends](https://jollycam.edortiz82.chatgpt.site/?pack=legends) for Belsnickel or [Masks](https://jollycam.edortiz82.chatgpt.site/?pack=masks) and try blinking, glancing sideways, lifting your eyebrows, smiling and opening your mouth. The masks follow your nose and move with your head. Tracking runs on your device. These are visual effects and cannot guarantee anonymity.

Use **Mask size** to expand the Christmas masks or gingerbread face. Use **Hat height** to adjust headwear. Drag right to raise it or use the adjacent Reset button to restore the default. Try **Toy Workshop**, **Dickens’ London** or **Midnight Express** for a new backdrop. See [art credits](public/credits.txt) for hand illustrations and generated imagery.

[Preview all 30 Christmas filters on a simulated face](docs/christmas-fit.png)

[See the eighteen Christmas masks blink, smile and turn](docs/mask-expressions.png)

Switching collections keeps the same numbered selection if that slot has artwork. The gesture guide updates with the collection. Add `?pack=characters` to the app URL to open directly in Characters.

### My cast

Choose **My cast → Add image** to assign your own artwork to one of six gesture slots. Use a transparent PNG or WebP for a cutout, or a JPEG for a rectangular image. Pick a position on your face, above your head or beside you. Adjust size and height, then click **Use character**. The pencil button lets you adjust, replace or remove it. These slots last until you reload or close the page.

### Movie cards

Choose **Movie cards** to freeze the current frame. Choose a Grinch, Buddy the Elf, Kevin McCallister or Jack Skellington theme, then **Save card** to download a 1600 × 900 PNG. Each design pairs a joke and illustrated prop with your picture. **Retake** grabs another frame. You can also choose **Use photo** to make a card without a webcam. These decorations appear only on the card and stay out of the live call feed.

![Four Christmas movie cards with sample photos](docs/movie-cards.png)

### Camera controls

- Pick **Snowy Village**, **Cozy Cabin**, **Northern Lights** or **Upload** to choose a local JPEG, PNG or WebP. **None** shows your real surroundings when the camera is on.
- **M** mirrors the camera, **S** toggles animated snow, **F** toggles full screen and **P** downloads the finished frame as a 1280 × 720 PNG.
- The speaker button enables short bell sounds on your device. Camera settings let you choose a different webcam.
- The tracker follows up to three faces and considers up to two hands. Use good lighting, keep fingers in frame, and leave room above your head for hats. Overlapping hands and low contrast can confuse detection or soften the edges of the background mask.

## Video calls

**OBS Studio** works with the browser app. Click **Use in calls → Open clean view**. Add the **JollyCam Output** window as a Window Capture source in OBS. Crop the browser frame if needed, fit the source to the canvas, start OBS Virtual Camera and select that camera in your meeting. Keep JollyCam visible in a separate window to avoid background-tab throttling.

**Direct virtual camera** is an optional [Python bridge](bridge/README.md) for an installed OBS Virtual Camera driver or Linux v4l2loopback. It runs on your computer and sends the rendered frames to the driver. Only one program can drive a virtual camera at a time.

## Privacy

JollyCam runs face, hand and person detection in a local web worker. Webcam frames, landmarks and imported artwork stay on your device. The worker restricts fetch requests to the app’s origin. The microphone defaults to off. Selecting an audio option and pressing **Record video** requests microphone access. The browser stops the microphone on stop or after 60 seconds. Video, GIF and card exports are local downloads. Stopping the camera releases the input and closes the call output.

Virtual camera feeds are available to other programs allowed to access that camera. A meeting or streaming app can transmit the feed when you choose it.

## Tests

```sh
npm test
npx playwright install chromium
npm run test:browser
```

The first command checks gesture classification, player matching and eyebrow timing. Browser tests use a simulated camera and the production build to check model loading, photo export, local requests, the clean output window, camera release, permission denial, mobile layout, collection shortcuts, custom artwork and four card exports. Set `CHROMIUM_PATH` to use an existing Chromium executable. See the [bridge guide](bridge/README.md) for Python tests.

## Credits

The idea for gesture-controlled webcam effects came from [Nicovic17/webcam_memes](https://github.com/Nicovic17/webcam_memes). JollyCam is an independent implementation with original Canvas costumes, ten AI-generated scenes, four jackets and eighteen AI-generated character portraits, and synthesized sound effects. It includes no files from the reference project.

Tracking uses Google’s [MediaPipe Tasks](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) and the official [hand](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) and [selfie segmentation](https://ai.google.dev/edge/mediapipe/solutions/vision/image_segmenter) models. Icons come from Lucide. Nunito, Fredoka One and Lobster Two are bundled via Fontsource. The build places third-party notices in `dist/licenses/`.

## Party studio

Turn on **Split cast** to give up to three people different looks. The selectors follow the preview from left to right. Choosing **Shared filter** connects that player to the tiles and gesture controls. When someone leaves the frame or crosses another face, tracking can lose their assignment.

**Costumes** loads the [MediaPipe pose model](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) on demand. Show your shoulders for the best fit. The four matching jackets follow the shoulders and fall back to face size if tracking is uncertain. Each sleeve follows the shoulder, elbow and wrist independently. Step back so all six joints are visible. A hidden wrist uses an estimated position. A hidden elbow leaves that sleeve in its resting pose. **Scene motion** controls the ten built-in scenes and confetti. It starts off when the device requests reduced motion.

**Christmas Chaos** works with one to three players. Choose a game and press **Play**. Enable sound in the header to hear the bells locally. The camera output includes the game overlays. Hand shortcuts and Belsnickel verdicts pause during games. **Reset** clears games, costumes, assignments and filters.

- **Character roulette** deals distinct looks every 15 seconds until stopped. Some looks expose your face. Stopping restores your selections.
- **Don’t laugh** challenges you to hold a straight face for 10 seconds. The game uses visible smiles, without listening to your microphone.
- **Elf says** gives four seconds for each of five expressions. Match the cue once per round to score.

### Recording, voice & party effects

Open [Tales](https://jollycam.edortiz82.chatgpt.site/?pack=tales). Turn on **Costumes** and try bending one elbow or waving. Try **Sleigh Ride**, **Christmas Morning**, **Snowed In** and **Office Party** under Backgrounds.

![Simulated raised and bent sleeves on three characters](docs/sleeves.png)

Expand **Recording, voice & party effects** below the preview.

- **Record video** captures the 1280 × 720 output for up to one minute. Chrome and Edge normally download WebM. With permission you can include natural speech, Santa, Elf or Ghost echo. These effects apply only to the recording. Video calls use the audio selected in your meeting app.
- **3s GIF** creates a silent 480 × 270 loop. Encoding uses [gifenc](https://github.com/mattdesl/gifenc) in a local worker.
- **Save card** exports a mugshot, elf employee review, surveillance report or Belsnickel’s tribunal PNG. Captions are random.
- **Reactions** pauses filter gestures. Clap for a burst, raise both hands for a blizzard, shake your head for ornaments or open wide for candy canes. A smile sends hearts, a furrowed brow adds frost and closed eyes call ghosts. Pinch for mistletoe, point up for the naughty list or cover your nose for a surprise. These are visual cues and can trigger accidentally.
- Try **Tree suit**, **Ugly sweater** and **Snow globe** with or without a mask. The classic Santa beard grows with your smile.

## Belsnickel’s verdict

Open [Legends](https://jollycam.edortiz82.chatgpt.site/?pack=legends) and start the camera. Up to three people share the selected look by default. Each face has independent expression tracking. Keep faces separated and well lit. Players who overlap or leave the frame can lose their verdicts.

Select Belsnickel with **1** or a spread palm. Relax your eyebrows, then raise them for a moment to draw a random **Impish** or **Admirable** badge. Lower them before trying again after the 4.5-second cooldown. **Judge everyone** immediately deals a new result to everyone in view. The badges stay in photos and call output until cleared, replaced or the filter changes. Results are random and make no assessment of the people on camera.

The masks use landmark depth to adjust the portrait and its lighting as each head turns. They are textured effects, so strong side profiles and occlusions can still break the illusion.
