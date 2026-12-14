
const express = require('express');
const os = require('os');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const notesRouter = require('./routes/notes');
const authRouter = require('./routes/auth');


const { register, metricsMiddleware } = require('./metrics');

mongoose.set('sanitizeFilter', true);

const app = express();

app.set('trust proxy', 1);

app.use(helmet());

// Thêm metricsMiddleware ngay sau helmet
app.use(metricsMiddleware);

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

// Health Check theo Lab 6
app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'up' : 'down',
    uptimeSec: Math.round(process.uptime()),
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'local'
  });
});

// Chỉ mở Metrics khi ENABLE_METRICS=true
if (process.env.ENABLE_METRICS === 'true') {
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
}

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
