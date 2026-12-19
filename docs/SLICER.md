# OrcaSlicer set-up

CXM's `PRINT_START` and `PRINT_END` (in `printer-config/printer.example.cfg`) do the whole start and end of a print:
home, level, find the global Z with T0, make the bed mesh, heat, pick up the first hotend, and at the end park the
carriage empty. The slicer only has to call them with the right numbers.

In OrcaSlicer go to **Printer settings, Machine G-code**.

## Machine start G-code

```
SET_PRINT_STATS_INFO TOTAL_LAYER=[total_layer_count]
PRINT_START BED_TEMP=[bed_temperature_initial_layer_single] TOOL=[initial_tool]{if is_extruder_used[0]} T0_TEMP={nozzle_temperature_initial_layer[0]}{endif}{if is_extruder_used[1]} T1_TEMP={nozzle_temperature_initial_layer[1]}{endif}{if is_extruder_used[2]} T2_TEMP={nozzle_temperature_initial_layer[2]}{endif}{if is_extruder_used[3]} T3_TEMP={nozzle_temperature_initial_layer[3]}{endif}{if is_extruder_used[4]} T4_TEMP={nozzle_temperature_initial_layer[4]}{endif} TOOL_CHANGES={total_toolchanges}
```

## Machine end G-code

```
PRINT_END
```

## Layer change G-code

In **Printer settings, Machine G-code, Layer change G-code**:

```
SET_PRINT_STATS_INFO CURRENT_LAYER={layer_num + 1}
```

Together with `TOTAL_LAYER` in the start G-code, this gives Mainsail the "Layer 508 of 809" display on the Cockpit.
OrcaSlicer counts layers from 0, so the `+ 1` makes the first layer show as 1.

## What each part does

| Part                                | Meaning                                                                                                                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SET_PRINT_STATS_INFO TOTAL_LAYER=` | Gives Mainsail the total layer count (the layer change G-code sends the current one)                                                                                                             |
| `BED_TEMP=`                         | Bed temperature for the first layer                                                                                                                                                              |
| `TOOL=`                             | The hotend that prints first (`[initial_tool]`)                                                                                                                                                  |
| `T0_TEMP=` ... `T4_TEMP=`           | First-layer temperature for each hotend **the print uses**. The `{if is_extruder_used[n]}` wrappers leave out hotends the model does not need, so CXM only heats and checks the ones it will use |
| `TOOL_CHANGES=`                     | Total number of hotend changes in the print, for the "432 / 813 changes" counter on the Cockpit. With one hotend, CXM treats it as a single-colour print                                         |

## More than five hotends

The example stops at T4 because that is how many the owner's machine has wired. `PRINT_START` accepts `T0_TEMP` to `T11_TEMP`.
For T5 and up, add the same pattern, for example:

```
{if is_extruder_used[5]} T5_TEMP={nozzle_temperature_initial_layer[5]}{endif}
```

## Before you print

- Enable only the hotends you have. A print that uses a hotend that is switched off, or has no saved dock,
  is refused before anything heats (`CXM_PRINT_CHECK` runs on the hotends found in the `Tn_TEMP` values).
- Do not add your own homing, bed heating or purge lines to the start G-code. `PRINT_START` already does them.
- The tool change G-code and the filament settings in OrcaSlicer must send `T0` to `T11`, which CXM turns into a
  dock swap. Check your own change G-code against `CXM.cfg` before the first multi-colour print, and test with a small
  one first.
- Test a print with `CXM_NO_FILAMENT` or a dry run before you trust the first full job. See `CXM_HELP`.

## Printer preset: area and limits

These settings are in OrcaSlicer's **Printer settings** and are easy to get wrong for a toolchanger.

- **Printable area.** Use the area your printer really prints, not the whole bed. `PRINT_START` refuses objects in front of
  `print_min_y` (the dock area at the front), so a model placed there slices fine and then fails to start. The author uses
  X 110 to 340 and Y 170 to 362.
- **Machine limits.** Set the acceleration limits for X, Y, extruding and travel to your Klipper `max_accel`
  (for example 6000), not the 20,000 that is common in presets. Orca uses them for print-time estimates and to cap accelerations.
- **Emit machine limits to G-code.** Turn it off if your exported G-code starts with `M201`, `M203` or `M205` lines that
  Klipper does not use.
- **Extruder offsets.** Leave every extruder at `0x0`. CXM applies the offsets itself.
- **Change filament G-code.** Leave it empty. Orca then sends plain `T0` to `T11`, which CXM turns into a dock swap.
- **Retraction at a tool change.** Orca's "retract length toolchange" (for example 2 mm) does the real retraction. CXM
  adds a short pick-up retract of its own (0.6 mm by default). Together they work well.

## Accelerations in the process preset

Keep every acceleration at or under `max_accel`. A sensible set for `max_accel: 6000`:

| Setting                              | Value                          |
| ------------------------------------ | ------------------------------ |
| Normal printing                      | 6000                           |
| Outer wall                           | 4000                           |
| Inner wall                           | 6000                           |
| Bridge                               | 50%                            |
| Sparse infill, internal solid infill | 100% (follows Normal printing) |
| First layer                          | 500                            |
| Top surface                          | 3000                           |
| Travel                               | 3400                           |
| accel_to_decel                       | on, 50%                        |

Speeds around 100 to 140 mm/s suit this, limited mainly by the filament's maximum volumetric speed. Slow the top
surface to about 80 to 90 mm/s for a smoother finish.

**Travel acceleration and tool changes.** CXM's dock moves use whatever acceleration is active, because the change
macros do not set their own limit. A high acceleration just before a tool change therefore applies to the pick-up. Keep
travel moderate, and watch the first few multi-colour prints.

## Filament presets

- A filament preset runs its own start and end G-code. If it calls a macro or fan that your printer does not have
  (for example `SET_FAN_SPEED FAN=nevermore`), Klipper stops with an error at the start of the print. Check the
  start and end G-code of every filament you use.
- Keep presets for other printers out of your CXM list. Presets for another machine often carry their own start G-code
  and limits.
- Pressure advance set in the filament preset is applied to the active hotend, and the shared carriage extruder follows
  it. Tune it per filament.
