/* ---------- Data ----------
   radius / orbit : scene units, compressed so everything is visible (not to scale)
   year (days), day (hours), tilt (degrees) : real values, also used to derive the animation speeds
   moons : [name, radius, orbit distance in planet radii, period in days, colour, note]
           a negative period means the moon orbits backwards                                    */
const BODIES = [
  { name: 'Sun', type: 'Star', radius: 5, orbit: 0, year: 0, day: 609, tilt: 7.25,
    desc: 'The star at the centre of the solar system. It holds 99.8% of the system’s mass, and its gravity keeps every planet in orbit.',
    facts: { 'Diameter': '1,392,700 km', 'Surface temperature': '5,500 °C', 'Core temperature': '15 million °C', 'Rotation at equator': '25 days', 'Age': '4.6 billion years' }, moons: [] },
  { name: 'Mercury', type: 'Rocky planet', radius: .7, orbit: 10, year: 88, day: 1407.6, tilt: .03,
    desc: 'The smallest planet and the closest to the Sun. With almost no atmosphere to hold heat, it swings between scorching days and freezing nights.',
    facts: { 'Diameter': '4,879 km', 'Distance from Sun': '57.9 million km', 'Year': '88 Earth days', 'Rotation': '58.6 Earth days', 'Temperature': '−180 to 430 °C', 'Gravity': '3.7 m/s²' }, moons: [] },
  { name: 'Venus', type: 'Rocky planet', radius: 1.15, orbit: 15, year: 224.7, day: 5832.5, tilt: 177.4,
    desc: 'The hottest planet. Its thick carbon dioxide atmosphere traps heat, and it spins backwards so slowly that one rotation outlasts its year.',
    facts: { 'Diameter': '12,104 km', 'Distance from Sun': '108.2 million km', 'Year': '225 Earth days', 'Rotation': '243 Earth days, backwards', 'Temperature': 'About 465 °C', 'Gravity': '8.9 m/s²' }, moons: [] },
  { name: 'Earth', type: 'Rocky planet', radius: 1.25, orbit: 21, year: 365.25, day: 23.93, tilt: 23.4,
    desc: 'Our home, and the only world known to support life. Liquid water covers about 71% of its surface.',
    facts: { 'Diameter': '12,756 km', 'Distance from Sun': '149.6 million km', 'Year': '365.25 days', 'Rotation': '23 h 56 min', 'Average temperature': '15 °C', 'Gravity': '9.8 m/s²', 'Known moons': '1' },
    moons: [['Moon', .34, 2.9, 27.3, '#c9c6c0', 'The only other world people have walked on']] },
  { name: 'Mars', type: 'Rocky planet', radius: .9, orbit: 27.5, year: 687, day: 24.62, tilt: 25.2,
    desc: 'The red planet, coloured by iron-rich dust. It has the tallest volcano in the solar system, Olympus Mons, and dry valleys once carved by water.',
    facts: { 'Diameter': '6,792 km', 'Distance from Sun': '228 million km', 'Year': '687 Earth days', 'Rotation': '24 h 37 min', 'Average temperature': '−65 °C', 'Gravity': '3.7 m/s²', 'Known moons': '2' },
    moons: [['Phobos', .11, 1.9, .32, '#a08c7c', 'Circles Mars three times a day'], ['Deimos', .08, 2.9, 1.26, '#b5a596', 'Small and only about 12 km across']] },
  { name: 'Jupiter', type: 'Gas giant', radius: 3.4, orbit: 49, year: 4331, day: 9.93, tilt: 3.1,
    desc: 'The largest planet, with more than twice the mass of all the others combined. Its Great Red Spot is a storm wider than Earth.',
    facts: { 'Diameter': '142,984 km', 'Distance from Sun': '778.5 million km', 'Year': '11.9 Earth years', 'Rotation': '9 h 56 min', 'Cloud-top temperature': 'About −110 °C', 'Gravity': '23.1 m/s²', 'Known moons': 'More than 90' },
    moons: [['Io', .3, 1.8, 1.77, '#e8d36a', 'The most volcanic body known'], ['Europa', .27, 2.4, 3.55, '#d9cdb8', 'Likely hides an ocean under its ice'], ['Ganymede', .42, 3.2, 7.15, '#a99a88', 'The largest moon in the solar system'], ['Callisto', .39, 4.1, 16.7, '#7d7268', 'One of the most cratered surfaces known']] },
  { name: 'Saturn', type: 'Gas giant', radius: 2.9, orbit: 76, year: 10747, day: 10.66, tilt: 26.7,
    desc: 'Known for its bright rings, made of countless pieces of ice and rock. It is the least dense planet, lighter than water for its size.',
    facts: { 'Diameter': '120,536 km', 'Distance from Sun': '1.43 billion km', 'Year': '29.4 Earth years', 'Rotation': '10 h 39 min', 'Cloud-top temperature': 'About −140 °C', 'Gravity': '9.0 m/s²', 'Known moons': 'More than 270' },
    moons: [['Mimas', .12, 2.5, .94, '#c4c4c4', 'Has one giant crater, Herschel'], ['Enceladus', .15, 2.8, 1.37, '#f3f7fa', 'Sprays water ice from its south pole'], ['Tethys', .18, 3.1, 1.89, '#d6d4cf', 'Split by a huge canyon, Ithaca Chasma'], ['Dione', .19, 3.4, 2.74, '#cbc8c2', 'Marked by bright ice cliffs'], ['Rhea', .22, 3.8, 4.52, '#bdb8b0', 'Saturn’s second-largest moon'], ['Titan', .42, 4.3, 15.9, '#dba24a', 'Has a thick atmosphere and methane lakes'], ['Iapetus', .22, 4.9, 79.3, '#8d8073', 'One side is dark, the other bright']] },
  { name: 'Uranus', type: 'Ice giant', radius: 2, orbit: 99, year: 30589, day: 17.24, tilt: 97.8,
    desc: 'An ice giant that rolls around the Sun on its side, probably after an ancient collision. Methane gives it a pale blue-green colour.',
    facts: { 'Diameter': '51,118 km', 'Distance from Sun': '2.87 billion km', 'Year': '84 Earth years', 'Rotation': '17 h 14 min, backwards', 'Cloud-top temperature': 'About −195 °C', 'Gravity': '8.7 m/s²', 'Known moons': 'At least 28' },
    moons: [['Miranda', .13, 2.1, 1.41, '#b8bcc0', 'Has cliffs up to 20 km high'], ['Ariel', .2, 2.5, 2.52, '#cfd2d4', 'The brightest of the five'], ['Umbriel', .2, 3, 4.14, '#7f8286', 'The darkest of the five'], ['Titania', .26, 3.6, 8.71, '#b9aea6', 'The largest moon of Uranus'], ['Oberon', .25, 4.2, 13.5, '#a3968f', 'The outermost large moon']] },
  { name: 'Neptune', type: 'Ice giant', radius: 1.95, orbit: 117, year: 59800, day: 16.11, tilt: 28.3,
    desc: 'The most distant planet, and one of the windiest places known, with gusts above 2,000 km/h. It was found by mathematics before it was seen.',
    facts: { 'Diameter': '49,528 km', 'Distance from Sun': '4.5 billion km', 'Year': '164.8 Earth years', 'Rotation': '16 h 7 min', 'Cloud-top temperature': 'About −200 °C', 'Gravity': '11.0 m/s²', 'Known moons': 'At least 16' },
    moons: [['Proteus', .14, 2.1, 1.12, '#8b8a88', 'Dark and irregular in shape'], ['Triton', .34, 3.2, -5.88, '#dcc8c0', 'Orbits backwards; probably a captured world'], ['Nereid', .1, 4.2, 360, '#a9abae', 'Follows a very stretched orbit in reality']] }
];

