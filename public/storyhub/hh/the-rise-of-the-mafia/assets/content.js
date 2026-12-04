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
  mulberry: { title:'Mulberry St., New York, N.Y.', date:'Circa 1900', credit:'Detroit Publishing Co. · Library of Congress', rights:'U.S. public domain. The negative was registered for copyright in 1900.', url:'https://www.loc.gov/resource/det.4a08193/', rightsUrl:'https://www.loc.gov/collections/detroit-publishing-company/about-this-collection/rights-and-access/', file:'archive-mulberry.jpg', alt:'A crowded Mulberry Street lined by shop awnings with pushcarts and customers in the roadway.', reading:'Look at the pavement, then the storefronts and upper stories. A single photograph captures how people used the street for work, trade and travel at one moment.' },
  ragusa: { title:'Franciscan pharmacy courtyard, Ragusa, Sicily', date:'Circa 1890–1900', credit:'Photochrom Print Collection · Library of Congress', rights:'Historic photochrom print, LOC reproduction LC-DIG-ppmsc-06629. Wikimedia Commons records the item as public domain in the United States.', url:'https://www.loc.gov/item/2001700969/', rightsUrl:'https://commons.wikimedia.org/wiki/File:Cortile_della_farmacia_de_Franciscani,_Ragusa,_Sicily,_Italy-LCCN2001700969.jpg', file:'archive-ragusa.jpg', alt:'A historic color photochrom of the masonry courtyard of the Franciscan pharmacy in Ragusa.', reading:'This is a named courtyard in Ragusa. Compare its masonry and built space with the imagined rural landscape. They show different kinds of places, and only one is a period image.' },
  ellis: { title:'Immigrants at Ellis Island', date:'Between 1907 and 1917', credit:'Bain News Service · Library of Congress', rights:'Library of Congress rights advisory. No known restrictions on publication.', url:'https://www.loc.gov/item/97501640/', rightsUrl:'https://www.loc.gov/pictures/item/97501640/', file:'archive-ellis.jpg', alt:'A man stands at a registration desk in front of a seated official, with people waiting in a line behind him.', reading:'The registration desk, seated official and queue are visible. A passenger list or other record would help identify the people and trace where they went afterward.' },
  petrosino: { title:'Lieut. Petrosino', date:'Undated Bain negative', credit:'Bain News Service · Library of Congress', rights:'No known restrictions on publication. George Grantham Bain Collection, LC-DIG-ggbain-03609.', url:'https://www.loc.gov/item/2014683603/', rightsUrl:'https://www.loc.gov/pictures/collection/ggbain/rights.html', file:'archive-petrosino.jpg', alt:'Joseph Petrosino seated in a dark overcoat and bowler hat in an undated Bain News Service photograph.', reading:'This portrait identifies the subject. Separate evidence establishes the dates and actions described in his biography.' },
  detroit: { title:'Detroit Times, last edition, front page', date:'March 13, 1909', credit:'Detroit Times · Chronicling America, Library of Congress', rights:'U.S. public domain. The newspaper was published in 1909.', url:'https://www.loc.gov/resource/sn83016689/1909-03-13/ed-2/?sp=1', rightsUrl:'https://mobfiles.org/clippings/clip-detroit-times-1909-03-13-p1/', file:'archive-detroit.jpg', alt:'Full Detroit Times front page. Its main headline attributes the killing of a New York detective in Italy to the Black Hand.', reading:'The headline names the Black Hand. The same front page prints a consular cable that says the killers were unknown. Read the two statements together before assigning responsibility.' },
  luciano: { title:'Charles Luciano, police photograph', date:'June 1936', credit:'National Archives · FBI records, RG 65, 65-CC-37-9', rights:'National Archives use restriction: Unrestricted. Original photographer unconfirmed.', url:'https://catalog.archives.gov/id/175539865', rightsUrl:'https://mobfiles.org/items/nara-175539865-charles-luciano-mugshot-1936/', file:'archive-luciano.jpg', alt:'A June 1936 booking photograph of Charles Luciano, with front and side views.', reading:'This photograph was made decades after the family arrived in the United States. Use it to identify the adult Luciano and use a biography for the family’s migration history.' }
};

