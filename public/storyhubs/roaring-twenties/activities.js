
/* The Lesson Press — The Roaring Twenties / Original interactive StoryHub
   GrantDesk student edition; shared PIN-based saving and Turn In. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const number = value => Number(value).toLocaleString('en-US');
  // The shared GrantDesk saver owns all answer persistence. Never read old,
  // unattributed browser drafts into another student's signed-in session.
  function recordedChoice(id, prompt, parent, restore) {
    const field=document.createElement('textarea');
    field.id=id; field.hidden=true; field.style.setProperty('display','none','important'); field.setAttribute('data-desk-generated','');
    field.setAttribute('data-q',prompt); parent.append(field);
    field.addEventListener('input',()=>restore(field.value));
    return value=>{if(field.value!==value){field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));}};
  }
  let soundOn = false, audioContext;
  const sound = () => {
    if (!soundOn) return;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(659.25, audioContext.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioContext.currentTime + .08);
      gain.gain.setValueAtTime(.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.024, audioContext.currentTime + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + .135);
      osc.connect(gain); gain.connect(audioContext.destination);
      osc.start(); osc.stop(audioContext.currentTime + .15);
    } catch (_) { soundOn = false; $('#sound-toggle').textContent = 'SOUND OFF'; }
  };
  $('#sound-toggle').addEventListener('click', () => {
    soundOn = !soundOn; $('#sound-toggle').textContent = soundOn ? 'SOUND ON' : 'SOUND OFF';
    $('#sound-toggle').setAttribute('aria-pressed', String(soundOn)); sound();
  });
  // Graceful offline/blocked-network treatment for externally hosted archival images.
  function preparePhoto(image) {
    if (!image) return;
    const replaceImage = () => {
      if (!image.isConnected) return;
      const fallback = document.createElement('div');
      fallback.className = 'photo-unavailable';
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', image.alt || 'Archival image unavailable offline');
      const symbol = document.createElement('span'); symbol.textContent = '✥';
      const caption = document.createElement('small');
      caption.textContent = 'ARCHIVAL PHOTOGRAPH · TEMPORARILY UNAVAILABLE';
      fallback.append(symbol, caption); image.replaceWith(fallback);
    };
    image.addEventListener('error', replaceImage, {once: true});
    if (image.complete && image.naturalWidth === 0) replaceImage();
  }
  $$('img').forEach(preparePhoto);
  const teacher = $('#teacher-panel');
  const teacherToggle = $('#teacher-toggle');
  const teacherClose = $('#teacher-close');
  function setTeacherMode(on) {
    const returnFocus = !on && teacher.contains(document.activeElement);
    document.body.classList.toggle('teacher-mode', on);
    teacherToggle.setAttribute('aria-pressed', String(on));
    teacherToggle.textContent = on ? 'TEACHER MODE ON' : 'TEACHER NOTES';
    teacher.hidden = !on;
    if (on) teacherClose.focus();
    else if (returnFocus) teacherToggle.focus();
  }
  teacherToggle.addEventListener('click', () => setTeacherMode(teacher.hidden));
  teacherClose.addEventListener('click', () => setTeacherMode(false));
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !teacher.hidden) setTeacherMode(false); });

  // Timeline dates were verified against National Archives, LOC, Minnesota Law Library and NMAAHC.
  const timeline = [
    { year:'1919', label:'A country in alarm', body:'Postwar strikes, anti-radical fears, and federal raids mark the First Red Scare. The Eighteenth Amendment is ratified.' },
    { year:'1920', label:'A vote—and a ban', body:'The Nineteenth Amendment is ratified in August. National Prohibition takes effect in January. The UNIA marches through Harlem, where Black political and cultural life is building.' },
    { year:'1921', label:'New quotas. New stages.', body:'Congress passes a temporary immigration quota law. Black-authored musical Shuffle Along opens in New York, widening opportunities for African American theater.' },
    { year:'1924', label:'The door narrows', body:'The Johnson–Reed Immigration Act sharply restricts entry through national-origins quotas and exclusion provisions. The Indian Citizenship Act expands federal citizenship, but not automatic ballot access everywhere.' },
    { year:'1925', label:'A trial; a cultural manifesto', body:'The Scopes Trial dominates newspapers. Alain Locke edits The New Negro, an influential anthology that helps define the Harlem Renaissance.' },
    { year:'1927', label:'Contradiction in public view', body:'Sacco and Vanzetti are executed after disputed trials and appeals. Duke Ellington begins his celebrated Cotton Club engagement in Harlem.' },
    { year:'1929', label:'The boom breaks', body:'The stock market crash signals a profound economic crisis. The Depression reshapes the cultural and social conditions of the 1930s.' },
    { year:'1933', label:'A national reversal', body:'The Twenty-first Amendment repeals national Prohibition on December 5, ending an ambitious constitutional experiment.' }
  ];
  const timelineButtons = $('#timeline-buttons');
  timeline.forEach((item, index) => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = item.year;
    button.setAttribute('aria-pressed', String(index === 1));
    button.addEventListener('click', () => renderTimeline(index)); timelineButtons.append(button);
  });
  function renderTimeline(index) {
    const item = timeline[index];
    $$('#timeline-buttons button').forEach((button, i) => { button.classList.toggle('active', i === index); button.setAttribute('aria-pressed', String(i === index)); });
    $('#timeline-detail').innerHTML = `<div class="timeline-big">${item.year}</div><div><h4>${item.label}</h4><p>${item.body}</p></div>`;
    sound();
  }
  renderTimeline(1);

  const statements = [
    { q:'The Nineteenth Amendment prevented states from denying the vote on account of sex.', a:'change', e:'Change: the amendment was a constitutional victory in 1920, built through decades of political activism.' },
    { q:'Poll taxes and literacy tests kept many Black women from voting in the South.', a:'limit', e:'Limit: discriminatory rules continued after 1920; national protection did not automatically ensure access.' },
    { q:'Young women in cities increasingly challenged older conventions about dress and leisure.', a:'change', e:'Change: the flapper became a visible sign of shifting norms—but did not represent all women.' },
    { q:'Every woman shared equally in the new fashions and political freedoms.', a:'limit', e:'Limit: class, race, geography, and citizenship shaped who could exercise these freedoms.' }
  ];
  let completedStatements = {};
  const statementContainer = $('#women-questions');
  statements.forEach((item, idx) => {
    const row = document.createElement('div'); row.className = 'statement-row';
    row.innerHTML = `<p>${idx + 1}. ${item.q}</p><div class="statement-actions"><button type="button" data-answer="change" aria-pressed="false">CHANGE</button><button type="button" data-answer="limit" aria-pressed="false">LIMIT</button></div><p class="statement-explanation" hidden></p>`;
    const options=$$('.statement-actions button',row);
    const renderChoice = chosen => {
      const button=options.find(b=>b.dataset.answer===chosen);
      if(button) completedStatements[idx]=chosen===item.a; else delete completedStatements[idx];
      $$('.statement-actions button', row).forEach(b => { b.classList.toggle('selected', b === button); b.setAttribute('aria-pressed', String(b === button)); });
      const explanation = $('.statement-explanation', row);
      explanation.textContent = (chosen === item.a ? '✓ Correct. ' : 'Reconsider. ') + item.e;
      explanation.hidden = !button;
      const correctCount = Object.values(completedStatements).filter(Boolean).length;
      $('#women-feedback').textContent = `${correctCount} of ${statements.length} interpretations correct. ${Object.keys(completedStatements).length === 4 ? 'Review the explanations above.' : 'Continue the investigation.'}`;
      $('#women-feedback').classList.toggle('success', correctCount === statements.length);
    };
    const record=recordedChoice('women-choice-'+(idx+1),'Change or limit? '+item.q,row,renderChoice);
    options.forEach(button=>button.addEventListener('click',()=>{record(button.dataset.answer);sound();}));
    statementContainer.append(row);
  });

  // Quota exercise is explicitly hypothetical. It does NOT purport to calculate true annual visas.
  const pop1890 = $('#pop-1890'), pop1910 = $('#pop-1910');
  function updateQuota() {
    const oldPop = +pop1890.value, newerPop = +pop1910.value;
    const oldQuota = Math.round(newerPop * .03), newQuota = Math.round(oldPop * .02);
    $('#pop1890-display').textContent = number(oldPop); $('#pop1910-display').textContent = number(newerPop);
    $('#quota-1921').textContent = number(oldQuota); $('#quota-1924').textContent = number(newQuota);
    const maxQuota = Math.max(oldQuota, newQuota, 1);
    $('#bar-1921').style.width = `${Math.round(oldQuota / maxQuota * 100)}%`;
    $('#bar-1924').style.width = `${Math.round(newQuota / maxQuota * 100)}%`;
    const decrease = Math.round((1 - newQuota / oldQuota) * 100);
    $('#quota-insight').textContent = oldQuota === newQuota ? 'Both formulas give the same example quota. How did changing both the percentage and the census year cancel out here?' : decrease >= 0 ? `For this hypothetical population, the example quota falls by ${decrease}% under the 1924 formula. Which groups would be disadvantaged if their communities had grown rapidly after 1890?` : `For this unusual hypothetical pattern, the example quota rises by ${Math.abs(decrease)}%. The effect of a census baseline depends on actual population change.`;
  }
  [pop1890,pop1910].forEach(el => el.addEventListener('input', updateQuota)); updateQuota();

  const caseFiles = {
    evidence:{title:'What was presented to the jury?',body:'In 1921, Sacco and Vanzetti were convicted of murder during an armed robbery. The case involved witness accounts, firearms and ballistics questions, and disputed interpretations of the defendants\' conduct.',points:['A criminal verdict is a historical fact; it does not settle every later historical debate.','Witness identifications and some scientific testimony were contested.','Their lawyers pursued repeated appeals; none reversed the convictions.']},
    prejudice:{title:'What might have influenced the judgment?',body:'Both men were Italian immigrants and anarchists during an era of strong anti-immigrant and anti-radical feeling. Their political beliefs entered court proceedings, prompting concern that prejudice affected the process.',points:['Unpopular political opinions are not evidence of a murder.','A fair assessment asks about the quality of each piece of case evidence.','Concern over bias does not, by itself, prove guilt or innocence.']},
    legacy:{title:'Why did the case become international?',body:'Protests spread across the United States and abroad before their execution in 1927. The case became a symbol in debates about civil liberties, nativism, and whether legal procedure can protect unpopular defendants.',points:['They were executed in August 1927.','Many contemporaries criticized the fairness of the proceedings.','The strength and meaning of individual pieces of evidence remain debated.']}
  };
  function renderCase(name) {
    const file = caseFiles[name];
    $$('.case-tab').forEach(tab => { const active = tab.dataset.case === name; tab.classList.toggle('is-active',active); tab.setAttribute('aria-selected',String(active)); tab.tabIndex = active ? 0 : -1; });
    const active = $(`.case-tab[data-case="${name}"]`);
    $('#case-content').setAttribute('aria-labelledby', active.id);
    $('#case-content').innerHTML = `<h4>${file.title}</h4><p>${file.body}</p><ul>${file.points.map(point => `<li>${point}</li>`).join('')}</ul>`;
    sound();
  }
  $$('.case-tab').forEach(tab => tab.addEventListener('click', () => renderCase(tab.dataset.case))); renderCase('evidence');
  $$('.case-tab').forEach((tab, idx, tabs) => tab.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (idx + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    renderCase(tabs[next].dataset.case); tabs[next].focus();
  }));

  const policies = {
    intent:{stamp:'THE INTENTION',title:'The temperance goal',body:'Reformers associated heavy drinking and saloons with family hardship, poverty, violence, and injury. Advocates believed a national prohibition could reduce these harms.',prompt:'Good historical analysis begins by taking the policy goal seriously.'},
    market:{stamp:'THE UNEXPECTED RESPONSE',title:'Demand finds a supplier',body:'Consumers who still wanted alcohol created opportunities for illegal distillers, smugglers, and speakeasies. The illegal trade generated new profits for criminal organizations.',prompt:'A ban changes incentives; it does not automatically erase a market.'},
    cost:{stamp:'THE COMPLICATION',title:'Enforcement and corruption',body:'Local and federal authorities faced evasion, bribery, dangerous unregulated drinks, and uneven enforcement. Historians also study evidence of reduced drinking and other effects; Prohibition had more than one consequence.',prompt:'Avoid the easy story that Prohibition had no effects at all.'},
    repeal:{stamp:'THE OUTCOME / 1933',title:'The nation reverses course',body:'The Twenty-first Amendment repealed the Eighteenth Amendment in 1933. States continued regulating alcohol. Repeal revealed the political limits of enforcing a widely contested constitutional ban.',prompt:'Repeal was a policy change—not proof that alcohol caused no social harms.'}
  };
  function renderPolicy(key) {
    const p=policies[key]; $$('.policy-buttons button').forEach(button => { button.classList.toggle('active',button.dataset.policy===key); button.setAttribute('aria-pressed', String(button.dataset.policy===key)); });
    $('#policy-display').innerHTML = `<span>${p.stamp}</span><h4>${p.title}</h4><p>${p.body}</p><small>${p.prompt}</small>`; sound();
  }
  $$('.policy-buttons button').forEach(button => button.addEventListener('click',()=>renderPolicy(button.dataset.policy))); renderPolicy('intent');

  $$('.choice-stack').forEach(stack => {
    const answer = $('.check-response', stack.parentElement);
    const options=$$('button',stack);
    const renderChoice = value => {
      const button=options.find(b=>b.textContent.trim()===value);
      const correct=button && button.dataset.right==='true';
      $$('button',stack).forEach(b=> { b.classList.remove('chosen','correct','incorrect'); b.setAttribute('aria-pressed',String(b===button)); });
      if(button) button.classList.add('chosen',correct?'correct':'incorrect');
      answer.textContent=!button ? '' : correct ? '✓ Supported by the evidence. Keep this distinction in mind for your final case.' : 'Not quite. Return to the section and check what the source actually establishes.';
    };
    const record=recordedChoice('source-check-'+stack.dataset.check,$('h3',stack.parentElement).textContent.trim(),stack.parentElement,renderChoice);
    options.forEach(button=>button.addEventListener('click',()=>{record(button.textContent.trim());sound();}));
  });

  const routes={
    'new-york':{title:'New York / Harlem',body:'Networks of churches, newspapers, businesses, clubs, and artists helped Harlem become a visible center of Black cultural and political expression. This was one destination in a much broader movement.'},
    'chicago':{title:'Chicago / South Side',body:'Black migrants expanded Chicago neighborhoods, newspapers, businesses, and a distinctive music scene. Musicians including Louis Armstrong helped reshape jazz there.'},
    'detroit':{title:'Detroit / An industrial destination',body:'Automobile manufacturing attracted workers, including migrants from the South. Black Detroiters built communities, churches, and civic institutions while confronting housing and employment discrimination.'}
  };
  function renderRoute(key){
    $$('.route-buttons button').forEach(button=>{button.classList.toggle('active',button.dataset.route===key);button.setAttribute('aria-pressed',String(button.dataset.route===key));});
    $$('.destination').forEach(node=>node.classList.toggle('active',node.dataset.destination===key));
    $('#route-detail').innerHTML=`<h4>${routes[key].title}</h4><p>${routes[key].body}</p>`;sound();
  }
  $$('.route-buttons button').forEach(button=>button.addEventListener('click',()=>renderRoute(button.dataset.route)));renderRoute('new-york');

  const artists={
    hughes:{category:'POET & PLAYWRIGHT',name:'Langston Hughes',years:'POEM “I, TOO,” 1920s',image:'/.netlify/functions/roaring-twenties-photo?id=hughes',alt:'Langston Hughes in a formal portrait from around 1925',body:'Hughes made ordinary Black life and the rhythms of blues and jazz central subjects of American literature. His poems insisted that African Americans did not need to ask permission to belong to the nation.',question:'How can a poem challenge a country’s definition of citizenship?',link:'https://commons.wikimedia.org/wiki/File:Langston_Hughes_(1901-1967)_portrait.jpg',linkText:'PORTRAIT / SCHOMBURG CENTER · C. 1925'},
    hurston:{category:'NOVELIST & FOLKLORIST',name:'Zora Neale Hurston',years:'1891–1960 · WRITING & FOLKLORE',image:'/.netlify/functions/roaring-twenties-photo?id=hurston',alt:'Zora Neale Hurston smiles while wearing a wide-brimmed hat, around 1930',body:'Hurston documented Black storytelling, language, and Southern folklore. Her best-known novel, Their Eyes Were Watching God, appeared in 1937—after the decade, but deeply connected to the Renaissance era.',question:'Why might preserving everyday speech count as cultural power?',link:'https://commons.wikimedia.org/wiki/File:Zora_Neale_Hurston_ca_1930.jpg',linkText:'PORTRAIT / FLORIDA MEMORY · C. 1930'},
    ellington:{category:'COMPOSER & BANDLEADER',name:'Duke Ellington',years:'1899–1974 · COTTON CLUB ENGAGEMENT BEGAN 1927',image:null,art:'♪',body:'Ellington transformed jazz through orchestration, improvisation, and distinctive arrangements. Beginning his Cotton Club engagement in 1927 gave his orchestra national visibility, even as the club’s racial policies exposed the era’s contradictions.',question:'What does it mean when a segregated venue profits from Black artistry?',link:'https://www.loc.gov/classroom-materials/harlem-renaissance/',linkText:'LIBRARY OF CONGRESS / HARLEM RENAISSANCE'},
    douglas:{category:'VISUAL ARTIST',name:'Aaron Douglas',years:'1899–1979 · MODERNIST VISUAL LANGUAGE',image:null,art:'◈',body:'Douglas used layered silhouettes, geometric forms, and African American historical themes to create a visual language of dignity, collective struggle, and possibility. He is often associated with the Renaissance’s visual identity.',question:'How can an artist tell a history that a textbook ignores?',link:'https://www.nga.gov/educational-resources/uncovering-america/harlem-renaissance',linkText:'NATIONAL GALLERY OF ART / ART & IDENTITY'}
  };
  function renderArtist(key){
    $$('.artist-tab').forEach(tab=>{const active=tab.dataset.artist===key;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
    const a=artists[key];
    const visual=a.image?`<img src="${a.image}" alt="${a.alt}" loading="lazy">`:`<div class="graphic-placeholder" aria-label="Decorative Art Deco symbol; no historical photo reproduced">${a.art}<small>ORIGINAL TYPE STUDY</small></div>`;
    $('#artist-feature').innerHTML=`<div class="artist-visual">${visual}</div><div class="artist-details"><span class="artist-category">${a.category}</span><h4>${a.name}</h4><div class="artist-years">${a.years}</div><p>${a.body}</p><p class="artist-question">${a.question}</p><a target="_blank" rel="noopener" href="${a.link}">${a.linkText} ↗</a></div>`;
    $$('#artist-feature img').forEach(preparePhoto);
    sound();
  }
  $$('.artist-tab').forEach(tab=>tab.addEventListener('click',()=>renderArtist(tab.dataset.artist)));renderArtist('hughes');
  $$('.artist-tab').forEach((tab, idx, tabs)=>tab.addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(idx+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
    renderArtist(tabs[next].dataset.artist);tabs[next].focus();
  }));

  // Expanded cultural index restores the original teacher lesson's creator roster.
  // "Later legacy" is intentionally marked to correct a common Jazz Age anachronism.
  const roster = [
    {key:'johnson',name:'William H. Johnson',discipline:'visual',date:'1920s training / later mature work',later:false,subtitle:'PAINTER · AFRICAN AMERICAN EVERYDAY LIFE',body:'Johnson studied and developed his practice during the 1920s. His recognizable bold paintings of Black daily life emerged especially in later decades. His career connects the Jazz Age to a longer tradition of modern Black art.',question:'Why would an artist choose ordinary families and communities as the subjects of major art?',source:'https://www.nga.gov/educational-resources/uncovering-america/harlem-renaissance'},
    {key:'hayden',name:'Palmer Hayden',discipline:'visual',date:'Active in the 1920s and beyond',later:false,subtitle:'PAINTER · MEMORY & WORKING LIFE',body:'Hayden became known for paintings that drew on African American history, folktales, and everyday experience. His work belongs to the broad cultural world that grew alongside the Harlem Renaissance.',question:'How does a painting of everyday work push back against stereotypes?',source:'https://www.nga.gov/educational-resources/uncovering-america/harlem-renaissance'},
    {key:'motley',name:'Archibald Motley Jr.',discipline:'visual',date:'1920s · Chicago, not Harlem',later:false,subtitle:'PAINTER · CITY NIGHTS & COLOR',body:'Motley captured the vitality and tensions of Black urban life through expressive portraits and nightlife scenes. He worked primarily in Chicago—a reminder that the Harlem Renaissance connected to wider Black arts movements, not just one neighborhood.',question:'What do we miss if we place every Black modernist artist physically in Harlem?',source:'https://www.nga.gov/educational-resources/uncovering-america/harlem-renaissance'},
    {key:'mckay',name:'Claude McKay',discipline:'literature',date:'Harlem Shadows (1922) · Home to Harlem (1928)',later:false,subtitle:'POET & NOVELIST · POLITICAL VOICE',body:'Born in Jamaica, McKay brought an international perspective to writing about race and freedom. His poetry and fiction challenged white supremacy, celebrated Black life, and debated what liberation could mean.',question:'Why would an immigrant writer become an influential voice in African American cultural politics?',source:'https://www.loc.gov/classroom-materials/harlem-renaissance/'},
    {key:'smith',name:'Bessie Smith',discipline:'music',date:'Major blues recordings in the 1920s',later:false,subtitle:'SINGER · THE EMPRESS OF THE BLUES',body:'Smith became one of the most commercially successful blues singers of the 1920s. Her recordings and performances projected Black women’s emotional authority at a time of racial and gender inequality.',question:'What can a popular song reveal about love, labor, independence, and the audience buying records?',source:'https://nmaahc.si.edu/explore/stories/new-african-american-identity-harlem-renaissance'},
    {key:'rainey',name:'Ma Rainey',discipline:'music',date:'Recording career began in the 1920s',later:false,subtitle:'SINGER · THE MOTHER OF THE BLUES',body:'Rainey built on a long live-performance career to record influential blues in the 1920s. Her expressive performances helped move Black musical traditions into national commercial culture.',question:'How can commercialization spread a culture while also creating new inequalities?',source:'https://nmaahc.si.edu/explore/stories/new-african-american-identity-harlem-renaissance'},
    {key:'calloway',name:'Cab Calloway',discipline:'music',date:'Breakthrough in the 1930s',later:true,subtitle:'BANDLEADER · SWING-ERA CONNECTION',body:'Calloway became a major Cotton Club performer in the early 1930s. He followed the paths opened by earlier Harlem musicians, but his most famous nightclub success belongs to the next decade.',question:'Why might a musician be closely associated with Harlem but reach fame after the Roaring Twenties ended?',source:'https://www.loc.gov/classroom-materials/harlem-renaissance/'},
    {key:'basie',name:'Count Basie',discipline:'music',date:'Big-band fame emerged in the 1930s',later:true,subtitle:'PIANIST & BANDLEADER · SWING ERA',body:'Basie worked as a musician during the 1920s, but his nationally celebrated swing orchestra belongs especially to the 1930s. The story of jazz does not stop when the stock market crashes.',question:'How do cultural movements continue to grow after a period label ends?',source:'https://www.loc.gov/classroom-materials/harlem-renaissance/'},
    {key:'gillespie',name:'Dizzy Gillespie',discipline:'music',date:'Bebop innovations of the 1940s',later:true,subtitle:'TRUMPETER · BEBOP, NOT ROARING TWENTIES',body:'Gillespie was born in 1917; he did not pioneer bebop as a child of the 1920s. His groundbreaking bebop career developed in the 1940s. That musical revolution grew from earlier jazz traditions but belongs to a later moment.',question:'How can a historian distinguish influence across generations from being a central figure in the original decade?',source:'https://www.loc.gov/classroom-materials/harlem-renaissance/'}
  ];
  let rosterFilter='all', activeRoster='mckay';
  const renderRoster = () => {
    const group=roster.filter(person => rosterFilter==='all'||person.discipline===rosterFilter||(rosterFilter==='later'&&person.later));
    if(!group.some(person=>person.key===activeRoster)) activeRoster=group[0].key;
    $$('#roster-filters button').forEach(button=>{const isSelected=button.dataset.roster===rosterFilter;button.classList.toggle('active',isSelected);button.setAttribute('aria-pressed',String(isSelected));});
    const grid=$('#roster-grid');grid.replaceChildren();
    group.forEach((person,index)=>{
      const button=document.createElement('button');button.type='button';button.dataset.person=person.key;button.className='roster-card'+(person.key===activeRoster?' active':'');button.setAttribute('aria-pressed',String(person.key===activeRoster));
      const number=document.createElement('span');number.className='roster-index';number.textContent=String(index+1).padStart(2,'0')+' / '+person.discipline.toUpperCase();
      const name=document.createElement('strong');name.textContent=person.name;
      const era=document.createElement('small');era.textContent=person.later?'LATER LEGACY · '+person.date:person.date;
      button.append(number,name,era);
      button.addEventListener('click',()=>{activeRoster=person.key;renderRoster();sound();});grid.append(button);
    });
    const person=roster.find(x=>x.key===activeRoster),panel=$('#roster-detail');panel.replaceChildren();
    const meta=document.createElement('div');meta.className='roster-detail-head';const span=document.createElement('span');span.textContent=person.subtitle;const name=document.createElement('h4');name.textContent=person.name;meta.append(span,name);
    const content=document.createElement('div');const p=document.createElement('p');p.textContent=person.body;const q=document.createElement('p');q.className='roster-question';q.textContent='DISCUSS / '+person.question;const link=document.createElement('a');link.href=person.source;link.rel='noopener';link.target='_blank';link.textContent='EXPLORE INSTITUTIONAL CONTEXT ↗';content.append(p,q,link);panel.append(meta,content);
  };
  $$('#roster-filters button').forEach(button=>button.addEventListener('click',()=>{rosterFilter=button.dataset.roster;renderRoster();sound();}));
  renderRoster();

  const evidence=[
    {id:'vote',chapter:'WOMEN / 1920',text:'The 19th Amendment prohibited sex-based voting restrictions; racial barriers persisted.'},
    {id:'scopes',chapter:'SCOPES / 1925',text:'The Butler Act restricted teaching evolution; the Supreme Court later reversed Scopes’s conviction on a technicality.'},
    {id:'quotas',chapter:'IMMIGRATION / 1924',text:'The immigration law used restrictive national-origins quotas and Asian exclusion.'},
    {id:'sacco',chapter:'RED SCARE / 1927',text:'Sacco and Vanzetti’s convictions and executions provoked international debate over prejudice and justice.'},
    {id:'alcohol',chapter:'PROHIBITION / 1920–33',text:'A national ban aimed to reduce alcohol harms yet also fostered illegal markets.'},
    {id:'harlem',chapter:'HARLEM / 1920s',text:'Black writers, musicians, and artists built new cultural power while facing continuing segregation.'}
  ];
  const picked=new Set();
  const recordEvidence=recordedChoice('selected-evidence','Which historical evidence cards did you select?',$('#evidence-picker').parentElement,value=>{
    const lines=value.split('\n');
    picked.clear();
    evidence.forEach(e=>{if(lines.includes(e.chapter+': '+e.text))picked.add(e.id);});
    $$('#evidence-picker button').forEach(btn=>btn.setAttribute('aria-pressed',String(picked.has(btn.dataset.evidence))));
    updateVerdict();
  });
  function saveEvidence(){recordEvidence(evidence.filter(e=>picked.has(e.id)).map(e=>e.chapter+': '+e.text).join('\n'));}
  evidence.forEach(e=>{
    const button=document.createElement('button');button.type='button';button.dataset.evidence=e.id;button.setAttribute('aria-pressed','false');
    const span=document.createElement('span');span.textContent=e.chapter;const strong=document.createElement('strong');strong.textContent=e.text;button.append(span,strong);
    button.addEventListener('click',()=>{if(picked.has(e.id))picked.delete(e.id);else picked.add(e.id);button.setAttribute('aria-pressed',String(picked.has(e.id)));saveEvidence();updateVerdict();sound();});
    $('#evidence-picker').append(button);
  });
  const thesisText={
    liberation:'The 1920s were mainly an era of expanding freedom.',
    restriction:'The 1920s were mainly an era of restriction and exclusion.',
    contradiction:'The 1920s were deeply contradictory: freedom expanded for some while others faced new limits.'
  };
  function getThesis(){return $('input[name="thesis"]:checked')?.value || 'contradiction';}
  function updateVerdict(){
    const items=evidence.filter(e=>picked.has(e.id));
    const summary=$('#argument-summary');summary.replaceChildren();
    const p=document.createElement('p');const b=document.createElement('b');b.textContent='Claim: ';p.append(b,document.createTextNode(thesisText[getThesis()]));summary.append(p);
    if(items.length){const label=document.createElement('b');label.textContent='Evidence selected:';summary.append(label);const ul=document.createElement('ul');items.forEach(e=>{const li=document.createElement('li');li.textContent=e.text;ul.append(li);});summary.append(ul);}
    else{const q=document.createElement('p');q.textContent='Select two or more evidence cards from different chapters.';summary.append(q);}
    $('#verdict-feedback').textContent=items.length<2?`You have selected ${items.length} of the minimum 2 evidence cards.`:`${items.length} evidence cards selected. Write how they support your interpretation.`;
    $('#verdict-feedback').classList.toggle('success',items.length>=2);
  }
  $$('input[name="thesis"]').forEach(el=>el.addEventListener('change',updateVerdict));updateVerdict();
  const poem=$('#poem-response'),response=$('#verdict-response');
  // The shared saver restores both textareas and thesis radios by stable ID.
  function getResponseText(){
    const items=evidence.filter(e=>picked.has(e.id));
    return `THE ROARING TWENTIES: A NATION DIVIDED\nThe Lesson Press | Student case file\n\nESSENTIAL QUESTION\nWho really got to be free in the Roaring Twenties?\n\nMY INTERPRETATION\n${thesisText[getThesis()]}\n\nMY SELECTED EVIDENCE\n${items.length?items.map((e,i)=>`${i+1}. ${e.chapter}: ${e.text}`).join('\n'):'(No evidence selected)'}\n\nMY ARGUMENT\n${response.value.trim()||'(Not written yet)'}\n\nLANGSTON HUGHES / I, TOO REFLECTION\n${poem.value.trim()||'(Not written yet)'}\n\nThis download is a backup, not a Turn In receipt.\n`;
  }
  $('#download-response').addEventListener('click',()=>{
    if(picked.size<2){$('#verdict-feedback').textContent='Select at least two evidence cards before downloading.';$('#verdict-feedback').classList.remove('success');return;}
    if(response.value.trim().length<30){$('#verdict-feedback').textContent='Write at least a few sentences (30 characters) before downloading.';$('#verdict-feedback').classList.remove('success');response.focus();return;}
    const blob=new Blob([getResponseText()],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='roaring-twenties-historical-argument.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    $('#verdict-feedback').textContent='Your argument has been prepared as a .txt download.';$('#verdict-feedback').classList.add('success');sound();
  });
  $('#print-response').addEventListener('click',()=>window.print());
  $('#reset-response').addEventListener('click',()=>{
    if(!window.confirm('Clear your final argument and evidence selection?'))return;
    response.value='';response.dispatchEvent(new Event('input',{bubbles:true}));picked.clear();saveEvidence();
    $$('#evidence-picker button').forEach(btn=>btn.setAttribute('aria-pressed','false'));
    const defaultThesis=$('input[value="contradiction"]');defaultThesis.checked=true;defaultThesis.dispatchEvent(new Event('change',{bubbles:true}));updateVerdict();response.focus();sound();
  });
  // Reading progress is calculated solely from document scroll position and viewed sections.
  const sections=$$('.scene[data-count]');const seen=new Set();
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      entries.filter(entry=>entry.isIntersecting).forEach(entry=>{const n=+entry.target.dataset.count;if(n>0)seen.add(n);});
      $('#progress-count').textContent=`${seen.size} / 6`;
      $('#chapter-progress').style.width=`${(seen.size/6)*100}%`;
      const current=entries.filter(entry=>entry.isIntersecting).at(-1);
      if(current){$$('#chapter-nav a').forEach(a=>a.classList.toggle('active',a.dataset.chapter===current.target.id));}
    },{rootMargin:'-18% 0px -65% 0px',threshold:0});sections.forEach(s=>observer.observe(s));
  }
  const setScroll=()=>{const max=document.documentElement.scrollHeight-window.innerHeight;$('#scroll-progress').style.width=`${max>0?window.scrollY/max*100:0}%`;};
  window.addEventListener('scroll',setScroll,{passive:true});window.addEventListener('resize',setScroll);setScroll();
})();

