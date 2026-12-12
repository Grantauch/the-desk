function riseRecordPicker(id, label, records, illustration) {
  const result=node('div',{class:'record-detail rise-record',id,'aria-live':'polite'});
  const choices=records.map(item=>button(item.name,{'aria-pressed':'false','aria-controls':id}));
  function select(index) {
    const item=records[index];
    choices.forEach((choice,i)=>choice.setAttribute('aria-pressed',String(i===index)));
    result.replaceChildren(
      node('p',{class:'eyebrow'},item.type),
      node('h4',{},item.title),node('p',{},item.detail),
      ...(illustration ? [illustration(index)] : []),
      node('div',{class:'evidence-links'},
        item.sources.map(key=>link(SOURCES[key][0],SOURCES[key][2])),
        item.person ? button('Read biography',{'data-person':item.person}) : null,
        item.photo ? button('View archive image',{'data-photo':item.photo}) : null
      ));
  }
  choices.forEach((choice,i)=>choice.addEventListener('click',()=>select(i)));
  select(0);
  return node('div',{class:'rise-record-picker'},
    node('div',{class:'steps exhibit-choices',role:'group','aria-label':label},choices),result);
}

function makeAffiliations() {
  const records=[
    {name:'Luciano',type:'Mafia leadership',title:'Charles “Lucky” Luciano',person:'luciano',photo:'luciano',sources:['luciano','fbiLcn'],
      detail:'Luciano set up the Commission after 1931. His closest partners, Lansky and Siegel, could never join the Mafia because they were Jewish.'},
    {name:'Costello',type:'Mafia membership and later leadership',title:'Frank Costello',person:'costello',photo:'costello',sources:['costello'],
      detail:'Costello worked with Luciano through Prohibition. In the 1950s he led the family now called the Genovese family.'},
    {name:'Lansky',type:'Influential associate outside formal membership',title:'Meyer Lansky',person:'lansky',photo:'lansky',sources:['lansky','siegel'],
      detail:'Lansky ran casinos in Florida and Havana and worked with Mafia bosses for fifty years. He was never a member.'},
    {name:'Siegel',type:'Influential associate outside formal membership',title:'Benjamin “Bugsy” Siegel',person:'siegel',sources:['siegel','lansky'],
      detail:'Siegel worked with Lansky from his teens. In the 1940s he moved west and built the Flamingo in Las Vegas.'}
  ];
  return exhibitFrame('affiliations-title','People and Affiliations',
    'Select a person to see whether he was a Mafia member or an associate.',
    riseRecordPicker('affiliation-record','People in the network',records));
}

function makeWarRecords() {
  const records=[
    {name:'April 1931',type:'Dated event',title:'Masseria is killed',person:'masseria',sources:['maranzano','origins'],
      detail:'Masseria was shot to death in a Coney Island restaurant on April 15, 1931. The stories about who planned it come from accounts written years later.'},
    {name:'September 1931',type:'Dated event',title:'Maranzano is killed',person:'maranzano',sources:['maranzano','fbiLcn'],
      detail:'Maranzano was killed in his Park Avenue office on September 10, 1931. Photographs labeled with his name online usually show other men.'},
    {name:'Later accounts',type:'Disputed claim',title:'A story of coordinated killings',sources:['maranzano','origins'],
      detail:'Many books say dozens of Maranzano’s allies were killed across the country on the same day. Researchers checking the newspapers found only a handful of killings that might be connected.'}
  ];
  return exhibitFrame('war-records-title','Read the 1931 Record',
    'Two killings are certain. One famous story is not. Open each record to see the difference.',
    riseRecordPicker('war-record','War records and historical claims',records));
}

const COMMISSION_VIEWS = [
  {name:'Before the shift',type:'Circa 1930 to 1931',title:'Competing centers of leadership',sources:['maranzano','origins'],
    detail:'Each New York family had its own boss. Masseria and Maranzano each tried to rule over all of them.'},
  {name:'After 1931',type:'Historical model',title:'A coordinating council',sources:['fbiLcn','origins'],
    detail:'The FBI says Luciano set up the Commission after Maranzano’s death. The historian David Critchley points out that the families had already been settling disputes together before 1931.'},
  {name:'Later court record',type:'1989 appeals opinion',title:'A later record of institutional roles',sources:['salerno'],
    detail:'In 1989 an appeals court upheld the Commission Trial convictions. Its opinion describes how the bosses met and settled disputes in the 1980s.'}
];

function commissionDrawing(index) {
  const active=index>0;
  return node('figure',{class:'commission-diagram'},
    node('div',{class:'commission-banner'},active ? 'Commission · Families decide together' : 'Competing claims to wider authority'),
    node('ul',{class:active?'commission-leaders connected':'commission-leaders','aria-label':'Representative groups'},
      ['Family leadership','Family leadership','Family leadership'].map(label=>node('li',{},label))),
    node('figcaption',{class:'hint'},
      'Simplified diagram showing three of the families. The number of seats on the Commission changed over the years.'));
}

function makeCommissionModel() {
  return exhibitFrame('commission-title','From Rivals to a Council',
    'Change the period to see how the families related to each other, then open the source behind each view.',
    riseRecordPicker('commission-record','Periods in Commission history',COMMISSION_VIEWS,commissionDrawing));
}

