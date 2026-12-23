'use strict';
const $ = selector => document.querySelector(selector);
const key = 'lessonpress.lcn.rise.batch01.v1';
const chapterIds = CHAPTERS.map(item => item.id);
// Who, what, when and where for the shared context bar, taken from each chapter's own introduction.
const CHAPTER_CONTEXT = {
 "old-country": [
  "Sicilian landowners, farmers and armed men",
  "Sicily joined Italy and armed men sold protection where police could not help",
  "1860s to the late 1800s",
  "Sicily"
 ],
 "coming-to-america": [
  "Italian immigrants, most from southern Italy and Sicily",
  "More than four million people reached the United States",
  "1880 to 1920",
  "Italy to New York"
 ],
 "black-hand": [
  "Shopkeepers in Italian neighborhoods and the senders of Black Hand letters",
  "Letters demanding money signed with a drawing of a black hand",
  "Around 1900",
  "New York and beyond"
 ],
 "streets-of-new-york": [
  "Immigrants and the young men who later ran New York's crime families",
  "How they grew up in a few crowded square miles",
  "Around 1900",
  "Lower Manhattan"
 ],
 "great-american-experiment": [
  "Americans, saloon owners and the federal government",
  "National Prohibition began when every legal saloon had to stop selling liquor",
  "1919 to 1933",
  "The United States"
 ],
 "king-of-chicago": [
  "Al Capone and the federal government",
  "Capone's bootlegging business and the tax case that sent him to prison",
  "1920s to 1931",
  "Chicago"
 ],
 "motor-city-underworld": [
  "People on both sides of the Detroit River",
  "How Michigan going dry early and legal liquor export in Windsor shaped the trade",
  "1918 to 1933",
  "Detroit and Windsor, Ontario"
 ],
 "new-generation": [
  "Lucky Luciano and partners from Calabria, Russia and Brooklyn",
  "How a new generation worked together, including men who could never be members",
  "1920s and early 1930s",
  "New York"
 ],
 "war-for-new-york": [
  "Two bosses fighting for control of New York's Italian crime families",
  "A struggle in which both bosses were dead by the end of 1931",
  "1930 and 1931",
  "New York"
 ],
 "birth-of-the-commission": [
  "Lucky Luciano and the New York bosses",
  "A council of bosses replaced the title of boss of all bosses",
  "1931 and after",
  "New York"
 ],
 "end-of-prohibition": [
  "Americans and the gangs that had profited from liquor",
  "How the end of Prohibition shrank those profits",
  "1933",
  "The United States"
 ],
 "luckys-luck-runs-out": [
  "Eunice Carter, the women who testified, Lucky Luciano and a New York jury",
  "How the case against Luciano began and ended in conviction",
  "1936",
  "New York"
 ]
};
const drawer = $('#drawer');
const viewer = $('#viewer');
const returnFocus = new WeakMap();
let storageAvailable = true;

function readState() {
  const empty = {last:'', complete:[], notes:{}, classroom:false, still:false};
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (!saved || saved.version !== 1) return empty;
    return {
      last: chapterIds.includes(saved.last) ? saved.last : '',
      complete: Array.isArray(saved.complete) ? [...new Set(saved.complete.filter(id => chapterIds.includes(id)))] : [],
      notes: Object.fromEntries(chapterIds.filter(id => typeof saved.notes?.[id] === 'string')
        .map(id => [id, saved.notes[id].slice(0, 4000)])),
      classroom: saved.classroom === true,
      still: saved.still === true
    };
  } catch {
    try { localStorage.getItem(key); } catch { storageAvailable = false; }
    return empty;
  }
}

const state = readState();
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({version:1, ...state}));
    storageAvailable = true;
  } catch { storageAvailable = false; }
  refresh();
  return storageAvailable;
}

function node(tag, attrs = {}, ...children) {
  const element = document.createElement(tag);
  Object.entries(attrs).forEach(([name,value]) => {
    if (value !== undefined && value !== null && value !== false) element.setAttribute(name, value === true ? '' : value);
  });
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined) element.append(child);
  }
  return element;
}
const button = (label, attrs = {}) => node('button',{type:'button',...attrs},label);
const link = (label, href, attrs = {}) => node('a',{href,...attrs},label);
const asset = path => '/storyhub/hh/the-rise-of-the-mafia/assets/' + path;

