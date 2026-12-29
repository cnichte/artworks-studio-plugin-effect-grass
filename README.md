# Scene Grass Plugin

Independent Art.Works! Studio scene-effect plugin for procedural grass.

It provides its own provider identity, seed, area configuration and grass parameters.
The shared runtime owns simulation state, frame timing, segment frames and rendering resources.

Grass occupies the surroundings, not the reserved central building site. The host
supplies the complete disc or world-face segment and enforces the site exclusion.
Generation uses a stable, spatially distributed cell budget so large surroundings
stay within the sandbox's memory, execution-time and response-size limits.
