// api/_supabase.js - Helper kết nối Supabase
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Hỗ trợ cả tên biến chữ hoa và chữ thường trên Vercel
const SUPABASE_URL = process.env.SUPABASE_URL || 
                     process.env.supabase_url || 
                     'https://cszvohvkqlciltvvesxr.supabase.co';

const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 
                     process.env.supabase_service_role_key || 
                     process.env.SUPABASE_KEY || 
                     process.env.supabase_key || 
                     process.env.SUPABASE_ANON_KEY || 
                     process.env.supabase_anon_key || '';

let supabase = null;
if (SUPABASE_URL && SUPABASE_KEY) {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } catch (err) {
    console.error('Lỗi khi khởi tạo Supabase Client trên backend:', err);
  }
}

// Danh mục cố định 7 gian hàng kèm Trưởng gian và SĐT
const BOOTHS = [
  { id: 1, department: 'Quality Management G', boothName: 'CS Home', leaderName: 'Nguyễn Thị Ngọc Hân', phone: '0775850295' },
  { id: 2, department: 'VD Facility G', boothName: 'Happy Beginning', leaderName: 'Nguyễn Thị Hạnh', phone: '0902479171' },
  { id: 3, department: 'DA S/W R&D G', boothName: 'Mlem Station', leaderName: 'Nguyễn Ngọc Đường', phone: '0349519794' },
  { id: 4, department: 'V/C Quality Assurance G', boothName: 'Chua lè chua lét', leaderName: 'Nguyễn Văn Chinh', phone: '0902941186' },
  { id: 5, department: 'REF & W/M Quality Assurance G', boothName: 'Tiệm trà và ăn vặt Tỷ phú', leaderName: 'Nguyễn Thị Vân Anh', phone: '0347466587' },
  { id: 6, department: 'REF Production G', boothName: 'Tiệm trà Teddy', leaderName: 'Nguyễn Văn Phúc', phone: '0949146771' },
  { id: 7, department: 'Living Production G', boothName: 'Công chúa tóc mây', leaderName: 'Nguyễn Quang Sang', phone: '0385443873' }
];

// Cache danh sách nhân viên
let employeesCache = null;
function getEmployees() {
  if (employeesCache) return employeesCache;
  const candidatePaths = [
    path.join(process.cwd(), 'employees.json'),
    path.join(__dirname, '..', 'employees.json'),
    path.join(__dirname, 'employees.json')
  ];

  for (const p of candidatePaths) {
    try {
      if (fs.existsSync(p)) {
        employeesCache = JSON.parse(fs.readFileSync(p, 'utf-8'));
        break;
      }
    } catch (err) {}
  }

  if (!employeesCache) {
    employeesCache = {};
  }
  return employeesCache;
}

module.exports = {
  supabase,
  SUPABASE_URL,
  SUPABASE_KEY,
  BOOTHS,
  getEmployees
};