function sourceList(ids) {
  return node('details',{class:'source-links'},
    node('summary',{},'Sources for this section'),
    node('ul',{},ids.map(id => {
      const [title, institution, url] = SOURCES[id];
      return node('li',{},link(title,url),' · ' + institution);
    })));
}

function archiveFigure(id) {
  const photo = PHOTOS[id];
  const image = node('img',{src:asset(photo.file),alt:photo.alt,loading:'lazy'});
  image.addEventListener('error',() => {
    image.hidden = true;
    image.after(node('span',{class:'hint'},'Open the source record to see this image.'));
  },{once:true});
  return node('figure',{class:'source-figure'},
    button([image,node('span',{class:'source-expand','aria-hidden':'true'},'↗')],
      {'data-photo':id,'aria-label':'Open source image: ' + photo.title}),
    node('figcaption',{},photo.title,node('small',{},photo.date + ' · ' + photo.credit)));
}

function propFigure(file,alt,title) {
  return node('figure',{class:'source-figure prop'},
    node('img',{src:asset(file),alt,loading:'lazy',decoding:'async',width:1000,height:1000}),
    node('figcaption',{},title,node('small',{},'Reconstruction')));
}

function storySection(section) {
  const media = [];
  if (section.photo) media.push(archiveFigure(section.photo));
  if (section.companionPhoto) media.push(archiveFigure(section.companionPhoto));
  if (section.prop) media.push(propFigure(section.prop, section.propAlt, section.propTitle));
  if (section.person) {
    const p = PEOPLE[section.person];
    const visual = PHOTOS[p.photo];
    media.push(button([node('span',{class:'sr-only'},'Open biography for '),visual ? node('img',{src:asset(visual.file),alt:'',loading:'lazy',width:82,height:68}) : null,
      node('span',{},node('strong',{},p.name),node('small',{},p.role)),node('span',{'aria-hidden':'true'},'↗')],
      {class:'bio-link'+(visual?'':' bio-text'),'data-person':section.person}));
  }
  return node('section',{class:'story-section' + (media.length ? '' : ' text-only')},
    node('div',{class:'story-copy'},node('h3',{},section.title),
      ...section.paragraphs.map(p => node('p',{},p)),sourceList(section.sources)),
    media.length ? node('div',{class:'media-stack'},media) : null);
}

function atlasPosition([lon,lat]) {
  const [west,south,east,north] = ATLANTIC_BOUNDS;
  const [width,height] = ATLANTIC_VIEW;
  return [width*(lon-west)/(east-west),height*(north-lat)/(north-south)];
}

function atlasMap() {
  const canvas = node('div',{class:'atlas-map','aria-hidden':'true'});
  const [w,h] = ATLANTIC_VIEW;
  const [italy,sea,ny] = ATLAS.slice(0,3).map(stop => atlasPosition(stop.point));
  const guides = [30,40,50,60].map(lat => 'M0 '+atlasPosition([0,lat])[1]+'H'+w)
    .concat([-80,-60,-40,-20,0,20].map(lon => 'M'+atlasPosition([lon,0])[0]+' 0V'+h)).join(' ');
  const text = (x,y,label,anchor='middle') => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+label+'</text>';
  const route = 'M'+italy.join(' ')+' Q'+(sea[0]+90)+' '+(sea[1]+9)+' '+sea.join(' ')+' Q'+(sea[0]-92)+' '+(sea[1]-7)+' '+ny.join(' ');
  canvas.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" focusable="false">'
    +'<path class="land" d="'+ATLANTIC_SHORE+'"/><path class="grid" d="'+guides+'"/><path class="water-line" d="'+route+'"/>'
    + text(sea[0],sea[1]+42,'NORTH ATLANTIC')+text(italy[0]-10,italy[1]+28,'SICILY','end')
    + text(ny[0]+12,ny[1]+31,'NEW YORK','start')+'</svg>';
  return canvas;
}

