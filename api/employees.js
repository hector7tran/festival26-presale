// api/employees.js - Tra cứu danh sách nhân viên
const { getEmployees } = require('./_supabase');

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const genId = req.query.genId || (req.body && req.body.genId);
  const q = req.query.q || (req.body && req.body.q);

  const employees = getEmployees();

  if (genId) {
    const cleanId = String(genId).trim();
    // Try direct lookup or zero-padded/stripped lookup
    let emp = employees[cleanId];
    if (!emp) {
      // Find case-insensitive or stripped zeros
      const keys = Object.keys(employees);
      const matchKey = keys.find(k => k.toLowerCase() === cleanId.toLowerCase() || parseInt(k, 10) === parseInt(cleanId, 10));
      if (matchKey) emp = employees[matchKey];
    }

    if (emp) {
      return res.status(200).json({ success: true, employee: emp });
    } else {
      return res.status(404).json({ success: false, message: `Không tìm thấy nhân viên có GenID: ${cleanId}` });
    }
  }

  if (q) {
    const term = String(q).trim().toLowerCase();
    const results = [];
    for (const id in employees) {
      const emp = employees[id];
      if (emp.genId.toLowerCase().includes(term) || emp.name.toLowerCase().includes(term)) {
        results.push(emp);
        if (results.length >= 20) break;
      }
    }
    return res.status(200).json({ success: true, employees: results });
  }

  return res.status(400).json({ success: false, message: 'Vui lòng cung cấp genId hoặc từ khóa tìm kiếm q' });
};