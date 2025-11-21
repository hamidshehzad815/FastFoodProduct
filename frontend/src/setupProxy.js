const { createProxyMiddleware } = require("http-proxy-middleware");

module.exports = function (app) {
  // Only proxy when running on localhost
  if (process.env.NODE_ENV === "development") {
    app.use(
      "/api",
      createProxyMiddleware({
        target: "http://localhost:3500",
        changeOrigin: true,
      })
    );
  }
};
