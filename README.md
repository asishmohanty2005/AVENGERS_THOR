# Thor Thunder ⚡

A cinematic interactive web application that transforms your webcam into a superhero experience inspired by Thor. Using AI-powered hand, pose, and face tracking, perform gestures to summon lightning, control storms, and wield the power of thunder in real time.

## Features

- **Webcam Integration** – Real-time hand, pose, and face tracking via MediaPipe
- **Gesture Recognition** – Open Palm, Fist, Pointing, Both Hands Raised, Swipe, Jump
- **Procedural Lightning** – Branching bolts, beams, sparks, and electric arcs
- **Particle Engine** – Rain, fog, smoke, embers, explosions, energy orbs
- **Storm Mode** – Full-screen clouds, heavy rain, thunder flashes, wind, screen shake
- **Electric Aura** – Particles that follow your body movements
- **Audio Synthesis** – Thunder, rain, wind, lightning, electricity sounds via Web Audio API
- **Cinematic HUD** – FPS counter, gesture display, power meter, storm indicator
- **Settings Panel** – Toggle effects, adjust intensity, fullscreen, quality
- **Zero Backend** – Everything runs in the browser with HTML, CSS, and vanilla JavaScript

## Setup

1. **Open the project** in VS Code (or any editor with Live Server)
2. **Launch Live Server** – Right-click `index.html` → "Open with Live Server"
3. **Allow Camera Access** when prompted by the browser
4. **Wait for MediaPipe models** to load (a few seconds on first run)
5. **Perform gestures** in front of the camera to trigger effects

> **Note:** Requires a modern browser (Chrome 90+, Edge 90+, Firefox 90+).  
> Internet connection is needed on first run to download MediaPipe models (~15MB total).

## Gesture Controls

| Gesture | Action |
|---------|--------|
| Open Palm | Summon electricity around hand |
| Closed Fist | Charge power |
| Finger Point | Shoot lightning beam |
| Both Hands Raised | Activate Storm Mode |
| Swing Hand Fast | Throw Mjolnir (hammer summon) |
| Jump | Massive lightning strike |
| Stand Still | Electric aura grows slowly |

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `S` | Toggle Storm Mode |
| `M` | Mute / Unmute |
| `F` | Toggle Fullscreen |
| `R` | Toggle Rain |
| `P` | Toggle Particles |
| `C` | Toggle Clouds |
| `Space` | Manual lightning strike |
| `1` | Quality: Low |
| `2` | Quality: Medium |
| `3` | Quality: High |

## Project Structure

```
thor-thunder/
├── index.html          # Main HTML
├── style.css           # Cinematic dark theme
├── script.js           # Main entry point
├── js/
│   ├── utils.js        # Utility functions & helpers
│   ├── audio.js        # Web Audio API sound synthesis
│   ├── camera.js       # WebRTC camera management
│   ├── particles.js    # Particle system engine
│   ├── lightning.js    # Procedural lightning generator
│   ├── handTracking.js # MediaPipe Hands integration
│   ├── poseTracking.js # MediaPipe Pose integration
│   ├── faceTracking.js # MediaPipe Face Mesh integration
│   ├── storm.js        # Storm weather system
│   ├── effects.js      # Visual effects coordinator
│   └── ui.js           # HUD and UI controllers
├── assets/
│   └── ...             # Static assets (sounds, icons)
└── README.md
```

## Browser Compatibility

- Chrome 90+ (recommended)
- Edge 90+
- Firefox 95+
- Safari 15+ (limited WebGL support)

## License

MIT
