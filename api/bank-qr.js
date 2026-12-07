// api/bank-qr.js - Phục vụ ảnh QR chuyển khoản
const fs = require('fs');
const path = require('path');

module.exports = async (req, res) => {
  const qrPath = path.join(process.cwd(), 'bank-qr.png');
  if (fs.existsSync(qrPath)) {
    const img = fs.readFileSync(qrPath);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(img);
  } else {
    return res.status(404).json({ success: false, message: 'bank-qr.png not found' });
  }
};