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
      detail:'Luciano became a central figure in the restructuring of New York’s Mafia. His ties to Lansky and Siegel crossed formal membership boundaries.'},
    {name:'Costello',type:'Mafia membership and later leadership',title:'Frank Costello',person:'costello',photo:'costello',sources:['costello'],
      detail:'An associate of Luciano in early accounts, Costello later led the family now known as Genovese. The later office needs its own date and evidence.'},
    {name:'Lansky',type:'Influential associate outside formal membership',title:'Meyer Lansky',person:'lansky',photo:'lansky',sources:['lansky','siegel'],
      detail:'Lansky developed gambling interests and longstanding ties to several Mafia figures. The Museum documents influence across organizations without formal Mafia membership.'},
    {name:'Siegel',type:'Influential associate outside formal membership',title:'Benjamin “Bugsy” Siegel',person:'siegel',sources:['siegel','lansky'],
      detail:'Siegel’s work with Lansky and his links to Luciano connected different circles. His later activities on the West Coast belong to a separate phase of his career.'}
  ];
  return exhibitFrame('affiliations-title','People and Affiliations',
    'Select a person to trace the difference between documented ties, formal membership and leadership.',
    riseRecordPicker('affiliation-record','People in the network',records));
}

function makeWarRecords() {
  const records=[
    {name:'April 1931',type:'Dated event',title:'Masseria is killed',person:'masseria',sources:['maranzano','origins'],
      detail:'Masseria was killed on April 15, 1931. The dated event marks a shift in leadership. Accounts of private decisions require separate corroboration.'},
    {name:'September 1931',type:'Dated event',title:'Maranzano is killed',person:'maranzano',sources:['maranzano','fbiLcn'],
      detail:'Maranzano was killed on September 10, 1931. Accounts connect his death to a wider reorganization. Images frequently circulated as his portrait have been misidentified.'},
    {name:'Later accounts',type:'Disputed claim',title:'A story of coordinated killings',sources:['maranzano','origins'],
      detail:'Later accounts sometimes describe a sweeping purge after Maranzano’s death. The sources differ on the extent, sequence and connection between incidents.'}
  ];
  return exhibitFrame('war-records-title','Read the 1931 Record',
    'Compare events with known dates and later claims about their meaning. Ask which details a caption can state with confidence.',
    riseRecordPicker('war-record','War records and historical claims',records));
}

const COMMISSION_VIEWS = [
  {name:'Before the shift',type:'Circa 1930–1931',title:'Competing centers of leadership',sources:['maranzano','origins'],
    detail:'Separate groups already had leaders and relationships. The rivalry between Masseria and Maranzano shows how unsettled claims to broader authority could be.'},
  {name:'After 1931',type:'Historical model',title:'A coordinating council',sources:['fbiLcn','origins'],
    detail:'The FBI dates the formation of the Commission to the aftermath of the leadership upheaval. Historians also trace features of coordination to earlier relationships and practices.'},
  {name:'Later court record',type:'1989 appeals opinion',title:'A later record of institutional roles',sources:['salerno'],
    detail:'In the Commission case the court reviewed evidence of coordination and dispute resolution decades after 1931. Use the opinion to support claims about the period covered by the case.'}
];

function commissionDrawing(index) {
  const active=index>0;
  return node('figure',{class:'commission-diagram'},
    node('div',{class:'commission-banner'},active ? 'Commission · Cross-family coordination' : 'Competing claims to wider authority'),
    node('ul',{class:active?'commission-leaders connected':'commission-leaders','aria-label':'Representative groups'},
      ['Family leadership','Family leadership','Family leadership'].map(label=>node('li',{},label))),
    node('figcaption',{class:'hint'},
      'Simplified relationships. Three representative groups are displayed. Individual seats and the total number of participants vary with the historical account and period.'));
}

function makeCommissionModel() {
  return exhibitFrame('commission-title','From Rivals to a Council',
    'Change the period to see how the institutional relationships change, then inspect the source behind each view.',
    riseRecordPicker('commission-record','Periods in Commission history',COMMISSION_VIEWS,commissionDrawing));
}

