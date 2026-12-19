import{j as e}from"./jsx-runtime.BjG_zV1W.js";import{C as r}from"./CodeBlock.Bcc3t0Dn.js";import"./index.CKsxLMuf.js";import"./icons.CzqA0HrL.js";import"./i18n.CPZ-1t8X.js";import"./cache.uQL3LqyE.js";import"./observe.DzVP8UbD.js";import"./framework.LDraMcyK.js";import"./styles.O3hAFh47.js";import"./defaults.B6iMc8JS.js";const t=`import { createServer } from 'node:http';

const server = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'application/json' });
  response.end(JSON.stringify({ ok: true, path: request.url }));
});

server.listen(3000, () => console.log('listening on :3000'));`;function d(){return e.jsx(r,{code:t,language:"ts",title:"server.ts",lineNumbers:!0})}export{d as default};
