// Serve only the six credited archival photographs used by this StoryHub.
// No arbitrary upstream URLs, cookies, student data, or forwarded request headers.
const images = Object.freeze({
  "tiller": "https://upload.wikimedia.org/wikipedia/commons/d/df/Tiller-Dancing-Girls%2C_ca._1920.webp",
  "scopes": "https://upload.wikimedia.org/wikipedia/commons/6/65/John_t_scopes.jpg",
  "prohibition": "https://upload.wikimedia.org/wikipedia/commons/b/b8/Prohibition_agents_destroying_barrels_of_alcohol_%28United_States%2C_prohibition_era%29.jpg",
  "harlem": "https://upload.wikimedia.org/wikipedia/commons/7/70/UNIA_parade_in_Harlem%2C_1920.jpg",
  "hughes": "https://upload.wikimedia.org/wikipedia/commons/5/5e/Langston_Hughes_%281901-1967%29_portrait.jpg",
  "hurston": "https://upload.wikimedia.org/wikipedia/commons/4/48/Zora_Neale_Hurston_ca_1930.jpg"
});
const cache = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400';
export async function handler(event) {
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'HEAD') return { statusCode:405, headers:{Allow:'GET, HEAD'}, body:'' };
  const id = event.queryStringParameters?.id || '';
  if (!Object.hasOwn(images,id)) return {statusCode:404,body:'Photo not found'};
  try {
    const upstream = await fetch(images[id],{redirect:'error',signal:AbortSignal.timeout(8000),headers:{'User-Agent':'GrantDesk StoryHub archival classroom images (https://grant-desk.com)','Accept':'image/webp,image/jpeg,image/*'}});
    if (!upstream.ok) throw new Error('upstream status '+upstream.status);
    const type=upstream.headers.get('content-type')?.split(';')[0];
    if (type !== 'image/jpeg' && type !== 'image/webp') throw new Error('invalid media type');
    const length=Number(upstream.headers.get('content-length') || 0);
    if(length>4000000) throw new Error('image too large');
    const buffer=Buffer.from(await upstream.arrayBuffer());
    if(buffer.length>4000000 || buffer.length<100) throw new Error('invalid image size');
    const valid=type==='image/jpeg'?buffer[0]===255&&buffer[1]===216:buffer.toString('ascii',0,4)==='RIFF'&&buffer.toString('ascii',8,12)==='WEBP';
    if(!valid)throw new Error('invalid image format');
    return {statusCode:200,headers:{'Content-Type':type,'Cache-Control':cache,'X-Content-Type-Options':'nosniff'},body:event.httpMethod==='HEAD'?'':buffer.toString('base64'),isBase64Encoded:event.httpMethod!=='HEAD'};
  } catch {
    return {statusCode:503,headers:{'Cache-Control':'no-store','Retry-After':'60'},body:'Archival photograph temporarily unavailable'};
  }
}