function makeAtlas() {
  const map = atlasMap();
  const marks = ATLAS.slice(0,3).map(stop => {
    const [x,y] = atlasPosition(stop.point);
    const [w,h] = ATLANTIC_VIEW;
    return node('span',{class:'atlas-dot',style:'left:'+x/w*100+'%;top:'+y/h*100+'%'});
  });
  map.append(...marks);
  const detail = node('div',{class:'atlas-detail','aria-live':'polite'});
  const controls = ATLAS.map((stop,index) =>
    button([node('span',{'aria-hidden':'true'},String(index+1).padStart(2,'0')),stop.place],{'aria-pressed':'false','aria-controls':'atlas-detail'}));
  detail.id = 'atlas-detail';
  function select(index) {
    const current = ATLAS[index];
    controls.forEach((control,i) => control.setAttribute('aria-pressed',String(i===index)));
    marks.forEach((mark,i) => mark.classList.toggle('active',i===Math.min(index,2)));
    detail.replaceChildren(node('span',{class:'eyebrow'},current.name),
      node('strong',{},current.headline),node('p',{},current.summary),
      node('div',{class:'evidence-links'},
        link('Read the source',SOURCES[current.source][2]),
        current.photo ? button('Open archive photo',{'data-photo':current.photo}) : null));
  }
  controls.forEach((control,i) => control.addEventListener('click',() => select(i)));
  select(0);
  return node('section',{class:'exhibit','aria-labelledby':'atlas-title'},
    node('p',{class:'eyebrow'},'Migration atlas'),node('h3',{id:'atlas-title'},'Across the Atlantic'),
    node('p',{class:'lede'},'Follow the trip from Sicily to the Lower East Side.'),
    node('div',{class:'atlas-grid'}, node('div',{},map,node('p',{class:'atlas-note'},'Simplified route. Ships took different paths. Coastlines from ',
      link('Natural Earth','https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/'),'.')),
      node('div',{},node('div',{class:'steps',role:'group','aria-label':'Stages of migration'},controls),detail)),
    node('div',{class:'arrival-trend'},node('h4',{},'Italian arrivals to the United States'),
      node('dl',{},ARRIVALS.map(({period,count})=>node('div',{},node('dt',{},period),node('dd',{},count)))),
      node('p',{class:'atlas-note'},'Rounded figures from the ',link('Library of Congress',SOURCES.arrival[2]),'.')));
}

function makeComparison() {
  const toggles = PRINT_EVIDENCE.map(({label}) => button(label,{'aria-pressed':'false','aria-controls':'compare-detail'}));
  const detail = node('div',{class:'compare-detail',id:'compare-detail','aria-live':'polite'});
  const paper = node('img',{src:asset(PHOTOS.detroit.file),alt:PHOTOS.detroit.alt,loading:'lazy',width:1600,height:2268});
  const highlight = node('span',{class:'paper-highlight','aria-hidden':'true'});
  const scan = node('div',{class:'evidence-scan'},paper,highlight);
  const plate = node('figure',{class:'source-figure evidence-paper'},
    button(scan,{'data-photo':'detroit','aria-label':'Open the entire Detroit Times front page'}),
    node('figcaption',{},'Detroit Times · March 13, 1909',node('small',{},'Open the full page to inspect the original scan.')));
  const response = node('p',{class:'feedback',id:'source-feedback','aria-live':'polite'});
  const answers = [
    ['The front page proves the Black Hand was one organization.','Not quite. Many separate criminals signed letters with a black hand, and a headline cannot tell you who killed Petrosino.'],
    ['The paper blamed the Black Hand while printing a cable that said the killers were unknown.','Correct. The headline and the cable say different things on the same page.'],
    ['The consul’s cable named the men who killed Petrosino.','Not quite. The cable says the killers were unknown.']
  ];
  function select(i) {
    const passage = PRINT_EVIDENCE[i];
    toggles.forEach((toggle,k) => toggle.setAttribute('aria-pressed',String(i===k)));
    detail.replaceChildren(...[
      passage.quote ? node('blockquote',{class:'compare-quote'},'“'+passage.quote+'”') : null,
      node('p',{},passage.context),
      passage.box ? node('div',{class:'evidence-links'},
        button('Magnify this passage',{'data-photo':'detroit','data-passage':String(i)})) : null
    ].filter(Boolean));
    highlight.hidden=!passage.box;
    if (passage.box) {
      const [x,y,width,height] = passage.box;
      Object.assign(highlight.style,{left:x+'%',top:y+'%',width:width+'%',height:height+'%'});
    }
  }
  toggles.forEach((toggle,i) => toggle.addEventListener('click',() => select(i)));
  select(0);
  const options = answers.map(([label,feedback],i) => {
    const input = node('input',{type:'radio',name:'source-check','data-desk-skip':'',value:String(i),'aria-describedby':'source-feedback'});
    input.addEventListener('change',() => { response.textContent = feedback; });
    return node('label',{},input,label);
  });
  return node('section',{class:'exhibit','aria-labelledby':'compare-title'},
    node('p',{class:'eyebrow'},'Read the record'),node('h3',{id:'compare-title'},'The headline and the dispatch'),
    node('p',{class:'lede'},'The Detroit Times printed these two statements on the same front page. Use the scan to find each one.'),
    node('div',{class:'compare-grid'},plate,
      node('div',{}, node('div',{class:'compare-buttons',role:'group','aria-label':'Choose evidence to examine'},toggles),detail,
        node('fieldset',{class:'knowledge'},node('legend',{},'Which caption can the page support?'),options),response)));
}

