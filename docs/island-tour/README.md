# Tour de l’île

From the Montréal menu choose **Island network**, then Free Ride, then **Tour de l’île**. Choose a starting area and direction. The gold dot marks the start. Full route uses distance and finishes back at the start. Pick a time for a shorter session with U-turns. The 5.2 km Old Port ride retains the Clock Tower quest and its original storage.

![Start at Senneville](course.png)

## Design and scope

This is a stylized perimeter course. The shoreline, building placement, mountain relief, rolling grades and landmark spacing are authored for gameplay. The course is unsuitable for outdoor navigation. The river side of the road remains open for views of ships and swimming geese. Scenery follows the rideable corridor. Ten [inland routes](../crossings) now connect to this perimeter. Old Port on the lap is a compressed interpretation of the waterfront. Switch back to the pilot for the detailed local streets.

The closed spline feeds the existing road network, trainer, HUD, hero and ride clock. The road and camera use the same five-metre profile. The world builds 3D scenery around the rider and releases sections behind them. Re-entering a section reproduces its layout. All models and textures come from the project or are built from original primitives.

## Verification

Run the Node tests with `node --test tests/*.test.cjs tests/*.test.mjs`. The island tests cover terrain, section continuity, scenery and both directions from 37 starts. To check the UI with Playwright and a static server, run `node tests/island-tour-browser.cjs http://127.0.0.1:8000 /tmp/tour`. This simulates the approach to the finish by advancing the distance counter. It does not measure a continuous multi-hour ride, phone frame rates or Bluetooth hardware.

The screenshots below use Chromium at 844 × 390 with simulated power.

### Pont Jacques-Cartier

![Riding under the bridge](bridge.png)

### Lachine

![Riverside mill](lachine.png)

### Montréal-Est

![Container ship along the east end](east.png)
