// app.js - Online Voting Application Logic

// Candidates Data List with correct relative folder paths
const candidates = [
    { id: 'duzel', name: 'Duzel R. Pronce', group: 'ICTE101A', img: 'Duzel R. Pronce ICTE101A/Duzel R. Pronce ICTE101A.jpg' },
    { id: 'ella', name: 'Ella Jahzeel A. Vicente', group: 'ICTE101A', img: 'Ella Jahzeel A. Vicente ICTE101A/Ella Jahzeel A. Vicente ICTE101A.jpg' },
    { id: 'franz', name: 'Franz Kian U. Mangrobang', group: 'ICTE101A', img: 'Franz Kian U. Mangrobang ICTE101A/Franz Kian U. Mangrobang ICTE101A.jpg' },
    { id: 'jan', name: 'Jan Roldan M. Aquino', group: 'General', img: 'Jan Roldan M. Aquino/Jan Roldan M. Aquino.jpg' },
    { id: 'jessie', name: 'Jessie S. Biando_', group: 'General', img: 'Jessie S. Biando_/Jessie S. Biando_.png' },
    { id: 'kazuo', name: 'Kazuo Enzo E. Miralpes', group: 'ICTE101A', img: 'Kazuo Enzo E. Miralpes ICTE101A/Kazuo Enzo E. Miralpes ICTE101A.jpg' },
    { id: 'kiera', name: 'Kiera Loureen Soriano', group: 'ICT101A', img: 'Kiera Loureen Soriano ICT101A/Kiera Loureen Soriano ICT101A.jpg' },
    { id: 'franzia', name: 'Ma. Franzia Ysabel D. Basan', group: 'ICTE101A', img: 'Ma. Franzia Ysabel D. Basan ICTE101A/Ma. Franzia Ysabel D. Basan ICTE101A.jpg' },
    { id: 'mark', name: 'Mark John Mabilog', group: 'ICTE101A', img: 'Mark John Mabilog ICTE101A/Mark John Mabilog ICTE101A.JPG' },
    { id: 'marvie', name: 'Marvie Lord C Lacre', group: 'ICTE101A', img: 'Marvie Lord C Lacre ICTE101A/Marvie Lord C Lacre ICTE101A.jpg' },
    { id: 'stephanie', name: 'Princess Stephanie A. Binuya', group: 'ICTE101A', img: 'Princess Stephanie A. Binuya ICTE101A/Princess Stephanie A. Binuya ICTE101A.jpg' },
    { id: 'rhizaver', name: 'Rhizaver Ann Vergara', group: 'ICTE101A', img: 'Rhizaver Ann Vergara ICTE101A/Rhizaver Ann Vergara ICTE101A.jpg' },
    { id: 'simon', name: 'Simon Gabriel E. Guinto', group: 'ICTE101A', img: 'Simon Gabriel E. Guinto ICTE101A/Simon Gabriel E. Guinto ICTE101A.jpeg' },
    { id: 'zyon', name: 'Zyon G. Guerrero', group: 'ICTE101A', img: 'Zyon G. Guerrero ICTE101A/Zyon G. Guerrero ICTE101A.jpg' }
];

const roles = ['President', 'Secretary', 'Treasurer'];

// App State
let state = {
    currentView: 'login', // 'login', 'ballot', 'results'
    currentRoleIndex: 0,  // Index of roles (0 = President, etc.)
    voterName: '',
    voterId: '',          // Represents the slugified voter Name
    selections: {
        President: null,  // candidateId
        Secretary: null,
        Treasurer: null
    },
    votes: {},            // voterKey -> vote details
    settings: {
        preventDuplicates: true
    },
    searchQuery: ''       // Query for instant search filters
};

// Firebase Instance Variables
let db = null;
let firestoreUnsubscribe = null;

// LocalStorage Keys
const STORAGE_VOTES_KEY = 'mawd_election_votes';
const STORAGE_SETTINGS_KEY = 'mawd_election_settings';
const STORAGE_FIREBASE_KEY = 'mawd_firebase_config';

