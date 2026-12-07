// api/dashboard.js - Thống kê realtime, Leaderboard & Ranking gian hàng
const { supabase, BOOTHS } = require('./_supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  try {
    let sales = [];
    let revenues = [];
    let plays = [];

    if (supabase) {
      const [salesRes, revsRes, playsRes] = await Promise.all([
        supabase.from('transactions').select('*').eq('is_deleted', false),
        supabase.from('booth_revenues').select('*').eq('is_deleted', false),
        supabase.from('game_plays').select('*')
      ]);

      if (salesRes.error) throw salesRes.error;
      if (revsRes.error) throw revsRes.error;
      if (playsRes.error) throw playsRes.error;

      sales = salesRes.data || [];
      revenues = revsRes.data || [];
      plays = playsRes.data || [];
    } else {
      sales = (global.localSales || []).filter(s => !s.is_deleted);
      revenues = (global.localRevenues || []).filter(r => !r.is_deleted);
      plays = global.localPlays || [];
    }

    // 1. Tổng tiền bán phiếu & phân bổ phương thức
    let totalSalesVnd = 0;
    let cashVnd = 0;
    let transferVnd = 0;
    let totalGrantedPlays = 0;

    // Leaderboard nhân viên mua phiếu
    const empMap = {};

    sales.forEach(s => {
      const v = Number(s.total_vnd || 0);
      const p = Number(s.granted_plays || 0);
      totalSalesVnd += v;
      totalGrantedPlays += p;

      if (s.payment_method === 'transfer') {
        transferVnd += v;
      } else {
        cashVnd += v;
      }

      if (!empMap[s.gen_id]) {
        empMap[s.gen_id] = {
          genId: s.gen_id,
          name: s.employee_name,
          department: s.department,
          totalVnd: 0,
          grantedPlays: 0,
          txCount: 0
        };
      }
      empMap[s.gen_id].totalVnd += v;
      empMap[s.gen_id].grantedPlays += p;
      empMap[s.gen_id].txCount += 1;
    });

    const leaderboard = Object.values(empMap)
      .sort((a, b) => b.totalVnd - a.totalVnd)
      .slice(0, 20); // Top 20

    // 2. Tổng số lượt ném đã chơi
    const totalUsedPlays = plays.reduce((acc, cur) => acc + (Number(cur.used_plays) || 0), 0);

    // 3. Doanh thu 7 gian hàng & Ranking
    const boothRevenueMap = {};
    BOOTHS.forEach(b => {
      boothRevenueMap[b.id] = {
        boothId: b.id,
        boothName: b.boothName,
        department: b.department,
        totalRevenueVnd: 0,
        qty10k: 0,
        qty20k: 0,
        qty50k: 0,
        reportCount: 0
      };
    });

    let totalBoothRevenueVnd = 0;
    revenues.forEach(r => {
      const bId = r.booth_id;
      const v = Number(r.total_vnd || 0);
      totalBoothRevenueVnd += v;

      if (boothRevenueMap[bId]) {
        boothRevenueMap[bId].totalRevenueVnd += v;
        boothRevenueMap[bId].qty10k += Number(r.qty_10k || 0);
        boothRevenueMap[bId].qty20k += Number(r.qty_20k || 0);
        boothRevenueMap[bId].qty50k += Number(r.qty_50k || 0);
        boothRevenueMap[bId].reportCount += 1;
      }
    });

    // Sắp xếp ranking theo doanh thu giảm dần
    const boothRanking = Object.values(boothRevenueMap)
      .sort((a, b) => b.totalRevenueVnd - a.totalRevenueVnd)
      .map((b, idx) => ({ ...b, rank: idx + 1 }));

    // 4. Tiền quyên góp (20% từ tổng doanh thu các gian hàng)
    const donationVnd = Math.round(totalBoothRevenueVnd * 0.2);

    return res.status(200).json({
      success: true,
      data: {
        totalSalesVnd,
        cashVnd,
        transferVnd,
        totalGrantedPlays,
        totalUsedPlays,
        totalBoothRevenueVnd,
        donationVnd,
        leaderboard,
        boothRanking,
        updatedAt: new Date().toISOString()
      }
    });
  } catch (err) {
    console.error('Error in dashboard stats:', err);
    return res.status(500).json({ success: false, message: 'Lỗi khi tổng hợp thống kê Dashboard' });
  }
};