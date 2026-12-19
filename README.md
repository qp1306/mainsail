# CXM toolchanger for Mainsail

**Print in many colours and materials from one 3D printer, switching hotends automatically.**

This is a Mainsail web interface (a fork of [Mainsail](https://github.com/mainsail-crew/mainsail)) plus the Klipper
macros that run a **CXM-style hotend changer**: a Voron 2.4 whose carriage picks up and puts down whole hotends
from a row of docks at the front. Up to 12 hotends, T0 to T11.

![Cockpit](docs/images/screenshot-cockpit.png)

> **It is a personal project shared as-is.** It runs the author's own printer. There is no support and no
> promise it works on yours. Read what the macros do before you trust them: they move a carriage onto docks,
> heat nozzles and print. Test with an empty carriage first and stay with the printer for the first runs.

---

## Contents

1. [The idea in one minute](#1-the-idea-in-one-minute)
2. [What you get](#2-what-you-get)
3. [What is in this repo](#3-what-is-in-this-repo)
4. [What you need](#4-what-you-need)
5. [Install](#5-install)
6. [First run](#6-first-run)
7. [Printing](#7-printing)
8. [When something goes wrong](#8-when-something-goes-wrong)
9. [Everyday commands](#9-everyday-commands)
10. [Questions](#10-questions)
11. [Limits and licence](#11-limits-and-licence)

---

## 1. The idea in one minute

A normal printer has one nozzle. This one has a row of **docks** at the front, each holding a complete hotend
(heater, nozzle, thermistor) with its own filament. The **carriage** can drive up to a dock, **latch** onto a hotend,
carry it to the bed and print. To change colour it puts that hotend back in its dock and picks up the next.

Three things have to be right for this to give good prints, and the software looks after them:

1. **Where each dock is**, so the carriage slides in and latches every time.
2. **Where each nozzle is.** No two hotends sit in exactly the same spot, so CXM stores each hotend's small
   X, Y and Z offset from T0 (the reference hotend) and applies it on every change.
3. **Whether the hotend is really on the carriage.** A switch on the carriage is pressed by the hotend body. CXM
   reads it during every change, so a missed pick-up is caught before the printer carries on with an empty carriage.

![How the pieces fit together](docs/images/architecture.svg)

The web pages and the Klipper macros are a **pair**. The pages show state and send buttons; the macros
(`CXM.cfg`) do the moving. One without the other does nothing useful.

---

## 2. What you get

### Cockpit: everything on one page

Each hotend with its filament, temperature, offsets and calibration state, the layer and toolchange counters, the
print status and a live map of the gantry and docks.

![CXM tools card](docs/images/detail-tools-card.png)

The tab bar shows the **carriage switch** (is a hotend on the carriage?) and the **Pick-up check** toggle. Leave the
check **ON**. It is what stops a missed pick-up.

![Carriage switch and Pick-up check](docs/images/detail-switch-toggle.png)

### Wizards: set-up with pictures

Dock setup, pick-up test, camera alignment, Z calibration, probe and first layer, PID and input shaping.
Each step shows what will move before you press anything.

![Wizard steps](docs/images/detail-wizard-steps.png)

### Macros: the buttons you use every day

Print, Fix and Other groups. Nothing moves until you press a button, and set-up macros lock while a print runs.

![Macro groups](docs/images/detail-macro-groups.png)

### Input shaping in one click

Wizards, Shaping has one button. It shakes the toolhead along X and Y, picks the best shaper for each axis, switches it
on, and draws the same graph Klipper's own tools make, with the recommendation beside it. You save it with one more click.
See [docs/INPUT-SHAPING.md](docs/INPUT-SHAPING.md).

![Input shaping graph](docs/images/shaping-graph-example.png)

### Everything else works as normal Mainsail

Control, console, heightmap, machine, G-code files and history are all still there.

<details>
<summary>More screenshots</summary>

**Wizards page**

![Wizards](docs/images/screenshot-wizards.png)

**Macros page**

![Macros](docs/images/screenshot-macros.png)

**Control page with the hotend selector**

![Control](docs/images/screenshot-control.png)

**Heightmap**

![Heightmap](docs/images/screenshot-heightmap.png)

</details>

---

## 3. What is in this repo

| Path                                       | What it is                                                                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `src/`                                     | Mainsail plus the CXM pages and panels (`src/pages/Cockpit.vue`, `CxmWizards.vue`, `CxmMacros.vue`, `src/components/cxm/`) |
| `printer-config/CXM.cfg`                   | **The Klipper macros** (about 30 `CXM_*` commands). The pages need this.                                                   |
| `printer-config/printer.example.cfg`       | The author's `printer.cfg`, for reference: `PRINT_START`, `PRINT_END`, pause and resume                                    |
| `printer-config/CXM_variables.example.cfg` | An empty saved-data file. CXM fills it in as you set up.                                                                   |
| `docs/INSTALL.md`                          | Step-by-step install                                                                                                       |
| `docs/FIRST-RUN.md`                        | Dock, test, camera and Z set-up in order                                                                                   |
| `docs/INPUT-SHAPING.md`                    | One-click input shaping with graphs                                                                                        |
| `docs/SLICER.md`                           | OrcaSlicer start, end and layer-change G-code, plus the printer, acceleration and filament settings that matter            |
| `docs/ADD-REMOVE-TOOLS.md`                 | How to add, disable and remove a hotend                                                                                    |
| `README-mainsail.md`                       | The original Mainsail README                                                                                               |

---

## 4. What you need

Tick these off before you start.

- [ ] A **toolchanger carriage** with docks, built so a hotend latches on and off. This repo does not tell you how to build one.
- [ ] A **limit switch on the carriage** that the hotend body presses, wired to a Klipper pin. The author's is normally closed and inverted (`^!PG10`).
- [ ] **Hotends** named `extruder`, `extruder1` ... up to `extruder11`, sharing one carriage extruder motor (`[extruder_stepper cxm_drive]`).
- [ ] A **probe that can Touch** the bed to find Z (the author uses a Cartographer V4).
- [ ] A **camera** or other fixed point to align each nozzle's XY (the `AXT` step).
- [ ] Klipper with `[save_variables]`, Moonraker, and Mainsail.
- [ ] An afternoon, and a printer you can stand next to.

The pins in `CXM.cfg` are for a FLY Super8 Pro. **You must change them to match your own board.**
Your dock positions, offsets, Z bias and bed centre are **not** shared. You set up your own.

---

## 5. Install

Do this with the printer idle. Restarting Klipper during a print kills it. Full detail is in
[docs/INSTALL.md](docs/INSTALL.md).

**1. Back up.** Copy your whole Klipper config folder and note your Mainsail version.

**2. Klipper side.** Copy `printer-config/CXM.cfg` into your config folder, add `[include CXM.cfg]` to
`printer.cfg`, change the pins to yours, then restart Klipper. Do **not** include `CXM_variables.cfg`.
Type `CXM_HELP` in the console to check it loaded.

**3. Mainsail side.** In `moonraker.conf`:

```
[update_manager mainsail]
type: web
channel: stable
repo: qp1306/mainsail
path: ~/mainsail
```

Restart Moonraker, open Machine, Update Manager, Refresh, and update Mainsail. Hard-refresh the browser.

**4. Go back any time.** Change `repo:` to `mainsail-crew/mainsail` and update. Your Klipper config is untouched.

---

## 6. First run

Work through these in order with the **carriage empty**. `CXM_STATUS` always tells you the next step, and the
Wizards page does the same with pictures. More detail in [docs/FIRST-RUN.md](docs/FIRST-RUN.md).

![First run in order](docs/images/first-run-flow.svg)

| Step              | What you are doing                                                                                            | Why                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| **1 Dock**        | `CXM_DOCK_GOTO TOOL=n`, fit the hotend by hand, jog it into its dock until it latches, `CXM_DOCK_SAVE TOOL=n` | Teaches CXM exactly where each dock is                                            |
| **2 Test**        | `CXM_TEST TOOLS=n CYCLES=5`                                                                                   | Runs pick-up and drop-off cycles. Watch the first ones. Stop with `CXM_TEST_STOP` |
| **3 Camera**      | `AXT0`, centre T0 over the camera, `AXT1`, centre T1 and so on, then `CXM_CAM_VERIFY`                         | Measures each nozzle's X and Y offset from T0                                     |
| **4 Z**           | Heat the hotends to 140 C, `CXM_Z_CALIBRATE APPLY=1`, then `CXM_Z_VERIFY`                                     | Measures each nozzle's height against T0                                          |
| **5 First layer** | Use the Probe and first layer wizard, then `CXM_SAVE_Z_BIAS` after a good babystep                            | Sets how much the first layer is squished                                         |

### How first-layer height is made

T0 is the reference. At the start of every print CXM touches the bed with T0 and works out a **global Z**. Every
other hotend adds its own saved Z offset on top.

![Z model](docs/images/z-model.svg)

---

## 7. Printing

You print from OrcaSlicer as normal. The slicer only has to call `PRINT_START` and `PRINT_END` with the right
numbers. The exact G-code is in [docs/SLICER.md](docs/SLICER.md).

`PRINT_START` does everything before the first line: home, level, find global Z with T0, build the bed mesh, heat
the hotends the print uses, and pick up the first one. `PRINT_END` heats off and **parks the carriage empty** at
the bed centre.

### What happens in one tool change

![Tool change](docs/images/tool-change.svg)

Two safety rules apply throughout:

- **The carriage must be empty when a print ends or is cancelled.** Nothing is left hanging.
- **The Pick-up check reads the switch at every drop-off and pick-up.** If it does not match what CXM expects,
  CXM stops before anything else moves.

---

## 8. When something goes wrong

If a change fails, CXM **pauses the print** and shows a **red message** in the console explaining why. It does not
guess or carry on.

![Recovery](docs/images/recovery.svg)

1. **Read the red message.**
2. **Fix the carriage by hand.** Seat the hotend properly or take it off.
3. **Tell CXM what is on the carriage:** `CXM_SET_TOOL TOOL=n`, or `CXM_SET_TOOL TOOL=-1` if it is empty.
4. **Continue** with `CXM_RESUME` (it reheats the hotend, picks it up and carries on), or cancel the print.

The Macros page has a **Fix** group (Recover, Hotend settings) for this, and `CXM_STATUS` shows the carriage, every
hotend and what to do next.

---

## 9. Everyday commands

| Command                                  | What it does                                                      |
| ---------------------------------------- | ----------------------------------------------------------------- |
| `CXM_HELP`                               | Lists the main commands                                           |
| `CXM_STATUS`                             | Shows the carriage, every hotend's set-up and the next step       |
| `T0` ... `T11`                           | Change to that hotend (the slicer sends these)                    |
| `CXM_UNLOAD`                             | Put the current hotend back in its dock, carriage empty           |
| `CXM_TEST TOOLS=n CYCLES=5`              | Run pick-up and drop-off test cycles. `CXM_TEST_STOP` stops it    |
| `CXM_TOOL_ENABLE TOOL=n ENABLE=1` or `0` | Turn a hotend on or off for use                                   |
| `CXM_SET_TOOL TOOL=n` or `-1`            | Tell CXM what is on the carriage after fixing it by hand          |
| `CXM_RESUME`                             | Continue a print that CXM paused                                  |
| `CXM_Z_PLUS_025` and friends             | Nudge first-layer height for the hotend printing now              |
| `CXM_SAVE_Z_BIAS`                        | Keep a good babystep for future prints                            |
| `CXM_SENSOR CHANGES=0` or `1`            | Pick-up check off or on (leave it on)                             |
| `CXM_SETTINGS`                           | Show the tunable settings. Change them in `CXM.cfg`, then restart |

---

## 10. Questions

**Can I use this on a different printer or carriage?**
Maybe, if the idea matches (docks plus a carriage switch), but the dock motion, speeds and pins are tuned for one
machine. Treat `CXM.cfg` as a worked example to adapt and read, not a drop-in.

**Does it work with my probe?**
The author uses a Cartographer in Touch mode. The first-layer and Z steps assume a probe that can touch the bed.

**How many hotends can I have?**
Up to 12 (T0 to T11). See [docs/ADD-REMOVE-TOOLS.md](docs/ADD-REMOVE-TOOLS.md) for adding or removing one.

**I turned the Pick-up check off to get past a problem. Is that okay?**
Only as a short test. With it off CXM does not know what is on the carriage after every restart, and a missed
pick-up can go on to a Touch with an empty carriage. Fix the cause and turn it back on.

**Will it pause when my filament runs out?**
No. Runout detection was removed in `CXM.cfg` v1.30. The carriage switch cannot tell "ran out" from "came off".

**Can I go back to normal Mainsail?**
Yes. Set the update manager `repo:` back to `mainsail-crew/mainsail`.

---

## 11. Limits and licence

- **No filament-runout pause** (see above).
- **Dock moves use the active acceleration.** A very high acceleration just before a tool change applies to the pick-up. See [docs/SLICER.md](docs/SLICER.md).
- **The printable area must stay clear of the dock zone.** `PRINT_START` refuses objects in front of `print_min_y`.
- **Input shaping needs an accelerometer** (and a one-time symlink, see the shaping guide). Without one the Shaping page says so.
- `printer.example.cfg` mentions a custom Klipper module (`[cxm_home_speed]`) that is **not included**. Leave it
  commented out; Z homing then runs at normal speed.
- Built and tested on **one machine** only.
- Mainsail is GPL-3.0 and so is this fork (see `LICENSE`). If you share a modified copy you must share the source too.

An earlier, shorter version of this README is kept at [docs/README-v1-short.md](docs/README-v1-short.md).
