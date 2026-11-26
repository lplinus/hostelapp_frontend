export type PropertyType =
  | 'hostel'
  | 'hotel'
  | 'vacation_rental'
  | 'custom'
  | 'rental'
  | 'shop'
  | 'food'
  | 'vendor'
  | 'service'
  | 'attraction'
  | 'viewpoint'
  | 'transport'
  | 'other';

export interface MapPlaceItem {
  id: number | string;
  title: string;
  category: PropertyType;
  description?: string;
  latitude: number | string;
  longitude: number | string;
  landmark?: string;
  address?: string;
  city?: string;
  phone?: string;
  image?: string;
  image_url?: string;
  link_url?: string;
  content_type?: number | null;
  object_id?: number | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface PropertyFeatureProperties {
  id: number | string;
  title: string;
  property_type: PropertyType;
  property_id: string;
  city: string;
  landmark: string;
  formatted_address?: string;
  slug?: string;
  image?: string;
  price?: string | number;
  rating?: string | number;
  reviews_count?: number;
  star_rating?: number;
}

export interface PropertyFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  properties: PropertyFeatureProperties;
}

export interface PropertyGeoJSONCollection {
  type: 'FeatureCollection';
  features: PropertyFeature[];
}

export interface BoundingBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface OfflineTileBounds {
  southWest: { lat: number; lng: number };
  northEast: { lat: number; lng: number };
  center: { lat: number; lng: number };
  zoom_levels: number[];
}

export interface PropertyPinpoint {
  id: number | string;
  owner?: number | string | null;
  owner_username?: string;
  property_type: PropertyType;
  property_id: string;
  title: string;
  latitude: number | string;
  longitude: number | string;
  formatted_address?: string;
  city?: string;
  area?: string;
  postal_code?: string;
  landmark?: string;
  directions_guide?: string;
  is_auto_fetched: boolean;
  gps_accuracy?: number | null;
  offline_map_data?: Record<string, unknown>;
  offline_tile_bounds?: OfflineTileBounds;
  is_verified: boolean;
  distance_meters?: number;
  created_at: string;
  updated_at: string;
}

export interface AutoFetchPinpointPayload {
  property_type: PropertyType;
  property_id?: number | string | null;
  title?: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  formatted_address?: string;
  landmark?: string;
  directions_guide?: string;
  sync_property_record?: boolean;
}

export interface OfflineMapPackageResponse {
  pinpoint: PropertyPinpoint;
  offline_tile_bounds: OfflineTileBounds;
  center: {
    latitude: number;
    longitude: number;
  };
  offline_tile_template: string;
  recommended_zoom_range: number[];
  directions_guide: string;
  landmark: string;
}

export interface MapPinpointsQueryParams {
  property_type?: PropertyType;
  property_id?: string | number;
  owner_only?: boolean;
  bbox?: string; // "min_lng,min_lat,max_lng,max_lat"
}


export interface BoundingBox {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

export interface OfflineTileBounds {
  southWest: { lat: number; lng: number };
  northEast: { lat: number; lng: number };
  center: { lat: number; lng: number };
  zoom_levels: number[];
}

export interface PropertyPinpoint {
  id: number | string;
  owner?: number | string | null;
  owner_username?: string;
  property_type: PropertyType;
  property_id: string;
  title: string;
  latitude: number | string;
  longitude: number | string;
  formatted_address?: string;
  city?: string;
  area?: string;
  postal_code?: string;
  landmark?: string;
  directions_guide?: string;
  is_auto_fetched: boolean;
  gps_accuracy?: number | null;
  offline_map_data?: Record<string, unknown>;
  offline_tile_bounds?: OfflineTileBounds;
  is_verified: boolean;
  distance_meters?: number;
  created_at: string;
  updated_at: string;
}

export interface AutoFetchPinpointPayload {
  property_type: PropertyType;
  property_id?: number | string | null;
  title?: string;
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  formatted_address?: string;
  landmark?: string;
  directions_guide?: string;
  sync_property_record?: boolean;
}

export interface OfflineMapPackageResponse {
  pinpoint: PropertyPinpoint;
  offline_tile_bounds: OfflineTileBounds;
  center: {
    latitude: number;
    longitude: number;
  };
  offline_tile_template: string;
  recommended_zoom_range: number[];
  directions_guide: string;
  landmark: string;
}

export interface MapPinpointsQueryParams {
  property_type?: PropertyType;
  property_id?: string | number;
  owner_only?: boolean;
  bbox?: string; // "min_lng,min_lat,max_lng,max_lat"
}