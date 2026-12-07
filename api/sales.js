// api/sales.js - Quản lý giao dịch bán phiếu
const { supabase, SUPABASE_KEY } = require('./_supabase');

let localSales = [];

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET - Lấy danh sách lịch sử bán phiếu
  if (req.method === 'GET') {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('transactions')
          .select('*')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false });

        if (error) throw error;
        return res.status(200).json({ success: true, sales: data || [], source: 'supabase' });
      } else {
        const active = localSales.filter(s => !s.is_deleted);
        return res.status(200).json({ 
          success: true, 
          sales: active, 
          source: 'local_memory',
          warning: 'Vercel chưa nhận SUPABASE_SERVICE_ROLE_KEY! Hãy Redeploy trên Vercel.' 
        });
      }
    } catch (err) {
      console.error('Error fetching sales:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi tải lịch sử bán phiếu: ' + err.message });
    }
  }

  // 2. POST - Tạo giao dịch bán phiếu mới
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const { genId, employeeName, department, note } = body;
      const qty10k = Math.max(0, parseInt(body.qty10k, 10) || 0);
      const qty20k = Math.max(0, parseInt(body.qty20k, 10) || 0);
      const qty50k = Math.max(0, parseInt(body.qty50k, 10) || 0);
      const paymentMethod = body.paymentMethod === 'transfer' ? 'transfer' : 'cash';
      const presale = (body.presale !== false && body.presale !== 'false');

      if (!genId || !employeeName) {
        return res.status(400).json({ success: false, message: 'Thiếu thông tin nhân viên (GenID / Tên)' });
      }

      const totalVnd = (qty10k * 10000) + (qty20k * 20000) + (qty50k * 50000);
      if (totalVnd <= 0) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập số lượng phiếu hợp lệ (> 0đ)' });
      }

      const grantedPlays = presale ? Math.floor(totalVnd / 300000) : 0;

      const newTransaction = {
        gen_id: String(genId).trim(),
        employee_name: String(employeeName).trim(),
        department: String(department || '').trim(),
        qty_10k: qty10k,
        qty_20k: qty20k,
        qty_50k: qty50k,
        total_vnd: totalVnd,
        granted_plays: grantedPlays,
        payment_method: paymentMethod,
        presale: presale,
        note: note || '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_deleted: false
      };

      if (supabase) {
        const { data, error } = await supabase
          .from('transactions')
          .insert([newTransaction])
          .select()
          .single();

        if (error) {
          console.error('Supabase insert error:', error);
          return res.status(500).json({ 
            success: false, 
            message: `Lỗi Supabase (${error.code || 'DB'}): ${error.message}. Hãy kiểm tra xem bạn đã chạy file supabase/schema.sql chưa!` 
          });
        }
        return res.status(201).json({ success: true, transaction: data, source: 'supabase' });
      } else {
        // Nếu không có Supabase key trên server Vercel
        return res.status(500).json({ 
          success: false, 
          message: 'Vercel chưa nhận được SUPABASE_SERVICE_ROLE_KEY! Sau khi thêm biến môi trường, bạn cần vào tab Deployments trên Vercel bấm Redeploy.' 
        });
      }
    } catch (err) {
      console.error('Error creating sale:', err);
      return res.status(500).json({ success: false, message: 'Lỗi máy chủ khi lưu giao dịch: ' + err.message });
    }
  }

  // 3. PUT/PATCH - Chỉnh sửa giao dịch (Cần mã PIN 134679)
  if (req.method === 'PUT' || req.method === 'PATCH') {
    try {
      const body = req.body || {};
      const { id, pin } = body;

      if (!pin || String(pin).trim() !== '134679') {
        return res.status(401).json({ success: false, message: 'Mã PIN không chính xác. Vui lòng thử lại!' });
      }
      if (!id) {
        return res.status(400).json({ success: false, message: 'Thiếu ID giao dịch cần sửa' });
      }

      const qty10k = Math.max(0, parseInt(body.qty10k, 10) || 0);
      const qty20k = Math.max(0, parseInt(body.qty20k, 10) || 0);
      const qty50k = Math.max(0, parseInt(body.qty50k, 10) || 0);
      const paymentMethod = body.paymentMethod === 'transfer' ? 'transfer' : 'cash';
      const presale = (body.presale !== false && body.presale !== 'false');
      const totalVnd = (qty10k * 10000) + (qty20k * 20000) + (qty50k * 50000);
      const grantedPlays = presale ? Math.floor(totalVnd / 300000) : 0;

      const updates = {
        qty_10k: qty10k,
        qty_20k: qty20k,
        qty_50k: qty50k,
        total_vnd: totalVnd,
        granted_plays: grantedPlays,
        payment_method: paymentMethod,
        presale: presale,
        updated_at: new Date().toISOString()
      };

      if (body.genId) updates.gen_id = String(body.genId).trim();
      if (body.employeeName) updates.employee_name = String(body.employeeName).trim();
      if (body.department) updates.department = String(body.department).trim();

      if (supabase) {
        const { data, error } = await supabase
          .from('transactions')
          .update(updates)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return res.status(200).json({ success: true, transaction: data });
      } else {
        return res.status(500).json({ success: false, message: 'Chưa cấu hình Supabase Key trên Vercel' });
      }
    } catch (err) {
      console.error('Error updating sale:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi cập nhật giao dịch: ' + err.message });
    }
  }

  // 4. DELETE - Xóa mềm giao dịch (Cần mã PIN 134679)
  if (req.method === 'DELETE') {
    try {
      const body = req.body || req.query || {};
      const { id, pin } = body;

      if (!pin || String(pin).trim() !== '134679') {
        return res.status(401).json({ success: false, message: 'Mã PIN không chính xác. Vui lòng thử lại!' });
      }
      if (!id) {
        return res.status(400).json({ success: false, message: 'Thiếu ID giao dịch cần xóa' });
      }

      if (supabase) {
        const { error } = await supabase
          .from('transactions')
          .update({ is_deleted: true, updated_at: new Date().toISOString() })
          .eq('id', id);

        if (error) throw error;
        return res.status(200).json({ success: true, message: 'Đã xóa giao dịch thành công' });
      } else {
        return res.status(500).json({ success: false, message: 'Chưa cấu hình Supabase Key trên Vercel' });
      }
    } catch (err) {
      console.error('Error deleting sale:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi xóa giao dịch: ' + err.message });
    }
  }

  return res.status(405).json({ success: false, message: 'Method Not Allowed' });
};
