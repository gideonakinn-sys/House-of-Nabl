let cache = null;

export async function fetchProducts() {
  if (cache) return cache;
  const res = await fetch(import.meta.env.BASE_URL + 'data/products.json');
  if (!res.ok) return null;
  const data = await res.json();
  cache = data;
  return data;
}

export function getImageSrc(key) {
  return import.meta.env.BASE_URL + 'img/' + encodeURIComponent(key) + '.webp';
}

export function getVideoSrc(key) {
  return import.meta.env.BASE_URL + 'video/' + encodeURIComponent(key) + '.mp4';
}

export function getAudioSrc(key) {
  return import.meta.env.BASE_URL + 'audio/' + encodeURIComponent(key) + '.mp3';
}

export function getCollectionUrl(data, name) {
  const page = import.meta.env.BASE_URL + 'collection.html';
  if (name === data.featured) return page;
  return page + '?show=' + (name ? encodeURIComponent(name) : 'all');
}

export function getOutfitUrl(id) {
  return import.meta.env.BASE_URL + 'collection.html?outfit=' + encodeURIComponent(id);
}

export function getShownCollection(data, search = window.location.search) {
  const show = new URLSearchParams(search).get('show');
  if (show === 'all') return null;
  return data.products.some((p) => p.collection === show) ? show : data.featured;
}

export function getProductById(data, id) {
  if (!data || !data.products) return null;
  return data.products.find((p) => p.id === id) || null;
}

let sizeGuideCache = null;

export async function fetchSizeGuide() {
  if (sizeGuideCache) return sizeGuideCache;
  const res = await fetch(import.meta.env.BASE_URL + 'data/size-guide.json');
  if (!res.ok) return null;
  const data = await res.json();
  sizeGuideCache = data;
  return data;
}
