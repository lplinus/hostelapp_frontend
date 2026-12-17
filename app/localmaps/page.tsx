import type { Metadata } from 'next';
import { Sparkles } from 'lucide-react';
import LocalMapsClient from '@/components/localmaps/LocalMapsClient';
import LocalMapsCloseButton from '@/components/localmaps/LocalMapsCloseButton';

export const metadata: Metadata = {
  title: 'Explore Properties on Map | Hostelin',
  description: 'Interactive map discovery of top verified hostels, hotels, and vacation rentals.',
};

export default function LocalMapsPage() {
  return (
    <div className="min-h-screen bg-[#EDE8DF]">
      {/* Header Bar */}
      <section className="bg-[#E5DFD4]/80 border-b border-[#D2CABC] py-5 px-4 sm:px-6 lg:px-8">
        <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-700 text-xs font-bold tracking-wide uppercase mb-2">
              <Sparkles size={13} />
              <span>Spatial Discovery</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1A1916] tracking-tight">
              Interactive Property Map
            </h1>
            <p className="text-sm text-[#686259] mt-1">
              Locate verified hostels, hotels, and vacation rentals with precise GPS pinpoints and offline routing.
            </p>
          </div>

          <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-end">
            <div className="flex items-center gap-2 px-3.5 py-2 bg-[#EDE8DF] border border-[#D2CABC] rounded-xl text-xs font-semibold text-[#1A1916]">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
              <span>Hotels</span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 ml-2" />
              <span>Rentals</span>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 ml-2" />
              <span>Hostels</span>
            </div>
            <LocalMapsCloseButton />
          </div>
        </div>
      </section>

      {/* Main Map Content — Full Width */}
      <main className="w-full">
        <div className="w-full bg-[#EDE8DF]">
          <LocalMapsClient />
        </div>
      </main>
    </div>
  );
}
