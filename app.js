// ==========================================
// 0. FIREBASE BACKEND SETUP WITH PROTOTYPE SAFE GATES
// ==========================================
const firebaseConfig = {
    apiKey: "AIzaSyB61X3LP0PoK4Dswm8kkBGPmIZAxHCRbWk",
    authDomain: "smk-weston-tournament.firebaseapp.com",
    projectId: "smk-weston-tournament",
    storageBucket: "smk-weston-tournament.firebasestorage.app",
    messagingSenderId: "207345776765",
    appId: "1:207345776765:web:e95661a6f0fe64297c9914"
};

let db = null;
let isFirebaseOnline = false;

try {
    if (typeof firebase !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        isFirebaseOnline = true;
        console.log("☁️ Firebase SDK initialized successfully.");
    } else {
        console.warn("⚠️ Firebase SDK script tags not found. Operating in local sandbox mode.");
    }
} catch (e) {
    console.error("⚠️ Firebase Initialization bypassed: ", e);
}

// ==========================================
// 1. SYSTEM STRUCTURAL STATE CORE HUB
// ==========================================
let appState = {
    currentSport: 'football',
    activeTab: 'brackets',
    activeAdminSubPage: 'setup', 
    selectedMatchId: null,
    userRole: 'viewer', 
    
    football: { type: 'group', teams: [], matches: [] },
    hockey: { type: 'group', teams: [], matches: [] }
};

const defaultMocks = {
    schools: ["SMK Weston A", "SMK Beaufort", "SMK Sipitang", "SMK Membakut", "SMK Gadong", "SMK Menumbok", "SMK Bongawan", "SMK Kuala Penyu", "SMK Weston B", "SMK Weston C"],
    players: ["Mohd Efey", "Amin", "Khairul Anwar", "Siti Nabila", "Ronaldo Weston", "Messi Sabah", "Fakhrul", "Zul", "Akmal", "Syafiq", "Hafiz", "Firdaus", "Amirul", "Aiman"],
    colors: ["#045D3B", "#D92323", "#0284C7", "#D97706", "#7C3AED", "#DB2777", "#4B5563", "#059669", "#EA580C", "#2563EB"],
    emojis: ["🦁", "🦅", "🐯", "🐺", "🦈", "🦂", "⚔️", "🔥", "🛡️", "⚡"]
};

// ==========================================
// 2. DOM INSTANCE ARCHITECTURE TARGETS
// ==========================================
const sportBtnFootball = document.getElementById('sport-btn-football');
const sportBtnHockey = document.getElementById('sport-btn-hockey');
const navBtnBrackets = document.getElementById('nav-btn-brackets');
const navBtnStats = document.getElementById('nav-btn-stats');
const navBtnAdmin = document.getElementById('nav-btn-admin');

const tabBrackets = document.getElementById('tab-brackets');
const tabStats = document.getElementById('tab-stats');
const tabAdmin = document.getElementById('tab-admin');

const authBtnHeaderDesktop = document.getElementById('auth-btn-header-desktop');
const authBtnHeaderMobile = document.getElementById('auth-btn-header-mobile');
const adminGateLockoutView = document.getElementById('admin-gate-lockout-view');
const adminAuthenticatedWorkspace = document.getElementById('admin-authenticated-workspace');
const btnTriggerGateLogin = document.getElementById('btn-trigger-gate-login');

const adminSubBtnSetup = document.getElementById('admin-sub-btn-setup');
const adminSubBtnManage = document.getElementById('admin-sub-btn-manage');
const adminSubPageSetup = document.getElementById('admin-sub-page-setup');
const adminSubPageManage = document.getElementById('admin-sub-page-manage');

const bracketHeaderTitle = document.getElementById('bracket-header-title');
const bracketRenderZone = document.getElementById('bracket-render-zone');
const matchesRenderZone = document.getElementById('matches-render-zone');
const statsRenderZone = document.getElementById('stats-render-zone');
const adminMatchSelectList = document.getElementById('admin-match-select-list');
const dynamicTeamFormsContainer = document.getElementById('dynamic-team-forms-container');
const setupTeamCount = document.getElementById('setup-team-count');
const setupTournamentType = document.getElementById('setup-tournament-type');
const btnGenerateBracket = document.getElementById('btn-generate-bracket');

const adminLiveCockpit = document.getElementById('admin-live-cockpit');
const cockpitMatchTitle = document.getElementById('cockpit-match-title');
const cockpitSideSelect = document.getElementById('cockpit-side-select');
const cockpitMinuteInput = document.getElementById('cockpit-minute-input');
const cockpitPlayerSelect = document.getElementById('cockpit-player-select');
const btnCloseCockpit = document.getElementById('btn-close-cockpit');

const btnActGoal = document.getElementById('btn-act-goal');
const btnActAssist = document.getElementById('btn-act-assist');
const btnActYellow = document.getElementById('btn-act-yellow');
const btnActRed = document.getElementById('btn-act-red');
const btnActFinish = document.getElementById('btn-act-finish');

// ==========================================
// 2B. SAFE CONTEXT DATABASE SYNC ENGINE
// ==========================================
function pushStateToCloud() {
    if (!isFirebaseOnline || !db) return; 
    const activeSport = appState.currentSport;
    
    db.collection("sports").doc(activeSport).set({
        type: appState[activeSport].type,
        teams: appState[activeSport].teams,
        matches: appState[activeSport].matches,
        secretToken: "weston2026" 
    })
    .catch(error => console.error("❌ Database Write Fail: ", error));
}

