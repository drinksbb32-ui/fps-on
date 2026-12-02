
const $ = id => document.getElementById(id);

function showPage(id, button) {
  // Não permite abrir o painel administrativo sem autenticação.
  if (id === 'admin' && sessionStorage.getItem('gts_admin_auth') !== 'true') {
    id = 'login';
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active-page'));
  $(id).classList.add('active-page');

  document.querySelectorAll('.menu button').forEach(b => b.classList.remove('active'));

  const selected = [...document.querySelectorAll('.menu button')]
    .find(b => b.getAttribute('onclick')?.includes("'" + id + "'"));

  if (selected) selected.classList.add('active');

  if (id === 'admin') renderAdmin();
  if (id === 'updates') renderPublicUpdates();

  if (window.innerWidth <= 700) $('sidebar').classList.remove('open');
}

function toggleMenu() {
  $('sidebar').classList.toggle('open');
}

function checkProgress() {
  const total = document.querySelectorAll('.checklist input').length;
  const done = document.querySelectorAll('.checklist input:checked').length;
  $('progress-result').textContent = `${done} de ${total} tarefas concluídas.`;
}

function deviceInfo() {
  const ua = navigator.userAgent;
  const memory = navigator.deviceMemory ? navigator.deviceMemory + ' GB (estimativa)' : 'Não informado';
  const cores = navigator.hardwareConcurrency || 'Não informado';
  const platform = navigator.userAgentData?.platform || navigator.platform || 'Não informado';

  $('home-device').textContent = platform;
  $('home-memory').textContent = memory;
  $('home-platform').textContent = /Android|iPhone|iPad/i.test(ua) ? 'Mobile' : 'Navegador';
  $('browser-info').textContent = ua.slice(0, 100);
  $('system-info').textContent = platform;
  $('screen-info').textContent = `${screen.width} x ${screen.height}`;
  $('cores-info').textContent = cores;
  $('memory-info').textContent = memory;
}

const sliderSettings = [
  ['Geral', 0, 200],
  ['Ponto vermelho', 0, 200],
  ['Mira 2x', 0, 200],
  ['Mira 4x', 0, 200],
  ['Mira AWM', 0, 200],
  ['Olhadinha', 0, 200]
];

function createSliders() {
  $('sliders').innerHTML = sliderSettings.map(([name,min,max],i) => `
    <div class="slider-row">
      <div class="slider-top"><span>${name}</span><strong id="sensi-value-${i}">100</strong></div>
      <input type="range" min="${min}" max="${max}" value="100"
        id="sensi-${i}" oninput="updateSlider(${i})">
    </div>
  `).join('');
}

function updateSlider(i) {
  $('sensi-value-' + i).textContent = $('sensi-' + i).value;
}

function getProfiles() {
  try { return JSON.parse(localStorage.getItem('gts_profiles') || '[]'); }
  catch { return []; }
}

function saveProfile() {
  const name = $('profile-name').value.trim();
  if (!name) {
    $('profile-result').textContent = 'Digite um nome para o perfil.';
    return;
  }

  const values = sliderSettings.map((_,i) => $('sensi-' + i).value);
  const profiles = getProfiles();
  profiles.push({name,values});
  localStorage.setItem('gts_profiles', JSON.stringify(profiles));
  $('profile-name').value = '';
  $('profile-result').textContent = 'Perfil salvo neste dispositivo.';
  renderProfiles();
}

function renderProfiles() {
  const profiles = getProfiles();
  $('profile-list').innerHTML = profiles.length ? profiles.map((p,i) => `
    <div class="profile-item">
      <h3>${escapeHTML(p.name)}</h3>
      <p>${p.values.map((v,i) => `${sliderSettings[i][0]}: ${escapeHTML(String(v))}`).join(' | ')}</p>
      <button class="small-button" onclick="deleteProfile(${i})">EXCLUIR</button>
    </div>
  `).join('') : '<p class="muted">Nenhum perfil salvo.</p>';
}

function deleteProfile(index) {
  const profiles = getProfiles();
  profiles.splice(index,1);
  localStorage.setItem('gts_profiles', JSON.stringify(profiles));
  renderProfiles();
}

$('visual-range').addEventListener('input', () => {
  $('visual-value').textContent = $('visual-range').value + '%';
});

function applyVisual() {
  document.body.style.filter = `saturate(${$('visual-range').value}%)`;
  document.body.classList.toggle('high-contrast', $('visual-theme').value === 'contrast');
}

function batteryMode(mode) {
  const messages = {
    economy: 'Diminua o brilho, feche aplicativos desnecessários e ative a economia de bateria.',
    balanced: 'Use brilho confortável, feche tarefas em segundo plano e ajuste os gráficos ao aparelho.',
    performance: 'Se o aparelho permitir, use o modo de desempenho e mantenha a ventilação adequada.'
  };
  $('battery-result').textContent = messages[mode];
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[char]));
}

