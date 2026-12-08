// api/booth-revenues.js - Quản lý báo cáo doanh thu 7 gian hàng
const { supabase, BOOTHS } = require('./_supabase');

let localRevenues = [];

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET - Lấy danh sách doanh thu các gian hàng & danh mục 7 gian
  if (req.method === 'GET') {
    try {
      if (supabase) {
        const { data, error } = await supabase
          .from('booth_revenues')
          .select('*')
          .eq('is_deleted', false)
          .order('created_at', { ascending: false });

        if (error) throw error;
        return res.status(200).json({ success: true, booths: BOOTHS, revenues: data || [] });
      } else {
        const active = localRevenues.filter(r => !r.is_deleted);
        return res.status(200).json({ success: true, booths: BOOTHS, revenues: active });
      }
    } catch (err) {
      console.error('Error fetching booth revenues:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi tải dữ liệu doanh thu gian hàng' });
    }
  }

  // 2. POST - Thêm báo cáo doanh thu gian hàng
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const boothId = parseInt(body.boothId, 10);
      const reporterPic = String(body.reporterPic || body.reporterName || '').trim();
      const leaderName = String(body.leaderName || '').trim();
      const leaderPhone = String(body.leaderPhone || '').trim();
      const qty10k = Math.max(0, parseInt(body.qty10k, 10) || 0);
      const qty20k = Math.max(0, parseInt(body.qty20k, 10) || 0);
      const qty50k = Math.max(0, parseInt(body.qty50k, 10) || 0);

      const booth = BOOTHS.find(b => b.id === boothId);
      if (!booth) {
        return res.status(400).json({ success: false, message: 'Gian hàng không hợp lệ (Phải từ 1 đến 7)' });
      }
      if (!leaderName) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập tên trưởng gian hàng!' });
      }
      if (!leaderPhone) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập số điện thoại trưởng gian hàng!' });
      }
      if (!reporterPic) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn PIC nhập báo cáo!' });
      }

      const totalVnd = (qty10k * 10000) + (qty20k * 20000) + (qty50k * 50000);
      if (totalVnd <= 0) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập số lượng phiếu hợp lệ (> 0đ)' });
      }

      const newReport = {
        booth_id: booth.id,
        booth_name: booth.boothName,
        department: booth.department,
        leader_name: leaderName,
        leader_phone: leaderPhone,
        reporter_pic: reporterPic,
        reporter_name: reporterPic,
        qty_10k: qty10k,
        qty_20k: qty20k,
        qty_50k: qty50k,
        total_vnd: totalVnd,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_deleted: false
      };

      if (supabase) {
        const { data, error } = await supabase
          .from('booth_revenues')
          .insert([newReport])
          .select()
          .single();

        if (error) {
          console.error('Supabase insert error:', error);
          return res.status(500).json({ success: false, message: `Lỗi Supabase: ${error.message}` });
        }
        return res.status(201).json({ success: true, revenue: data });
      } else {
        newReport.id = 'rev_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
        localRevenues.unshift(newReport);
        return res.status(201).json({ success: true, revenue: newReport });
      }
    } catch (err) {
      console.error('Error creating booth revenue report:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi lưu doanh thu gian hàng' });
    }
  }

  // 3. PUT/PATCH - Chỉnh sửa doanh thu (Yêu cầu PIN 'trang@2026')
  if (req.method === 'PUT' || req.method === 'PATCH') {
    try {
      const body = req.body || {};
      const { id, pin } = body;

      if (!pin || String(pin).trim() !== 'trang@2026') {
        return res.status(401).json({ success: false, message: 'Mã PIN không chính xác. Vui lòng thử lại!' });
      }
      if (!id) {
        return res.status(400).json({ success: false, message: 'Thiếu ID báo cáo cần sửa' });
      }

      const qty10k = Math.max(0, parseInt(body.qty10k, 10) || 0);
      const qty20k = Math.max(0, parseInt(body.qty20k, 10) || 0);
      const qty50k = Math.max(0, parseInt(body.qty50k, 10) || 0);
      const reporterPic = String(body.reporterPic || body.reporterName || '').trim();
      const leaderName = String(body.leaderName || '').trim();
      const leaderPhone = String(body.leaderPhone || '').trim();
      const totalVnd = (qty10k * 10000) + (qty20k * 20000) + (qty50k * 50000);

      const updates = {
        qty_10k: qty10k,
        qty_20k: qty20k,
        qty_50k: qty50k,
        total_vnd: totalVnd,
        updated_at: new Date().toISOString()
      };
      if (reporterPic) {
        updates.reporter_pic = reporterPic;
        updates.reporter_name = reporterPic;
      }
      if (leaderName) updates.leader_name = leaderName;
      if (leaderPhone) updates.leader_phone = leaderPhone;

      if (body.boothId) {
        const b = BOOTHS.find(item => item.id === parseInt(body.boothId, 10));
        if (b) {
          updates.booth_id = b.id;
          updates.booth_name = b.boothName;
          updates.department = b.department;
        }
      }

      if (supabase) {
        const { data, error } = await supabase
          .from('booth_revenues')
          .update(updates)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return res.status(200).json({ success: true, revenue: data });
      } else {
        const idx = localRevenues.findIndex(r => r.id === id);
        if (idx !== -1) {
          localRevenues[idx] = { ...localRevenues[idx], ...updates };
          return res.status(200).json({ success: true, revenue: localRevenues[idx] });
        }
        return res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo doanh thu' });
      }
    } catch (err) {
      console.error('Error updating booth revenue:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi cập nhật doanh thu gian hàng' });
    }
  }

  // 4. DELETE - Xóa báo cáo doanh thu (Yêu cầu PIN 'trang@2026')
  if (req.method === 'DELETE') {
    try {
      const body = req.body || req.query || {};
      const { id, pin } = body;

      if (!pin || String(pin).trim() !== 'trang@2026') {
        return res.status(401).json({ success: false, message: 'Mã PIN không chính xác. Vui lòng thử lại!' });
      }
      if (!id) {
        return res.status(400).json({ success: false, message: 'Thiếu ID báo cáo cần xóa' });
      }

      if (supabase) {
        const { error } = await supabase
          .from('booth_revenues')
          .update({ is_deleted: true, updated_at: new Date().toISOString() })
          .eq('id', id);

        if (error) throw error;
        return res.status(200).json({ success: true, message: 'Đã xóa báo cáo doanh thu thành công' });
      } else {
        const itm = localRevenues.find(r => r.id === id);
        if (itm) itm.is_deleted = true;
        return res.status(200).json({ success: true, message: 'Đã xóa báo cáo doanh thu thành công' });
      }
    } catch (err) {
      console.error('Error deleting booth revenue:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi xóa báo cáo doanh thu' });
    }
  }

  return res.status(405).json({ success: false, message: 'Method Not Allowed' });
};
