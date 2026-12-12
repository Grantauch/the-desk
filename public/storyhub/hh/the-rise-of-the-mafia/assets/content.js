/* Text, interpretation, and original artifact provenance for the private review. */
const SOURCES = {
  citrus: ['Origins of the Sicilian Mafia: The Market for Lemons','Journal of Economic History','https://www.cambridge.org/core/journals/journal-of-economic-history/article/origins-of-the-sicilian-mafia-the-market-for-lemons/52B18A611BD8AE26B4FDE3814A4239F1'],
  land: ['Land Reform, the Market for Protection, and the Origins of the Sicilian Mafia','Journal of Law, Economics, and Organization','https://academic.oup.com/jleo/article-abstract/19/1/218/795146'],
  arrival: ['The Great Arrival','Library of Congress','https://www.loc.gov/classroom-materials/immigration/italian/the-great-arrival/'],
  attack: ['Under Attack','Library of Congress','https://www.loc.gov/classroom-materials/immigration/italian/under-attack/'],
  ellis: ['Immigration and the Ellis Island station','National Park Service','https://www.nps.gov/elis/learn/historyculture/places_immigration.htm'],
  passage: ['Atlantic Crossings','Smithsonian National Museum of American History','https://americanhistory.si.edu/explore/exhibitions/on-the-water/online/ocean-crossings/liners-america/atlantic-crossings'],
  manifests: ['Passenger Arrival Records','National Archives','https://www.archives.gov/research/immigration/passenger-arrival.html'],
  luciano: ['Luciano, Lucky','American National Biography','https://academic.oup.com/american-national-biography/reference/63042/reference-article-abstract/570463500'],
  lombardo: ['The Black Hand, Robert M. Lombardo','University of Illinois Press','https://www.press.uillinois.edu/books/?id=p076756'],
  ny: ['The Origin of Organized Crime in America, David Critchley','Routledge','https://api.pageplace.de/preview/DT0400.9781135854935_A24932808/preview-9781135854935_A24932808.pdf#page=37'],
  squad: ['NYPD Italian Squad','Library of Congress','https://guides.loc.gov/chronicling-america-nypd-italian-squad'],
  print: ['Detroit Times, March 13, 1909, last edition, page 1','Library of Congress · Chronicling America','https://www.loc.gov/resource/sn83016689/1909-03-13/ed-2/?sp=1'],
  dispatch: ['Detroit Times front page and dispatch notes','Mob Files · original page held by the Library of Congress','https://mobfiles.org/clippings/clip-detroit-times-1909-03-13-p1/'],
  us: ['La Cosa Nostra','Federal Bureau of Investigation','https://www.fbi.gov/history/cases-and-criminals/la-cosa-nostra']
};