// Default Firebase Configuration (preloaded from user settings)
const DEFAULT_FIREBASE_CONFIG = {
    apiKey: "AIzaSyBC-Wnq73DVthSGfPLdLcw1g1xocmvrzlw",
    authDomain: "mawd-studentcouncil-election.firebaseapp.com",
    projectId: "mawd-studentcouncil-election",
    storageBucket: "mawd-studentcouncil-election.firebasestorage.app",
    messagingSenderId: "678013675542",
    appId: "1:678013675542:web:bce1f54787bf35cb546d37"
};

// Load Data on Init
function init() {
    // Load existing votes
    const storedVotes = localStorage.getItem(STORAGE_VOTES_KEY);
    if (storedVotes) {
        try {
            state.votes = JSON.parse(storedVotes);
        } catch (e) {
            console.error('Error parsing stored votes', e);
        }
    }
    
    // Load existing settings
    const storedSettings = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (storedSettings) {
        try {
            state.settings = JSON.parse(storedSettings);
        } catch (e) {
            console.error('Error parsing stored settings', e);
        }
    }

    // Set UI settings toggle
    const dupToggle = document.getElementById('setting-duplicates');
    if (dupToggle) {
        dupToggle.checked = state.settings.preventDuplicates;
    }

    // Initialize Firebase Connection if config exists
    initFirebase();

    setupEventListeners();
    renderAll();
}

// Save to LocalStorage
function saveVotes() {
    localStorage.setItem(STORAGE_VOTES_KEY, JSON.stringify(state.votes));
}

function saveSettings() {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(state.settings));
}

// Initialize Firebase Connection
function initFirebase() {
    let storedConfig = localStorage.getItem(STORAGE_FIREBASE_KEY);
    const configInput = document.getElementById('firebase-config-input');
    const statusBadge = document.getElementById('db-status-badge');
    
    // If no custom config in localstorage, fallback to default configuration
    if (!storedConfig && typeof DEFAULT_FIREBASE_CONFIG !== 'undefined' && DEFAULT_FIREBASE_CONFIG) {
        storedConfig = JSON.stringify(DEFAULT_FIREBASE_CONFIG);
    }
    
    if (storedConfig) {
        if (configInput && !configInput.value) {
            try {
                configInput.value = JSON.stringify(JSON.parse(storedConfig), null, 2);
            } catch (e) {
                configInput.value = storedConfig;
            }
        }
        try {
            const config = JSON.parse(storedConfig);
            
            // Initialize Firebase App if not already done
            if (!firebase.apps.length) {
                firebase.initializeApp(config);
            }
            db = firebase.firestore();
            
            if (statusBadge) {
                statusBadge.textContent = 'Firestore Live';
                statusBadge.style.background = 'rgba(16, 185, 129, 0.1)';
                statusBadge.style.borderColor = 'rgba(16, 185, 129, 0.3)';
                statusBadge.style.color = 'var(--success)';
            }
            
            setupFirestoreListener();
            console.log('Firebase Firestore Connected!');
        } catch (e) {
            console.error('Firebase config load error', e);
            showToast('Firebase connection failed. Check your config JSON.', 'danger');
            fallbackToLocalMode();
        }
    } else {
        fallbackToLocalMode();
    }
}

function fallbackToLocalMode() {
    db = null;
    if (firestoreUnsubscribe) {
        firestoreUnsubscribe();
        firestoreUnsubscribe = null;
    }
    const statusBadge = document.getElementById('db-status-badge');
    if (statusBadge) {
        statusBadge.textContent = 'Local Test Mode';
        statusBadge.style.background = 'rgba(245, 158, 11, 0.1)';
        statusBadge.style.borderColor = 'rgba(245, 158, 11, 0.3)';
        statusBadge.style.color = 'var(--warning)';
    }
    
    // Load local storage votes
    const storedVotes = localStorage.getItem(STORAGE_VOTES_KEY);
    if (storedVotes) {
        try {
            state.votes = JSON.parse(storedVotes);
        } catch (e) {
            console.error('Error parsing stored votes', e);
        }
    } else {
        state.votes = {};
    }
    renderResults();
}

