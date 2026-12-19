# Mainsail for the CXM toolchanger

A personal fork of [Mainsail](https://github.com/mainsail-crew/mainsail) (branch `cxm`) with a CXM hotend
changer layer on top: a Cockpit page, a Wizards page, a Macros page and live panels for the hotends,
temperatures, filament changes, recovery and the carriage switch.

It is built for one home-made machine (a Voron 2.4 with a CXM-style carriage and up to 12 docked hotends)
and shared as-is so others can look, learn and try. **It is not an official product and there is no support.**
Everything else in Mainsail works as normal.

> **Safety first.** CXM moves a carriage onto docks, heats nozzles and prints. Read the macros before you trust
> them, test with an empty carriage first, and never leave a first run unattended.

![How the pieces fit together](images/architecture.svg)

## Screenshots

**Cockpit.** The CXM Tools card shows each hotend with its offsets and calibration state, the toolchange count, and the carriage switch and Pick-up check toggle in the tab bar.

![Cockpit](images/screenshot-cockpit.png)

**Wizards.** Dock setup, pick-up test, camera, Z calibrate, probe and first layer, PID and input shaping, each step showing what will move before you run it.

![Wizards](images/screenshot-wizards.png)

**Macros.** One-click access to the print and recovery macros. Nothing moves until you press a button.

![Macros](images/screenshot-macros.png)

**Control and heightmap.** The hotend selector with the carriage state, plus the usual Mainsail control and bed mesh pages.

![Control](images/screenshot-control.png)
![Heightmap](images/screenshot-heightmap.png)

## What is in this repo

| Path                                       | What                                                                                                                       |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `src/`                                     | Mainsail with the CXM pages and panels (`src/pages/Cockpit.vue`, `CxmWizards.vue`, `CxmMacros.vue`, `src/components/cxm/`) |
| `printer-config/CXM.cfg`                   | The Klipper macros the pages talk to (about 30 `CXM_*` commands). **The pages do nothing without it.**                     |
| `printer-config/printer.example.cfg`       | The owner's `printer.cfg`, for reference only (PRINT_START, PRINT_END, PAUSE, RESUME)                                      |
| `printer-config/CXM_variables.example.cfg` | Empty saved-data file. CXM fills it in.                                                                                    |
| `docs/INSTALL.md`                          | Step-by-step install                                                                                                       |
| `docs/FIRST-RUN.md`                        | Dock, test, camera and Z set-up, in order                                                                                  |
| `docs/SLICER.md`                           | OrcaSlicer machine start and end G-code                                                                                    |
| `docs/ADD-REMOVE-TOOLS.md`                 | How to add, disable and remove a hotend                                                                                    |
| `README-mainsail.md`                       | The original Mainsail README                                                                                               |

The pages and `CXM.cfg` are a pair. This fork is built for `CXM.cfg` v1.34 (the CXM panels only show data once the CXM_* macros exist).

## What you need

- A toolchanger with a **carriage switch** pressed by a hotend that is on the carriage, wired to a Klipper
  `gcode_button` (the example uses pin `PG10`, normally closed, inverted).
- Hotends named `extruder`, `extruder1`, ... `extruder11` and one shared carriage extruder motor
  (`[extruder_stepper cxm_drive]`).
- A Klipper with `[save_variables]` and a probe that can Touch (the owner uses a Cartographer V4).
- Your own dock positions, offsets, Z bias and bed centre. **None of these are shared.** They are written to
  your own `CXM_variables.cfg` as you set up.
- The pins in `CXM.cfg` are for a FLY Super8 Pro. You must change them to match your board.

## Quick start

See [docs/INSTALL.md](INSTALL.md). In short:

1. Back up your Klipper config and your current Mainsail version.
2. Copy `CXM.cfg` into your config folder, add `[include CXM.cfg]`, fix the pins, restart Klipper.
3. In `moonraker.conf`, point the update manager at this fork and install the newest release.
4. Follow [docs/FIRST-RUN.md](FIRST-RUN.md).
5. Set up the slicer start and end G-code: [docs/SLICER.md](SLICER.md).

To go back to normal Mainsail, set the update manager `repo:` back to `mainsail-crew/mainsail` and update.

## Known limits

- **No runout detection** (removed in CXM.cfg v1.30). The carriage switch cannot tell "ran out" from "came off",
  so a print does not pause when a spool empties. The pick-up/drop-off check is still there
  (`CXM_SENSOR CHANGES=0|1`).
- `printer.example.cfg` mentions a custom Klipper module (`[cxm_home_speed]`) that is **not included** here.
  Leave it commented out; Z homing then runs at normal speed.
- Built and tested on one machine only.

## Licence

Mainsail is GPL-3.0 and so is this fork (see `LICENSE`). If you share a modified copy you must share the source too.
