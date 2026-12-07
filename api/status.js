// api/status.js - Kiểm tra trạng thái kết nối Supabase
const { supabase, SUPABASE_URL, SUPABASE_KEY } = require('./_supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const hasUrl = Boolean(SUPABASE_URL);
  const hasKey = Boolean(SUPABASE_KEY);

  let dbStatus = 'disconnected';
  let dbMessage = 'Chưa cấu hình biến môi trường SUPABASE_SERVICE_ROLE_KEY trên Vercel';
  let sampleCount = 0;

  if (supabase) {
    try {
      const { data, error, count } = await supabase
        .from('app_configs')
        .select('*', { count: 'exact' });

      if (error) {
        dbStatus = 'error';
        dbMessage = error.message;
      } else {
        dbStatus = 'connected';
        dbMessage = 'Kết nối Supabase thành công 100%';
        sampleCount = (data && data.length) || 0;
      }
    } catch (e) {
      dbStatus = 'error';
      dbMessage = e.message;
    }
  }

  return res.status(200).json({
    success: true,
    supabase: {
      hasUrl,
      hasKey,
      status: dbStatus,
      message: dbMessage,
      sampleCount
    },
    envFound: {
      SUPABASE_URL: Boolean(process.env.SUPABASE_URL),
      supabase_url: Boolean(process.env.supabase_url),
      SUPABASE_SERVICE_ROLE_KEY: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      supabase_service_role_key: Boolean(process.env.supabase_service_role_key)
    }
  });
};
