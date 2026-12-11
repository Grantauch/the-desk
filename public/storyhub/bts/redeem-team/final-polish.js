'use strict';
/* Director's Cut learning exhibit: factual records versus interpretation. */
(() => {
  const evidence = {
    '2004': {
      year:'2004', tag:'WHAT WE CAN SAY',
      title:'Three losses are not an accident.',
      supports:'Puerto Rico, Lithuania and Argentina all beat the Americans in Athens. NBA reputation did not guarantee Olympic wins.',
      limits:'A final score cannot reveal what every U.S. player felt, wanted, or did in practice.',
      source:'https://www.olympedia.org/results/33018'
    },
    '2006': {
      year:'2006', tag:'WHAT WE CAN SAY',
      title:'The new system needed time.',
      supports:'Greece beat the U.S. 101–95 in the World Championship semifinal. Coach K and Colangelo had already started their program changes.',
      limits:'One semifinal loss does not mean the longer-term rebuild was pointless. It tells us the work was unfinished.',
      source:'https://www.fiba.basketball/en/news/top-10-moments-of-the-redeem-team'
    },
    '2007': {
      year:'2007', tag:'WHAT WE CAN SAY',
      title:'Continuity began to show results.',
      supports:'The Americans went 10–0 at the FIBA Americas Championship and qualified for Beijing. Eight players from that group went to the Olympics.',
      limits:'The winning record cannot prove that preparation was the only cause. The roster also had exceptional players.',
      source:'https://www.olympics.com/ioc/news/usa-basketball-redeem-team-players-bios-stats'
    },
    '2008': {
      year:'2008', tag:'WHAT WE CAN SAY',
      title:'Spain played the U.S. twice in eight days.',
      supports:'The U.S. beat Spain 119–82 in group play, then 118–107 for gold. Spain was the reigning world champion and pushed the final to the closing minutes.',
      limits:'Neither result proves that Spain was weak. Two games can play out very differently, even with the same teams.',
      source:'https://www.fiba.basketball/en/news/usa-esp-americans-overcome-battling-spain-to-win-gold-medal-game'
    }
  };
  const panel=document.getElementById('evidenceLab');
  if (!panel) return;
  const $=id=>document.getElementById(id);
  function select(key){
    const data=evidence[key];if (!data) return;
    $('lensYear').textContent=data.year;
    $('lensTag').textContent=data.tag;
    $('lensHeading').textContent=data.title;
    $('lensInference').textContent=data.supports;
    $('lensLimit').textContent=data.limits;
    $('lensSource').href=data.source;
    panel.querySelectorAll('[data-evidence-lens]').forEach(button=>{
      const selected=button.dataset.evidenceLens===key;
      button.classList.toggle('active',selected);
      button.setAttribute('aria-pressed',String(selected));
    });
  }
  panel.querySelectorAll('[data-evidence-lens]').forEach(button=>{
    button.addEventListener('click',()=>select(button.dataset.evidenceLens));
  });
  select('2004');
})();
