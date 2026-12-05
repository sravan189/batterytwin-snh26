# BatteryTwin

**SNH'26 · App Development · SNH-AD-03 — Predictive Battery Intelligence**

BatteryTwin is an installable, mobile-first prototype that asks a practical question: **will this phone have enough charge to finish the work planned before the next charging opportunity?** It puts the user's upcoming task first, then previews a targeted power plan and compares its forecast with a conventional low-battery response.

## Try the prototype

Open `index.html` in a browser, or serve this folder over HTTP to try the offline-capable PWA experience. On a hosted HTTPS page, use the browser's **Install app** / **Add to Home Screen** action.

The prototype includes:

- A battery starting-state control and editable upcoming-task durations.
- A next-charge window and a workload simulator for navigation, camera/video, streaming, and audio/background activity.
- An editable energy forecast, projected reserve, approximate runtime, and confidence indicator.
- A live chart and comparison against a low-battery policy that waits for the 20% threshold.
- Four task-aware resource controls for display, background sync, sensor sampling, and computation.
- A responsive installable PWA shell with a service worker for offline use after first load.

## Energy model and limitations

This is a transparent demonstration model, not a trained battery digital twin. Task rates, background drain, policy savings, confidence, and device facts are illustrative assumptions in `app.js` and the UI. The baseline conserves a small amount of background demand only after its projected reserve crosses 20%; BatteryTwin applies the selected policy to the planned task workload. The comparison is a simulated estimate, not a measured benchmark on a handset. Please do not use it as a promise of remaining runtime.

A browser cannot sample all the requested phone telemetry or silently change system settings. There is no sensor, app-usage, charging-event, CPU/GPU, or network telemetry collected here. The **Apply adaptive plan** action applies only to the prototype simulation.

## Native implementation requirements

To extend this into the full Android/iOS challenge, build a Flutter or React Native client with platform-specific adapters and consent-first access:

1. **Energy monitoring:** battery level, charging state, battery health/capacity where exposed; foreground app session and screen state; sampled CPU/GPU, radio, GPS, camera, and audio use where platform policy permits.
2. **Workload prediction:** a local, per-device model learns energy-per-task from measured sessions. Store task profiles and optional routine patterns on device; let users correct duration and task type.
3. **Future-task simulation:** estimate uncertainty and task energy through the next declared charging opportunity; reforecast when the plan, state, or connectivity changes.
4. **Adaptive resource management:** request user-approved actions only. Android may expose brightness, background-work scheduling, location sampling, and app-managed network behavior. iOS has tighter system controls; use app-level changes and user guidance instead of claiming to set global low-power controls.
5. **Evaluation:** compare Twin predictions to measured discharge over repeated task runs. Report MAE in percentage points and completion rate, alongside a baseline such as system low-power mode at 20%. Run matched scenarios across devices; publish sample count, device details, confidence intervals, and opt-out/privacy behavior. The current UI comparison is illustrative and must not be reported as measured performance.

### Suggested minimum real-device study

Use at least two devices and repeated navigation-only, camera-only, and combined navigation-plus-camera sessions. Record start/end charge, task duration, screen brightness, radios, ambient conditions, and charging events with consent. Train/tune on some runs and reserve separate runs for evaluation. The goal is an honest measurable improvement in task completion prediction and energy estimation, not a claim from a single demonstration.

## Execute the hackathon build

The pasted brief gives five problem statements and no judging rubric, platform constraints, or judging weights. BatteryTwin is selected because its future-task question can be demonstrated end-to-end with an interpretable forecast, an adjustable plan, and an explicit comparison, while leaving room to make privacy and evidence quality part of the design.

For the stated **1st–6th** window, keep the scope focused:

| Day | Deliverable |
| --- | --- |
| 1 | Lock the task-first concept, screen flow, test cases, and energy-model assumptions. |
| 2 | Build the mobile UI, battery state, workload inputs, and charging window. |
| 3 | Add forecasting, uncertainty indication, policy generation, and baseline comparison. |
| 4 | Connect Android telemetry and user-approved adaptive actions; mark unavailable iOS controls clearly. |
| 5 | Run repeatable handset scenarios, compare predictions with observed discharge, and fix the largest errors. |
| 6 | Freeze scope, rehearse the demo, document results and limits, and submit the repository/build. |

This repository completes the interactive web prototype and hosting setup. It does **not** claim the native telemetry, native resource controls, multi-day training, or handset benchmark steps are complete; those require Android/iOS implementation and physical devices.

## Publish on GitHub Pages

The workflow in `.github/workflows/deploy.yml` publishes the repository root to GitHub Pages whenever `main` is updated.

1. Create a public repository on GitHub (for example, `batterytwin-snh26`).
2. In this folder, open PowerShell and run:

   ```powershell
   git init
   git add .
   git commit -m "Build BatteryTwin predictive battery prototype"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

3. In the repository, open **Settings → Pages** and set the build/deployment source to **GitHub Actions** if it is not selected automatically.
4. Open **Actions**, wait for **Deploy BatteryTwin to GitHub Pages** to finish, then use the URL shown in the deployment job. The usual project URL format is `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

If you already have a Git repository in this folder, skip `git init` and add/verify the `origin` remote instead. Never paste a GitHub token into source files or chat; authenticate with GitHub CLI (`gh auth login`) or the credential manager.

## Privacy

The prototype has no backend and does not send task or battery inputs to a server. The fonts are loaded from Google Fonts when online; the app's core UI assets are cached for offline access. A native product should keep raw telemetry on device by default and clearly explain any optional sync or model training.
