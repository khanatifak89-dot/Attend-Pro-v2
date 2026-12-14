// Main JavaScript for AttendPro Enhanced

// Flash Message Auto-dismiss and Close Handler
document.addEventListener('DOMContentLoaded', function() {
    const flashMsg = document.getElementById('flash-message');
    if (flashMsg) {
        const flashClose = document.getElementById('flash-close');
        
        // Close button handler (CSP-safe, no inline onclick)
        if (flashClose) {
            flashClose.addEventListener('click', function() {
                flashMsg.style.opacity = '0';
                flashMsg.style.transform = 'translateY(-8px)';
                setTimeout(() => flashMsg.remove(), 200);
            });
        }
        
        // Auto-dismiss after duration based on type
        const isError = flashMsg.classList.contains('alert-error');
        const duration = isError ? 6000 : 4000;
        
        setTimeout(() => {
            if (flashMsg.parentElement) {
                flashMsg.style.opacity = '0';
                flashMsg.style.transform = 'translateY(-8px)';
                setTimeout(() => flashMsg.remove(), 200);
            }
        }, duration);
    }
});

// Sidebar Toggle
const sidebarToggle = document.getElementById('sidebarToggle');
const sidebar = document.getElementById('sidebar');

if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', function() {
        sidebar.classList.toggle('show');
        
        // Update aria-expanded
        const isExpanded = sidebar.classList.contains('show');
        sidebarToggle.setAttribute('aria-expanded', isExpanded);
        
        // Create/toggle scrim for mobile
        let scrim = document.querySelector('.sidebar-scrim');
        if (!scrim) {
            scrim = document.createElement('div');
            scrim.className = 'sidebar-scrim';
            document.body.appendChild(scrim);
            
            // Close sidebar when clicking scrim
            scrim.addEventListener('click', function() {
                sidebar.classList.remove('show');
                scrim.classList.remove('show');
                sidebarToggle.setAttribute('aria-expanded', 'false');
            });
        }
        
        scrim.classList.toggle('show');
    });
    
    // Close sidebar on route change (mobile)
    window.addEventListener('popstate', function() {
        if (sidebar.classList.contains('show')) {
            sidebar.classList.remove('show');
            const scrim = document.querySelector('.sidebar-scrim');
            if (scrim) scrim.classList.remove('show');
            sidebarToggle.setAttribute('aria-expanded', 'false');
        }
    });
    
    // Close sidebar on Esc key (mobile)
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && sidebar.classList.contains('show')) {
            sidebar.classList.remove('show');
            const scrim = document.querySelector('.sidebar-scrim');
            if (scrim) scrim.classList.remove('show');
            sidebarToggle.setAttribute('aria-expanded', 'false');
        }
    });
}

// Theme Toggle
function toggleTheme() {
    console.log('Toggle theme called');
    document.body.classList.toggle('dark-theme');
    const isDark = document.body.classList.contains('dark-theme');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    console.log('Theme set to:', isDark ? 'dark' : 'light');
    
    updateThemeUI();
}

// Update theme UI elements
function updateThemeUI() {
    const isDark = document.body.classList.contains('dark-theme');
    
    // Update dark mode toggle if on settings page
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        darkModeToggle.checked = isDark;
    }
    
    // Update dark mode button in navbar
    const darkModeText = document.getElementById('darkModeText');
    const darkModeIcon = document.querySelector('#darkModeButton i');
    if (darkModeText && darkModeIcon) {
        darkModeText.textContent = isDark ? 'Light Mode' : 'Dark Mode';
        darkModeIcon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
    }
}

// Make toggleTheme globally accessible
window.toggleTheme = toggleTheme;

// Dark mode button click listener (CSP-safe)
document.addEventListener('DOMContentLoaded', function() {
    const darkModeButton = document.getElementById('darkModeButton');
    if (darkModeButton) {
        darkModeButton.addEventListener('click', toggleTheme);
    }
});

