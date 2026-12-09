import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import AdminPreview from './components/AdminPreview.jsx';
import './index.css';

if (import.meta.env.DEV) {
  createRoot(document.getElementById('root')).render(
    <BrowserRouter>
      <AdminPreview />
    </BrowserRouter>,
  );
}
