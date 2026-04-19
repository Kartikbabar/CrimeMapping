'use client';
import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, LayersControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
// Heatmap removed - using points only
import { FIRService, CommunityAlertService, MAHARASHTRA_DISTRICTS } from '../../lib/firebase';

// Fix for default markers
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Comprehensive Maharashtra crime data
// Real-time data points only

// District-wise crime statistics
const districtStats = {
  'Mumbai': { total: 347, highRisk: 45, mediumRisk: 28, lowRisk: 12, trend: 'increasing' },
  'Pune': { total: 295, highRisk: 32, mediumRisk: 35, lowRisk: 18, trend: 'stable' },
  'Nagpur': { total: 128, highRisk: 15, mediumRisk: 22, lowRisk: 10, trend: 'increasing' },
  'Thane': { total: 215, highRisk: 28, mediumRisk: 25, lowRisk: 12, trend: 'decreasing' },
  'Nashik': { total: 142, highRisk: 18, mediumRisk: 20, lowRisk: 8, trend: 'stable' },
  'Aurangabad': { total: 118, highRisk: 12, mediumRisk: 18, lowRisk: 6, trend: 'increasing' },
};

// Heatmap removed - using points only for better clarity

// Map Controller
function MapController({ center, zoom, points }) {
  const map = useMap();
  useEffect(() => {
    if (points && points.length > 0) {
      const bounds = L.latLngBounds(points.map(p => [p.lat, p.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    } else {
      map.setView(center, zoom);
    }
  }, [points, center, zoom, map]);
  return null;
}

function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const AdvancedCrimeMap = ({ userRole, userDistrict, userLocation = null }) => {
  const defaultCenter = userLocation ? [userLocation.lat, userLocation.lng] : [19.6633, 76.7794];
  const [viewport, setViewport] = useState({
    center: defaultCenter,
    zoom: userRole === 'citizen' && userLocation ? 12 : 7
  });
  const [liveCrimes, setLiveCrimes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedView, setSelectedView] = useState('points'); // Default to points only
  const [crimeFilter, setCrimeFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all');
  const [selectedCrime, setSelectedCrime] = useState(null);
  const [areaReports, setAreaReports] = useState([]);
  const [showCommunityReports, setShowCommunityReports] = useState(true);
  const [nearbyOnly, setNearbyOnly] = useState(userRole === 'citizen');
  const mapRef = useRef();
  const mapInstanceRef = useRef();

  useEffect(() => {
    const district = userDistrict || 'Mumbai';
    let unsub = null;
    let unsubArea = null;

    try {
      unsub = userRole === 'citizen'
        ? FIRService.subscribeToDistrictFIRs(district, (firs) => {
          const formatted = firs.map(f => {
            const lat = Number(f.coordinatesLat) || Number(f.coordinates?.lat) || Number(MAHARASHTRA_DISTRICTS[f.district]?.lat) || 19.0760;
            const lng = Number(f.coordinatesLng) || Number(f.coordinates?.lng) || Number(MAHARASHTRA_DISTRICTS[f.district]?.lng) || 72.8777;
            return {
              id: f.id,
              lat,
              lng,
              type: f.type || f.category || 'Unknown',
              severity: f.priority === 'Critical' ? 'High' : f.priority || 'Medium',
              district: f.district || '',
              status: f.status || 'Pending',
              date: f.registrationDate || f.createdAt || '',
              intensity: f.priority === 'Critical' ? 1.0 : f.priority === 'High' ? 0.8 : 0.5
            };
          });
          setLiveCrimes(formatted);
          setLoading(false);
        })
        : FIRService.subscribeToFIRs((firs) => {
          const formatted = firs.map(f => {
            const lat = Number(f.coordinatesLat) || Number(f.coordinates?.lat) || Number(MAHARASHTRA_DISTRICTS[f.district]?.lat) || 19.0760;
            const lng = Number(f.coordinatesLng) || Number(f.coordinates?.lng) || Number(MAHARASHTRA_DISTRICTS[f.district]?.lng) || 72.8777;
            return {
              id: f.id,
              lat,
              lng,
              type: f.type || f.category || 'Unknown',
              severity: f.priority === 'Critical' ? 'High' : f.priority || 'Medium',
              district: f.district || '',
              status: f.status || 'Pending',
              date: f.registrationDate || f.createdAt || '',
              intensity: f.priority === 'Critical' ? 1.0 : f.priority === 'High' ? 0.8 : 0.5
            };
          });
          setLiveCrimes(formatted);
          setLoading(false);
        });

      unsubArea = CommunityAlertService.subscribeToDistrictReports(district, (reports) => {
        setAreaReports(reports);
      });
    } catch (error) {
      console.error('CrimeMap subscription error:', error);
    }

    return () => {
      if (unsub && typeof unsub === 'function') {
        try {
          unsub();
        } catch (error) {
          console.error('CrimeMap FIR unsubscribe error:', error);
        }
      }
      if (unsubArea && typeof unsubArea === 'function') {
        try {
          unsubArea();
        } catch (error) {
          console.error('CrimeMap area reports unsubscribe error:', error);
        }
      }
    };
  }, [userRole, userDistrict]);

  const handleMapReady = (map) => {
    mapInstanceRef.current = map;
  };

  useEffect(() => {
    if (userRole === 'citizen' && userLocation?.lat != null && userLocation?.lng != null) {
      setViewport(prev => ({ ...prev, center: [userLocation.lat, userLocation.lng], zoom: 13 }));
    }
  }, [userRole, userLocation?.lat, userLocation?.lng]);

  const handleZoomToCitizen = () => {
    if (userLocation?.lat != null && userLocation?.lng != null) {
      setNearbyOnly(true);
      setViewport({
        center: [userLocation.lat, userLocation.lng],
        zoom: 14
      });
    }
  };

  const handleZoomOutState = () => {
    const districtProfile = MAHARASHTRA_DISTRICTS[userDistrict || 'Mumbai'];
    const center = districtProfile ? [districtProfile.lat, districtProfile.lng] : [19.6633, 76.7794];
    setNearbyOnly(false);
    setViewport({
      center,
      zoom: 7
    });
  };

  // Filter crimes based on selections
  const getFilteredCrimes = () => {
    let filtered = [...liveCrimes];

    if (crimeFilter !== 'all') {
      filtered = filtered.filter(crime =>
        String(crime.type || '').toLowerCase().includes(crimeFilter.toLowerCase())
      );
    }

    if (timeFilter !== 'all') {
      const now = new Date();
      const filterDate = new Date();
      if (timeFilter === '7days') filterDate.setDate(now.getDate() - 7);
      else if (timeFilter === '30days') filterDate.setDate(now.getDate() - 30);
      filtered = filtered.filter(crime => {
        const crimeDate = crime.date ? new Date(crime.date) : null;
        if (!crimeDate || isNaN(crimeDate.getTime())) return false;
        return crimeDate >= filterDate;
      });
    }

    if (userRole === 'police' && userDistrict) {
      filtered = filtered.filter(crime => crime.district === userDistrict);
    }

    if (userRole === 'citizen' && userDistrict) {
      filtered = filtered.filter(crime => crime.district === userDistrict);
    }

    // For citizens: when nearbyOnly is enabled, keep only crimes close to their live GPS
    if (userRole === 'citizen' && userLocation && filtered.length > 0 && nearbyOnly) {
      const MAX_DISTANCE_KM = 10; // "Nearby" radius
      filtered = filtered
        .filter(c => typeof c.lat === 'number' && typeof c.lng === 'number' && !Number.isNaN(c.lat) && !Number.isNaN(c.lng))
        .map(c => ({
          ...c,
          _dist: haversineDistance(userLocation.lat, userLocation.lng, c.lat, c.lng)
        }))
        .filter(c => c._dist <= MAX_DISTANCE_KM)
        .sort((a, b) => a._dist - b._dist)
        .slice(0, 100)
        .map(({ _dist, ...c }) => c);
    }

    return filtered;
  };

  const filteredCrimes = getFilteredCrimes();

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'High': return '#ef4444';
      case 'Medium': return '#f59e0b';
      case 'Low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Under Investigation': return '#ef4444';
      case 'Case Filed': return '#f59e0b';
      case 'Investigated': return '#3b82f6';
      case 'Resolved': return '#10b981';
      default: return '#6b7280';
    }
  };

  const getRiskLevel = (district) => {
    const stats = districtStats[district];
    if (!stats) return 'low';

    const riskScore = (stats.highRisk * 3 + stats.mediumRisk * 2 + stats.lowRisk) / stats.total;
    if (riskScore > 2) return 'high';
    if (riskScore > 1.5) return 'medium';
    return 'low';
  };

  return (
    <div style={{
      background: '#1e293b',
      borderRadius: '1rem',
      padding: '1.5rem',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.2)',
      border: '1px solid #334155',
      color: '#f8fafc'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: '#f8fafc',
            marginBottom: '0.5rem'
          }}>
            Crime Intelligence Map
          </h2>
          <p style={{
            color: '#94a3b8',
            fontSize: '0.9rem'
          }}>
            {userRole === 'police'
              ? `Monitoring crime activity in ${userDistrict || 'your district'}`
              : 'Public safety intelligence map'
            }
          </p>
        </div>

        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>

          {/* Crime Type Filter */}
          <select
            value={crimeFilter}
            onChange={(e) => setCrimeFilter(e.target.value)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.5rem',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f1f5f9',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}
          >
            <option value="all">All Crime Types</option>
            <option value="theft">Theft & Robbery</option>
            <option value="assault">Assault & Violence</option>
            <option value="cyber">Cyber Crime</option>
            <option value="vehicle">Vehicle Theft</option>
            <option value="burglary">Burglary</option>
            <option value="fraud">Fraud</option>
          </select>

          {/* Time Filter */}
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            style={{
              padding: '0.5rem 1rem',
              borderRadius: '0.5rem',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f1f5f9',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}
          >
            <option value="all">All Time</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
          </select>

          {/* Citizen zoom controls */}
          {userRole === 'citizen' && (
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handleZoomToCitizen}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #22c55e',
                  backgroundColor: nearbyOnly ? '#22c55e' : 'transparent',
                  color: nearbyOnly ? '#0f172a' : '#bbf7d0',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                My Area Only
              </button>
              <button
                type="button"
                onClick={handleZoomOutState}
                style={{
                  padding: '0.5rem 0.9rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #38bdf8',
                  backgroundColor: !nearbyOnly ? '#38bdf8' : 'transparent',
                  color: !nearbyOnly ? '#0f172a' : '#e0f2fe',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Zoom Out – State View
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Map Container */}
      <div style={{
        height: '600px',
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1px solid #334155',
        position: 'relative'
      }}>
        <MapContainer
          center={viewport.center}
          zoom={viewport.zoom}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
          ref={mapRef}
          whenReady={({ target }) => handleMapReady(target)}
        >
          <MapController center={viewport.center} zoom={viewport.zoom} points={filteredCrimes} />

          {/* Base Layers */}
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Tactical Dark Map">
              <TileLayer
                attribution='&copy; CARTO'
                url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Command Center Map">
              <TileLayer
                attribution='&copy; OpenStreetMap'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
            </LayersControl.BaseLayer>

            {/* Heatmap removed - using points only */}

            <LayersControl.Overlay checked name="Community Red Zones">
              <div style={{ display: 'none' }}>
                {/* Trigger for the circle markers below */}
              </div>
            </LayersControl.Overlay>

            <LayersControl.Overlay name="Jurisdiction View">
              {Object.entries(MAHARASHTRA_DISTRICTS).map(([name, data]) => (
                <CircleMarker
                  key={name}
                  center={[data.lat, data.lng]}
                  radius={50}
                  color="#3b82f6"
                  weight={1}
                  fillOpacity={0.05}
                >
                  <Popup>
                    <strong>Jurisdiction: {name} District</strong><br />
                    Status: High Readiness
                  </Popup>
                </CircleMarker>
              ))}
            </LayersControl.Overlay>
          </LayersControl>

          {/* Crime Points - Always visible */}
          {filteredCrimes.map((crime, index) => (
            <CircleMarker
              key={crime.id ?? `marker-${crime.lat}-${crime.lng}-${index}`}
              center={[crime.lat, crime.lng]}
              radius={8}
              fillColor={getSeverityColor(crime.severity)}
              color={getSeverityColor(crime.severity)}
              weight={2}
              opacity={0.8}
              fillOpacity={0.6}
              eventHandlers={{
                click: () => setSelectedCrime(crime)
              }}
            >
              <Popup>
                <div style={{ minWidth: '250px' }}>
                  <h3 style={{
                    margin: '0 0 0.5rem 0',
                    color: getSeverityColor(crime.severity),
                    fontSize: '1.1rem',
                    fontWeight: 'bold'
                  }}>
                    {crime.type ?? 'Unknown'}
                  </h3>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong>District:</strong> {crime.district ?? '—'}
                  </div>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong>Date:</strong> {crime.date ? (() => {
                      const d = new Date(crime.date);
                      return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN');
                    })() : '—'}
                  </div>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong>Status:</strong>
                    <span style={{
                      marginLeft: '0.5rem',
                      padding: '0.2rem 0.5rem',
                      backgroundColor: getStatusColor(crime.status),
                      color: 'white',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '500'
                    }}>
                      {crime.status ?? '—'}
                    </span>
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span style={{
                      padding: '0.25rem 0.75rem',
                      backgroundColor: getSeverityColor(crime.severity),
                      color: 'white',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: '500'
                    }}>
                      {crime.severity ?? 'Medium'} Risk
                    </span>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Community Reported Red Zones */}
          {showCommunityReports && areaReports.map(report => (
            <CircleMarker
              key={report.id}
              center={[report.lat || 19.0760, report.lng || 72.8777]}
              radius={12}
              fillColor="#f59e0b"
              color="#f59e0b"
              weight={1}
              opacity={0.4}
              fillOpacity={0.2}
            >
              <Popup>
                <div style={{ minWidth: '200px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.2rem' }}>⚠️</span>
                    <strong style={{ color: '#f59e0b' }}>COMMUNITY CONCERN</strong>
                  </div>
                  <div style={{ fontSize: '1rem', fontWeight: '800', marginBottom: '0.25rem' }}>{report.type}</div>
                  <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.75rem' }}> Landmark: {report.location}</div>
                  <div style={{ fontSize: '0.85rem', color: '#475569', fontStyle: 'italic', background: '#f8fafc', padding: '0.5rem', borderRadius: '4px' }}>
                    "{report.description}"
                  </div>
                  <div style={{ marginTop: '0.75rem', fontSize: '0.7rem', color: '#94a3b8' }}>
                    Reported by: {report.userName}
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {/* Citizen's current location marker */}
          {userRole === 'citizen' && userLocation?.lat != null && userLocation?.lng != null && (
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={10}
              fillColor="#22c55e"
              color="#22c55e"
              weight={2}
              opacity={0.9}
              fillOpacity={0.4}
            >
              <Popup>
                <div style={{ fontSize: '0.85rem' }}>
                  <strong>Your Current Location</strong>
                  <div>Crimes shown are closest to this point.</div>
                </div>
              </Popup>
            </CircleMarker>
          )}
        </MapContainer>

        {/* Legend */}
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          backdropFilter: 'blur(10px)',
          padding: '1rem',
          borderRadius: '0.5rem',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
          border: '1px solid #334155',
          zIndex: 1000,
          minWidth: '200px'
        }}>
          <h4 style={{
            marginBottom: '0.5rem',
            fontSize: '0.9rem',
            fontWeight: '600',
            color: '#f8fafc',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Crime Severity
          </h4>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', backgroundColor: '#ef4444', borderRadius: '50%' }}></div>
              <span>High Risk</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', backgroundColor: '#f59e0b', borderRadius: '50%' }}></div>
              <span>Medium Risk</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '12px', height: '12px', backgroundColor: '#10b981', borderRadius: '50%' }}></div>
              <span>Low Risk</span>
            </div>
          </div>
        </div>

        {/* Statistics Panel */}
        <div style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          backdropFilter: 'blur(10px)',
          padding: '1.5rem',
          borderRadius: '0.5rem',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)',
          border: '1px solid #334155',
          zIndex: 1000,
          minWidth: '280px'
        }}>
          <h4 style={{
            marginBottom: '1rem',
            fontSize: '1rem',
            fontWeight: '700',
            color: '#f8fafc'
          }}>
            📊 Crime Statistics
          </h4>

          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '14px', color: '#666', marginBottom: '0.25rem' }}>Total Crimes Displayed</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3b82f6' }}>
              {filteredCrimes.length}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '0.25rem' }}>High Risk</div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#ef4444' }}>
                {filteredCrimes.filter(c => c.severity === 'High').length}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666', marginBottom: '0.25rem' }}>Medium Risk</div>
              <div style={{ fontSize: '16px', fontWeight: '600', color: '#f59e0b' }}>
                {filteredCrimes.filter(c => c.severity === 'Medium').length}
              </div>
            </div>
          </div>

          {userRole !== 'police' && (
            <div style={{
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid #e5e7eb',
              fontSize: '12px',
              color: '#666'
            }}>
              <strong>Top Districts:</strong>
              <div style={{ marginTop: '0.5rem' }}>
                {Object.entries(districtStats)
                  .sort(([, a], [, b]) => b.total - a.total)
                  .slice(0, 3)
                  .map(([district, stats]) => (
                    <div key={district} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <span>{district}</span>
                      <span style={{
                        color: getRiskLevel(district) === 'high' ? '#ef4444' :
                          getRiskLevel(district) === 'medium' ? '#f59e0b' : '#10b981',
                        fontWeight: '500'
                      }}>
                        {stats.total} crimes
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginTop: '1.5rem'
      }}>
        <div style={{
          backgroundColor: '#f0f9ff',
          padding: '1.25rem',
          borderRadius: '0.75rem',
          textAlign: 'center',
          border: '1px solid #bae6fd'
        }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#0369a1', marginBottom: '0.5rem' }}>
            {filteredCrimes.length}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#0369a1', fontWeight: '500' }}>
            Crimes Displayed
          </div>
        </div>

        <div style={{
          backgroundColor: '#fef2f2',
          padding: '1.25rem',
          borderRadius: '0.75rem',
          textAlign: 'center',
          border: '1px solid #fecaca'
        }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#dc2626', marginBottom: '0.5rem' }}>
            {filteredCrimes.filter(c => c.severity === 'High').length}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#dc2626', fontWeight: '500' }}>
            High Priority Cases
          </div>
        </div>

        <div style={{
          backgroundColor: '#fffbeb',
          padding: '1.25rem',
          borderRadius: '0.75rem',
          textAlign: 'center',
          border: '1px solid #fed7aa'
        }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#d97706', marginBottom: '0.5rem' }}>
            {Array.from(new Set(filteredCrimes.map(c => c.district).filter(Boolean))).length}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#d97706', fontWeight: '500' }}>
            Affected Districts
          </div>
        </div>

        <div style={{
          backgroundColor: '#f0fdf4',
          padding: '1.25rem',
          borderRadius: '0.75rem',
          textAlign: 'center',
          border: '1px solid #bbf7d0'
        }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 'bold', color: '#059669', marginBottom: '0.5rem' }}>
            {filteredCrimes.filter(c => c.status === 'Resolved').length}
          </div>
          <div style={{ fontSize: '0.875rem', color: '#059669', fontWeight: '500' }}>
            Cases Resolved
          </div>
        </div>
      </div>

      {/* District Intelligence Panel */}
      {userRole !== 'police' && (
        <div style={{
          marginTop: '2rem',
          background: '#f8fafc',
          borderRadius: '12px',
          padding: '1.5rem',
          border: '1px solid #e2e8f0'
        }}>
          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: '600',
            color: '#1e293b',
            marginBottom: '1rem'
          }}>
            📈 District Crime Intelligence
          </h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '1rem'
          }}>
            {Object.entries(districtStats)
              .sort(([, a], [, b]) => b.total - a.total)
              .slice(0, 4)
              .map(([district, stats]) => (
                <div key={district} style={{
                  background: 'white',
                  padding: '1rem',
                  borderRadius: '8px',
                  border: `2px solid ${getRiskLevel(district) === 'high' ? '#fecaca' :
                    getRiskLevel(district) === 'medium' ? '#fed7aa' : '#bbf7d0'
                    }`
                }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem'
                  }}>
                    <h4 style={{
                      fontSize: '1rem',
                      fontWeight: '600',
                      color: '#1e293b',
                      margin: 0
                    }}>
                      {district}
                    </h4>
                    <span style={{
                      padding: '0.25rem 0.5rem',
                      backgroundColor: getRiskLevel(district) === 'high' ? '#ef4444' :
                        getRiskLevel(district) === 'medium' ? '#f59e0b' : '#10b981',
                      color: 'white',
                      borderRadius: '12px',
                      fontSize: '0.75rem',
                      fontWeight: '500'
                    }}>
                      {getRiskLevel(district).toUpperCase()} RISK
                    </span>
                  </div>

                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3b82f6', marginBottom: '0.5rem' }}>
                    {stats.total} crimes
                  </div>

                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.875rem',
                    color: '#64748b'
                  }}>
                    <span>🔴 {stats.highRisk} high</span>
                    <span>🟡 {stats.mediumRisk} medium</span>
                    <span>🟢 {stats.lowRisk} low</span>
                  </div>

                  <div style={{
                    marginTop: '0.5rem',
                    fontSize: '0.75rem',
                    color: stats.trend === 'increasing' ? '#ef4444' :
                      stats.trend === 'decreasing' ? '#10b981' : '#f59e0b',
                    fontWeight: '500'
                  }}>
                    Trend: {stats.trend} {stats.trend === 'increasing' ? '📈' : stats.trend === 'decreasing' ? '📉' : '➡️'}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Crime Details Modal */}
      {selectedCrime && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: '2rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '1rem',
            padding: '2rem',
            maxWidth: '500px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            border: '1px solid #e2e8f0',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{
                fontSize: '1.5rem',
                fontWeight: '600',
                color: '#1e293b',
                margin: 0
              }}>
                Crime Case Details
              </h3>
              <button
                onClick={() => setSelectedCrime(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#64748b'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{
                display: 'inline-block',
                padding: '0.5rem 1rem',
                backgroundColor: getSeverityColor(selectedCrime.severity),
                color: 'white',
                borderRadius: '20px',
                fontWeight: '600',
                fontSize: '0.875rem'
              }}>
                {selectedCrime.type ?? 'Unknown'}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div>
                <strong style={{ color: '#64748b' }}>District:</strong>
                <div style={{ color: '#1e293b', marginTop: '0.25rem' }}>{selectedCrime.district ?? '—'}</div>
              </div>

              <div>
                <strong style={{ color: '#64748b' }}>Date Reported:</strong>
                <div style={{ color: '#1e293b', marginTop: '0.25rem' }}>
                  {selectedCrime.date ? (() => {
                    const d = new Date(selectedCrime.date);
                    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    });
                  })() : '—'}
                </div>
              </div>

              <div>
                <strong style={{ color: '#64748b' }}>Status:</strong>
                <div style={{
                  display: 'inline-block',
                  marginTop: '0.25rem',
                  padding: '0.25rem 0.75rem',
                  backgroundColor: getStatusColor(selectedCrime.status),
                  color: 'white',
                  borderRadius: '12px',
                  fontSize: '0.875rem',
                  fontWeight: '500'
                }}>
                  {selectedCrime.status ?? '—'}
                </div>
              </div>

              <div>
                <strong style={{ color: '#64748b' }}>Risk Level:</strong>
                <div style={{
                  display: 'inline-block',
                  marginTop: '0.25rem',
                  padding: '0.25rem 0.75rem',
                  backgroundColor: getSeverityColor(selectedCrime.severity),
                  color: 'white',
                  borderRadius: '12px',
                  fontSize: '0.875rem',
                  fontWeight: '500'
                }}>
                  {selectedCrime.severity ?? 'Medium'} Risk
                </div>
              </div>
            </div>

            {userRole === 'police' && (
              <div style={{
                padding: '1rem',
                background: '#f0f9ff',
                borderRadius: '8px',
                border: '1px solid #bae6fd'
              }}>
                <h4 style={{ color: '#0369a1', marginBottom: '0.5rem' }}>Police Actions</h4>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button style={{
                    padding: '0.5rem 1rem',
                    background: '#3b82f6',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}>
                    Update Status
                  </button>
                  <button style={{
                    padding: '0.5rem 1rem',
                    background: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}>
                    Escalate Case
                  </button>
                  <button style={{
                    padding: '0.5rem 1rem',
                    background: '#10b981',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}>
                    Assign Officer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdvancedCrimeMap;