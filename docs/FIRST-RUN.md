# First run

Follow this in order, with the carriage empty. `CXM_STATUS` shows the next step at any time and
`CXM_HELP` lists the commands. The Wizards page walks through the same steps with pictures.

![First run in order](images/first-run-flow.svg)

The Wizards page walks through the first four steps with pictures:

![Wizards](images/screenshot-wizards.png)

1. **Dock each hotend.** `CXM_DOCK_GOTO TOOL=n`, fit the hotend by hand, jog it into its dock until it latches,
   then `CXM_DOCK_SAVE TOOL=n`.
2. **Test the changes.** `CXM_TEST TOOLS=n CYCLES=5`. Stop with `CXM_TEST_STOP`. Watch the first cycles.
3. **Camera alignment.** `AXT0`, centre T0 over the camera, `AXT1`, centre T1, and so on. `CXM_CAM_VERIFY` saves the last one.
4. **Z.** Heat the hotends to 140 C, then `CXM_Z_CALIBRATE APPLY=1`. Check with `CXM_Z_VERIFY`.
5. **First layer.** New or changed Cartographer: run the "Cartographer" wizard first. Then use the "Probe & first layer" wizard, then `CXM_SAVE_Z_BIAS` after a good babystep.

## How the first layer height is made

![Z model](images/z-model.svg)

## If a change fails

Read the red CXM message in the console. Fix the carriage by hand, then `CXM_SET_TOOL TOOL=n` (or `-1` if empty).
During a print, continue with `CXM_RESUME`.

## The pick-up check

The carriage switch confirms that a hotend is really on the carriage. Leave `CXM_SENSOR CHANGES=1` on.
Turning it off means a missed pick-up can go on to a Touch with an empty carriage.
