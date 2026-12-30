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
