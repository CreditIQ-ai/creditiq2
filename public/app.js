function go(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  const labels = { home:'Home', scorer:'Score SME', dashboard:'Dashboard' };
  document.querySelectorAll('.nav-btn').forEach(b => {
    if (b.textContent.trim() === labels[page]) b.classList.add('active');
  });
  window.scrollTo(0,0);
}

function showState(id) {
  ['s-placeholder','s-loading','s-result','s-error'].forEach(s => {
    const el = document.getElementById(s);
    if (el) { el.classList.remove('show'); }
  });
  const target = document.getElementById(id);
  if (target) target.classList.add('show');
}

function barColor(v) {
  if (v >= 70) return '#1D9E75';
  if (v >= 45) return '#BA7517';
  return '#A32D2D';
}

function setBar(fillId, numId, val) {
  const f = document.getElementById(fillId);
  const n = document.getElementById(numId);
  if (f) { f.style.width = val + '%'; f.style.background = barColor(val); }
  if (n) n.textContent = val;
}

function clearScore() {
  ['f-name','f-years','f-revenue','f-expenses','f-loan'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ['f-industry','f-loans','f-gst','f-rating'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.selectedIndex = 0;
  });
  showState('s-placeholder');
}

async function runScore() {
  const industry = document.getElementById('f-industry').value;
  const revenue  = parseFloat(document.getElementById('f-revenue').value) || 0;

  if (!industry || !revenue) {
    document.getElementById('r-error').textContent = 'Please fill in at least Industry and Monthly Revenue.';
    showState('s-error');
    return;
  }

  const data = {
    businessName: document.getElementById('f-name').value,
    industry,
    years:      document.getElementById('f-years').value,
    revenue,
    expenses:   parseFloat(document.getElementById('f-expenses').value) || 0,
    loans:      document.getElementById('f-loans').value,
    gst:        document.getElementById('f-gst').value,
    rating:     document.getElementById('f-rating').value,
    loanAmount: parseFloat(document.getElementById('f-loan').value) || 0,
  };

  document.getElementById('score-btn').disabled = true;
  showState('s-loading');

  try {
    const res = await fetch('/api/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.error || 'Server error');
    }

    renderResult(result);

  } catch (err) {
    document.getElementById('r-error').textContent = err.message || 'Something went wrong. Please try again.';
    showState('s-error');
  } finally {
    document.getElementById('score-btn').disabled = false;
  }
}

function renderResult(r) {
  const sc = r.score >= 700 ? '#1D9E75' : r.score >= 550 ? '#BA7517' : '#A32D2D';
  const sbg = r.score >= 700 ? '#E1F5EE' : r.score >= 550 ? '#FAEEDA' : '#FCEBEB';
  const stc = r.score >= 700 ? '#085041' : r.score >= 550 ? '#633806' : '#791F1F';

  const vMap = {
    'Approved':               ['#E1F5EE','#085041'],
    'Conditionally Approved': ['#FAEEDA','#633806'],
    'Under Review':           ['#FAEEDA','#633806'],
    'Rejected':               ['#FCEBEB','#791F1F'],
  };
  const [vbg, vtc] = vMap[r.verdict] || ['#F1EFE8','#444441'];

  const circle = document.getElementById('r-circle');
  circle.style.borderColor = sc;
  circle.style.background  = sbg;
  document.getElementById('r-score').style.color = stc;
  document.getElementById('r-grade').style.color = stc;
  document.getElementById('r-score').textContent = r.score;
  document.getElementById('r-grade').textContent = r.grade;

  const vp = document.getElementById('r-verdict');
  vp.textContent       = r.verdict;
  vp.style.background  = vbg;
  vp.style.color       = vtc;

  document.getElementById('r-maxloan').textContent = '₹' + (r.max_recommended_loan || 0).toLocaleString('en-IN');
  document.getElementById('r-rate').textContent    = r.interest_rate_band || '—';

  setBar('b-cash', 'n-cash', r.cashflow_score    || 0);
  setBar('b-comp', 'n-comp', r.compliance_score  || 0);
  setBar('b-rep',  'n-rep',  r.reputation_score  || 0);
  setBar('b-stab', 'n-stab', r.stability_score   || 0);

  document.getElementById('r-str').innerHTML  = (r.strengths || []).map(s => `<div class="sr-item">+ ${s}</div>`).join('');
  document.getElementById('r-risk').innerHTML = (r.risks     || []).map(s => `<div class="sr-item">- ${s}</div>`).join('');
  document.getElementById('r-summary').textContent = r.summary || '';

  showState('s-result');
}

document.addEventListener('DOMContentLoaded', () => showState('s-placeholder'));
