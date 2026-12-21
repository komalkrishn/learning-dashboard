import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath,URL} from 'node:url';
export default defineConfig({plugins:[react()],base:'./',resolve:{alias:{'@':fileURLToPath(new URL('.',import.meta.url))}},server:{host:'0.0.0.0',port:4173,allowedHosts:['terminal.local'],proxy:{'/api/genie':{target:'http://127.0.0.1:3002',changeOrigin:true}}},preview:{proxy:{'/api/genie':{target:'http://127.0.0.1:3002',changeOrigin:true}}},build:{outDir:'dist-local',chunkSizeWarningLimit:1200}});
