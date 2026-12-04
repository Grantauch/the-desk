const NEIGHBORHOODS = [
  {name:'Five Points',point:[36,69],title:'The intersection behind the name',source:'fivepoints',
    detail:'The historic intersection involved Worth, Baxter and the former Park Street. The city’s archaeological study traces how the landscape changed. The early neighborhood’s reputation cannot identify a person in a later street scene.'},
  {name:'Mulberry Street',point:[44,45],title:'A market street',source:'manhattan',photo:'mulberry',
    detail:'Market stalls and sidewalk traffic appear in the photograph. The 1894 atlas provides street context. A map and a photograph answer different questions about how the area was used.'},
  {name:'Chatham Square',point:[53,72],title:'A transportation junction',source:'chatham',photo:'chatham',
    detail:'Elevated tracks and street traffic occupy different levels of this view. They help explain how neighborhoods were linked to the larger city.'},
  {name:'97 Orchard Street',point:[71,42],title:'A tenement in the census',source:'orchard',
    detail:'The National Archives pairs 97 Orchard Street with census pages. A street picture shows the setting. Census records can identify residents, occupations and recorded birthplaces.'}
];

const MOTOR_DATES = [
  {name:'1918',title:'Michigan’s dry law takes effect',source:'michigan',
    detail:'The Michigan law took effect on May 1. That date helps distinguish the state experience from the later federal rule.'},
  {name:'1920',title:'National Prohibition begins',source:'dryDetroit',photo:'detroitRiver',
    detail:'Federal Prohibition reached Detroit after Michigan already went dry. Windsor sat across an international boundary. The two sides operated under different sets of rules.'},
  {name:'1931',title:'Collingwood Manor',source:'collingwood',
    detail:'The Detroit Historical Society treats the killings and the ensuing legal consequences as a turning point in the Purple Gang’s decline.'},
  {name:'1933',title:'Michigan ratifies repeal first',source:'michigan',
    detail:'Michigan was the first state to ratify the Twenty-first Amendment. National repeal required ratification by enough states and took effect in December.'}
];

function exhibitFrame(id,title,intro,...content) {
  return node('section',{class:'exhibit batch-two-exhibit','aria-labelledby':id},
    node('h3',{id},title),node('p',{class:'lede'},intro),content);
}

function exhibitRecords(id,group,records,onChoice=()=>{}) {
  const detail=node('div',{class:'record-detail',id,'aria-live':'polite'});
  const choices=records.map(record=>button(record.name,{'aria-pressed':'false','aria-controls':id}));
  function select(index) {
    const record=records[index];
    choices.forEach((choice,i)=>choice.setAttribute('aria-pressed',String(i===index)));
    const source=SOURCES[record.source];
    detail.replaceChildren(node('h4',{},record.title),node('p',{},record.detail),node('div',{class:'evidence-links'},
      link(source[0]+' ↗',source[2]),
      record.photo ? button('Open archive image',{'data-photo':record.photo}) : null));
    onChoice(index);
  }
  choices.forEach((choice,i)=>choice.addEventListener('click',()=>select(i)));
  select(0);
  return node('div',{},node('div',{class:'steps exhibit-choices',role:'group','aria-label':group},choices),detail);
}

