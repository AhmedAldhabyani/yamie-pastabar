async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Er ging iets mis');
  return data;
}

async function logout() {
  await api('/api/logout', 'POST');
  location.href = '/';
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function renderMenu(el) {
  const dishes = await api('/api/menu');
  const groups = {};
  dishes.forEach(d => (groups[d.category] ||= []).push(d));
  el.innerHTML = Object.entries(groups).map(([cat, list]) =>
    `<h3>${esc(cat)}</h3>` + list.map(d =>
      `<div class="dish">
        <div class="img">${d.image_url ? `<img src="${esc(d.image_url)}" alt="">` : '🍝'}</div>
        <div class="info"><b>${esc(d.name)}</b></div>
        <div>€${d.price.toFixed(2)}</div>
      </div>`).join('')
  ).join('');
}

async function showGreeting(el) {
  const me = await api('/api/me');
  if (me) el.textContent = 'Hoi ' + me.name;
}