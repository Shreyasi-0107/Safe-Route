// ============================================
// SafeRoute - Common Utilities (common.js)
// Shared across all pages
// ============================================

const API_BASE = '/api';

// Toggle mobile nav
function toggleNav() {
    const nav = document.getElementById('navLinks');
    const burger = document.querySelector('.hamburger');
    if (nav) nav.classList.toggle('active');
    if (burger) burger.classList.toggle('open');
}

// Close mobile nav when clicking outside or on a link
document.addEventListener('click', (e) => {
    const nav = document.getElementById('navLinks');
    const burger = document.querySelector('.hamburger');
    if (!nav || !nav.classList.contains('active')) return;
    if (!nav.contains(e.target) && (!burger || !burger.contains(e.target))) {
        nav.classList.remove('active');
        if (burger) burger.classList.remove('open');
    }
});

// Type -> Emoji icon mapping (preserved for compatibility)
function getTypeIcon(type) {
    const icons = {
        road_blocked: '🚧', waterlogging: '🌊', accident: '💥',
        fire: '🔥', unsafe_area: '⚠️', traffic_jam: '🚗',
        ambulance_access: '🚑', shelter_open: '🏠', shelter_closed: '🏚️', other: '❗'
    };
    return icons[type] || '❗';
}

// Type -> Crisp inline SVG icon mapping for modern UI
function getTypeSvg(type, size = 16) {
    const common = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    const svgs = {
        road_blocked: `<svg ${common}><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`,
        waterlogging: `<svg ${common}><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>`,
        accident: `<svg ${common}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
        fire: `<svg ${common}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
        unsafe_area: `<svg ${common}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
        traffic_jam: `<svg ${common}><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>`,
        ambulance_access: `<svg ${common}><path d="M10 10H6"/><path d="M8 8v4"/><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.28a1 1 0 0 0-.684-.948l-1.923-.641a1 1 0 0 1-.578-.502l-1.539-3.076A1 1 0 0 0 16.382 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>`,
        shelter_open: `<svg ${common}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
        shelter_closed: `<svg ${common}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><line x1="9" y1="14" x2="15" y2="20"/><line x1="15" y1="14" x2="9" y2="20"/></svg>`,
        other: `<svg ${common}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
    };
    return svgs[type] || svgs.other;
}

// Type -> Accent color mapping
function getTypeColor(type) {
    const colors = {
        road_blocked: '#FB923C',
        waterlogging: '#38BDF8',
        accident: '#F43F5E',
        fire: '#FF5A3C',
        unsafe_area: '#FBBF24',
        traffic_jam: '#A78BFA',
        ambulance_access: '#22D3EE',
        shelter_open: '#34D399',
        shelter_closed: '#94A3B8',
        other: '#94A3B8'
    };
    return colors[type] || '#94A3B8';
}

// Type -> Readable label
function getTypeLabel(type) {
    const labels = {
        road_blocked: 'Road Blocked', waterlogging: 'Waterlogging', accident: 'Accident',
        fire: 'Fire', unsafe_area: 'Unsafe Area', traffic_jam: 'Traffic Jam',
        ambulance_access: 'Ambulance Access', shelter_open: 'Shelter Open',
        shelter_closed: 'Shelter Closed', other: 'Other'
    };
    return labels[type] || type;
}

// Relative time (e.g. "2h ago")
function timeAgo(dateStr) {
    if (!dateStr) return '--';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

// Format date nicely
function formatDate(dateStr) {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('en-IN', {
        year: 'numeric', month: 'short', day: 'numeric'
    });
}

// Severity -> CSS class color
function getSeverityColor(severity) {
    const colors = {
        low: '#34D399', medium: '#FBBF24', high: '#FF7A2F', critical: '#FF4D5A'
    };
    return colors[severity] || '#64748b';
}

// Severity -> marker color hex
function getMarkerColor(severity) {
    const colors = {
        low: '#10B981', medium: '#F59E0B', high: '#F97316', critical: '#EF4444'
    };
    return colors[severity] || '#38BDF8';
}

// Safe HTML escaping utility
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
}

// Generic fetch helper with auth header
async function apiFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(API_BASE + url, { ...options, headers });
    const data = await response.json();

    // If token expired, clear and redirect
    if (response.status === 401 && data.message && data.message.includes('expired')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login.html';
        return null;
    }

    return data;
}

// Show a liquid-glass toast notification
function showToast(message, type = 'info') {
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');

    const iconMap = {
        success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
        error: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
        info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
    };

    toast.innerHTML = `<span class="toast-icon">${iconMap[type] || iconMap.info}</span><span class="toast-text">${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-hide');
        setTimeout(() => toast.remove(), 260);
    }, 3500);
}

// Smooth numeric count-up animation for dashboard & telemetry counters
function animateCounter(el, target, suffix = '', duration = 900) {
    if (!el) return;
    const end = parseInt(target, 10);
    if (isNaN(end)) {
        el.textContent = target + suffix;
        return;
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || end === 0) {
        el.textContent = end + suffix;
        return;
    }

    const startTime = performance.now();
    const startVal = 0;

    function tick(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(startVal + (end - startVal) * eased);
        el.textContent = current + suffix;
        if (progress < 1) {
            requestAnimationFrame(tick);
        }
    }

    requestAnimationFrame(tick);
}