function makeNeighborhoods() {
  // Geographic orientation is schematic. Learners select evidence locations, not gang territories.
  const map=node('div',{class:'neighborhood-map local-map','aria-hidden':'true'});
  map.innerHTML='<svg viewBox="0 0 480 288" xmlns="http://www.w3.org/2000/svg"><path class="local-land" d="M0 0H480V44L450 89 413 112 390 160 340 196 303 212 240 236 201 277 153 283 120 253 101 226 61 201 44 158 17 133 0 129Z"/><path class="local-streets" d="M38 0L140 269M99 0L168 278M157 0L198 271M237 0L219 248M301 0L258 229M358 0L286 218M414 0L324 204M474 0L363 185M4 101L451 51M18 143L426 94M55 172L391 137M78 200L360 178M107 226L308 210"/><text x="338" y="258">EAST RIVER</text><text x="24" y="36">LOWER MANHATTAN</text></svg>';
  const markers=NEIGHBORHOODS.map(({point},i)=>node('span',{class:'local-marker',style:'left:'+point[0]+'%;top:'+point[1]+'%'},String(i+1)));
  map.append(...markers);
  const lookup=exhibitRecords('neighborhood-record','Map locations',
    NEIGHBORHOODS.map((item,i)=>({...item,name:(i+1)+' · '+item.name})),
    selected=>markers.forEach((marker,i)=>marker.classList.toggle('active',i===selected)));
  return exhibitFrame('nyc-map-title','New York Before the Five Families',
    'Four places, four ways into the evidence. Select each stop to compare the streets, photographs and records.',
    node('div',{class:'atlas-grid'},node('div',{},map,node('p',{class:'atlas-note'},'Schematic locations in Lower Manhattan. Historical street names and layouts changed.')),
      lookup));
}

function policyOutcomes(regime,demand,enforcement) {
  if (regime==='regulated') return {legal:demand,illicit:0,unmet:0};
  const illicit=Math.round(demand*{light:.72,moderate:.50,strong:.29}[enforcement]);
  return {legal:0,illicit,unmet:demand-illicit};
}

function makePolicy() {
  let regime='ban';
  const policies=['regulated','ban'];
  const switches=[button('Regulated sale',{'aria-pressed':'false'}),button('National ban',{'aria-pressed':'true'})];
  const demand=node('select',{id:'policy-demand'},[
    node('option',{value:'40'},'40 units'),node('option',{value:'65',selected:true},'65 units'),node('option',{value:'90'},'90 units')
  ]);
  demand.value='65';
  const enforcement=node('select',{id:'policy-enforcement'},[
    node('option',{value:'light'},'Lower effect'),node('option',{value:'moderate',selected:true},'Moderate effect'),node('option',{value:'strong'},'Higher effect')
  ]);
  enforcement.value='moderate';
  const outputs=node('div',{class:'policy-result',id:'policy-result','aria-live':'polite'});
  function update() {
    const banned=regime==='ban';
    switches.forEach((control,i)=>control.setAttribute('aria-pressed',String(policies[i]===regime)));
    enforcement.disabled=!banned;
    const result=policyOutcomes(regime,Number(demand.value),enforcement.value);
    const rows=[['Legal purchases',result.legal],['Illicit purchases',result.illicit],['Demand left unmet',result.unmet]];
    outputs.replaceChildren(node('h4',{},banned?'Under a national ban':'Under regulated sale'),
      node('dl',{class:'policy-measures'},rows.map(([label,value])=>node('div',{},node('dt',{},label),node('dd',{},String(value)+' units')))),
      node('p',{},banned?'Some purchases still take place even as the total number falls. Compare all purchases with regulated sale.':
        'This simplified baseline assumes regulated sales meet all demand. Real regulated markets can also have unlicensed sellers.'));
  }
  switches.forEach((control,i)=>{
    control.setAttribute('aria-controls','policy-result');
    control.addEventListener('click',()=>{regime=policies[i];update();});
  });
  demand.addEventListener('change',update);
  enforcement.addEventListener('change',update);
  update();
  return exhibitFrame('policy-title','The Prohibition Effect',
    'Test a policy question. What happens to overall purchases and illicit purchases when legal access closes?',
    node('div',{class:'atlas-grid'},
      node('div',{class:'policy-controls'},
        node('div',{class:'steps',role:'group','aria-label':'Policy condition'},switches),
        node('label',{for:'policy-demand'},'Starting willingness to purchase'),demand,
        node('label',{for:'policy-enforcement'},'Effect of enforcement on purchases under a ban'),enforcement),
      outputs),
    node('details',{class:'exhibit-details'},node('summary',{},'How the model works'),
      node('p',{},'Values are invented classroom units. Under the ban, the model removes ordinary legal beverage sales and leaves roughly 72%, 50% or 29% of starting demand as illicit purchases, depending on the selected deterrence assumption. It counts the rest as unmet demand. It excludes lawful exceptions and does not estimate actual historical prices or consumption.')),
    node('div',{class:'law-sources'},
      node('article',{},node('h4',{},'Eighteenth Amendment'),node('p',{},'The constitutional rule applied to manufacture, sale and transportation for beverage purposes.'),
        link('Read the amendment ↗',SOURCES.amendments[2])),
      node('article',{},node('h4',{},'Volstead Act'),node('p',{},'Congress defined intoxicating liquor and set up enforcement under the amendment.'),
        link('Read the court history ↗',SOURCES.volstead[2]),' ',
        link('View the confiscation photograph ↗',SOURCES.confiscation[2])),
      node('article',{},node('h4',{},'Historical estimates'),node('p',{},'Researchers have used indirect evidence of drinking to estimate changes over time.'),
        link('Read the study ↗',SOURCES.consumption[2]))));
}

