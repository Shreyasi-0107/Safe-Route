// ============================================
// SafeRoute - Dashboard Logic (dashboard.js)
// Loads incidents, stats, filters, feed & analytics
// ============================================

let allIncidents = [];
let allShelters = [];
let currentFilter = 'all';
let showingShelters = false;
let currentSearch = '';
let selectedIncidentId = null;

// Initialize dashboard
(async function initDashboard() {
    initMap('map');
    await loadDashboardData();

    // Handle optional deep links (?type=... or ?incident=...)
    const params = new URLSearchParams(window.location.search);
    const typeParam = params.get('type');
    const incidentParam = params.get('incident');

    if (typeParam) {
        const btn = document.querySelector(`.filter-btn[data-type="${typeParam}"]`);
        if (btn) filterIncidents(typeParam, btn);
    }

    if (incidentParam) {
        setTimeout(() => focusOnIncident(incidentParam), 250);
    }
})();

// Load all dashboard data
async function loadDashboardData() {
    try {
        const [incData, shelData] = await Promise.all([
            apiFetch('/incidents?status=active&limit=200'),
            apiFetch('/shelters?status=open')
        ]);

        if (incData?.success) {
            allIncidents = incData.incidents || [];
            addIncidentMarkers(allIncidents);
            renderIncidentFeed(getFilteredIncidents());
            updateStats(allIncidents, allShelters);
            renderSeverityDistribution(allIncidents);
            renderAnalyticsView(allIncidents, allShelters);
        }

        if (shelData?.success) {
            allShelters = shelData.shelters || [];
            addShelterMarkers(allShelters);
            updateStats(allIncidents, allShelters);
            renderAnalyticsView(allIncidents, allShelters);
        }

        if (!new URLSearchParams(window.location.search).get('incident')) {
            fitMapToMarkers();
        }
    } catch (err) {
        console.error('Dashboard load error:', err);
        const feed = document.getElementById('incidentFeed');
        if (feed) feed.innerHTML = '<p class="no-data">Failed to load data.</p>';
    }
}

function getFilteredIncidents() {
    return allIncidents.filter(inc => {
        const matchesType = currentFilter === 'all' || inc.type === currentFilter;
        const q = currentSearch.trim().toLowerCase();
        const matchesSearch = !q ||
            (inc.title || '').toLowerCase().includes(q) ||
            (inc.description || '').toLowerCase().includes(q) ||
            (inc.location?.address || '').toLowerCase().includes(q);
        return matchesType && matchesSearch;
    });
}

// Update stats bar with smooth count-up animation
function updateStats(incidents, shelters) {
    const activeEl = document.getElementById('activeCount');
    const criticalEl = document.getElementById('criticalCount');
    const shelterEl = document.getElementById('shelterCount');
    const verifiedEl = document.getElementById('verifiedTotalCount');

    if (activeEl) animateCounter(activeEl, incidents.length);
    if (criticalEl) animateCounter(criticalEl, incidents.filter(i => i.severity === 'critical' || i.severity === 'high').length);
    if (shelterEl) animateCounter(shelterEl, shelters.length);
    if (verifiedEl) {
        const totalVer = incidents.reduce((sum, i) => sum + (i.verificationCount || 0), 0);
        animateCounter(verifiedEl, totalVer);
    }
}

// Render mini severity distribution bar in sidebar
function renderSeverityDistribution(incidents) {
    const bar = document.getElementById('sevDistBar');
    const legend = document.getElementById('sevDistLegend');
    if (!bar || !legend) return;

    const total = incidents.length || 1;
    const counts = {
        critical: incidents.filter(i => i.severity === 'critical').length,
        high: incidents.filter(i => i.severity === 'high').length,
        medium: incidents.filter(i => i.severity === 'medium').length,
        low: incidents.filter(i => i.severity === 'low').length
    };

    bar.innerHTML = `
        <div class="sev-dist-seg" style="width:${(counts.critical / total) * 100}%; background:#FF4D5A;" title="Critical: ${counts.critical}"></div>
        <div class="sev-dist-seg" style="width:${(counts.high / total) * 100}%; background:#FF7A2F;" title="High: ${counts.high}"></div>
        <div class="sev-dist-seg" style="width:${(counts.medium / total) * 100}%; background:#FBBF24;" title="Medium: ${counts.medium}"></div>
        <div class="sev-dist-seg" style="width:${(counts.low / total) * 100}%; background:#34D399;" title="Low: ${counts.low}"></div>
    `;

    legend.innerHTML = `
        <span style="color:#FF6B77">CRIT ${counts.critical}</span>
        <span style="color:#FB923C">HIGH ${counts.high}</span>
        <span style="color:#FBBF24">MED ${counts.medium}</span>
        <span style="color:#34D399">LOW ${counts.low}</span>
    `;
}

