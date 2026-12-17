// Buzzboard sample board: a little of every subject, so a teacher in any class can try the game before writing their own.
// Original writing. Each clue: q = clue, a = answer, why = shown after the reveal, hint = optional.
export const SAMPLE = {
  id: 'buzzboard-sample',
  title: 'A Little of Everything',
  subtitle: 'Buzzboard Sample',
  desc: 'A one round sample board with a little of every subject. Play it as written, then make your own in the Buzzboard editor.',
  cats: [
    { name: 'Planet Earth', tag: 'Science', clues: [
      ['The largest and deepest ocean on Earth.', 'The Pacific Ocean', 'It covers about a third of the planet, more than all the land put together.', 'It touches Asia and the Americas.'],
      ['The gas plants take in from the air to make their own food.', 'Carbon dioxide', 'In photosynthesis, plants use sunlight, water and carbon dioxide to make sugar, and they give off oxygen.', 'We breathe it out.'],
      ['The thick layer of Earth that sits between the crust and the core.', 'The mantle', 'It is the thickest layer, about 1,800 miles deep. Slow movement in the mantle helps drag the plates above it.', 'A coat or cloak is also called this.'],
      ['The kind of rock that forms when melted rock cools and hardens.', 'Igneous rock', 'Granite cools slowly underground. Basalt and obsidian cool quickly at the surface.', 'Its name comes from the Latin word for fire.'],
      ['Explain why it is summer in Australia when it is winter in the United States.', 'Earth is tilted, so in December the Southern Hemisphere leans toward the sun', 'Seasons come from the tilt of Earth\'s axis, not its distance from the sun. Earth is actually closest to the sun in early January.', 'Think about the tilt, not the distance.'],
    ] },
    { name: 'Number Sense', tag: 'Math', clues: [
      ['The number of sides on a hexagon.', 'Six', 'Hex means six. Honeycomb cells and many snowflakes are hexagons.', 'More than a pentagon.'],
      ['The name for the answer to a division problem.', 'The quotient', 'In 12 divided by 3 equals 4, the 4 is the quotient. The answer to a multiplication problem is the product.', 'It starts with Q.'],
      ['25 percent of 80.', '20', '25 percent is one fourth, and 80 divided by 4 is 20.', 'Think of a quarter.'],
      ['The only even prime number.', '2', 'Every other even number can be divided by 2, so it has more than two factors.', 'It is the smallest prime.'],
      ['A rectangle is 8 feet long and 5 feet wide. Give its perimeter.', '26 feet', 'Perimeter is the distance around: 8 + 5 + 8 + 5 = 26. Its area would be 40 square feet.', 'Add all four sides.'],
    ] },
    { name: 'Word Wise', tag: 'Reading and writing', clues: [
      ['Two words with the same or nearly the same meaning, like big and large.', 'Synonyms', 'Words with opposite meanings, like hot and cold, are antonyms.', 'Not antonyms.'],
      ['The part of speech that names a person, place, thing or idea.', 'A noun', 'Teacher, Michigan, pencil and freedom are all nouns.', 'Not a verb.'],
      ['A comparison that uses the word like or as.', 'A simile', 'Fast as lightning is a simile. A comparison without like or as, such as the classroom was a zoo, is a metaphor.', 'It sounds like similar.'],
      ['The turning point of a story, where the tension is highest.', 'The climax', 'The plot rises to the climax, then falls toward the resolution.', 'It comes before the falling action.'],
      ['The point of view of a story told by a narrator who says I and me.', 'First person', 'Third person narrators use he, she and they. Second person uses you.', 'Count the narrators.'],
    ] },
    { name: 'Map Room', tag: 'Geography', clues: [
      ['The imaginary line at 0 degrees latitude that circles the middle of Earth.', 'The equator', 'It divides Earth into the Northern and Southern Hemispheres.', 'It sounds like equal.'],
      ['The largest continent by area.', 'Asia', 'Asia covers about 30 percent of Earth\'s land and holds more than half of the world\'s people.', 'China and India are on it.'],
      ['The capital city of Canada.', 'Ottawa', 'It sits in Ontario on the Ottawa River. Toronto is bigger, but Ottawa is the capital.', 'Not Toronto.'],
      ['The largest hot desert in the world, covering much of northern Africa.', 'The Sahara', 'It is about the size of the United States. Antarctica is a larger desert, but a cold one.', 'Its name means desert in Arabic.'],
      ['All lines of longitude meet at these two places.', 'The North Pole and the South Pole', 'Lines of longitude run from pole to pole, so they get closer together as they head north or south.', 'The top and bottom of the globe.'],
    ] },
    { name: 'Back in Time', tag: 'History', clues: [
      ['The document the Continental Congress approved on July 4, 1776.', 'The Declaration of Independence', 'Thomas Jefferson wrote the first draft. It explained why the colonies were breaking away from Great Britain.', 'Fireworks day.'],
      ['The ancient people who built the Great Pyramid at Giza.', 'The Egyptians', 'It was built about 4,500 years ago as a tomb for the pharaoh Khufu.', 'They lived along the Nile.'],
      ['In July 1969 he became the first person to walk on the moon.', 'Neil Armstrong', 'He stepped out of Apollo 11\'s lunar module on July 20, 1969. Buzz Aldrin followed him.', 'Apollo 11 commander.'],
      ['Johannes Gutenberg\'s invention, around 1450, that made books faster and cheaper to make.', 'The printing press', 'Movable metal type let printers make many copies quickly, and more people learned to read.', 'Not a pen.'],
      ['Abraham Lincoln\'s 1863 order that declared enslaved people free in the states fighting the Union.', 'The Emancipation Proclamation', 'It took effect on January 1, 1863. The 13th Amendment ended slavery across the whole country in 1865.', 'Emancipate means set free.'],
    ] },
    { name: 'Living Things', tag: 'Life science', clues: [
      ['The organ that pumps blood through the body.', 'The heart', 'An adult heart beats about 100,000 times a day.', 'Put your hand on your chest.'],
      ['An animal that eats only plants.', 'An herbivore', 'Meat eaters are carnivores, and animals that eat both are omnivores.', 'Herbs are plants.'],
      ['The basic unit of all living things.', 'The cell', 'Some living things are a single cell. A human body has trillions.', 'You need a microscope to see one.'],
      ['The largest organ of the human body.', 'The skin', 'Skin protects the body, holds in water and helps control temperature.', 'You are looking at it.'],
      ['Explain the difference between a vertebrate and an invertebrate.', 'A vertebrate has a backbone and an invertebrate does not', 'Fish, birds and people are vertebrates. Insects, worms and octopuses are invertebrates, and they make up most animal species.', 'Feel the middle of your back.'],
    ] },
  ],
  finals: [
    { cat: 'How Do We Know?', q: 'Scientists say dinosaurs lived millions of years before the first people. Explain one piece of evidence that shows it.', a: 'Dinosaur fossils are found in deeper, older layers of rock than any human remains, and dating the rock shows its age', why: 'Rock layers stack up over time, so deeper layers are usually older. Measuring radioactive elements in volcanic rock near fossils gives an age in years.' },
  ],
};
