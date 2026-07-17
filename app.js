// ==========================================
// 0. FIREBASE CONFIGURATION INITIALIZATION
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
let previousMatchStates = {}; // Local memory buffer to catch data alterations on events stream

try {
    if (typeof firebase !== 'undefined') {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        isFirebaseOnline = true;
        console.log("☁️ Data Telemetry Pipeline Linked.");
    }
} catch (e) {
    console.error("❌ Cloud Link Aborted: ", e);
}

// ==========================================
// 1. RUNTIME STATE CONFIG SYSTEM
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
    players: ["Mohd Efey", "Amin", "Khairul Anwar", "Siti Nabila", "Ronaldo Weston", "Messi Sabah", "Fakhrul", "Zul", "Akmal", "Syafiq", "Hafiz", "Firdaus", "Amirul", "Aiman"]
};

// ==========================================
// 2. ELEMENT TARGET ARCHITECTURE REFS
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
const cockpitFeedbackLog = document.getElementById('cockpit-feedback-log');

const btnActGoal = document.getElementById('btn-act-goal');
const btnActAssist = document.getElementById('btn-act-assist');
const btnActYellow = document.getElementById('btn-act-yellow');
const btnActRed = document.getElementById('btn-act-red');
const btnActFinish = document.getElementById('btn-act-finish');

// ==========================================
// 3. TELEMETRY NOTIFICATION DYNAMICS BANNERS
// ==========================================
function triggerDynamicIslandNotification(message, isAlertMode = false) {
    const island = document.getElementById('live-alert-island');
    const badge = document.getElementById('live-alert-badge');
    const text = document.getElementById('live-alert-text');
    
    if (!island || !text || !badge) return;

    text.innerText = message;
    if (isAlertMode) {
        badge.innerText = "Incident";
        badge.className = "bg-red-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full tracking-wider uppercase";
    } else {
        badge.innerText = "Live Score";
        badge.className = "bg-iosSystemBlue text-white text-[9px] font-bold px-2 py-0.5 rounded-full tracking-wider uppercase";
    }

    // Fire entry animation parameters transformation
    island.classList.remove('scale-75', 'opacity-0', 'pointer-events-none');
    island.classList.add('scale-100', 'opacity-100');

    // Display timeout lifecycle management closure
    setTimeout(() => {
        island.classList.remove('scale-100', 'opacity-100');
        island.classList.add('scale-75', 'opacity-0', 'pointer-events-none');
    }, 2500);
}

function displayConsoleConfirmation(msg) {
    if (!cockpitFeedbackLog) return;
    cockpitFeedbackLog.innerText = msg;
    cockpitFeedbackLog.classList.remove('hidden');
    setTimeout(() => {
        cockpitFeedbackLog.classList.add('hidden');
    }, 1500);
}

// ==========================================
// 3B. DATABASE TRANSMISSION SYNC PIPELINES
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
    .catch(error => console.error("❌ Data Engine State Error: ", error));
}

