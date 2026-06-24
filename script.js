// =============================================
// Schedule Data
// =============================================
const SCHEDULE = [
    {
        id: 1,
        activity: "Java Revision",
        startHour: 8, startMin: 0,
        endHour: 10, endMin: 0,
        color: "red",
        icon: "☕"
    },
    {
        id: 2,
        activity: "MySQL",
        startHour: 10, startMin: 15,
        endHour: 11, endMin: 15,
        color: "blue",
        icon: "🗄️"
    },
    {
        id: 3,
        activity: "TAI Portal",
        startHour: 11, startMin: 30,
        endHour: 12, endMin: 30,
        color: "cyan",
        icon: "🌐"
    },
    {
        id: 4,
        activity: "JavaScript",
        startHour: 13, startMin: 0,
        endHour: 16, endMin: 0,
        color: "amber",
        icon: "⚡"
    },
    {
        id: 5,
        activity: "LeetCode",
        startHour: 18, startMin: 30,
        endHour: 19, endMin: 30,
        color: "green",
        icon: "🧩"
    },
    {
        id: 6,
        activity: "DSA",
        startHour: 20, startMin: 0,
        endHour: 22, endMin: 0,
        color: "purple",
        icon: "🧠"
    },
    {
        id: 7,
        activity: "JavaScript (R)",
        startHour: 22, startMin: 30,
        endHour: 23, endMin: 30,
        color: "pink",
        icon: "🔄"
    },
    {
        id: 8,
        activity: "MySQL Revision",
        startHour: 23, startMin: 30,
        endHour: 24, endMin: 0,
        color: "indigo",
        icon: "📝"
    }
];

// Days that have the schedule (Monday=1 through Friday=5)
const ACTIVE_DAYS = [1, 2, 3, 4, 5];

// =============================================
// State
// =============================================
let selectedDay = new Date().getDay(); // 0=Sun, 1=Mon...
let notificationsEnabled = false;
let lastNotifiedSessionId = null;
let audioContext = null;

// =============================================
// DOM Elements
// =============================================
const clockTimeEl = document.getElementById('clockTime');
const clockDateEl = document.getElementById('clockDate');
const heroActivityEl = document.getElementById('heroActivity');
const heroTimeEl = document.getElementById('heroTime');
const heroProgressEl = document.getElementById('heroProgress');
const heroRemainingEl = document.getElementById('heroRemaining');
const heroBadgeEl = document.getElementById('heroBadge');
const heroSectionEl = document.getElementById('heroSection');
const heroCardEl = document.querySelector('.hero-card');
const nextActivityEl = document.getElementById('nextActivity');
const nextTimeEl = document.getElementById('nextTime');
const nextCardEl = document.getElementById('nextCard');
const scheduleGridEl = document.getElementById('scheduleGrid');
const dayTabsEl = document.getElementById('dayTabs');
const notifBtn = document.getElementById('notifBtn');
const notifStatusEl = document.getElementById('notifStatus');
const toastContainer = document.getElementById('toastContainer');
const completedEl = document.getElementById('completedToday');
const remainingEl = document.getElementById('remainingToday');

// =============================================
// Utilities
// =============================================
function formatTime12(hour, min) {
    const h = hour % 24;
    const period = h >= 12 ? 'PM' : 'AM';
    const displayHour = h % 12 || 12;
    return `${displayHour}:${String(min).padStart(2, '0')} ${period}`;
}

function formatDuration(minutes) {
    if (minutes < 60) return `${minutes} min`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function getSessionMinutes(session) {
    return (session.endHour * 60 + session.endMin) - (session.startHour * 60 + session.startMin);
}

function getCurrentMinutes() {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
}

function isActiveDay(day) {
    return ACTIVE_DAYS.includes(day);
}

// =============================================
// Clock
// =============================================
function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    clockTimeEl.textContent = `${hours}:${minutes}:${seconds}`;

    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    clockDateEl.textContent = now.toLocaleDateString('en-US', options);
}

