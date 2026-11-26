'use client';

import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';

const PropertyMap = dynamic(
  () => import('@/components/localmaps/PropertyMap'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[650px] rounded-2xl bg-slate-100 animate-pulse flex flex-col items-center justify-center gap-3 border border-slate-200">
        <MapPin className="w-8 h-8 text-slate-400 animate-bounce" />
        <span className="text-sm font-semibold text-slate-500">Initializing Interactive Map...</span>
      </div>
    ),
  }
);

export default function LocalMapsClient() {
  return <PropertyMap height="680px" />;
}
