# Asset Sources

This prototype uses a mix of checked-in fallback illustrations and optional downloaded reference assets.

## Arm

- Source: https://www.arm.com/products
- Usage: Visual styling and product-language reference only.
- License note: No official Arm graphic assets are bundled. The app uses text-rendered `arm` branding for prototype context.

## LeKiwi / MuJoCo

- Source: https://github.com/Ekumen-OS/lekiwi
- License: Apache-2.0.
- Usage: Reference for LeKiwi simulation, real robot workflow, and MuJoCo integration direction.
- Fetch command: `.venv/bin/python scripts/fetch_assets.py`

## MuJoCo

- Source: https://mujoco.org/
- Recording docs: https://mujoco.readthedocs.io/en/latest/programming/samples.html
- License: MuJoCo software is Apache-2.0.
- Usage: Simulation environment reference and future source for locally generated clips.

## Raspberry Pi 5

- Product page: https://www.raspberrypi.com/products/raspberry-pi-5/
- Product docs portal: https://pip-assets.raspberrypi.com/categories/892-raspberry-pi-5
- Optional image: https://commons.wikimedia.org/wiki/File:23551-raspberry-pi-5.jpg
- Optional image license: CC BY 2.0, attributed to SparkFun.
- Usage: Board visual and compute target evidence in the demo.

## Local Fallbacks

- `public/assets/lekiwi-sim.svg`
- `public/assets/lekiwi-physical.svg`
- `public/assets/raspberry-pi-5.svg`

These are project-local generated illustrations so the app remains runnable without network access.
