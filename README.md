## RTSP Livestream Overlay Web Application

This project is a full-stack web application that plays a livestream video from an RTSP-compatible source and lets users create, manage, and display custom overlays (text or images) on top of the video in real time.

Technologies used:
- **Backend**: Python + Flask + MongoDB
- **Frontend**: React (TypeScript, Create React App)
- **Video**: HLS playback in browser using `hls.js` (RTSP is supported via RTSP→HLS conversion, e.g. using `rtsp.me`)

---

### 1. Project Structure

- `backend/` – Flask API + MongoDB integration
- `frontend/` – React UI with video player and overlay editor

---

### 2. Backend Setup (Flask + MongoDB)

**Prerequisites**
- Python 3.10+ installed
- MongoDB running locally (default URI `mongodb://localhost:27017`) or a MongoDB Atlas URI

**Install and run**

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # On Windows
pip install -r requirements.txt

# Optional: set custom Mongo URI
set MONGO_URI=mongodb://localhost:27017

python app.py
```

The backend will start on `http://localhost:5000`.

**MongoDB collections used**
- `rtsp_overlay_app.overlays`
- `rtsp_overlay_app.settings`

---

### 3. Frontend Setup (React)

**Prerequisites**
- Node.js + npm

**Install and run**

```bash
cd frontend
npm install
npm start
```

The frontend will start on `http://localhost:3000` and will talk to the backend at `http://localhost:5000` (configured via `API_BASE` in `src/App.tsx`).

---

### 4. Providing / Changing the RTSP URL

Browsers cannot play RTSP directly. The typical flow is:
- Use a service such as **rtsp.me** or any RTSP→HLS converter.
- rtsp.me will give you:
  - an **RTSP URL** (e.g. `rtsp://...`) and
  - an **HLS URL** (e.g. `https://.../index.m3u8`).

In this app:
- Paste the HLS URL (e.g. `...m3u8`) into the input field at the top.
- Click **Set Stream URL**.
- The player will use `hls.js` to play the stream if it ends with `.m3u8`, otherwise it falls back to using the URL directly in the `<video>` element.

This satisfies “RTSP compatibility” via a conversion mechanism.

---

### 5. API Documentation (CRUD for Overlays & Settings)

**Base URL**: `http://localhost:5000`

- **GET `/api/overlays`**
  - Returns: list of overlays
  - Example response:
    ```json
    [
      {
        "id": "665a...",
        "type": "text",
        "content": "Sample overlay",
        "x": 50,
        "y": 50,
        "width": 200,
        "height": 60
      }
    ]
    ```

- **POST `/api/overlays`**
  - Body:
    ```json
    {
      "type": "text",     // "text" or "image"
      "content": "Hello", // text or image URL
      "x": 50,
      "y": 50,
      "width": 200,
      "height": 60
    }
    ```
  - Returns: created overlay (with `id`)

- **GET `/api/overlays/:id`**
  - Returns a single overlay or 404.

- **PUT `/api/overlays/:id`**
  - Body: any subset of overlay fields:
    ```json
    {
      "type": "image",
      "content": "https://example.com/logo.png",
      "x": 100,
      "y": 100,
      "width": 150,
      "height": 80
    }
    ```
  - Returns: updated overlay.

- **DELETE `/api/overlays/:id`**
  - Returns: `{ "success": true }` on successful delete.

**Stream settings**

- **GET `/api/settings/stream-url`**
  - Returns current stream URL:
    ```json
    { "streamUrl": "https://example.com/stream.m3u8" }
    ```

- **PUT `/api/settings/stream-url`**
  - Body:
    ```json
    { "streamUrl": "https://example.com/stream.m3u8" }
    ```
  - Stores the URL in MongoDB and returns it.

---

### 6. User Guide (Playback & Overlay Management)

- Open `http://localhost:3000` in your browser.
- In the **stream URL** field, paste your HLS URL (generated from RTSP via rtsp.me or another converter).
- Click **Set Stream URL**:
  - The video area shows the livestream with standard controls: **Play/Pause**, **Seek (if supported)**, and **Volume**.

**Creating Overlays**
- On the right sidebar:
  - Choose overlay **Type**: `Text` or `Image URL`.
  - For **Text**, type the label you want to show.
  - For **Image URL**, paste a reachable image link (e.g. PNG logo).
  - Click **Add Overlay**.
- The overlay appears on top of the video.

**Moving & Resizing Overlays**
- Hover over an overlay:
  - Drag anywhere inside the overlay to **move** it (drag-and-drop).
  - Use the handles at the corners to **resize** it.
- Every change is sent to the backend and stored in MongoDB in real time.

**Deleting Overlays**
- Click the small **×** button in the top-right corner of an overlay to delete it.

---

### 7. Demo Video Checklist

When recording your demo video (screen + voice-over), cover:
- **Starting the application**
  - Start MongoDB (if not already running).
  - Run `python app.py` in `backend/`.
  - Run `npm start` in `frontend/`.
- **Playing the RTSP livestream**
  - Show how you obtain an RTSP URL and corresponding HLS URL (e.g. via rtsp.me).
  - Paste the HLS URL in the UI and start playback.
- **Creating overlays**
  - Create a text overlay.
  - Create an image/logo overlay from a URL.
- **Updating overlays**
  - Drag overlays to different positions.
  - Resize them.
  - Confirm that changes appear immediately over the live video.
- **Deleting overlays**
  - Delete one or more overlays and show that they disappear from the video.

This will demonstrate all required features for the assignment.


Here is the list of m3u8 URLs –

Tears of Steel m3u8
https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8

fMP4 m3u8
https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8

MP4 m3u8: https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.mp4/.m3u8

Live Akamai m3u8
https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8

Live Akamai m3u8
https://moctobpltc-i.akamaihd.net/hls/live/571329/eight/playlist.m3u8

Dolby VOD m3u8
http://d3rlna7iyyu8wu.cloudfront.net/skip_armstrong/skip_armstrong_stereo_subs.m3u8 – this is served over HTTP, so it might result in media errors. To avoid this, reload your HLS player using HTTP (less secure, but, you can playback this stream!