const GALAXY = { name: 'Milky Way', type: 'Barred spiral galaxy',
  desc: 'Our home galaxy: a vast, turning disc of stars, gas and dust with a bright bar across its centre. The Sun is one ordinary star, a little over halfway out from the centre. No spacecraft has ever left the galaxy, so this view is a NASA illustration based on measurements.',
  facts: { 'Diameter': 'About 100,000 light-years', 'Stars': '100 to 400 billion', 'Age': 'About 13 billion years', 'Sun to centre': 'About 26,000 light-years', 'One orbit of the Sun': 'About 230 million years', 'Our location': 'Orion Spur', 'Central black hole': 'Sagittarius A*, about 4 million Suns' }, moons: [] };

/* Places to visit in the galaxy.
   at    : position on the galaxy image (0 to 1, from the top left), read from NASA's annotated version
   view  : camera distance on arrival, in scene units
   sights: [name, note] shown as a list in the panel
   Black holes also have: reach (size of the region where light is bent), hot and cool (disc colours),
   stars [name, orbit size, stretch 0-1, seconds per orbit, tilt, direction, start], companion         */
const GALAXY_PLACES = [
  { name: 'Sagittarius A*', label: 'Sagittarius A* (black hole)', type: 'Supermassive black hole', at: [.5, .5], view: 175, reach: 48,
    hot: [1, .86, .6], cool: [.85, .27, .05],
    desc: 'The giant black hole at the very centre of the Milky Way. Nothing that crosses its edge, not even light, can escape. Its gravity bends light so strongly that you can see the far side of the glowing disc lifted up over the top.',
    image: { src: 'images/sagittarius-a-eht.jpg', alt: 'Blurry orange ring of light around a dark centre', caption: 'The real thing: the first image of Sagittarius A*, released in 2022. Credit: EHT Collaboration, CC BY 4.0' },
    facts: { 'Mass': 'About 4.3 million Suns', 'Width of event horizon': 'About 25 million km', 'Distance from Earth': 'About 27,000 light-years', 'First detected': '1974, as a radio source', 'First image': '2022' },
    inside: { name: 'Inside Sagittarius A*', type: 'Beyond the event horizon',
      desc: "You have crossed the event horizon. From here every path leads towards the centre, and no engine is strong enough to turn back. In a black hole this large, you would not feel anything special at the moment of crossing.",
      facts: {"Way out":"None","Time left to the centre":"About one minute at most","Escape speed":"Faster than light"},
      sightsTitle: 'What you are seeing',
      sights: [['This is imagination', 'No one can see inside a black hole, because no light or signal ever gets out. This view is an artistic idea, not a simulation'], ['Bright ring', 'The last light from the universe outside, falling in with you'], ['Dark middle', 'The singularity, where our present laws of physics stop working']] },
    sightsTitle: 'What you are seeing',
    sights: [['Dark centre', 'The shadow of the black hole. Light that enters never comes back'], ['Thin bright ring', 'Light that circled the black hole before escaping'], ['Glowing disc', 'Hot gas spiralling in. One side is brighter because it moves towards you. The real disc is much fainter'], ['S2', 'A real star that circles the black hole every 16 years, at up to about 2.5% of the speed of light']],
    stars: [['S2', 98, .74, 16, .5, .6, 2.2], ['', 122, .55, 24, -.7, 2.1, .5], ['', 84, .5, 13, 1.1, 3.6, 4], ['', 140, .66, 30, .35, 4.7, 1.4], ['', 108, .6, 20, -1.2, 5.5, 5.2], ['', 150, .45, 34, .9, 1.3, 3.3]] },
  { name: 'Cygnus X-1', label: 'Cygnus X-1 (black hole)', above: true, type: 'Stellar black hole with a companion star', at: [.45, .674], view: 210, reach: 32,
    hot: [.85, .93, 1], cool: [.25, .42, 1],
    desc: 'The first object widely accepted to be a black hole. It formed from a dying massive star and now pulls gas from a huge blue star beside it. The gas heats up to millions of degrees and shines in X-rays.',
    facts: { 'Mass': 'About 21 Suns', 'Width of event horizon': 'About 120 km', 'Distance from Earth': 'About 7,200 light-years', 'Discovered': '1964, by an X-ray rocket flight', 'Constellation': 'Cygnus, the Swan' },
    inside: { name: 'Inside Cygnus X-1', type: 'Beyond the event horizon',
      desc: "You have crossed the event horizon. In a black hole this small, gravity pulls much harder on your feet than on your head, so a real traveller would be stretched apart before even getting here. Scientists call it spaghettification.",
      facts: {"Way out":"None","Time left to the centre":"Less than a thousandth of a second","Escape speed":"Faster than light"},
      sightsTitle: 'What you are seeing',
      sights: [['This is imagination', 'No one can see inside a black hole, because no light or signal ever gets out. This view is an artistic idea, not a simulation'], ['Bright ring', 'The last light from the universe outside, falling in with you'], ['Dark middle', 'The singularity, where our present laws of physics stop working']] },
    sightsTitle: 'What you are seeing',
    sights: [['Blue supergiant', 'The companion star, about 40 times the mass of the Sun. It and the black hole circle each other every 5.6 days'], ['Gas stream', 'Material pulled off the star by gravity'], ['Glowing disc', 'Gas spiralling in at enormous speed. The disc is drawn far larger than it really is compared with the star']],
    companion: { name: 'Blue supergiant', size: 24, distance: 92, period: 40 } },
  { name: 'Perseus Arm', type: 'Major spiral arm', at: [.703, .73], view: 19000,
    desc: 'One of the two main arms of the galaxy, and the next one outwards from the Sun. It is full of young star clusters and glowing clouds of gas.',
    facts: { 'Nearest part to us': 'About 6,400 light-years', 'Position': 'Outside the Sun’s orbit' }, sightsTitle: 'Found in this arm',
    sights: [['Crab Nebula', 'Remains of a star seen exploding in the year 1054'], ['Double Cluster', 'Two bright young star clusters side by side'], ['Heart and Soul Nebulae', 'Huge clouds where stars are being born']] },
  { name: 'Scutum–Centaurus Arm', type: 'Major spiral arm', at: [.648, .312], view: 19000,
    desc: 'The other main arm. It starts at the end of the central bar and winds around the galaxy, passing between us and the centre. Many of its stars are hidden from us by dust.',
    facts: { 'Starts at': 'The end of the central bar', 'Position': 'Between the Sun and the centre, then behind it' }, sightsTitle: 'Found in this arm',
    sights: [['RSGC1', 'A cluster packed with rare red supergiant stars, near the base of the arm']] },
  { name: 'Sagittarius Arm', type: 'Minor spiral arm', at: [.383, .477], view: 17000,
    desc: 'The next arm inwards from the Sun. Many of the most photographed nebulae in our night sky belong to it. It shares its name with the constellation, not with the black hole.',
    facts: { 'Nearest part to us': 'Roughly 5,000 light-years', 'Position': 'Just inside the Sun’s orbit' }, sightsTitle: 'Found in this arm',
    sights: [['Eagle Nebula', 'Home of the famous Pillars of Creation'], ['Lagoon Nebula', 'A star nursery you can see without a telescope from a dark place'], ['Omega Nebula', 'One of the brightest and most massive star-forming regions nearby']] },
  { name: 'Norma Arm', type: 'Minor spiral arm', at: [.617, .46], view: 15000,
    desc: 'An inner arm, close to the central bar. Thick dust blocks our view in ordinary light, so it is mapped mostly with radio and infrared telescopes.',
    facts: { 'Position': 'Close to the centre', 'Mapped with': 'Radio and infrared telescopes' }, sights: [] },
  { name: 'Outer Arm', type: 'Minor spiral arm', at: [.285, .695], view: 17000,
    desc: 'A faint arm beyond the Perseus Arm, near the edge of the bright part of the disc. It has fewer stars and less star formation than the inner arms.',
    facts: { 'Position': 'Beyond the Perseus Arm', 'Compared with inner arms': 'Fainter, with fewer young stars' }, sights: [] }
];
