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

## Notes

- Do not measure during a print. The page blocks it.
- The test needs CXM to know what is on the carriage. If it does not, run `CXM_SET_TOOL TOOL=n` (or `-1`) first.
- `SAVE_CONFIG` replaces the shaper type and frequency in your `[input_shaper]` entry. Note your old values first
  if you want to compare.
