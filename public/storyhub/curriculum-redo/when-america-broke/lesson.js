'use strict';

const requests = document.querySelector('#bank-requests');
function updateBank() {
  const requested = Number(requests.value) * 100;
  const cash = Math.max(0, 250 - requested);
  const unpaid = Math.max(0, requested - 250);
  document.querySelector('#request-count').value = requests.value;
  document.querySelector('#requested').textContent = '$' + requested;
  document.querySelector('#cash').textContent = '$' + cash;
  document.querySelector('#unpaid').textContent = '$' + unpaid;
  document.querySelector('#cash-meter').style.width = (cash / 250 * 100) + '%';
  document.querySelector('#bank-note').textContent = unpaid
    ? 'The bank is out of cash. The loans are due over time, so they cannot cover today’s unpaid requests.'
    : 'The bank has enough cash for the current requests.';
}
if (requests) {
  requests.addEventListener('input', updateBank);
  updateBank();
}

const budget = document.querySelector('.budget');
function updateBudget() {
  const spent = Array.from(budget.querySelectorAll('input:checked'))
    .reduce((total, input) => total + Number(input.value), 0);
  const remaining = 8 - spent;
  budget.querySelector('output').value = remaining < 0
    ? '$' + Math.abs(remaining) + ' over budget. Which bill could you leave unpaid?'
    : '$' + remaining + ' left to spend.';
}
if (budget) {
  budget.addEventListener('change', updateBudget);
  updateBudget();
}

document.querySelectorAll('.sort').forEach(form => {
  const choices = Array.from(form.querySelectorAll('select'));
  const output = form.querySelector('output');
  form.addEventListener('change', event => {
    delete event.target.dataset.result;
    output.value = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const pending = choices.filter(choice => choice.value === '').length;
    if (pending) {
      output.value = 'Choose a category for each row before checking.';
      choices.find(choice => choice.value === '').focus();
      return;
    }
    const correct = choices.filter(choice => {
      const matches = choice.value === choice.dataset.expected;
      choice.dataset.result = matches ? 'correct' : 'wrong';
      return matches;
    }).length;
    const revisit = choices.flatMap((choice, index) =>
      choice.dataset.result === 'wrong' ? [index + 1] : []);
    output.value = correct === choices.length
      ? 'All choices fit the evidence.'
      : correct + ' of ' + choices.length + ' fit. Revisit ' +
        (revisit.length === 1 ? 'row ' : 'rows ') + revisit.join(', ') + '.';
  });
});

const fields = Array.from(document.querySelectorAll('.response-fields textarea'));
const status = document.querySelector('#notebook-status');
document.querySelector('#export').addEventListener('click', () => {
  const filled = fields.filter(field => field.value.trim());
  if (!filled.length) {
    status.textContent = 'Enter a response in a chapter notebook first.';
    return;
  }
  const responses = filled.map(field => {
    const chapter = field.closest('article').querySelector('h2').textContent;
    return chapter + '\n' + field.labels[0].textContent + '\n' + field.value.trim();
  });
  const name = document.body.dataset.notebook || 'When America Broke';
  const blob = new Blob([name + '\n\n', responses.join('\n\n')], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name.replace(/[^A-Za-z0-9]+/g, '-') + '-Notebook.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Notebook downloaded.';
});
document.querySelector('#reset').addEventListener('click', () => {
  if (fields.some(field => field.value.trim()) && !window.confirm('Clear responses in this tab?')) return;
  fields.forEach(field => { field.value = ''; });
  status.textContent = 'Notebook cleared.';
});

const chapterLinks = Array.from(document.querySelectorAll('nav a'));
const articles = chapterLinks.map(link => document.querySelector(link.hash));
const markCurrent = new IntersectionObserver(entries => {
  const active = entries.find(entry => entry.isIntersecting);
  if (!active) return;
  chapterLinks.forEach((link, index) => {
    if (articles[index] === active.target) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}, { rootMargin: '-10% 0px -80% 0px' });
articles.forEach(article => markCurrent.observe(article));
