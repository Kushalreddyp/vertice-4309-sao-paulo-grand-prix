# Aella 4309 · São Paulo Grand Prix

[Play on GitHub Pages](https://kushalreddyp.github.io/aella-4309-sao-paulo-grand-prix/) · [Play on the main site](https://aella-4309-sao-paulo-grand-prix.leftcurl256.chatgpt.site/) · [Download the game ZIP](https://github.com/Kushalreddyp/aella-4309-sao-paulo-grand-prix/archive/refs/heads/main.zip) · [Watch the 1440p trailer](https://kushalreddyp.github.io/aella-4309-sao-paulo-grand-prix/1440p/)

![Aella 4309 at Interlagos](aella-4309_og_wide.png)

Choose one of 22 drivers across 11 fictional teams and race the 4.309 km Interlagos circuit. Complete the selected laps in the shortest total time after penalties. Both drivers score for their team.

## Start a race

Open **Teams** to choose a driver. Open **Play** to set the weather, time of day, race length and assists. The default setup uses balanced graphics, golden hour and clear skies. Enter the race and wait for the lights to go out.

Use a current browser with JavaScript, WebGL 2, WebAssembly and hardware acceleration. WebGPU is optional. The game supports a keyboard, a standard gamepad and landscape touch controls. Open **Controls** for the full guide.

| Keyboard | Action |
| --- | --- |
| Enter | Start or skip formation |
| W / S or ↑ / ↓ | Accelerate or brake. Hold the brake at rest to reverse. |
| A / D or ← / → | Steer |
| Q / E | Shift down or up |
| Space | Deploy battery boost |
| 3 / P | Cycle the next tyre compound or request a pit stop |
| C / B | Cycle cameras or hold to look back |
| L / T | Toggle the racing line or telemetry |
| F / Esc | Toggle fullscreen or pause the race |
| F1 | Show the control guide |

## Frame pacing

Press **T** during a race to see the frame rate, internal rendering dimensions and percentage of output resolution. The game adjusts the 3D scene in steps when frame times stay high and restores detail after sustained recovery. The interface stays at its normal resolution. The 500 Hz driving simulation, 22-car field and race timing are independent of the graphics preset.

## Pit stops and results

All teams can pit for tyres and repairs. Pit assist drives to your team's box and returns control at the white exit line. Cars that have finished continue on track while their race times stay fixed.

Spectate the remaining drivers or skip ahead for projected results. Select **Next** on the driver classification to see the team standings. **Race again** starts another round and **Continue** returns to the dashboard.

## Run locally

From the repository root, start a local HTTP server with Python 3.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

Open [the local game](http://127.0.0.1:8080/) or [the local trailer](http://127.0.0.1:8080/1440p/). Use **Settings → Save offline** for a standalone game copy.

GitHub Pages serves the root of `main`. Keep the asset paths relative and serve `circuit.bin` as binary data. The game handles its own decompression. The `1440p/` directory contains the trailer player and its media segments.

[Asset credits](Assets.txt) · [Draco license](Draco-LICENSE.txt) · [Titillium Web license](Titillium-OFL.txt)
