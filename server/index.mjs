import {createServer} from 'node:http';
import {createGenieHandler} from './genie.mjs';
const handler=createGenieHandler();
const port=Number(process.env.PORT||3002);
createServer((req,res)=>{if(new URL(req.url,'http://localhost').pathname!=='/api/genie'){res.writeHead(404,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Not found'}));}return handler(req,res);}).listen(port,'127.0.0.1',()=>console.log(`AI Genie backend running on http://localhost:${port}/api/genie`));
