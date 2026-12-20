import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
await build({entryPoints:['app/client/main.jsx'],bundle:true,jsx:'automatic',format:'esm',outfile:'dist/app.js',loader:{'.css':'css'},minify:true,sourcemap:false,define:{'process.env.NODE_ENV':'"production"'},logLevel:'info'});
await copyFile('app/client/index.html','dist/index.html');
