import { Outlet } from 'react-router-dom';
import { Shield } from 'lucide-react';

export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-[#080D16] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/20 border border-blue-500/30">
            <Shield className="h-7 w-7 text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Cyber Vigilance System</h1>
          <p className="mt-1 text-sm text-gray-400">Centre Opérationnel de Sécurité</p>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
