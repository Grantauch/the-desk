Object.assign(SOURCES, {
  manhattan: ['Atlas of the City of New York, Manhattan Island, 1894','Library of Congress','https://www.loc.gov/item/2010587355/'],
  orchard: ['Life on the Lower East Side: A Tenement over Time','National Archives','https://www.archives.gov/education/lessons/tenement.html'],
  chatham: ['Chatham Square, New York City, N.Y.','Library of Congress','https://www.loc.gov/resource/det.4a08189/'],
  fivepoints: ['Manhattan Site: Archaeological Documentary Study','NYC Landmarks Preservation Commission','https://s-media.nyc.gov/agencies/lpc/arch_reports/1817.pdf#page=9'],
  temperance: ['Temperance and Prohibition in America: A Historical Overview','National Academies / NCBI Bookshelf','https://www.ncbi.nlm.nih.gov/books/NBK216414/'],
  amendments: ['Constitution of the United States, Amendments 11 to 27','National Archives','https://www.archives.gov/founding-docs/amendments-11-27'],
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
  chatham: {title:'Chatham Square, New York City, N.Y.',date:'Circa 1900',credit:'Detroit Publishing Co. · Library of Congress',rights:'Library of Congress rights advisory. No known restrictions on publication.',url:SOURCES.chatham[2],rightsUrl:'https://www.loc.gov/item/2016808153/',file:'archive-chatham.jpg',alt:'Elevated railway structures cross a busy street at Chatham Square in Lower Manhattan.',reading:'Two elevated railway lines met over Chatham Square. Pawnshops and saloons lined the street below the tracks.'},
  chicago: {title:'Madison Street, west from Wabash Avenue, Chicago',date:'Circa 1910 to 1920',credit:'Detroit Publishing Co. · Library of Congress',rights:'Library of Congress rights advisory. No known restrictions on publication.',url:'https://www.loc.gov/pictures/item/2016815624/',rightsUrl:'https://www.loc.gov/resource/det.4a23991/',file:'archive-chicago.jpg',alt:'Commercial buildings and street traffic along Madison Street in Chicago.',reading:'Streetcars and wagons crowd Madison Street in downtown Chicago, a few years before Prohibition began.'},
  capone: {title:'Alphonse Capone, Alcatraz booking photograph',date:'Circa 1934',credit:'Federal Bureau of Investigation image repository · copy via Mob Files',rights:'Federal prison booking photograph, publicly reproduced by the FBI. See the archive record for provenance.',url:'https://www.fbi.gov/image-repository/history/capone-mugshot-1.jpeg/view',rightsUrl:'https://mobfiles.org/items/fbi-capone-mugshot-1934/',file:'archive-capone.jpg',alt:'Front view black and white Alcatraz booking photograph of Al Capone.',reading:'Alcatraz took this photograph when Capone arrived in 1934. He had already served more than two years of his sentence in Atlanta.'},
  caponeJudgment: {title:'United States v. Alphonse Capone: Judgment and Sentence',date:'October 24, 1931',credit:'National Archives · federal district court record · copy via Mob Files',rights:'United States federal court record. Public domain in the United States.',url:SOURCES.judgment[2],rightsUrl:'https://mobfiles.org/items/nara-55311708-capone-judgment-1931/',file:'archive-capone-judgment.jpg',alt:'Typed federal district court judgment and sentence in the case of Alphonse Capone.',reading:'Find the court, the date and the length of the sentence. The jury reached its verdict on October 17, and Judge Wilkerson signed this judgment a week later.'},
  detroitRiver: {title:'Detroit skyline across the Detroit River',date:'1929',credit:'Library of Congress, Prints & Photographs Division',rights:'Library of Congress rights advisory. No known restrictions on publication.',url:SOURCES.river[2],rightsUrl:'https://www.loc.gov/resource/ppmsca.15308/',file:'archive-detroit-river.jpg',alt:'Boats sit on the Detroit River with the Detroit skyline behind them.',reading:'The Library of Congress thinks this view was taken from Windsor. Smugglers crossed this stretch of water every night.'}
});