function setupFirestoreListener() {
    if (!db) return;
    
    if (firestoreUnsubscribe) {
        firestoreUnsubscribe();
    }
    
    firestoreUnsubscribe = db.collection('votes').onSnapshot(snapshot => {
        state.votes = {};
        snapshot.forEach(doc => {
            state.votes[doc.id] = doc.data();
        });
        renderResults();
    }, error => {
        console.error('Firestore listener error:', error);
        showToast('Firestore sync failed: ' + error.message, 'danger');
        fallbackToLocalMode();
    });
}

// Navigation / View Switching
function switchView(viewName) {
    state.currentView = viewName;
    
    // Hide all views, show target view
    document.querySelectorAll('.app-view').forEach(view => {
        view.classList.remove('active');
    });
    
    const activeView = document.getElementById(`view-${viewName}`);
    if (activeView) {
        activeView.classList.add('active');
    }
    
    // Update Header Navigation Active State
    document.querySelectorAll('.nav-btn').forEach(btn => {
        if (btn.dataset.view === viewName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    // Custom view hooks
    if (viewName === 'results') {
        renderResults();
    } else if (viewName === 'ballot') {
        // Reset role index to President on entry
        selectRole(0);
    }
    
    window.scrollTo(0, 0);
}

function selectRole(index) {
    state.currentRoleIndex = index;
    
    // Clear search filter when switching roles
    state.searchQuery = '';
    const searchInput = document.getElementById('candidate-search');
    if (searchInput) {
        searchInput.value = '';
    }
    
    // Update Tabs UI
    document.querySelectorAll('.tab-btn').forEach((btn, idx) => {
        if (idx === index) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Update Panes UI
    document.querySelectorAll('.category-pane').forEach((pane, idx) => {
        if (idx === index) {
            pane.classList.add('active');
        } else {
            pane.classList.remove('active');
        }
    });

    // Enable/Disable Prev/Next Buttons
    const prevBtn = document.getElementById('ballot-prev-btn');
    const nextBtn = document.getElementById('ballot-next-btn');
    
    if (prevBtn) prevBtn.disabled = (index === 0);
    if (nextBtn) {
        if (index === roles.length - 1) {
            nextBtn.innerHTML = `Review Ballot <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
        } else {
            nextBtn.innerHTML = `Next Position <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>`;
        }
    }
    
    renderCandidates(index);
}

// Event Listeners Setup
function setupEventListeners() {
    // Nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            let targetView = btn.dataset.view;
            if (!targetView) return; // Skip buttons without view targets (like admin cog)
            
            if (targetView === 'login') {
                targetView = state.voterId ? 'ballot' : 'login';
            }
            switchView(targetView);
        });
    });

    // Login Form Submit
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('voter-name');
            const name = nameInput.value.trim();
            
            if (!name) {
                showToast('Please enter your name.', 'danger');
                return;
            }

            const voterKey = name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');

            if (voterKey === '') {
                showToast('Please enter a valid name.', 'danger');
                return;
            }

            // Check if voter has already voted
            let alreadyVoted = false;
            if (db) {
                try {
                    const docRef = db.collection('votes').doc(voterKey);
                    const docSnap = await docRef.get();
                    if (docSnap.exists) {
                        alreadyVoted = true;
                    }
                } catch (err) {
                    console.error('Firestore check failed, checking local state', err);
                    alreadyVoted = !!state.votes[voterKey];
                }
            } else {
                alreadyVoted = !!state.votes[voterKey];
            }

            if (alreadyVoted) {
                showToast(`A voter named "${name}" has already cast a vote.`, 'danger');
                return;
            }

            state.voterName = name;
            state.voterId = voterKey;

            // Update Voter Info Display
            document.querySelectorAll('.voter-display-name').forEach(el => el.textContent = name);

            showToast(`Welcome, ${name}! Start casting your vote.`, 'success');
            switchView('ballot');
        });
    }

    // Ballot Navigation (Prev/Next)
    const prevBtn = document.getElementById('ballot-prev-btn');
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (state.currentRoleIndex > 0) {
                selectRole(state.currentRoleIndex - 1);
            }
        });
    }

    const nextBtn = document.getElementById('ballot-next-btn');
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (state.currentRoleIndex < roles.length - 1) {
                selectRole(state.currentRoleIndex + 1);
            } else {
                // Last tab: show Review Modal or go to Review step
                showReviewModal();
            }
        });
    }

    // Role Tab click handlers
    document.querySelectorAll('.tab-btn').forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            if (!state.voterId) {
                showToast('Please sign in first.', 'warning');
                return;
            }
            selectRole(idx);
        });
    });

    // Review Modal Handlers
    const confirmVoteBtn = document.getElementById('btn-confirm-vote');
    if (confirmVoteBtn) {
        confirmVoteBtn.addEventListener('click', () => {
            submitVote();
        });
    }

    const cancelVoteBtn = document.getElementById('btn-cancel-vote');
    if (cancelVoteBtn) {
        cancelVoteBtn.addEventListener('click', () => {
            closeModal('review-modal');
        });
    }

    // Settings Toggle
    const dupToggle = document.getElementById('setting-duplicates');
    if (dupToggle) {
        dupToggle.addEventListener('change', (e) => {
            state.settings.preventDuplicates = e.target.checked;
            saveSettings();
            // Clear selections that are duplicates if now prevented
            if (state.settings.preventDuplicates) {
                sanitizeSelections();
            }
            renderCandidates(state.currentRoleIndex);
            updateTabBadges();
            showToast(state.settings.preventDuplicates ? 'Duplicate selections disabled.' : 'Duplicate selections allowed.', 'success');
        });
    }

    // Admin Modals
    const openAdminBtn = document.getElementById('admin-settings-btn');
    if (openAdminBtn) {
        openAdminBtn.addEventListener('click', () => {
            openModal('admin-modal');
        });
    }

    const resetVotesBtn = document.getElementById('btn-reset-votes');
    if (resetVotesBtn) {
        resetVotesBtn.addEventListener('click', async () => {
            if (confirm('Are you absolutely sure you want to delete ALL votes? This cannot be undone.')) {
                if (db) {
                    try {
                        showToast('Clearing Firestore votes...', 'warning');
                        const snapshot = await db.collection('votes').get();
                        const batch = db.batch();
                        snapshot.forEach(doc => {
                            batch.delete(doc.ref);
                        });
                        await batch.commit();
                        showToast('Firestore votes cleared successfully!', 'success');
                    } catch (err) {
                        console.error('Failed to clear Firestore:', err);
                        showToast('Failed to clear Firestore: ' + err.message, 'danger');
                    }
                } else {
                    state.votes = {};
                    saveVotes();
                    renderResults();
                    showToast('All local votes have been cleared!', 'success');
                }
                closeModal('admin-modal');
            }
        });
    }

    const loadSimulatedBtn = document.getElementById('btn-simulated-votes');
    if (loadSimulatedBtn) {
        loadSimulatedBtn.addEventListener('click', async () => {
            showToast('Generating votes...', 'info');
            await generateSimulatedVotes(45); // Generate 45 mock votes
            closeModal('admin-modal');
            if (!db) {
                renderResults();
            }
            showToast('Simulated election votes loaded successfully!', 'success');
        });
    }

    // Save Firebase configuration event listener
    const saveFirebaseConfigBtn = document.getElementById('btn-save-firebase-config');
    if (saveFirebaseConfigBtn) {
        saveFirebaseConfigBtn.addEventListener('click', () => {
            const configText = document.getElementById('firebase-config-input').value.trim();
            if (!configText) {
                localStorage.removeItem(STORAGE_FIREBASE_KEY);
                showToast('Firebase configuration cleared. Switched to Local Mode.', 'success');
                fallbackToLocalMode();
                return;
            }
            
            try {
                const parsed = JSON.parse(configText);
                if (!parsed.apiKey || !parsed.projectId) {
                    showToast('Invalid config. JSON must include apiKey and projectId.', 'danger');
                    return;
                }
                localStorage.setItem(STORAGE_FIREBASE_KEY, configText);
                showToast('Config saved! Connecting...', 'success');
                initFirebase();
            } catch (e) {
                showToast('Invalid JSON syntax. Please verify the config format.', 'danger');
            }
        });
    }

    // Search input listener for candidate filter
    const searchInput = document.getElementById('candidate-search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value.toLowerCase();
            renderCandidates(state.currentRoleIndex);
        });
    }

    // Hotkey to reveal/hide admin panel: Ctrl + Alt + 1
    window.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.altKey && e.key === '1') {
            e.preventDefault();
            const adminBtn = document.getElementById('admin-settings-btn');
            if (adminBtn) {
                if (adminBtn.style.display === 'none') {
                    adminBtn.style.display = 'block';
                    showToast('Admin Settings Enabled (Gear icon visible)', 'success');
                } else {
                    adminBtn.style.display = 'none';
                    showToast('Admin Settings Disabled (Gear icon hidden)', 'warning');
                }
            }
        }
    });
}

// Ensure no candidate is selected for more than one position
function sanitizeSelections() {
    let chosen = {};
    roles.forEach(role => {
        const candidateId = state.selections[role];
        if (candidateId) {
            if (chosen[candidateId]) {
                // Candidate was already chosen for another role. Clear this one.
                state.selections[role] = null;
            } else {
                chosen[candidateId] = true;
            }
        }
    });
}

// Render Candidates Grid for current position
function renderCandidates(roleIndex) {
    const roleName = roles[roleIndex];
    const gridId = `grid-${roleName.toLowerCase()}`;
    const grid = document.getElementById(gridId);
    if (!grid) return;
    
    grid.innerHTML = '';
    
    // Filter candidates based on search query
    const query = state.searchQuery || '';
    const filteredCandidates = candidates.filter(cand => cand.name.toLowerCase().includes(query));
    
    if (filteredCandidates.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1; padding: 3rem 0; text-align: center;">No candidates match your search.</div>';
        return;
    }
    
    filteredCandidates.forEach(cand => {
        const card = document.createElement('div');
        card.className = 'candidate-card';
        card.dataset.id = cand.id;
        
        // Determine selection status
        const isSelectedHere = state.selections[roleName] === cand.id;
        
        // Determine if selected elsewhere
        let selectedElsewhereRole = null;
        roles.forEach(otherRole => {
            if (otherRole !== roleName && state.selections[otherRole] === cand.id) {
                selectedElsewhereRole = otherRole;
            }
        });

        const isPrevented = state.settings.preventDuplicates && selectedElsewhereRole !== null;
        
        if (isSelectedHere) {
            card.classList.add('selected');
        } else if (isPrevented) {
            card.classList.add('disabled-by-other');
        }

        // HTML structure for card
        card.innerHTML = `
            <div class="candidate-img-wrapper">
                <img src="${cand.img}" class="candidate-img" alt="${cand.name}" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=60'">
                <div class="card-overlay"></div>
                <span class="status-badge"></span>
            </div>
            <div class="candidate-info">
                <div>
                    <h3 class="candidate-name">${cand.name}</h3>
                    <span class="candidate-group">${cand.group || 'Independent'}</span>
                </div>
                <button class="card-select-btn" ${isPrevented ? 'disabled' : ''}>
                    ${isSelectedHere ? 'Selected' : (isPrevented ? `Running as ${selectedElsewhereRole}` : 'Vote Candidate')}
                </button>
            </div>
        `;

        // Update badge text dynamically
        const badge = card.querySelector('.status-badge');
        if (isSelectedHere) {
            badge.textContent = 'Selected';
        } else if (isPrevented) {
            badge.textContent = `Selected as ${selectedElsewhereRole}`;
        }

        // Card Click Handler
        if (!isPrevented) {
            card.addEventListener('click', () => {
                selectCandidate(roleName, cand.id);
            });
        }

        grid.appendChild(card);
    });
}

function selectCandidate(roleName, candidateId) {
    if (state.selections[roleName] === candidateId) {
        // Toggle selection off
        state.selections[roleName] = null;
    } else {
        // Select candidate
        state.selections[roleName] = candidateId;
    }
    
    // Sync selections and re-render
    renderCandidates(state.currentRoleIndex);
    updateTabBadges();
}

// Update complete checkmarks on tabs
function updateTabBadges() {
    roles.forEach((role, idx) => {
        const btn = document.querySelector(`.tab-btn[data-role="${role}"]`);
        if (btn) {
            if (state.selections[role]) {
                btn.classList.add('completed');
                const badge = btn.querySelector('.badge-count');
                if (badge) badge.textContent = '✓';
            } else {
                btn.classList.remove('completed');
            }
        }
    });
}

// Review Ballot modal display
function showReviewModal() {
    const slotsContainer = document.getElementById('review-slots-container');
    if (!slotsContainer) return;
    
    slotsContainer.innerHTML = '';
    
    roles.forEach(role => {
        const candidateId = state.selections[role];
        const cand = candidates.find(c => c.id === candidateId);
        
        const slot = document.createElement('div');
        slot.className = 'review-slot';
        
        let candidateHTML = '';
        if (cand) {
            candidateHTML = `
                <div class="review-slot-candidate">
                    <img src="${cand.img}" class="review-slot-img" alt="${cand.name}" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60'">
                    <div>
                        <span class="review-slot-name">${cand.name}</span>
                        <div class="candidate-group">${cand.group || 'Independent'}</div>
                    </div>
                </div>
            `;
        } else {
            candidateHTML = `
                <div class="review-slot-candidate">
                    <span class="review-slot-empty">No candidate selected (Abstain)</span>
                </div>
            `;
        }
        
        slot.innerHTML = `
            <span class="review-slot-role">${role}</span>
            ${candidateHTML}
        `;
        
        slotsContainer.appendChild(slot);
    });
    
    openModal('review-modal');
}

// Submit Vote
async function submitVote() {
    if (!state.voterId) {
        showToast('Identification error.', 'danger');
        return;
    }

    const id = state.voterId;
    const voteData = {
        name: state.voterName,
        selections: { ...state.selections },
        timestamp: new Date().toLocaleString()
    };
    
    if (db) {
        try {
            await db.collection('votes').doc(id).set(voteData);
            showToast('Your ballot has been successfully cast!', 'success');
        } catch (error) {
            console.error('Firestore vote error:', error);
            showToast('Firestore write failed: ' + error.message, 'danger');
            return;
        }
    } else {
        state.votes[id] = voteData;
        saveVotes();
        showToast('Your ballot has been successfully cast!', 'success');
    }
    
    closeModal('review-modal');
    resetVoterSession();
    switchView('results');
}

function resetVoterSession() {
    state.voterName = '';
    state.voterId = '';
    state.selections = {
        President: null,
        Secretary: null,
        Treasurer: null
    };
    
    // Clear login inputs
    document.getElementById('voter-name').value = '';
    document.getElementById('voter-id').value = '';
    
    updateTabBadges();
}

// Render Results Dashboard
function renderResults() {
    const totalVotersVal = document.getElementById('results-total-voters');
    const recentLogs = document.getElementById('recent-votes-log');
    
    const voteList = Object.values(state.votes);
    const totalVotes = voteList.length;
    
    if (totalVotersVal) totalVotersVal.textContent = totalVotes;
    
    // Calculate winner for each role
    const tallies = calculateTallies();
    
    // Render progress bars
    roles.forEach(role => {
        const tallyPane = document.getElementById(`tally-${role.toLowerCase()}`);
        if (!tallyPane) return;
        
        tallyPane.innerHTML = '';
        
        const roleTally = tallies[role];
        
        // Find maximum vote count for winner highlighting
        let maxVotes = 0;
        let winnerId = null;
        Object.entries(roleTally).forEach(([candId, count]) => {
            if (count > maxVotes) {
                maxVotes = count;
                winnerId = candId;
            }
        });
        
        // Convert to array and sort candidates by vote count descending
        const sortedCandidates = candidates.map(cand => {
            return {
                ...cand,
                votes: roleTally[cand.id] || 0,
                pct: totalVotes > 0 ? Math.round(((roleTally[cand.id] || 0) / totalVotes) * 100) : 0
            };
        }).sort((a, b) => b.votes - a.votes);
        
        // Generate Bars UI
        const barsContainer = document.createElement('div');
        barsContainer.className = 'candidate-bars';
        
        sortedCandidates.forEach(cand => {
            const isWinner = cand.votes > 0 && cand.id === winnerId;
            const barRow = document.createElement('div');
            barRow.className = `bar-row ${isWinner ? 'winner' : ''}`;
            
            barRow.innerHTML = `
                <img src="${cand.img}" class="bar-avatar" alt="${cand.name}" onerror="this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=60'">
                <div class="bar-info">
                    <div class="bar-label-container">
                        <div>
                            <span class="bar-label-name">${cand.name}</span>
                            ${isWinner ? '<span class="winner-pill">Leading</span>' : ''}
                        </div>
                        <span class="bar-label-votes">${cand.votes} votes (${cand.pct}%)</span>
                    </div>
                    <div class="bar-outer">
                        <div class="bar-inner" style="width: ${cand.pct}%"></div>
                    </div>
                </div>
            `;
            
            barsContainer.appendChild(barRow);
        });
        
        tallyPane.appendChild(barsContainer);
    });

    // Render Recent logs
    if (recentLogs) {
        recentLogs.innerHTML = '';
        if (voteList.length === 0) {
            recentLogs.innerHTML = '<div class="empty-state">No ballots cast yet.</div>';
        } else {
            // Show top 6 latest votes
            const sortedVotes = [...voteList].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, 6);
            sortedVotes.forEach(vote => {
                const logItem = document.createElement('div');
                logItem.className = 'vote-log-item';
                
                logItem.innerHTML = `
                    <div class="vote-log-details">
                        <span class="vote-log-voter">${maskName(vote.name)}</span>
                        <span class="vote-log-time">${vote.timestamp}</span>
                    </div>
                    <span class="vote-log-check">Ballot Cast</span>
                `;
                
                recentLogs.appendChild(logItem);
            });
        }
    }

    // Render Admin logs
    renderAdminVoterLogs();
}

// Render Admin Voter Logs (unmasked)
function renderAdminVoterLogs() {
    const adminLogs = document.getElementById('admin-votes-log');
    if (!adminLogs) return;
    
    const voteList = Object.values(state.votes);
    adminLogs.innerHTML = '';
    
    if (voteList.length === 0) {
        adminLogs.innerHTML = '<div class="empty-state" style="font-size: 0.85rem; padding: 1rem 0;">No ballots cast yet.</div>';
    } else {
        // Sort by timestamp descending
        const sortedVotes = [...voteList].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        sortedVotes.forEach(vote => {
            const logItem = document.createElement('div');
            logItem.style.display = 'flex';
            logItem.style.justifyContent = 'space-between';
            logItem.style.alignItems = 'center';
            logItem.style.padding = '0.4rem 0.6rem';
            logItem.style.background = '#ffffff';
            logItem.style.border = '1.5px solid var(--border-color)';
            logItem.style.borderRadius = '8px';
            logItem.style.fontSize = '0.85rem';
            
            logItem.innerHTML = `
                <span style="font-weight: 700; color: var(--text-primary);">${vote.name}</span>
                <span style="font-size: 0.75rem; color: var(--text-muted);">${vote.timestamp}</span>
            `;
            adminLogs.appendChild(logItem);
        });
    }
}

// Calculate Vote Tallies
function calculateTallies() {
    const tallies = {
        President: {},
        Secretary: {},
        Treasurer: {}
    };
    
    // Initialize tallies for all candidates to 0
    candidates.forEach(cand => {
        tallies.President[cand.id] = 0;
        tallies.Secretary[cand.id] = 0;
        tallies.Treasurer[cand.id] = 0;
    });
    
    // Accumulate actual votes
    Object.values(state.votes).forEach(vote => {
        roles.forEach(role => {
            const selection = vote.selections[role];
            if (selection && tallies[role][selection] !== undefined) {
                tallies[role][selection]++;
            }
        });
    });
    
    return tallies;
}

// Helper methods to anonymize/mask voter details
function maskName(name) {
    if (name.length <= 2) return '*'.repeat(name.length);
    return name[0] + '*'.repeat(name.length - 2) + name[name.length - 1];
}

function maskVoterId(voterId) {
    if (voterId.length <= 3) return '*'.repeat(voterId.length);
    return voterId.slice(0, 2) + '*'.repeat(voterId.length - 3) + voterId.slice(-1);
}

// Generate simulated random votes for demonstration
async function generateSimulatedVotes(count) {
    const randomFirstNames = ['David', 'Sarah', 'Alex', 'Emily', 'Michael', 'Chloe', 'James', 'Jessica', 'Daniel', 'Sophia', 'Joshua', 'Mia', 'Robert', 'Ava', 'John', 'Isabella'];
    const randomLastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas'];
    
    const promises = [];
    
    for (let i = 0; i < count; i++) {
        const rFirst = randomFirstNames[Math.floor(Math.random() * randomFirstNames.length)];
        const rLast = randomLastNames[Math.floor(Math.random() * randomLastNames.length)];
        const name = `${rFirst} ${rLast}`;
        const voterKey = 'mock_' + name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') + '_' + Math.floor(Math.random() * 10000);
        
        // Generate selections
        let selections = {
            President: null,
            Secretary: null,
            Treasurer: null
        };
        
        let pool = [...candidates];
        
        roles.forEach(role => {
            if (pool.length > 0) {
                const idx = Math.floor(Math.random() * pool.length);
                selections[role] = pool[idx].id;
                
                // If duplicates prevented, remove selected candidate from subsequent lists
                if (state.settings.preventDuplicates) {
                    pool.splice(idx, 1);
                }
            }
        });

        // Calculate backdated timestamp within the last 24 hours
        const randomHoursAgo = Math.random() * 24;
        const timestamp = new Date(Date.now() - randomHoursAgo * 60 * 60 * 1000).toLocaleString();
        
        const voteData = {
            name: name,
            selections: selections,
            timestamp: timestamp
        };

        if (db) {
            promises.push(db.collection('votes').doc(voterKey).set(voteData));
        } else {
            state.votes[voterKey] = voteData;
        }
    }
    
    if (db) {
        try {
            await Promise.all(promises);
        } catch (err) {
            console.error('Error seeding simulated Firestore votes', err);
            showToast('Simulated seed error: ' + err.message, 'danger');
        }
    } else {
        saveVotes();
    }
}

// Modal Utilities
function openModal(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
        overlay.classList.add('active');
    }
}

function closeModal(modalId) {
    const overlay = document.getElementById(modalId);
    if (overlay) {
        overlay.classList.remove('active');
    }
}

// Toast Notifications Utility
function showToast(message, type = 'primary') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = '';
    if (type === 'success') icon = '✓ ';
    if (type === 'danger') icon = '✗ ';
    if (type === 'warning') icon = '⚠ ';
    
    toast.innerHTML = `
        <span>${icon}${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Auto-remove toast after 4 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s ease forwards';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 4000);
}

// Global render trigger
function renderAll() {
    updateTabBadges();
    renderCandidates(state.currentRoleIndex);
    renderResults();
}

// Initialize on DOM load
window.addEventListener('DOMContentLoaded', init);