function makeRepealRecords() {
  const records=[
    {name:'March',type:'Federal statute · March 22, 1933',title:'Cullen–Harrison Act signed',photo:'repealSigning',sources:['beerAct','volstead'],
      detail:'Federal rules permitted certain low-alcohol beer and wine where state law allowed. Its provisions took effect in April.'},
    {name:'April',type:'State ratification · April 1933',title:'Michigan acts first',sources:['michigan','repeal'],
      detail:'Michigan became the first state to ratify the Twenty-first Amendment. Enough other states still needed to ratify it for national repeal.'},
    {name:'December',type:'Constitutional amendment · December 5, 1933',title:'National Prohibition ends',sources:['repeal','amendments','volstead','michiganRepealPapers'],
      detail:'Section 1 repealed the Eighteenth Amendment. Read Section 2 to see where authority continued at the state and territorial level.'}
  ];
  return exhibitFrame('repeal-title','The Two Steps to Repeal',
    'Follow a change in federal law and the state votes that changed the Constitution.',
    riseRecordPicker('repeal-record','Repeal milestones',records));
}

function makeCarterCase() {
  const records=[
    {name:'Investigation',type:'Patterns across cases',title:'Carter’s work in the Women’s Court',person:'carter',sources:['carter','fordhamCarter'],
      detail:'Carter recognized recurring connections across cases. Ask how a prosecutor’s access to multiple files changes what she can observe.'},
    {name:'Testimony',type:'Witness accounts',title:'Women’s experiences enter the record',sources:['appeal','caseArchive'],
      detail:'Witnesses described experiences the prosecution used to connect separate cases. The opinion discusses how proposed corroboration and witness status affected the legal arguments.'},
    {name:'Verdict and sentence',type:'June 1936',title:'A jury verdict and a separate sentencing',photo:'luciano',sources:['sentence','caseArchive'],
      detail:'The jury convicted Luciano on June 7. On June 18 the court imposed a prison sentence of thirty to fifty years. Consult the report for the legal record, alongside the archive’s booking photograph.'},
    {name:'Appeal',type:'1938 · New York Court of Appeals',title:'Judgments affirmed',person:'dewey',sources:['appeal'],
      detail:'The majority affirmed the judgments and discussed corroboration. Judge Rippey dissented over trial errors and the indictment. Read the majority’s reasoning and the recorded grounds for dissent.'}
  ];
  return exhibitFrame('carter-title','How the Case Came Together',
    'Follow the case from Carter’s observation through testimony, verdict, sentencing and appeal. What can each kind of record show?',
    riseRecordPicker('carter-record','Stages in the Luciano case',records),
    propFigure('lcn-020_bankers_lamp_v01_web.webp','Green banker’s lamp on an aged brass stand.','Banker’s lamp'));
}

const RISE_CHRONOLOGY = [
  ['Late 1800s','Sicilian institutions change',0,'land','Landholding, public authority and the conditions of local security change unevenly. Historians offer different explanations for the rise of Mafia power.'],
  ['1892','Ellis Island opens',1,'ellis','The federal immigration station begins processing arrivals. Community records help trace the paths people took after arrival.'],
  ['1906','Luciano immigrates',3,'luciano','One young person’s arrival record belongs inside a much larger story of work, migration and community life.'],
  ['1909','Reporting on Petrosino’s death',2,'print','Compare the Detroit Times headline with the consular cable printed on the same page.'],
  ['1918','Michigan goes dry',6,'michigan','Michigan’s state rule takes effect before the federal ban.'],
  ['1920','National Prohibition begins',4,'volstead','A new national rule changes legal alcohol sales and poses new enforcement questions.'],
  ['1920s–1930s','Cross-group affiliations',7,'lansky','Documented collaborations connect people with different formal standing. Several relationships developed over years.'],
  ['1931','Rival leadership collapses',8,'maranzano','Masseria and Maranzano are killed months apart. Interpretations of the conflict differ.'],
  ['Circa 1931','Coordinating organization takes shape',9,'fbiLcn','The FBI places the Commission in the aftermath of the conflict. The precise early arrangements remain difficult to document.'],
  ['October 1931','Capone is convicted',5,'conviction','Federal tax records preserve the outcome of the case in Chicago.'],
  ['December 1933','National repeal',10,'repeal','The Twenty-first Amendment changes federal constitutional law after ratification by the states.'],
  ['June 1936','Luciano is convicted and sentenced',11,'caseArchive','Carter’s investigation and women’s testimony contribute to a New York prosecution. The appellate ruling follows in 1938.']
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
    node('p',{class:'lede'},'Revisit the twelve chapters through their historical turning points. Open a date to reach the chapter and its source.'),
    node('ol',{class:'chronology-events'},events));
}

Object.assign(RISE_EXHIBITS,{
  affiliations:makeAffiliations,'war-records':makeWarRecords,'commission-model':makeCommissionModel,
  'repeal-records':makeRepealRecords,'carter-case':makeCarterCase
});
