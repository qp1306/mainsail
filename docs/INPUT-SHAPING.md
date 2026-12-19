# Input shaping in one click

The **Wizards, Shaping** page measures your printer's resonances, picks the best input shaper for X and Y,
draws the graphs and shows the recommendation. You press one button.

## One-time set-up

1. **An accelerometer in Klipper.** The author uses the one on the Cartographer V4.0/4.1:

   ```
   [adxl345]
   cs_pin: cartographer:PA0
   spi_bus: spi1
   axes_map: y,x,z

   [resonance_tester]
   accel_chip: adxl345
   probe_points:
       225, 258, 20
   ```

   - `cs_pin` and `spi_bus` depend on your probe version. The Cartographer docs list the right block for each, and a
     wrong `cs_pin` can stop Klipper booting.
   - `axes_map` depends on how the accelerometer is mounted. If it is wrong, the graphs show most of the energy on the
     wrong axis. Test with `TEST_RESONANCES AXIS=Y`: the energy should sit mostly in the `psd_y` column. The author's
     probe needed `y,x,z`.
   - `probe_points` is where the toolhead shakes. Choose a point with clear space around it.

2. **A link so the page can read Klipper's result files.** Klipper writes them to `/tmp`, which a web page cannot read.
   On the printer's computer, once:

   ```
   ln -s /tmp ~/printer_data/config/klipper_tmp
   ```

   This adds a `klipper_tmp` folder to Mainsail's config files. It shows what Klipper leaves in `/tmp`, on your own
   network. Without it the page still runs the test and shows the recommendation as text, but without the graphs.

## Using it

1. Open **Wizards**, **Shaping**.
2. Check what is on the carriage. Hotends differ in weight, so the result is for the one mounted.
3. Press **Measure and recommend** and confirm. The page homes if needed, then runs `SHAPER_CALIBRATE NAME=cxm`.
   It shakes X then Y. It is loud and takes a few minutes.
4. The page shows, for each axis, the graph and a table of every shaper with its frequency, the vibration left,
   the smoothing and the highest acceleration it suits. The recommended one is marked in green.
5. Klipper has already switched the recommended shapers on, so you can print with them straight away.
   Press **Save to printer.cfg** to keep them. This restarts Klipper.

## Reading the graph

The graph is drawn like Klipper's own "Frequency response and shapers" plot.

- **Solid lines, left axis:** how much the axis vibrates at each frequency. Purple is X+Y+Z, and red, green and blue are
  the accelerometer's X, Y and Z. Peaks are resonances.
- **Cyan line:** the same vibration after the recommended shaper. It should sit well below the purple line at the peaks.
- **Dotted lines, right axis:** how much of a vibration each shaper lets through (1.0 = all, 0 = none). Each dips near
  its own frequency. The recommended shaper is the thicker dash-dot line.
- **Legend, top right:** each shaper with its frequency, the vibration left (`vibr`), the smoothing it adds (`sm`) and
  the highest acceleration it suits (`accel`), as worked out by Klipper.

## An example result

This is what the page draws for the author's printer (measured with the carriage empty). The numbers in the legend are
Klipper's own.

![Example input shaping graph](images/shaping-graph-example.png)

| Axis | Recommended           | Vibration left | Smoothing | Highest acceleration it suits |
| ---- | --------------------- | -------------- | --------- | ----------------------------- |
| X    | `mzv` at 93.4 Hz      | 0.5%           | 0.055     | 23,700 mm/s²                  |
| Y    | `2hump_ei` at 85.2 Hz | 0.0%           | 0.129     | 4,200 mm/s²                   |

## Choosing max_accel and square_corner_velocity

The "highest acceleration it suits" figure is the most the shaper can run before it smooths corners too much. It depends
on your `square_corner_velocity`: a high value leaves less room. These are the author's Y numbers for the same measurement:

| square_corner_velocity | Y `2hump_ei` highest acceleration |
| ---------------------- | --------------------------------- |
| 21                     | 4,200                             |
| 13                     | about 6,500                       |
| 10                     | about 7,300                       |
| 5                      | about 7,700                       |

Set `max_accel` in `[printer]` at or under the lower of your two axes. The author lowered `square_corner_velocity`
from 21 to 13 and kept `max_accel: 6000`. After you change it, measure again so the page shows the real figure.

## Measure with a hotend on the carriage

Hotends add weight, so the resonances move a little. Measure with the hotend you print with most. `2hump_ei` copes best
with the small shifts you get when you change hotends. If the page shows a shaper moving by more than about 3 Hz between
two hotends, pick the shaper for the heavier one and check the other.

## Coming back to the page

The page remembers the last run. Leave it, come back, or reload, and it reads the console history and the result files
again and shows the graphs. If a run is still going, it picks that up too.

## Notes

- Do not measure during a print. The page blocks it.
- The test needs CXM to know what is on the carriage. If it does not, run `CXM_SET_TOOL TOOL=n` (or `-1`) first.
- `SAVE_CONFIG` replaces the shaper type and frequency in your `[input_shaper]` entry. Note your old values first
  if you want to compare.
