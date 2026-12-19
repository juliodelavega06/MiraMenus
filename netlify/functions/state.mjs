import { getStore } from '@netlify/blobs';

const response = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});
const keys = new Set(['recipes','weeks','settings']);
const maxBytes = 700000;
function validate(kind, value) {
  if (kind === 'recipes') return Array.isArray(value) && value.length <= 1000 && value.every(x => x && typeof x.id === 'string' && typeof x.name === 'string' && x.name.length <= 200 && Array.isArray(x.ingredients));
  if (kind === 'weeks') return value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length <= 520;
  return value && typeof value === 'object' && !Array.isArray(value);
}
export default async (request) => {
  if (!['GET','PUT'].includes(request.method)) return response({error:'Méthode non acceptée'},405);
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  if (!keys.has(kind)) return response({error:'Type invalide'},400);
  try {
    const store = getStore('menus-famille');
    if (request.method === 'GET') {
      const saved = await store.get(kind, {type:'json', consistency:'strong'});
      return response({data: saved ?? null});
    }
    const body = await request.text();
    if (Buffer.byteLength(body,'utf8') > maxBytes) return response({error:'Données trop volumineuses'},413);
    const parsed = JSON.parse(body);
    if (!validate(kind, parsed)) return response({error:'Format de données incorrect'},400);
    await store.setJSON(kind, parsed);
    return response({ok:true});
  } catch (err) {
    console.error('menus API',err);
    return response({error:'Stockage Netlify momentanément indisponible'},500);
  }
};
