import { useState } from 'react';
import AdminDashboard from './AdminDashboard.jsx';

const previewAccount = { name: 'Demo Admin' };

function makePreviewData() {
  const asOf = new Date();
  const trend = [3, 5, 6, 8, 8, 12].map((orders, index) => {
    const month = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth() - 5 + index, 1));
    return { month: month.toISOString().slice(0, 7), orders, revenue: orders * 30 };
  });

  return {
    asOf: asOf.toISOString(),
    summary: { students: 48, newStudents: 12, courses: 2, published: 2, drafts: 0, enrollments: 62, revenue: 1260, orders: 42, pending: 2, pendingAmount: 60 },
    trend,
    topCourses: [
      { id: 1, title: 'Introduction to Public Health', pricingModel: 'paid', price: 30, status: 'published', enrollments: 35 },
      { id: 2, title: 'First Aid Basics', pricingModel: 'free', price: 0, status: 'published', enrollments: 27 },
    ],
    recentStudents: [],
    recentOrders: [],
  };
}

export default function AdminPreview() {
  const [data, setData] = useState(null);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-6 py-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <p className="text-sm font-bold text-[var(--heading)]">Admin tijaabo ah · Xog tusaale ah</p>
        {data && <button className="font-bold text-[var(--heading)]" onClick={() => setData(null)} type="button">Ka bax</button>}
      </header>
      {data ? <AdminDashboard account={previewAccount} previewData={data} /> : (
        <section className="mx-auto mt-16 max-w-md rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-8">
          <h1 className="text-2xl font-bold text-[var(--heading)]">Gelitaanka tijaabada</h1>
          <button className="mt-6 rounded-md bg-[var(--primary-button-bg)] px-4 py-2 font-bold text-white" onClick={() => setData(makePreviewData())} type="button">
            Gal adigoo ah Demo Admin
          </button>
        </section>
      )}
    </main>
  );
}
