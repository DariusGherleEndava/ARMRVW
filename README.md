# Arm Robotics Validation Workbench

A browser-only React prototype for Arm's 90-day robotics validation PoC. It demonstrates the happy-path workflow for validating a LeKiwi pick-and-place workload before committing to a hardware target.

The prototype focuses on the user journey: create a validation project, upload and review a workload, configure the robot task and MuJoCo scene, configure software, train or import a policy, orchestrate AWS jobs, run MuJoCo simulation, capture telemetry and artifacts, validate in simulation, compare against a physical LeKiwi run, and generate a readiness report.

## Prerequisites

- Node.js 18+
- npm 10+
- Python 3.10+
- Bash, for the bootstrap script

## One-command setup

```bash
chmod +x scripts/bootstrap.sh
./scripts/bootstrap.sh
```

Then run:

```bash
npm run dev
```

Open the local Vite URL shown in the terminal, usually `http://localhost:5173`.

## Manual setup

Install JavaScript dependencies:

```bash
npm install
```

Create and populate the Python virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

Verify or refresh assets:

```bash
.venv/bin/python scripts/fetch_assets.py --check
.venv/bin/python scripts/fetch_assets.py
```

Run the app:

```bash
npm run dev
```

Build a production bundle:

```bash
npm run build
```

Preview the production bundle:

```bash
npm run preview
```

## Asset workflow

The UI includes checked-in fallback SVG visuals under `public/assets`, so it works offline. The optional asset fetcher attempts to download:

- Raspberry Pi 5 board image from Wikimedia Commons.
- LeKiwi repository README from Ekumen-OS as a local reference artifact.

Downloaded files are optional and recorded in `public/assets/asset-manifest.json`. If downloads fail, the app continues to use the fallback assets.

## MuJoCo footage

The prototype references MuJoCo as the simulation environment and includes a MuJoCo-style simulation viewport. The Python environment includes `mujoco` and `imageio-ffmpeg` so a future implementation can generate local clips from a LeKiwi XML model or from the Ekumen-OS LeKiwi simulation package.

For this first browser-only PoC, simulation telemetry and video-like visuals are mocked to keep the demo easy to run on any machine.

## Attribution

See `public/assets/credits.json` and `ASSET_SOURCES.md`.

Key sources:

- Arm products page: visual and language reference only, no official Arm assets bundled.
- Ekumen-OS LeKiwi repository: Apache-2.0 reference for LeKiwi and MuJoCo workflow context.
- MuJoCo: Apache-2.0 simulation software reference.
- Raspberry Pi 5 Wikimedia image: optional CC BY 2.0 image attributed to SparkFun.

## Scope

In scope:

- One LeKiwi robot.
- One pick-and-place task.
- MuJoCo-based simulation story.
- Raspberry Pi 5 compute profile.
- Mocked telemetry and validation evidence.
- Clickable readiness reporting experience.
- Full happy-path platform surfaces for project intake, workload readiness, scene configuration, software stack setup, AWS orchestration, training/import, simulation telemetry, physical comparison, artifacts, logs, and final report.

Out of scope:

- AWS backend orchestration.
- Live robot control.
- Production authentication or multi-tenancy.
- Full Arm FVP, Arm Virtual Hardware, or Graviton integration.
# ARMRVW
