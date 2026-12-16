import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 border border-orange-200">
            <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" fill="rgba(249,115,22,0.2)" stroke="#f97316" strokeWidth="1.5"/>
              <path d="M9 12l2.5 2.5L15 10" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Cyber Vigilance System</h1>
          <p className="mt-1 text-sm text-gray-500">Centre Opérationnel de Sécurité</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
