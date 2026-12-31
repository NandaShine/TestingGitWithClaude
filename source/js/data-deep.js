/* ---------- More to explore ----------
   Comets around the Sun, and star systems, nebulae and black holes in the galaxy.
   Everything here is drawn by code, from comets.js, systems.js, nebula.js and blackhole.js. */

/* near, far : closest and farthest distance from the Sun, in scene units, matched to the compressed planet orbits
   year (Earth years), incline and node (radians), direction (-1: against the planets), start (0 = closest to the Sun) */
const COMETS = [
  { name: 'Halley’s Comet', type: 'Short-period comet', radius: .3, near: 12.7, far: 126, year: 76, incline: .32, node: 2.2, direction: -1, start: -.3,
    desc: 'The most famous comet, and the only one easily seen by eye that can appear twice in a human lifetime. People have recorded its visits for more than 2,000 years.',
    facts: { 'Nucleus': 'About 15 × 8 km', 'One orbit': 'About 76 years', 'Closest to Sun': '88 million km', 'Last visit': '1986', 'Next visit': '2061', 'Direction': 'Opposite to the planets' } },
  { name: 'Hale–Bopp', type: 'Long-period comet', radius: .42, near: 19.5, far: 175, year: 2500, incline: 1.25, node: .5, direction: 1, start: -.16,
    desc: 'The Great Comet of 1997. It was visible without a telescope for about 18 months, longer than any other comet on record. Its real path reaches far beyond Neptune and is drawn much shorter here.',
    facts: { 'Nucleus': 'About 60 km', 'One orbit': 'About 2,500 years', 'Closest to Sun': '137 million km', 'Discovered': '1995, by Alan Hale and Thomas Bopp', 'Closest approach': 'April 1997' } },
  { name: '67P/Churyumov–Gerasimenko', label: '67P', type: 'Jupiter-family comet', radius: .28, near: 23.5, far: 53, year: 6.45, incline: .12, node: 4.1, direction: 1, start: .35, lobes: true,
    desc: 'The first comet ever orbited and landed on. The Rosetta spacecraft reached it in 2014 and found two lumps joined together, a bit like a rubber duck.',
    facts: { 'Size': 'About 4 km across', 'One orbit': 'About 6.4 years', 'Closest to Sun': '186 million km', 'Explored by': 'Rosetta and its lander Philae, 2014 to 2016' } },
  { name: 'Encke', type: 'Short-period comet', radius: .24, near: 9, far: 44, year: 3.3, incline: .21, node: 5.4, direction: 1, start: -.5,
    desc: 'It has one of the shortest orbits of any bright comet. Dust it leaves behind causes the Taurid meteor showers, seen from Earth each autumn.',
    facts: { 'Nucleus': 'About 5 km', 'One orbit': '3.3 years', 'Closest to Sun': '50 million km', 'Meteor shower': 'Taurids, October and November' } }
];
for (const comet of COMETS) Object.assign(comet, { moons: [], sightsTitle: 'What you are seeing', sights: [
  ['Nucleus', 'A dark lump of ice, dust and rock. It is drawn far larger than it really is'],
  ['Coma', 'A cloud of gas and dust, released as the Sun warms the ice'],
  ['Blue tail', 'Gas pushed straight away from the Sun by the solar wind'],
  ['Pale tail', 'Dust, which lags behind and curves. Both tails shrink and vanish far from the Sun']] });

const MOVED = 'Moved away from the Sun so you can see it';
const insideHole = (name, desc, time) => ({ name: 'Inside ' + name, type: 'Beyond the event horizon', desc,
  facts: { 'Way out': 'None', 'Time left to the centre': time, 'Escape speed': 'Faster than light' }, sightsTitle: 'What you are seeing',
  sights: [['This is imagination', 'No one can see inside a black hole, because no light or signal ever gets out. This view is an artistic idea, not a simulation'],
    ['Bright ring', 'The last light from the universe outside, falling in with you'], ['Dark middle', 'The singularity, where our present laws of physics stop working']] });