function listenToCloudStreams() {
    if (!isFirebaseOnline || !db) return;
    const sports = ['football', 'hockey'];
    
    sports.forEach(sport => {
        db.collection("sports").doc(sport).onSnapshot(doc => {
            if (doc.exists) {
                const cloudData = doc.data();
                if (cloudData && Array.isArray(cloudData.teams) && cloudData.teams.length > 0) {
                    appState[sport].type = cloudData.type || 'group';
                    appState[sport].teams = cloudData.teams;
                    appState[sport].matches = cloudData.matches || [];
                    
                    if (appState.currentSport === sport) {
                        if (appState.activeTab === 'brackets') renderTournamentView();
                        if (appState.activeTab === 'stats') renderStatsView();
                        if (appState.activeTab === 'admin' && appState.userRole === 'admin') renderAdminView();
                    }
                }
            }
        }, error => {
            console.warn("Firestore listener warning: ", error);
        });
    });
}

// Helper utility to safely fetch team color maps instantly down-stream
function getTeamMeta(teamName) {
    const data = appState[appState.currentSport];
    const team = data.teams.find(t => t.name === teamName);
    return team ? { color: team.color, emoji: team.emoji } : { color: '#64748B', emoji: '🏫' };
}

// ==========================================
// 3. SPA DEVICE TAB ROUTER CONTROLLER 
// ==========================================
function switchTab(targetTab) {
    appState.activeTab = targetTab;
    tabBrackets.classList.add('hidden');
    tabStats.classList.add('hidden');
    tabAdmin.classList.add('hidden');
    
    navBtnBrackets.className = "flex flex-col items-center text-slate-400";
    navBtnStats.className = "flex flex-col items-center text-slate-400";
    navBtnAdmin.className = "flex flex-col items-center text-slate-400";
    
    if (targetTab === 'brackets') {
        tabBrackets.classList.remove('hidden');
        navBtnBrackets.className = "flex flex-col items-center text-westonGreen font-bold";
        renderTournamentView();
    } else if (targetTab === 'stats') {
        tabStats.classList.remove('hidden');
        navBtnStats.className = "flex flex-col items-center text-westonGreen font-bold";
        renderStatsView();
    } else if (targetTab === 'admin') {
        tabAdmin.classList.remove('hidden');
        navBtnAdmin.className = "flex flex-col items-center text-westonGreen font-bold";
        updateAuthUI();
        if (appState.userRole === 'admin') {
            switchAdminSubPage(appState.activeAdminSubPage);
        }
    }
}

function switchAdminSubPage(targetSubPage) {
    if (appState.userRole !== 'admin') return; 
    appState.activeAdminSubPage = targetSubPage;
    adminSubPageSetup.classList.add('hidden');
    adminSubPageManage.classList.add('hidden');
    
    adminSubBtnSetup.className = "w-1/2 py-2.5 rounded-lg text-slate-500 hover:bg-slate-50 transition-all";
    adminSubBtnManage.className = "w-1/2 py-2.5 rounded-lg text-slate-500 hover:bg-slate-50 transition-all";
    
    if (targetSubPage === 'setup') {
        adminSubPageSetup.classList.remove('hidden');
        adminSubBtnSetup.className = "w-1/2 py-2.5 rounded-lg bg-westonGreen text-white transition-all shadow-sm";
    } else if (targetSubPage === 'manage') {
        adminSubPageManage.classList.remove('hidden');
        adminSubBtnManage.className = "w-1/2 py-2.5 rounded-lg bg-westonGreen text-white transition-all shadow-sm";
        renderAdminView();
    }
}

function switchSport(sport) {
    appState.currentSport = sport;
    adminLiveCockpit.classList.add('hidden');
    appState.selectedMatchId = null;

    if (sport === 'football') {
        sportBtnFootball.className = "w-1/2 py-1.5 rounded-lg bg-white text-westonGreen flex justify-center items-center gap-1 shadow-sm transition-all";
        sportBtnHockey.className = "w-1/2 py-1.5 rounded-lg text-emerald-300 flex justify-center items-center gap-1 transition-all";
    } else {
        sportBtnHockey.className = "w-1/2 py-1.5 rounded-lg bg-white text-westonGreen flex justify-center items-center gap-1 shadow-sm transition-all";
        sportBtnFootball.className = "w-1/2 py-1.5 rounded-lg text-emerald-300 flex justify-center items-center gap-1 transition-all";
    }
    switchTab(appState.activeTab);
}

function updateAuthUI() {
    if (appState.userRole === 'admin') {
        authBtnHeaderDesktop.innerText = "👋 LOGOUT STAFF";
        authBtnHeaderDesktop.className = "hidden md:block text-xs font-bold px-4 py-2 rounded-xl bg-red-950 border border-red-800 text-red-400 uppercase tracking-wider transition-colors";
        authBtnHeaderMobile.innerText = "Logout";
        adminGateLockoutView.classList.add('hidden');
        adminAuthenticatedWorkspace.classList.remove('hidden');
    } else {
        authBtnHeaderDesktop.innerText = "🔐 STAFF LOGIN";
        authBtnHeaderDesktop.className = "hidden md:block text-xs font-bold px-4 py-2 rounded-xl bg-emerald-950 border border-emerald-800 text-emerald-300 uppercase tracking-wider transition-colors";
        authBtnHeaderMobile.innerText = "Sign In";
        adminAuthenticatedWorkspace.classList.add('hidden');
        adminGateLockoutView.classList.remove('hidden');
    }
}

