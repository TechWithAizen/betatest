// --- Configuration & State ---
const colors = ['#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#a55eea', '#ffffff'];
let selectedColor = colors[0];

const state = {
    currentDate: new Date(),
    items: [], // { id, type, title, date, time, deadline, desc, category, priority, color, completed }
    filters: { status: 'all', category: 'all', priority: 'all', search: '' }
};

let isScrolling = false;
// Removed toastTimeout as we are using a persistent mask now.

// --- Init ---
document.addEventListener('DOMContentLoaded', () => {
    loadData();
    initCalendar();
    initClock();
    initColorPickers();
    setupEventListeners();
    initConnectionStatus(); // Now handles the full-page mask
});

// --- Data Persistence ---
function saveData() {
    localStorage.setItem('aizen_items', JSON.stringify(state.items));
    localStorage.setItem('aizen_theme', document.body.getAttribute('data-theme'));
}
// ... (loadData function remains the same) ...
function loadData() {
    const items = localStorage.getItem('aizen_items');
    if(items) state.items = JSON.parse(items);
    const theme = localStorage.getItem('aizen_theme');
    if(theme) document.body.setAttribute('data-theme', theme);
}

function loadData() {
    const items = localStorage.getItem('aizen_items');
    if(items) state.items = JSON.parse(items);
    const theme = localStorage.getItem('aizen_theme');
    if(theme) document.body.setAttribute('data-theme', theme);
}