for (const [index,chapter] of CHAPTERS.entries()) {
  $('#chapter-links').append(link([node('span',{},chapter.number),chapter.title],'#'+chapter.id));
  const next = CHAPTERS[index+1];
  const sections = chapter.sections.map(storySection);
  if (index===1) sections.splice(1,0,makeAtlas());
  if (index===2) sections.push(makeComparison());
  if (chapter.exhibit) sections.splice(2,0,RISE_EXHIBITS[chapter.exhibit]());
  if (index===2) sections.push(node('section',{class:'story-section text-only'},
    node('div',{class:'exhibit'},node('p',{class:'eyebrow'},'Reconstructed objects'),
      node('h3',{},'From the maker’s bench'),node('div',{class:'atlas-grid'},
        propFigure('lcn-001_typewriter_v02_web.webp','Black enamel typewriter with round keys, metal carriage and blank paper.','Mechanical typewriter'),
        propFigure('lcn-014_document_case_v02_web.webp','Low walnut museum document case with brass fittings and blank holders.','Document display case')))));
  const cx = CHAPTER_CONTEXT[chapter.id] || [];
  $('#chapters').append(node('article',{id:chapter.id,class:'chapter','aria-labelledby':chapter.id+'-title',tabindex:'-1','data-title':chapter.title,'data-who':cx[0],'data-what':cx[1],'data-when':cx[2],'data-where':cx[3]},
    node('header',{class:'chapter-hero'+(chapter.art.startsWith('archive-')?' chapter-archive-hero':''),'data-living':index===0?'reveal':null},
      node('img',{src:asset(chapter.art),alt:'',loading:'lazy',decoding:'async',width:2560,height:1440}),
      node('div',{class:'shell'},node('p',{class:'eyebrow'},chapter.number+' / '+chapter.era),
        node('h2',{id:chapter.id+'-title'},chapter.title),node('p',{class:'intro'},chapter.intro),node('p',{class:'art-credit'},chapter.note))),
    node('div',{class:'chapter-body shell'},sections,
      next ? null : makeRiseChronology(),
      node('section',{class:'reflection','aria-label':'Chapter reflection and progress'},
        node('p',{class:'eyebrow'},next ? 'Notebook prompt' : 'Final notebook reflection'),node('p',{},chapter.reflection),
        node('div',{class:'actions'},button('Open notebook',{'data-panel':'notebook','data-notebook':chapter.id}),
          button('Mark chapter complete',{'data-complete':chapter.id,'aria-pressed':'false'}),
          link(next ? 'Next · '+next.title : 'View the collection',next ? '#'+next.id : '#collection'))),
      next ? null : node('aside',{class:'part-transition','aria-labelledby':'reign-preview-title'},
        node('p',{class:'eyebrow'},'Part II · In development'),
        node('h3',{id:'reign-preview-title'},'The Reign of the Mafia'),
        node('p',{},'A conviction removed Luciano from New York’s streets. The next installment follows the institutions and people through which the Mafia continued to exert influence.'),
        link('Explore the collection','#collection')))));
}

