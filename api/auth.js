// api/auth.js - Xác thực mã PIN
const { supabase } = require('./_supabase');

module.exports = async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    const { pin, purpose } = req.body || {};
    if (!pin) {
      return res.status(400).json({ success: false, message: 'Vui lòng nhập mã PIN' });
    }

    let validPin = null;
    let expectedKey = (purpose === 'booth_action') ? 'booth_pin' : 'admin_pin';
    let defaultPin = (purpose === 'booth_action') ? 'trang@2026' : '134679';

    if (supabase) {
      const { data, error } = await supabase
        .from('app_configs')
        .select('value')
        .eq('key', expectedKey)
        .single();
      if (!error && data && data.value) {
        validPin = data.value;
      }
    }

    if (!validPin) {
      validPin = defaultPin;
    }

    if (String(pin).trim() === String(validPin).trim()) {
      return res.status(200).json({ 
        success: true, 
        role: purpose === 'booth_action' ? 'booth_editor' : 'admin',
        message: 'Xác thực mã PIN thành công' 
      });
    } else {
      return res.status(401).json({ success: false, message: 'Mã PIN không chính xác. Vui lòng thử lại!' });
    }
  } catch (err) {
    console.error('Auth error:', err);
    return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi xác thực PIN' });
  }
};