// --- Core Logic ---
function initCalendar() {
    const grid = document.getElementById('calendar-grid');
    const monthDisplay = document.getElementById('month-display');
    grid.innerHTML = '';

    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    monthDisplay.textContent = new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Padding Days
    for(let i=0; i<firstDay; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day';
        div.style.opacity = '0.3';
        grid.appendChild(div);
    }

    // Actual Days
    const todayStr = new Date().toISOString().split('T')[0];

    for(let i=1; i<=daysInMonth; i++) {
        const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(i).padStart(2,'0')}`;
        const div = document.createElement('div');
        div.className = 'calendar-day';
        if(dateStr === todayStr) div.classList.add('today');

        div.innerHTML = `<div class="day-number">${i}</div>`;
        
        // Indicators
        const dayItems = getFilteredItems().filter(item => item.date === dateStr);
        if(dayItems.length > 0) {
            const dots = document.createElement('div');
            dots.className = 'dots-container';
            
            const hasActive = dayItems.some(x => !x.completed);
            const hasCompleted = dayItems.some(x => x.completed);
            
            const dot = document.createElement('div');
            dot.className = 'status-dot';
            
            // Logic: Green=Active, Blue=Completed, Orange=Both
            if(hasActive && hasCompleted) dot.style.backgroundColor = 'var(--dot-mixed)';
            else if(hasCompleted) dot.style.backgroundColor = 'var(--dot-completed)';
            else dot.style.backgroundColor = 'var(--dot-active)';
            
            dots.appendChild(dot);
            div.appendChild(dots);
        }

        div.onclick = () => openDayView(dateStr);
        grid.appendChild(div);
    }
}

function getFilteredItems() {
    return state.items.filter(item => {
        const f = state.filters;
        if(f.status !== 'all') {
            if(f.status === 'active' && item.completed) return false;
            if(f.status === 'completed' && !item.completed) return false;
        }
        if(f.category !== 'all' && item.category !== f.category && item.type === 'task') return false;
        if(f.priority !== 'all' && item.priority !== f.priority) return false;
        if(f.search && !item.title.toLowerCase().includes(f.search.toLowerCase())) return false;
        return true;
    });
}

function openDayView(dateStr) {
    const items = state.items.filter(i => i.date === dateStr); // Show all items for day
    const list = document.getElementById('day-items-list');
    document.getElementById('day-view-date').textContent = new Date(dateStr).toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' });
    list.innerHTML = '';

    if(items.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:var(--text-secondary); margin-top:20px;">No items for this day.</p>';
    } else {
        items.forEach(item => {
            const el = document.createElement('div');
            el.className = 'task-item';
            el.style.borderLeftColor = item.color;
            el.style.opacity = item.completed ? '0.6' : '1';
            
            // Helper function to handle onclick in innerHTML
            window.toggleComplete = toggleComplete;
            window.editItem = editItem;
            window.deleteItem = deleteItem;

            el.innerHTML = `
                <div>
                    <div style="font-weight:600; text-decoration:${item.completed ? 'line-through':''}; font-size:1.1rem;">${item.title}</div>
                    <div style="font-size:0.85rem; color:var(--text-secondary); margin-top:4px;">
                        ${item.type.toUpperCase()} • ${item.time || 'All Day'} • ${item.priority}
                    </div>
                </div>
                <div class="task-actions">
                    ${item.type === 'task' ? `<i class="fas ${item.completed ? 'fa-undo' : 'fa-check'}" onclick="toggleComplete('${item.id}')" title="${item.completed ? 'Undo' : 'Complete'}"></i>` : ''}
                    <i class="fas fa-edit" onclick="editItem('${item.id}')" title="Edit"></i>
                    <i class="fas fa-trash" onclick="deleteItem('${item.id}')" title="Delete"></i>
                </div>
            `;
            list.appendChild(el);
        });
    }
    openModal('modal-day');
}

// --- Actions ---
function toggleComplete(id) {
    const item = state.items.find(x => x.id === id);
    if(item) {
        item.completed = !item.completed;
        saveData();
        initCalendar();
        // Refresh modal if open
        const modal = document.getElementById('modal-day');
        if(modal.classList.contains('active')) openDayView(item.date);
    }
}

function deleteItem(id) {
    if(!confirm('Delete this item?')) return;
    const item = state.items.find(x => x.id === id);
    state.items = state.items.filter(x => x.id !== id);
    saveData();
    initCalendar();
    if(item) {
        const modal = document.getElementById('modal-day');
        if(modal.classList.contains('active')) openDayView(item.date);
    }
}

function editItem(id) {
    const item = state.items.find(x => x.id === id);
    if(!item) return;
    closeAllModals();
    
    if(item.type === 'task') {
        document.getElementById('task-id').value = item.id;
        document.getElementById('t-title').value = item.title;
        document.getElementById('t-date').value = item.date;
        document.getElementById('t-time').value = item.time;
        document.getElementById('t-deadline').value = item.deadline || '';
        document.getElementById('t-desc').value = item.desc;
        document.getElementById('t-category').value = item.category;
        document.getElementById('t-priority').value = item.priority;
        selectedColor = item.color;
        openModal('modal-task');
    } else {
        document.getElementById('event-id').value = item.id;
        document.getElementById('e-title').value = item.title;
        document.getElementById('e-date').value = item.date;
        document.getElementById('e-time').value = item.time;
        document.getElementById('e-desc').value = item.desc;
        document.getElementById('e-priority').value = item.priority;
        selectedColor = item.color;
        openModal('modal-event');
    }
    initColorPickers(); // Refresh selection visual
}

// --- Forms ---
function handleForm(e, type) {
    e.preventDefault();
    const prefix = type === 'task' ? 't' : 'e';
    const idInput = document.getElementById(type + '-id');
    const id = idInput.value || Date.now().toString();
    
    const isEdit = state.items.some(x => x.id === id);
    
    const newItem = {
        id: id,
        type: type,
        title: document.getElementById(prefix + '-title').value,
        date: document.getElementById(prefix + '-date').value,
        time: document.getElementById(prefix + '-time').value,
        desc: document.getElementById(prefix + '-desc').value,
        priority: document.getElementById(prefix + '-priority').value,
        color: selectedColor,
        completed: isEdit ? state.items.find(x => x.id === id).completed : false
    };

    if(type === 'task') {
        newItem.deadline = document.getElementById('t-deadline').value;
        newItem.category = document.getElementById('t-category').value;
    } else {
        // Events are forced to 'Event' category for filtering consistency
        newItem.category = 'Event';
    }

    if(isEdit) {
        state.items = state.items.map(x => x.id === id ? newItem : x);
    } else {
        state.items.push(newItem);
    }

    saveData();
    initCalendar();
    closeAllModals();
    e.target.reset();
    idInput.value = '';
}

// Attach form handlers
document.getElementById('task-form').onsubmit = (e) => handleForm(e, 'task');
document.getElementById('event-form').onsubmit = (e) => handleForm(e, 'event');

// --- Events & UI ---
function setupEventListeners() {
    // Scroll Wheel
    const grid = document.getElementById('calendar-grid');
    grid.addEventListener('wheel', (e) => {
        if(isScrolling) return;
        isScrolling = true;
        setTimeout(() => isScrolling = false, 300); // Faster debounce

        if(e.deltaY > 0) state.currentDate.setMonth(state.currentDate.getMonth() + 1);
        else state.currentDate.setMonth(state.currentDate.getMonth() - 1);
        initCalendar();
    }, { passive: true }); // Optimization: Passive listener

    // Nav Buttons
    document.getElementById('prev-btn').onclick = () => {
        state.currentDate.setMonth(state.currentDate.getMonth() - 1);
        initCalendar();
    };
    document.getElementById('next-btn').onclick = () => {
        state.currentDate.setMonth(state.currentDate.getMonth() + 1);
        initCalendar();
    };

    // Filters
    ['status', 'category', 'priority'].forEach(k => {
        document.getElementById('filter-'+k).onchange = (e) => {
            state.filters[k] = e.target.value;
            initCalendar();
        };
    });
    document.getElementById('search-input').oninput = (e) => {
        state.filters.search = e.target.value;
        initCalendar();
    };

    // Theme
    document.getElementById('theme-toggle').onclick = () => {
        const cur = document.body.getAttribute('data-theme');
        document.body.setAttribute('data-theme', cur === 'light' ? 'dark' : 'light');
        saveData();
    };
    
    // Toast close button
    document.getElementById('pwa-toast-close').onclick = hideToast;
}

function initClock() {
    setInterval(() => {
        const now = new Date();
        document.getElementById('clock-display').textContent = now.toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
    }, 1000);
}

function initColorPickers() {
    ['t', 'e'].forEach(p => {
        const container = document.getElementById(p + '-colors');
        // Clear previous event listeners/elements before re-rendering
        container.innerHTML = ''; 
        colors.forEach(c => {
            const circle = document.createElement('div');
            circle.className = `color-circle ${c === selectedColor ? 'selected' : ''}`;
            circle.style.backgroundColor = c;
            circle.onclick = () => {
                selectedColor = c;
                initColorPickers(); // Re-render to show selection
            };
            container.appendChild(circle);
        });
    });
}

// --- PWA Connection Status ---
function initConnectionStatus() {
    window.addEventListener('online', () => showToast('Back online', 'online'));
    window.addEventListener('offline', () => showToast('You are offline', 'offline'));
    
    // Show initial status if offline on load
    if (!navigator.onLine) {
        showToast('You are offline', 'offline');
    }
}

// --- PWA Toast Helper ---
/**
 * Shows a PWA-style toast notification.
 * @param {string} message - The message to display.
 * @param {('offline'|'online'|'update')} type - The type of message.
 */
function showToast(message, type = 'info') {
    const toast = document.getElementById('pwa-toast');
    const messageEl = document.getElementById('pwa-toast-message');
    
    clearTimeout(toastTimeout);
    
    messageEl.textContent = message;
    
    // Apply special styling/logic based on type
    if (type === 'update') {
        toast.style.backgroundColor = 'var(--dot-active)';
        toast.style.color = '#000';
    } else if (type === 'offline') {
        toast.style.backgroundColor = '#ff6b6b'; // Reddish color for offline
        toast.style.color = '#fff';
    } else if (type === 'online') {
        toast.style.backgroundColor = 'var(--dot-active)';
        toast.style.color = '#000';
    } else {
        toast.style.backgroundColor = 'var(--sidebar-bg)';
        toast.style.color = 'var(--text-primary)';
    }

    toast.classList.add('show');

    // Auto-hide after 5 seconds for non-update messages
    if (type !== 'update') {
        toastTimeout = setTimeout(hideToast, 5000);
    }
}

function hideToast() {
    const toast = document.getElementById('pwa-toast');
    clearTimeout(toastTimeout);
    toast.classList.remove('show');
}


// --- Modal Helpers ---
window.openModal = (id) => {
    // If opening form from selection, close selection first
    if(id === 'modal-task' || id === 'modal-event') {
        document.getElementById('modal-selection').classList.remove('active');
        // Pre-fill dates if new
        if(!document.getElementById('task-id').value && !document.getElementById('event-id').value) {
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('t-date').value = today;
            document.getElementById('e-date').value = today;
            // Reset color to default for new item
            selectedColor = colors[0];
        }
    }
    // Clear IDs if opening selection (new item)
    if(id === 'modal-selection') {
        document.getElementById('task-id').value = '';
        document.getElementById('event-id').value = '';
        document.getElementById('task-form').reset();
        document.getElementById('event-form').reset();
        // Reset color to default for new item
        selectedColor = colors[0];
    }
    // Ensure color pickers are initialized/updated
    if (id === 'modal-task' || id === 'modal-event') {
         initColorPickers();
    }

    document.getElementById(id).classList.add('active');
};

window.closeAllModals = () => {
    document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('active'));
};