function handleLoginAttempt() {
    if (appState.userRole === 'admin') {
        appState.userRole = 'viewer';
        alert("Logged out successfully.");
        updateAuthUI();
        switchTab('brackets');
    } else {
        let passcode = prompt("Enter secure SMK Weston staff access token:");
        if (passcode === 'weston2026') { 
            appState.userRole = 'admin';
            updateAuthUI();
            switchTab('admin');
        } else if (passcode !== null) {
            alert("Invalid staff authentication credentials.");
        }
    }
}

navBtnBrackets.addEventListener('click', () => switchTab('brackets'));
navBtnStats.addEventListener('click', () => switchTab('stats'));
navBtnAdmin.addEventListener('click', () => switchTab('admin'));
sportBtnFootball.addEventListener('click', () => switchSport('football'));
sportBtnHockey.addEventListener('click', () => switchSport('hockey'));
authBtnHeaderDesktop.addEventListener('click', handleLoginAttempt);
authBtnHeaderMobile.addEventListener('click', handleLoginAttempt);
btnTriggerGateLogin.addEventListener('click', handleLoginAttempt);
adminSubBtnSetup.addEventListener('click', () => switchAdminSubPage('setup'));
adminSubBtnManage.addEventListener('click', () => switchAdminSubPage('manage'));

// ==========================================
// 5. ROSTER GRID FORM GENERATOR LOGIC
// ==========================================
function generateTeacherForms() {
    const count = parseInt(setupTeamCount.value);
    dynamicTeamFormsContainer.innerHTML = "";

    for (let i = 0; i < count; i++) {
        const teamBlock = document.createElement('div');
        teamBlock.className = "p-4 bg-white rounded-xl border border-slate-200 space-y-3 team-input-node shadow-sm";
        
        let playerInputsHTML = "";
        for (let j = 1; j <= 14; j++) {
            let defaultPlayerValue = defaultMocks.players[j-1] ? `${defaultMocks.players[j-1]} (${i+1})` : "";
            playerInputsHTML += `
                <div>
                    <label class="text-[9px] text-slate-400 block font-bold uppercase">Player ${j}</label>
                    <input type="text" value="${defaultPlayerValue}" class="player-name-slot w-full bg-slate-50 border border-slate-200 p-1.5 rounded-lg text-xs font-medium focus:border-westonGreen focus:outline-none">
                </div>
            `;
        }

        let mockSchoolName = defaultMocks.schools[i] || `Squad School ${i+1}`;
        let mockColor = defaultMocks.colors[i] || '#64748B';
        let mockEmoji = defaultMocks.emojis[i] || '🏫';

        teamBlock.innerHTML = `
            <div class="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold tracking-wider uppercase flex justify-between items-center">
                <span>Team Roster Node #${i+1}</span>
                <span class="text-sm select-none">${mockEmoji}</span>
            </div>
            <div class="grid grid-cols-3 gap-2">
                <div class="col-span-2">
                    <label class="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">School Name</label>
                    <input type="text" value="${mockSchoolName}" class="team-title-field w-full bg-slate-50 border border-slate-300 p-2 rounded-lg text-xs font-bold focus:border-westonGreen focus:outline-none">
                </div>
                <div>
                    <label class="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Brand Color</label>
                    <input type="color" value="${mockColor}" class="team-color-field w-full h-9 bg-slate-50 border border-slate-300 rounded-lg p-0.5 cursor-pointer">
                </div>
            </div>
            <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-0.5">Mascot Crest Identity</label>
                <select class="team-emoji-field w-full bg-slate-50 border border-slate-300 p-2 rounded-lg text-xs font-bold">
                    <option value="🦁" ${mockEmoji==='🦁'?'selected':''}>🦁 Lion Mascot</option>
                    <option value="🦅" ${mockEmoji==='🦅'?'selected':''}>🦅 Eagle Mascot</option>
                    <option value="🐯" ${mockEmoji==='🐯'?'selected':''}>🐯 Tiger Mascot</option>
                    <option value="🐺" ${mockEmoji==='🐺'?'selected':''}>🐺 Wolf Mascot</option>
                    <option value="🦈" ${mockEmoji==='🦈'?'selected':''}>🦈 Shark Mascot</option>
                    <option value="🦂" ${mockEmoji==='🦂'?'selected':''}>🦂 Scorpion Mascot</option>
                    <option value="⚔️" ${mockEmoji==='⚔️'?'selected':''}>⚔️ Warriors Mascot</option>
                    <option value="🔥" ${mockEmoji==='🔥'?'selected':''}>🔥 Phoenix Mascot</option>
                    <option value="🛡️" ${mockEmoji==='🛡️'?'selected':''}>🛡️ Titans Mascot</option>
                    <option value="⚡" ${mockEmoji==='⚡'?'selected':''}>⚡ Lightning Mascot</option>
                </select>
            </div>
            <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase mb-1">Roster (1-14)</label>
                <div class="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200 max-h-36 overflow-y-auto no-scrollbar">${playerInputsHTML}</div>
            </div>
        `;
        dynamicTeamFormsContainer.appendChild(teamBlock);
    }
}
setupTeamCount.addEventListener('change', generateTeacherForms);

