// ============================================
// SafeRoute - Leaflet Map Manager (map.js)
// Initializes Leaflet map, manages markers/popups
// ============================================

// Default center: Phagwara, Punjab area (from seed data)
const DEFAULT_CENTER = [31.22, 75.77];
const DEFAULT_ZOOM = 12;

let map;
let incidentMarkers = [];
let shelterMarkers = [];
let routeLayers = [];

// Initialize the Leaflet map
function initMap(elementId = 'map', center = DEFAULT_CENTER, zoom = DEFAULT_ZOOM) {
    map = L.map(elementId).setView(center, zoom);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(map);

    // Add legend control
    const legend = L.control({ position: 'bottomright' });
    legend.onAdd = function () {
        const div = L.DomUtil.create('div', 'map-legend');
        div.innerHTML = `
            <h4>Signal Legend</h4>
            <div class="legend-item"><span class="legend-dot" style="background:#EF4444; color:#EF4444"></span> Critical</div>
            <div class="legend-item"><span class="legend-dot" style="background:#F97316; color:#F97316"></span> High</div>
            <div class="legend-item"><span class="legend-dot" style="background:#F59E0B; color:#F59E0B"></span> Medium</div>
            <div class="legend-item"><span class="legend-dot" style="background:#10B981; color:#10B981"></span> Low</div>
            <div class="legend-item"><span class="legend-dot" style="background:#38BDF8; color:#38BDF8"></span> Open Shelter</div>
        `;
        return div;
    };
    legend.addTo(map);

    return map;
}

// Create a colored circle marker for incidents
function createIncidentMarker(incident) {
    const coords = incident.location.coordinates; // [lng, lat]
    const color = getMarkerColor(incident.severity);
    const isUrgent = incident.severity === 'critical' || incident.severity === 'high';

    const marker = L.circleMarker([coords[1], coords[0]], {
        radius: incident.severity === 'critical' ? 12 : incident.severity === 'high' ? 10 : 8,
        fillColor: color,
        color: isUrgent ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.75)',
        weight: isUrgent ? 2.5 : 2,
        fillOpacity: 0.9,
        className: isUrgent ? 'hazard-marker-pulse' : ''
    });

    const popupHtml = `
        <div class="popup-content">
            <span class="popup-type" style="color:${getTypeColor(incident.type)}">${getTypeSvg(incident.type, 13)} ${escapeHtml(getTypeLabel(incident.type))}</span>
            <h4>${escapeHtml(incident.title)}</h4>
            <p>${escapeHtml((incident.description || '').substring(0, 130))}${(incident.description?.length || 0) > 130 ? '...' : ''}</p>
            <span class="severity-badge severity-${incident.severity}">${escapeHtml(incident.severity)}</span>
            <div class="popup-meta">
                <span>✓ ${incident.verificationCount || 0} confirmed</span>
                <span>${timeAgo(incident.createdAt)}</span>
            </div>
            ${incident.location.address ? `<p style="font-size:.76rem; margin-top:.4rem; color:var(--dark-light);">📍 ${escapeHtml(incident.location.address)}</p>` : ''}
            ${getVerifyButtons(incident._id)}
        </div>
    `;

    marker.bindPopup(popupHtml, { maxWidth: 295 });
    marker.incidentData = incident;
    return marker;
}

// Create a shelter marker
function createShelterMarker(shelter) {
    const coords = shelter.location.coordinates;
    const marker = L.circleMarker([coords[1], coords[0]], {
        radius: 10,
        fillColor: '#38BDF8',
        color: '#fff',
        weight: 2,
        fillOpacity: 0.88
    });

    const occupancy = shelter.currentOccupancy || 0;
    const pct = shelter.capacity > 0 ? Math.round((occupancy / shelter.capacity) * 100) : 0;

    const popupHtml = `
        <div class="popup-content shelter-popup">
            <span class="popup-type" style="color:#34D399">${getTypeSvg('shelter_open', 13)} Emergency Shelter</span>
            <h4>${escapeHtml(shelter.name)}</h4>
            <p>${escapeHtml(shelter.address)}</p>
            <p>Status: <strong style="color:var(--safe-bright); text-transform:uppercase;">${escapeHtml(shelter.status)}</strong></p>
            <div class="capacity-bar"><div class="capacity-fill" style="width:${pct}%"></div></div>
            <p style="font-size:.78rem; font-family:var(--font-mono);">${occupancy}/${shelter.capacity} occupied (${pct}%)</p>
            ${shelter.facilities?.length ? `<p style="font-size:.76rem;">Facilities: ${escapeHtml(shelter.facilities.join(', '))}</p>` : ''}
            ${shelter.contact?.phone ? `<p style="font-size:.76rem;">Contact: ${escapeHtml(shelter.contact.phone)}</p>` : ''}
        </div>
    `;

    marker.bindPopup(popupHtml, { maxWidth: 295 });
    marker.shelterData = shelter;
    return marker;
}

// Get verify/dispute buttons HTML (only if logged in)
function getVerifyButtons(incidentId) {
    const token = localStorage.getItem('token');
    if (!token) return '';
    return `
        <div class="verify-actions">
            <button class="verify-btn confirm" onclick="verifyIncident('${incidentId}','confirm')">✓ Confirm</button>
            <button class="verify-btn dispute" onclick="verifyIncident('${incidentId}','false_report')">✕ Dispute</button>
        </div>
    `;
}

// Verify/dispute an incident
async function verifyIncident(incidentId, type) {
    try {
        const data = await apiFetch(`/incidents/${incidentId}/verify`, {
            method: 'POST',
            body: JSON.stringify({ type })
        });
        if (data && data.success) {
            showToast(data.message, 'success');
            map.closePopup();
            if (typeof loadDashboardData === 'function') {
                loadDashboardData();
            }
        } else {
            showToast(data?.message || 'Verification failed', 'error');
        }
    } catch (err) {
        showToast('Network error', 'error');
    }
}

// Add incident markers to map
function addIncidentMarkers(incidents) {
    clearIncidentMarkers();
    incidents.forEach(inc => {
        if (inc.location?.coordinates) {
            const marker = createIncidentMarker(inc);
            marker.addTo(map);
            incidentMarkers.push(marker);
        }
    });
}

// Add shelter markers to map
function addShelterMarkers(shelters) {
    clearShelterMarkers();
    shelters.forEach(s => {
        if (s.location?.coordinates) {
            const marker = createShelterMarker(s);
            marker.addTo(map);
            shelterMarkers.push(marker);
        }
    });
}

// Clear markers
function clearIncidentMarkers() { incidentMarkers.forEach(m => map.removeLayer(m)); incidentMarkers = []; }
function clearShelterMarkers() { shelterMarkers.forEach(m => map.removeLayer(m)); shelterMarkers = []; }
function clearRoutes() { routeLayers.forEach(l => map.removeLayer(l)); routeLayers = []; }

// Draw a route polyline on the map
function drawRoute(geometry, color = '#38BDF8', weight = 5, opacity = 0.75) {
    const coords = geometry.coordinates.map(c => [c[1], c[0]]); // [lat, lng]
    const polyline = L.polyline(coords, { color, weight, opacity }).addTo(map);
    routeLayers.push(polyline);
    return polyline;
}

// Focus map on a specific point
function focusOnPoint(lat, lng, zoom = 15) {
    map.setView([lat, lng], zoom);
}

// Fit map to show all markers
function fitMapToMarkers() {
    const allMarkers = [...incidentMarkers, ...shelterMarkers];
    if (allMarkers.length > 0) {
        const group = L.featureGroup(allMarkers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}
