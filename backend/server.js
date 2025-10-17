var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var cors = require('cors');

// Khởi tạo app
var app = express();
const port = process.env.PORT || 3000;

app.use(cors({
  origin: ['http://localhost:3002', 'http://localhost:3001', 'http://localhost:8081'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));


const cloudinary = require('./configs/cloudinary.js');
const {CloudinaryStorage} = require('multer-storage-cloudinary');
const multer = require('multer');

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'imgiphoneaccessories',
    format: async (req, file) => 'png',
    public_id: (req, file) => Date.now() + '-' + file.originalname.split('.')[0],
  },
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ cho phép định dạng ảnh JPG, PNG, JPEG!'), false);
    }
  }
});
module.exports.upload = upload;

const cartdetailsRoute = require('./routes/cartdetailsRoute.js');
const cartsRoutes = require('./routes/cartRoute.js');
const categoriesRoute = require('./routes/categoriesRoute.js');
const orderdetailsRoute = require('./routes/orderdetailsRoute.js');
const ordersRoute = require('./routes/ordersRoute.js');
const productsRoute = require('./routes/productsRoute.js');
const promotionsRoute = require('./routes/promotionsRoute.js');
const reviewsRoute = require('./routes/reviewsRoute.js');
const usersRoutes = require('./routes/usersRoute.js');
const promotionDetailsRoute = require('./routes/promotionDetailsRoute.js');

app.use('/cartdetails', cartdetailsRoute);
app.use('/carts', cartsRoutes);
app.use('/categories', categoriesRoute);
app.use('/orderdetails', orderdetailsRoute);
app.use('/orders', ordersRoute);
app.use('/products', productsRoute);
app.use('/promotions', promotionsRoute);
app.use('/reviews', reviewsRoute);
app.use('/users', usersRoutes);
app.use('/promotion-details', promotionDetailsRoute);

app.get('/', (req, res) => {
  res.status(200).send(`
    <!DOCTYPE html>
    <html lang="vi">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>API Server</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background: #f5f5f5;
          color: #333;
        }
        .container {
          background: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        h1 { color: #007bff; }
        .status { color: #28a745; font-weight: bold; }
        .endpoint {
          background: #e9ecef;
          padding: 10px;
          margin: 10px 0;
          border-left: 5px solid #007bff;
          border-radius: 5px;
          font-family: monospace;
          color: #555;
        }
        ul { list-style-type: none; padding: 0; }
        li { margin-bottom: 5px; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚀 API iPhone Accessories</h1>
        <p class="status">✅ Server đang chạy</p>
        <h2>📌 Các endpoint chính:</h2>
        <ul>
          <li><div class="endpoint">GET /products</div></li>
          <li><div class="endpoint">POST /products (cần Multer upload)</div></li>
          <li><div class="endpoint">GET /categories</div></li>
          <li><div class="endpoint">GET /users</div></li>
          <li><div class="endpoint">GET /carts</div></li>
          <li><div class="endpoint">GET /orders</div></li>
          <li><div class="endpoint">GET /promotions</div></li>
          <li><div class="endpoint">GET /reviews</div></li>
          <li><div class="endpoint">... (và các POST, PUT, DELETE tương ứng)</div></li>
        </ul>
        <p>Để bắt đầu, hãy gửi yêu cầu đến các endpoint trên!</p>
      </div>
    </body>
    </html>
  `);
});

// Catch 404 và chuyển tiếp đến error handler
app.use(function(req, res, next) {
  const err = new Error('Không tìm thấy tài nguyên (404 Not Found)');
  err.status = 404;
  next(err);
});

// Error handler tổng quát
app.use(function(err, req, res, next) {
  // Chỉ cung cấp chi tiết lỗi trong môi trường development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // Log lỗi ra console
  console.error(err);

  // Gửi response lỗi về client
  res.status(err.status || 500);
  res.json({
    message: err.message,
    error: req.app.get('env') === 'development' ? err : {}
  });
});

app.listen(port, () => {
  console.log(`✅ API chạy tại http://localhost:${port}`);
  console.log(`Frontend của bạn có thể truy cập từ: http://localhost:3002, http://localhost:3001 và http://localhost:8081`);
});

module.exports = app;