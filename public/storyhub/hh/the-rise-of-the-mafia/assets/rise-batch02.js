Object.assign(SOURCES, {
  manhattan: ['Atlas of the City of New York, Manhattan Island, 1894','Library of Congress','https://www.loc.gov/item/2010587355/'],
  orchard: ['Life on the Lower East Side: A Tenement over Time','National Archives','https://www.archives.gov/education/lessons/tenement.html'],
  chatham: ['Chatham Square, New York City, N.Y.','Library of Congress','https://www.loc.gov/resource/det.4a08189/'],
  fivepoints: ['Manhattan Site: Archaeological Documentary Study','NYC Landmarks Preservation Commission','https://s-media.nyc.gov/agencies/lpc/arch_reports/1817.pdf#page=9'],
  temperance: ['Temperance and Prohibition in America: A Historical Overview','National Academies / NCBI Bookshelf','https://www.ncbi.nlm.nih.gov/books/NBK216414/'],
  amendments: ['Constitution of the United States, Amendments 11–27','National Archives','https://www.archives.gov/founding-docs/amendments-11-27'],
  volstead: ['Prohibition in the Federal Courts: A Timeline','Federal Judicial Center','https://www.fjc.gov/history/exhibits/prohibition-in-federal-courts-timeline'],
  consumption: ['Alcohol Consumption During Prohibition','National Bureau of Economic Research','https://www.nber.org/papers/w3675'],
  confiscation: ['Bottles and barrel of confiscated whiskey','Library of Congress','https://www.loc.gov/item/89706120/'],
  capone: ['Al Capone','Federal Bureau of Investigation','https://www.fbi.gov/history/cases-and-criminals/al-capone'],
  kitchen: ['Soup kitchen financed by Al Capone, 935 S. State St.','Library of Congress','https://www.loc.gov/item/2006690089/'],
  conviction: ['Al Capone’s Guilty Verdict','National Archives at Chicago','https://www.archives.gov/chicago/highlights/capone'],
  judgment: ['United States v. Alphonse Capone: Judgment and Sentence','National Archives','https://catalog.archives.gov/id/55311708'],
  michigan: ['Michigan Liquor Control Commission: 90th Anniversary','State of Michigan','https://www.michigan.gov/lara/bureau-list/lcc/about-commission/90th-anniversary'],
  dryDetroit: ['The First State In and the First State Out','Detroit Historical Society','https://www.detroithistorical.org/learn/online-research/blog/first-state-and-first-state-out'],
  purple: ['Purple Gang','Detroit Historical Society','https://www.detroithistorical.org/learn/online-research/encyclopedia-of-detroit/purple-gang'],
  collingwood: ['Collingwood Manor Massacre','Detroit Historical Society','https://www.detroithistorical.org/learn/online-research/encyclopedia-of-detroit/collingwood-manor-massacre'],
  river: ['Detroit skyline, 1929','Library of Congress','https://www.loc.gov/pictures/item/90715535/']
});

Object.assign(PHOTOS, {
  chatham: {title:'Chatham Square, New York City, N.Y.',date:'Circa 1900',credit:'Detroit Publishing Co. · Library of Congress',rights:'Library of Congress rights advisory. No known restrictions on publication.',url:SOURCES.chatham[2],rightsUrl:'https://www.loc.gov/item/2016808153/',file:'archive-chatham.jpg',alt:'Elevated railway structures cross a busy street at Chatham Square in Lower Manhattan.',reading:'Look for the elevated line and activity at street level. The photograph records a city junction. A separate record would be needed to identify the people or assign an event to this corner.'},
  chicago: {title:'Madison Street, west from Wabash Avenue, Chicago',date:'Circa 1910–1920',credit:'Detroit Publishing Co. · Library of Congress',rights:'Library of Congress rights advisory. No known restrictions on publication.',url:'https://www.loc.gov/pictures/item/2016815624/',rightsUrl:'https://www.loc.gov/resource/det.4a23991/',file:'archive-chicago.jpg',alt:'Commercial buildings and street traffic along Madison Street in Chicago.',reading:'Chicago had a downtown commercial landscape long before Capone became nationally famous. This photograph documents the city and does not identify a gang location.'},
  capone: {title:'Alphonse Capone, Alcatraz booking photograph',date:'Circa 1934',credit:'Federal Bureau of Investigation image repository · copy via Mob Files',rights:'Federal prison booking photograph, publicly reproduced by the FBI. See the archive record for provenance.',url:'https://www.fbi.gov/image-repository/history/capone-mugshot-1.jpeg/view',rightsUrl:'https://mobfiles.org/items/fbi-capone-mugshot-1934/',file:'archive-capone.jpg',alt:'Front-facing black-and-white Alcatraz booking photograph of Al Capone.',reading:'A booking portrait is evidence that someone was photographed as part of a prison record. Use the judgment to find the old charges and sentence rather than reading them into the portrait.'},
  caponeJudgment: {title:'United States v. Alphonse Capone: Judgment and Sentence',date:'October 24, 1931',credit:'National Archives · federal district court record · copy via Mob Files',rights:'United States federal court record. Public domain in the United States.',url:SOURCES.judgment[2],rightsUrl:'https://mobfiles.org/items/nara-55311708-capone-judgment-1931/',file:'archive-capone-judgment.jpg',alt:'Typed federal district court judgment and sentence in the case of Alphonse Capone.',reading:'Find the defendant’s name, the court and the sentencing date. October 24 is the date of sentencing. The jury’s verdict came on October 17.'},
  detroitRiver: {title:'Detroit skyline across the Detroit River',date:'1929',credit:'Library of Congress, Prints & Photographs Division',rights:'Library of Congress rights advisory. No known restrictions on publication.',url:SOURCES.river[2],rightsUrl:'https://www.loc.gov/resource/ppmsca.15308/',file:'archive-detroit-river.jpg',alt:'Boats sit on the Detroit River with the Detroit skyline behind them.',reading:'The Library of Congress tentatively identifies Windsor as the viewpoint. The photograph establishes the river setting and everyday boat traffic. It does not identify the boats as criminal activity.'}
});