function refresh() {
  const resume = $('#resume');
  resume.hidden = !state.last;
  const locator = $('#reading-locator');
  locator.hidden = !state.last;
  if (state.last) {
    const chapter = CHAPTERS.find(chapter=>chapter.id===state.last);
    resume.href = '#'+chapter.id;
    resume.setAttribute('aria-label','Resume '+chapter.title);
    locator.href = resume.href;
    locator.textContent = chapter.number+' / '+chapter.title;
  }
  const progress = $('.progress');
  progress.setAttribute('aria-valuemax',CHAPTERS.length);
  progress.setAttribute('aria-valuenow',state.complete.length);
  progress.firstElementChild.style.width = (state.complete.length/CHAPTERS.length*100)+'%';
  document.body.classList.toggle('has-notes',Object.values(state.notes).some(note => note.trim()));
  document.body.classList.toggle('classroom-view',state.classroom);
  document.body.classList.toggle('reduce-motion',state.still);
  document.querySelectorAll('[data-complete]').forEach(control => {
    const selected = state.complete.includes(control.dataset.complete);
    control.classList.toggle('done',selected);
    control.setAttribute('aria-pressed',String(selected));
    control.textContent = selected ? 'Chapter complete ✓' : 'Mark chapter complete';
  });
}

function open(dialog,title,content) {
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('[id$="-content"]').replaceChildren(content);
  if (!dialog.open) {
    returnFocus.set(dialog,document.activeElement);
    dialog.showModal();
  }
  dialog.scrollTop = 0;
  dialog.querySelector('h2').focus({preventScroll:true});
}