function makeRepealRecords() {
  const records=[
    {name:'March',type:'Federal statute · March 22, 1933',title:'Cullen Harrison Act signed',photo:'repealSigning',sources:['beerAct','volstead'],
      detail:'The law allowed beer and wine of 3.2 percent alcohol in states that permitted it. Legal beer went on sale on April 7.'},
    {name:'April',type:'State ratification · April 1933',title:'Michigan acts first',sources:['michigan','repeal'],
      detail:'On April 10 Michigan became the first state to ratify the 21st Amendment. Thirty five more states had to follow.'},
    {name:'December',type:'Constitutional amendment · December 5, 1933',title:'National Prohibition ends',sources:['repeal','amendments','volstead','michiganRepealPapers'],
      detail:'Section 1 repealed the 18th Amendment. Section 2 let each state keep its own ban if it wanted one.'}
  ];
  return exhibitFrame('repeal-title','The Two Steps to Repeal',
    'Put the three events of 1933 in order.',
    riseRecordPicker('repeal-record','Repeal milestones',records));
}

function makeCarterCase() {
  const records=[
    {name:'Investigation',type:'Patterns across cases',title:'Carter’s work in the Women’s Court',person:'carter',sources:['carter','fordhamCarter'],
      detail:'Carter saw the same bail bondsmen and lawyers in case after case. One arrest file alone would never have shown her that.'},
    {name:'Testimony',type:'Witness accounts',title:'Women’s experiences enter the record',sources:['appeal','caseArchive'],
      detail:'Women who had worked in the brothels testified about who collected their money. On appeal, the judges argued over whether their testimony needed other evidence to back it up.'},
    {name:'Verdict and sentence',type:'June 1936',title:'A jury verdict and a separate sentencing',photo:'luciano',sources:['sentence','caseArchive'],
      detail:'The jury convicted Luciano on June 7, 1936. On June 18 the judge sentenced him to 30 to 50 years in prison.'},
    {name:'Appeal',type:'1938 · New York Court of Appeals',title:'Judgments affirmed',person:'dewey',sources:['appeal'],
      detail:'The court upheld the conviction. Judge Rippey dissented and argued that errors at the trial had hurt Luciano’s case.'}
  ];
  return exhibitFrame('carter-title','How the Case Came Together',
    'Follow the case from Carter’s first hunch in the Women’s Court to the 1938 appeal.',
    riseRecordPicker('carter-record','Stages in the Luciano case',records),
    propFigure('lcn-020_bankers_lamp_v01_web.webp','Green banker’s lamp on an aged brass stand.','Banker’s lamp'));
}

const RISE_CHRONOLOGY = [
  ['Late 1800s','Sicily joins Italy',0,'land','Sicily joins Italy and the old estates break up. Men who offer protection to landowners and lemon growers gain power.'],
  ['1892','Ellis Island opens',1,'ellis','Ellis Island opens on January 1, 1892. Annie Moore, a teenager from Ireland, is the first passenger through.'],
  ['1906','Luciano immigrates',3,'luciano','Salvatore Lucania, age 8, arrives in New York with his family.'],
  ['1909','Reporting on Petrosino’s death',2,'print','Compare the Detroit Times headline with the consular cable printed on the same page.'],
  ['1918','Michigan goes dry',6,'michigan','Michigan goes dry on May 1, 1918.'],
  ['1920','National Prohibition begins',4,'volstead','Every legal saloon in the country closes on January 17, 1920.'],
  ['1920s and 1930s','Ties across groups',7,'lansky','Luciano works with Lansky and Siegel, two Jewish partners from the Lower East Side.'],
  ['1931','Masseria and Maranzano are killed',8,'maranzano','Masseria is killed in April 1931 and Maranzano in September.'],
  ['Circa 1931','The Commission forms',9,'fbiLcn','Luciano replaces the boss of all bosses with a council of family bosses.'],
  ['October 1931','Capone is convicted',5,'conviction','Capone is convicted of tax evasion and sentenced to eleven years.'],
  ['December 1933','National repeal',10,'repeal','Utah ratifies the 21st Amendment on December 5, and national Prohibition ends.'],
  ['June 1936','Luciano is convicted and sentenced',11,'caseArchive','A jury convicts Luciano on 62 counts in June 1936. The state’s highest court upholds the verdict in 1938.']
];

function makeRiseChronology() {
  const events=RISE_CHRONOLOGY.map(([date,title,chapterIndex,source,detail])=>{
    const chapter=CHAPTERS[chapterIndex];
    const [sourceTitle,,url]=SOURCES[source];
    return node('li',{},node('details',{},
      node('summary',{},node('span',{class:'chronology-date'},date),node('strong',{},title)),
      node('div',{class:'chronology-content'},node('p',{},detail),
        node('div',{class:'evidence-links'},link(chapter.title,'#'+chapter.id),link(sourceTitle,url)))));
  });
  return node('section',{class:'exhibit final-chronology',id:'rise-chronology',tabindex:'-1','aria-labelledby':'rise-chronology-title'},
    node('h3',{id:'rise-chronology-title'},'The Rise Chronology'),
    node('p',{class:'lede'},'Open a date to go to its chapter and source.'),
    node('ol',{class:'chronology-events'},events));
}

Object.assign(RISE_EXHIBITS,{
  affiliations:makeAffiliations,'war-records':makeWarRecords,'commission-model':makeCommissionModel,
  'repeal-records':makeRepealRecords,'carter-case':makeCarterCase
});
