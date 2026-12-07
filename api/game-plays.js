// api/game-plays.js - Quản lý lượt ném vòng (PIC Check-in & Atomic Redeem All)
const { supabase, getEmployees } = require('./_supabase');

let localPlays = [];

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const employees = getEmployees();

  // 1. GET - Tra cứu realtime thông tin & số dư lượt ném của GenID
  if (req.method === 'GET') {
    try {
      const genId = String(req.query.genId || '').trim();
      if (!genId) {
        return res.status(400).json({ success: false, message: 'Vui lòng cung cấp GenID' });
      }

      // Tra cứu nhân viên
      let employee = employees[genId];
      if (!employee) {
        const keys = Object.keys(employees);
        const matchKey = keys.find(k => k.toLowerCase() === genId.toLowerCase() || parseInt(k, 10) === parseInt(genId, 10));
        if (matchKey) employee = employees[matchKey];
      }

      let totalGranted = 0;
      let totalUsed = 0;

      if (supabase) {
        // Lấy tổng lượt cấp từ transactions
        const { data: sales, error: salesErr } = await supabase
          .from('transactions')
          .select('granted_plays, employee_name, department')
          .eq('gen_id', genId)
          .eq('is_deleted', false);

        if (salesErr) throw salesErr;

        if (sales && sales.length > 0) {
          totalGranted = sales.reduce((acc, cur) => acc + (cur.granted_plays || 0), 0);
          if (!employee) {
            employee = {
              genId: genId,
              name: sales[0].employee_name || 'Nhân viên SEHC',
              department: sales[0].department || 'SEHC'
            };
          }
        }

        // Lấy tổng lượt đã dùng từ game_plays
        const { data: plays, error: playsErr } = await supabase
          .from('game_plays')
          .select('used_plays')
          .eq('gen_id', genId);

        if (playsErr) throw playsErr;
        if (plays && plays.length > 0) {
          totalUsed = plays.reduce((acc, cur) => acc + (cur.used_plays || 0), 0);
        }
      } else {
        // Fallback local
        const sales = (global.localSales || []).filter(s => s.gen_id === genId && !s.is_deleted);
        totalGranted = sales.reduce((acc, cur) => acc + (cur.granted_plays || 0), 0);
        const plays = localPlays.filter(p => p.gen_id === genId);
        totalUsed = plays.reduce((acc, cur) => acc + (cur.used_plays || 0), 0);
      }

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: `Không tìm thấy thông tin nhân viên có GenID: ${genId}`
        });
      }

      const remainingPlays = Math.max(0, totalGranted - totalUsed);

      // Disable HTTP caching for realtime freshness across lines
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

      return res.status(200).json({
        success: true,
        employee,
        totalGranted,
        totalUsed,
        remainingPlays,
        serverTime: Date.now()
      });
    } catch (err) {
      console.error('Error fetching game plays:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi tra cứu lượt ném vòng' });
    }
  }

  // 2. POST - Xác nhận sử dụng toàn bộ lượt ném vòng (Atomic Redeem All)
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const genId = String(body.genId || '').trim();
      const note = body.note || 'Sử dụng tại gian game Ném Vòng';

      if (!genId) {
        return res.status(400).json({ success: false, message: 'Thiếu GenID nhân viên' });
      }

      // Kiểm tra số dư lượt ném hiện tại
      let totalGranted = 0;
      let totalUsed = 0;

      if (supabase) {
        const { data: sales, error: sErr } = await supabase
          .from('transactions')
          .select('granted_plays')
          .eq('gen_id', genId)
          .eq('is_deleted', false);

        if (sErr) throw sErr;
        if (sales) {
          totalGranted = sales.reduce((acc, cur) => acc + (cur.granted_plays || 0), 0);
        }

        const { data: plays, error: pErr } = await supabase
          .from('game_plays')
          .select('used_plays')
          .eq('gen_id', genId);

        if (pErr) throw pErr;
        if (plays) {
          totalUsed = plays.reduce((acc, cur) => acc + (cur.used_plays || 0), 0);
        }
      } else {
        const sales = (global.localSales || []).filter(s => s.gen_id === genId && !s.is_deleted);
        totalGranted = sales.reduce((acc, cur) => acc + (cur.granted_plays || 0), 0);
        const plays = localPlays.filter(p => p.gen_id === genId);
        totalUsed = plays.reduce((acc, cur) => acc + (cur.used_plays || 0), 0);
      }

      const remainingBefore = totalGranted - totalUsed;
      if (remainingBefore <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Nhân viên đã hết lượt ném vòng!'
        });
      }

      // MẶC ĐỊNH HOẶC CHỈ ĐỊNH: Dùng HẾT TẤT CẢ lượt ném đang có
      const usedCount = (body.redeemAll || body.usedPlays === 'all' || !body.usedPlays)
        ? remainingBefore 
        : Math.min(remainingBefore, parseInt(body.usedPlays, 10) || remainingBefore);

      const newPlay = {
        gen_id: genId,
        used_plays: usedCount,
        played_at: new Date().toISOString(),
        operator_note: note
      };

      if (supabase) {
        const { data, error } = await supabase
          .from('game_plays')
          .insert([newPlay])
          .select()
          .single();

        if (error) throw error;
      } else {
        newPlay.id = 'gp_' + Date.now();
        localPlays.push(newPlay);
      }

      const remainingAfter = Math.max(0, remainingBefore - usedCount);

      return res.status(201).json({
        success: true,
        message: `Đã xác nhận sử dụng toàn bộ ${usedCount} lượt ném vòng thành công!`,
        genId,
        usedCount,
        remainingPlays: remainingAfter
      });
    } catch (err) {
      console.error('Error redeeming game play:', err);
      return res.status(500).json({ success: false, message: 'Lỗi khi ghi nhận sử dụng lượt ném' });
    }
  }

  return res.status(405).json({ success: false, message: 'Method Not Allowed' });
};