// Render the incident feed sidebar
function renderIncidentFeed(incidents) {
    const feed = document.getElementById('incidentFeed');
    const countLabel = document.getElementById('feedCountBadge');
    if (!feed) return;

    if (countLabel) countLabel.textContent = incidents.length;

    if (incidents.length === 0) {
        feed.innerHTML = '<p class="no-data">No incidents match your filter</p>';
        return;
    }

    feed.innerHTML = incidents.map(inc => `
        <div class="feed-item severity-${inc.severity} ${selectedIncidentId === inc._id ? 'selected' : ''}" onclick="focusOnIncident('${inc._id}')">
            <div class="feed-item-header">
                <span class="feed-item-title">
                    <span style="color:${getTypeColor(inc.type)}; display:inline-flex; flex-shrink:0;">${getTypeSvg(inc.type, 14)}</span>
                    <span>${escapeHtml(inc.title)}</span>
                </span>
                <span class="severity-badge severity-${inc.severity}">${escapeHtml(inc.severity)}</span>
            </div>
            <div class="feed-item-desc">${escapeHtml((inc.description || '').substring(0, 90))}</div>
            <div class="feed-item-meta">
                <span>✓ ${inc.verificationCount || 0} confirmed</span>
                <span>${timeAgo(inc.createdAt)}</span>
            </div>
        </div>
    `).join('');
}

// Search filter inside feed
function handleFeedSearch(val) {
    currentSearch = val || '';
    if (showingShelters) {
        const q = currentSearch.trim().toLowerCase();
        const filteredShelters = allShelters.filter(s =>
            !q || (s.name || '').toLowerCase().includes(q) || (s.address || '').toLowerCase().includes(q)
        );
        renderShelterFeed(filteredShelters);
        addShelterMarkers(filteredShelters);
        return;
    }
    const filtered = getFilteredIncidents();
    renderIncidentFeed(filtered);
    addIncidentMarkers(filtered);
}

// Focus map on a specific incident
function focusOnIncident(id) {
    selectedIncidentId = id;
    switchDashboardView('map');

    const marker = incidentMarkers.find(m => m.incidentData?._id === id);
    if (marker) {
        const coords = marker.incidentData.location.coordinates;
        focusOnPoint(coords[1], coords[0], 16);
        marker.openPopup();
    }
    if (!showingShelters) {
        renderIncidentFeed(getFilteredIncidents());
    }
}

