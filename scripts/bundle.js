import webpack from 'webpack';
import { resolve } from 'node:path';

webpack({
  mode: 'production',
  entry: './.build/client/main.js',
  output: { path: resolve('dist'), filename: 'app.js', clean: true },
}, (error, stats) => {
  if (error || stats.hasErrors()) {
    console.error(error || stats.toString({ all: false, errors: true }));
    process.exitCode = 1;
  } else {
    console.log('Built dist/app.js');
  }
});
