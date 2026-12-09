export const pageSections = [
  { title: 'Dashboard', pages: [
    ['dashboard', 'Dashboard', '/admin/dashboard'], ['roles', 'Roles', '/admin/roles'],
    ['users', 'Users', '/admin/users'], ['payments', 'Payments', '/admin/payments'], ['reports', 'Reports', '/admin/reports'], ['coupons','Coupon','/admin/coupons'],
  ] },
  { title: 'Courses', pages: [
    ['courses', 'Courses', '/admin/courses'], ['categories', 'Categories', '/admin/categories'],
    ['orders', 'Orders', '/admin/orders'], ['istudents', 'Students', '/admin/istudents'],
    ['my-courses', 'My Courses', '/admin/my-courses'], ['my-orders', 'My Orders', '/admin/my-orders'],
    ['my-certificates', 'My Certificates', '/admin/my-certificates'],
  ] },
  { title: 'Settings', pages: [ ['settings', 'General Settings', '/admin/settings'], ['announcement','Announcement','/admin/announcement'], ['quick-control','Quick Control','/admin/quick-control'], ['quick-pop-up','Quick Pop Up','/admin/quick-pop-up'], ['news','News','/admin/news'], ['news-categories','News Categories','/admin/news-categories'] ] },
  { title: 'Account', pages: [ ['profile', 'Profile', '/admin/profile'] ] },
];
export const pageKeys = pageSections.flatMap(section => section.pages.map(page => page[0]));
