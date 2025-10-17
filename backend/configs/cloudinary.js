const cloudinary = require('cloudinary').v2;

// Cấu hình Cloudinary với thông tin từ biến môi trường
cloudinary.config({
  cloud_name: 'di4higxxz',
  api_key: '571261446756753',
  api_secret: 'mFYOApkrxnibF7XiMHcpaAcFXHQ'
});

module.exports = cloudinary;