/* Star systems
   stars   : { name, size, color (none = like the Sun), share (its part of the pair's orbit), at (fixed position) }
   pair    : { distance, stretch, period } when two stars circle each other
   planets : [name, radius, orbit, period in days, texture, tint, note, index of its star]                        */
const STAR_SYSTEMS = [
  { name: 'Alpha Centauri', type: 'Triple star system', at: [.548, .655], view: 175,
    desc: 'Our nearest neighbours. Two Sun-like stars circle each other, while the small red dwarf Proxima Centauri travels far around them both. Proxima is the closest star to the Sun.',
    facts: { 'Distance from Earth': '4.2 to 4.4 light-years', 'Stars': '3', 'A and B circle each other in': 'About 80 years', 'Constellation': 'Centaurus', 'Place on this map': MOVED },
    stars: [{ name: 'Alpha Centauri A', size: 8.5, share: .46 }, { name: 'Alpha Centauri B', size: 6, color: '#ff9a4a', share: -.54 },
      { name: 'Proxima Centauri', size: 2.6, color: '#ff4a26', at: [-62, 10, -22] }],
    pair: { distance: 50, stretch: .52, period: 34 },
    planets: [['Proxima d', .4, 6, 5.1, 'Mercury', '#d8b8a8', 'A very light world, about a quarter of Earth’s mass', 2], ['Proxima b', .7, 10, 11.2, 'Mars', '#c9b6b0', 'About Earth’s mass, at a distance where liquid water might be possible', 2]],
    extra: [['Alpha Centauri A', 'Slightly larger and brighter than the Sun'], ['Alpha Centauri B', 'A little smaller and more orange than the Sun'], ['Proxima Centauri', 'A red dwarf. Really about 13,000 times the Earth–Sun distance from the pair, drawn much closer here']] },
  { name: 'TRAPPIST-1', type: 'Red dwarf with seven planets', at: [.375, .69], view: 165,
    desc: 'Seven rocky planets, all about the size of Earth, packed around a tiny cool star. The whole system would fit well inside the orbit of Mercury. The green band marks where liquid water might be possible.',
    facts: { 'Distance from Earth': 'About 41 light-years', 'Planets': '7', 'Star’s width': 'About 12% of the Sun’s', 'Star’s temperature': 'About 2,300 °C', 'Constellation': 'Aquarius', 'Place on this map': MOVED },
    stars: [{ name: 'TRAPPIST-1', size: 7, color: '#ff4a22' }], zone: [38, 62],
    planets: [['b', 1.7, 14, 1.51, 'Mercury', '#e0b49a', 'Year of 1.5 days, very hot'], ['c', 1.7, 20.5, 2.42, 'Venus', '#d9a890', 'Webb found no thick carbon dioxide air'], ['d', 1.2, 28, 4.05, 'Mars', '#d8b8a0', 'One of the smallest of the seven'],
      ['e', 1.45, 41, 6.1, 'Earth', '#ffffff', 'The best candidate for surface water'], ['f', 1.6, 50, 9.21, 'Neptune', '#c8e4ee', 'May be rich in water or ice'], ['g', 1.75, 59, 12.35, 'Uranus', '#cfe0e6', 'The largest of the seven'], ['h', 1.15, 70, 18.77, 'Moon', '#c4d8ee', 'Cold and probably icy']] },
  { name: 'Kepler-90', type: 'Sun-like star with eight planets', at: [.4, .745], view: 200,
    desc: 'The first system found with as many planets as our own. Small worlds are close in and giants farther out, like at home, but all eight would fit inside Earth’s orbit.',
    facts: { 'Distance from Earth': 'About 2,800 light-years', 'Planets': '8', 'Discovered with': 'Kepler space telescope', 'Constellation': 'Draco', 'Place on this map': MOVED },
    stars: [{ name: 'Kepler-90', size: 8, color: '#fff2dc' }],
    planets: [['b', 1, 14, 7, 'Mercury', '#e6c2a4', 'Year of 7 days'], ['c', .95, 19, 8.7, 'Mars', '#e0b89a', 'Year of 9 days'], ['i', 1, 24.5, 14.4, 'Venus', '#d2a487', 'Found in 2017 with the help of machine learning'],
      ['d', 1.7, 34, 59.7, 'Neptune', '#b9d2e8', 'Almost three times Earth’s width'], ['e', 1.6, 42, 91.9, 'Uranus', '#d6e6e0', 'A small Neptune-like world'], ['f', 1.7, 50.5, 124.9, 'Neptune', '#d8c8ee', 'A small Neptune-like world'],
      ['g', 3, 64, 210.6, 'Saturn', '#f0dcc0', 'A gas giant, a little smaller than Saturn'], ['h', 3.6, 82, 331.6, 'Jupiter', '#ffffff', 'About as wide as Jupiter, with a year of 332 days']] },
  { name: 'Kepler-16', type: 'Planet with two suns', at: [.452, .782], view: 165,
    desc: 'A planet that circles two stars at once. Anyone floating in its clouds would see double sunsets, like on Tatooine in Star Wars. It was the first planet confirmed to do this.',
    facts: { 'Distance from Earth': 'About 245 light-years', 'Stars': '2', 'Stars circle each other in': '41 days', 'Discovered': '2011', 'Constellation': 'Cygnus, the Swan', 'Place on this map': MOVED },
    stars: [{ name: 'Kepler-16 A', size: 8, color: '#ff9c50', share: .23 }, { name: 'Kepler-16 B', size: 3.4, color: '#ff4a26', share: -.77 }],
    pair: { distance: 28, stretch: .16, period: 14 },
    planets: [['Kepler-16 b', 3.6, 62, 228.8, 'Saturn', '#e8d8cc', 'About the size of Saturn, with a year of 229 days']],
    extra: [['Kepler-16 A', 'An orange star, about 70% of the Sun’s mass'], ['Kepler-16 B', 'A red dwarf, about 20% of the Sun’s mass']] }
].map(system => ({ ...system, sightsTitle: 'In this system', sights: [...(system.extra || []),
  ...system.planets.map(([name, , , , , , note]) => [name.length === 1 ? 'Planet ' + name : name, note]),
  ['About this picture', 'Sizes and distances are not to scale. Nobody has seen these planets up close, so their surfaces are imagined']] }));

