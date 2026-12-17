'use strict';
/* THE REDEEM TEAM — an original LessonPress StoryHub. No external JS dependencies. */
(() => {
  const $ = (id) => document.getElementById(id);
  const all = (selector, root=document) => [...root.querySelectorAll(selector)];
  const data = {
    compare: {
      1992:{type:'THE EXPECTATION',year:'1992',name:'THE DREAM TEAM',body:'Michael Jordan, Magic Johnson, Larry Bird and their teammates made NBA superstars the new face of Olympic basketball.',medal:'GOLD MEDAL',record:'8',losses:'0',note:'No opponent finished within 30 points of the Dream Team.'},
      2004:{type:'THE RESULT',year:'2004',name:'THE ATHENS TEAM',body:'Allen Iverson, Tim Duncan and a 19 year old LeBron James were on the roster, and the Americans still lost three games.',medal:'BRONZE MEDAL',record:'5',losses:'3',note:'Before Athens, U.S. teams with NBA players had won all 24 of their Olympic games.'}
    },
    players:[
      {n:10,name:'KOBE\nBRYANT',role:'THE STANDARD SETTER',summary:'He won the NBA scoring title in 2006 and 2007. On this team, his biggest contribution came on defense.',skill:'Defensive intensity',fact:'At the 2007 FIBA Americas event, Bryant volunteered to guard Brazil’s Leandro Barbosa, the tournament’s leading scorer. Barbosa was held to four points in that game.',short:'KOBE'},
      {n:6,name:'LEBRON\nJAMES',role:'THE CONNECTOR',summary:'He could score, rebound, defend and set up teammates, and he was 23 years old in Beijing.',skill:'All-around play',fact:'James was one of four players back from the 2004 bronze medal team, along with Wade, Anthony and Boozer.',short:'LEBRON'},
      {n:9,name:'DWYANE\nWADE',role:'THE SIXTH MAN',summary:'Explosive off the bench, he became the team’s leading scorer in Beijing.',skill:'Bench scoring',fact:'Wade averaged 16.0 points per game and scored a game-high 27 in the gold medal final against Spain, even though he did not start.',short:'WADE'},
      {n:15,name:'CARMELO\nANTHONY',role:'THE SCORING THREAT',summary:'He could score inside and outside and took advantage of smaller defenders.',skill:'Versatile scoring',fact:'Like James and Wade, Anthony was returning after playing on the disappointing 2004 team.',short:'MELO'},
      {n:13,name:'CHRIS\nPAUL',role:'THE TEMPO KEEPER',summary:'The point guard pushed the pace and pressured opposing ball handlers.',skill:'Playmaking',fact:'Paul was part of the 2006 team that lost to Greece, so Beijing was his second chance at a major international title.',short:'PAUL'},
      {n:5,name:'JASON\nKIDD',role:'THE VETERAN',summary:'At 35, he was the oldest player on the team and its starting point guard.',skill:'Leadership',fact:'Kidd had won gold at the 2000 Sydney Olympics. He was the only 2008 roster member who already had an Olympic gold medal.',short:'KIDD'},
      {n:11,name:'DWIGHT\nHOWARD',role:'THE PAINT ANCHOR',summary:'At 22, he gave the team size, rebounding and shot blocking near the rim.',skill:'Interior presence',fact:'Howard was the youngest member of the 2008 roster and was a starting center for the Olympic team.',short:'HOWARD'},
      {n:12,name:'CHRIS\nBOSH',role:'THE MOBILE BIG',summary:'He was quick enough to guard skilled international big men away from the basket.',skill:'Frontcourt versatility',fact:'Bosh had been on the 2006 national team and joined the Beijing group with experience against international opponents.',short:'BOSH'},
      {n:7,name:'DERON\nWILLIAMS',role:'THE OTHER FLOOR GENERAL',summary:'He gave the team a third point guard behind Kidd and Paul.',skill:'Guard depth',fact:'Williams helped the U.S. win the 2007 FIBA Americas Championship before earning an Olympic roster spot.',short:'D-WILL'},
      {n:8,name:'MICHAEL\nREDD',role:'THE OUTSIDE SHOT',summary:'He was a shooting specialist on a roster built mostly around players who attacked the basket.',skill:'Three-point shooting',fact:'Redd was one of the roster’s proven perimeter shooters and gave Krzyzewski a player who could spread the floor.',short:'REDD'},
      {n:14,name:'TAYSHAUN\nPRINCE',role:'THE WING DEFENDER',summary:'His long arms and defense balanced a roster full of scorers.',skill:'Versatile defense',fact:'Prince had helped Team USA qualify through the 2007 FIBA Americas Championship.',short:'PRINCE'},
      {n:4,name:'CARLOS\nBOOZER',role:'THE PHYSICAL PRESENCE',summary:'He gave the team rebounding and strength near the basket.',skill:'Physical depth',fact:'Boozer was another returning player from the 2004 Olympic team, bringing direct knowledge of the earlier disappointment.',short:'BOOZER'}
    ],
    games:[
      {opp:'CHINA',usa:101,them:70,stage:'GROUP PLAY · AUG 10',note:'China had Yao Ming and a home crowd in Beijing. The U.S. set the pace and won its opener by 31.'},
      {opp:'ANGOLA',usa:97,them:76,stage:'GROUP PLAY · AUG 12',note:'The 21 point win over Angola was the closest U.S. game before the final.'},
      {opp:'GREECE',usa:92,them:69,stage:'GROUP PLAY · AUG 14',note:'Greece had knocked the U.S. out of the 2006 World Championship. This time the Americans won by 23.'},
      {opp:'SPAIN',usa:119,them:82,stage:'GROUP PLAY · AUG 16',note:'The U.S. beat the reigning world champions by 37. The two teams would meet again in the final eight days later.'},
      {opp:'GERMANY',usa:106,them:57,stage:'GROUP PLAY · AUG 18',note:'A 49 point win over Dirk Nowitzki’s Germany closes the group stage. Dwight Howard scores 22 points.'},
      {opp:'AUSTRALIA',usa:116,them:85,stage:'QUARTERFINAL · AUG 20',note:'In the first knockout game, a 31 point win over Australia sends Team USA to the semifinals.'},
      {opp:'ARGENTINA',usa:101,them:81,stage:'SEMIFINAL · AUG 22',note:'Argentina had eliminated the U.S. in the 2004 semifinal. This time Team USA advances by 20.'},
      {opp:'SPAIN',usa:118,them:107,stage:'GOLD MEDAL GAME · AUG 24',note:'Spain, beaten by 37 eight days earlier, stays close into the last three minutes before Team USA wins gold.'}
    ],
    moments:[
      {usa:0,esp:0,label:'TIPOFF / AUGUST 24',body:'The gold-medal game begins. Tap through the verified scoring checkpoints below.'},
      {usa:38,esp:31,label:'END OF THE FIRST QUARTER',body:'USA leads 38 to 31 after one quarter. The two teams have scored 69 points in the first ten minutes.'},
      {usa:69,esp:61,label:'HALFTIME',body:'The Americans lead by eight at halftime. Spain has put 61 points on the board in just two quarters.'},
      {usa:91,esp:82,label:'END OF THE THIRD QUARTER',body:'The U.S. carries a nine-point lead into the fourth. Spain is still close enough to threaten.'},
      {usa:104,esp:99,label:'LATE FOURTH / 3:10 REMAINING',body:'Spain has cut the lead to five with just over three minutes left. The ball goes to Kobe Bryant.'},
      {usa:108,esp:99,label:'KOBE / FOUR-POINT PLAY',body:'Bryant makes a three while fouled by Rudy Fernández, then converts the free throw. A five-point cushion becomes nine.'},
      {usa:118,esp:107,label:'FINAL / GOLD MEDAL',body:'The U.S. wins 118–107. The margin is 11 points, 26 fewer than in the group stage meeting.'}
    ],
    spain:[
      {tag:'THE INTERIOR THREAT',title:'PAU GASOL',body:'Gasol was the MVP of the 2006 World Championship, even though a broken bone in his foot kept him out of that final. Against the U.S. in Beijing he scored 21 points near the basket.'},
      {tag:'THE PERIMETER THREAT',title:'RUDY FERNÁNDEZ',body:'Fernández scored 22 points in the final, including a memorable dunk over Dwight Howard. He also committed the foul on Kobe’s defining four-point play.'},
      {tag:'THE SYSTEM',title:'THE GUARDS',body:'Juan Carlos Navarro and a 17-year-old Ricky Rubio added playmaking and confidence to a deep Spanish team. Spain had beaten Greece 70 to 47 in the 2006 World Championship final.'}
    ],
    quiz:[
      {q:'What is the strongest explanation for why the 2004 bronze medal mattered?',options:['The U.S. had no NBA players.','It exposed the limits of relying on reputation against improving international competition.','The Olympics had canceled the gold-medal game.','Spain won the gold medal in 2004.'],right:1,why:'The Athens team included NBA stars but lost to Puerto Rico, Lithuania and eventual champion Argentina. Argentina, not Spain, won the 2004 gold medal.'},
      {q:'What changed about the USA Basketball program after Athens?',options:['The team stopped using professional players.','The U.S. skipped all other international tournaments.','Colangelo and Coach K built a longer-term program with emphasis on commitment and continuity.','They chose players by NBA scoring average alone.'],right:2,why:'The rebuild involved Jerry Colangelo, Mike Krzyzewski and a multi-year national-team approach rather than a hastily assembled roster.'},
      {q:'Why does the loss to Greece in 2006 belong in this story?',options:['It shows the rebuild still faced difficult setbacks.','Greece also beat USA in the 2008 Olympics.','It was the 2008 gold-medal final.','It caused Kobe to retire.'],right:0,why:'USA lost 101–95 to Greece in the 2006 World Championship semifinal. The program’s progress was neither instant nor inevitable.'},
      {q:'What makes the two 2008 games against Spain important evidence?',options:['The scores were exactly the same.','Spain was not allowed to play its best players in the final.','USA lost the first meeting and won the second.','A 37-point group-stage win did not guarantee an easy rematch in the final.'],right:3,why:'The Americans won 119–82 on August 16, then only 118–107 in the August 24 final. One result did not predict the other.'},
      {q:'Which fact best illustrates accepting a team role?',options:['Team USA lost three games in Beijing.','Dwyane Wade led USA scoring in the final with 27 points while coming off the bench.','Coach K was an NBA head coach in 2008.','Jason Kidd was the youngest roster member.'],right:1,why:'Wade scored 27 points as a reserve in the final. His contribution mattered more than whether his name was called in the starting lineup.'}
    ]
  };

  // Reading status and chapter rail.
  let ticking = false;
  const sectionIds = ['opening','fall','rebuild','roster','run','final','verdict'];
  function updateScroll() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    $('readingProgress').style.width = Math.min(100,Math.round((window.scrollY/max)*100))+'%';
    const threshold = window.scrollY + Math.min(window.innerHeight*.45,360);
    let active='opening';
    for (const id of sectionIds){const el=$(id);if(el && el.offsetTop <= threshold) active=id;}
    all('.rail-link').forEach(a=>{const on = a.dataset.nav===active; a.classList.toggle('active',on); if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    const chapterTitles={opening:'PROLOGUE · BEIJING 2008',fall:'01 · THE FALL',rebuild:'02 · THE REBUILD',roster:'03 · THE TWELVE',run:'04 · THE RUN',final:'05 · THE FINAL',verdict:'06 · THE VERDICT'};
    if ($('topbarChapter')) $('topbarChapter').textContent=chapterTitles[active];
    ticking=false;
  }
  window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateScroll);ticking=true;}},{passive:true});
  window.addEventListener('resize',updateScroll,{passive:true});updateScroll();

  // 1992 v 2004 evidence toggle.
  function compareYear(year){
    const d=data.compare[year]; if(!d)return;
    $('compareType').textContent=d.type;
    $('comparisonYear').textContent=d.year;
    $('comparisonLabel').textContent=d.name;
    $('comparisonBody').textContent=d.body;
    $('comparisonMedal').textContent=d.medal;
    $('comparisonRecord').textContent='';
    $('comparisonRecord').append(document.createTextNode(d.record),Object.assign(document.createElement('span'),{textContent:'—'}),document.createTextNode(d.losses));
    $('comparisonNote').textContent=d.note;
    $('compareStage').classList.toggle('year-2004',year==='2004');
    $('compareStage').classList.toggle('year-1992',year==='1992');
    all('.segment').forEach(b=>{const active=b.dataset.year===year;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  }
  all('.segment').forEach(b=>b.addEventListener('click',()=>compareYear(b.dataset.year)));

  // Cause-and-consequence interpretation: all are defensible, different emphasis.
  const diagnoses={
    talent:'This answer has support. Puerto Rico, Lithuania and Argentina all had game plans and players good enough to beat NBA stars. On its own, it does not explain why USA Basketball reorganized the whole program.',
    system:'This answer has support too. The program needed players who stayed together for years and knew their jobs. Give the winning opponents credit as well, since they outplayed the Americans on the court.',
    both:'This answer combines both causes. International teams had improved, and USA Basketball answered with a long term plan. Use the three losses as evidence and the rebuild as the result.'
  };
  all('[data-diagnosis]').forEach(b=>b.addEventListener('click',()=>{
    all('[data-diagnosis]').forEach(btn=>btn.classList.toggle('selected',btn===b));
    $('diagnosisFeedback').textContent=diagnoses[b.dataset.diagnosis];
    $('diagnosisFeedback').classList.add('has-answer');
  }));

  // Expandable coaching principles.
  all('.principle').forEach((b,i)=>b.addEventListener('click',()=>{
    const toOpen=b.getAttribute('aria-expanded')!=='true';
    all('.principle').forEach((other,j)=>{
      const active=other===b && toOpen;
      other.classList.toggle('open',active);
      other.setAttribute('aria-expanded',String(active));
      other.querySelector('.plus').textContent=active?'−':'+';
      const details=document.querySelector(`.principle-detail[data-for="${j}"]`);
      if(details)details.hidden=!active;
    });
  }));

  // Full twelve-man roster dossiers.
  let selectedPlayer=0;
  function playerButton(player,i){
    const b=document.createElement('button');
    b.type='button';b.className='jersey-select';b.textContent=player.n;
    const small=document.createElement('span');small.textContent=player.short;b.append(small);
    b.setAttribute('aria-label',`View player ${player.name.replace('\n',' ')} number ${player.n}`);
    b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>showPlayer(i));
    return b;
  }
  const playerButtons=data.players.map(playerButton);
  $('jerseySelector').append(...playerButtons);
  // Real 2008 archive photos only. Group shots are explicitly labeled as group shots.
  const rosterPhotos=[
    ['Kobe Bryant Warming Up (2751978275).jpg','Kobe Bryant warming up before a Beijing 2008 game','KOBE BRYANT'],
    ['Lebrone James Doin a Funny Lil Handshake - Beijing 2008 Olympics (2752036933).jpg','LeBron James shares a handshake at the Beijing 2008 Games','LEBRON JAMES'],
    ['Dwyane Wade Shooting Free Throws (2751838793).jpg','Dwyane Wade shooting a free throw at the Beijing 2008 Games','DWYANE WADE'],
    ['Beijing Olympics Men\'s Semifinal Basketball USA huddle.jpg','Team USA huddle including Carmelo Anthony at the 2008 Beijing Olympics','2008 TEAM USA HUDDLE'],
    ['Chris Paul Beijing Olympic.jpg','Chris Paul playing at the 2008 Beijing Olympics','CHRIS PAUL'],
    ['Team USA - Mens Basketball - Beijing 2008 Olympics (2752008101).jpg','Team USA during Beijing 2008; a group photo, not an individual Jason Kidd portrait','2008 TEAM USA'],
    ['Dwight Howard Beijing Olympics Men\'s Semifinal Basketball.jpg','Dwight Howard playing in the 2008 Olympic semifinal','DWIGHT HOWARD'],
    ['Bosh vs Argentina.jpg','Chris Bosh during the 2008 Olympic semifinal against Argentina','CHRIS BOSH'],
    ['USA basketball men (2751989819).jpg','2008 Team USA basketball photograph; not an individual Deron Williams portrait','2008 TEAM USA'],
    ['Michael Redd Olympic jump.jpg','Michael Redd shooting during the 2008 Beijing Olympics','MICHAEL REDD'],
    ['Team USA Mens Basketball (2751951449).jpg','2008 Team USA basketball photograph; not an individual Tayshaun Prince portrait','2008 TEAM USA'],
    ['US Wins - Players Shake Hands (2751816417).jpg','Team USA players after an Olympic victory; not an individual Carlos Boozer portrait','2008 TEAM USA'],
  ];
  function photoInfo(file){
    const name=file.replaceAll(' ','_');
    const local = {
      "Beijing_Olympics_Men's_Semifinal_Basketball_USA_huddle.jpg": ['assets/beijing-team-huddle.webp', 'RICHARD GILES'],
      'Kobe_Bryant_Warming_Up_(2751978275).jpg': ['assets/kobe-warmup.webp', 'KRIS KRÜG'],
    }[name];
    return {
      url: local?.[0] || 'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(name)+'?width=960',
      page: 'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(name),
      localCredit: local?.[1],
    };
  }
  function showPlayer(index){
    selectedPlayer=(index+data.players.length)%data.players.length;
    const p=data.players[selectedPlayer];
    $('jerseyNumber').textContent='#'+p.n;
    const [imageFile, imageAlt, imageCredit]=rosterPhotos[selectedPlayer];
    const info=photoInfo(imageFile);
    const dossierPhoto=$('rosterArchivePhoto');
    dossierPhoto.dataset.source=info.page;
    dossierPhoto.dataset.secondary='';
    dossierPhoto.dataset.retry='0';
    dossierPhoto.alt=imageAlt;
    dossierPhoto.classList.remove('image-unavailable');
    dossierPhoto.closest('figure')?.classList.remove('photo-fallback');
    dossierPhoto.src=info.url;
    const dossierCredit=$('rosterArchiveCredit');
    dossierCredit.href=info.page;
    dossierCredit.textContent=imageCredit+(info.localCredit ? ' · '+info.localCredit+' / CC BY-SA 2.0 · RESIZED WEBP ↗' : ' · ORIGINAL PHOTO + LICENSE ↗');
    $('dossierRole').textContent=p.role;
    $('dossierName').textContent=p.name;
    $('dossierSummary').textContent=p.summary;
    $('dossierNum').textContent='#'+p.n;
    $('dossierSkill').textContent=p.skill;
    $('dossierFact').textContent=p.fact;
    $('rosterCount').textContent=String(selectedPlayer+1).padStart(2,'0')+' / 12';
    playerButtons.forEach((b,i)=>{const active=i===selectedPlayer;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  }
  showPlayer(0);
  all('[data-bench]').forEach(b=>b.addEventListener('click',()=>{
    all('[data-bench]').forEach(btn=>btn.classList.toggle('selected',btn===b));
    $('benchFeedback').classList.add('has-answer');
    $('benchFeedback').textContent=b.dataset.bench==='roles' ?
      'Krzyzewski did the same. Dwyane Wade did not start in Beijing, yet he led the U.S. with 16.0 points per game and scored 27 in the final.' :
      'Krzyzewski did the opposite with one of his best players. Dwyane Wade came off the bench and still led U.S. scoring for the tournament, including 27 in the final.';
  }));

  // Tournament result viewer and true-to-scale margin comparison.
  let gameIndex=0;
  const gameDots=[];
  data.games.forEach((g,i)=>{
    const b=document.createElement('button');b.type='button';b.className='game-dot';b.textContent=i+1;
    b.setAttribute('aria-label',`Show game ${i+1}, USA against ${g.opp}`);b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>showGame(i));gameDots.push(b);$('gameDots').append(b);
    const bar=document.createElement('button');bar.type='button';bar.className='bar-row';bar.setAttribute('aria-label',`Show ${g.opp}, USA won by ${g.usa-g.them}`);
    if(i===7)bar.classList.add('final-bar');bar.dataset.game=String(i);
    const title=document.createElement('span');title.className='bar-name';title.textContent=String(i+1).padStart(2,'0')+' / '+g.opp;
    const track=document.createElement('span');track.className='bar-track';const fill=document.createElement('span');fill.className='bar-fill';fill.style.setProperty('--bar-width',`${(g.usa-g.them)/49*100}%`);track.append(fill);
    const n=document.createElement('span');n.className='bar-num';n.textContent='+'+(g.usa-g.them);
    bar.append(title,track,n);bar.addEventListener('click',()=>{showGame(i);$('gameConsole');});$('marginBars').append(bar);
  });
  function showGame(index){
    gameIndex=(index+data.games.length)%data.games.length;
    const g=data.games[gameIndex];
    $('gamePosition').textContent='GAME '+String(gameIndex+1).padStart(2,'0')+' / 08';
    $('gameStage').textContent=g.stage;
    $('gameOpponent').textContent=g.opp;
    $('gameContext').textContent=g.note;
    $('gameUsa').textContent=g.usa;
    $('gameThem').textContent=g.them;
    $('gameMargin').textContent='USA WINS BY '+(g.usa-g.them);
    gameDots.forEach((b,i)=>{const active=i===gameIndex;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
    all('.bar-row').forEach(b=>b.classList.toggle('active',Number(b.dataset.game)===gameIndex));
  }
  $('gamePrev').addEventListener('click',()=>showGame(gameIndex-1));
  $('gameNext').addEventListener('click',()=>showGame(gameIndex+1));
  showGame(0);

  // A historical anecdote, framed as evidence to evaluate rather than unquestioned hero worship.
  $('kobePauButton').addEventListener('click',()=>{
    const opened=$('kobePauButton').getAttribute('aria-expanded')==='true';
    $('kobePauButton').setAttribute('aria-expanded',String(!opened));
    $('kobePauButton').querySelector('span').textContent=opened?'+':'−';
    $('kobePauReveal').hidden=opened;
  });

  // Historical checkpoints of the gold-medal match, deliberately not invented play-by-play.
  function showMoment(i){
    const index=Math.max(0,Math.min(data.moments.length-1,Number(i)));
    const m=data.moments[index];
    $('momentSlider').value=String(index);
    $('scoreUSA').textContent=m.usa;
    $('scoreSpain').textContent=m.esp;
    $('momentLabel').textContent=m.label;
    $('momentDescription').textContent=m.body;
    $('momentCounter').textContent=String(index+1).padStart(2,'0')+' / 07';
    $('momentPrev').disabled=index===0;
    $('momentNext').disabled=index===data.moments.length-1;
    $('momentNext').textContent=index===data.moments.length-1?'FINAL REACHED':'NEXT MOMENT →';
  }
  $('momentSlider').addEventListener('input',e=>showMoment(e.target.value));
  $('momentPrev').addEventListener('click',()=>showMoment(Number($('momentSlider').value)-1));
  $('momentNext').addEventListener('click',()=>showMoment(Number($('momentSlider').value)+1));
  showMoment(0);
  all('[data-spain]').forEach(b=>b.addEventListener('click',()=>{
    const s=data.spain[Number(b.dataset.spain)];
    $('spainTag').textContent=s.tag;$('spainTitle').textContent=s.title;$('spainBody').textContent=s.body;
    all('[data-spain]').forEach(o=>{const active=o===b;o.classList.toggle('selected',active);o.setAttribute('aria-pressed',String(active));});
  }));

  // Five-question film room: evaluate once, reveal the reasoning, then permit reset.
  let answers=Array(data.quiz.length).fill(null),graded=false;
  // Mirror the Film Room's button choices into real radio groups. The shared
  // HallPass assignment saver includes these in autosave, restore and Turn In.
  // They live outside quizContainer because renderQuiz rebuilds its buttons.
  const quizSubmissionFields=document.createElement('div');
  quizSubmissionFields.hidden=true;
  quizSubmissionFields.id='redeemFilmRoomSubmissionFields';
  $('quizContainer').insertAdjacentElement('afterend',quizSubmissionFields);
  const quizRadioGroups=data.quiz.map((q,i)=>{
    const group=document.createElement('fieldset');
    const legend=document.createElement('legend');
    legend.textContent=q.q;
    group.append(legend);
    const radios=q.options.map((option,j)=>{
      const label=document.createElement('label');
      const input=document.createElement('input');
      input.type='radio';
      input.name='bts-redeem-team-film-'+(i+1);
      input.value=String(j);
      label.append(input,document.createTextNode(String.fromCharCode(65+j)+' / '+option));
      group.append(label);
      return input;
    });
    group.addEventListener('change',()=>{
      const selected=radios.findIndex(r=>r.checked);
      answers[i]=selected===-1?null:selected;
      graded=false;
      $('quizResult').hidden=true;
      renderQuiz();
    });
    quizSubmissionFields.append(group);
    return radios;
  });
  function renderQuiz(){
    $('quizContainer').textContent='';
    data.quiz.forEach((q,i)=>{
      const section=document.createElement('section');section.className='quiz-question';
      const number=document.createElement('span');number.className='quiz-number';number.textContent=String(i+1).padStart(2,'0');
      const content=document.createElement('div');content.className='quiz-qcontent';
      const question=document.createElement('h4');question.textContent=q.q;content.append(question);
      const options=document.createElement('div');options.className='quiz-options';options.setAttribute('role','group');options.setAttribute('aria-label',`Question ${i+1} answer choices`);
      q.options.forEach((option,j)=>{
        const btn=document.createElement('button');btn.type='button';btn.className='quiz-option';btn.textContent=String.fromCharCode(65+j)+' / '+option;
        btn.setAttribute('aria-pressed',String(answers[i]===j));
        if(answers[i]===j)btn.classList.add('selected');
        if(graded){btn.disabled=true;if(j===q.right)btn.classList.add('correct');else if(answers[i]===j)btn.classList.add('incorrect');}
        btn.addEventListener('click',()=>{if(!graded){const radio=quizRadioGroups[i][j];radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));const btn2=all('.quiz-question')[i]?.querySelectorAll('button')[j];btn2?.focus();}});
        options.append(btn);
      });
      content.append(options);
      if(graded){const why=document.createElement('p');why.className='quiz-explanation';why.textContent=q.why;content.append(why);}
      section.append(number,content);$('quizContainer').append(section);
    });
    $('quizCounter').textContent=answers.filter(v=>v!==null).length+' / 5 ANSWERED';
    $('checkAnswers').disabled=graded;
    $('checkAnswers').querySelector('span').textContent=graded?'FILM ROOM CHECKED':'CHECK MY FILM ROOM';
  }
  $('checkAnswers').addEventListener('click',()=>{
    const missing=answers.filter(v=>v===null).length;
    if(missing){$('quizResult').hidden=false;$('quizResult').textContent='You still have '+missing+' unanswered question'+(missing===1?'':'s')+'. Make a call on each before checking.';return;}
    graded=true;
    const score=answers.reduce((s,a,i)=>s+(a===data.quiz[i].right?1:0),0);
    $('quizResult').hidden=false;$('quizResult').textContent='';
    const strong=document.createElement('strong');strong.textContent=score+' / 5 — '+(score===5?'ALL FIVE CORRECT':score>=3?'GOOD START':'REVISIT THE EVIDENCE');
    const p=document.createElement('p');p.textContent=score===5?'Use what you know to write your verdict.': 'Read the explanations beneath each question. Good historians check their claims against the record.';
    $('quizResult').append(strong,p);renderQuiz();$('quizResult').scrollIntoView({behavior:'smooth',block:'nearest'});
  });
  $('resetQuiz').addEventListener('click',()=>{graded=false;answers=Array(data.quiz.length).fill(null);$('quizResult').hidden=true;quizRadioGroups.forEach(group=>{const selected=group.find(r=>r.checked);if(selected){selected.checked=false;selected.dispatchEvent(new Event('change',{bubbles:true}));}});renderQuiz();});
  renderQuiz();

  // The shared HallPass saver owns drafts, account identity and Turn In.
  // Do not auto-load an old device-wide draft into another student's account.
  // Never read or import an unowned legacy draft from a shared classroom device.
  // Existing device-only bytes remain untouched; signed-in HallPass work is separate.
  $('studentClaim').value='';
  function refreshHallPassStatus(){
    const signedIn=window.__deskSave && typeof window.__deskSave.account==='function' && window.__deskSave.account();
    $('saveStatus').textContent=signedIn
      ? 'HallPass connected. Your verdict and Film Room answers sync automatically; press Turn In below when finished.'
      : 'Use your HallPass code in the Turn In panel to save and submit your work.';
    return Boolean(signedIn);
  }
  window.addEventListener('desk-save:account',refreshHallPassStatus);
  window.addEventListener('desk-save:reset',()=>{
    graded=false;answers=Array(data.quiz.length).fill(null);$('quizResult').hidden=true;renderQuiz();
    refreshHallPassStatus();
  });
  refreshHallPassStatus();
  function exportText(){
    const account=window.__deskSave && typeof window.__deskSave.account==='function' ? window.__deskSave.account() : null;const name=account&&account.firstName||'';const claim=$('studentClaim').value.trim();
    const contents=['THE REDEEM TEAM — STORYHUB EXIT TICKET',`NAME: ${name||'(not entered)'}`,'','QUESTION: Which factor mattered most in the Redeem Team’s success? Use two facts and address a counterargument.','',claim||'(No response entered.)','','SHORT ANSWERS',...Array.from(document.querySelectorAll('textarea[data-evidence-note]')).flatMap((t,i)=>[`${i+1}. ${t.dataset.evidenceNote}`,t.value.trim()||'(No response entered.)','']),'SOURCE: The Lesson Press | The Redeem Team | Beijing 2008'].join('\r\n');
    const file=new Blob([contents],{type:'text/plain;charset=utf-8'}), url=URL.createObjectURL(file);
    const a=document.createElement('a');a.href=url;a.download='redeem-team-verdict.txt';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
  }
  $('exportResponse').addEventListener('click',exportText);

  // Editorial chapter jump opens only when requested. Escape and link navigation close it.
  const chapterToggle=$('chapterMenuToggle'),chapterMenu=$('chapterMenu');
  if(chapterToggle&&chapterMenu){
    const closeChapters=()=>{chapterMenu.hidden=true;chapterToggle.setAttribute('aria-expanded','false');};
    chapterToggle.addEventListener('click',()=>{
      chapterMenu.hidden=!chapterMenu.hidden;
      chapterToggle.setAttribute('aria-expanded',String(!chapterMenu.hidden));
    });
    all('a[href^="#"]',chapterMenu).forEach(a=>a.addEventListener('click',closeChapters));
    document.addEventListener('pointerdown',e=>{
      if(!chapterMenu.hidden&&!chapterMenu.contains(e.target)&&!chapterToggle.contains(e.target)) closeChapters();
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!chapterMenu.hidden){closeChapters();chapterToggle.focus();}
    });
  }
  // Optional scroll-entry motion: no learning content is dependent on the animation.
  if('IntersectionObserver' in window&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const observe=all('.chapter-head, .comparison, .loss-grid, .playbook-intro, .timeline, .rebuild-split, .roster-frame, .roster-photo-strip, .tour-stats, .game-console, .kobe-pau-moment, .margin-visual, .final-scorecard, .final-recap-grid, .spain-panel, .question-splash, .evidence-test, .verdict-writing, .closing');
    const reveal=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){entry.target.classList.add('is-visible');reveal.unobserve(entry.target);}
      });
    },{rootMargin:'0px 0px 35px 0px',threshold:.08});
    observe.forEach(el=>{el.classList.add('appear');reveal.observe(el);});
  }
})();