Object.assign(PEOPLE, {
  capone:{name:'Alphonse “Al” Capone',dates:'1899–1947',role:'Chicago Outfit leader',photo:'capone',sources:['capone','conviction','judgment','kitchen'],text:'Raised in New York, Capone moved to Chicago and rose in Johnny Torrio’s organization. His leadership became closely associated with Prohibition-era illegal markets and the harms that accompanied them. A federal jury convicted him of tax offenses in 1931. In 1934 he was transferred to Alcatraz. The court record and the public photographs document different parts of his life.'},
  torrio:{name:'Johnny Torrio',dates:'1882–1957',role:'Chicago Outfit leader before Capone',sources:['capone'],text:'Torrio helped build the Chicago organization that Capone later led. After Torrio was seriously wounded in 1925, Capone took over. Their connection links people across cities, while the Chicago Outfit and later New York Mafia families had distinct leadership histories.'},
  burnstein:{name:'Raymond Burnstein',dates:'Active in the 1920s–1930s',role:'Detroit Purple Gang figure',sources:['purple','collingwood'],text:'Raymond and his brothers were prominent in Detroit’s Purple Gang. Historical sources also spell the surname Bernstein. The Detroit Historical Society ties Raymond to the 1931 Collingwood Manor case and describes that case as a turning point in the gang’s decline.'}
});