/* Nebulae
   cloud : which shape nebula.js draws. reach: its size in scene units
   lights: [name, x, y, z, glow size, colour], stars inside the cloud, positions from -1 to 1 */
const NEBULAE = [
  { name: 'Orion Nebula', type: 'Star-forming nebula', at: [.548, .776], view: 165, reach: 75, cloud: 'nursery',
    desc: 'The nearest large star nursery, visible to the naked eye as a fuzzy spot in Orion’s sword. Young, hot stars in the middle light up the gas and are hollowing out the cloud.',
    facts: { 'Distance from Earth': 'About 1,350 light-years', 'Width': 'About 24 light-years', 'Also called': 'Messier 42', 'Constellation': 'Orion', 'Place on this map': MOVED },
    lights: [['Trapezium stars', .05, .05, .22, 13, '#dfeaff'], ['', .09, .08, .2, 9, '#dfeaff'], ['', .02, .1, .24, 8, '#dfeaff'], ['', .1, .02, .25, 8, '#dfeaff'], ['', -.35, .2, .3, 6, '#ffd9c0'], ['', .4, -.25, .1, 6, '#cfe0ff'], ['', -.2, -.4, .2, 5, '#ffd9c0'], ['', .3, .42, -.1, 5, '#cfe0ff']],
    sights: [['Trapezium stars', 'A tight group of very hot young stars. They power the glow of the whole nebula'], ['Pink gas', 'Hydrogen, glowing because of the stars’ ultraviolet light'], ['Dark lanes', 'Thick dust that blocks the light behind it']] },
  { name: 'Eagle Nebula', type: 'Star-forming nebula', at: [.488, .651], above: true, view: 160, reach: 75, cloud: 'pillars',
    desc: 'Home of the Pillars of Creation, towers of cold gas and dust several light-years tall. The Hubble telescope made them famous in 1995. New stars are forming inside them.',
    facts: { 'Distance from Earth': 'About 5,700 light-years', 'Tallest pillar': 'About 4 light-years', 'Also called': 'Messier 16', 'Constellation': 'Serpens, the Serpent' },
    lights: [['', .1, .78, .1, 10, '#dfeaff'], ['', -.25, .7, -.1, 8, '#dfeaff'], ['', .42, .55, .2, 7, '#dfeaff'], ['', -.6, .3, .1, 5, '#ffd9c0'], ['', .6, .1, -.2, 5, '#cfe0ff'], ['', .3, -.3, .5, 4, '#ffb090']],
    sights: [['Pillars of Creation', 'Dense gas that has survived while the thinner gas around it was blown away'], ['Glowing edges', 'Light from hot young stars above is slowly boiling the pillars away'], ['Colours', 'Similar to Hubble’s famous picture, which uses false colours to show different gases']] },
  { name: 'Crab Nebula', type: 'Supernova remnant', at: [.504, .739], view: 160, reach: 72, cloud: 'remnant',
    desc: 'What is left of a star that exploded. Chinese astronomers saw the blast in the year 1054, bright enough to be visible in daytime. The wreckage is still flying outwards.',
    facts: { 'Distance from Earth': 'About 6,500 light-years', 'Width': 'About 11 light-years', 'Growing at': 'About 1,500 km per second', 'Also called': 'Messier 1', 'Constellation': 'Taurus, the Bull' },
    lights: [['Crab Pulsar', 0, 0, 0, 12, '#e6f0ff', 'pulse']],
    sights: [['Crab Pulsar', 'The crushed core of the star, about 20 km wide. It really flashes 30 times a second, slowed down here'], ['Threads', 'Gas thrown out by the explosion'], ['Blue glow', 'Made by electrons moving at almost the speed of light']] },
  { name: 'Ring Nebula', type: 'Planetary nebula', at: [.405, .641], view: 160, reach: 72, cloud: 'ring',
    desc: 'The last breath of a star like the Sun. As it died, it puffed its outer layers into space. In about five billion years, our Sun may do something similar.',
    facts: { 'Distance from Earth': 'About 2,600 light-years', 'Width': 'About 1 light-year', 'Also called': 'Messier 57', 'Constellation': 'Lyra, the Lyre', 'Place on this map': MOVED },
    lights: [['White dwarf', 0, 0, 0, 9, '#e6f0ff']],
    sights: [['White dwarf', 'The hot core of the old star, about as big as Earth'], ['Colours', 'Different gases glow at different distances from the star'], ['Its name', '“Planetary” is an old mistake: early astronomers thought such clouds looked like planets']] }
].map(nebula => ({ sightsTitle: 'What you are seeing', ...nebula }));

