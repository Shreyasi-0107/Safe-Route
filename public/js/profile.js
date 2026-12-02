// ============================================
// SafeRoute - Profile Page Logic (profile.js)
// Loads user profile, reports, notifications
// ============================================

if (!requireAuth()) {
    // requireAuth() redirects to login
}

(async function loadProfile() {
    try {
        const data = await apiFetch('/users/profile');
        if (!data || !data.success) {
            showToast('Failed to load profile', 'error');
            return;
        }

        const user = data.user;

        const avatar = document.getElementById('profileAvatar');
        if (avatar) avatar.textContent = (user.name || '?').charAt(0).toUpperCase();

        setText('profileName', user.name);
        setText('profileEmail', user.email);
        setText('reputationBadge', user.reputationLabel || 'New Reporter');
        setText('repScore', user.reputation || 0);
        setText('reportsCount', user.reportsCount || 0);
        setText('verifiedCount', user.verifiedReportsCount || 0);

        setText('detailName', user.name);
        setText('detailEmail', user.email);
        setText('detailRole', user.role === 'admin' ? 'Administrator' : 'Verified Citizen');
        setText('detailJoined', formatDate(user.createdAt));
        setText('detailRep', `${user.reputation} pts (${user.reputationLabel || 'Standard'})`);
        setText('detailReports', user.reportsCount || 0);
        setText('detailVerified', user.verifiedReportsCount || 0);
        setText('detailIncorrect', user.incorrectReportsCount || 0);

        // Compute verification accuracy bar if present
        const totalChecked = (user.verifiedReportsCount || 0) + (user.incorrectReportsCount || 0);
        const accuracyPct = totalChecked > 0 ? Math.round(((user.verifiedReportsCount || 0) / totalChecked) * 100) : 100;
        const accLabel = document.getElementById('accuracyRateText');
        const accFill = document.getElementById('accuracyBarFill');
        if (accLabel) accLabel.textContent = totalChecked > 0 ? `${accuracyPct}% verified accuracy` : 'No disputed reports';
        if (accFill) accFill.style.width = `${accuracyPct}%`;

        renderReports(data.recentIncidents || []);
        await loadNotifications();

    } catch (err) {
        console.error('Profile load error:', err);
        showToast('Error loading profile', 'error');
    }
})();

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function renderReports(incidents) {
    const container = document.getElementById('myReports');
    if (!container) return;

    if (incidents.length === 0) {
        container.innerHTML = '<p class="no-data">No reports submitted yet. <a href="/report.html">Report an incident →</a></p>';
        return;
    }

    container.innerHTML = incidents.map(inc => `
        <div class="report-item">
            <div class="report-info">
                <span style="color:${getTypeColor(inc.type)}; display:inline-flex; flex-shrink:0;">${getTypeSvg(inc.type, 18)}</span>
                <div>
                    <a href="/dashboard.html?incident=${encodeURIComponent(inc._id)}" style="color:var(--white); font-weight:600; font-size:0.9rem;">${escapeHtml(inc.title)}</a>
                    <div class="report-meta" style="margin-top:0.2rem;">
                        <span class="severity-badge severity-${inc.severity}">${escapeHtml(inc.severity)}</span>
                        ${inc.status !== 'active' ? `<span style="color:var(--gray);">(${escapeHtml(inc.status)})</span>` : ''}
                    </div>
                </div>
            </div>
            <span class="report-meta mono">✓ ${inc.verificationCount || 0} · ${timeAgo(inc.createdAt)}</span>
        </div>
    `).join('');
}

async function loadNotifications() {
    try {
        const data = await apiFetch('/users/notifications');
        const container = document.getElementById('notifications');
        if (!container) return;

        if (!data?.success || !data.notifications?.length) {
            container.innerHTML = '<p class="no-data">No notifications yet</p>';
            return;
        }

        container.innerHTML = data.notifications.map(n => `
            <div class="notif-item ${n.isRead ? '' : 'unread'}">
                <div style="color:var(--dark-light);">${escapeHtml(n.message)}</div>
                <div class="notif-time">${timeAgo(n.createdAt)}</div>
            </div>
        `).join('');

    } catch (err) {
        console.error('Notifications error:', err);
    }
}