const PHOTOS = {
  mulberry: { title:'Mulberry St., New York, N.Y.', date:'Circa 1900', credit:'Detroit Publishing Co. · Library of Congress', rights:'U.S. public domain. The negative was registered for copyright in 1900.', url:'https://www.loc.gov/resource/det.4a08193/', rightsUrl:'https://www.loc.gov/collections/detroit-publishing-company/about-this-collection/rights-and-access/', file:'archive-mulberry.jpg', alt:'A crowded Mulberry Street lined by shop awnings with pushcarts and customers in the roadway.', reading:'Pushcarts fill the roadway and awnings shade the shop windows. Families lived in the apartments above the stores.' },
  ragusa: { title:'Franciscan pharmacy courtyard, Ragusa, Sicily', date:'Circa 1890 to 1900', credit:'Photochrom Print Collection · Library of Congress', rights:'Historic photochrom print, LOC reproduction LC-DIG-ppmsc-06629. Wikimedia Commons records the item as public domain in the United States.', url:'https://www.loc.gov/item/2001700969/', rightsUrl:'https://commons.wikimedia.org/wiki/File:Cortile_della_farmacia_de_Franciscani,_Ragusa,_Sicily,_Italy-LCCN2001700969.jpg', file:'archive-ragusa.jpg', alt:'A historic color photochrom of the masonry courtyard of the Franciscan pharmacy in Ragusa.', reading:'This courtyard belonged to a Franciscan pharmacy in Ragusa, in the southeast of Sicily. The photochrom process added the color by hand from a black and white negative.' },
  ellis: { title:'Immigrants at Ellis Island', date:'Between 1907 and 1917', credit:'Bain News Service · Library of Congress', rights:'Library of Congress rights advisory. No known restrictions on publication.', url:'https://www.loc.gov/item/97501640/', rightsUrl:'https://www.loc.gov/pictures/item/97501640/', file:'archive-ellis.jpg', alt:'A man stands at a registration desk in front of a seated official, with people waiting in a line behind him.', reading:'An inspector at the registration desk checked each passenger against the ship’s manifest. The people waiting behind him are not named in the photograph.' },
  petrosino: { title:'Lieut. Petrosino', date:'Undated Bain negative', credit:'Bain News Service · Library of Congress', rights:'No known restrictions on publication. George Grantham Bain Collection, LC-DIG-ggbain-03609.', url:'https://www.loc.gov/item/2014683603/', rightsUrl:'https://www.loc.gov/pictures/collection/ggbain/rights.html', file:'archive-petrosino.jpg', alt:'Joseph Petrosino seated in a dark overcoat and bowler hat in an undated Bain News Service photograph.', reading:'Petrosino often wore disguises on the job. Here he poses in an overcoat and bowler hat for a news service photographer.' },
  detroit: { title:'Detroit Times, last edition, front page', date:'March 13, 1909', credit:'Detroit Times · Chronicling America, Library of Congress', rights:'U.S. public domain. The newspaper was published in 1909.', url:'https://www.loc.gov/resource/sn83016689/1909-03-13/ed-2/?sp=1', rightsUrl:'https://mobfiles.org/clippings/clip-detroit-times-1909-03-13-p1/', file:'archive-detroit.jpg', alt:'Full Detroit Times front page. Its main headline attributes the killing of a New York detective in Italy to the Black Hand.', reading:'The headline blames the Black Hand. Lower on the same page, a cable from the American consul says the killers were unknown.' },
  luciano: { title:'Charles Luciano, police photograph', date:'June 1936', credit:'National Archives · FBI records, RG 65, 65-CC-37-9', rights:'National Archives use restriction: Unrestricted. Original photographer unconfirmed.', url:'https://catalog.archives.gov/id/175539865', rightsUrl:'https://mobfiles.org/items/nara-175539865-charles-luciano-mugshot-1936/', file:'archive-luciano.jpg', alt:'A June 1936 booking photograph of Charles Luciano, with front and side views.', reading:'Police took this photograph in June 1936, the month a jury convicted Luciano. He had arrived in New York thirty years earlier.' }
};

const PEOPLE = {
  petrosino: { name:'Joseph Petrosino', dates:'1860 to 1909', role:'New York police detective', photo:'petrosino', sources:['squad','print','dispatch'], text:'Petrosino was born in Padula, south of Naples, and joined the New York police in 1883. In 1905 he took charge of the Italian Squad, a group of Italian American detectives who investigated Black Hand letters and bombings. He was shot in Palermo, Sicily, on March 12, 1909. His killers were never convicted.' },
  luciano: { name:'Charles “Lucky” Luciano', dates:'1897 to 1962', role:'Immigrant from Lercara Friddi, Sicily', photo:'luciano', sources:['luciano','us'], text:'Salvatore Lucania was born in Lercara Friddi, a sulfur mining town in Sicily. He arrived in New York with his family in 1906 and grew up on the Lower East Side. As an adult he used the name Charles Luciano and became one of the most powerful bosses in the city.' }
};