// =============================================
// Day Tabs
// =============================================
function initDayTabs() {
    const today = new Date().getDay();
    const tabs = dayTabsEl.querySelectorAll('.day-tab');

    tabs.forEach(tab => {
        const day = parseInt(tab.dataset.day);
        if (day === today) {
            tab.classList.add('today', 'active');
            selectedDay = day;
        }

        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            selectedDay = day;
            renderSchedule();
            updateHero();
        });
    });
}

// =============================================
// Render Schedule
// =============================================
function renderSchedule() {
    scheduleGridEl.innerHTML = '';

    if (!isActiveDay(selectedDay)) {
        scheduleGridEl.innerHTML = `
            <div class="weekend-message">
                <div class="emoji">🎉</div>
                <h3>It's the Weekend!</h3>
                <p>No sessions scheduled. Take a well-deserved break and recharge!</p>
            </div>
        `;
        return;
    }

    const now = getCurrentMinutes();
    const isToday = selectedDay === new Date().getDay();

    SCHEDULE.forEach(session => {
        const startMin = session.startHour * 60 + session.startMin;
        const endMin = session.endHour * 60 + session.endMin;
        const isCurrent = isToday && now >= startMin && now < endMin;
        const isCompleted = isToday && now >= endMin;

        const item = document.createElement('div');
        item.className = `schedule-item${isCurrent ? ' current' : ''}${isCompleted ? ' completed' : ''}`;
        item.setAttribute('data-color', session.color);
        item.setAttribute('data-id', session.id);

        let tagHTML = '';
        if (isCurrent) {
            tagHTML = `<span class="item-tag current-tag">In Progress</span>`;
        } else if (isCompleted) {
            tagHTML = `<span class="item-tag completed-tag">✓ Done</span>`;
        } else {
            tagHTML = `<span class="item-tag upcoming-tag">${formatDuration(getSessionMinutes(session))}</span>`;
        }

        item.innerHTML = `
            <div class="item-time">
                <svg class="item-time-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <polyline points="12 6 12 12 16 14"/>
                </svg>
                ${formatTime12(session.startHour, session.startMin)} — ${formatTime12(session.endHour % 24, session.endMin)}
            </div>
            <div class="item-activity">${session.icon} ${session.activity}</div>
            ${tagHTML}
        `;

        scheduleGridEl.appendChild(item);
    });
}

