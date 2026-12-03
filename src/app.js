
const express = require('express');
const os = require('os');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const notesRouter = require('./routes/notes');
const authRouter = require('./routes/auth');

mongoose.set('sanitizeFilter', true);

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(express.json({ limit: '100kb' }));

// Giới hạn đăng nhập và đăng ký: 20 yêu cầu / 15 phút
app.use('/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20
}));

// API đăng ký và đăng nhập
app.use('/auth', authRouter);

// Route kiểm tra API từ bài 1
app.get('/', (req, res) => {
  res.json({
    message: 'Xin chào từ đám mây!',
    host: os.hostname(),
    platform: `${os.type()} ${os.release()}`,
    cpus: os.cpus().length,
    memoryGB: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
    uptimeSec: Math.round(os.uptime()),
    time: new Date().toISOString()
  });
});

// Router CRUD ghi chú từ bài 3, nay yêu cầu JWT
app.use('/notes', notesRouter);

// Middleware xử lý lỗi (phải đặt cuối cùng)
app.use((err, req, res, next) => {
  console.error(err);

  const clientError =
    ['ValidationError', 'CastError'].includes(err.name) ||
    err.code === 'LIMIT_FILE_SIZE';

  res.status(clientError ? 400 : 500).json({
    error: err.message
  });
});

module.exports = app;
