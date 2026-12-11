import { normalize } from './food-photo-groups.mjs';

export function plainText(value) {
  return String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/&#(\d+);/g, (_,n)=>String.fromCodePoint(Math.min(Number(n),0x10ffff)))
    .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim().slice(0,1200);
}

export function eligibleCommonsPhoto(page) {
  if (!Number.isSafeInteger(page.pageid) || page.pageid <= 0) return null;
  const info = page.imageinfo?.[0];
  if (!info || info.mime !== 'image/jpeg' || info.width < 480 || info.height < 240) return null;
  const meta = info.extmetadata ?? {};
  const get = key => plainText(meta[key]?.value);
  const licenseURL = get('LicenseUrl');
  if (!/^https?:\/\/(?:www\.)?creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)|publicdomain\/zero\/1\.0)\/?$/i.test(licenseURL)) return null;
  const text = normalize(`${page.title} ${get('ObjectName')} ${get('ImageDescription')} ${get('Categories')}`);
  if (/ai.generated|ai generated|stable diffusion|dall.e|midjourney|synthetic media|generated with|painting|illustration|drawing|engraving|diagram|screenshot|logo|toy food|plastic food|sculpture|nude|naked|breastfeeding|nursing mother|portrait|person eating|people eating|woman eating|man eating|feeding a baby/.test(text)) return null;
  const author = get('Artist');
  if (!author) return null;
  const downloadURL = info.thumburl ?? info.url;
  if (!/^https:\/\/(?:thumb|upload)\.wikimedia\.org\//.test(downloadURL ?? '')) return null;
  return {
    id:`commons-${page.pageid}`,file:`commons-${page.pageid}.jpg`,title:plainText(page.title).replace(/^File:/,''),
    downloadURL,sourceURL:`https://commons.wikimedia.org/?curid=${page.pageid}`,
    author:author.slice(0,300),license:get('LicenseShortName'),licenseURL:licenseURL.replace(/^http:/,'https:'),
    description:get('ImageDescription'),licenseCheckedAt:new Date().toISOString(),
    changes:'Versão JPEG disponibilizada pela fonte, sem edição local. A interface preserva a proporção dentro do quadro.',
  };
}

export function compatiblePreparation(group, candidate) {
  const text = normalize(`${candidate.title} ${candidate.description}`);
  const raw = /\b(raw|uncooked|cru|crua)\b/.test(text);
  const cooked = /\b(cooked|roasted|grilled|fried|cozido|cozida|assado|assada|frito|frita|grelhado|grelhada)\b/.test(text);
  if (group.state === 'cru' && cooked) return false;
  if (['cozido','frito','grelhado','assado'].includes(group.state) && raw) return false;
  if (group.state === 'fresco' && /\b(cake|juice|jam|candy|smoothie|bolo|suco|geleia|doce)\b/.test(text)) return false;
  return true;
}

export async function searchCommonsPhotos(group, fetcher = fetch) {
  const params = new URLSearchParams({action:'query',format:'json',formatversion:'2',generator:'search',gsrnamespace:'6',
    gsrsearch:`${group.query} filetype:bitmap`,gsrlimit:'5',prop:'imageinfo',
    iiprop:'url|mime|size|extmetadata',iiurlwidth:'640',iiextmetadatalanguage:'en',
    iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl|ImageDescription|Categories|ObjectName',maxlag:'5'});
  const response = await fetcher(`https://commons.wikimedia.org/w/api.php?${params}`, {
    signal:AbortSignal.timeout(30000),redirect:'error',headers:{'User-Agent':'Rotulo-TCC/1.0 (academic food image catalog; MediaWiki API)','Accept':'application/json'},
  });
  if (!response.ok) throw new Error(`Wikimedia HTTP ${response.status}`);
  const text = await response.text();
  if (text.length > 4_000_000) throw new Error('Resposta de catálogo maior que o esperado.');
  let body;
  try { body=JSON.parse(text); } catch { throw new Error('A fonte não retornou um catálogo JSON.'); }
  if (body.error) throw new Error(`Wikimedia: ${body.error.code ?? 'erro de consulta'}`);
  return (body.query?.pages ?? []).sort((a,b)=>(a.index??0)-(b.index??0))
    .map(eligibleCommonsPhoto).filter(Boolean).filter(photo=>compatiblePreparation(group,photo)).slice(0,3);
}