// =============================================
// Hero (Current Activity)
// =============================================
function updateHero() {
    const now = getCurrentMinutes();
    const isToday = selectedDay === new Date().getDay();

    if (!isActiveDay(selectedDay)) {
        heroActivityEl.textContent = "Rest Day 🌴";
        heroTimeEl.textContent = "No sessions scheduled";
        heroProgressEl.style.width = '0%';
        heroRemainingEl.textContent = "Enjoy your weekend!";
        heroBadgeEl.innerHTML = `<span class="pulse-dot"></span><span>FREE</span>`;
        heroBadgeEl.classList.add('free');
        heroCardEl.classList.add('free-time');

        nextActivityEl.textContent = "Monday";
        nextTimeEl.textContent = "Schedule resumes on Monday";
        return;
    }

    heroBadgeEl.classList.remove('free');
    heroCardEl.classList.remove('free-time');

    let currentSession = null;
    let nextSession = null;

    if (isToday) {
        for (let i = 0; i < SCHEDULE.length; i++) {
            const s = SCHEDULE[i];
            const startMin = s.startHour * 60 + s.startMin;
            const endMin = s.endHour * 60 + s.endMin;

            if (now >= startMin && now < endMin) {
                currentSession = s;
                nextSession = SCHEDULE[i + 1] || null;
                break;
            } else if (now < startMin) {
                nextSession = s;
                break;
            }
        }
    }

    if (currentSession && isToday) {
        const startMin = currentSession.startHour * 60 + currentSession.startMin;
        const endMin = currentSession.endHour * 60 + currentSession.endMin;
        const total = endMin - startMin;
        const elapsed = now - startMin;
        const remaining = endMin - now;
        const progress = Math.min((elapsed / total) * 100, 100);

        heroActivityEl.textContent = `${currentSession.icon} ${currentSession.activity}`;
        heroTimeEl.textContent = `${formatTime12(currentSession.startHour, currentSession.startMin)} — ${formatTime12(currentSession.endHour % 24, currentSession.endMin)}`;
        heroProgressEl.style.width = `${progress}%`;
        heroRemainingEl.textContent = `${formatDuration(remaining)} remaining`;
        heroBadgeEl.innerHTML = `<span class="pulse-dot"></span><span>NOW</span>`;

        // Notification trigger: notify when a new session starts
        if (lastNotifiedSessionId !== currentSession.id) {
            lastNotifiedSessionId = currentSession.id;
            showToast(currentSession.icon, `Time for ${currentSession.activity}!`, `${formatTime12(currentSession.startHour, currentSession.startMin)} — ${formatTime12(currentSession.endHour % 24, currentSession.endMin)}`);
            sendBrowserNotification(`Time for ${currentSession.activity}!`, `Session: ${formatTime12(currentSession.startHour, currentSession.startMin)} — ${formatTime12(currentSession.endHour % 24, currentSession.endMin)}`);
            playAlertSound();
        }
    } else if (isToday) {
        // Free time
        heroCardEl.classList.add('free-time');
        heroBadgeEl.classList.add('free');
        heroBadgeEl.innerHTML = `<span class="pulse-dot"></span><span>FREE TIME</span>`;

        if (now >= (SCHEDULE[SCHEDULE.length - 1].endHour * 60 + SCHEDULE[SCHEDULE.length - 1].endMin)) {
            heroActivityEl.textContent = "All Done! 🎉";
            heroTimeEl.textContent = "Great job today!";
            heroProgressEl.style.width = '100%';
            heroRemainingEl.textContent = "See you tomorrow!";
        } else if (now < SCHEDULE[0].startHour * 60 + SCHEDULE[0].startMin) {
            heroActivityEl.textContent = "Good Morning! ☀️";
            const minsUntil = (SCHEDULE[0].startHour * 60 + SCHEDULE[0].startMin) - now;
            heroTimeEl.textContent = `First session starts at ${formatTime12(SCHEDULE[0].startHour, SCHEDULE[0].startMin)}`;
            heroProgressEl.style.width = '0%';
            heroRemainingEl.textContent = `Starts in ${formatDuration(minsUntil)}`;
        } else {
            heroActivityEl.textContent = "Break Time ☕";
            heroTimeEl.textContent = "You're on a break between sessions";
            heroProgressEl.style.width = '0%';
            if (nextSession) {
                const minsUntil = (nextSession.startHour * 60 + nextSession.startMin) - now;
                heroRemainingEl.textContent = `Next session in ${formatDuration(minsUntil)}`;
            } else {
                heroRemainingEl.textContent = '';
            }
        }
    } else {
        heroActivityEl.textContent = `${SCHEDULE[0].icon} ${SCHEDULE[0].activity}`;
        heroTimeEl.textContent = `${formatTime12(SCHEDULE[0].startHour, SCHEDULE[0].startMin)} — ${formatTime12(SCHEDULE[0].endHour, SCHEDULE[0].endMin)}`;
        heroProgressEl.style.width = '0%';
        heroRemainingEl.textContent = `First session of the day`;
        heroBadgeEl.innerHTML = `<span class="pulse-dot"></span><span>FIRST</span>`;
        nextSession = SCHEDULE[1];
    }

    // Update "Next" card
    if (nextSession) {
        nextActivityEl.textContent = `${nextSession.icon} ${nextSession.activity}`;
        nextTimeEl.textContent = `${formatTime12(nextSession.startHour, nextSession.startMin)} — ${formatTime12(nextSession.endHour % 24, nextSession.endMin)} · ${formatDuration(getSessionMinutes(nextSession))}`;
    } else if (isToday && currentSession) {
        nextActivityEl.textContent = "Last session!";
        nextTimeEl.textContent = "This is your final session today";
    } else {
        nextActivityEl.textContent = "--";
        nextTimeEl.textContent = "";
    }

    // Update stats
    updateStats(isToday);
}

