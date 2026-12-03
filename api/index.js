const app = require('../src/app');
const { connectDB } = require('../src/db');

let ready;

module.exports = async (req, res) => {
  ready ??= connectDB(process.env.MONGODB_URI).catch((err) => {
    ready = undefined;
    throw err;
  });

  await ready;
  return app(req, res);
};

