import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import Logo from '../components/Logo';

const NotFound = () => {
  const isAuthenticated = Boolean(localStorage.getItem('token'));

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-4 text-center">
      <Logo size="sm" layout="horizontal" showSubtitle={false} />
      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1d5335]/10 text-[#1d5335]">
        <Compass className="h-8 w-8" />
      </div>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-neutral-900">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-neutral-500">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link
        to={isAuthenticated ? '/dashboard-type' : '/login'}
        className="mt-6 inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#1d5335] px-5 text-sm font-medium text-white transition-colors hover:bg-[#17462d]"
      >
        <ArrowLeft className="h-4 w-4" />
        {isAuthenticated ? 'Back to Dashboard' : 'Back to Login'}
      </Link>
    </div>
  );
};

export default NotFound;
