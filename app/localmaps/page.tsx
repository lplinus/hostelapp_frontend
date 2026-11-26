import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import LocalMapsClient from '@/components/localmaps/LocalMapsClient';

export const metadata: Metadata = {
  title: 'Explore Properties on Map | Hostelin',
  description: 'Interactive map discovery of top verified hostels, hotels, and vacation rentals.',
};

export default function LocalMapsPage() {
  return (
    <div className="min-h-screen bg-slate-50/50">
      {/* Header Bar */}
      <section className="bg-white border-b border-slate-200 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold tracking-wide uppercase mb-2">
              <Sparkles size={13} />
              <span>Spatial Discovery</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Interactive Property Map
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Locate verified hostels, hotels, and vacation rentals with precise GPS pinpoints and offline routing.
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch sm:self-auto">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-xl text-xs font-semibold text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              <span>Hotels</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 ml-2" />
              <span>Rentals</span>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 ml-2" />
              <span>Hostels</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Map Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white p-3 sm:p-4 rounded-3xl shadow-sm border border-slate-200">
          <LocalMapsClient />
        </div>
      </main>
    </div>
  );
}
