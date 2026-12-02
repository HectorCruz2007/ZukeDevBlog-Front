import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout, BlogLayout, RequireAdmin } from './components/layouts';
import LoginPage from './pages/cms/LoginPage';
import PostsPage from './pages/cms/PostsPage';
import EditorPage from './pages/cms/EditorPage';
import MetricsPage from './pages/cms/MetricsPage';
import TemplatesPage from './pages/cms/TemplatesPage';
import TemplateEditorPage from './pages/cms/TemplateEditorPage';
import GeneratePage from './pages/generator/GeneratePage';
import BuildPage from './pages/generator/BuildPage';
import AccountPage from './pages/cms/AccountPage';
import LandingPage from './pages/cms/LandingPage';
import HomePage from './pages/blog/HomePage';
import PostPage from './pages/blog/PostPage';
import NotFoundPage from './pages/blog/NotFoundPage';

export default function App() {
  return (
    <Routes>
      {/* Blog público */}
      <Route element={<BlogLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/posts/:slug" element={<PostPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* CMS */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cms" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Navigate to="posts" replace />} />
        <Route path="posts" element={<PostsPage />} />
        <Route path="posts/new" element={<EditorPage />} />
        <Route path="posts/:id" element={<EditorPage />} />
        <Route path="metricas" element={<MetricsPage />} />
        <Route path="landing" element={<LandingPage />} />
        <Route path="plantillas" element={<TemplatesPage />} />
        <Route path="plantillas/:id" element={<TemplateEditorPage />} />
        <Route path="cuenta" element={<AccountPage />} />
        {/* Generador de sitios */}
        <Route path="sitio" element={<GeneratePage />} />
        <Route path="sitio/builds/:id" element={<BuildPage />} />
      </Route>
    </Routes>
  );
}
