'use client';

import { useEffect, useRef, useState } from 'react';
import { escapeHtml } from '@/lib/sanitize-html';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { localMapsService } from '@/services/localmaps.service';
import type { PropertyType, PropertyGeoJSONCollection, PropertyFeature } from '@/types/localmaps.types';
import { MapPin, Loader2 } from 'lucide-react';

// Configure MapLibre web worker for Next.js / Turbopack
if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl('/maplibre-gl-worker.mjs');
}

interface PropertyMapProps {
  initialCenter?: [number, number]; // [lng, lat]
  initialZoom?: number;
  propertyType?: PropertyType;
  propertyId?: string | number;
  title?: string;
  address?: string;
  height?: string;
  className?: string;
  onPinClick?: (properties: {
    id: number | string;
    title: string;
    property_type: PropertyType;
    property_id: string;
    city: string;
    landmark: string;
    slug?: string;
    image?: string;
    price?: string | number;
    rating?: string | number;
  }) => void;
}

/**
 * Creates an actual SVG map pin marker element
 */
function createPinMarkerElement(propertyType?: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'property-map-pin-marker cursor-pointer group';
  el.style.width = '36px';
  el.style.height = '46px';
  el.style.display = 'flex';
  el.style.alignItems = 'center';
  el.style.justifyContent = 'center';
  el.style.transform = 'translate(-50%, -100%)';

  const pinColor =
    propertyType === 'hotel'
      ? '#4f46e5'
      : propertyType === 'vacation_rental' || propertyType === 'rental'
      ? '#059669'
      : propertyType === 'food'
      ? '#ea580c' // Orange for food & cafe
      : propertyType === 'shop'
      ? '#0284c7' // Sky blue for shops
      : propertyType === 'attraction' || propertyType === 'viewpoint'
      ? '#7c3aed' // Purple for attractions / viewpoints
      : '#e11d48';

  el.innerHTML = `
    <div style="filter: drop-shadow(0 6px 12px rgba(0,0,0,0.3)); transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);" onmouseover="this.style.transform='scale(1.15) translateY(-4px)'" onmouseout="this.style.transform='scale(1) translateY(0)'">
      <svg width="34" height="44" viewBox="0 0 34 44" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M17 0C7.61116 0 0 7.61116 0 17C0 27.5 14.5 42.5 16.1429 44.1429C16.6143 44.6143 17.3857 44.6143 17.8571 44.1429C19.5 42.5 34 27.5 34 17C34 7.61116 26.3888 0 17 0Z" fill="${pinColor}"/>
        <path d="M17 1C8.16344 1 1 8.16344 1 17C1 26.8 14.7 41.2 16.8 43.3C16.9 43.4 17.1 43.4 17.2 43.3C19.3 41.2 33 26.8 33 17C33 8.16344 25.8366 1 17 1Z" stroke="#ffffff" stroke-width="2"/>
        <circle cx="17" cy="16" r="6" fill="#ffffff"/>
        <circle cx="17" cy="16" r="2.8" fill="${pinColor}"/>
      </svg>
    </div>
  `;

  return el;
}

/**
 * Builds the popup HTML:
 * - For hostels: Renders the full property preview card with real image, rating, address, and pricing.
 * - For other places (attractions, viewpoints, food, shops, etc.): Clean, lightweight name-only tooltip.
 */
