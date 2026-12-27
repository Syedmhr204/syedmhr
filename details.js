// Fills the Basic Details card with the rows saved in the admin (About tab).
fetch('https://glyqkfdfmjrrlfgtdckj.supabase.co/rest/v1/site_data?id=eq.1&select=data', {
  headers: { apikey: 'sb_publishable_qvfLpNVAtGT575b17YJKSA_jD4bbRSo' }
}).then(r => r.json()).then(res => {
  const rows = res[0] && res[0].data.details;
  const card = document.querySelector('.details-card');
  if (!Array.isArray(rows) || !card) return;
  card.querySelectorAll('.detail-row').forEach(el => el.remove());
  const note = card.querySelector('.privacy-note');
  rows.forEach(([k, v]) => {
    const row = document.createElement('div');
    row.className = 'detail-row';
    [['k', k], ['v', v]].forEach(([cls, text]) => {
      const span = row.appendChild(document.createElement('span'));
      span.className = cls;
      span.textContent = text;
    });
    card.insertBefore(row, note);
  });
}).catch(e => console.warn('Details not loaded:', e));