// Load saved theme or follow system preference
document.addEventListener('DOMContentLoaded', function() {
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    console.log('Saved theme:', savedTheme, 'Prefers dark:', prefersDark);
    
    // Apply theme: saved preference > system preference
    const shouldBeDark = savedTheme === 'dark' || (savedTheme === null && prefersDark);
    
    if (shouldBeDark) {
        document.body.classList.add('dark-theme');
        console.log('Dark theme applied');
    }
    
    // Update UI elements
    updateThemeUI();
});

// Dropdown Menus
document.querySelectorAll('.dropdown').forEach(dropdown => {
    const btn = dropdown.querySelector('.navbar-btn, .user-btn');
    const menu = dropdown.querySelector('.dropdown-menu');
    
    btn?.addEventListener('click', (e) => {
        e.stopPropagation();
        menu.classList.toggle('show');
    });
});

// Close dropdowns when clicking outside
document.addEventListener('click', () => {
    document.querySelectorAll('.dropdown-menu').forEach(menu => {
        menu.classList.remove('show');
    });
});

// Load Notifications
async function loadNotifications() {
    try {
        const res = await fetch('/notifications?unreadOnly=true');
        const html = await res.text();
        document.getElementById('notificationList').innerHTML = html;
    } catch (err) {
        console.error('Failed to load notifications:', err);
    }
}

// Mark notification as read
async function markAsRead(notificationId) {
    try {
        await fetch(`/notifications/${notificationId}/read`, { method: 'POST' });
        loadNotifications();
    } catch (err) {
        console.error('Failed to mark as read:', err);
    }
}

// Global Search
const searchInput = document.getElementById('globalSearch');
searchInput?.addEventListener('input', debounce(async (e) => {
    const query = e.target.value;
    if (query.length < 2) return;
    
    // Implement search functionality
    console.log('Searching for:', query);
}, 300));

// Debounce helper
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Toast Notifications
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Confirm Dialog
function confirmAction(message) {
    return confirm(message);
}

// Format Date
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

// Format Time
function formatTime(date) {
    return new Date(date).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Export to Excel (placeholder)
async function exportToExcel(classId) {
    try {
        const res = await fetch(`/reports/export/${classId}`);
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attendance-${classId}.xlsx`;
        a.click();
    } catch (err) {
        showToast('Failed to export', 'error');
    }
}

// Print Report
function printReport() {
    window.print();
}

// Copy to Clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard', 'success');
    } catch (err) {
        showToast('Failed to copy', 'error');
    }
}

// Initialize tooltips (if using a tooltip library)
document.querySelectorAll('[data-tooltip]').forEach(el => {
    el.addEventListener('mouseenter', (e) => {
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.textContent = e.target.dataset.tooltip;
        document.body.appendChild(tooltip);
        
        const rect = e.target.getBoundingClientRect();
        tooltip.style.top = `${rect.top - tooltip.offsetHeight - 8}px`;
        tooltip.style.left = `${rect.left + (rect.width - tooltip.offsetWidth) / 2}px`;
    });
    
    el.addEventListener('mouseleave', () => {
        document.querySelectorAll('.tooltip').forEach(t => t.remove());
    });
});

// Form Validation Helper
function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return false;
    
    const inputs = form.querySelectorAll('[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            input.classList.add('error');
            isValid = false;
        } else {
            input.classList.remove('error');
        }
    });
    
    return isValid;
}

// Auto-save form data to localStorage
function enableAutoSave(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    // Load saved data
    const savedData = localStorage.getItem(`form-${formId}`);
    if (savedData) {
        const data = JSON.parse(savedData);
        Object.keys(data).forEach(key => {
            const input = form.querySelector(`[name="${key}"]`);
            if (input) input.value = data[key];
        });
    }
    
    // Save on input
    form.addEventListener('input', debounce(() => {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);
        localStorage.setItem(`form-${formId}`, JSON.stringify(data));
    }, 500));
    
    // Clear on submit
    form.addEventListener('submit', () => {
        localStorage.removeItem(`form-${formId}`);
    });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Load notifications if user is logged in
    if (document.getElementById('notificationList')) {
        loadNotifications();
        setInterval(loadNotifications, 60000); // Refresh every minute
    }
    
    // Initialize any auto-save forms
    document.querySelectorAll('[data-autosave]').forEach(form => {
        enableAutoSave(form.id);
    });
});
