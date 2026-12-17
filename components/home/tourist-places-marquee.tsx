"use client";

import { Compass } from "lucide-react";

export const INDIA_TOURIST_PLACES: readonly string[] = [
  "Goa",
  "Manali",
  "Jaipur",
  "Udaipur",
  "Rishikesh",
  "Shimla",
  "Ooty",
  "Munnar",
  "Coorg",
  "Darjeeling",
  "Leh Ladakh",
  "Varanasi",
  "Agra",
  "Kochi",
  "Hampi",
  "Pondicherry",
  "Alleppey",
  "Srinagar",
  "Nainital",
  "Mussoorie",
  "Lonavala",
  "Mahabaleshwar",
  "Kodaikanal",
  "Gangtok",
  "Amritsar",
  "Jodhpur",
  "Jaisalmer",
  "Pushkar",
  "Kasol",
  "Spiti Valley",
  "Andaman",
  "Lakshadweep",
  "Shillong",
  "Tawang",
  "Kaziranga",
  "Puri",
  "Tirupati",
  "Madurai",
  "Mysuru",
  "Chikmagalur",
  "Wayanad",
  "Varkala",
  "Gokarna",
  "McLeod Ganj",
  "Dalhousie",
  "Mount Abu",
  "Ranthambore",
  "Khajuraho",
  "Konark",
  "Bodh Gaya",
  "Kanyakumari",
  "Rameswaram",
  "Gulmarg",
  "Pahalgam",
  "Jim Corbett",
  "Auli",
  "Dharamshala",
  "Kovalam",
  "Rann of Kutch",
  "Cherrapunji",
];

interface TouristPlacesMarqueeProps {
  /** Currently selected/typed location in the search bar (used for active chip styling). */
  selectedPlace?: string;
  /** Called with the clicked tourist place name to insert into the search bar. */
  onSelectPlace: (place: string) => void;
  /** Optional wrapper classes for spacing/z-index alignment. */
  className?: string;
}

/**
 * Infinite-scrolling marquee of top & iconic tourist places across India.
 * Pauses smoothly on hover/focus so users can click any destination to populate the search bar.
 */
export default function TouristPlacesMarquee({
  selectedPlace = "",
  onSelectPlace,
  className = "",
}: TouristPlacesMarqueeProps) {
  const normalizedSelected = selectedPlace.trim().toLowerCase();

  return (
    <div
      className={`w-full max-w-4xl mx-auto mt-3.5 md:mt-4 flex items-center gap-2.5 text-xs ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 text-gray-200 font-medium whitespace-nowrap shrink-0">
        <Compass className="w-3.5 h-3.5 text-amber-300/90 shrink-0" />
        <span>Explore India:</span>
      </span>

      <div
        className="relative flex-1 min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]"
        aria-label="Top tourist places in India"
      >
        <div className="tourist-marquee-track flex w-max items-center gap-2 py-0.5 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]">
          {[...INDIA_TOURIST_PLACES, ...INDIA_TOURIST_PLACES].map((place, idx) => {
            const isActive = normalizedSelected === place.toLowerCase();
            return (
              <button
                key={`${place}-${idx}`}
                type="button"
                onClick={() => onSelectPlace(place)}
                aria-hidden={idx >= INDIA_TOURIST_PLACES.length ? true : undefined}
                tabIndex={idx >= INDIA_TOURIST_PLACES.length ? -1 : 0}
                className={`px-3 py-1 rounded-md backdrop-blur-sm border transition-all font-medium text-xs whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                  isActive
                    ? "bg-white text-[#0F172A] border-white font-semibold shadow-sm"
                    : "bg-white/10 hover:bg-white/25 text-white border-white/15"
                }`}
              >
                {place}
              </button>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        @keyframes tourist-marquee-scroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .tourist-marquee-track {
          animation: tourist-marquee-scroll 95s linear infinite;
          will-change: transform;
        }
        .tourist-marquee-track:hover,
        .tourist-marquee-track:focus-within {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .tourist-marquee-track {
            animation: none;
            overflow-x: auto;
          }
        }
      `}</style>
    </div>
  );
}
