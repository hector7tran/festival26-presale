// api/ticket-circulations.js - Quản lý nạp quay vòng phiếu Festival
const { supabase } = require('./_supabase');

let localCirculations = [];

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET - Danh sách các lần nạp quay vòng phiếu
  if (req.method === 'GET') {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('ticket_circulations')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          // Nếu bảng chưa tạo trong Supabase, trả về danh sách rỗng thay vì crash
          console.warn('Lưu ý ticket_circulations:', error.message);
          return res.status(200).json({ success: true, circulations: [] });
        }
        return res.status(200).json({ success: true, circulations: data || [] });
      } else {
        return res.status(200).json({ success: true, circulations: localCirculations });
      }
    } catch (err) {
      console.error('Error fetching ticket circulations:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi tải lịch sử quay vòng phiếu: ' + err.message });
    }
  }

  // 2. POST - Thêm đợt quay vòng phiếu mới (Mật khẩu 'trang@2026')
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const password = String(body.password || '').trim();
      const qty10k = Math.max(0, parseInt(body.qty10k, 10) || 0);
      const qty20k = Math.max(0, parseInt(body.qty20k, 10) || 0);
      const qty50k = Math.max(0, parseInt(body.qty50k, 10) || 0);
      const note = String(body.note || '').trim() || 'Nạp quay vòng phiếu';

      // Kiểm tra mật khẩu (trang@2026)
      let validPassword = 'trang@2026';
      if (supabase) {
        const { data: cfg } = await supabase
          .from('app_configs')
          .select('value')
          .eq('key', 'booth_pin')
          .single();
        if (cfg && cfg.value) validPassword = cfg.value;
      }

      if (password !== validPassword) {
        return res.status(401).json({ success: false, message: 'Mật khẩu xác nhận không chính xác!' });
      }

      const totalTickets = qty10k + qty20k + qty50k;
      if (totalTickets <= 0) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập số lượng phiếu quay vòng hợp lệ (> 0 tờ)!' });
      }

      const totalVnd = (qty10k * 10000) + (qty20k * 20000) + (qty50k * 50000);

      const newRecord = {
        qty_10k: qty10k,
        qty_20k: qty20k,
        qty_50k: qty50k,
        total_vnd: totalVnd,
        note: note,
        created_at: new Date().toISOString()
      };

      if (supabase) {
        const { data, error } = await supabase
          .from('ticket_circulations')
          .insert([newRecord])
          .select()
          .single();

        if (error) {
          console.error('Lỗi Supabase khi thêm ticket_circulations:', error);
          return res.status(500).json({ 
            success: false, 
            message: `Lỗi Supabase: ${error.message}. Hãy chắc chắn bạn đã chạy script tạo bảng ticket_circulations!` 
          });
        }
        return res.status(201).json({ success: true, circulation: data });
      } else {
        newRecord.id = 'circ_' + Date.now();
        localCirculations.unshift(newRecord);
        return res.status(201).json({ success: true, circulation: newRecord });
      }
    } catch (err) {
      console.error('Error creating ticket circulation:', err);
      return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi lưu đợt quay vòng phiếu: ' + err.message });
    }
  }

  // 3. DELETE - Xóa một đợt nạp quay vòng (Mật khẩu 'trang@2026')
  if (req.method === 'DELETE') {
    try {
      const body = req.body || req.query || {};
      const { id, password } = body;

      let validPassword = 'trang@2026';
      if (supabase) {
        const { data: cfg } = await supabase
          .from('app_configs')
          .select('value')
          .eq('key', 'booth_pin')
          .single();
        if (cfg && cfg.value) validPassword = cfg.value;
      }

      if (String(password).trim() !== validPassword) {
        return res.status(401).json({ success: false, message: 'Mật khẩu xác nhận không chính xác!' });
      }
      if (!id) {
        return res.status(400).json({ success: false, message: 'Thiếu ID đợt quay vòng cần xóa' });
      }

      if (supabase) {
        const { error } = await supabase
          .from('ticket_circulations')
          .delete()
          .eq('id', id);

        if (error) throw error;
        return res.status(200).json({ success: true, message: 'Đã xóa đợt quay vòng phiếu thành công' });
      } else {
        localCirculations = localCirculations.filter(c => c.id !== id);
        return res.status(200).json({ success: true, message: 'Đã xóa đợt quay vòng phiếu thành công' });
      }
    } catch (err) {
      console.error('Error deleting ticket circulation:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi xóa đợt quay vòng: ' + err.message });
    }
  }

  return res.status(405).json({ success: false, message: 'Method Not Allowed' });
};
