export function allowedPage(account, path) {
  if (account?.is_system_admin || path === '/admin/logout') return true;
  if (!account) return false;
  if (path.startsWith('/admin/my-courses/') || ['/admin/my-courses', '/admin/my-orders'].includes(path)) return account.type === 'admin';
  const canonical = path.startsWith('/admin/news/') ? '/admin/news' : path;
  const page = account.page_sections?.flatMap(section => section.pages).find(page => page[2] === canonical);
  return Boolean(page && account.page_permissions?.includes(page[0]));
}
export function firstAllowedPage(account) {
  if (account?.is_system_admin) return '/admin/dashboard';
  if (account?.role?.toLowerCase() === 'student') return '/student/dashboard';
  return account?.page_sections?.flatMap(section => section.pages).find(page => account.page_permissions?.includes(page[0]))?.[2];
}