const CHAPTERS = [
  {
    id:'old-country', number:'01', title:'The Old Country', era:'Sicily · Late nineteenth century',
    intro:'In the 1860s Sicily became part of the new Kingdom of Italy. In its farm towns, armed men learned to sell protection to landowners who could not count on the police.',
    art:'lcn-047_sicily_v02_web.webp', note:'Reconstruction of a rural Sicilian landscape',
    sections:[
      {title:'Sicily joins Italy', sources:['citrus','land'], photo:'ragusa', paragraphs:[
        'In May 1860 Giuseppe Garibaldi landed at Marsala, on the western tip of Sicily, with about a thousand volunteers. Within months the island voted to join the new Kingdom of Italy, which was proclaimed in March 1861. Laws now came from a parliament on the mainland. In a village outside Palermo, those laws worked only if a local judge would hear a case and a witness was willing to testify.',
        'Sicily had abolished its feudal estates in 1812, and over the following decades land passed to many more owners. A farmer who bought a few acres of orchard had to guard his trees and get his crop to market. When a thief stripped his grove or a neighbor diverted his water, the police were often too far away or too few to help. Men with guns and local reputations offered to settle these problems for a fee.',
        'Officials noticed. In 1865 the prefect of Palermo, Filippo Gualterio, used the word maffia in a report to the government to describe these armed networks. Two years earlier a popular play in Sicilian dialect, I mafiusi di la Vicaria, had put men of this kind on stage inside a Palermo prison. The word moved from the theater into police files and newspapers.'
      ]},
      {title:'Lemons and land',sources:['citrus','land'], prop:'lcn-010_sicilian_farmhouse_v02_web.webp', propAlt:'A limestone farmhouse model, with tiled roof, shutters and stone steps.',propTitle:'Farmhouse', paragraphs:[
        'Lemons were among the most valuable crops in nineteenth century Europe. Sailors drank lemon juice on long voyages to prevent scurvy, and buyers in London and New York paid well for Sicilian fruit. A lemon grove took years to start bearing and could be stripped by thieves in a single night. In 2017 three economists compared an 1880s parliamentary inquiry with crop records and found that towns growing citrus were far more likely to report Mafia activity than towns growing wheat.',
        'An earlier study by the economist Oriana Bandiera pointed to land. Where the end of feudalism had split estates among many small owners, every owner needed someone to guard his property, and more owners meant more customers for protection. Where one great family still held most of the land, it kept its own armed guards and had less use for outsiders.',
        'The farmhouse model above shows the kind of stone building that stood in these districts. The photograph of a pharmacy courtyard in Ragusa, taken in the 1890s, shows a real Sicilian town. Most people in both places were farmers and laborers who lost money when armed men controlled the roads. Between 1880 and 1920, hundreds of thousands of them left for America.'
      ]},
      {title:'Who left Sicily',sources:['arrival','citrus','land'], paragraphs:[
        'Southern Italy and Sicily were the poorest parts of the new kingdom. Farm wages were low, and in the 1880s and 1890s a disease called phylloxera destroyed many Sicilian vineyards. Families that had a relative in New York or Buenos Aires had somewhere to go.',
        'The men who sold protection were a small fraction of the island. When Sicilians emigrated, most of them took factory or construction jobs. A few took the protection business with them.',
        'Before you move on, write in the notebook one reason a lemon grower might pay a local strongman. Name the fact from this chapter that supports it.'
      ]}
    ],
    reflection:'Why did lemon groves and divided land give armed men a chance to sell protection? Use one fact from this chapter.'
  },
  {
    id:'coming-to-america', number:'02', title:'Coming to America',era:'Italy to New York · 1880s to 1920',
    intro:'More than four million Italians reached the United States between 1880 and 1920. Most of them came from the south of Italy and Sicily, and most landed in New York.',
    art:'lcn-048_ellis_island_v02_web.webp', note:'Reconstruction of a harbor around 1900, with luggage and a passenger ship',
    sections:[
      {title:'Leaving and crossing',sources:['arrival','passage'], prop:'lcn-003_travel_trunk_v02_web.webp', propAlt:'A worn leather and canvas travel trunk with brass corners and carrying strap.',propTitle:'A family’s belongings', paragraphs:[
        'The Library of Congress counts about 300,000 Italian arrivals in the 1880s and about 600,000 in the 1890s. In the first ten years of the twentieth century, more than two million came. Many were young men who planned to work a few seasons and then sail home with their savings. So many made the trip more than once that Americans called them “birds of passage.”',
        'A man often went first and sent for his wife and children once he had a job and a room. Letters from a cousin in New York told a family which employer was hiring and which building had space. People from the same Sicilian town often ended up on the same block of Manhattan.',
        'The steamships that carried them also carried wealthy tourists in first class. The Smithsonian notes that the lines earned much of their money from the crowded lower decks called steerage. A crossing from Naples or Palermo to New York took about two weeks. Use the atlas to follow the route.'
      ]},
      {title:'Ellis Island',sources:['ellis','manifests'],photo:'ellis', paragraphs:[
        'The federal immigration station on Ellis Island opened on January 1, 1892. Its first registered arrival was Annie Moore, a teenager from County Cork in Ireland. A fire destroyed the wooden buildings on June 15, 1897, and the brick Main Building that still stands opened on December 17, 1900.',
        'Doctors watched passengers climb the stairs to the Registry Room and chalked a letter on the coat of anyone who looked sick. An E meant the eyes needed checking for trachoma, an infection that could get a person sent home. Inspectors then asked each passenger questions that matched the ship’s list. The National Park Service estimates that about two percent of arrivals were turned away.',
        'The Bain photograph shows a man standing at a registration desk while an official sits across from him and a line waits behind. The passenger lists were written at the port of departure, before anyone reached New York. That is why historians doubt the family stories about names being changed by clerks at Ellis Island.'
      ]},
      {title:'Mulberry Street',sources:['arrival','attack','luciano'],photo:'mulberry',person:'luciano', paragraphs:[
        'Many Sicilians and southern Italians settled on Mulberry Street and the blocks around it in lower Manhattan. Pushcarts lined the curb, and families lived in tenements above the shops. Mutual aid societies, often made up of people from one Italian town, collected dues to pay for funerals and to help members who were out of work.',
        'Italian immigrants also met open hostility. On March 14, 1891, a mob in New Orleans broke into the parish prison and killed eleven Italian men after the murder of the city’s police chief, David Hennessy. Several of them had just been found not guilty. Newspapers across the country blamed Italians as a group, and cartoons drew them as criminals.',
        'In 1906 an eight year old boy named Salvatore Lucania arrived from Lercara Friddi, a sulfur mining town in Sicily, and his family settled on the Lower East Side. He later took the name Charles Luciano. Most of the children who arrived that decade grew up to work in factories and shops. He took a different path.'
      ]}
    ],
    reflection:'How did the New Orleans killings of 1891 shape the way many Americans saw Italian immigrants? Use one detail from this chapter.'
  },
  {
    id:'black-hand', number:'03', title:'The Black Hand',era:'New York and beyond · Early twentieth century',
    intro:'Around 1900, shopkeepers in Italian neighborhoods began receiving letters that demanded money and were signed with a drawing of a black hand.',
    art:'lcn-049_black_hand_exhibit_v02_web.webp',note:'Reconstructed exhibit with blank paper and archival objects',
    sections:[
      {title:'Letters signed with a black hand',sources:['lombardo','ny'],prop:'lcn-006_letter_display_v02_web.webp',propAlt:'Blank folded cream letter and plain envelope on a dark exhibit mount.',propTitle:'Letter display', paragraphs:[
        'A typical Black Hand letter named a sum, often a few hundred dollars, and told the victim where to leave it. Many were decorated with a dagger or an inked handprint. Victims who refused could find a bomb set off in the doorway of their shop. Most of the people who received these letters were Italian immigrants who had saved a little money, such as grocers and bakers.',
        'Newspapers wrote about the Black Hand as if it were one organization with a leader. Historians who have studied the cases, including Robert Lombardo in Chicago, found many small groups and lone extortionists who borrowed the name because it frightened people. Anyone could draw a black hand on a letter.',
        'Famous people received letters too. The tenor Enrico Caruso, the biggest star at the Metropolitan Opera, was sent a Black Hand demand for money. For an ordinary shopkeeper, going to the police meant risking a second bomb, and many paid.'
      ]},
      {title:'Joseph Petrosino',sources:['lombardo','attack','squad'], paragraphs:[
        'Joseph Petrosino was born in Padula, near Salerno, in 1860 and came to New York as a boy. He joined the New York Police Department in 1883. He spoke the dialects of southern Italy, which made him valuable in neighborhoods where few officers understood the people they were policing.',
        'In 1905 the department put him in charge of a new Italian Squad, a small group of Italian speaking detectives who worked Black Hand cases. Petrosino believed many of the worst extortionists already had criminal records in Italy and could be deported if he could prove it. In February 1909 he sailed to Sicily in secret to collect those records.',
        'The trip did not stay secret for long, because a New York newspaper reported it. On the evening of March 12, 1909, Petrosino was shot dead in the Piazza Marina in Palermo. He is still the only New York police officer killed in the line of duty outside the United States. About 250,000 people lined the streets of Manhattan for his funeral.'
      ],person:'petrosino'},
      {title:'The Detroit Times, March 13, 1909',sources:['print','dispatch','squad','lombardo'], paragraphs:[
        'News of the killing reached American papers the next day. The Detroit Times ran it on its front page under a headline that blamed the Black Hand. On the same page it printed a cable from the American consul general in Palermo, who reported that the killers were unknown.',
        'No one was ever convicted. Italian police suspected Vito Cascio Ferro, a Sicilian Mafia leader who had lived in New York and whom Petrosino had investigated there. A member of the Italian parliament told police that Cascio Ferro had been at his house that evening.',
        'Open the front page in the exhibit and compare the headline with the consul’s cable. Then write a caption for the page that tells a reader only what was known on March 13.'
      ]}
    ],
    reflection:'The Detroit Times headline blamed the Black Hand, while the consul’s cable said the killers were unknown. Why might a newspaper print both on the same page?'
  }
];