function buildPropertyCardPopupHTML(props: {
  title: string;
  property_type: PropertyType;
  property_id: string;
  city?: string;
  landmark?: string;
  formatted_address?: string;
  slug?: string;
  image?: string;
  price?: string | number;
  rating?: string | number;
  reviews_count?: number;
}): string {
  const isHostel = props.property_type === 'hostel';

  // 1. NON-HOSTEL: Clean, elegant Name Pill with white background & balanced weight
  if (!isHostel) {
    const formattedType = (props.property_type || '').replace('_', ' ');
    const locationSubtitle = [props.landmark, props.city].filter(Boolean).join(', ') || props.formatted_address || '';

    // Subtle, clean color themes for the category tag
    let tagBg = '#f1f5f9';
    let tagColor = '#475569';
    let tagBorder = '#e2e8f0';

    if (props.property_type === 'hotel') {
      tagBg = '#eef2ff';
      tagColor = '#4338ca';
      tagBorder = '#e0e7ff';
    } else if (props.property_type === 'vacation_rental') {
      tagBg = '#ecfdf5';
      tagColor = '#047857';
      tagBorder = '#d1fae5';
    } else if (props.property_type === 'food') {
      tagBg = '#fff7ed';
      tagColor = '#c2410c';
      tagBorder = '#ffedd5';
    } else if (props.property_type === 'shop') {
      tagBg = '#f0f9ff';
      tagColor = '#0284c7';
      tagBorder = '#e0f2fe';
    } else if (props.property_type === 'attraction' || props.property_type === 'viewpoint') {
      tagBg = '#f5f3ff';
      tagColor = '#6d28d9';
      tagBorder = '#ede9fe';
    }

    return `
      <div style="font-family: inherit; background: #ffffff; color: #1e293b; padding: 8px 12px 8px; border-radius: 10px; border: 1px solid #e2e8f0; box-shadow: 0 4px 14px rgba(0,0,0,0.08); min-width: 160px; max-width: 260px; pointer-events: auto; display: flex; flex-direction: column; gap: 3px;">
        ${formattedType ? `
          <div style="display: flex; align-items: center; margin-bottom: 1px;">
            <span style="font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; background: ${tagBg}; color: ${tagColor}; padding: 2px 6px; border-radius: 4px; border: 1px solid ${tagBorder}; display: inline-block;">
              ${formattedType}
            </span>
          </div>
        ` : ''}
        <div style="font-size: 12.5px; font-weight: 600; color: #1e293b; line-height: 1.35; letter-spacing: -0.01em;">
          ${escapeHtml(props.title)}
        </div>
        ${locationSubtitle ? `
          <div style="font-size: 10.5px; color: #64748b; font-weight: 400; display: flex; align-items: center; gap: 3.5px;">
            <span style="font-size: 10px; flex-shrink: 0;">📍</span>
            <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(locationSubtitle)}</span>
          </div>
        ` : ''}
      </div>
    `;
  }

  // 2. HOSTEL ONLY: Real property card with balanced, clean typography
  const priceVal = props.price ? parseFloat(String(props.price)) : 0;
  const priceDisplay = priceVal > 0 ? `₹${priceVal.toLocaleString('en-IN')}` : '';
  const ratingVal = props.rating ? parseFloat(String(props.rating)) : 5.0;
  const ratingDisplay = ratingVal > 0 ? ratingVal.toFixed(1) : '5.0';

  const imageUrl = props.image || '';
  const addressText = [props.landmark, props.city].filter(Boolean).join(', ') || props.formatted_address || 'Prime City Location';

  return `
    <div style="width: 200px; font-family: inherit; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.08); border: 1px solid #e2e8f0; pointer-events: auto;">
      <!-- Real Hostel Image Header -->
      ${imageUrl ? `
        <div style="position: relative; width: 100%; height: 95px; overflow: hidden; background: #f1f5f9;">
          <img 
            src="${imageUrl}" 
            alt="${props.title}" 
            style="width: 100%; height: 100%; object-fit: cover; display: block;" 
          />
          <div style="position: absolute; top: 6px; left: 6px; background: #FFF1F2; color: #BE123C; padding: 2px 6px; border-radius: 5px; font-size: 9px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; border: 1px solid rgba(0,0,0,0.06); backdrop-filter: blur(4px);">
            Hostel
          </div>
          <div style="position: absolute; top: 6px; right: 6px; background: rgba(15, 23, 42, 0.82); color: #ffffff; padding: 2px 5px; border-radius: 5px; font-size: 9.5px; font-weight: 600; display: flex; align-items: center; gap: 2px;">
            <span style="color: #fbbf24; font-size: 8px;">★</span>
            <span>${ratingDisplay}</span>
          </div>
        </div>
      ` : `
        <div style="padding: 8px 10px 4px; display: flex; align-items: center; justify-content: space-between;">
          <span style="background: #FFF1F2; color: #BE123C; padding: 2px 6px; border-radius: 5px; font-size: 9px; font-weight: 600; text-transform: uppercase;">
            Hostel
          </span>
          <span style="font-size: 11px; font-weight: 600; color: #1e293b;">★ ${ratingDisplay}</span>
        </div>
      `}

      <!-- Hostel Details Body -->
      <div style="padding: 8px 10px 10px;">
        <h4 style="font-size: 12px; font-weight: 600; color: #1e293b; margin: 0 0 3px 0; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${props.title}">
          ${props.title}
        </h4>

        <!-- Hostel Address -->
        <div style="display: flex; align-items: flex-start; gap: 4px; font-size: 10.5px; color: #64748b; margin-bottom: 7px; line-height: 1.35;">
          <span style="font-size: 10px; flex-shrink: 0; margin-top: 1px;">📍</span>
          <span style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-weight: 400;">
            ${addressText}
          </span>
        </div>

        <!-- Price Row -->
        <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 6px;">
          <div>
            ${priceDisplay ? `
              <div style="font-size: 12px; font-weight: 600; color: #1e293b; line-height: 1;">
                ${priceDisplay}<span style="font-size: 9px; font-weight: 500; color: #64748b;">/m</span>
              </div>
            ` : `
              <span style="font-size: 10px; font-weight: 500; color: #64748b;">Available</span>
            `}
          </div>
          <span style="font-size: 9.5px; font-weight: 500; color: #64748b; background: #f8fafc; padding: 2px 6px; border-radius: 4px; border: 1px solid #f1f5f9;">
            Verified
          </span>
        </div>
      </div>
    </div>
  `;
}

