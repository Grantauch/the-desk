const NEIGHBORHOODS = [
  {name:'Five Points',point:[36,69],title:'The intersection behind the name',source:'fivepoints',
    detail:'Five Points took its name from the corners where Worth Street and Baxter Street met the old Park Street. Archaeologists working for the city later dug up dishes and bottles left by the families who lived there.'},
  {name:'Mulberry Street',point:[44,45],title:'A market street',source:'manhattan',photo:'mulberry',
    detail:'Vendors sold fruit and fish from pushcarts in the roadway. The 1894 atlas shows the same blocks lot by lot.'},
  {name:'Chatham Square',point:[53,72],title:'A transportation junction',source:'chatham',photo:'chatham',
    detail:'Trains on the elevated tracks carried workers uptown while wagons and pushcarts moved on the street below.'},
  {name:'97 Orchard Street',point:[71,42],title:'A tenement in the census',source:'orchard',
    detail:'Census pages list each family at 97 Orchard Street by name, with each person’s job and birthplace. The building is now the Tenement Museum.'}
];

const MOTOR_DATES = [
  {name:'1918',title:'Michigan’s dry law takes effect',source:'michigan',
    detail:'Michigan’s own ban took effect on May 1, 1918, almost two years before national Prohibition.'},
  {name:'1920',title:'National Prohibition begins',source:'dryDetroit',photo:'detroitRiver',
    detail:'National Prohibition began on January 17, 1920. Across the river in Ontario, distilleries could still make liquor for export.'},
  {name:'1931',title:'Collingwood Manor',source:'collingwood',
    detail:'Three members of the Purple Gang were sentenced to life in prison for the Collingwood Manor killings. The gang fell apart over the next few years.'},
  {name:'1933',title:'Michigan ratifies repeal first',source:'michigan',
    detail:'Michigan was the first state to ratify the 21st Amendment. National Prohibition ended that December, when the 36th state ratified.'}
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
    'Select each stop to open a photograph or record from that block.',
    node('div',{class:'atlas-grid'},node('div',{},map,node('p',{class:'atlas-note'},'Simplified map of Lower Manhattan. Some streets have changed names or disappeared since 1900.')),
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
      node('p',{},banned?'Total purchases fall under the ban, but some people keep buying from smugglers.':
        'Before the ban, this model sends every purchase through a licensed seller.'));
  }
  switches.forEach((control,i)=>{
    control.setAttribute('aria-controls','policy-result');
    control.addEventListener('click',()=>{regime=policies[i];update();});
  });
  demand.addEventListener('change',update);
  enforcement.addEventListener('change',update);
  update();
  return exhibitFrame('policy-title','The Prohibition Effect',
    'Close the legal saloons and see how many purchases move to smugglers.',
    node('div',{class:'atlas-grid'},
      node('div',{class:'policy-controls'},
        node('div',{class:'steps',role:'group','aria-label':'Policy condition'},switches),
        node('label',{for:'policy-demand'},'Starting willingness to purchase'),demand,
        node('label',{for:'policy-enforcement'},'Effect of enforcement on purchases under a ban'),enforcement),
      outputs),
    node('details',{class:'exhibit-details'},node('summary',{},'How the model works'),
      node('p',{},'The numbers are made up for this model. Under the ban, about 72%, 50% or 29% of the starting purchases move to smugglers, depending on how hard police enforce the law. The rest of the buyers go without. The model leaves out church wine and doctors’ prescriptions.')),
    node('div',{class:'law-sources'},
      node('article',{},node('h4',{},'18th Amendment'),node('p',{},'Banned the making and sale of alcohol for drinking.'),
        link('Read the amendment ↗',SOURCES.amendments[2])),
      node('article',{},node('h4',{},'Volstead Act'),node('p',{},'Set the limit at one half of one percent alcohol and created the rules for enforcing the ban.'),
        link('Read the court history ↗',SOURCES.volstead[2]),' ',
        link('View the confiscation photograph ↗',SOURCES.confiscation[2])),
      node('article',{},node('h4',{},'Historical estimates'),node('p',{},'Economists estimate drinking fell to about 30 percent of its old level at first, then rose back to 60 or 70 percent.'),
        link('Read the study ↗',SOURCES.consumption[2]))));
}

function makeChicagoRecords() {
  const types=[
    {name:'Public relief',title:'A kitchen in a city during the Depression',source:'kitchen',
      detail:'The Library of Congress catalog says Capone paid for this soup kitchen on South State Street. The photograph is dated November 1930.'},
    {name:'The court record',title:'A sentence entered in federal court',source:'conviction',photo:'caponeJudgment',
      detail:'The jury found Capone guilty on October 17, 1931. On October 24 Judge Wilkerson sentenced him to eleven years.'}
  ];
  const result=node('p',{class:'feedback',role:'status'});
  const answers=[
    ['The soup kitchen catalog record','This record tells you Capone paid for the kitchen. It says nothing about his sentence.'],
    ['The federal judgment','Correct. The judgment names Capone and the sentence the court gave him.'],
    ['The booking photograph','The photograph shows Capone in prison. It does not say how long he was sentenced to serve.']
  ];
  return exhibitFrame('chicago-title','Public Image and the Court Record',
    'Three records about Capone. Which one tells you his sentence?',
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
    'Michigan’s dates sit beside the national dates. The skyline photograph shows how close Windsor was.',
    node('div',{class:'atlas-grid'},node('div',{},border,node('p',{class:'atlas-note'},'Simplified map of the Detroit River.')),
      exhibitRecords('detroit-record','Detroit and Prohibition chronology',MOTOR_DATES)));
}

const RISE_EXHIBITS = {
  neighborhoods:makeNeighborhoods,
  policy:makePolicy,
  'chicago-records':makeChicagoRecords,
  'detroit-timeline':makeDetroitTimeline
};