// ==========================================
// 6. TOURNAMENT GENERATION FIXTURES SYSTEM
// ==========================================
btnGenerateBracket.addEventListener('click', () => {
    if (appState.userRole !== 'admin') return; 
    const activeSport = appState.currentSport;
    const activeData = appState[activeSport];
    activeData.type = setupTournamentType.value;
    activeData.teams = [];
    activeData.matches = [];
    
    const forms = document.querySelectorAll('.team-input-node');
    let validationPassed = true;

    forms.forEach((form, index) => {
        const teamName = form.querySelector('.team-title-field').value.trim();
        const teamColor = form.querySelector('.team-color-field').value;
        const teamEmoji = form.querySelector('.team-emoji-field').value;
        const playerInputs = form.querySelectorAll('.player-name-slot');
        
        if (!teamName) {
            alert(`Error Validation: School Name #${index+1} cannot be empty!`);
            validationPassed = false;
            return;
        }

        let roster = [];
        playerInputs.forEach(input => {
            let pName = input.value.trim();
            if (pName) roster.push({ name: pName, goals: 0, assists: 0, yellow: 0, red: 0 });
        });

        activeData.teams.push({
            id: `team-${index}-${Date.now()}`,
            name: teamName,
            color: teamColor,
            emoji: teamEmoji,
            group: index % 2 === 0 ? 'Group A' : 'Group B',
            players: roster
        });
    });

    if (!validationPassed) return;

    if (activeData.type === 'group') {
        let groupA = activeData.teams.filter(t => t.group === 'Group A');
        let groupB = activeData.teams.filter(t => t.group === 'Group B');

        for (let i = 0; i < groupA.length; i++) {
            for (let j = i + 1; j < groupA.length; j++) {
                activeData.matches.push(createMatchObject('Group A', groupA[i].name, groupA[j].name));
            }
        }
        for (let i = 0; i < groupB.length; i++) {
            for (let j = i + 1; j < groupB.length; j++) {
                activeData.matches.push(createMatchObject('Group B', groupB[i].name, groupB[j].name));
            }
        }
    } else {
        let teamCount = activeData.teams.length;
        let roundLabel = 'Quarterfinals';
        if (teamCount <= 4) roundLabel = 'Semifinals';
        
        for (let i = 0; i < teamCount; i += 2) {
            if (activeData.teams[i+1]) {
                activeData.matches.push(createMatchObject(roundLabel, activeData.teams[i].name, activeData.teams[i+1].name));
            }
        }
    }

    pushStateToCloud();
    alert("Official Roster with Branding Settings Broadcasted Successfully!");
    switchTab('brackets');
});

