# Install

Do this when the printer is idle. A Klipper restart during a print kills it.

## 1. Back up

- Copy your whole Klipper config folder (`printer_data/config`) somewhere safe.
- Note your current Mainsail version (Machine, Update Manager).

## 2. Klipper side

1. Copy `printer-config/CXM.cfg` into your config folder.
2. Add `[include CXM.cfg]` to your `printer.cfg`. Do **not** include `CXM_variables.cfg`.
3. Edit `CXM.cfg` for your machine. At minimum:
   - the carriage switch pin (`[gcode_button cxm_tool_detect]`),
   - the carriage motor pins (`[extruder_stepper cxm_drive]` and its TMC section),
   - each hotend's heater and thermistor pins (`[extruder]`, `[extruder1]` ...). The notes at the top of that part of
     the file explain the wiring. In the owner's file T0-T4 are on; yours may differ.
4. Use `printer-config/printer.example.cfg` as a guide for `PRINT_START`, `PRINT_END`, `PAUSE`, `RESUME` and
   `CANCEL_PRINT`. Do not copy its hardware sections.
5. Restart Klipper, then type `CXM_HELP` in the console. `CXM_STATUS` always tells you the next step.

## 3. Mainsail side

In `moonraker.conf`, replace your Mainsail update entry with:

```
[update_manager mainsail]
type: web
channel: stable
repo: qp1306/mainsail
path: ~/mainsail
```

Restart Moonraker, then Machine, Update Manager, Refresh, and update Mainsail. Hard-refresh the browser.
You should see a Cockpit page with the CXM panels.

## 4. Going back

Set `repo: mainsail-crew/mainsail`, refresh and update. Your Klipper config is untouched.
