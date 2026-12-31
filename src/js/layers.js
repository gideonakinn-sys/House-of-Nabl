import { jumpTo } from './smoothScroll.js';

const CONFIG = {
  scrollKey: 'nabl-scroll',
  backWait: 500,
};

const stack = [];
let pageKey = '';
let linkedOutfit = null;
let savedScroll = null;
let pendingUrl = null;
let isTraversing = false;
let isScheduled = false;
let isLeaving = false;

function getDepth() {
  return (window.history.state && window.history.state.depth) || 0;
}

function readScrolls() {
  return JSON.parse(window.sessionStorage.getItem(CONFIG.scrollKey) || '{}');
}

function saveScroll() {
  window.sessionStorage.setItem(CONFIG.scrollKey, JSON.stringify({ ...readScrolls(), [pageKey]: window.scrollY }));
}

function getLayerUrl(outfit) {
  const url = new URL(window.location.href);
  if (outfit) {
    url.searchParams.set('outfit', outfit);
    url.hash = '';
  }
  return url.href;
}

function readLinkedOutfit() {
  const url = new URL(window.location.href);
  linkedOutfit = url.searchParams.get('outfit');
  if (!linkedOutfit || getDepth() > 0) return;
  url.searchParams.delete('outfit');
  window.history.replaceState(window.history.state, '', url.href);
}

function sync() {
  isScheduled = false;
  if (isTraversing || isLeaving) return;
  const depth = getDepth();

  if (stack.length < depth) {
    isTraversing = true;
    window.history.go(stack.length - depth);
    return;
  }
  if (pendingUrl && depth === 0) {
    window.history.replaceState(window.history.state, '', pendingUrl);
    pendingUrl = null;
  }
  for (let next = depth + 1; next <= stack.length; next += 1) {
    window.history.pushState({ key: pageKey, depth: next }, '', getLayerUrl(stack[next - 1].outfit));
  }
}

function schedule() {
  if (isScheduled) return;
  isScheduled = true;
  setTimeout(sync, 0);
}

function onPopState() {
  if (isTraversing) {
    isTraversing = false;
    schedule();
    return;
  }
  while (stack.length > getDepth()) stack.pop().close();
  schedule();
}

function onBackClick(e) {
  const link = e.target.closest('a.back-btn');
  if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (!document.referrer.startsWith(window.location.origin + '/') || window.history.length < 2) return;
  e.preventDefault();
  const timer = setTimeout(() => window.location.assign(link.href), CONFIG.backWait);
  window.addEventListener('pagehide', () => clearTimeout(timer), { once: true });
  window.history.back();
}

export function openLayer(close, outfit) {
  if (stack.some((layer) => layer.close === close)) return;
  stack.push({ close, outfit });
  schedule();
}

export function closeLayer(close) {
  const index = stack.findIndex((layer) => layer.close === close);
  if (index < 0) return;
  stack.splice(index, 1);
  schedule();
}

export function setPageUrl(url) {
  pendingUrl = url;
  schedule();
}

export function leavePage(url) {
  isLeaving = true;
  if (getDepth() > 0) window.location.replace(url);
  else window.location.assign(url);
}

export function getLinkedOutfit() {
  return linkedOutfit;
}

export function getSavedScroll() {
  return savedScroll;
}

export function restoreScroll() {
  if (savedScroll !== null) jumpTo(savedScroll);
}

export function initLayers() {
  window.history.scrollRestoration = 'manual';
  const state = window.history.state;
  if (state && state.key) {
    pageKey = state.key;
    const y = readScrolls()[pageKey];
    savedScroll = typeof y === 'number' ? y : null;
  } else {
    pageKey = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    window.history.replaceState({ key: pageKey, depth: 0 }, '');
  }
  readLinkedOutfit();

  window.addEventListener('popstate', onPopState);
  window.addEventListener('pagehide', saveScroll);
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    isTraversing = false;
    isLeaving = false;
    schedule();
  });
  document.addEventListener('click', onBackClick);
  schedule();
}