function makeChicagoRecords() {
  const types=[
    {name:'Public relief',title:'A kitchen in a Depression-era city',source:'kitchen',
      detail:'The Library of Congress identifies the pictured soup kitchen as financed by Capone. It can document the existence of a relief site. It cannot establish Capone’s motive or answer a legal question about another event.'},
    {name:'The court record',title:'A sentence entered in federal court',source:'conviction',photo:'caponeJudgment',
      detail:'The federal jury returned its verdict on October 17, 1931. The sentencing record is dated October 24. These records support claims about the tax case and what the court ordered.'}
  ];
  const result=node('p',{class:'feedback',role:'status'});
  const answers=[
    ['The soup kitchen catalog record','This record supports a claim about Capone financing the kitchen. Use a court document for the sentence.'],
    ['The federal judgment','Supported. The judgment identifies the court, the defendant and the sentence imposed.'],
    ['The booking photograph','The portrait identifies the person in custody. Use the judgment for terms of the sentence.']
  ];
  return exhibitFrame('chicago-title','Public Image and the Court Record',
    'Compare the records available to a historian, then decide which one supports a claim about Capone’s sentence.',
    node('div',{class:'compare-grid'},archiveFigure('caponeJudgment'),node('div',{},
      exhibitRecords('chicago-record','Type of evidence',types),
      node('fieldset',{class:'knowledge'},node('legend',{},'Which record establishes the 1931 sentence?'),
        answers.map(([name,response],i)=>{
          const input=node('input',{type:'radio',name:'chicago-evidence','data-desk-skip':'',value:String(i)});
          input.addEventListener('change',()=>{result.textContent=response;});
          return node('label',{},input,name);
        })),result)));
}

function makeDetroitTimeline() {
  const border=node('div',{class:'local-map detroit-map','aria-hidden':'true'});
  border.innerHTML='<svg viewBox="0 0 480 288" xmlns="http://www.w3.org/2000/svg"><path class="local-land" d="M0 0H480V87C372 76 325 84 259 115S130 155 0 276Z"/><path class="local-land" d="M480 152C363 136 321 147 259 171S147 243 103 288H480Z"/><path class="local-streets" d="M62 0V175M118 0V160M173 0V139M222 0V125M10 87H345M21 116H245M327 183V286M406 169V286M444 160V286M221 213H478M166 251H476"/><text x="63" y="55">DETROIT, MICHIGAN</text><text x="286" y="253">WINDSOR, ONTARIO</text><text x="103" y="220" transform="rotate(-27 103 220)">DETROIT RIVER</text></svg>';
  return exhibitFrame('detroit-title','Two Shores, Different Rules',
    'Compare Michigan’s dates with the national dates. Use the archival skyline to separate geographical context from claims about an event.',
    node('div',{class:'atlas-grid'},node('div',{},border,node('p',{class:'atlas-note'},'Orientation sketch. No individual crossing or vessel is identified.')),
      exhibitRecords('detroit-record','Detroit and Prohibition chronology',MOTOR_DATES)));
}

const RISE_EXHIBITS = {
  neighborhoods:makeNeighborhoods,
  policy:makePolicy,
  'chicago-records':makeChicagoRecords,
  'detroit-timeline':makeDetroitTimeline
};
