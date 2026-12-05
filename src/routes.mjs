export function routeName(pathname) {
  if (pathname === '/' || pathname === '/index.html') return 'index';
  return /^\/(\d{2}-[a-z0-9-]+)(?:\.html)?$/.exec(pathname)?.[1];
}