function listenToCloudStreams() {
    if (!isFirebaseOnline || !db) return;
    const sports = ['football', 'hockey'];
    
    sports.forEach(sport => {
        db.collection("sports").doc(sport).onSnapshot(doc => {
            if (doc.exists) {
                const cloudData = doc.data();
                if (cloudData && Array.isArray(cloudData.teams) && cloudData.teams.length > 0) {
                    
                    // EVALUATE INCOMING ARRAY DATA MATRIX CHANGES AGAINST HISTORY MEMORY STREAM TO DISPATCH GRAPHIC BANNER
                    if (Array.isArray(cloudData.matches)) {
                        cloudData.matches.forEach(newMatch => {
                            const cachedMatch = previousMatchStates[newMatch.id];
                            if (cachedMatch) {
                                if (newMatch.homeScore > cachedMatch.homeScore) {
                                    triggerDynamicIslandNotification(`⚽ GOAL! ${newMatch.homeTeam} scored! (${newMatch.homeScore} - ${newMatch.awayScore})`);
                                } else if (newMatch.awayScore > cachedMatch.awayScore) {
                                    triggerDynamicIslandNotification(`⚽ GOAL! ${newMatch.awayTeam} scored! (${newMatch.homeScore} - ${newMatch.awayScore})`);
                                } else if (newMatch.timeline.length > cachedMatch.timeline.length) {
                                    const latestEvent = newMatch.timeline[newMatch.timeline.length - 1];
                                    if (latestEvent && latestEvent.type !== 'goal') {
                                        triggerDynamicIslandNotification(`⚠️ ${latestEvent.type.toUpperCase()}: ${latestEvent.player} (${latestEvent.minute}')`, true);
                                    }
                                }
                            }
                            // Re-index buffer
                            previousMatchStates[newMatch.id] = JSON.parse(JSON.stringify(newMatch));
                        });
                    }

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
        });
    });
}

// ==========================================
// 4. IPHONE DYNAMIC ISLAND TASKBAR LAYOUT ROUTER
// ==========================================
function switchTab(targetTab) {
    appState.activeTab = targetTab;
    tabBrackets.classList.add('hidden');
    tabStats.classList.add('hidden');
    tabAdmin.classList.add('hidden');
    
    // Style floating island navigation tabs tokens active states dynamically
    navBtnBrackets.className = "flex flex-col items-center flex-1 py-1 text-iosMuted hover:text-slate-300 transition-all duration-300";
    navBtnStats.className = "flex flex-col items-center flex-1 py-1 text-iosMuted hover:text-slate-300 transition-all duration-300";
    navBtnAdmin.className = "flex flex-col items-center flex-1 py-1 text-iosMuted hover:text-slate-300 transition-all duration-300";
    
    if (targetTab === 'brackets') {
        tabBrackets.classList.remove('hidden');
        navBtnBrackets.className = "flex flex-col items-center flex-1 py-1 text-iosSystemBlue font-bold scale-105 transition-all duration-300";
        renderTournamentView();
    } else if (targetTab === 'stats') {
        tabStats.classList.remove('hidden');
        navBtnStats.className = "flex flex-col items-center flex-1 py-1 text-iosSystemBlue font-bold scale-105 transition-all duration-300";
        renderStatsView();
    } else if (targetTab === 'admin') {
        tabAdmin.classList.remove('hidden');
        navBtnAdmin.className = "flex flex-col items-center flex-1 py-1 text-iosSystemBlue font-bold scale-105 transition-all duration-300";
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
    
    adminSubBtnSetup.className = "w-1/2 py-2 rounded-md text-iosSecondary hover:text-iosLabel transition-all";
    adminSubBtnManage.className = "w-1/2 py-2 rounded-md text-iosSecondary hover:text-iosLabel transition-all";
    
    if (targetSubPage === 'setup') {
        adminSubPageSetup.classList.remove('hidden');
        adminSubBtnSetup.className = "w-1/2 py-2 rounded-md bg-white text-iosLabel shadow-sm font-semibold";
    } else if (targetSubPage === 'manage') {
        adminSubPageManage.classList.remove('hidden');
        adminSubBtnManage.className = "w-1/2 py-2 rounded-md bg-white text-iosLabel shadow-sm font-semibold";
        renderAdminView();
    }
}

function switchSport(sport) {
    appState.currentSport = sport;
    adminLiveCockpit.classList.add('hidden');
    appState.selectedMatchId = null;

    if (sport === 'football') {
        sportBtnFootball.className = "px-3 py-1.5 bg-white text-iosLabel rounded-md shadow-sm transition-all font-semibold";
        sportBtnHockey.className = "px-3 py-1.5 text-iosSecondary hover:text-iosLabel transition-all";
    } else {
        sportBtnHockey.className = "px-3 py-1.5 bg-white text-iosLabel rounded-md shadow-sm transition-all font-semibold";
        sportBtnFootball.className = "px-3 py-1.5 text-iosSecondary hover:text-iosLabel transition-all";
    }
    switchTab(appState.activeTab);
}

function updateAuthUI() {
    if (appState.userRole === 'admin') {
        authBtnHeaderDesktop.innerText = "Log Out";
        adminGateLockoutView.classList.add('hidden');
        adminAuthenticatedWorkspace.classList.remove('hidden');
    } else {
        authBtnHeaderDesktop.innerText = "Staff Login";
        adminAuthenticatedWorkspace.classList.add('hidden');
        adminGateLockoutView.classList.remove('hidden');
    }
}

function handleLoginAttempt() {
    if (appState.userRole === 'admin') {
        appState.userRole = 'viewer';
        updateAuthUI();
        switchTab('brackets');
    } else {
        let passcode = prompt("Enter secure SMK Weston staff access token:");
        if (passcode === 'weston2026') { 
            appState.userRole = 'admin';
            updateAuthUI();
            switchTab('admin');
        } else if (passcode !== null) {
            alert("Invalid staff credential mapping token.");
        }
    }
}

navBtnBrackets.addEventListener('click', () => switchTab('brackets'));
navBtnStats.addEventListener('click', () => switchTab('stats'));
navBtnAdmin.addEventListener('click', () => switchTab('admin'));
sportBtnFootball.addEventListener('click', () => switchSport('football'));
sportBtnHockey.addEventListener('click', () => switchSport('hockey'));
authBtnHeaderDesktop.addEventListener('click', handleLoginAttempt);
btnTriggerGateLogin.addEventListener('click', handleLoginAttempt);
adminSubBtnSetup.addEventListener('click', () => switchAdminSubPage('setup'));
adminSubBtnManage.addEventListener('click', () => switchAdminSubPage('manage'));

// ==========================================
// 5. REGISTRATION SUB-MODULE INTERFACES
// ==========================================
function generateTeacherForms() {
    const count = parseInt(setupTeamCount.value);
    dynamicTeamFormsContainer.innerHTML = "";

    for (let i = 0; i < count; i++) {
        const teamBlock = document.createElement('div');
        teamBlock.className = "p-4 bg-white/50 rounded-2xl border border-white space-y-3 team-input-node shadow-sm";
        
        let playerInputsHTML = "";
        for (let j = 1; j <= 14; j++) {
            let defaultPlayerValue = defaultMocks.players[j-1] ? `${defaultMocks.players[j-1]} (${i+1})` : "";
            playerInputsHTML += `
                <div>
                    <label class="text-[8px] text-iosMuted block font-bold uppercase tracking-wider">Slot ${j}</label>
                    <input type="text" value="${defaultPlayerValue}" class="player-name-slot w-full bg-white border border-black/5 p-1 rounded-md text-xs font-medium focus:outline-none text-iosLabel">
                </div>
            `;
        }

        let mockSchoolName = defaultMocks.schools[i] || `Competitor ${i+1}`;

        teamBlock.innerHTML = `
            <div>
                <label class="block text-[8px] font-mono text-iosMuted uppercase tracking-widest mb-1">Competitor School Target #${i+1}</label>
                <input type="text" value="${mockSchoolName}" class="team-title-field w-full bg-white border border-black/10 p-2 rounded-lg text-xs font-bold text-iosLabel focus:outline-none">
            </div>
            <div>
                <label class="block text-[8px] font-mono text-iosMuted uppercase tracking-widest mb-1">Athlete Rosters Slots</label>
                <div class="grid grid-cols-2 gap-2 bg-black/5 p-2 rounded-lg max-h-32 overflow-y-auto no-scrollbar">${playerInputsHTML}</div>
            </div>
        `;
        dynamicTeamFormsContainer.appendChild(teamBlock);
    }
}
setupTeamCount.addEventListener('change', generateTeacherForms);

// ==========================================
// 6. BRACKET LOGIC CALCULATOR MATRIX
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
        const playerInputs = form.querySelectorAll('.player-name-slot');
        
        if (!teamName) {
            alert(`Validation check blocked entry frame index #${index+1}.`);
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
    alert("Official tournament brackets structure generated successfully.");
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
// 7. ARRAYS STANDINGS LEADERBOARD ENGINE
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
// 8. TRANSITIONAL TREE COMPILERS CHECKS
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
        advDiv.className = "py-4 text-center col-span-full mt-4";
        advDiv.innerHTML = `
            <button id="btn-advance-to-knockout" class="w-full bg-iosLabel text-white p-2.5 rounded-xl text-[10px] font-semibold uppercase tracking-wide transition-all shadow-md">Compile Playoff Array Trees</button>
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
        advDiv.className = "py-4 text-center col-span-full mt-4";
        advDiv.innerHTML = `
            <button id="btn-advance-to-semi" class="w-full bg-iosLabel text-white p-2.5 rounded-xl text-[10px] font-semibold uppercase tracking-wide shadow-md block">Advance Semifinals</button>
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
        finalDiv.className = "py-4 text-center col-span-full mt-4";
        finalDiv.innerHTML = `
            <button id="btn-advance-to-final" class="w-full bg-iosLabel text-white p-2.5 rounded-xl text-[10px] font-semibold uppercase tracking-wide shadow-md block">Deploy Championship Final Document</button>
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
// 9. DYNAMIC PLAYOFF ARRAYS TREE VISUALIZER
// ==========================================
function generateHtmlBracketTree(matchesList) {
    const qMatches = matchesList.filter(m => m.stage === 'Quarterfinals');
    const sMatches = matchesList.filter(m => m.stage === 'Semifinals');
    const fMatches = matchesList.filter(m => m.stage === 'Finals');

    let treeWrapper = document.createElement('div');
    treeWrapper.className = "flex justify-between items-stretch gap-6 overflow-x-auto py-3 no-scrollbar min-w-full";

    function createNodeHTML(m) {
        return `
            <div class="py-3 border-b border-black/5 text-xs min-w-[140px]">
                <div class="text-[7px] font-mono text-iosMuted uppercase tracking-widest mb-1">${m.stage}</div>
                <div class="flex justify-between items-center py-0.5 font-medium">
                    <span class="truncate ${m.status === 'finished' && m.homeScore > m.awayScore ? 'text-iosLabel font-bold' : 'text-iosSecondary'}">${m.homeTeam}</span>
                    <span class="font-mono text-xs font-bold ${m.status === 'finished' && m.homeScore > m.awayScore ? 'text-iosLabel' : 'text-iosMuted'}">${m.homeScore}</span>
                </div>
                <div class="flex justify-between items-center py-0.5 font-medium">
                    <span class="truncate ${m.status === 'finished' && m.awayScore > m.homeScore ? 'text-iosLabel font-bold' : 'text-iosSecondary'}">${m.awayTeam}</span>
                    <span class="font-mono text-xs font-bold ${m.status === 'finished' && m.awayScore > m.homeScore ? 'text-iosLabel' : 'text-iosMuted'}">${m.awayScore}</span>
                </div>
            </div>
        `;
    }

    if (qMatches.length > 0) {
        let qCol = document.createElement('div');
        qCol.className = "space-y-4 flex flex-col justify-around pr-4 border-r border-black/5";
        qMatches.forEach(m => qCol.innerHTML += createNodeHTML(m));
        treeWrapper.appendChild(qCol);
    }

    let sCol = document.createElement('div');
    sCol.className = "space-y-6 flex flex-col justify-around pr-4 border-r border-black/5";
    if (sMatches.length > 0) {
        sMatches.forEach(m => sCol.innerHTML += createNodeHTML(m));
    } else {
        sCol.innerHTML = `<div class="p-2 text-iosMuted text-[8px] font-mono uppercase tracking-widest text-center">Semi Final</div>`;
    }
    treeWrapper.appendChild(sCol);

    let fCol = document.createElement('div');
    fCol.className = "flex flex-col justify-center min-w-[160px]";
    if (fMatches.length > 0) {
        fMatches.forEach(m => {
            let champ = m.homeScore > m.awayScore ? m.homeTeam : m.awayTeam;
            let node = document.createElement('div');
            node.className = `p-3 bg-white/60 border border-white shadow-xl rounded-xl backdrop-blur-md`;
            node.innerHTML = `
                <div class="text-[7px] font-mono text-iosMuted uppercase tracking-widest mb-1">Championship Final</div>
                ${createNodeHTML(m)}
                ${m.status === 'finished' ? `<div class="text-[8px] text-center border border-black/5 text-iosLabel font-semibold rounded-md mt-2 py-1 uppercase tracking-widest bg-black/5">WINNER: ${champ}</div>` : ''}
            `;
            fCol.appendChild(node);
        });
    } else {
        fCol.innerHTML = `<div class="text-iosMuted text-[8px] font-mono uppercase tracking-widest text-center">Finals Round</div>`;
    }
    treeWrapper.appendChild(fCol);

    return treeWrapper;
}

// ==========================================
// 10. DISPLAY MANAGEMENT ENGINE LAYOUT PANELS
// ==========================================
function renderTournamentView() {
    const data = appState[appState.currentSport];
    bracketRenderZone.innerHTML = "";
    matchesRenderZone.innerHTML = "";
    
    if (data.matches.length === 0) {
        bracketRenderZone.innerHTML = `<p class="text-xs text-center text-iosMuted py-16 font-medium italic border border-dashed border-black/10 rounded-xl bg-white/20">Operational pipeline stream parameters are uninitialized.</p>`;
        matchesRenderZone.innerHTML = `<p class="text-[9px] font-mono text-iosMuted text-center py-4 tracking-widest">OFFLINE</p>`;
        return;
    }

    bracketHeaderTitle.innerText = data.type === 'group' ? "Tournament Structure Dashboard" : "PLAYOFF ELIMINATION DIAGRAMS";
    
    if (data.type === 'group') {
        let tableSplitGrid = document.createElement('div');
        tableSplitGrid.className = "grid grid-cols-1 md:grid-cols-2 gap-8";

        const groups = ['Group A', 'Group B'];
        groups.forEach(groupName => {
            let tableData = getGroupStandings(groupName);
            let groupWrapper = document.createElement('div');
            let pastelClass = groupName === 'Group A' ? 'bg-[#E3F2FD] text-[#0D47A1]' : 'bg-[#E8F5E9] text-[#1B5E20]';
            groupWrapper.className = "overflow-hidden rounded-2xl border border-white bg-white/50 shadow-sm backdrop-blur-md";
            
            let rowsHTML = tableData.map((t, idx) => `
                <tr class="text-center border-b border-black/5 hover:bg-black/[0.02] text-xs text-iosSecondary transition-colors font-medium">
                    <td class="px-3 py-2.5 text-left text-iosLabel flex items-center gap-2">
                        <span class="text-iosMuted text-[9px] font-mono">${idx + 1}</span>
                        <span class="truncate max-w-[130px]">${t.name}</span>
                    </td>
                    <td class="py-2.5 text-iosMuted font-mono">${t.played}</td>
                    <td class="py-2.5 text-iosLabel font-bold font-mono">${t.win}</td>
                    <td class="py-2.5 text-iosMuted font-mono">${t.draw}</td>
                    <td class="py-2.5 text-iosMuted font-mono">${t.loss}</td>
                    <td class="py-2.5 font-mono text-iosMuted text-[9px]">${t.gf}-${t.ga}</td>
                    <td class="py-2.5 font-bold text-iosLabel bg-black/5 font-mono">${t.pts}</td>
                </tr>
            `).join('');
            
            groupWrapper.innerHTML = `
                <div class="${pastelClass} px-4 py-2 text-[10px] font-bold tracking-wider uppercase border-b border-white/20">${groupName}</div>
                <table class="w-full table-auto">
                    <thead>
                        <tr class="bg-black/[0.03] text-iosMuted font-bold text-[8px] font-mono uppercase border-b border-black/5 text-center tracking-wider">
                            <th class="px-4 py-2 text-left w-2/5">School Node</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th class="bg-black/5">PTS</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHTML}</tbody>
                </table>
            `;
            tableSplitGrid.appendChild(groupWrapper);
        });
        bracketRenderZone.appendChild(tableSplitGrid);

        let koWrapper = document.createElement('div');
        koWrapper.className = "mt-8 pt-4 border-t border-black/5 space-y-2";
        koWrapper.innerHTML = `<div class="px-1 text-[9px] font-mono text-iosMuted tracking-widest uppercase">PLAYOFF HIERARCHY SEGMENTS</div>`;
        
        let treeGraph = generateHtmlBracketTree(data.matches);
        koWrapper.appendChild(treeGraph);
        bracketRenderZone.appendChild(koWrapper);

    } else {
        let treeGraph = generateHtmlBracketTree(data.matches);
        bracketRenderZone.appendChild(treeGraph);
    }

    // THE HORIZONTAL CONSTRAINED BEDROCK LOGIC: GUARANTEES COMPETITORS ALWAYS STAY ON ONE SINGLE LINE AXIS WRAPPING GATES
    data.matches.forEach(m => {
        let mCard = document.createElement('div');
        let statusBadge = "border-black/5 text-iosMuted bg-black/[0.03]";
        let cardStyle = "border-white bg-white/60 backdrop-blur-xl shadow-sm";
        
        if (m.status === 'live') {
            statusBadge = "border-red-200 text-red-600 bg-red-50 font-bold animate-pulse";
            cardStyle = "border-red-200 bg-white/90 shadow-md";
        } else if (m.status === 'finished') {
            statusBadge = "border-black/5 text-iosMuted bg-black/5";
            cardStyle = "border-black/5 bg-white/30 opacity-65 shadow-none";
        }

        mCard.className = `p-4 rounded-2xl border ${cardStyle} transition-all duration-300 flex flex-col space-y-3`;
        
        let timelineHTML = m.timeline.map(e => `
            <span class="text-[9px] font-medium text-iosSecondary bg-black/5 border border-black/[0.02] px-2 py-0.5 rounded-md tracking-tight">
                ${e.player} (${e.minute}') ${e.icon}
            </span>
        `).join(' ');

        mCard.innerHTML = `
            <div class="flex justify-between items-center w-full border-b border-black/[0.03] pb-1.5 text-[8px] font-mono tracking-wider uppercase">
                <span class="text-iosMuted">${m.stage} PROCESS</span>
                <span class="px-1.5 py-0.5 border rounded-md text-[7px] tracking-widest ${statusBadge}">${m.status}</span>
            </div>
            
            <!-- ABSOLUTE HORIZONTAL AXIS RIGID INLINE BLOCK ENGINE -->
            <div class="flex flex-row items-center justify-between w-full text-xs font-semibold gap-1 text-iosLabel select-text">
                <div class="flex-1 text-right truncate min-w-0 pr-1.5">
                    <span class="${m.status==='finished' && m.homeScore>m.awayScore ? 'text-iosLabel font-bold':'text-iosSecondary'}">${m.homeTeam}</span>
                </div>
                
                <div class="shrink-0 font-mono text-xs font-bold bg-black/5 border border-black/5 px-3 py-0.5 rounded-full text-iosLabel text-center whitespace-nowrap min-w-[56px] tracking-tight mx-1">
                    ${m.homeScore} : ${m.awayScore}
                </div>
                
                <div class="flex-1 text-left truncate min-w-0 pl-1.5">
                    <span class="${m.status==='finished' && m.awayScore>m.homeScore ? 'text-iosLabel font-bold':'text-iosSecondary'}">${m.awayTeam}</span>
                </div>
            </div>
            
            <div class="flex flex-wrap gap-1 w-full pt-1">
                ${timelineHTML || '<span class="text-[7px] font-mono text-black/10 uppercase tracking-widest pl-0.5">No timeline logs</span>'}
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
    
    let sRows = scorers.map((p, i) => `<div class="flex justify-between items-center text-xs py-2.5 border-b border-black/5 last:border-none font-medium"><div>${i+1}. <strong class="text-iosLabel">${p.name}</strong> <span class="text-[8px] font-mono text-iosMuted uppercase tracking-wider ml-1">(${p.school})</span></div><span class="font-bold text-iosSecondary font-mono">${p.goals} G</span></div>`).join('');
    let aRows = assists.map((p, i) => `<div class="flex justify-between items-center text-xs py-2.5 border-b border-black/5 last:border-none font-medium"><div>${i+1}. <strong class="text-iosLabel">${p.name}</strong> <span class="text-[8px] font-mono text-iosMuted uppercase tracking-wider ml-1">(${p.school})</span></div><span class="font-bold text-iosSecondary font-mono">${p.assists} A</span></div>`).join('');

    statsRenderZone.innerHTML = `
        <div class="bg-white/60 border border-white p-5 rounded-2xl shadow-sm backdrop-blur-md"><h3 class="text-[9px] font-mono text-iosMuted tracking-widest mb-2 border-b border-black/5 pb-1.5 uppercase">Leaderboards</h3>${sRows || '<p class="text-xs text-iosMuted italic py-2 text-center font-mono">Empty</p>'}</div>
        <div class="bg-white/60 border border-white p-5 rounded-2xl shadow-sm backdrop-blur-md"><h3 class="text-[9px] font-mono text-iosMuted tracking-widest mb-2 border-b border-black/5 pb-1.5 uppercase">Playmaker Rank Node</h3>${aRows || '<p class="text-xs text-iosMuted italic py-2 text-center font-mono">Empty</p>'}</div>
    `;
}

function renderAdminView() {
    if (appState.userRole !== 'admin') return; 
    const data = appState[appState.currentSport];
    adminMatchSelectList.innerHTML = "";
    if (data.matches.length === 0) {
        adminMatchSelectList.innerHTML = `<p class="text-xs text-iosMuted italic text-center py-8 font-medium w-full col-span-full border border-dashed border-black/10 rounded-xl bg-white/20">Awaiting runtime data compile initialization.</p>`;
        return;
    }
    
    data.matches.forEach(m => {
        let row = document.createElement('button');
        let rowStyle = "bg-white/60 border-white text-iosSecondary hover:bg-white";
        let statusBadge = `<span class="bg-black/5 text-iosMuted px-2 py-0.5 text-[8px] font-mono border border-black/5 rounded-md">${m.status}</span>`;
        let actionBtn = `<span class="text-iosLabel bg-white text-[8px] font-mono border border-black/10 px-2 py-0.5 shadow-sm rounded-md transition-all hover:bg-black hover:text-white">MANAGE</span>`;
        
        if (m.status === 'live') {
            rowStyle = "bg-white border-red-200 text-iosLabel shadow-sm";
            statusBadge = `<span class="bg-red-50 text-red-600 px-2 py-0.5 text-[8px] font-mono border border-red-100 rounded-md animate-pulse">LIVE</span>`;
        } else if (m.status === 'finished') {
            rowStyle = "bg-white/20 border-black/5 text-iosMuted opacity-45 shadow-none line-through cursor-not-allowed";
            statusBadge = `<span class="text-[8px] font-mono text-iosMuted tracking-wider">LOCKED</span>`;
            actionBtn = ``;
        }

        row.className = `w-full text-left border p-3.5 rounded-xl flex justify-between items-center transition-all ${rowStyle}`;
        row.innerHTML = `
            <div class="max-w-[70%] space-y-0.5">
                <strong class="block truncate text-iosLabel text-xs font-semibold">${m.homeTeam} vs ${m.awayTeam}</strong>
                <p class="text-[8px] font-mono text-iosMuted uppercase tracking-wider">${m.stage} • ${m.homeScore}-${m.awayScore}</p>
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
// 12. OPERATOR INCIDENT DISPATCH METHOD CONSOLES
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
    
    // OUTPUT LOG CONFIRMATION TO PREVENT OPERATOR MULTI-TAP DUPLICATIONS MISTAKES
    displayConsoleConfirmation(`Saved: ${type.toUpperCase()} by ${player} (${min}')`);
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
    closeAdminCockpit();
});

// Runtime array baseline execution setups initialization
generateTeacherForms();
updateAuthUI();
switchTab('brackets');
listenToCloudStreams();