for (const dialog of [drawer,viewer]) {
  dialog.addEventListener('close',()=>{
    const opener=returnFocus.get(dialog);
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
}

function showPhoto(id, passage) {
  const item = PHOTOS[id];
  const image = node('img',{src:asset(item.file),alt:item.alt});
  const frame = node('div',{class:'source-view',tabindex:'0','aria-label':'Scrollable source image region'},image);
  const scales = [['Fit',0],['1×',1],['2×',2]];
  const zoom = scales.map(([title])=>button(title,{'aria-pressed':'false','aria-label':title==='Fit'?'Fit the full image':title==='1×'?'View actual pixels':'Magnify to twice the original size'}));
  let currentZoom = 0;
  let pendingPassage = id==='detroit' && passage!==undefined ? PRINT_EVIDENCE[Number(passage)]?.box : undefined;
  function setZoom(index, box) {
    currentZoom = index;
    const scale = scales[index][1];
    zoom.forEach((control,i)=>control.setAttribute('aria-pressed',String(i===index)));
    frame.classList.toggle('zoom',Boolean(scale));
    image.style.width = scale && image.naturalWidth ? image.naturalWidth*scale+'px' : '';
    if (box && image.naturalWidth) {
      const [x,y] = box;
      frame.scrollLeft = Math.max(0,(x/100)*image.naturalWidth*scale-20);
      frame.scrollTop = Math.max(0,(y/100)*image.naturalHeight*scale-14);
    } else {
      frame.scrollLeft=0;
      frame.scrollTop=0;
    }
  }
  image.addEventListener('error',() => {
    frame.replaceChildren(link('See the image in the source record',item.url));
    zoom.forEach(control=>{ control.disabled=true; });
  },{once:true});
  zoom.forEach((control,index)=>control.addEventListener('click',()=>{
    pendingPassage=undefined;
    setZoom(index);
  }));
  setZoom(0);
  open(viewer,item.title,node('div',{},frame,
    node('div',{class:'tools'},node('div',{class:'zoom-controls',role:'group','aria-label':'Image magnification'},zoom),
      link('Original source record ↗',item.url)),
    node('div',{class:'viewer-record'},node('p',{class:'hint'},item.date+' · '+item.credit),
      node('p',{},item.reading),
      node('p',{class:'hint'},item.rights,' ',link('Rights record',item.rightsUrl)))));
  const finishImage=()=>window.requestAnimationFrame(()=>{
    if (!viewer.open || !image.isConnected) return;
    setZoom(pendingPassage ? 1 : currentZoom,pendingPassage);
    pendingPassage=undefined;
  });
  if (image.complete && image.naturalWidth) finishImage();
  else image.addEventListener('load',finishImage,{once:true});
}

function showPerson(id) {
  const p = PEOPLE[id];
  const portrait = p.photo ? archiveFigure(p.photo) : node('p',{class:'hint'},
    p.portraitLink ? link(p.portraitLabel,p.portraitLink) : 'No portrait is included for this profile.');
  open(drawer,p.name,node('div',{},node('p',{class:'eyebrow'},p.role+' · '+p.dates),
    portrait,node('p',{},p.text),sourceList(p.sources)));
}

function showChapters() {
  const displayMode=button('Classroom view',{'aria-pressed':String(state.classroom)});
  const modeText=node('p',{class:'hint'},'Larger text and stronger contrast for a projected display.');
  displayMode.addEventListener('click',()=>{
    state.classroom=!state.classroom;
    displayMode.setAttribute('aria-pressed',String(state.classroom));
    save();
  });
  const motion=button('Reduce motion',{'aria-pressed':String(state.still)});
  motion.addEventListener('click',()=>{
    state.still=!state.still;
    motion.setAttribute('aria-pressed',String(state.still));
    save();
  });
  open(drawer,'Chapters',node('div',{},
    node('ul',{class:'side-list ready-chapters'},
      CHAPTERS.map(chapter => node('li',{},link(chapter.number+' · '+chapter.title,'#'+chapter.id,
        {'data-close-panel':'','aria-current':state.last===chapter.id?'location':null}),
        state.complete.includes(chapter.id) ? node('span',{},'Completed') : null))),
    node('div',{class:'classroom-setting'},node('div',{class:'tools'},displayMode,motion),modeText),
    node('div',{class:'tools chapter-tools'},
      link('The Rise chronology','#rise-chronology',{'data-close-panel':''}),
      button('Classroom guide',{'data-panel':'lesson'}))));
}

const LESSON_SEQUENCE = [
  ['5 min','Frame the inquiry','Ask students how a few men in Sicily and New York turned fear into money and power. Each student writes a first answer.','old-country'],
  ['10 min','Immigrants and criminals','Students use the atlas and one street photograph to find signs of work and family life. Most immigrants had nothing to do with crime.','coming-to-america'],
  ['10 min','The headline and the cable','Students read the Detroit Times headline and the consul’s cable, then write a caption the page can back up.','black-hand'],
  ['10 min','The Prohibition model','Students change the enforcement setting in the Prohibition model and explain why smugglers still made money.','great-american-experiment'],
  ['10 min','The Commission','Students compare the Commission diagram with the 1989 appeals opinion and decide what the opinion can prove about 1931.','birth-of-the-commission'],
  ['15 min','Carter and the verdict','Students use the Carter exhibit and one earlier source to explain how the Mafia grew and how prosecutors finally brought Luciano to trial.','luckys-luck-runs-out']
];

function showLesson() {
  open(drawer,'Classroom guide',node('div',{},
    node('p',{class:'eyebrow'},'One class period'),
    node('p',{},'How did a few criminal groups build lasting power, and how did police and prosecutors fight back?'),
    node('ol',{class:'lesson-sequence'},LESSON_SEQUENCE.map(([duration,title,description,id])=>
      node('li',{},node('span',{class:'chronology-date'},duration),node('h3',{},title),node('p',{},description),
        link(CHAPTERS.find(chapter=>chapter.id===id).title,'#'+id,{'data-close-panel':''})))),
    node('p',{class:'hint'},'To go further, compare Chicago and Detroit on the Rise chronology.')));
}

function showArchive() {
  open(drawer,'Source archive',node('div',{},
    node('ul',{class:'archive-list'},Object.entries(PHOTOS).map(([id,photo]) =>
      node('li',{},button([node('img',{src:asset(photo.file),alt:'',loading:'lazy',width:82,height:68}),
        node('span',{},node('strong',{},photo.title),node('small',{},photo.date+' · '+photo.credit)),
        node('span',{'aria-hidden':'true'},'↗')],{'data-photo':id})))),
    node('h3',{},'Court and legislative records'),
    node('ul',{class:'evidence-directory'},['beerAct','repeal','caseArchive','sentence','appeal','salerno'].map(id=>
      node('li',{},link(SOURCES[id][0],SOURCES[id][2])))),
    node('div',{class:'tools'},button('Glossary',{'data-panel':'glossary'}),button('Reconstructed objects',{'data-panel':'objects'}))));
}

function showGlossary() {
  open(drawer,'Glossary',node('dl',{class:'terms'},TERMS.flatMap(([term,meaning]) => [node('dt',{},term),node('dd',{},meaning)])));
}

function downloadNotebook() {
  const text=CHAPTERS.filter(chapter => state.notes[chapter.id]?.trim())
    .map(chapter => chapter.title+'\n'+chapter.reflection+'\n\n'+state.notes[chapter.id].trim()).join('\n\n');
  const url=URL.createObjectURL(new Blob(['The Rise of the Mafia notebook\n\n'+text+'\n'],{type:'text/plain;charset=utf-8'}));
  const download=link('Download',url,{download:'The_Rise_Notebook.txt'});
  download.click();
  window.setTimeout(() => URL.revokeObjectURL(url),1000);
}

function showNotebook(id = state.last || chapterIds[0], keepSelectFocus = false) {
  const chapter = CHAPTERS.find(item => item.id === id) || CHAPTERS[0];
  const select = node('select',{id:'note-chapter'},CHAPTERS.map(item =>
    node('option',{value:item.id,selected:item.id===chapter.id},item.title)));
  const input = node('textarea',{id:'note-text','data-desk-skip':'',maxlength:4000,placeholder:'Write an observation and the evidence that supports it.'});
  const status = node('p',{class:'hint',role:'status'}, storageAvailable ?
    'Saved in this browser when you type.' : 'Browser storage is unavailable. Download notes before closing the page.');
  input.value = state.notes[chapter.id] || '';
  select.addEventListener('change',() => showNotebook(select.value,true));
  input.addEventListener('input',() => {
    state.notes[chapter.id] = input.value;
    status.textContent = save() ? 'Saved in this browser.' : 'Browser storage is unavailable. Download notes before closing the page.';
    download.disabled = !Object.values(state.notes).some(note=>note.trim());
  });
  const download = button('Download notebook');
  download.disabled = !Object.values(state.notes).some(note=>note.trim());
  download.addEventListener('click',downloadNotebook);
  open(drawer,'Notebook',node('div',{},node('p',{class:'hint'},'Notes stay in this browser. Leave out names, PINs and other personal information on shared devices.'),
    node('label',{class:'notebook-label',for:'note-chapter'},'Chapter'),select,
    node('label',{class:'notebook-label',for:'note-text'},chapter.reflection),input,
    node('div',{class:'tools'},status,download)));
  if (keepSelectFocus) select.focus();
}

function showObjects() {
  open(drawer,'Reconstructed objects',node('div',{class:'object-gallery'},OBJECTS.map(item=>propFigure(item.file,item.alt,item.name))));
}

const panels = {chapters:showChapters,archive:showArchive,notebook:showNotebook,glossary:showGlossary,objects:showObjects,lesson:showLesson};
document.addEventListener('click',event => {
  const c = event.target.closest('[data-panel],[data-photo],[data-person],[data-complete],[data-close-panel]');
  if (!c) return;
  if (c.hasAttribute('data-close-panel')) {
    const id=c.getAttribute('href').slice(1);
    const destination=document.getElementById(id);
    if (destination) returnFocus.set(drawer,destination);
    drawer.close();
  }
  else if (c.dataset.panel) panels[c.dataset.panel](c.dataset.notebook);
  else if (c.dataset.photo) showPhoto(c.dataset.photo,c.dataset.passage);
  else if (c.dataset.person) showPerson(c.dataset.person);
  else if (c.dataset.complete) {
    const id = c.dataset.complete;
    const exists = state.complete.includes(id);
    state.complete = exists ? state.complete.filter(chapter => chapter!==id) : [...state.complete,id];
    save();
    $('#announcement').textContent = exists ? 'Chapter marked incomplete.' : 'Chapter marked complete.';
  }
});

$('#hero-switch').addEventListener('click',event => {
  const showingArchive = $('#hero-archive').hidden;
  $('#hero-art').hidden = showingArchive;
  $('#hero-archive').hidden = !showingArchive;
  event.currentTarget.setAttribute('aria-pressed',String(showingArchive));
  $('#hero-credit').textContent = showingArchive ? 'Mulberry Street, circa 1900 · Detroit Publishing Co. · Library of Congress' : 'New York street at dawn · Reconstruction';
});

function recordLocation() {
  const id = location.hash.slice(1);
  if (chapterIds.includes(id)) { state.last = id; save(); }
}
window.addEventListener('hashchange',recordLocation);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    const visit = entries.find(entry => entry.isIntersecting);
    if (visit && state.last !== visit.target.id) { state.last = visit.target.id; save(); }
  },{rootMargin:'-23% 0px -64% 0px'});
  chapterIds.forEach(id => observer.observe(document.getElementById(id)));
}
recordLocation();
refresh();
