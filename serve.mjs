import http from 'node:http'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
const root=process.argv[2]==='dist'?'dist':'.'
const arg=process.argv.indexOf('--port')
const port=Number(process.env.PORT||(arg>0?process.argv[arg+1]:5173))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.ttf':'font/ttf','.txt':'text/plain'}
http.createServer(async(req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html'
 if(!/^(index\.html|style\.css|(reader|game|data|match)\.js|art\/[\w.-]+\.(ttf|webp|txt))$/.test(file)){res.writeHead(404);res.end();return}
 try{const data=await readFile(path.join(root,file));res.writeHead(200,{'Content-Type':mime[path.extname(file)]});res.end(data)}
 catch{res.writeHead(404);res.end()}
}).listen(port,'0.0.0.0',()=>console.log('Quest17 http://localhost:'+port))
