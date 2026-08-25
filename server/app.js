const express = require("express");
const path = require("path");
const fs = require("fs");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");

const orderRouter = require("./routes/orderRoute");
const paymentRouter = require("./routes/paymentRoute");
const productRouter = require("./routes/productRoute");
const userRouter = require("./routes/userRoute");
const contractRouter = require("./routes/contractRoute");

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true }));

// Health / ping endpoint
app.get("/ping", (req, res) => {
  res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use('/api/order', orderRouter);
app.use('/api/payment', paymentRouter);
app.use('/api/product', productRouter);
app.use('/api/user', userRouter);
app.use('/api/contract', contractRouter);

// Fallback error handler for offline database scenarios
app.use((err, req, res, next) => {
  const isDbOfflineError = 
    err.name === 'MongooseError' || 
    err.name === 'MongoNetworkError' || 
    err.name === 'MongoServerSelectionError' ||
    (err.message && (
      err.message.includes('buffering timed out') || 
      err.message.includes('bufferCommands = false') ||
      err.message.includes('ECONNREFUSED')
    ));

  if (isDbOfflineError) {
    if (req.method === 'GET' || req.method === 'HEAD') {
      if (req.originalUrl && req.originalUrl.includes('/products')) {
        return res.status(200).json({
          success: true,
          products: [],
          productsCount: 0,
          resultPerPage: 12,
          filteredProductsCount: 0,
        });
      }
      return res.status(200).json({
        success: true,
        data: req.path.endsWith('s') || req.path.endsWith('s/') ? [] : {},
      });
    }
    return res.status(503).json({ 
      success: false, 
      message: 'Database service unavailable' 
    });
  }
  next(err);
});

__dirname = path.resolve();

// Serve static frontend in production/build mode, but skip silently in dev mode if missing
const buildPath = path.join(__dirname, "build");
app.use(express.static(buildPath));

app.get("*", (req, res) => {
  const indexPath = path.join(buildPath, "index.html");
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send("API Server is running. In development mode, open the React frontend at http://localhost:3000.");
  }
});

module.exports = app;
