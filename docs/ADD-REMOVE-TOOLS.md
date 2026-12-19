# Adding and removing tools (hotends)

CXM supports up to 12 hotends, T0 to T11. T0 is the reference: every other hotend's offsets are measured from it.
A tool exists in three places. Keep them in step:

1. **The wiring and Klipper sections** in `CXM.cfg` (`[extruderN]`, its fans).
2. **The saved data** in `CXM_variables.cfg` (dock position, offsets, on/off), written by CXM itself.
3. **The switch** `CXM_TOOL_ENABLE`, which tells CXM whether a hotend may be used.

Do all of this with the printer idle and the carriage empty. Restarting Klipper during a print kills it.

## Add a tool

### 1. Wire it and add it to Klipper

- Heater and thermistor: each hotend needs its own heater output and thermistor input. On the owner's board
  T0 to T4 are on the mainboard; T5 and up need an expansion board.
- In `CXM.cfg`, find the `[extruderN]` block for your number. For T5 and up it is commented out. Remove the
  `#` marks and put in your real pins (the `EXP:` placeholders are examples). For T6 to T11, copy a block,
  change the number and use your pins. Set `sensor_type` to match your thermistor.
- Add the new heater to the **heatsink fan lists**. There is the `heater:` line of `[heater_fan hotend_heatsinks_fan]`
  and, if you use it, `[heater_fan carriage_heatsink]`. If you forget, that fan will not run while the new hotend is hot.
- If you use dock fans, uncomment or copy `[heater_fan dock_fan_tN]` for the new tool.
- Restart Klipper.

### 2. Tune the heater

```
PID_CALIBRATE HEATER=extruderN TARGET=220
SAVE_CONFIG
```

For T0 the heater is `extruder`. For T1 and up it is `extruder1`, `extruder2` and so on. The placeholder PID values in
the file are only there so it loads; always run `PID_CALIBRATE`.

### 3. Teach CXM where it lives

On the Wizards page, or in the console, with the carriage empty:

```
CXM_DOCK_GOTO TOOL=n        # carriage waits at the loading spot
                            # fit the hotend by hand, jog it into its dock until it latches
CXM_DOCK_SAVE TOOL=n
```

### 4. Test, align and set Z

```
CXM_TEST TOOLS=n CYCLES=5   # watch the first cycles, stop any time with CXM_TEST_STOP
AXT0 ... AXTn               # camera XY: centre each hotend over the camera (see FIRST-RUN.md)
CXM_CAM_VERIFY
CXM_Z_CALIBRATE APPLY=1     # hotends at 140 C
CXM_Z_VERIFY
```

Only the new tool needs a dock and test. The camera and Z steps re-measure it against T0, so run them for the
new tool as well.

### 5. Turn it on

```
CXM_TOOL_ENABLE TOOL=n ENABLE=1
```

CXM refuses this if the tool has no saved dock yet. The Cockpit then shows the tool as ready.

## Remove a tool, or take it out of use

### Just stop using it (reversible)

```
CXM_UNLOAD                          # if it is on the carriage, park it first
CXM_TOOL_ENABLE TOOL=n ENABLE=0
```

CXM will not pick it up and will refuse a print that asks for it. Its dock and offsets stay saved, so
`ENABLE=1` brings it back later without redoing the set-up. This is how the owner's T5 is shown as **disabled**.

### Take it out for good

1. Disable it as above (park it first).
2. In `CXM.cfg`, put a `#` in front of the `[extruderN]` block and remove its name from the `heater:` lines of
   the heatsink fan sections. Comment out its dock fan if it has one.
3. Restart Klipper.

Leftover `tN_...` values in `CXM_variables.cfg` do no harm and are ignored while the tool is off. If you want them
gone, stop Klipper, edit that file, and start it again. Do not edit it while Klipper is running because CXM
rewrites it.

## Things to check afterwards

- `CXM_STATUS` shows the carriage and the next step.
- The slicer should only ask for tools that are enabled. `PRINT_START` reads the `T0_TEMP` ... `T11_TEMP` values the
  slicer sends (see [SLICER.md](SLICER.md)) and stops before printing if one of those hotends is not usable.
- If the carriage was fitted with a hotend by hand while the pick-up check was off, run `CXM_SET_TOOL TOOL=n` (or
  `-1` if empty) so CXM knows what is on it.
- Never remove the pick-up check as a way round a docking problem. `CXM_SENSOR CHANGES=0` is available, but a missed
  pick-up then goes on to a Touch with an empty carriage.