/* Black holes. Besides the fields described in data.js:
   quiet: no glowing disc, only bent starlight. jets: { length, both }. companion.stream: false when no gas is being pulled off */
const MORE_BLACK_HOLES = [
  { name: 'Gaia BH1', type: 'Quiet black hole with a Sun-like star', at: [.462, .604], above: true, view: 150, reach: 34, quiet: true, hot: [.8, .88, 1], cool: [.2, .3, .6],
    desc: 'The closest known black hole. It is not swallowing anything, so it has no glowing disc and is completely dark. It was found only because the star beside it wobbles.',
    facts: { 'Mass': 'About 9.6 Suns', 'Width of event horizon': 'About 57 km', 'Distance from Earth': 'About 1,560 light-years', 'Discovered': '2022, with the Gaia spacecraft', 'Constellation': 'Ophiuchus', 'Place on this map': MOVED },
    inside: insideHole('Gaia BH1', 'You have crossed the event horizon. This black hole is small, so gravity would stretch a real traveller apart long before this point.', 'Less than a thousandth of a second'),
    sightsTitle: 'What you are seeing',
    sights: [['Dark circle', 'The shadow of the black hole, with nothing glowing around it'], ['Bent starlight', 'Gravity moves and stretches the stars behind it. Watch the companion star turn into a ring when it passes behind'], ['Companion star', 'Much like our Sun. It goes around every 186 days, about as far away as Earth is from the Sun']],
    companion: { name: 'Sun-like star', size: 9, distance: 66, period: 36, tints: [], glow: '#ffdca0', stream: false } },
  { name: 'GRS 1915+105', label: 'GRS 1915+105 (black hole)', type: 'Black hole with jets', at: [.353, .547], view: 220, reach: 32, hot: [1, .93, .8], cool: [.8, .3, .2],
    desc: 'A microquasar: a small version of the monsters in distant galaxies. It spins extremely fast and fires two jets of matter into space at more than 90% of the speed of light.',
    facts: { 'Mass': 'About 12 Suns', 'Width of event horizon': 'About 70 km or less', 'Distance from Earth': 'About 28,000 light-years', 'Discovered': '1992, by an X-ray satellite', 'Constellation': 'Aquila, the Eagle' },
    inside: insideHole('GRS 1915+105', 'You have crossed the event horizon of a black hole that spins about a thousand times a second. Here space itself is dragged around with it.', 'Less than a thousandth of a second'),
    sightsTitle: 'What you are seeing',
    sights: [['Jets', 'Matter shot out along the spin axis, before it could fall in'], ['Glowing disc', 'Gas from the companion star, spiralling in'], ['Companion star', 'An orange giant. The two circle each other every 34 days']],
    jets: { length: 105, both: true }, companion: { name: 'Orange giant', size: 17, distance: 90, period: 46, tints: [['color', '#ff8a3c']], glow: '#ff9a50' } },
  { name: 'M87*', label: 'M87* (another galaxy)', type: 'Supermassive black hole', at: [.9, .14], view: 210, reach: 48, hot: [1, .8, .45], cool: [.8, .22, .04],
    desc: 'The first black hole ever photographed, in 2019. It is over a thousand times heavier than the one in our galaxy. It is not in the Milky Way at all, but in the giant galaxy Messier 87.',
    facts: { 'Mass': 'About 6.5 billion Suns', 'Width of event horizon': 'About 38 billion km', 'Distance from Earth': 'About 54 million light-years', 'First image': '2019', 'Constellation': 'Virgo', 'Place on this map': 'Only a stand-in: really far outside this picture' },
    inside: insideHole('M87*', 'You have crossed the event horizon. This black hole is so large that our whole solar system out to Neptune would fit inside, and crossing its edge would feel like nothing special.', 'About a day at most'),
    sightsTitle: 'What you are seeing',
    sights: [['Jet', 'A beam of matter thousands of light-years long. A second one points away from us and is too faint to see'], ['Dark centre', 'The shadow of the black hole. Light that enters never comes back'], ['Glowing disc', 'Hot gas spiralling in, brighter on the side that moves towards you']],
    jets: { length: 120, both: false } }
];
GALAXY_PLACES.splice(2, 0, ...MORE_BLACK_HOLES, ...STAR_SYSTEMS, ...NEBULAE);

const placeKind = data => data.reach && !data.cloud ? 'Black holes' : data.planets ? 'Star systems' : data.cloud ? 'Nebulae' : 'Spiral arms';
