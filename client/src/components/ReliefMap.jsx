import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { calculatePriorityScore, severityColorMap } from '../utils/priorityScore';
import { Home, Phone, Users, Flame } from 'lucide-react';

// Custom SVG Leaflet Pin Generator driven by priority score severity color
const createCustomPinIcon = (severity) => {
  const colorMap = {
    red: '#dc2626',
    yellow: '#ca8a04',
    green: '#16a34a',
  };

  const hexColor = colorMap[severity] || '#16a34a';

  const svgHtml = `
    <div style="position: relative; width: 32px; height: 42px; display: flex; align-items: center; justify-content: center;">
      <svg width="32" height="42" viewBox="0 0 24 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 3px 6px rgba(0,0,0,0.3));">
        <path d="M12 0C5.37 0 0 5.37 0 12C0 21 12 36 12 36C12 36 24 21 24 12C24 5.37 18.63 0 12 0Z" fill="${hexColor}"/>
        <circle cx="12" cy="12" r="5" fill="#FFFFFF"/>
      </svg>
    </div>
  `;

  return L.divIcon({
    html: svgHtml,
    className: 'custom-leaflet-marker',
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
  });
};

const ReliefMap = ({ camps = [], center = [34.05, -118.25], zoom = 8 }) => {
  // Default map center fallback if camps list is provided
  const mapCenter = camps.length > 0 && camps[0].location?.lat
    ? [camps[0].location.lat, camps[0].location.lng]
    : center;

  return (
    <div className="h-[500px] w-full rounded-xl border border-slate-200 overflow-hidden shadow-sm z-10 relative">
      <MapContainer center={mapCenter} zoom={zoom} scrollWheelZoom={true} className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {camps.map((camp) => {
          const lat = camp.location?.lat || 34.05;
          const lng = camp.location?.lng || -118.25;

          const { highestSeverity, priorityScore } = camp.priorityScore !== undefined
            ? camp
            : calculatePriorityScore(camp.needs);

          const customIcon = createCustomPinIcon(highestSeverity);
          const occupancyPct = Math.min(Math.round((camp.currentPopulation / camp.capacity) * 100), 100);

          return (
            <Marker key={camp._id} position={[lat, lng]} icon={customIcon}>
              <Popup className="custom-camp-popup">
                <div className="p-1 space-y-2 max-w-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                    <h4 className="font-bold text-slate-900 text-sm">{camp.name}</h4>
                    <span className={`inline-flex items-center gap-0.5 font-bold text-[10px] px-2 py-0.5 rounded-full border ${severityColorMap[highestSeverity]?.badge}`}>
                      <Flame className="h-3 w-3" />
                      Score: {priorityScore}
                    </span>
                  </div>

                  <div className="text-xs space-y-1 text-slate-600">
                    <p className="font-medium text-slate-700">{camp.location?.address || 'Address set'}</p>
                    {camp.contactPerson?.name && (
                      <p className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {camp.contactPerson.name} ({camp.contactPerson.phone || 'N/A'})
                      </p>
                    )}
                  </div>

                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-0.5">
                      <span>Occupancy</span>
                      <span>{camp.currentPopulation} / {camp.capacity} ({occupancyPct}%)</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full ${
                          occupancyPct >= 90 ? 'bg-red-600' : occupancyPct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${occupancyPct}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default ReliefMap;