function createMatchObject(stage, home, away) {
    return {
        id: `match-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        stage: stage,
        homeTeam: home,
        awayTeam: away,
        homeScore: 0,
        awayScore: 0,
        status: 'scheduled',
        timeline: []
    };
}

// ==========================================
// 7. HELPER: LEAGUE STANDINGS CALCULATION
// ==========================================
function getGroupStandings(groupName) {
    const data = appState[appState.currentSport];
    let groupTeams = data.teams.filter(t => t.group === groupName);
    
    let standings = groupTeams.map(team => {
        let stats = { name: team.name, played: 0, win: 0, draw: 0, loss: 0, gf: 0, ga: 0, pts: 0 };
        data.matches.forEach(m => {
            if (m.stage === groupName && m.status === 'finished') {
                if (m.homeTeam === team.name) {
                    stats.played++; stats.gf += m.homeScore; stats.ga += m.awayScore;
                    if (m.homeScore > m.awayScore) { stats.win++; stats.pts += 3; }
                    else if (m.homeScore === m.awayScore) { stats.draw++; stats.pts += 1; }
                    else { stats.loss++; }
                } else if (m.awayTeam === team.name) {
                    stats.played++; stats.gf += m.awayScore; stats.ga += m.homeScore;
                    if (m.awayScore > m.homeScore) { stats.win++; stats.pts += 3; }
                    else if (m.awayScore === m.homeScore) { stats.draw++; stats.pts += 1; }
                    else { stats.loss++; }
                }
            }
        });
        return stats;
    });
    return standings.sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
}

// ==========================================
// 8. INTER-STAGE METRICS PROGRESSION LOGIC
// ==========================================
function checkAndRenderAdvanceButton(container) {
    if (appState.userRole !== 'admin') return; 
    const data = appState[appState.currentSport];
    if (data.matches.length === 0) return;

    const groupMatches = data.matches.filter(m => m.stage.startsWith('Group'));
    const allGroupFinished = groupMatches.length > 0 && groupMatches.every(m => m.status === 'finished');
    const hasKnockoutGenerated = data.matches.some(m => m.stage === 'Quarterfinals' || m.stage === 'Semifinals' || m.stage === 'Finals');

    if (allGroupFinished && !hasKnockoutGenerated) {
        const advDiv = document.createElement('div');
        advDiv.className = "p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 mt-4 text-center shadow-sm w-full col-span-full";
        advDiv.innerHTML = `
            <p class="text-xs font-bold text-amber-800">🏁 Group Stage League Matches Concluded!</p>
            <button id="btn-advance-to-knockout" class="w-full max-w-xs mx-auto bg-amber-600 hover:bg-amber-700 text-white p-2 rounded-lg text-xs font-bold shadow-sm transition-all active:scale-95 block">🚀 Advance to Elimination Stage</button>
        `;
        container.appendChild(advDiv);

        document.getElementById('btn-advance-to-knockout').addEventListener('click', () => {
            let standingsA = getGroupStandings('Group A');
            let standingsB = getGroupStandings('Group B');

            if (data.teams.length === 10) {
                data.matches.push(createMatchObject('Quarterfinals', standingsA[0].name, standingsB[3].name));
                data.matches.push(createMatchObject('Quarterfinals', standingsB[0].name, standingsA[3].name));
                data.matches.push(createMatchObject('Quarterfinals', standingsA[1].name, standingsB[2].name));
                data.matches.push(createMatchObject('Quarterfinals', standingsB[1].name, standingsA[2].name));
            } else {
                data.matches.push(createMatchObject('Semifinals', standingsA[0].name, standingsB[1].name));
                data.matches.push(createMatchObject('Semifinals', standingsB[0].name, standingsA[1].name));
            }
            pushStateToCloud();
            switchTab('brackets');
        });
        return;
    }

    const quarterMatches = data.matches.filter(m => m.stage === 'Quarterfinals');
    const allQuarterFinished = quarterMatches.length > 0 && quarterMatches.every(m => m.status === 'finished');
    const hasSemiGenerated = data.matches.some(m => m.stage === 'Semifinals');

    if (allQuarterFinished && !hasSemiGenerated) {
        const advDiv = document.createElement('div');
        advDiv.className = "p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2 mt-4 text-center w-full col-span-full";
        advDiv.innerHTML = `
            <p class="text-xs font-bold text-amber-800">🏆 Quarterfinals Concluded!</p>
            <button id="btn-advance-to-semi" class="w-full max-w-xs mx-auto bg-amber-600 text-white p-2 rounded-lg text-xs font-bold shadow transition-all active:scale-95 block">🚀 Advance to Semifinals</button>
        `;
        container.appendChild(advDiv);

        document.getElementById('btn-advance-to-semi').addEventListener('click', () => {
            let winners = quarterMatches.map(m => m.homeScore > m.awayScore ? m.homeTeam : m.awayTeam);
            data.matches.push(createMatchObject('Semifinals', winners[0], winners[1]));
            data.matches.push(createMatchObject('Semifinals', winners[2], winners[3]));
            pushStateToCloud();
            switchTab('brackets');
        });
        return;
    }

    const semiMatches = data.matches.filter(m => m.stage === 'Semifinals');
    const allSemiFinished = semiMatches.length > 0 && semiMatches.every(m => m.status === 'finished');
    const hasFinalsGenerated = data.matches.some(m => m.stage === 'Finals');

    if (allSemiFinished && !hasFinalsGenerated) {
        const finalDiv = document.createElement('div');
        finalDiv.className = "p-4 bg-rose-50 border border-rose-200 rounded-xl space-y-2 mt-4 text-center shadow-sm w-full col-span-full";
        finalDiv.innerHTML = `
            <p class="text-xs font-bold text-rose-800">🏆 Semifinals Concluded!</p>
            <button id="btn-advance-to-final" class="w-full max-w-xs mx-auto bg-rose-600 hover:bg-rose-700 text-white p-2 rounded-lg text-xs font-bold shadow transition-all active:scale-95 block">🔥 Generate Championship Final Match</button>
        `;
        container.appendChild(finalDiv);

        document.getElementById('btn-advance-to-final').addEventListener('click', () => {
            let finalists = semiMatches.map(m => m.homeScore > m.awayScore ? m.homeTeam : m.awayTeam);
            data.matches.push(createMatchObject('Finals', finalists[0], finalists[1]));
            pushStateToCloud();
            switchTab('brackets');
        });
    }
}

// ==========================================
// 9. BRACKET TREE STRUCTURE RENDER VISUAL
// ==========================================
function generateHtmlBracketTree(matchesList) {
    const qMatches = matchesList.filter(m => m.stage === 'Quarterfinals');
    const sMatches = matchesList.filter(m => m.stage === 'Semifinals');
    const fMatches = matchesList.filter(m => m.stage === 'Finals');

    let treeWrapper = document.createElement('div');
    treeWrapper.className = "flex justify-between items-stretch gap-4 overflow-x-auto py-4 no-scrollbar min-w-full";

    function createNodeHTML(m) {
        let homeMeta = getTeamMeta(m.homeTeam);
        let awayMeta = getTeamMeta(m.awayTeam);
        return `
            <div class="p-3 bg-white border border-slate-200 rounded-xl text-xs shadow-sm relative min-w-[150px] transition-all ${m.status === 'live' ? 'border-red-500 ring-2 ring-red-100 bg-red-50/20' : ''}">
                <div class="text-[8px] font-black text-slate-400 uppercase tracking-wider mb-1">${m.stage}</div>
                <div class="flex justify-between items-center py-1 border-b border-slate-100 font-semibold">
                    <span class="truncate flex items-center gap-1">
                        <span style="color: ${homeMeta.color}">${homeMeta.emoji}</span>
                        <span class="${m.status === 'finished' && m.homeScore > m.awayScore ? 'font-black text-slate-900' : 'text-slate-600'}">${m.homeTeam}</span>
                    </span>
                    <span class="font-mono bg-slate-100 px-1 rounded font-black">${m.homeScore}</span>
                </div>
                <div class="flex justify-between items-center py-1 font-semibold">
                    <span class="truncate flex items-center gap-1">
                        <span style="color: ${awayMeta.color}">${awayMeta.emoji}</span>
                        <span class="${m.status === 'finished' && m.awayScore > m.homeScore ? 'font-black text-slate-900' : 'text-slate-600'}">${m.awayTeam}</span>
                    </span>
                    <span class="font-mono bg-slate-100 px-1 rounded font-black">${m.awayScore}</span>
                </div>
            </div>
        `;
    }

    if (qMatches.length > 0) {
        let qCol = document.createElement('div');
        qCol.className = "space-y-4 flex flex-col justify-around";
        qMatches.forEach(m => qCol.innerHTML += createNodeHTML(m));
        treeWrapper.appendChild(qCol);
    }

    let sCol = document.createElement('div');
    sCol.className = "space-y-6 flex flex-col justify-around";
    if (sMatches.length > 0) {
        sMatches.forEach(m => sCol.innerHTML += createNodeHTML(m));
    } else {
        sCol.innerHTML = `<div class="p-6 border border-dashed border-slate-200 rounded-2xl text-slate-400 italic flex items-center justify-center bg-slate-50/50">Awaiting Playoffs</div>`;
    }
    treeWrapper.appendChild(sCol);

    let fCol = document.createElement('div');
    fCol.className = "flex flex-col justify-center min-w-[170px]";
    if (fMatches.length > 0) {
        fMatches.forEach(m => {
            let champ = m.homeScore > m.awayScore ? m.homeTeam : m.awayTeam;
            let champMeta = getTeamMeta(champ);
            let node = document.createElement('div');
            node.className = `p-4 bg-amber-50 border-2 border-amber-400 rounded-2xl text-xs shadow-md`;
            node.innerHTML = `
                <div class="text-[8px] font-black text-amber-700 uppercase tracking-widest mb-1.5">👑 Grand Finale</div>
                ${createNodeHTML(m)}
                ${m.status === 'finished' ? `<div style="background-color: ${champMeta.color}" class="text-[9px] text-center text-white font-black rounded-xl mt-3 py-1.5 uppercase tracking-wide">CHAMPION: ${champMeta.emoji} ${champ}</div>` : ''}
            `;
            fCol.appendChild(node);
        });
    } else {
        fCol.innerHTML = `<div class="p-6 border border-dashed border-slate-200 bg-slate-50/40 rounded-2xl text-center text-slate-400 font-bold uppercase tracking-wider flex items-center justify-center h-32">Grand Finale</div>`;
    }
    treeWrapper.appendChild(fCol);

    return treeWrapper;
}

// ==========================================
// 10. PUBLIC DATA FEED RENDERING CHANNELS
// ==========================================
function renderTournamentView() {
    const data = appState[appState.currentSport];
    bracketRenderZone.innerHTML = "";
    matchesRenderZone.innerHTML = "";
    
    if (data.matches.length === 0) {
        bracketRenderZone.innerHTML = `<p class="text-xs text-center text-slate-400 py-12 font-medium">No active tournament records broadcasted. Proceed to setup configuration.</p>`;
        matchesRenderZone.innerHTML = `<p class="text-xs text-center text-slate-400 py-6 font-medium">Console stands offline.</p>`;
        return;
    }

    bracketHeaderTitle.innerText = data.type === 'group' ? "League Standings Dashboard View" : "Elimination Tree Bracket Arena";
    
    if (data.type === 'group') {
        let tableSplitGrid = document.createElement('div');
        tableSplitGrid.className = "grid grid-cols-1 md:grid-cols-2 gap-4";

        const groups = ['Group A', 'Group B'];
        groups.forEach(groupName => {
            let tableData = getGroupStandings(groupName);
            let groupWrapper = document.createElement('div');
            groupWrapper.className = "overflow-hidden rounded-xl border border-slate-200 shadow-sm bg-white";
            let badgeColor = groupName === 'Group A' ? 'bg-emerald-800' : 'bg-blue-800';
            
            let rowsHTML = tableData.map((t, idx) => {
                let meta = getTeamMeta(t.name);
                return `
                    <tr class="text-center border-b border-slate-100 last:border-none hover:bg-slate-50 text-[11px] font-medium text-slate-600">
                        <td class="px-3 py-2 text-left font-bold text-slate-800 flex items-center gap-1.5">
                            <span>${idx + 1}.</span>
                            <span style="color: ${meta.color}">${meta.emoji}</span>
                            <span class="truncate max-w-[120px]">${t.name}</span>
                        </td>
                        <td class="py-2">${t.played}</td>
                        <td class="py-2 text-green-600 font-bold">${t.win}</td>
                        <td class="py-2 text-slate-400">${t.draw}</td>
                        <td class="py-2 text-rose-600">${t.loss}</td>
                        <td class="py-2 font-mono text-slate-400 text-[10px]">${t.gf}-${t.ga}</td>
                        <td class="py-2 font-black text-westonGreen text-xs bg-slate-50/60">${t.pts}</td>
                    </tr>
                `;
            }).join('');
            
            groupWrapper.innerHTML = `
                <div class="${badgeColor} text-white px-3 py-2.5 text-xs font-bold uppercase tracking-wider">${groupName}</div>
                <table class="w-full table-auto">
                    <thead>
                        <tr class="bg-slate-50/80 text-slate-400 font-bold text-[9px] uppercase border-b text-center tracking-wider">
                            <th class="px-3 py-2 text-left w-1/3">Club School</th><th>P</th><th class="text-green-700">W</th><th>D</th><th class="text-rose-700">L</th><th>Goals</th><th class="text-westonGreen bg-slate-100/40">PTS</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHTML}</tbody>
                </table>
            `;
            tableSplitGrid.appendChild(groupWrapper);
        });
        bracketRenderZone.appendChild(tableSplitGrid);

        let koWrapper = document.createElement('div');
        koWrapper.className = "mt-6 pt-4 border-t border-slate-200 space-y-2";
        koWrapper.innerHTML = `<div class="px-1 text-xs font-black text-slate-700 uppercase tracking-wider">Playoffs Knockout Elimination Stage</div>`;
        
        let treeGraph = generateHtmlBracketTree(data.matches);
        koWrapper.appendChild(treeGraph);
        bracketRenderZone.appendChild(koWrapper);

    } else {
        let treeGraph = generateHtmlBracketTree(data.matches);
        bracketRenderZone.appendChild(treeGraph);
    }

    data.matches.forEach(m => {
        let mCard = document.createElement('div');
        let homeMeta = getTeamMeta(m.homeTeam);
        let awayMeta = getTeamMeta(m.awayTeam);
        let statusBadgeClass = "bg-slate-100 text-slate-500 border border-slate-200";
        let cardContainerClass = "bg-white border border-slate-200";
        
        if (m.status === 'live') {
            statusBadgeClass = "bg-red-500 text-white font-black animate-pulse shadow-sm";
            cardContainerClass = "bg-white border-2 border-red-500 shadow-md ring-4 ring-red-50";
        } else if (m.status === 'finished') {
            statusBadgeClass = "bg-slate-800 text-slate-200 font-bold border-none";
            cardContainerClass = "bg-slate-100/70 border border-slate-200 opacity-80 shadow-none";
        }

        mCard.className = `${cardContainerClass} rounded-2xl overflow-hidden shadow-sm transition-all`;
        
        let timelineHTML = m.timeline.map(e => `
            <div class="flex justify-between text-slate-700 py-0.5 text-[11px] font-medium">
                <span>${e.icon} <strong>${e.player}</strong> <span class="text-[9px] text-slate-400">(${e.team})</span></span>
                <span class="text-slate-400 font-mono">${data.type === 'hockey' ? 'Qtr' : 'Min'} ${e.minute}</span>
            </div>
        `).join('');
        
        mCard.innerHTML = `
            <div class="bg-slate-50/80 px-4 py-2 border-b border-slate-100 text-[10px] flex justify-between items-center font-bold">
                <span class="text-slate-400 uppercase tracking-wider">${m.stage} Matrix</span>
                <span class="px-2 py-0.5 rounded-md text-[9px] uppercase tracking-widest ${statusBadgeClass}">${m.status}</span>
            </div>
            <div class="p-5 flex justify-between items-center text-center font-bold gap-2">
                <div class="w-2/5 text-xs text-slate-800 font-black flex flex-col items-center gap-1">
                    <div style="background-color: ${homeMeta.color}" class="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-inner text-base select-none">${homeMeta.emoji}</div>
                    <span class="truncate max-w-full">${m.homeTeam}</span>
                </div>
                <div class="w-1/5 text-xl font-black text-slate-950 bg-slate-100 px-2.5 py-1 rounded-xl font-mono tracking-tight">${m.homeScore} : ${m.awayScore}</div>
                <div class="w-2/5 text-xs text-slate-800 font-black flex flex-col items-center gap-1">
                    <div style="background-color: ${awayMeta.color}" class="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-inner text-base select-none">${awayMeta.emoji}</div>
                    <span class="truncate max-w-full">${m.awayTeam}</span>
                </div>
            </div>
            <div class="bg-slate-50/30 px-4 py-2.5 border-t border-slate-100/60 text-xs space-y-1">
                ${timelineHTML || '<p class="text-[10px] text-slate-400 italic font-medium">No match timeline logs recorded.</p>'}
            </div>
        `;
        matchesRenderZone.appendChild(mCard);
    });
}

function renderStatsView() {
    const data = appState[appState.currentSport];
    statsRenderZone.innerHTML = "";
    let allPlayers = [];
    data.teams.forEach(t => t.players.forEach(p => allPlayers.push({ name: p.name, school: t.name, goals: p.goals, assists: p.assists })));
    
    let scorers = [...allPlayers].sort((a,b) => b.goals - a.goals).filter(p => p.goals > 0).slice(0,5);
    let assists = [...allPlayers].sort((a,b) => b.assists - a.assists).filter(p => p.assists > 0).slice(0,5);
    
    let sRows = scorers.map((p, i) => {
        let meta = getTeamMeta(p.school);
        return `<div class="flex justify-between text-xs py-2 border-b border-slate-100 last:border-none font-medium"><div>${i+1}. <strong>${p.name}</strong> <span style="color: ${meta.color}" class="text-[10px] font-bold">(${meta.emoji} ${p.school})</span></div><span class="font-black text-westonGreen">${p.goals} GOL</span></div>`;
    }).join('');
    
    let aRows = assists.map((p, i) => {
        let meta = getTeamMeta(p.school);
        return `<div class="flex justify-between text-xs py-2 border-b border-slate-100 last:border-none font-medium"><div>${i+1}. <strong>${p.name}</strong> <span style="color: ${meta.color}" class="text-[10px] font-bold">(${meta.emoji} ${p.school})</span></div><span class="font-black text-sky-600">${p.assists} ASIS</span></div>`;
    }).join('');

    statsRenderZone.innerHTML = `
        <div class="bg-white rounded-2xl shadow-sm border p-4"><h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">🔥 Golden Boot Top Scorers</h3>${sRows || '<p class="text-xs text-slate-400 italic">No goals registered yet.</p>'}</div>
        <div class="bg-white rounded-2xl shadow-sm border p-4"><h3 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">👟 Playmaker Top Assists</h3>${aRows || '<p class="text-xs text-slate-400 italic">No assists registered yet.</p>'}</div>
    `;
}

function renderAdminView() {
    if (appState.userRole !== 'admin') return; 
    const data = appState[appState.currentSport];
    adminMatchSelectList.innerHTML = "";
    if (data.matches.length === 0) {
        adminMatchSelectList.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-6 font-medium w-full col-span-full">Please initialize tournament fixtures configuration.</p>`;
        return;
    }
    
    data.matches.forEach(m => {
        let homeMeta = getTeamMeta(m.homeTeam);
        let awayMeta = getTeamMeta(m.awayTeam);
        let row = document.createElement('button');
        let rowStyle = "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700";
        let statusBadge = `<span class="bg-slate-200 text-slate-600 px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider">${m.status}</span>`;
        let actionBtn = `<span class="bg-westonGreen text-white px-2 py-1 rounded text-[9px] font-bold">MANAGE ➔</span>`;
        
        if (m.status === 'live') {
            rowStyle = "bg-red-50 border-red-300 hover:bg-red-100 text-red-900 ring-2 ring-red-100";
            statusBadge = `<span class="bg-red-500 text-white px-2 py-0.5 rounded font-black text-[9px] uppercase tracking-wider animate-pulse">LIVE</span>`;
        } else if (m.status === 'finished') {
            rowStyle = "bg-slate-200/60 border-slate-200 text-slate-400 line-through cursor-not-allowed shadow-none";
            statusBadge = `<span class="bg-slate-700 text-slate-200 px-2 py-0.5 rounded font-bold text-[9px] uppercase tracking-wider">LOCKED</span>`;
            actionBtn = `<span class="text-[9px] text-slate-400 font-bold italic">Closed</span>`;
        }

        row.className = `w-full text-left border rounded-xl p-3 text-xs flex justify-between items-center transition-all shadow-sm font-semibold ${rowStyle}`;
        row.innerHTML = `
            <div class="max-w-[70%]">
                <strong class="block truncate flex items-center gap-1">
                    <span>${homeMeta.emoji}</span> vs <span>${awayMeta.emoji}</span>
                    <span>${m.homeTeam} vs ${m.awayTeam}</span>
                </strong>
                <p class="text-[9px] text-slate-400 font-bold mt-0.5 uppercase tracking-wide">${m.stage} • Score: ${m.homeScore}-${m.awayScore}</p>
            </div>
            <div class="flex items-center space-x-2 shrink-0">
                ${statusBadge}
                ${actionBtn}
            </div>
        `;
        
        if (m.status !== 'finished') {
            row.addEventListener('click', () => openAdminCockpit(m.id));
        }
        adminMatchSelectList.appendChild(row);
    });

    checkAndRenderAdvanceButton(adminMatchSelectList);
}

