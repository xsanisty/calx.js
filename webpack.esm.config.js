const path = require('path');
const webpack = require('webpack');

/**
 * Node only reads a .js file as a module when it can detect that, .mjs always works.
 * Browsers keep using calx.esm.js, not every server sends .mjs as JavaScript.
 */
class CopyAsMjsPlugin {
  apply(compiler) {
    compiler.hooks.thisCompilation.tap('CopyAsMjsPlugin', compilation => {
      const stage = webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT;
      compilation.hooks.processAssets.tap({ name: 'CopyAsMjsPlugin', stage }, assets => {
        compilation.emitAsset('calx.mjs', assets['calx.esm.js'], { minimized: true });
      });
    });
  }
}

module.exports = {
  entry: './src/Calx.ts',
  mode: 'production',
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: {
          loader: 'ts-loader',
          options: {
            transpileOnly: true
          }
        },
        exclude: [
          /node_modules/,
          /legacy/,
          /oldsrc/,
          /dist/,
          /test/,
          /example.*\.ts$/
        ],
      },
    ],
  },
  resolve: {
    extensions: [ '.tsx', '.ts', '.js' ],
  },
  devtool: false,
  plugins: [
    new webpack.SourceMapDevToolPlugin({
      filename: 'calx.esm.js.map',
      exclude: ['vendor.js'],
    }),
    new CopyAsMjsPlugin()
  ],
  output: {
    filename: 'calx.esm.js',
    path: path.resolve(__dirname, './dist'),
    library: {
      type: 'module',
    },
  },
  experiments: {
    outputModule: true,
  },
};
