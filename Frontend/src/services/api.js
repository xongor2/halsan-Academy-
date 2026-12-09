const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

export function apiAssetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function fetchAdminImage(path, signal) {
  if (!/^\/(?:admin\/individual-courses\/\d+\/feature-image|learning\/my-courses\/\d+\/image)$/.test(path)) throw new Error('Invalid admin image path');
  const token = sessionStorage.getItem('midnimo-session');
  const response = await fetch(apiAssetUrl(path), {
    signal,
    headers: token ? { Authorization: 'Bearer ' + token } : {},
  });
  if (!response.ok) throw new Error('Unable to load course thumbnail');
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error('Invalid thumbnail response');
  return blob;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(sessionStorage.getItem('midnimo-session') ? { Authorization: 'Bearer ' + sessionStorage.getItem('midnimo-session') } : {}), ...options.headers },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw Object.assign(new Error(data.message || 'Request failed'), { status: response.status });
  }

  return data;
}

export const api = {
  getCoupons: signal => request('/admin/coupons',{signal}),
  saveCoupon: (id,value) => request('/admin/coupons'+(id?'/'+id:''),{method:id?'PUT':'POST',body:JSON.stringify(value)}),
  previewCoupon: value => request('/learning/coupon-preview',{method:'POST',body:JSON.stringify(value)}),
  updateOrderStatus: (id,status) => request('/learning/orders/'+id+'/status',{method:'PATCH',body:JSON.stringify({status})}),
  getOrderOptions: (search,signal) => request('/learning/order-options?search='+encodeURIComponent(search),{signal}),
  createManualOrder: (order) => request('/learning/orders',{method:'POST',body:JSON.stringify(order)}),
  checkout: (value) => request('/learning/checkout',{method:'POST',body:JSON.stringify(value)}),
  getReports: (days,signal) => request('/admin/reports?days='+days,{signal}),
  getAdminDashboard: (signal) => request('/admin/dashboard',{signal}),
  getStudentDashboard: (signal) => request('/learning/dashboard',{signal}),
  getProfileImage: (signal) => request('/profile-image',{signal}),
  getBillingInfo: (signal) => request('/profile-image/billing',{signal}),
  saveBillingInfo: (billing) => request('/profile-image/billing',{method:'PUT',body:JSON.stringify(billing)}),
  saveProfileImage: (avatar) => request('/profile-image',{method:'PUT',body:JSON.stringify({avatar})}),
  getLearningCourse: (slug,signal) => request('/player/' + encodeURIComponent(slug), {signal}),
  completeLesson: (slug,id) => request('/player/' + encodeURIComponent(slug) + '/items/' + id + '/complete',{method:'POST'}),
  submitQuiz: (slug,id,answers) => request('/player/' + encodeURIComponent(slug) + '/items/' + id + '/quiz',{method:'POST',body:JSON.stringify({answers})}),
  enrollSelf: (slug) => request('/learning/enroll/' + encodeURIComponent(slug), { method:'POST' }),
  getMyCourses: (signal) => request('/learning/my-courses', {signal}),
  getOrders: (personal, signal) => request(personal ? '/learning/my-orders' : '/learning/orders', {signal}),
  getPublicCourse: (slug, signal) => request('/courses/' + encodeURIComponent(slug), { signal }),
  getPublicCourses: (signal) => request('/courses', { signal }),
  signup: (user) => request('/auth/signup', { method: 'POST', body: JSON.stringify(user) }),
  verifySignup: (token) => request('/auth/signup/verify', { method: 'POST', body: JSON.stringify({ token }) }),
  health: () => request('/health'),
  getUsers: () => request('/users'),
  getStudents: (page, search, signal) => request('/admin/students?' + new URLSearchParams({ page, search }), { signal }),
  updateStudent: (id, values) => request(`/admin/students/${id}`, { method: 'PATCH', body: JSON.stringify(values) }),
  deleteStudent: (id) => request(`/admin/students/${id}`, { method: 'DELETE' }),
  userCreationOptions: () => request('/admins/options'),
  resendInvitation: (id) => request(`/admins/${id}/invitation`, { method: 'POST' }),
  setPassword: (token, password) => request('/auth/set-password', { method: 'POST', body: JSON.stringify({ token, password }) }),
  getAdmins: () => request('/admins'),
  createAdmin: (user) =>
    request('/admins', {
      method: 'POST',
      body: JSON.stringify(user),
    }),
  updateAdmin: (id, user) =>
    request(`/admins/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(user),
    }),
  changeAdminPassword: (id, passwords) =>
    request(`/admins/${id}/password`, {
      method: 'PATCH',
      body: JSON.stringify(passwords),
    }),
  deleteAdmin: (id) => request(`/admins/${id}`, { method: 'DELETE' }),
  getCourseCategories: () => request('/admin/individual-course-categories'),
  createCourseCategory: (category) =>
    request('/admin/individual-course-categories', {
      method: 'POST',
      body: JSON.stringify(category),
    }),
  updateCourseCategory: (id, category) =>
    request(`/admin/individual-course-categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(category),
    }),
  deleteCourseCategory: (id) =>
    request(`/admin/individual-course-categories/${id}`, { method: 'DELETE' }),
  getIndividualCourses: () => request('/admin/individual-courses'),
  getIndividualCourse: (id) => request(`/admin/individual-courses/${id}`),
  createIndividualCourse: (course) =>
    request('/admin/individual-courses', { method: 'POST', body: JSON.stringify(course) }),
  updateIndividualCourse: (id, course) =>
    request(`/admin/individual-courses/${id}`, { method: 'PUT', body: JSON.stringify(course) }),
  updateIndividualCourseStatus: (id, status) =>
    request(`/admin/individual-courses/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteIndividualCourse: (id) =>
    request(`/admin/individual-courses/${id}`, { method: 'DELETE' }),
  getEnrollmentStudents: (id, search = '') =>
    request(`/admin/individual-courses/${id}/enrollment-students?search=${encodeURIComponent(search)}`),
  enrollStudent: (id, studentId) =>
    request(`/admin/individual-courses/${id}/enrollments`, { method: 'POST', body: JSON.stringify({ studentId }) }),
  createUser: (user) =>
    request('/users', {
      method: 'POST',
      body: JSON.stringify(user),
    }),
};