export default function PropertyMap({
  initialCenter,
  initialZoom = 13,
  propertyType,
  propertyId,
  title,
  address,
  height = '400px',
  className = '',
  onPinClick,
}: PropertyMapProps) {
  const mapContainer = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [pinCount, setPinCount] = useState(0);

  useEffect(() => {
    if (!mapContainer.current) return;

    const startingCenter: [number, number] = initialCenter || [77.587902, 12.9854];

    const map = new maplibregl.Map({
      container: mapContainer.current,
      center: startingCenter,
      zoom: initialZoom,
      style: {
        version: 8,
        sources: {
          osm_raster: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm_raster',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');

    // Prevent transient tile-fetch / pan-abort errors from triggering Next.js error overlay
    map.on('error', (e) => {
      const msg = e?.error?.message || '';
      if (msg.includes('Failed to fetch') || (e?.error as { status?: number })?.status === 0) {
        return;
      }
      console.warn('MapLibre warning:', e?.error || e);
    });

    map.on('load', async () => {
      try {
        setIsLoading(true);

        // Fetch enriched GeoJSON from backend
        let geojson: PropertyGeoJSONCollection = await localMapsService.getGeoJSON();

        // If a specific property is provided, ensure its exact pin is present
        if (initialCenter && title) {
          const propertyFeature: PropertyFeature = {
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: initialCenter,
            },
            properties: {
              id: propertyId || 'prop-main',
              title: title,
              property_type: propertyType || 'hotel',
              property_id: String(propertyId || ''),
              city: '',
              landmark: address || '',
              formatted_address: address || '',
            },
          };

          // If not already in geojson, prepend it as the primary pin
          const exists = geojson.features?.some(
            (f) => String(f.properties.property_id) === String(propertyId)
          );
          if (!exists) {
            geojson = {
              type: 'FeatureCollection',
              features: [propertyFeature, ...(geojson.features || [])],
            };
          }
        }

        const features = geojson.features || [];
        setPinCount(features.length);

        // Remove existing markers if any
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];

        // Add real location pin markers with rich property cards
        features.forEach((feature) => {
          const coords = feature.geometry.coordinates as [number, number];
          const props = feature.properties;

          const pinElement = createPinMarkerElement(props.property_type);

          const popupHTML = buildPropertyCardPopupHTML({
            title: props.title,
            property_type: props.property_type,
            property_id: String(props.property_id),
            city: props.city,
            landmark: props.landmark,
            formatted_address: props.formatted_address,
            slug: props.slug,
            image: props.image,
            price: props.price,
            rating: props.rating,
            reviews_count: props.reviews_count,
          });

          const popup = new maplibregl.Popup({
            offset: [0, -42],
            closeButton: false,
            closeOnClick: true,
            className: 'property-map-card-popup',
            maxWidth: '300px',
          }).setHTML(popupHTML);

          const marker = new maplibregl.Marker({ element: pinElement, anchor: 'bottom' })
            .setLngLat(coords)
            .setPopup(popup)
            .addTo(map);

          pinElement.addEventListener('click', () => {
            if (onPinClick) {
              onPinClick(props);
            }
          });

          markersRef.current.push(marker);
        });

        // Center / Zoom map
        // Priority 1: If a specific property location is being viewed (initialCenter is provided), anchor directly to it!
        if (initialCenter) {
          map.setCenter(initialCenter);
          map.setZoom(initialZoom || 15);
        } else if (features.length > 0) {
          if (features.length === 1) {
            const singleCoords = features[0].geometry.coordinates;
            map.setCenter(singleCoords);
            map.setZoom(15);
          } else {
            const bounds = new maplibregl.LngLatBounds();
            features.forEach((feature) => {
              bounds.extend(feature.geometry.coordinates);
            });
            map.fitBounds(bounds, { padding: 60, maxZoom: 15 });
          }
        }

        setIsLoading(false);
      } catch (error) {
        console.error('Failed to load map pinpoints:', error);
        setHasError(true);
        setIsLoading(false);
      }
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [propertyType, propertyId, initialCenter, initialZoom, title, address]);

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden shadow-sm border border-slate-200 bg-slate-50 ${className}`}
      style={{ height }}
    >
      <div ref={mapContainer} className="w-full h-full" />

      {/* Map Header Status Badge */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200/80 shadow-xs pointer-events-none">
        <MapPin size={14} className="text-rose-600" />
        <span className="text-xs font-semibold text-slate-700">
          {isLoading ? 'Locating...' : `${pinCount} Location Pinpoint`}
        </span>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center z-20">
          <div className="flex items-center gap-2.5 px-4 py-2 bg-white rounded-full shadow-md border border-slate-200">
            <Loader2 size={16} className="text-rose-600 animate-spin" />
            <span className="text-xs font-semibold text-slate-700">Loading Map...</span>
          </div>
        </div>
      )}

      {/* Error Fallback */}
      {hasError && (
        <div className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3.5 py-2 rounded-xl shadow-sm z-10">
          Connecting to map tile server...
        </div>
      )}

      {/* Clean Popup Styling to remove square bubble margins & default white outline */}
      <style jsx global>{`
        .property-map-card-popup .maplibregl-popup-content {
          padding: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
          border-radius: 12px !important;
        }
        .property-map-card-popup .maplibregl-popup-tip {
          border-top-color: #ffffff !important;
        }
      `}</style>
    </div>
  );
}
