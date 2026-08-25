const webpack = require("webpack");

module.exports = function override(config) {
  const fallback = config.resolve.fallback || {};
  Object.assign(fallback, {
    crypto: require.resolve("crypto-browserify"),
    stream: require.resolve("stream-browserify"),
    assert: require.resolve("assert"),
    http: require.resolve("stream-http"),
    https: require.resolve("https-browserify"),
    os: require.resolve("os-browserify"),
    url: require.resolve("url"),
    "process/browser": require.resolve("process/browser"),
  });
  config.resolve.fallback = fallback;
  config.ignoreWarnings = [/Failed to parse source map/];
  config.plugins = (config.plugins || []).concat([
    new webpack.ProvidePlugin({
      process: "process/browser",
      Buffer: ["buffer", "Buffer"],
    }),
  ]);

  if (config.optimization) {
    if (process.env.DISABLE_MINIMIZER === 'true') {
      config.optimization.minimize = false;
    } else if (config.optimization.minimizer) {
      config.optimization.minimizer.forEach(plugin => {
        if (plugin.options && 'parallel' in plugin.options) {
          plugin.options.parallel = false;
        }
        if (plugin.options && plugin.options.terserOptions) {
          plugin.options.terserOptions.compress = {
            ...(plugin.options.terserOptions.compress || {}),
            inline: false,
          };
        }
      });
    }
  }

  return config;
};