const PEOPLE = {
  petrosino: { name:'Joseph Petrosino', dates:'1860–1909', role:'New York police detective', photo:'petrosino', sources:['squad','print','dispatch'], text:'Petrosino led the New York Police Department’s Italian Squad. He was killed in Palermo, Sicily, in March 1909. Reports described his death quickly, and the headline and dispatch used in this chapter give different levels of certainty about who killed him. His work also illustrates that Italian Americans were active in investigating crimes directed against their communities.' },
  luciano: { name:'Charles “Lucky” Luciano', dates:'1897–1962', role:'One individual migration story', photo:'luciano', sources:['luciano','us'], text:'Born in Sicily, Luciano arrived with his family in 1906 and grew up on Manhattan’s Lower East Side. His later role in organized crime explains why he returns in a later chapter. The family’s move belonged to a much larger migration story and his adult biography describes one individual’s choices.' }
};

const CHAPTERS = [
  {
    id:'old-country', number:'01', title:'The Old Country', era:'Sicily · Late nineteenth century',
    intro:'Begin with a road, a farmhouse and a place where people earned a living. In parts of Sicily, control over daily work and trade became a source of illegal power.',
    art:'lcn-047_sicily_v02_web.webp', note:'Reconstruction of a rural Sicilian landscape',
    sections:[
      {title:'Who could keep the peace?', sources:['citrus','land'], photo:'ragusa', paragraphs:[
        'In the nineteenth century, Sicily passed through a period of major political change. It became part of a unified Italy in 1861. A new national government could claim authority across the island, while the people living in a village still had to decide whom they could trust when a dispute broke out. A law written in a capital could offer protection on paper. Enforcing it in a particular town depended on officials, courts, police and the willingness of witnesses to speak.',
        'Picture the ordinary questions of a farming district. Who owns this land? Who has the right to use a road? Will a delivery reach the market? Those questions matter to growers, laborers, tenants and shopkeepers for different reasons. A farmer could lose a season’s income if a shipment failed. A laborer might be worried about being paid at all. Where formal institutions struggled to settle disputes, people with local connections could exercise power over both.',
        'Connections could mean knowing who controlled a piece of land, who spoke for a local official or who could make an agreement stick. Connections also existed between neighbors, relatives and people who worked together. Most such ties belonged to ordinary community life. The history of organized crime begins where a smaller set of people gained power by enforcing demands through intimidation. If you were studying one town, you would need evidence about whose decisions actually took effect. A land contract might show a legal owner. A court file or a contemporary survey might reveal how much authority that owner could exercise in practice.'
      ]},
      {title:'Why did power take root in some places?',sources:['citrus','land'], prop:'lcn-010_sicilian_farmhouse_v02_web.webp', propAlt:'A limestone farmhouse model, with tiled roof, shutters and stone steps.',propTitle:'Farmhouse study', paragraphs:[
        'Historians and economists look for differences between places that lived under the same government. One study examines citrus districts, where rising international demand made lemons and oranges valuable. Orchards took time and investment to establish, and fruit could be damaged or stolen. In towns with profitable citrus production and limited public protection, the researchers found a pattern consistent with opportunities for private coercion.',
        'Another study looks at land reform. It finds a different pattern in a nineteenth-century parliamentary survey. The Mafia was more likely to be active in towns where rural land was more divided. In that account, how people held land helped create demand for someone to enforce claims when owners and officials could not settle them reliably.',
        'The two explanations ask questions that can overlap. Which businesses had enough value to attract extortion? What made it difficult for owners, workers or merchants to get reliable help? Both studies compare places and use historical records. Neither can turn a whole island or an ethnic identity into an explanation. What happened locally still depended on who held power and how people responded to it.'
      ]},
      {title:'Look again at the landscape',sources:['arrival','citrus','land'], paragraphs:[
        'The farmhouse and stone walls above are a modern reconstruction. They help show scale and setting. The archive image of Ragusa documents a real courtyard in a particular town. The original records used by researchers provide another kind of evidence. A photograph can show the material setting in one place. A nineteenth-century survey can help compare conditions across many towns.',
        'Families living in Sicily made decisions about harvests, schooling, work and migration. Those decisions had many causes. Rural poverty and limited opportunities shaped migration, and having a relative overseas could change which destinations seemed possible. Most people were trying to make a living. Treating Mafia activity as inevitable would erase the ordinary lives of the people who experienced its consequences.',
        'Carry one question into the next chapter. If shops, farms and households cannot count on public protection, who can afford to walk away from a demand and who has to live with the consequences? Use the notebook to write a possible answer and name one piece of evidence that could test it.'
      ]}
    ],
    reflection:'Which local conditions could give someone coercive power? Name a source that might help verify your answer.'
  },
  {
    id:'coming-to-america', number:'02', title:'Coming to America',era:'Italy to New York · 1880s–1920',
    intro:'The crossing changed where families could work and live. Getting through the harbor was one step in a much longer decision about home.',
    art:'lcn-048_ellis_island_v02_web.webp', note:'Reconstruction of an arrival-era harbor, luggage and a generic passenger ship',
    sections:[
      {title:'Leaving and crossing',sources:['arrival','passage'], prop:'lcn-003_travel_trunk_v02_web.webp', propAlt:'A worn leather and canvas travel trunk with brass corners and carrying strap.',propTitle:'A family’s belongings', paragraphs:[
        'Migration from Italy to the United States expanded sharply around the turn of the twentieth century. The Library of Congress puts arrivals at roughly 300,000 in the 1880s and 600,000 in the 1890s, then more than two million in the first decade of the twentieth century. By 1920 more than four million Italians had come to the United States. Those totals describe arrivals over time. They leave open the question of who stayed, who returned, and who crossed more than once.',
        'People made the decision for different reasons. Employment, wages and the prospects of children mattered. So did having someone at the other end of the journey who could point to an employer, translate a letter or offer a place to stay. Going abroad sometimes meant leaving a spouse, parent or child behind while one family member earned enough to send money or arrange a later crossing.',
        'Ocean travel itself reflected class. The Smithsonian describes how ships that advertised luxury to wealthy tourists depended heavily on the business of people traveling to immigrate. A suitcase, a bundle and a ticket were part of the same industry as the ocean liner’s elegant public rooms. Use the atlas to follow the stages of a journey as a general pattern.'
      ]},
      {title:'Arrival was a process',sources:['ellis','manifests'],photo:'ellis', paragraphs:[
        'The first federal immigration station at Ellis Island opened in 1892. The station burned in 1897, and a new Main Building opened in 1900. At the island, passengers sent for inspection encountered medical and legal checks. Their continued travel could depend on the results of an examination or the answers they gave to inspectors. Some people were held for further review.',
        'Passenger lists can record details such as age, occupation and destinations. These records were made for administrative work. They can help identify a person, but names may appear under variant spellings, and the information available varies with the form and year. Even a record that matches a person closely may tell us little about what that person thought or felt.',
        'The Bain photograph shows a man at a registration desk, an official seated across from him and people waiting behind him. Notice who stands and who sits. What can you infer about who controlled the next step? What remains unknown? A photograph of a line and a passenger list can answer different questions about the same journey.'
      ]},
      {title:'What a neighborhood made possible',sources:['arrival','attack','luciano'],photo:'mulberry',person:'luciano', paragraphs:[
        'On Manhattan’s Lower East Side, businesses, homes and public life shared crowded blocks. A street could hold stalls, carts, shops and entrances to housing. Market streets offered ways to earn money, buy familiar foods and exchange news. Italian immigrants and their descendants built relationships through businesses, mutual help and community institutions.',
        'The neighborhood also sat within a city where Italian immigrants faced nativism and discrimination. The Library of Congress documents hostility in political cartoons, labor disputes and violence. Some public accounts tied immigration to criminality. A picture of a market offers different evidence. It lets us see work, customers and trade in one place on one day. Try reading it from the eye level of a shopper and then from the eye level of a vendor. What do you think each person would have needed from this street? Which details in the photograph support your answer?',
        'The Luciano family settled on the Lower East Side after coming to the United States in 1906. The adult Charles Luciano became a figure in American organized crime. His biography is useful for tracing his particular path. The wider record of migration reveals how many other paths were possible and how much of everyday life popular crime stories leave out.'
      ]}
    ],
    reflection:'Choose two pieces of evidence about arrival or neighborhood life. What can one show that the other cannot?'
  },
  {
    id:'black-hand', number:'03', title:'The Black Hand',era:'New York and beyond · Early twentieth century',
    intro:'A threat could ruin a household’s sense of safety. A headline could turn uncertainty about who was responsible into a story the public thought it already understood.',
    art:'lcn-049_black_hand_exhibit_v02_web.webp',note:'Reconstructed exhibit with blank paper and archival objects',
    sections:[
      {title:'A label travels',sources:['lombardo','ny'],prop:'lcn-006_letter_display_v02_web.webp',propAlt:'Blank folded cream letter and plain envelope on a dark exhibit mount.',propTitle:'Letter display', paragraphs:[
        'In the early twentieth century, the phrase Black Hand appeared in reporting about extortion in American cities. Extortion means obtaining something through threats or coercion. In many cases discussed by historians, Italian-born people were the targets. Some incidents involved a letter, and period accounts describe intimidating signs or markings. The harm extended beyond the money involved. A threat could change whether a person felt safe going to work, opening a shop or asking anyone for help.',
        'News coverage often made Black Hand sound like the name of one united organization. The historical record is more complicated. Research on Chicago describes different offenders using a recognizable label in local conditions. Research on New York places extortion alongside other crimes and groups while showing how the same term was used repeatedly. An individual crime still requires evidence about its actors and their connections.',
        'The phrase entered public conversation because it was memorable and seemed to explain frightening events. That made it especially easy to use a single label before an investigation could establish who was responsible. Ask what a writer at the time actually had evidence for and what readers might have assumed when they saw those words.'
      ]},
      {title:'The cost to the person opening the shop',sources:['lombardo','attack','squad'], paragraphs:[
        'Consider a shopkeeper who also lives above the shop. A threat can affect the whole building because the business is a source of income, a home address and a place neighbors visit. Speaking to police could feel risky if the person expected retaliation or doubted an investigation would help. We can explain the choice without inventing names, exact dialogue or a specific event.',
        'When newspapers treated a whole community as suspect, they missed the people who were harmed, the people who reported incidents and the people who investigated. Italian American communities included workers, owners, relatives, organizers and officials with very different experiences. Their roles matter when we decide whose account is visible in the archive and whose account is difficult to recover.',
        'New York’s Italian Squad included a detective named Joseph Petrosino. His career is one example of Italian Americans investigating crimes that affected their own communities. In March 1909 he was killed in Palermo while overseas. An early front page records how quickly newspapers tried to assign responsibility, even as a dispatch published on that same page describes the identities as unknown.'
      ],person:'petrosino'},
      {title:'One front page, two levels of certainty',sources:['print','dispatch','squad','lombardo'], paragraphs:[
        'The Detroit Times front page of March 13, 1909 gives two different signals. A big headline attributes the killing to the Black Hand. The consular cable printed in the coverage says the killers were unknown. Both appear in the same issue. The page is strong evidence about how the newspaper presented the story, and it gives us a limited view of what the officials quoted had identified at that point.',
        'Read both in the exhibit. What could you say in a one-sentence museum caption if this page were all you had? You can name the newspaper, the date, the report of Petrosino’s death and the gap between the headline and the dispatch. A claim about specific perpetrators would need separate corroboration.',
        'In your notebook, give the most careful answer you can support. Then name a record that could change it. A follow-up investigation or a second independent source might carry different weight from another newspaper printing the same wire report. A second source also has its own limits. A later memoir may give an eyewitness perspective but misremember dates or repeat a rumor. A police record may identify what investigators learned without revealing how the neighborhood experienced it. In each case, ask who made the record, when they made it and how they had access to what they describe.'
      ]}
    ],
    reflection:'Write a museum caption that distinguishes what the Detroit Times reported from what it established. Name one independent record you would seek next.'
  }
];