/* ATUALIZAÇÕES */

const UPDATE_KEY = 'gts_fps_updates_v2';

function getUpdates() {
  try { return JSON.parse(localStorage.getItem(UPDATE_KEY) || '[]'); }
  catch { return []; }
}

function saveUpdates(updates) {
  localStorage.setItem(UPDATE_KEY, JSON.stringify(updates));
}

function publishUpdate() {
  if (sessionStorage.getItem('gts_admin_auth') !== 'true') {
    showPage('login');
    return;
  }

  const title = $('update-title').value.trim();
  const category = $('update-category').value;
  const version = $('update-version').value.trim();
  const description = $('update-description').value.trim();

  if (!title || !version || !description) {
    $('admin-message').textContent = 'Preencha todos os campos.';
    return;
  }

  const updates = getUpdates();
  updates.unshift({
    id: Date.now(),
    title,
    category,
    version,
    description,
    date: new Date().toLocaleDateString('pt-BR')
  });

  saveUpdates(updates);

  $('update-title').value = '';
  $('update-version').value = '';
  $('update-description').value = '';
  $('admin-message').textContent = 'Publicação salva neste navegador.';

  renderAdmin();
}

function renderAdmin() {
  const updates = getUpdates();
  $('admin-count').textContent = updates.length;
  $('admin-version').textContent = updates[0]?.version || '2.0';

  $('admin-updates').innerHTML = updates.length ? updates.map(item => `
    <div class="update-item">
      <div class="update-meta">${escapeHTML(item.category)} / V${escapeHTML(item.version)} / ${escapeHTML(item.date)}</div>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description)}</p>
      <button class="delete-button" onclick="deleteUpdate(${Number(item.id)})">EXCLUIR PUBLICAÇÃO</button>
    </div>
  `).join('') : '<p class="muted">Nenhuma publicação cadastrada.</p>';
}

function renderPublicUpdates() {
  const updates = getUpdates();

  $('public-updates').innerHTML = updates.length ? updates.map(item => `
    <article class="update-item">
      <div class="update-meta">${escapeHTML(item.category)} / V${escapeHTML(item.version)} / ${escapeHTML(item.date)}</div>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.description)}</p>
    </article>
  `).join('') : '<div class="panel"><p class="muted">Ainda não existem atualizações publicadas.</p></div>';
}

function deleteUpdate(id) {
  if (sessionStorage.getItem('gts_admin_auth') !== 'true') return;
  saveUpdates(getUpdates().filter(item => item.id !== id));
  renderAdmin();
}

/* ACESSO ADMINISTRATIVO */

async function adminLogin() {
  const password = $('admin-password').value;
  const message = $('login-message');

  // Demonstração local. Para produção, valide a senha no servidor.
  if (password === 'GTS2026') {
    sessionStorage.setItem('gts_admin_auth', 'true');
    $('admin-password').value = '';
    message.textContent = 'Acesso autorizado.';
    showPage('admin');
  } else {
    message.textContent = 'Senha incorreta.';
    $('admin-password').value = '';
  }
}

$('admin-password').addEventListener('keydown', event => {
  if (event.key === 'Enter') adminLogin();
});

function adminLogout() {
  sessionStorage.removeItem('gts_admin_auth');
  showPage('login');
  $('login-message').textContent = 'Sessão encerrada.';
}

deviceInfo();
createSliders();
renderProfiles();
renderPublicUpdates();
