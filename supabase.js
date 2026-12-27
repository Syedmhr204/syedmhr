// Supabase connection. The publishable key is safe to show; the SQL rules protect your data.
const SB_ADMIN_EMAIL = 'syedmhr204@gmail.com';
const sbClient = window.supabase.createClient(
  'https://glyqkfdfmjrrlfgtdckj.supabase.co',
  'sb_publishable_qvfLpNVAtGT575b17YJKSA_jD4bbRSo'
);
const SB_CACHE = 'portfolio_work_data_v1';
let sbReady = false, sbTimer;

// Copy the online data into this browser. If it fails, the page keeps what it has.
async function sbPull() {
  const { data, error } = await sbClient.from('site_data').select('data').eq('id', 1).maybeSingle();
  if (error) return console.warn('Supabase load failed:', error.message), false;
  sbReady = true;
  if (!data) return false;
  try { localStorage.setItem(SB_CACHE, JSON.stringify(data.data)); } catch (e) { return false; }
  return true;
}

function sbPush(value) {
  clearTimeout(sbTimer);
  sbTimer = setTimeout(async () => {
    if (!sbReady) return alert('Not saved online: could not load from Supabase. Refresh and try again.');
    const { error } = await sbClient.from('site_data').upsert({ id: 1, data: value });
    if (error) alert('Not saved online: ' + error.message);
  }, 600);
}

async function sbUpload(file) {
  const path = Date.now() + '-' + file.name.replace(/[^\w.-]/g, '_');
  const bucket = sbClient.storage.from('media');
  const { error } = await bucket.upload(path, file);
  if (error) throw error;
  return bucket.getPublicUrl(path).data.publicUrl;
}