const PLANNED = ['The Streets of New York','The Great American Experiment','The King of Chicago','Motor City Underworld','The New Generation','The War for New York','The Birth of the Commission','The End of Prohibition','Lucky’s Luck Runs Out'];
const TERMS = [
  ['Extortion','Obtaining money, property or compliance through coercion or threats.'],
  ['Corroboration','Checking a claim against other evidence, best of all evidence from a separate source.'],
  ['Passenger manifest','A list made for a ship’s voyage that can record passengers and other details.'],
  ['Primary source','A record made at the time of the events. A 1909 newspaper is a primary source for what readers were told in 1909.'],
  ['Photochrom','A color print made from a black and white negative. Printers chose the colors by hand.'],
  ['Reconstruction','A modern picture of how a place or object probably looked.'],
  ['Steerage','The cheapest space on a passenger ship, usually below deck. Most immigrants crossed in steerage.'],
  ['Nativism','Hostility toward immigrants and people seen as foreign.']
];
const ATLAS = [
  {name:'Southern Italy and Sicily',place:'Departure',point:[13.36,38.12],headline:'Leaving home',summary:'Most Sicilians sailed from Palermo or Naples. Many already had a brother or cousin working in New York.',source:'arrival'},
  {name:'North Atlantic',place:'Crossing',point:[-34,45],headline:'About two weeks at sea',summary:'First class passengers had cabins and dining rooms. Steerage passengers slept in crowded bunks below deck, and their tickets paid much of the ship’s costs.',source:'passage'},
  {name:'New York Harbor',place:'Inspection',point:[-74.04,40.70],headline:'Registration at Ellis Island',summary:'Steerage passengers took a ferry to Ellis Island for medical and legal inspection. The brick Main Building opened in December 1900.',source:'ellis',photo:'ellis'},
  {name:'Lower East Side, New York',place:'Settlement',point:[-73.99,40.72],headline:'A place to work and live',summary:'Many Italian families settled around Mulberry Street, a ferry ride and a short walk from Ellis Island.',source:'arrival',photo:'mulberry'}
];