Object.assign(PEOPLE, {
  capone:{name:'Alphonse “Al” Capone',dates:'1899 to 1947',role:'Chicago Outfit leader',photo:'capone',sources:['capone','conviction','judgment','kitchen'],text:'Capone grew up in Brooklyn and moved to Chicago around 1920 to work for Johnny Torrio. He took over Torrio’s organization in 1925 and ran it until 1931, when a federal jury convicted him of tax evasion. He served his sentence in Atlanta and on Alcatraz.'},
  torrio:{name:'Johnny Torrio',dates:'1882 to 1957',role:'Chicago Outfit leader before Capone',sources:['capone'],text:'Torrio came to Chicago from Brooklyn and ran the city’s biggest bootlegging business in the first years of Prohibition. After rival gunmen shot him in January 1925, he handed the business to Capone and left for Italy. He later returned to New York.'},
  burnstein:{name:'Raymond Burnstein',dates:'Active in the 1920s and 1930s',role:'Purple Gang leader, Detroit',sources:['purple','collingwood'],text:'Ray Bernstein, also spelled Burnstein, and his brothers Abe, Joe and Izzy led Detroit’s Purple Gang. In 1931 Ray was convicted for the Collingwood Manor killings and sentenced to life in prison.'}
});

const RISE_BATCH_TWO = [
  {
    id:'streets-of-new-york',number:'04',title:'The Streets of New York',era:'Lower Manhattan · Early twentieth century',
    intro:'Around 1900, hundreds of thousands of immigrants lived in a few square miles of lower Manhattan. The young men who later ran New York’s crime families grew up on these blocks.',
    art:'archive-chatham.jpg',note:'Chatham Square, circa 1900 · Detroit Publishing Co. · Library of Congress',
    sections:[
      {title:'Chatham Square and Five Points',photo:'chatham',sources:['chatham','manhattan','orchard','fivepoints'],paragraphs:[
        'At Chatham Square, two elevated railway lines met above the street. Trains ran overhead while pawnshops and saloons crowded the sidewalks below. The square sat where Chinatown met the Jewish Lower East Side, a short walk from the Italian blocks of Mulberry Street.',
        'A few blocks west was Five Points, named for the corners formed where Worth Street and Baxter Street crossed old Park Street. Reporters and reformers in the 1800s made it the most notorious slum in America. After years of campaigning by the photographer Jacob Riis, the city tore down its worst block, Mulberry Bend, and opened a park there in 1897.',
        'East of the Bowery, the tenement at 97 Orchard Street shows how crowded these blocks were. Thousands of people from more than twenty countries lived in its small apartments between 1863 and 1935. The National Archives uses the building’s census pages to trace the families who lived there.'
      ]},
      {title:'Salvatore Lucania grows up',person:'luciano',sources:['luciano','us','orchard'],paragraphs:[
        'Salvatore Lucania was eight when his family arrived in 1906. His father worked as a laborer. By his teens Salvatore had left school and was running errands for older criminals in the neighborhood. In 1916, at 18, he was sent to a reformatory for six months for selling heroin.',
        'On the Lower East Side he met Meyer Lansky and Benjamin Siegel, two Jewish teenagers with a street crew of their own. Many older Sicilian bosses refused to do business with anyone who was not Sicilian. Lucania worked with Lansky and Siegel for the rest of their careers.',
        'Newspapers began calling him Lucky after October 1929. Men grabbed him off a Manhattan street, beat him, cut his face and left him on a beach on Staten Island. He survived. Accounts of who attacked him and why have never agreed.'
      ]},
      {title:'Four stops on the atlas',photo:'mulberry',prop:'lcn-011_tenement_facade_v01_web.webp',propAlt:'Brick tenement frontage with sash windows, iron fire escapes and an unlettered shopfront.',propTitle:'Tenement frontage',sources:['manhattan','orchard','fivepoints'],paragraphs:[
        'The atlas pins Mulberry Street, Chatham Square, Five Points and Orchard Street on an 1894 map of the city. Each stop opens a photograph or a record from that block. All four sit within about a fifteen minute walk of each other.',
        'Compare the market crowd on Mulberry Street with the elevated tracks at Chatham Square. In 1920, about twenty years after these photographs were taken, Prohibition made liquor illegal, and the young men on these streets found a business worth millions.'
      ]}
    ],
    exhibit:'neighborhoods',
    reflection:'Pick two atlas stops. What does each one show about daily life in lower Manhattan around 1900?'
  },
  {
    id:'great-american-experiment',number:'05',title:'The Great American Experiment',era:'United States · 1919 to 1933',
    intro:'On January 17, 1920, every legal saloon in the United States had to stop selling liquor.',
    art:'lcn-050_prohibition_policy_v02_web.webp',note:'Reconstruction with objects from the 1920s',
    sections:[
      {title:'Who wanted a ban',sources:['temperance','volstead'],paragraphs:[
        'The fight against saloons was decades old by 1920. The Woman’s Christian Temperance Union, founded in 1874, argued that men drank away wages their families needed. The Anti-Saloon League, founded in Ohio in 1893, pressured candidates in both parties and backed whichever one promised to vote dry.',
        'By 1916, 23 states had passed their own prohibition laws. The entry of the United States into World War I helped the cause, since grain could go to food instead of beer and many of the biggest brewers had German names. Congress sent the 18th Amendment to the states in December 1917.',
        'Nebraska became the 36th state to ratify on January 16, 1919, and the ban took effect one year later. In October 1919 Congress passed the Volstead Act over President Woodrow Wilson’s veto. It defined an intoxicating drink as anything with more than one half of one percent alcohol, which meant even beer was illegal.'
      ]},
      {title:'What Americans drank after 1920',prop:'lcn-015_bottle_crate_v01_web.webp',propAlt:'An unmarked wood crate holding brown glass bottles.',propTitle:'Bottles and crate',sources:['amendments','volstead','consumption','confiscation'],paragraphs:[
        'The law still let churches buy wine for religious services and let doctors prescribe whiskey as medicine. Drinkers used both openings. Most illegal liquor, though, came from smugglers and from stills hidden in basements and barns.',
        'Drinking did fall. The economists Jeffrey Miron and Jeffrey Zwiebel estimated that consumption dropped to about 30 percent of its earlier level in the first years of Prohibition. By the end of the 1920s it had climbed back to somewhere between 60 and 70 percent.',
        'Bootleggers paid no taxes and could charge whatever customers would pay. In 1929 New York police commissioner Grover Whalen estimated that the city had 32,000 speakeasies. The model below lets you change the price and the risk of arrest to see how a ban can shrink a market and still leave smugglers a profit. Its numbers are made up for the model.'
      ]},
      {title:'Judging the ban',sources:['temperance','volstead','amendments'],paragraphs:[
        'Liquor cases filled the federal courts. In 1929 Congress passed the Jones Act, which raised the penalty for a first offense to as much as five years in prison and a $10,000 fine.',
        'Supporters of Prohibition could point to a drop in deaths from cirrhosis of the liver. Opponents pointed to gang killings in Chicago and police officers taking bribes from bootleggers. In 1933 the 21st Amendment ended national Prohibition and returned the question to each state. The next two chapters follow what the ban meant in Chicago and in Detroit.'
      ]}
    ],
    exhibit:'policy',
    reflection:'Drinking fell during Prohibition, yet bootleggers grew rich. Explain how both happened, using one number from this chapter.'
  },
  {
    id:'king-of-chicago',number:'06',title:'The King of Chicago',era:'Chicago · 1920s to 1931',
    intro:'Al Capone ran the biggest bootlegging business in Chicago for about six years. The federal government finally sent him to prison for not paying taxes on it.',
    art:'archive-chicago.jpg',note:'Madison Street, circa 1910 to 1920 · Detroit Publishing Co. · Library of Congress',
    sections:[
      {title:'Torrio, Capone and the Outfit',person:'torrio',sources:['capone','volstead'],paragraphs:[
        'Johnny Torrio moved from Brooklyn to Chicago around 1909 to work for Big Jim Colosimo, who ran brothels and restaurants on the South Side. When Prohibition began, Torrio wanted to move into beer and Colosimo did not. On May 11, 1920, Colosimo was shot dead in the lobby of his own restaurant, and Torrio took over.',
        'Torrio brought in a young man he knew from Brooklyn, Alphonse Capone. Capone carried a scar on his left cheek from a fight in a Coney Island bar where he had worked. In January 1925 gunmen from the rival North Side Gang shot Torrio outside his home. He survived, handed the organization to the 26 year old Capone and left for Italy.',
        'At its height, Capone’s organization controlled breweries and gambling houses across Chicago and in the suburb of Cicero. It paid police officers and city officials to leave its business alone. The Madison Street photograph shows the busy downtown of the city where Capone’s men sold their beer.'
      ]},
      {title:'The soup kitchen and the garage on Clark Street',person:'capone',sources:['kitchen','capone','conviction'],paragraphs:[
        'In the winter of 1930, after the stock market crash, Capone paid for a soup kitchen at 935 South State Street that served free meals to the unemployed. The Library of Congress holds a photograph of its dining room dated November 1930.',
        'On February 14, 1929, seven men connected to Bugs Moran’s North Side Gang were lined up against a wall in a garage at 2122 North Clark Street and shot. Two of the killers wore police uniforms. Most people blamed Capone, who was at his home in Florida that day. No one was ever convicted of the killings.',
        'Capone gave interviews and posed for photographers, and plenty of Chicagoans saw him as a businessman selling what people wanted. To put him in prison, the federal government needed a charge it could prove in court.'
      ]},
      {title:'Convicted for taxes',photo:'caponeJudgment',sources:['conviction','judgment','capone'],paragraphs:[
        'In 1927 the Supreme Court ruled in United States v. Sullivan that income from an illegal business was still taxable. That decision gave Treasury agents a way to reach Capone. A team led by agent Frank Wilson traced his spending to show that he had income he never reported.',
        'On October 17, 1931, a federal jury found Capone guilty on five counts of tax evasion and failing to file returns. Judge James Wilkerson sentenced him on October 24 to eleven years in prison. He went to the federal penitentiary in Atlanta and in 1934 was moved to Alcatraz. Open the judgment in the exhibit and find the sentence.',
        'Capone was released in 1939, sick from syphilis. He died at his Florida home in 1947 at age 48.'
      ]}
    ],
    exhibit:'chicago-records',
    reflection:'Why did the government charge Capone with tax crimes instead of bootlegging or murder? Use the Sullivan ruling in your answer.'
  },
  {
    id:'motor-city-underworld',number:'07',title:'Motor City Underworld',era:'Detroit and Windsor · 1918 to 1933',
    intro:'Only the Detroit River separated Detroit from Windsor, Ontario, where making liquor for export stayed legal. Michigan went dry almost two years before the rest of the country.',
    art:'lcn-051_industrial_detroit_v02_web.webp',note:'Reconstruction of a Detroit factory street',
    sections:[
      {title:'Michigan went dry early',photo:'detroitRiver',sources:['michigan','dryDetroit','river'],paragraphs:[
        'Michigan’s own prohibition law took effect on May 1, 1918. Smugglers started bringing liquor up the road from Toledo, Ohio, and across the river from Canada almost at once. By 1920 Detroit was the fourth largest city in the United States, and its car factories were hiring workers from across the country and overseas.',
        'Across the water was Windsor. Ontario had its own prohibition law from 1916 to 1927, but Canadian distilleries and breweries could still legally make liquor for export. Exporters filled out papers naming Cuba or Mexico as the destination and then loaded boats bound for Detroit, less than a mile away.',
        'The Detroit Historical Society estimates that about three quarters of the liquor smuggled into the United States during Prohibition crossed the Detroit River. In winter, when the river froze, smugglers drove cars across the ice.'
      ]},
      {title:'The Purple Gang',person:'burnstein',prop:'lcn-017_model_a_era_sedan_v01_web.webp',propAlt:'Dark period sedan with running boards, wire wheels and nickel trim.',propTitle:'Street sedan from the Model A years',sources:['purple','collingwood'],paragraphs:[
        'Detroit’s best known bootleggers were not Italian. The Purple Gang grew out of a group of Jewish teenagers from the neighborhood around Hastings Street. Four brothers named Abe, Joe, Ray and Izzy Bernstein, a name also spelled Burnstein, became its leaders.',
        'The gang hijacked liquor from other smugglers and forced the city’s cleaning and dyeing shops to pay for protection. It also sold Canadian whisky to Capone’s organization in Chicago.',
        'On September 16, 1931, three men from a rival crew were shot to death in an apartment at the Collingwood Manor. Ray Bernstein and two other Purple Gang members were convicted of murder and sentenced to life in prison. The Detroit Historical Society marks the case as the start of the gang’s collapse.'
      ]},
      {title:'The river timeline',prop:'lcn-018_detroit_warehouse_v01_web.webp',propAlt:'Reconstructed industrial brick warehouse with steel windows and loading doors.',propTitle:'Factory frontage',sources:['michigan','dryDetroit','purple','river'],paragraphs:[
        'The river exhibit lines up Michigan’s dates with the national ones. Michigan went dry on May 1, 1918, and the whole country followed on January 17, 1920. On April 10, 1933, Michigan became the first state to ratify the 21st Amendment, which ended national Prohibition.',
        'In Detroit the biggest profits went to whoever controlled the boats crossing from Windsor. In New York, meanwhile, the young men from the Lower East Side were building a liquor business that reached up and down the East Coast.'
      ]}
    ],
    exhibit:'detroit-timeline',
    reflection:'How did the river and the Canadian export rules make Detroit a center of smuggling? Use one date from this chapter.'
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