// ==========================================
// 12. CONSOLE OPERATIONAL LIVE DISPATCH
// ==========================================
function updateCockpitPlayerDropdown() {
    if (!appState.selectedMatchId) return;
    const data = appState[appState.currentSport];
    const match = data.matches.find(m => m.id === appState.selectedMatchId);
    const side = cockpitSideSelect.value;
    const targetTeamName = side === 'home' ? match.homeTeam : match.awayTeam;
    const team = data.teams.find(t => t.name === targetTeamName);
    
    cockpitPlayerSelect.innerHTML = "";
    if (team && team.players) {
        team.players.forEach(p => {
            let opt = document.createElement('option'); opt.value = p.name; opt.innerText = p.name;
            cockpitPlayerSelect.appendChild(opt);
        });
    }
}
cockpitSideSelect.addEventListener('change', updateCockpitPlayerDropdown);

function openAdminCockpit(matchId) {
    if (appState.userRole !== 'admin') return; 
    appState.selectedMatchId = matchId;
    const data = appState[appState.currentSport];
    const match = data.matches.find(m => m.id === matchId);
    cockpitMatchTitle.innerText = `${match.homeTeam} vs ${match.awayTeam}`;
    if (match.status === 'scheduled') match.status = 'live';
    
    adminSubPageManage.classList.add('hidden');
    updateCockpitPlayerDropdown();
    adminLiveCockpit.classList.remove('hidden');
    pushStateToCloud();
}

