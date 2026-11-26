import { apiClient } from "@/lib/api/client";
import { authApiClient } from "@/lib/api/auth-client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  PropertyGeoJSONCollection,
  PropertyPinpoint,
  MapPinpointsQueryParams,
  AutoFetchPinpointPayload,
  OfflineMapPackageResponse,
  PropertyType,
  MapPlaceItem,
} from "@/types/localmaps.types";

export const localMapsService = {
  /**
   * Fetch GeoJSON FeatureCollection of all property pinpoints with optional bounding box or filters.
   */
  getGeoJSON: (params?: MapPinpointsQueryParams): Promise<PropertyGeoJSONCollection> => {
    return apiClient.get<PropertyGeoJSONCollection>(API_ENDPOINTS.MAPS.GEOJSON, {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Fetch list of MapPlaces (shops, food, viewpoints, attractions, transport, etc.)
   */
  getPlaces: (params?: { category?: string; city?: string; is_featured?: boolean }): Promise<MapPlaceItem[]> => {
    return apiClient.get<MapPlaceItem[]>(API_ENDPOINTS.MAPS.PLACES, {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Fetch lightweight GeoJSON properties bounding-box endpoint.
   * bbox format: "min_lng,min_lat,max_lng,max_lat"
   */
  getMapProperties: (bbox?: string): Promise<PropertyGeoJSONCollection> => {
    return apiClient.get<PropertyGeoJSONCollection>(API_ENDPOINTS.MAPS.PROPERTIES, {
      params: bbox ? { bbox } : undefined,
    });
  },

  /**
   * List pinpoints with full details & pagination/filters.
   */
  getPinpoints: (params?: MapPinpointsQueryParams): Promise<PropertyPinpoint[]> => {
    return apiClient.get<PropertyPinpoint[]>(API_ENDPOINTS.MAPS.PINPOINTS, {
      params: params as Record<string, string | number | boolean | undefined>,
    });
  },

  /**
   * Get single pinpoint by ID.
   */
  getPinpointById: (id: string | number): Promise<PropertyPinpoint> => {
    return apiClient.get<PropertyPinpoint>(`${API_ENDPOINTS.MAPS.PINPOINTS}${id}/`);
  },

  /**
   * Automatically fetch / sync property GPS location from device or geocoding.
   */
  autoFetchLocation: (
    payload: AutoFetchPinpointPayload
  ): Promise<{ message: string; pinpoint: PropertyPinpoint }> => {
    return authApiClient.post(API_ENDPOINTS.MAPS.AUTO_FETCH, payload);
  },

  /**
   * Fetch offline map metadata package and bounding coordinates for offline caching.
   */
  getOfflinePackage: (
    propertyType: PropertyType,
    propertyId: string | number
  ): Promise<OfflineMapPackageResponse> => {
    return apiClient.get<OfflineMapPackageResponse>(API_ENDPOINTS.MAPS.OFFLINE_PACKAGE, {
      params: {
        property_type: propertyType,
        property_id: propertyId,
      },
    });
  },
};