const PLANNED = ['The Streets of New York','The Great American Experiment','The King of Chicago','Motor City Underworld','The New Generation','The War for New York','The Birth of the Commission','The End of Prohibition','Lucky’s Luck Runs Out'];
const TERMS = [
  ['Extortion','Obtaining money, property or compliance through coercion or threats.'],
  ['Corroboration','Checking a claim against other evidence, ideally from an independent source.'],
  ['Passenger manifest','A list made for a ship’s voyage that can record passengers and other details.'],
  ['Primary source','Evidence produced in or close to the period being studied. A period newspaper is a primary source for what was reported.'],
  ['Photochrom','A color print made from a photographic negative. Colors reflect the production process and interpretation.'],
  ['Reconstruction','A modern interpretation of how a setting or object might have looked.'],
  ['Steerage','Historically, a lower-cost class of ship accommodation used by many immigrants.'],
  ['Nativism','Hostility or exclusion directed at immigrants or people perceived as foreign.']
];
const ATLAS = [
  {name:'Southern Italy and Sicily',place:'Departure',point:[13.36,38.12],headline:'Leaving home',summary:'Jobs, wages and relatives abroad could influence a family’s decision. The point marks Sicily for this chapter. Immigrants left from many towns and ports.',source:'arrival'},
  {name:'North Atlantic',place:'Crossing',point:[-34,45],headline:'One ship, different experiences',summary:'Ocean liners offered very different accommodations by price. The same industry that advertised luxury cabins depended on immigrant passenger traffic.',source:'passage'},
  {name:'New York Harbor',place:'Inspection',point:[-74.04,40.70],headline:'Registration at Ellis Island',summary:'Passengers sent to Ellis Island faced medical and legal inspection. The new Main Building opened in 1900. The Bain photograph shows people at the registration desk.',source:'ellis',photo:'ellis'},
  {name:'Lower East Side, New York',place:'Settlement',point:[-73.99,40.72],headline:'A place to work and live',summary:'The Mulberry Street photograph shows businesses, carts and apartments sharing one block. Nearby Ellis Island and the Lower East Side appear as one location at this map scale.',source:'arrival',photo:'mulberry'}
];

const ARRIVALS = [
  {period:'1880s',count:'About 300,000'},
  {period:'1890s',count:'About 600,000'},
  {period:'1900s',count:'More than 2 million'},
  {period:'By 1920',count:'More than 4 million total'}
];

const PRINT_EVIDENCE = [
  {label:'Headline',quote:'N. Y. detective is slain in Italy by Black Hand',context:'The headline assigns responsibility. Its placement and size tell us which explanation editors wanted readers to notice.',box:[2.8,11.8,13.6,7.0]},
  {label:'Consular cable',quote:'Assassins unknown.',context:'Consul-General Bishop’s cable appears lower in the first column. It reports that the identities were unknown when the cable was sent.',box:[2.8,60.7,13.6,3.8]},
  {label:'What to verify',context:'Look for independently sourced records about the investigation. A second paper could be reprinting the same wire report.'}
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