// Close operations
function closeAdminCockpit() {
    adminLiveCockpit.classList.add('hidden');
    appState.selectedMatchId = null;
    adminSubPageManage.classList.remove('hidden');
    renderAdminView();
}
btnCloseCockpit.addEventListener('click', closeAdminCockpit);

function logEvent(type, icon) {
    if (appState.userRole !== 'admin' || !appState.selectedMatchId) return;
    const data = appState[appState.currentSport];
    const match = data.matches.find(m => m.id === appState.selectedMatchId);
    const side = cockpitSideSelect.value;
    const player = cockpitPlayerSelect.value;
    const min = cockpitMinuteInput.value;
    const teamName = side === 'home' ? match.homeTeam : match.awayTeam;
    
    match.timeline.push({ type, icon, player, side, minute: min, team: teamName });
    if (type === 'goal') { if (side === 'home') match.homeScore++; else match.awayScore++; }
    
    const team = data.teams.find(t => t.name === teamName);
    if (team) {
        const pObj = team.players.find(p => p.name === player);
        if (pObj) {
            if (type === 'goal') pObj.goals++;
            if (type === 'assist') pObj.assists++;
            if (type === 'yellow') pObj.yellow++;
            if (type === 'red') pObj.red++;
        }
    }
    pushStateToCloud();
    alert(`Action log state [ ${type.toUpperCase()} ] saved onto profile successfully!`);
}

btnActGoal.addEventListener('click', () => logEvent('goal', '⚽'));
btnActAssist.addEventListener('click', () => logEvent('assist', '🎯'));
btnActYellow.addEventListener('click', () => logEvent('yellow', '🟨'));
btnActRed.addEventListener('click', () => logEvent('red', '🟥'));

btnActFinish.addEventListener('click', () => {
    if (appState.userRole !== 'admin' || !appState.selectedMatchId) return;
    const data = appState[appState.currentSport];
    data.matches.find(m => m.id === appState.selectedMatchId).status = 'finished';
    pushStateToCloud();
    alert("Match concluded and scores absolute.");
    closeAdminCockpit();
});

// Startup engine initialization
generateTeacherForms();
updateAuthUI();
switchTab('brackets');
listenToCloudStreams();