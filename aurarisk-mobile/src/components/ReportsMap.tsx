import { categoryLabel, type CommunityReport, type Location } from '@aurarisk/shared';
import { Component, type ReactNode, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '../i18n';
import { ReportSummary } from './ReportList';

/** Same style as the web map. Tiles the device has already shown are kept in MapLibre's ambient cache. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';
const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

const REPORT_COLORS: Record<CommunityReport['category'], string> = {
  flooding: '#1565c0',
  road_blocked: '#e65100',
  water_rising: '#c62828',
  drainage_issue: '#6a1b9a',
};
const DEFAULT_REPORT_COLOR = '#455a64';

/**
 * MapLibre looks up its native modules with TurboModuleRegistry.getEnforcing when the package is first
 * imported, so a build without it (Expo Go, or a dev build made before MapLibre was added) throws at
 * import time, which no error boundary can catch. Load it lazily and treat a failure as "map unavailable".
 */
type MapLibre = typeof import('@maplibre/maplibre-react-native');
let mapLibre: MapLibre | null | undefined;
function loadMapLibre(): MapLibre | null {
  if (mapLibre === undefined) {
    try {
      mapLibre = require('@maplibre/maplibre-react-native') as MapLibre;
    } catch (error) {
      console.warn('MapLibre is not available in this build:', error);
      mapLibre = null;
    }
  }
  return mapLibre;
}

/**
 * Catches a render error from the native map (for example a build made before MapLibre was added, or
 * Expo Go, which doesn't include it) so the tab shows a message instead of crashing or going blank.
 */
class MapErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('Map failed to render:', error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

interface Props {
  location: Location;
  reports: CommunityReport[];
}

/** MapLibre map centred on the selected location, with a marker per nearby report. */
export default function ReportsMap({ location, reports }: Props) {
  const { lang, t } = useT();
  const [selected, setSelected] = useState<CommunityReport | null>(null);
  const [styleFailed, setStyleFailed] = useState(false);
  const shown = selected && reports.some((r) => r.id === selected.id) ? selected : null;

  const unavailable = (
    <View style={styles.unavailable}>
      <Text style={styles.unavailableText} accessibilityLiveRegion="polite">
        {t('mobile.mapUnavailable')}
      </Text>
    </View>
  );

  const maplibre = loadMapLibre();
  if (styleFailed || !maplibre) return unavailable;
  const { Camera, Map, Marker } = maplibre;

  return (
    <View style={styles.fill}>
      <MapErrorBoundary fallback={unavailable}>
      <Map
        style={styles.fill}
        mapStyle={MAP_STYLE_URL}
        onDidFailLoadingMap={() => setStyleFailed(true)}
        // Attribution is drawn below as text so it is always visible and translated.
        attribution={false}
        logo={false}
        accessibilityLabel={t('mobile.mapLabel', { place: location.name, count: reports.length })}
      >
        <Camera center={[location.lon, location.lat]} zoom={13} />
        <Marker id="selected-location" lngLat={[location.lon, location.lat]}>
          <View
            style={styles.selectedPin}
            accessible
            accessibilityLabel={t('mobile.selectedLocation', { place: location.name })}
          />
        </Marker>
        {reports.map((r) => (
          <Marker key={r.id} id={r.id} lngLat={[r.location.lon, r.location.lat]}>
            <Pressable
              onPress={() => setSelected(r)}
              accessibilityRole="button"
              accessibilityLabel={t('mobile.reportMarker', { category: categoryLabel(lang, r.category) })}
              hitSlop={8}
            >
              <View style={[styles.reportPin, { backgroundColor: REPORT_COLORS[r.category] ?? DEFAULT_REPORT_COLOR }]} />
            </Pressable>
          </Marker>
        ))}
      </Map>
      </MapErrorBoundary>

      {shown && (
        <View style={styles.card} accessibilityViewIsModal>
          <ReportSummary report={shown} />
          <Pressable onPress={() => setSelected(null)} accessibilityRole="button" style={styles.close}>
            <Text style={styles.closeText}>{t('mobile.close')}</Text>
          </Pressable>
        </View>
      )}

      <Text
        style={styles.attribution}
        accessibilityRole="link"
        onPress={() => Linking.openURL(OSM_COPYRIGHT_URL)}
      >
        {t('mobile.mapAttribution')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  selectedPin: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#0b5cad',
    borderWidth: 3,
    borderColor: '#fff',
  },
  reportPin: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#fff',
  },
  unavailable: { flex: 1, padding: 16, backgroundColor: '#f4f6f8', justifyContent: 'center' },
  unavailableText: { fontSize: 15, lineHeight: 21, color: '#333', textAlign: 'center' },
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 36,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    gap: 8,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  close: { alignSelf: 'flex-end', paddingVertical: 6, paddingHorizontal: 12 },
  closeText: { color: '#0b5cad', fontWeight: '600' },
  attribution: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    fontSize: 11,
    color: '#333',
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
});
