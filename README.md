# Scene Grass Plugin

Independent Art.Works! Studio scene-effect plugin for procedural grass.

It provides its own provider identity and compact grass field parameters. The shared
runtime applies the instance seed, area configuration and segment frame and generates
a bounded, camera-local field of instanced grass blades.

Grass occupies the surroundings, not the reserved central building site. The host
supplies the complete disc or world-face segment and enforces the site exclusion.
Blades are deterministic per spatial cell. Their roots and animated footprint respect
the site, segment boundary and configured area regions. Quality levels bound the number
of visible instances. The grass currently grows on a flat surface; terrain is not connected.
The host also renders a masked distant ground cover and shares a scene-wide budget
between grass fields. Excess fields are reported rather than silently rendered.

Build with `npm install` followed by `npm run build`. The host must support the compact
grass field contribution. Its visual swaying is not yet connected to shared wind physics.
