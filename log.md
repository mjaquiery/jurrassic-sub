# Log

2026-11-26 - 0.5FTE:
- designed and built first playable Jurassic Sub (Three.js, procedural creatures, WebAudio, PWA, Pages CI)
- added flora as inspectable things, first-person cockpit with dashboard screen and 1 m kid, three dive-site regions, food-web hunt/flee/fight/graze with cartoon pops and off-camera respawns, glowing zone boundary, nicer portraits
- loading screen for dive sites, centred icon buttons, downward bias (sub settles near floor, creatures swim lower), bouncy zone walls; v1.2.0

2026-11-30 - 0.1FTE:
- diagnosed red CI (stale dependabot PRs), bumped GitHub Actions to latest majors (PR #5)
- flaky e2e: sub sinks to cruise height during identify test; park at cruise height
- merged deps (playwright 1.65.1, vitest 5), closed dependabot PRs, npm audit clean
- feedback round: 16-sided boundary wall (nearest two sides only), no 🚧/1 m kid, sub sinks to 1.8 m and drifts back, edge-of-screen touches turn on the spot, round radar with big-animal blips, bigger zones (r 125), merged Clay Bay + Coral Garden, new Shell Shallows zone (Hybodus, Lepidotes, Devil's Toenail, Sea Urchin)
- slower drift/sink (2.5 m cruise), speed + depth gauges, creatures notice food below them and dive for it (plant nibbling ~10-30x more often)
- dashboard dials: compass, tilt, interaction meter (emoji grows with the action nearest screen centre)
- released v1.3.0
- borderless wrap-around world: 250 m repeating tile with seamless floor, creatures shown at nearest copy
