# Montréal island network

Choose **Island network** on the Montréal screen, then Free Ride. The selector above the elevation profile lists the perimeter and ten point-to-point courses. The gold dot marks the start. Pick either endpoint or, for the perimeter, any of the 37 starting areas.

**Full route** ends at the destination. Timed rides continue for the chosen duration. At a junction follow the default arrow or select a different exit. Taking another route keeps the distance and time already ridden. In distance mode the remaining goal follows the new route to its endpoint, or one circuit for a turn onto the perimeter.

![Route selector](routes.png)

## Course guide

Distances come from the game graph. Climb is measured in the listed direction. Terrain, street alignments and landmarks are stylized for the game. These routes are unsuitable for outdoor navigation.

| Course | Start → finish | km | Climb | Features |
|---|---|---:|---:|---|
| Canal de Lachine | Canal de Lachine → Vieux-Port | 12.4 | 18 m | Canal banks, tugs, silos, Atwater |
| Quartier des spectacles | Verdun → Pont Jacques-Cartier | 12.1 | 47 m | Downtown towers, stages, Place des Arts |
| La montagne | Centre-ville → Ahuntsic | 9.0 | 142 m | Forest climb, summit cross, lookouts |
| La Main | Vieux-Port → Sault-au-Récollet | 11.0 | 36 m | Brick shops, Jean-Talon stalls |
| Marché au Stade | Outremont → Hochelaga | 14.3 | 21 m | Markets, arenas, Olympic Stadium |
| Les escaliers du Plateau | Mont Royal → Montréal-Nord | 13.2 | 25 m | Exterior stairs, terraces, Rosemont |
| Les quais de l’Est | Stade olympique → Montréal-Est | 9.1 | 28 m | Stadium district, cranes and silos |
| Les deux rivières | Rivière-des-Prairies → Promenade Bellerive | 8.7 | 32 m | Woodland, gardens and gazebos |
| Traversée de l’Ouest | Pointe-Claire → Roxboro | 9.4 | 24 m | Village houses, woods, Dollard |
| Des parcs au cœur de l’île | Cap-Saint-Jacques → Outremont | 27.1 | 124 m | West Island woods, Dorval, Saint-Laurent |

## Rider views

![Canal](route-1.png)
![Mont Royal](route-3.png)
![La Main](route-4.png)
![Olympic district](route-5.png)
![Plateau](route-6.png)

## Checks

Run the Node suite and serve the static site as described in AGENTS.md. With Playwright and Chromium installed run `node tests/crossings-browser.cjs http://127.0.0.1:8000 /tmp/crossings`. The browser test selects each course and direction, simulates a turn at Atwater, then moves the ride to sample viewpoints for screenshots. The HUD distances in these captures reflect repositioning. The graph tests advance across each leg in both directions. No multi-hour endurance run, Android benchmark or physical trainer test is implied.