const ARRIVALS = [
  {period:'1880s',count:'About 300,000'},
  {period:'1890s',count:'About 600,000'},
  {period:'1900s',count:'More than 2 million'},
  {period:'By 1920',count:'More than 4 million total'}
];

const PRINT_EVIDENCE = [
  {label:'Headline',quote:'N. Y. detective is slain in Italy by Black Hand',context:'The editors put the Black Hand in the biggest type on the page.',box:[2.8,11.8,13.6,7.0]},
  {label:'Consular cable',quote:'Assassins unknown.',context:'Consul General William Bishop’s cable runs lower in the first column. When he sent it, no one knew who the killers were.',box:[2.8,60.7,13.6,3.8]},
  {label:'What to check',context:'Another paper printing the same story may be copying the same wire report. Look for a record from the investigation itself.'}
];

const OBJECTS = [
  {name:'Mechanical typewriter',file:'lcn-001_typewriter_v02_web.webp',alt:'Black enamel typewriter with rows of round keys and a blank sheet.'},
  {name:'Folded broadsheets',file:'lcn-002_newspaper_stack_v02_web.webp',alt:'Stack of folded cream newspapers with indistinct ink texture.'},
  {name:'Travel trunk',file:'lcn-003_travel_trunk_v02_web.webp',alt:'Worn closed leather trunk with brass corners and leather straps.'},
  {name:'Steamship luggage',file:'lcn-004_passenger_luggage_v02_web.webp',alt:'Brown suitcase and canvas bundle tied with cord.'},
  {name:'Passenger ledger',file:'lcn-005_manifest_ledger_v02_web.webp',alt:'Open ruled ledger with blank pages and a brass page weight.'},
  {name:'Letter display',file:'lcn-006_letter_display_v02_web.webp',alt:'Blank letter and envelope on a dark wood exhibit mount.'},
  {name:'Sicilian farmhouse',file:'lcn-010_sicilian_farmhouse_v02_web.webp',alt:'Modest stone house with wood shutters and a terracotta roof.'},
  {name:'Market stall',file:'lcn-012_market_stall_v02_web.webp',alt:'Wooden market stall with crates of fruit and a striped canvas awning.'},
  {name:'Passenger steamship',file:'lcn-013_steamship_v02_web.webp',alt:'Generic steamship with a dark hull, two funnels and pale decks.'},
  {name:'Document case',file:'lcn-014_document_case_v02_web.webp',alt:'Walnut case with brass trim, glass and two empty document holders.'}
];