const RISE_BATCH_TWO = [
  {
    id:'streets-of-new-york',number:'04',title:'The Streets of New York',era:'Lower Manhattan · Early twentieth century',
    intro:'An elevated train, a corner market and a crowded apartment building tell us more about the city than a gangster’s nickname ever could.',
    art:'archive-chatham.jpg',note:'Chatham Square, circa 1900 · Detroit Publishing Co. · Library of Congress',
    sections:[
      {title:'Several worlds on one street',photo:'chatham',sources:['chatham','manhattan','orchard','fivepoints'],paragraphs:[
        'At Chatham Square, streets met beneath an elevated railway. The same corner belonged to commuters, merchants, repair workers, families and people looking for a wage. Nearby streets could be crowded yet serve very different purposes. A school entrance, a storefront or a stair into a tenement could change the rhythm of the whole block. Start with the photograph and find evidence of travel, work and buildings before looking for a story about crime.',
        'The nineteenth-century Five Points neighborhood took its name from an intersection involving Worth, Baxter and the former Park Street. It acquired a reputation in newspapers and reform writing that was often repeated long after the streets, occupants and buildings had changed. A name can survive even when the neighborhood in a story is no longer the neighborhood people inhabit.',
        'A few blocks away, immigration reshaped the Lower East Side over several generations. The National Archives uses census records for 97 Orchard Street to trace households in one tenement. A census page can tell historians who was recorded in an apartment and how officials classified their work or birthplace. A street photograph offers a richer physical scene but rarely tells us who the people were. Both belong in the story.'
      ]},
      {title:'Luciano enters the picture',person:'luciano',sources:['luciano','us','orchard'],paragraphs:[
        'Salvatore Lucania, later known as Charles “Lucky” Luciano, came to the United States with his family in 1906. The family settled on Manhattan’s Lower East Side. That starting point places Luciano in a city of immigrant working households. It does not make his later choices an inevitable result of where he lived. A biography can follow one person across decades while street and household records reveal the many paths a neighborhood made possible.',
        'Accounts of Luciano’s youth often read as if his later status had already been decided. Biographers reconstruct young adulthood from a mix of records, contemporary reporting and retrospective testimony. These materials are uneven. A booking photograph can document an identification made at one moment. A later account of how someone got a nickname or first met an associate may change from one telling to another.',
        'Street groups and personal connections helped some people move between informal activity and more durable criminal organizations. A connection between two people can be important without proving that they belonged to a formal organization at that date. The later Five Families structure is a poor shortcut for interpreting every earlier New York street group.'
      ]},
      {title:'Read a neighborhood before naming it',photo:'mulberry',prop:'lcn-011_tenement_facade_v01_web.webp',propAlt:'Brick tenement frontage with sash windows, iron fire escapes and an unlettered shopfront.',propTitle:'Tenement frontage',sources:['manhattan','orchard','fivepoints'],paragraphs:[
        'Use the atlas to move between Mulberry Street, Chatham Square, Five Points and Orchard Street. Each location opens a different type of evidence. A photograph shows the use of a public space. An atlas shows the arrangement of streets. A census example reveals the composition of a household. None of these sources automatically proves a claim about a specific individual.',
        'Compare the views of Mulberry Street and Chatham Square. One shows a market crowd, while the other puts an elevated railway in the foreground. A person who studied just the first image might miss the importance of transportation. Someone who studied only the second might overlook how a street market organized work. Both views add context for a city about to enter the Prohibition era.'
      ]}
    ],
    exhibit:'neighborhoods',
    reflection:'Pick two atlas stops. What does each record establish, and what claim about a person would still need another source?'
  },
  {
    id:'great-american-experiment',number:'05',title:'The Great American Experiment',era:'United States · 1919–1933',
    intro:'A constitutional amendment changed the legal market. What happened next depended on the people who supported it, resisted it and had to enforce it.',
    art:'lcn-050_prohibition_policy_v02_web.webp',note:'Reconstructed policy exhibit with unlabeled period objects',
    sections:[
      {title:'Why people supported a ban',sources:['temperance','volstead'],paragraphs:[
        'Prohibition grew out of a long temperance movement. Some supporters wanted to protect families from income lost to drinking or the harm associated with heavy consumption. Organizations used churches, petitions, lectures and elections to make alcohol policy a public issue. Different supporters understood the proposed remedy in different ways. Some emphasized public health or family welfare. Others made moral claims about what government should enforce.',
        'A law aimed at reducing harm could still raise hard questions about local choices and federal power. A community that had voted to restrict saloons might see a national rule as the next step. A community with a different attitude toward beer, wine or regulation might view the same law as a loss of discretion. The eventual amendment put both federal and state governments into the enforcement picture.',
        'The Eighteenth Amendment was ratified in January 1919 and national Prohibition began a year later. Congress passed the National Prohibition Act, usually called the Volstead Act, in October 1919 over President Woodrow Wilson’s veto. The amendment established the constitutional rule. The act supplied a definition and an enforcement framework. Read their roles separately in the exhibit.'
      ]},
      {title:'A changed market',prop:'lcn-015_bottle_crate_v01_web.webp',propAlt:'An unmarked wood crate holding brown glass bottles.',propTitle:'Bottles and crate',sources:['amendments','volstead','consumption','confiscation'],paragraphs:[
        'Closing a legal market can change several things at once. Some people stop buying or drink less. Others continue seeking alcohol. Under national Prohibition, ordinary legal commercial sales for beverage purposes were prohibited. A market for unlicensed sales could coexist with a reduction in overall consumption. Those outcomes measure different things, so evidence for one does not settle the other.',
        'Consumption is especially hard to measure when many purchases do not appear in normal sales records. Researchers have estimated drinking from indirect measures, including medical and public records. A well-known economic study found a sharp initial decline followed by a partial rebound. The pattern illustrates why a careful account needs a time scale. The early years and later years can tell different stories about the same policy.',
        'The model lets you compare a regulated market with a national ban under different assumptions. The values are invented classroom units, and the calculation is designed to isolate one relationship. The display can help explain how fewer overall purchases might still leave an illicit market. Use historical evidence, rather than simulator numbers, to evaluate what actually happened.'
      ]},
      {title:'What counts as success?',sources:['temperance','volstead','amendments'],paragraphs:[
        'Different groups judged the experiment on different grounds. A temperance advocate might ask whether heavy drinking fell. A judge might ask what repeated enforcement disputes meant for the courts. A worker paid through a licensed business might ask how the policy affected lawful employment. A household facing neighborhood intimidation might care most about safety. Each question points toward a different record and a different measure of success.',
        'The Twenty-first Amendment repealed the Eighteenth in 1933 and left states with substantial authority over alcohol as it entered their jurisdictions. Repeal ended one national constitutional ban. It did not imply one uniform set of rules for every state. That change also meant a national legal alcohol market could coexist with state and local regulation. In the next chapters, compare what the same federal policy meant in Chicago and Detroit.'
      ]}
    ],
    exhibit:'policy',
    reflection:'Explain how lower overall consumption and a persistent illicit market can both be true. Name an historical record that could help test either claim.'
  },
  {
    id:'king-of-chicago',number:'06',title:'The King of Chicago',era:'Chicago · 1920s–1931',
    intro:'A city could see Al Capone on the front page and still understand his organization only in pieces.',
    art:'archive-chicago.jpg',note:'Madison Street, circa 1910–1920 · Detroit Publishing Co. · Library of Congress',
    sections:[
      {title:'Torrio, Capone and the Outfit',person:'torrio',sources:['capone','volstead'],paragraphs:[
        'Chicago’s commercial streets were full of ordinary activity long before the city became shorthand for the gangster era. Prohibition changed the profits attached to supplying a product that many people still wanted. The FBI’s historical account traces Capone’s rise through Johnny Torrio, who led the organization before him. Torrio was seriously wounded in 1925 and Capone succeeded him. The Chicago Outfit had its own history even where its leaders had ties to people in New York.',
        'For residents, the social costs of criminal influence were less glamorous than stories about expensive clothes and nightlife. Intimidation could affect a business owner’s ability to refuse a demand. Corruption could undermine confidence in officials. Violence involved consequences for families and neighborhoods that rarely received the same coverage as well-known leaders.',
        'A city photograph helps put these contrasts in proportion. The Madison Street view shows an urban economy with businesses, transportation and people going about their day. That ordinary world is the setting in which the Outfit operated. Describing an organization’s influence is different from claiming that it defined the city or represented everyone who lived and worked there.'
      ]},
      {title:'A public image with several audiences',person:'capone',sources:['kitchen','capone','conviction'],paragraphs:[
        'During the Depression, a Chicago soup kitchen financed by Capone served people who needed food. The Library of Congress has an interior photograph dated November 1930. The existence of the kitchen is a fact about relief during a crisis. A photograph of the kitchen cannot by itself establish why Capone supported it or settle what his organization did elsewhere.',
        'Other accounts foreground violence. Seven people were killed in the 1929 St. Valentine’s Day Massacre. Investigators historically attributed the crime to Capone’s side, but the case did not produce a conviction of Capone. A crime often associated with him in popular memory must be distinguished from the offenses for which a jury actually found him guilty.',
        'Read the relief record alongside the federal court document. Each source is useful for a different question. The kitchen photograph can establish a setting and support an account of relief. A federal judgment establishes what the court ordered in a particular case. Putting the two together helps explain how a public image could coexist with other evidence about the same person.'
      ]},
      {title:'What the jury and court established',photo:'caponeJudgment',sources:['conviction','judgment','capone'],paragraphs:[
        'In October 1931 a federal jury convicted Capone on tax charges. The National Archives distinguishes the October 17 jury verdict from the October 24 judgment and sentencing. The sentence included eleven years of imprisonment. This was a case about federal tax offenses, and a careful reading names those offenses rather than substituting every accusation associated with his name.',
        'The conviction mattered because a criminal organization’s leader could face legal consequences even when the public’s best-known stories were difficult to prove in court. It also illustrates why a verdict is a precise kind of evidence. It answers legal questions on specific counts for a specific defendant. It does not automatically prove the details of another case. In the exhibit, decide which record you would use for a claim about a sentence and which you would use for a claim about the soup kitchen.'
      ]}
    ],
    exhibit:'chicago-records',
    reflection:'Write two short museum labels, one about the soup kitchen and one about the 1931 court outcome. Give each the kind of source it needs.'
  },
  {
    id:'motor-city-underworld',number:'07',title:'Motor City Underworld',era:'Detroit and Windsor · 1918–1933',
    intro:'Detroit’s river linked two cities and divided two jurisdictions. The border shaped how Prohibition was felt on the Michigan side.',
    art:'lcn-051_industrial_detroit_v02_web.webp',note:'Interpretive Detroit industrial street reconstruction',
    sections:[
      {title:'Michigan went dry early',photo:'detroitRiver',sources:['michigan','dryDetroit','river'],paragraphs:[
        'Michigan’s statewide prohibition took effect on May 1, 1918. That put Detroit under a dry state law well before national Prohibition started in 1920. At the same time Detroit was growing rapidly as an industrial city. The river carried ferries, commerce and the daily movement of people. In a 1929 photograph, those ordinary uses are part of the skyline story. Do not let the famous criminal cases make the whole river look like an underworld setting.',
        'Across the water was Windsor, Ontario. State, federal and Canadian regulations were not identical, and they also changed over time. The existence of a boundary mattered because a decision on one bank did not automatically create the same legal framework on the other. Demand on the American side and differences across the border created opportunities for illicit trade. The photograph tells us what the waterfront looked like. It cannot show which transactions were legal.',
        'A Michigan timeline adds something a national timeline misses. Local communities were already living with state restrictions before the Eighteenth Amendment took effect. Michigan later became the first state to ratify the Twenty-first Amendment. These are two separate milestones, one in state prohibition and one in national repeal. The dates help explain why Detroit’s experience cannot be described just by marking 1920 and 1933.'
      ]},
      {title:'Who the Purple Gang was',person:'burnstein',prop:'lcn-017_model_a_era_sedan_v01_web.webp',propAlt:'Dark period sedan with running boards, wire wheels and nickel-colored trim.',propTitle:'Model A-era street sedan study',sources:['purple','collingwood'],paragraphs:[
        'The Detroit Historical Society describes the Purple Gang as growing from a loose collection of local offenders, with the Burnstein brothers among its prominent leaders. The spelling Bernstein also appears in historical materials. The group developed in Detroit and was distinct from the Italian American Mafia families described elsewhere in this collection. A shared market, a connection or a local rivalry does not make two organizations identical.',
        'For the people who lived and worked nearby, the effects were practical. Businesses could be coerced, and communities had to deal with threats and violence. Stories told afterward often turn the gang’s notoriety into the main event. A local history makes room for the workers, shop owners and residents who experienced the consequences even when their names did not become famous.',
        'The 1931 killings at Collingwood Manor illustrate a turning point. The Detroit Historical Society identifies the event as a marker of the group’s decline. It connects that decline to concrete cases and consequences rather than to nationwide repeal alone. A criminal group could weaken while the broader market continued. Conversely, changing a policy did not automatically erase every organization that had grown during it.'
      ]},
      {title:'What a border can explain',prop:'lcn-018_detroit_warehouse_v01_web.webp',propAlt:'Reconstructed industrial brick warehouse with steel windows and loading doors.',propTitle:'Industrial frontage study',sources:['michigan','dryDetroit','purple','river'],paragraphs:[
        'Move through the dates in the river exhibit and identify which source explains each change. A policy record dates a rule. A photograph locates a scene. An account of a local court case can trace how an organization lost influence. Geographical closeness helps explain why jurisdiction mattered. It is insufficient to identify what a particular boat carried or what a particular worker knew.',
        'Compare Detroit with Chicago and New York. The federal amendment applied across the United States, while each city’s geography, economy and organizations were different. Detroit’s international border is a local factor. Chicago’s federal tax case is a different kind of story. Keeping these histories distinct makes it possible to recognize genuine connections later, when the next chapters turn to national organization and the Commission.'
      ]}
    ],
    exhibit:'detroit-timeline',
    reflection:'Use one Michigan date and one Detroit source to explain how geography and policy shaped the local story. Identify a limit of your evidence.'
  }
];

CHAPTERS.push(...RISE_BATCH_TWO);
PLANNED.splice(0,RISE_BATCH_TWO.length);
TERMS.push(['Temperance','A movement for limiting alcohol use. Some temperance organizations advocated complete prohibition.'],
  ['Prohibition','In this series, the national constitutional ban on the manufacture, sale and transportation of intoxicating liquor for beverage purposes, in force from 1920 to 1933.'],
  ['Jurisdiction','The geographic or legal area within which an authority may act.'],
  ['Verdict','A decision by a jury or judge on issues submitted for decision. A judgment and sentencing record serves a different legal function.']);
OBJECTS.push(
  {name:'Bottles and crate',file:'lcn-015_bottle_crate_v01_web.webp',alt:'Wooden crate with unbranded amber glass bottles.'},
  {name:'Oak barrel',file:'lcn-016_oak_barrel_v01_web.webp',alt:'Open oak barrel with dark iron hoops.'},
  {name:'Industrial frontage',file:'lcn-018_detroit_warehouse_v01_web.webp',alt:'Brick industrial façade with factory windows and timber loading doors.'}
);