// Filter incidents by type
function filterIncidents(type, btn) {
    showingShelters = false;
    currentFilter = type;

    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll(`.filter-btn[data-type="${type}"]`).forEach(b => b.classList.add('active'));
    if (btn) btn.classList.add('active');

    const filtered = getFilteredIncidents();

    addIncidentMarkers(filtered);
    addShelterMarkers(allShelters);
    renderIncidentFeed(filtered);

    if (filtered.length > 0 && incidentMarkers.length > 0) {
        const group = L.featureGroup(incidentMarkers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

// Show shelters on map
function filterShelters(btn) {
    showingShelters = true;

    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.filter-btn[data-type="shelter"]').forEach(b => b.classList.add('active'));
    if (btn) btn.classList.add('active');

    clearIncidentMarkers();
    addShelterMarkers(allShelters);
    renderShelterFeed(allShelters);

    if (shelterMarkers.length > 0) {
        const group = L.featureGroup(shelterMarkers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

function renderShelterFeed(shelters) {
    const feed = document.getElementById('incidentFeed');
    const countLabel = document.getElementById('feedCountBadge');
    if (countLabel) countLabel.textContent = shelters.length;

    if (!feed) return;
    if (shelters.length === 0) {
        feed.innerHTML = '<p class="no-data">No open shelters found</p>';
        return;
    }

    feed.innerHTML = shelters.map(s => `
        <div class="feed-item" style="border-left-color:#38BDF8" onclick="focusOnShelter('${s._id}')">
            <div class="feed-item-header">
                <span class="feed-item-title">
                    <span style="color:#38BDF8; display:inline-flex; flex-shrink:0;">${getTypeSvg('shelter_open', 14)}</span>
                    <span>${escapeHtml(s.name)}</span>
                </span>
                <span class="severity-badge severity-low">${escapeHtml(s.status)}</span>
            </div>
            <div class="feed-item-desc">${escapeHtml(s.address)}</div>
            <div class="feed-item-meta">
                <span>${s.currentOccupancy || 0}/${s.capacity} occupied</span>
                <span>${s.facilities?.length || 0} facilities</span>
            </div>
        </div>
    `).join('');
}

// Focus on a shelter
function focusOnShelter(id) {
    switchDashboardView('map');
    const marker = shelterMarkers.find(m => m.shelterData?._id === id);
    if (marker) {
        const coords = marker.shelterData.location.coordinates;
        focusOnPoint(coords[1], coords[0], 16);
        marker.openPopup();
    }
}

// Switch between Live Map view and Analytics view
function switchDashboardView(view) {
    const mapContainer = document.getElementById('mapWorkspace');
    const analyticsPanel = document.getElementById('analyticsPanel');
    const btnMap = document.getElementById('viewMapBtn');
    const btnAnalytics = document.getElementById('viewAnalyticsBtn');
    const railMap = document.getElementById('railMapBtn');
    const railAnalytics = document.getElementById('railAnalyticsBtn');

    if (!mapContainer || !analyticsPanel) return;

    const isAnalytics = view === 'analytics';
    mapContainer.style.display = isAnalytics ? 'none' : '';
    analyticsPanel.classList.toggle('active', isAnalytics);

    if (btnMap) btnMap.classList.toggle('active', !isAnalytics);
    if (btnAnalytics) btnAnalytics.classList.toggle('active', isAnalytics);
    if (railMap) railMap.classList.toggle('active', !isAnalytics);
    if (railAnalytics) railAnalytics.classList.toggle('active', isAnalytics);

    if (!isAnalytics && map) {
        setTimeout(() => map.invalidateSize(), 120);
    }
}

// Render real-time Analytics Charts from loaded incidents & shelters
function renderAnalyticsView(incidents, shelters) {
    const typeChartEl = document.getElementById('analyticsTypeChart');
    const sevDonutEl = document.getElementById('analyticsSeverityChart');
    const activityEl = document.getElementById('analyticsRecentActivity');
    const shelterCapEl = document.getElementById('analyticsShelterSummary');

    if (typeChartEl) {
        const counts = {};
        incidents.forEach(i => { counts[i.type] = (counts[i.type] || 0) + 1; });
        const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        const max = entries.length ? entries[0][1] : 1;

        typeChartEl.innerHTML = entries.length ? entries.map(([type, count]) => `
            <div class="chart-bar-row">
                <div class="chart-bar-label">
                    <span style="color:${getTypeColor(type)}; display:inline-flex;">${getTypeSvg(type, 14)}</span>
                    <span>${escapeHtml(getTypeLabel(type))}</span>
                </div>
                <div class="chart-bar-track">
                    <div class="chart-bar-fill" style="width:${(count / max) * 100}%; background:${getTypeColor(type)};"></div>
                </div>
                <div class="chart-bar-val">${count}</div>
            </div>
        `).join('') : '<p class="no-data">No active incident data</p>';
    }

    if (sevDonutEl) {
        const total = incidents.length;
        const levels = [
            { key: 'critical', label: 'Critical', color: '#FF4D5A' },
            { key: 'high', label: 'High', color: '#FF7A2F' },
            { key: 'medium', label: 'Medium', color: '#FBBF24' },
            { key: 'low', label: 'Low', color: '#34D399' }
        ];
        const radius = 52;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        const segments = levels.map(l => {
            const count = incidents.filter(i => i.severity === l.key).length;
            const pct = total > 0 ? count / total : 0;
            const dash = pct * circumference;
            const seg = `<circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="${l.color}" stroke-width="14" stroke-dasharray="${dash} ${circumference - dash}" stroke-dashoffset="${-offset}" stroke-linecap="butt"/>`;
            offset += dash;
            return { ...l, count, pct: Math.round(pct * 100), seg };
        });

        sevDonutEl.innerHTML = `
            <div class="donut-wrap">
                <svg width="140" height="140" viewBox="0 0 140 140" style="transform:rotate(-90deg); flex-shrink:0;">
                    <circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="rgba(255,255,255,0.06)" stroke-width="14"/>
                    ${segments.map(s => s.seg).join('')}
                </svg>
                <div class="donut-legend">
                    ${segments.map(s => `
                        <div class="donut-legend-row">
                            <span style="display:flex; align-items:center; gap:0.5rem;">
                                <span style="width:10px; height:10px; border-radius:50%; background:${s.color}; display:inline-block;"></span>
                                <span>${s.label}</span>
                            </span>
                            <span class="mono" style="color:var(--white); font-weight:600;">${s.count} (${s.pct}%)</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    if (activityEl) {
        const recent = incidents.slice(0, 6);
        activityEl.innerHTML = recent.length ? recent.map(inc => `
            <div class="report-item" style="cursor:pointer;" onclick="focusOnIncident('${inc._id}')">
                <div class="report-info">
                    <span style="color:${getTypeColor(inc.type)}; display:inline-flex;">${getTypeSvg(inc.type, 16)}</span>
                    <div>
                        <strong style="color:var(--white); font-size:0.86rem;">${escapeHtml(inc.title)}</strong>
                        <div class="report-meta">
                            <span class="severity-badge severity-${inc.severity}">${escapeHtml(inc.severity)}</span>
                            <span>${escapeHtml(inc.location?.address || getTypeLabel(inc.type))}</span>
                        </div>
                    </div>
                </div>
                <span class="mono" style="font-size:0.74rem; color:var(--gray);">${timeAgo(inc.createdAt)}</span>
            </div>
        `).join('') : '<p class="no-data">No recent activity</p>';
    }

    if (shelterCapEl) {
        const totalCap = shelters.reduce((sum, s) => sum + (s.capacity || 0), 0);
        const totalOcc = shelters.reduce((sum, s) => sum + (s.currentOccupancy || 0), 0);
        const avail = Math.max(0, totalCap - totalOcc);
        const pct = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;

        shelterCapEl.innerHTML = `
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:0.75rem; margin-bottom:1rem;">
                <div style="padding:0.75rem; border-radius:12px; background:rgba(255,255,255,0.03); border:1px solid var(--line);">
                    <div class="mono" style="font-size:1.3rem; font-weight:700; color:var(--safe-bright);">${shelters.length}</div>
                    <div style="font-size:0.74rem; color:var(--gray);">Open Shelters</div>
                </div>
                <div style="padding:0.75rem; border-radius:12px; background:rgba(255,255,255,0.03); border:1px solid var(--line);">
                    <div class="mono" style="font-size:1.3rem; font-weight:700; color:var(--white);">${avail}</div>
                    <div style="font-size:0.74rem; color:var(--gray);">Available Spots</div>
                </div>
                <div style="padding:0.75rem; border-radius:12px; background:rgba(255,255,255,0.03); border:1px solid var(--line);">
                    <div class="mono" style="font-size:1.3rem; font-weight:700; color:var(--primary);">${pct}%</div>
                    <div style="font-size:0.74rem; color:var(--gray);">Occupancy</div>
                </div>
            </div>
            <div class="capacity-bar" style="height:10px;">
                <div class="capacity-fill" style="width:${pct}%;"></div>
            </div>
            <p style="font-size:0.78rem; color:var(--gray); margin-top:0.5rem;">${totalOcc} of ${totalCap} total emergency shelter capacity currently occupied.</p>
        `;
    }
}