// =============================================
// Stats
// =============================================
function updateStats(isToday) {
    if (!isToday) {
        completedEl.textContent = '0';
        remainingEl.textContent = SCHEDULE.length;
        return;
    }

    const now = getCurrentMinutes();
    let completed = 0;
    let remaining = 0;

    SCHEDULE.forEach(s => {
        const endMin = s.endHour * 60 + s.endMin;
        if (now >= endMin) completed++;
        else remaining++;
    });

    completedEl.textContent = completed;
    remainingEl.textContent = remaining;
}

// =============================================
// Notifications
// =============================================
function initNotifications() {
    notifBtn.addEventListener('click', async () => {
        if (!('Notification' in window)) {
            showToast('⚠️', 'Not Supported', 'Browser notifications are not supported.');
            return;
        }

        if (Notification.permission === 'granted') {
            notificationsEnabled = !notificationsEnabled;
        } else if (Notification.permission === 'denied') {
            showToast('🚫', 'Blocked', 'Notifications are blocked. Please enable them in browser settings.');
            return;
        } else {
            const result = await Notification.requestPermission();
            notificationsEnabled = result === 'granted';
        }

        updateNotifButton();
    });

    // Check initial state
    if (Notification.permission === 'granted') {
        notificationsEnabled = true;
    }
    updateNotifButton();
}

function updateNotifButton() {
    if (notificationsEnabled) {
        notifBtn.classList.add('active');
        notifStatusEl.textContent = 'On';
    } else {
        notifBtn.classList.remove('active');
        notifStatusEl.textContent = 'Enable';
    }
}

function sendBrowserNotification(title, body) {
    if (!notificationsEnabled) return;
    try {
        new Notification(title, {
            body: body,
            icon: '📚',
            badge: '📚',
            vibrate: [200, 100, 200]
        });
    } catch (e) {
        // Silently fail
    }
}

// =============================================
// Toast Notifications
// =============================================
function showToast(icon, title, message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.classList.add('leaving'); setTimeout(() => this.parentElement.remove(), 300)">✕</button>
    `;

    toastContainer.appendChild(toast);

    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.classList.add('leaving');
            setTimeout(() => toast.remove(), 300);
        }
    }, 5000);
}

// =============================================
// Alert Sound
// =============================================
function playAlertSound() {
    try {
        if (!audioContext) {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        // Play a pleasant two-tone chime
        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        notes.forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            osc.connect(gain);
            gain.connect(audioContext.destination);
            osc.frequency.value = freq;
            osc.type = 'sine';
            gain.gain.setValueAtTime(0.15, audioContext.currentTime + i * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + i * 0.15 + 0.5);
            osc.start(audioContext.currentTime + i * 0.15);
            osc.stop(audioContext.currentTime + i * 0.15 + 0.5);
        });
    } catch (e) {
        // Silently fail
    }
}

// =============================================
// Initialize
// =============================================
function init() {
    updateClock();
    initDayTabs();
    initNotifications();
    renderSchedule();
    updateHero();

    // Update every second
    setInterval(() => {
        updateClock();
        updateHero();
    }, 1000);

    // Re-render schedule every minute (for status changes)
    setInterval(() => {
        renderSchedule();
    }, 60000);

    // Welcome toast
    setTimeout(() => {
        showToast('👋', 'Welcome!', 'Your study reminder is active. Enable notifications to get alerts.');
    }, 1000);
}

document.addEventListener('DOMContentLoaded', init);
