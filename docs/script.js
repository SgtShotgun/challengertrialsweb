document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.nav-link');
    const contents = document.querySelectorAll('.tab-content');
    const transitionOverlay = document.getElementById('page-transition');
    const animationToggle = document.getElementById('animation-toggle');
    let animationsEnabled = localStorage.getItem('tabAnimations') !== 'false';
    let twitchEmbed = null;
    let liveStandingsInterval = null;
    let eventRefreshController = null;

    function updateAnimationToggle() {
        animationToggle.textContent = `Animations: ${animationsEnabled ? 'ON' : 'OFF'}`;
        if (!animationsEnabled) {
            document.body.classList.add('no-animations');
        } else {
            document.body.classList.remove('no-animations');
        }
    }

    animationToggle.addEventListener('click', () => {
        animationsEnabled = !animationsEnabled;
        localStorage.setItem('tabAnimations', animationsEnabled);
        updateAnimationToggle();
    });

    updateAnimationToggle();
    triggerTransition();
    
    initTitleTypewriter();
    initGameModals();
    initPlayers();
    initPreviousEvents();
    initHomeFeaturedEvent();

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const target = tab.getAttribute('data-tab');
            if (!tab.classList.contains('active')) {
                triggerTransition(() => switchTab(target));
            }
        });
    });

    document.querySelectorAll('[data-tab-switch]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const target = btn.getAttribute('data-tab-switch');
            triggerTransition(() => switchTab(target));
        });
    });

    function triggerTransition(callback = null) {
        if (!animationsEnabled) {
            if (callback) callback();
            return;
        }

        transitionOverlay.classList.add('active');
        document.body.classList.add('loading');

        setTimeout(() => {
            if (callback) callback();
        }, 500);

        setTimeout(() => {
            transitionOverlay.classList.remove('active');
            document.body.classList.remove('loading');
        }, 1200);
    }

    function switchTab(target) {
        tabs.forEach(t => {
            if (t.getAttribute('data-tab') === target) {
                t.classList.add('active');
            } else {
                t.classList.remove('active');
            }
        });

        contents.forEach(c => {
            if (c.getAttribute('id') === target) {
                c.classList.add('active');
            } else {
                c.classList.remove('active');
            }
        });

        if (liveStandingsInterval) {
            clearInterval(liveStandingsInterval);
            liveStandingsInterval = null;
        }

        if (eventRefreshController) {
            eventRefreshController(target === 'events');
        }

        if (target === 'live') {
            if (!twitchEmbed) {
                initTwitch();
            }
            updateLiveStandings();
            liveStandingsInterval = setInterval(updateLiveStandings, 30000);
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function initGameModals() {
        const modal = document.getElementById('game-modal');
        const modalTitle = document.getElementById('modal-title');
        const modalIcon = document.getElementById('modal-icon');
        const modalIconRight = document.getElementById('modal-icon-right');
        const modalDesc = document.getElementById('modal-description');
        const closeBtn = document.querySelector('.close-modal');
        const gameCards = document.querySelectorAll('.game-card');
        const galleryImages = document.querySelectorAll('.gallery-img');
        const lightbox = document.getElementById('lightbox');
        const lightboxImg = document.getElementById('lightbox-img');
        const closeLightbox = document.querySelector('.close-lightbox');

        const descriptions = {
            'capture-the-flag': `
                <p>Two teams will be placed in a court, first one to collect the banner on the opposite side and deliver it to their own banner wins! After all teams have played each other, the game ends (So get them points!)</p>
            `,
            'footrace': `
                <p>Circle the map a total of 3 times! Watch out for soul sand and warped stem! Make sure you stay up front, because the lead earns more points than everyone else!</p>
                <p><strong>Tip:</strong> Keep your feet on the ground so that the effects of speed will still work (Don't jump!)</p>
            `,
            'spleef': `
                <p>Everyone knows how to play Spleef! Swing your shovel at the dirt below your opponents and be the last one standing! The ground will slowly disintegrate so be careful!</p>
                <p>This game will also be played 3 times in succession! There are powerups like snowballs that break blocks and swap players. There is also an auto shield that has a small chance of dropping that can block the player swapper.</p>
            `,
            'survival-games': `
                <p>It's just Survival Games. When the game starts you will have 20 seconds of immunity after that you must race through the map to collect armor, weapons, and tools to carry you and your team to victory! Last team standing wins!</p>
            `,
            'parkour-pathway': `
                <p>It's parkour, but with a stricter path... way. Get tournament points at each checkpoint, and even more if you make it to the end!</p>
            `,
            'clockwork': `
                <p>A bell will ring X amount of times ranging from 1-12. Run to the corresponding granite platform and watch the others die. Things will speed up and get more difficult as time goes on, so be careful!</p>
                <p><a href="https://youtu.be/WCzQCja0yOw" target="_blank" class="modal-link">Watch Gameplay Video (Credit: Xcla)</a></p>
            `,
            'farm-rush': `
                <p>Collect items and sell them for points as quick as you can. First to the point max wins and any other items not sold when the max is hit will not be counted and the game will end. Use crop growers and animal growers to speed up cooldowns and timers.</p>
                <p><a href="https://youtu.be/3zD9BHEu7ig" target="_blank" class="modal-link">Watch Tutorial Video</a></p>
            `,
            'colossal-combat': `
                <p>The top two teams face off in the finale of the event. First team to 3 rounds won will win the entire event.</p>
                <p><strong>Goal:</strong> Knock the opposing team off the platforms. The lava will rise throughout the round, making it harder to traverse the map.</p>
                <p><strong>Kits:</strong></p>
                <ul>
                    <li><strong>Archer:</strong> Punch 1 bow, ability to punch opposition. Ammo: Arrows.</li>
                    <li><strong>Skirmisher:</strong> Start with nothing, not able to punch. Ammo: Wind Charges.</li>
                </ul>
                <p>Kits receive ammo every couple of seconds. You can change your kit before every round. <strong>Tip:</strong> Wind charging the lower half of a player launches them high; the upper half sends them backwards.</p>
            `
        };

        gameCards.forEach(card => {
            card.addEventListener('click', () => {
                const gameKey = card.getAttribute('data-game');
                if (descriptions[gameKey]) {
                    modalTitle.textContent = card.querySelector('h2').textContent;
                    modalDesc.innerHTML = descriptions[gameKey];
                    
                    const iconSrc = card.querySelector('.game-card-icon').src;

                    modalIcon.src = iconSrc;
                    modalIcon.alt = `${modalTitle.textContent} Icon`;

                    modalIconRight.src = iconSrc;
                    modalIconRight.alt = `${modalTitle.textContent} Icon`;
                    
                    galleryImages.forEach((img, index) => {
                        img.src = `${gameKey}-${index + 1}.png`;
                        img.alt = `${modalTitle.textContent} Screenshot ${index + 1}`;
                    });

                    modal.style.display = 'block';
                    document.body.style.overflow = 'hidden';
                }
            });
        });

        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });

        window.addEventListener('click', (event) => {
            const playerModal = document.getElementById('player-modal');
            if (event.target === modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
            if (event.target === playerModal) {
                playerModal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
            if (event.target === lightbox) {
                lightbox.classList.remove('active');
            }
        });

        galleryImages.forEach(img => {
            img.addEventListener('click', () => {
                lightboxImg.src = img.src;
                lightbox.classList.add('active');
            });
        });

        closeLightbox.addEventListener('click', () => {
            lightbox.classList.remove('active');
        });
    }

    function initTitleTypewriter() {
        const fullTitle = "Challenger Trials";
        let i = 0;
        
        function type() {
            if (i <= fullTitle.length) {
                document.title = fullTitle.substring(0, i) + (i < fullTitle.length ? "_" : "");
                i++;
                setTimeout(type, 150);
            } else {
                let blinks = 0;
                const blinkInterval = setInterval(() => {
                    document.title = fullTitle + (blinks % 2 === 0 ? " " : "_");
                    blinks++;
                    if (blinks > 5) {
                        clearInterval(blinkInterval);
                        document.title = fullTitle;
                    }
                }, 500);
            }
        }
        
        type();
    }

    function initTwitch() {
        const host = window.location.hostname;
        
        if (!host) {
            console.error("Twitch Embed Error: You must use a local web server (like Live Server) or host the site online. Twitch embeds do not work when opening HTML files directly.");
            document.getElementById('twitch-embed').innerHTML = '<div style="color: white; padding: 20px; text-align: center;">Twitch embed requires a web server to function. Please run this through a local server or host it online.</div>';
            return;
        }

        const parents = [host, "challengertrials.com", "www.challengertrials.com"];
        if (host === "localhost" || host === "127.0.0.1") {
            if (!parents.includes("localhost")) parents.push("localhost");
            if (!parents.includes("127.0.0.1")) parents.push("127.0.0.1");
        }
        
        twitchEmbed = new Twitch.Player("twitch-embed", {
            width: "100%",
            height: "100%",
            channel: "challengertrials",
            parent: parents
        });
    }

    async function initPlayers() {
        const API_URL = 'https://challengertrialsweb.onrender.com/players';

        const grid = document.getElementById('players-grid');
        const leaderboard = document.getElementById('player-leaderboard');
        const modal = document.getElementById('player-modal');
        const closeBtn = document.querySelector('.player-close-modal');
        const searchInput = document.getElementById('player-search');

        if (!grid || !modal || !closeBtn || !searchInput || !leaderboard) {
            console.error('Player tab elements could not be found.');
            return;
        }

        let players = [];

        const TEAM_ASSETS = {
            blue: {
                name: 'Blue Beacons',
                icon: 'blue-beacons.png'
            },
            red: {
                name: 'Red Robots',
                icon: 'red-robots.png'
            },
            orange: {
                name: 'Orange Owls',
                icon: 'orange-owls.png'
            },
            yellow: {
                name: 'Yellow Yetis',
                icon: 'yellow-yetis.png'
            },
            lime: {
                name: 'Lime Lizards',
                icon: 'lime-lizards.png'
            },
            aqua: {
                name: 'Aqua Aliens',
                icon: 'aqua-aliens.png'
            },
            purple: {
                name: 'Purple Pirates',
                icon: 'purple-pirates.png'
            },
            pink: {
                name: 'Pink Pilots',
                icon: 'pink-pilots.png'
            },
            green: {
                name: 'Green Geese',
                icon: 'green-geese.png'
            },
            cyan: {
                name: 'Cyan Cyclones',
                icon: 'cyan-cyclones.png'
            }
        };

        // Normalize and validate Minecraft UUIDs before requesting skins.
        function getPlayerUuid(player) {
            const uuid = String(player?.uuid ?? '')
                .trim()
                .replace(/-/g, '');

            return /^[a-f0-9]{32}$/i.test(uuid) ? uuid : null;
        }

        // Display the five players with the highest overall percent rank.
        function displayLeaderboard() {
            leaderboard.innerHTML = '';

            const topPlayers = [...players]
                .filter(player =>
                    player.rank !== null &&
                    player.rank !== undefined &&
                    Number.isFinite(Number(player.rank))
                )
                .sort((a, b) => Number(b.rank) - Number(a.rank))
                .slice(0, 5);

            if (topPlayers.length === 0) {
                leaderboard.innerHTML = `
                    <p class="no-data">No leaderboard data available.</p>
                `;
                return;
            }

            topPlayers.forEach((player, index) => {
                const entry = document.createElement('div');
                entry.className = 'leaderboard-entry';

                const position = document.createElement('span');
                position.className = 'leaderboard-position';
                position.textContent = `#${index + 1}`;
                
                const playerInfo = document.createElement('div');
                playerInfo.className = 'leaderboard-player-info';

                const head = document.createElement('img');
                head.className = 'leaderboard-player-head';
                head.alt = `${player.name}'s Minecraft head`;
                head.loading = 'lazy';

                const uuid = getPlayerUuid(player);

                head.src = uuid
                    ? `https://mc-heads.net/avatar/${uuid}/64`
                    : 'https://mc-heads.net/avatar/MHF_Steve/64';

                head.onerror = function () {
                    if (uuid && !this.dataset.fallback) {
                        this.dataset.fallback = 'crafatar';
                        this.src = `https://crafatar.com/avatars/${uuid}?size=64&overlay`;
                    } else {
                        this.onerror = null;
                        this.src = 'https://mc-heads.net/avatar/MHF_Steve/64';
                    }
                };

                const name = document.createElement('span');
                name.className = 'leaderboard-player-name';
                name.textContent = player.name;

                playerInfo.appendChild(head);
                playerInfo.appendChild(name);


                const rank = document.createElement('span');
                rank.className = 'leaderboard-rank';
                rank.textContent = Number(player.rank).toFixed(2);

                entry.appendChild(position);
                entry.appendChild(playerInfo);
                entry.appendChild(rank);

                entry.addEventListener('click', () => showPlayerStats(player));

                leaderboard.appendChild(entry);
            });
        }

        // Render the player cards using the current search.
        function displayPlayers(filteredPlayers) {
            grid.innerHTML = '';

            if (filteredPlayers.length === 0) {
                grid.innerHTML = `
                    <p class="no-data" style="grid-column: 1/-1;">
                        No players found matching your search.
                    </p>
                `;
                return;
            }

            filteredPlayers.forEach(player => {
                const card = document.createElement('div');
                card.className = 'player-card';

                const inner = document.createElement('div');
                inner.className = 'player-card-inner';

               const skin = document.createElement('img');
                skin.className = 'player-card-skin';
                skin.alt = `${player.name}'s Minecraft head`;

                const uuid = getPlayerUuid(player);

                skin.src = uuid
                    ? `https://mc-heads.net/avatar/${uuid}/128`
                    : 'https://mc-heads.net/avatar/MHF_Steve/128';

                skin.onerror = function () {
                    if (uuid && !this.dataset.fallback) {
                        this.dataset.fallback = 'crafatar';
                        this.src = `https://crafatar.com/avatars/${uuid}?size=128&overlay`;
                    } else {
                        this.onerror = null;
                        this.src = 'https://mc-heads.net/avatar/MHF_Steve/128';
                    }
                };

                const info = document.createElement('div');
                info.className = 'player-card-info';

                const name = document.createElement('span');
                name.className = 'player-card-name';
                name.textContent = player.name;

                const statsButton = document.createElement('button');
                statsButton.className = 'stats-btn';
                statsButton.type = 'button';
                statsButton.textContent = 'Stats';

                info.appendChild(name);
                info.appendChild(statsButton);

                inner.appendChild(skin);
                inner.appendChild(info);
                card.appendChild(inner);

                card.addEventListener('click', () => showPlayerStats(player));

                grid.appendChild(card);
            });
        }

        // Load player information from the database.
        async function loadPlayers() {
            grid.innerHTML = `
                <p class="no-data" style="grid-column: 1/-1;">
                    Loading players...
                </p>
            `;

            try {
                const response = await fetch(API_URL, {
                    cache: 'no-store'
                });

                if (!response.ok) {
                    throw new Error(`Player API returned ${response.status}`);
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error('Unexpected player API response.');
                }

                players = data;
                displayLeaderboard();

                // Apply the current search after loading.
                filterPlayers();

            } catch (error) {
                console.error('Failed to load players:', error);

                grid.innerHTML = `
                    <p class="no-data" style="grid-column: 1/-1;">
                        Unable to load players. Please try again later.
                    </p>
                `;
            }
        }

        // Filter players by Minecraft username.
        function filterPlayers() {
            const searchTerm = searchInput.value.trim().toLowerCase();

            const filteredPlayers = players
                .filter(player =>
                    player.name.toLowerCase().includes(searchTerm)
                )
                .sort((a, b) => {
                    const nameA = String(a.name ?? '').trim();
                    const nameB = String(b.name ?? '').trim();

                    function getSortGroup(name) {
                        if (/^[0-9]/.test(name)) return 0;
                        if (name.startsWith('_')) return 1;
                        if (/^[a-z]/i.test(name)) return 2;
                        return 3;
                    }

                    const groupDifference =
                        getSortGroup(nameA) - getSortGroup(nameB);

                    if (groupDifference !== 0) {
                        return groupDifference;
                    }

                    return nameA.localeCompare(nameB, undefined, {
                        numeric: true,
                        sensitivity: 'base'
                    });
                });

            displayPlayers(filteredPlayers);
        }

        // Display an individual player's profile.
        function showPlayerStats(player) {
            document.getElementById('player-detail-name').textContent =
                player.name;

            document.getElementById('player-detail-uuid').textContent =
                player.uuid;

            const detailSkin = document.getElementById('player-detail-skin');

            const uuid = getPlayerUuid(player);

            detailSkin.onerror = null;

            detailSkin.src = uuid
                ? `https://mc-heads.net/body/${uuid}/512`
                : 'https://mc-heads.net/body/MHF_Steve/512';

            detailSkin.onerror = function () {
                if (uuid && !this.dataset.fallback) {
                    this.dataset.fallback = 'crafatar';
                    this.src =
                        `https://crafatar.com/renders/body/${uuid}?size=512&overlay`;
                } else {
                    this.onerror = null;
                    this.src = 'https://mc-heads.net/body/MHF_Steve/512';
                }
            };
            
            // Display the player's unique team history.
            const teamOrbit = document.getElementById('player-team-orbit');
            teamOrbit.innerHTML = '';

            const uniqueTeams = [
                ...new Set(
                    Array.isArray(player.teams) ? player.teams : []
                )
            ];

            uniqueTeams.forEach((teamId, index) => {
                const team = TEAM_ASSETS[teamId];

                // Ignore unknown team IDs rather than displaying broken images.
                if (!team) {
                    console.warn(`Unknown team ID: ${teamId}`);
                    return;
                }

                const icon = document.createElement('img');
                icon.className = 'player-team-icon';
                icon.src = team.icon;
                icon.alt = team.name;
                icon.title = team.name;
                icon.setAttribute('aria-label', team.name);
                icon.loading = 'lazy';

                // Distribute team icons evenly around the character.
                const angle =
                    (index / uniqueTeams.length) * (Math.PI * 2)
                    - Math.PI / 2;

                const radius = 42;

                const left = 50 + Math.cos(angle) * radius;
                const top = 50 + Math.sin(angle) * radius;

                icon.style.left = `${left}%`;
                icon.style.top = `${top}%`;

                teamOrbit.appendChild(icon);
            });

            // Display one victory crown for each winning event.
            const victoryCrowns =
                document.getElementById('player-victory-crowns');

            victoryCrowns.innerHTML = '';

            const playerWins = Array.isArray(player.wins)
                ? player.wins
                : [];

            playerWins.forEach(win => {
                const crown = document.createElement('img');

                crown.className = 'player-victory-crown';
                crown.src = 'favicon.png';

                const eventName = win.event || win.event_id || 'Unknown Event';

                crown.alt = `Victory in ${eventName}`;
                crown.title = `Winner: ${eventName}`;
                crown.setAttribute('aria-label', `Winner: ${eventName}`);

                crown.loading = 'lazy';

                victoryCrowns.appendChild(crown);
            });

            // Statistics currently available from the database.
            document.getElementById('stat-won').textContent =
                player.won ?? 0;

            document.getElementById('stat-events').textContent =
                player.events ?? 0;

            // Historical score calculations are not available yet.
            document.getElementById('stat-rank').textContent =
                player.rank == null
                    ? 'Under Construction'
                    : Number(player.rank).toFixed(2);

            document.getElementById('stat-avg').textContent =
                player.avg == null
                    ? 'Under Construction'
                    : Number(player.avg).toLocaleString();

            // Individual event scores.
            const scoresList = document.getElementById('player-scores-list');
            scoresList.innerHTML = '';

            if (!player.scores || player.scores.length === 0) {
                scoresList.innerHTML = `
                    <p class="no-data">
                        Under Construction — historical individual scores
                        are not available yet.
                    </p>
                `;
            } else {
                player.scores.forEach((scoreEntry, index) => {
                    const scoreItem = document.createElement('div');
                    scoreItem.className = 'score-item';

                    const eventName =
                        scoreEntry.event || `Event ${index + 1}`;

                    const scoreValue =
                        scoreEntry.score ?? scoreEntry;

                    const eventInfo = document.createElement('div');
                    eventInfo.className = 'event-info';

                    const team = TEAM_ASSETS[scoreEntry.team_id];

                    if (team) {
                        const teamIcon = document.createElement('img');
                        teamIcon.className = 'event-team-icon';
                        teamIcon.src = team.icon;
                        teamIcon.alt = team.name;
                        teamIcon.title = team.name;
                        teamIcon.loading = 'lazy';

                        eventInfo.appendChild(teamIcon);
                    }

                    const eventLabel = document.createElement('span');
                    eventLabel.className = 'event-name';
                    eventLabel.textContent = eventName;

                    eventInfo.appendChild(eventLabel);

                    // Display the player's individual event score.
                    const scoreLabel = document.createElement('span');
                    scoreLabel.className = 'event-score';
                    scoreLabel.textContent =
                        Number(scoreValue).toLocaleString();

                    // Display the player's rank relative to the event average.
                    const rankLabel = document.createElement('span');
                    rankLabel.className = 'event-rank';

                    rankLabel.textContent =
                        scoreEntry.rank == null
                            ? '—'
                            : Number(scoreEntry.rank).toFixed(2);

                    // Group score and rank together.
                    const eventMetrics = document.createElement('div');
                    eventMetrics.className = 'event-metrics';

                    eventMetrics.appendChild(scoreLabel);
                    eventMetrics.appendChild(rankLabel);

                    scoreItem.appendChild(eventInfo);
scoreItem.appendChild(eventMetrics);

                    scoresList.appendChild(scoreItem);
                });
            }

            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }

        // Search listener.
        searchInput.addEventListener('input', filterPlayers);

        // Close profile modal.
        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });

        // Initial database request.
        await loadPlayers();
    }

    async function initHomeFeaturedEvent() {
        const API_BASE = 'https://challengertrialsweb.onrender.com';

        const titleElement = document.getElementById('home-featured-title');
        const dateElement = document.getElementById('home-featured-date');
        const winnerElement = document.getElementById('home-featured-winner');
        const winnerIcon = document.getElementById('home-featured-winner-icon');
        const winnerName = document.getElementById('home-featured-winner-name');

        if (!titleElement || !dateElement) return;

        const teamIcons = {
            purple: 'purple-pirates.png',
            blue: 'blue-beacons.png',
            pink: 'pink-pilots.png',
            cyan: 'cyan-cyclones.png',
            aqua: 'aqua-aliens.png',
            orange: 'orange-owls.png',
            red: 'red-robots.png',
            yellow: 'yellow-yetis.png',
            lime: 'lime-lizards.png',
            green: 'green-geese.png'
        };

        try {
            const response = await fetch(`${API_BASE}/event/current`, {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error(`Event request failed: ${response.status}`);
            }

            const event = await response.json();

            // Display the event name.
            titleElement.textContent =
                event.plain_display_name ||
                event.display_name ||
                `Event ${event.id}`;

            // Display the event date.
            const rawDate =
                event.event_date ||
                event.started_at ||
                event.created_at;

            if (rawDate) {
                const parsedDate = new Date(rawDate);

                dateElement.textContent = Number.isNaN(parsedDate.getTime())
                    ? String(rawDate)
                    : parsedDate.toLocaleDateString();
            } else {
                dateElement.textContent = 'Date unavailable';
            }

            // Display the database-designated winner.
            const winningTeamId = event.winner_team_id;

            if (winningTeamId && winnerElement && winnerIcon && winnerName) {
                const normalizedId = String(winningTeamId).toLowerCase();

                const winningTeam = event.teams?.find(team =>
                    String(team.team_id).toLowerCase() === normalizedId
                );

                const iconFile = teamIcons[normalizedId];

                if (iconFile) {
                    winnerIcon.src = iconFile;
                    winnerIcon.alt = winningTeam?.display_name || normalizedId;

                    winnerName.textContent =
                        winningTeam?.display_name ||
                        normalizedId.charAt(0).toUpperCase() + normalizedId.slice(1);

                    winnerElement.hidden = false;
                }
            } else if (winnerElement) {
                winnerElement.hidden = true;
            }

        } catch (error) {
            console.error('Unable to load homepage featured event:', error);

            titleElement.textContent = 'Events';
            dateElement.textContent =
                'Explore past competitions and event results.';
            
            if (winnerElement) {
                winnerElement.hidden = true;
            }
        }
    }

    async function initPreviousEvents() {
        const API_BASE =
            'https://challengertrialsweb.onrender.com';

        const eventSelect = document.getElementById('past-event-select');
        const newerBtn = document.getElementById('newer-event-btn');
        const olderBtn = document.getElementById('older-event-btn');
        const eventPosition = document.getElementById('event-position');

        const detailTag = document.getElementById('event-detail-tag');
        const detailTitle = document.getElementById('event-detail-title');
        const detailInfo = document.getElementById('event-detail-full-info');

        if (!eventSelect || !detailInfo) return;

        let previousEvents = [];
        let selectedEventIndex = 0;
        let scoreRequestId = 0;
        let selectedGameSessionId = null;

        // Team IDs are matched to your existing image filenames.
        const teamIcons = {
            purple: 'purple-pirates.png',
            blue: 'blue-beacons.png',
            pink: 'pink-pilots.png',
            cyan: 'cyan-cyclones.png',
            aqua: 'aqua-aliens.png',
            orange: 'orange-owls.png',
            red: 'red-robots.png',
            yellow: 'yellow-yetis.png',
            lime: 'lime-lizards.png',
            green: 'green-geese.png'
        };

        const gameIcons = {
            clockwork: 'clockwork-icon.png',
            foot_race: 'footrace-icon.png',
            survival_games: 'survivalgames-icon.png',
            farm_rush: 'farmrush-icon.png',
            spleef: 'spleef-icon.png',
            parkour_pathway: 'parkour-icon.png',
            capture_the_flag: 'ctf-icon.png',
            colossal_combat: 'ct-crown.png'
        };

        function getEventId(event) {
            return event.event_id ?? event.id ?? event.active_event_id;
        }

        let eventRefreshInterval = null;
        let eventRefreshInProgress = false;
        let eventsTabVisible = false;

        function stopEventRefresh() {
            if (eventRefreshInterval) {
                clearInterval(eventRefreshInterval);
                eventRefreshInterval = null;
            }
        }

        async function refreshActiveEvent() {
            if (eventRefreshInProgress || !eventsTabVisible) return;

            const selectedEvent = previousEvents[selectedEventIndex];

            // Only refresh the current event.
            if (!selectedEvent?.is_current) return;

            eventRefreshInProgress = true;

            try {
                const response = await fetch(
                    `${API_BASE}/event/current`,
                    { cache: 'no-store' }
                );

                if (!response.ok) return;

                const latestEvent = await response.json();

                const latestId = getEventId(latestEvent);
                const activeId = latestEvent.system_state?.active_event_id;

                // Only refresh if this event is actually running.
                if (
                    !activeId ||
                    String(activeId) !== String(latestId) ||
                    String(latestId) !== String(getEventId(selectedEvent))
                ) {
                    return;
                }

                // Make sure the visitor hasn't selected another event.
                if (
                    !eventsTabVisible ||
                    !previousEvents[selectedEventIndex]?.is_current
                ) {
                    return;
                }

                latestEvent.is_current = true;

                previousEvents[selectedEventIndex] = latestEvent;

                await renderEvent(latestEvent, true);

            } catch (error) {
                console.error('Unable to refresh current event:', error);
            } finally {
                eventRefreshInProgress = false;
            }
        }

        eventRefreshController = (shouldRun) => {
            eventsTabVisible = shouldRun;

            const selectedEvent = previousEvents[selectedEventIndex];

            if (!shouldRun || !selectedEvent?.is_current) {
                stopEventRefresh();
                return;
            }

            if (!eventRefreshInterval) {
                refreshActiveEvent();
                eventRefreshInterval = setInterval(
                    refreshActiveEvent,
                    10000
                );
            }
        };

        function getEventTitle(event) {
            return event.plain_display_name
                || event.display_name
                || event.event_name
                || event.name
                || `Event ${getEventId(event) ?? ''}`;
        }

        function getEventDate(event) {
            const date = event.event_date || event.started_at || event.created_at;

            if (!date) return 'Date unavailable';

            const parsedDate = new Date(date);

            if (Number.isNaN(parsedDate.getTime())) {
                return String(date);
            }

            return parsedDate.toLocaleDateString();
        }

        function getTeamIcon(teamId) {
            if (!teamId) return null;

            const normalizedId = String(teamId)
                .toLowerCase()
                .replace(/\s+/g, '-')
                .replace(/-.*$/, '');

            return teamIcons[normalizedId] || null;
        }

        // Display unavailable historical information without inventing scores.
        function showUnderConstruction(title, description) {
            const section = document.createElement('section');
            section.className = 'event-detail-section';

            const heading = document.createElement('h3');
            heading.textContent = title;

            const message = document.createElement('div');
            message.className = 'event-under-construction';
            message.textContent = 'UNDER CONSTRUCTION — ' + description;

            section.appendChild(heading);
            section.appendChild(message);

            return section;
        }

        function createGameOrderSection(
            games,
            scoreGames,
            onGameClick,
            maxGames = null
        ) {
            const section = document.createElement('section');
            section.className = 'event-detail-section';

            const heading = document.createElement('h3');
            heading.textContent = '🎮 Game Order';
            section.appendChild(heading);

            const flow = document.createElement('div');
            flow.className = 'game-order-flow';

            if (!Array.isArray(games) || games.length === 0) {
                const message = document.createElement('p');
                message.className = 'no-data';
                message.textContent = 'No game order available for this event.';
                section.appendChild(message);
                return section;
            }

            const scoreGamesById = new Map(
                (Array.isArray(scoreGames) ? scoreGames : []).map(game => [
                    String(game.session_id),
                    game
                ])
            );

            
            const totalSlots = Number.isInteger(Number(maxGames))
                ? Math.max(Number(maxGames) + 1, games.length)
                : games.length;

            for (let index = 0; index < totalSlots; index++) {
                const game = games[index];

                if (index > 0) {
                    const arrow = document.createElement('span');
                    arrow.className = 'game-order-arrow';
                    arrow.textContent = '→';
                    arrow.setAttribute('aria-hidden', 'true');
                    flow.appendChild(arrow);
                }

                // Empty placeholder for a game that has not started.
                if (!game) {
                    const placeholder = document.createElement('div');
                    placeholder.className = 'game-order-placeholder';
                    placeholder.setAttribute(
                        'aria-label',
                        `Game ${index + 1} has not started`
                    );

                    flow.appendChild(placeholder);
                    continue;
                }

                const gameKey = String(game.game_type || '')
                    .trim()
                    .toLowerCase()
                    .replace(/-/g, '_');

                const iconFile = gameIcons[gameKey];

                if (!iconFile) {
                    console.warn(
                        'No icon mapped for game type:',
                        game.game_type
                    );

                    const placeholder = document.createElement('div');
                    placeholder.className = 'game-order-placeholder';
                    flow.appendChild(placeholder);
                    continue;
                }

                const scoreGame = scoreGamesById.get(String(game.id));

                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'game-order-button';
                button.dataset.sessionId = String(game.id);
                button.disabled = !scoreGame;
                button.title = scoreGame
                    ? `View ${game.game_type} scores`
                    : 'Scores unavailable for this game';

                const icon = document.createElement('img');
                icon.className = 'game-order-icon';
                icon.src = iconFile;
                icon.alt = `Game ${index + 1}`;

                icon.onerror = function () {
                    button.style.display = 'none';
                };

                button.appendChild(icon);

                if (scoreGame) {
                    button.addEventListener('click', () => {
                        onGameClick(scoreGame, button);
                    });
                }

                flow.appendChild(button);
            }

            section.appendChild(flow);
            return section;
        }

        function openEventGameModal(game) {
            let gameKey = String(game.game_type || '')
                .trim()
                .toLowerCase()
                .replace(/_/g, '-');

            if (gameKey === 'foot-race') {
                gameKey = 'footrace';
            }

            // Reuse the existing Games-tab card and its click handler.
            const gameCard = Array.from(
                document.querySelectorAll('.game-card')
            ).find(card => card.getAttribute('data-game') === gameKey);

            if (!gameCard) {
                console.warn('No Games-tab modal found for:', gameKey);
                return;
            }

            gameCard.click();
        }

        function createGameInformationSection(game) {
            const section = document.createElement('section');
            section.className = 'event-detail-section game-information-section';

            const heading = document.createElement('h3');
            heading.textContent = 'ℹ️ Game Information';
            section.appendChild(heading);

            const cardContainer = document.createElement('div');
            cardContainer.className = 'game-information-card-container';

            function updateSelectedGame(selectedGame) {
                cardContainer.innerHTML = '';

                if (!selectedGame) {
                    const message = document.createElement('p');
                    message.className = 'no-data';
                    message.textContent = 'No game information available.';
                    cardContainer.appendChild(message);
                    return;
                }

                let gameKey = String(selectedGame.game_type || '')
                    .trim()
                    .toLowerCase()
                    .replace(/_/g, '-');

                if (gameKey === 'foot-race') {
                    gameKey = 'footrace';
                }

                const originalCard = Array.from(
                    document.querySelectorAll('.game-card')
                ).find(card => card.getAttribute('data-game') === gameKey);

                if (!originalCard) {
                    const message = document.createElement('p');
                    message.className = 'no-data';
                    message.textContent = 'Game information is unavailable.';
                    cardContainer.appendChild(message);
                    return;
                }

                // Reuse the actual Games-tab card design.
                const card = originalCard.cloneNode(true);
                card.classList.add('event-game-card');

                card.addEventListener('click', () => {
                    openEventGameModal(selectedGame);
                });

                cardContainer.appendChild(card);
            }

            updateSelectedGame(game);

            section.appendChild(cardContainer);

            // Allow renderEvent to update the displayed game.
            section.updateSelectedGame = updateSelectedGame;

            return section;
        }
        
        function createTeamStandingsSection(event, scoreData) {
            const section = document.createElement('section');
            section.className = 'event-detail-section team-standings-section';

            const heading = document.createElement('h3');
            heading.textContent = '🏆 Team Standings';
            section.appendChild(heading);

            const teams = Array.isArray(event.teams) ? event.teams : [];
            const participants = Array.isArray(event.participants)
                ? event.participants
                : [];

            const teamScores = Array.isArray(scoreData.teams)
                ? scoreData.teams
                : [];

            const playerScores = Array.isArray(scoreData.players)
                ? scoreData.players
                : [];

            const playerScoresByUuid = new Map(
                playerScores
                    .filter(player => player.participant_uuid)
                    .map(player => [
                        String(player.participant_uuid),
                        player
                    ])
            );

            const teamScoresById = new Map(
                teamScores.map(team => [String(team.team_id), team])
            );

            const participantsByTeam = new Map();

            participants.forEach(player => {
                const teamId = String(player.team_id);

                if (!participantsByTeam.has(teamId)) {
                    participantsByTeam.set(teamId, []);
                }

                participantsByTeam.get(teamId).push(player);
            });

            // Display teams in order of their final scores.
            const sortedTeams = [...teams].sort((a, b) => {
                const scoreA = Number(
                    teamScoresById.get(String(a.team_id))?.score ?? 0
                );

                const scoreB = Number(
                    teamScoresById.get(String(b.team_id))?.score ?? 0
                );

                return scoreB - scoreA;
            });

            const teamList = document.createElement('div');
            teamList.className = 'event-team-standings-list';

            sortedTeams.forEach((team, index) => {
                const teamId = String(team.team_id);
                const teamScore = teamScoresById.get(teamId);

                const card = document.createElement('div');
                card.className = 'event-team-standing-card';

                const header = document.createElement('div');
                header.className = 'event-team-standing-header';

                const iconWrapper = document.createElement('div');
                iconWrapper.className = 'event-team-icon-wrapper';

                // Show the crown above the winning team's icon.
                if (event.winner_team_id && String(event.winner_team_id) === teamId) {
                    const crown = document.createElement('img');
                    crown.src = 'favicon.png';
                    crown.alt = 'Winner';
                    crown.className = 'event-winner-crown';
                    iconWrapper.appendChild(crown);
                }

                const iconFile = getTeamIcon(teamId);

                if (iconFile) {
                    const icon = document.createElement('img');
                    icon.src = iconFile;
                    icon.alt = '';
                    icon.className = 'historical-team-icon';
                    iconWrapper.appendChild(icon);
                }

                const name = document.createElement('span');
                name.className = 'historical-team-name';
                name.textContent = team.display_name || teamId;

                const score = document.createElement('span');
                score.className = 'event-team-total-score';
                score.textContent = formatHistoricalScore(teamScore?.score);

                header.appendChild(iconWrapper);
                header.appendChild(name);
                header.appendChild(score);

                card.appendChild(header);

                const playerList = document.createElement('div');
                playerList.className = 'event-team-player-list';

                const teamPlayers = participantsByTeam.get(teamId) || [];

                teamPlayers.forEach(participant => {
                    const playerScore = participant.participant_uuid
                        ? playerScoresByUuid.get(
                            String(participant.participant_uuid)
                        )
                        : null;

                    const pill = document.createElement('div');
                    pill.className = 'event-team-player-pill';

                    const face = document.createElement('img');
                    face.className = 'event-team-player-face';
                    face.alt = '';

                    const uuid = participant.participant_uuid;

                    face.src = uuid
                        ? `https://mc-heads.net/avatar/${encodeURIComponent(uuid)}/32`
                        : 'https://mc-heads.net/avatar/steve/32';

                    face.onerror = function () {
                        this.onerror = null;
                        this.src = 'https://mc-heads.net/avatar/steve/32';
                    };

                    const playerName = document.createElement('span');
                    playerName.className = 'event-team-player-name';
                    playerName.textContent = participant.ign || 'Unknown player';

                    const playerPoints = document.createElement('span');
                    playerPoints.className = 'event-team-player-score';
                    playerPoints.textContent = formatHistoricalScore(
                        playerScore?.score ?? 0
                    );

                    pill.appendChild(face);
                    pill.appendChild(playerName);
                    pill.appendChild(playerPoints);

                    playerList.appendChild(pill);
                });

                card.appendChild(playerList);
                teamList.appendChild(card);
            });

            section.appendChild(teamList);

            return section;
        }
  
        function formatHistoricalScore(value) {
            const score = Number(value ?? 0);

            return Number.isFinite(score)
                ? score.toLocaleString()
                : '0';
        }

        function createGameScoreSection(game, onBack) {
            const section = document.createElement('section');
            section.className = 'event-detail-section game-score-section';

            const header = document.createElement('div');
            header.className = 'selected-game-header';

            const heading = document.createElement('h3');

            const backButton = document.createElement('button');
            backButton.type = 'button';
            backButton.className = 'game-score-back';
            backButton.textContent = '← Back to Event Standings';
            backButton.addEventListener('click', onBack);

            header.appendChild(heading);
            header.appendChild(backButton);

            const multiplierBox = document.createElement('div');
            multiplierBox.className = 'selected-game-multiplier';

            section.appendChild(header);
            section.appendChild(multiplierBox);

            section.updateGame = function (selectedGame) {
                if (selectedGame) {
                    const gameName = String(selectedGame.game_type || 'Game')
                        .replace(/_/g, ' ')
                        .replace(/\b\w/g, letter => letter.toUpperCase());

                    heading.textContent = `🎮 Game: ${gameName}`;

                    const multiplier = Number(selectedGame.multiplier ?? 1);

                    multiplierBox.textContent =
                        `${multiplier.toLocaleString(undefined, {
                            maximumFractionDigits: 2
                        })}x`;
                } else {
                    heading.textContent = '🎮 Game: None';
                    multiplierBox.textContent = 'None';
                }
            };

            section.updateGame(game);

            return section;
        }

        function createHistoricalScoresSection(scoreData) {
            const section = document.createElement('section');
            section.className = 'event-detail-section';

            const heading = document.createElement('h3');
            heading.textContent = '👤 Player Leaderboard';
            section.appendChild(heading);

            const grid = document.createElement('div');
            grid.className = 'historical-score-grid';

            function createScorePanel(title, entries, type) {
                const panel = document.createElement('div');
                panel.className = 'historical-score-panel';

                const panelHeading = document.createElement('h4');
                panelHeading.textContent = title;
                panel.appendChild(panelHeading);

                if (!Array.isArray(entries) || entries.length === 0) {
                    const empty = document.createElement('p');
                    empty.className = 'no-data';
                    empty.textContent = 'No scoring data available.';
                    panel.appendChild(empty);
                    return panel;
                }

                const list = document.createElement('div');
                list.className = 'historical-score-list';

                entries.forEach((entry, index) => {
                    const row = document.createElement('div');
                    row.className = 'historical-score-row';

                    const rank = document.createElement('span');
                    rank.className = 'historical-score-rank';
                    rank.textContent = `#${index + 1}`;

                    row.appendChild(rank);

                    if (type === 'team') {
                        const iconFile = getTeamIcon(entry.team_id);

                        if (iconFile) {
                            const icon = document.createElement('img');
                            icon.className = 'historical-score-icon';
                            icon.src = iconFile;
                            icon.alt = '';
                            row.appendChild(icon);
                        }
                    } else {
                        const face = document.createElement('img');
                        face.className = 'historical-score-icon';
                        face.alt = '';

                        const uuid = entry.participant_uuid;

                        face.src = uuid
                            ? `https://mc-heads.net/avatar/${encodeURIComponent(uuid)}/32`
                            : 'https://mc-heads.net/avatar/steve/32';

                        face.onerror = function () {
                            this.onerror = null;
                            this.src = 'https://mc-heads.net/avatar/steve/32';
                        };

                        row.appendChild(face);
                    }

                    const name = document.createElement('span');
                    name.className = 'historical-score-name';
                    name.textContent = type === 'team'
                        ? (entry.display_name || entry.team_id || 'Unknown team')
                        : (entry.ign || 'Unknown player');

                    const score = document.createElement('span');
                    score.className = 'historical-score-value';
                    score.textContent = formatHistoricalScore(entry.score);

                    row.appendChild(name);
                    row.appendChild(score);

                    list.appendChild(row);
                });

                panel.appendChild(list);
                return panel;
            }

            grid.appendChild(
                createScorePanel(
                    '👤 Player Leaderboard',
                    scoreData.players,
                    'player'
                )
            );

            section.appendChild(grid);

            const note = document.createElement('p');
            note.className = 'historical-score-note';
            note.textContent = 'Player standings use unmultiplied points.';

            section.appendChild(note);

            return section;
        }

        function updateEventNavigation() {
            const total = previousEvents.length;

            eventSelect.value = String(selectedEventIndex);

            eventPosition.textContent =
                `${selectedEventIndex + 1} of ${total} events`;

            // Index zero is the newest event.
            newerBtn.disabled = selectedEventIndex === 0;

            olderBtn.disabled = selectedEventIndex >= total - 1;
        }

        
        async function renderEvent(event, preserveSelection = false) {
            if (!preserveSelection) {
                selectedGameSessionId = null;
            }
            const requestId = ++scoreRequestId;
            const eventId = getEventId(event);

            detailTag.textContent = event.is_current
                ? `CURRENT EVENT • ${getEventDate(event)}`
                : getEventDate(event);
            detailTitle.textContent = getEventTitle(event);

            detailInfo.innerHTML = '';

            // Main two-column event layout.
            const eventLayout = document.createElement('div');
            eventLayout.className = 'event-detail-grid';

            const leftColumn = document.createElement('div');
            leftColumn.className = 'event-detail-left';

            const rightColumn = document.createElement('div');
            rightColumn.className = 'event-detail-right';

            // Team standings go on the left.
            const teamStandingsLoading = document.createElement('section');
            teamStandingsLoading.className = 'event-detail-section';
            teamStandingsLoading.innerHTML =
                '<h3>🏆 Team Standings</h3>' +
                '<p class="no-data">Loading team standings...</p>';

            leftColumn.appendChild(teamStandingsLoading);

            // Display a loading message while scores are retrieved.
            const loadingSection = document.createElement('section');
            loadingSection.className = 'event-detail-section';

            const loadingHeading = document.createElement('h3');
            loadingHeading.textContent = '📊 Historical Scores';

            const loadingMessage = document.createElement('p');
            loadingMessage.className = 'no-data';
            loadingMessage.textContent = 'Loading historical scores...';

            loadingSection.appendChild(loadingHeading);
            loadingSection.appendChild(loadingMessage);

            const gameInformationSection =
                createGameInformationSection(event.games?.[0]);

            rightColumn.appendChild(gameInformationSection);

            const gameOrderSection = createGameOrderSection(
                event.games,
                [],
                () => {},
                event.is_current
                    ? event.system_state?.max_games
                    : null
            );

            rightColumn.appendChild(gameOrderSection);
            
            // Shared state used by the persistent Back button and game selection.
            let scoreData = null;
            let activeTeamStandingsSection = null;
            let scoresSection = null;
            let activeScoreView = null;
            let activeGameButton = null;

            // Persistent selected-game information.
            const gameSection = createGameScoreSection(
                null,
                () => {
                    // Do nothing until the score data has loaded.
                    if (
                        !scoreData ||
                        !activeTeamStandingsSection ||
                        !scoresSection ||
                        !activeScoreView
                    ) {
                        return;
                    }
                    if (activeGameButton) {
                        activeGameButton.classList.remove('is-selected');
                        activeGameButton = null;
                    }
                    selectedGameSessionId = null;

                    // Restore overall Team Standings.
                    const overallTeamStandingsSection =
                        createTeamStandingsSection(event, scoreData);

                    activeTeamStandingsSection.replaceWith(
                        overallTeamStandingsSection
                    );

                    activeTeamStandingsSection = overallTeamStandingsSection;

                    // Reset Game Information.
                    gameInformationSection.updateSelectedGame(event.games?.[0]);

                    // Reset the persistent game header and multiplier.
                    gameSection.updateGame(null);

                    // Restore the overall Player Leaderboard.
                    if (activeScoreView !== scoresSection) {
                        activeScoreView.replaceWith(scoresSection);
                        activeScoreView = scoresSection;
                    }
                }
            );

            rightColumn.appendChild(gameSection);

            // Display a loading message while scores are retrieved.
            rightColumn.appendChild(loadingSection);

            // Add both columns to the event layout.
            eventLayout.appendChild(leftColumn);
            eventLayout.appendChild(rightColumn);

            detailInfo.appendChild(eventLayout);

            updateEventNavigation();

            try {
                const response = await fetch(
                    `${API_BASE}/events/${encodeURIComponent(eventId)}/scores`,
                    { cache: 'no-store' }
                );

                if (!response.ok) {
                    throw new Error(
                        `Score request failed: HTTP ${response.status}`
                    );
                }

                scoreData = await response.json();

                // Ignore results from an event that is no longer selected.
                if (requestId !== scoreRequestId) {
                    return;
                }

                activeTeamStandingsSection =
                    createTeamStandingsSection(event, scoreData);

                teamStandingsLoading.replaceWith(activeTeamStandingsSection);

                scoresSection =
                    createHistoricalScoresSection(scoreData);

                loadingSection.replaceWith(scoresSection);

                // Track whichever score view is currently displayed.
                activeScoreView = scoresSection;

                // Rebuild Game Order now that game scores are available.
                const updatedGameOrder = createGameOrderSection(
                    event.games,
                    scoreData.games,
                    (game, button) => {
                        selectedGameSessionId = String(game.session_id);

                        // Update the Game Information card.
                        const selectedEventGame = event.games.find(
                            eventGame => String(eventGame.id) === String(game.session_id)
                        );

                        gameInformationSection.updateSelectedGame(selectedEventGame);

                        // Remove the previous game selection highlight.
                        if (activeGameButton) {
                            activeGameButton.classList.remove('is-selected');
                        }

                        button.classList.add('is-selected');
                        activeGameButton = button;

                        // Update Team Standings with this game's scores.
                        const gameTeamStandingsSection = createTeamStandingsSection(
                            event,
                            {
                                teams: game.teams,
                                players: game.players
                            }
                        );

                        activeTeamStandingsSection.replaceWith(gameTeamStandingsSection);
                        activeTeamStandingsSection = gameTeamStandingsSection;
                        
                        // Update the persistent selected-game information.
                        gameSection.updateGame(game);

                        // Update the Player Leaderboard with this game's scores.
                        const gameLeaderboard = createHistoricalScoresSection({
                            players: game.players
                        });

                        activeScoreView.replaceWith(gameLeaderboard);
                        activeScoreView = gameLeaderboard;
                    },
                    event.is_current
                        ? event.system_state?.max_games
                        : null
                );

                // Update Game Order with the available game scores.
                gameOrderSection.replaceWith(updatedGameOrder);

                // Restore the previously selected game after a live refresh.
                if (preserveSelection && selectedGameSessionId) {
                    const matchingButton = Array.from(
                        updatedGameOrder.querySelectorAll('.game-order-button')
                    ).find(button =>
                        button.dataset.sessionId === selectedGameSessionId
                    );

                    if (matchingButton && !matchingButton.disabled) {
                        matchingButton.click();
                    } else {
                        // If the selected game is no longer available, return to overall scores.
                        selectedGameSessionId = null;
                    }
                }

            } catch (error) {
                console.error('Unable to load historical scores:', error);

                // Do not display errors from outdated requests.
                if (requestId !== scoreRequestId) {
                    return;
                }

                const errorMessage = document.createElement('p');
                errorMessage.className = 'no-data';
                errorMessage.textContent =
                    'Unable to load historical scores. Please try again later.';

                loadingSection.replaceChildren(
                    Object.assign(document.createElement('h3'), {
                        textContent: '📊 Historical Scores'
                    }),
                    errorMessage
                );
            }
        }
    
        
        async function loadEvents() {
            detailInfo.innerHTML =
                '<p class="no-data">Loading events...</p>';

            try {
                const [currentResponse, previousResponse] = await Promise.all([
                    fetch(`${API_BASE}/event/current`, { cache: 'no-store' }),
                    fetch(`${API_BASE}/events/previous`, { cache: 'no-store' })
                ]);

                let currentEvent = null;

                if (currentResponse.ok) {
                    currentEvent = await currentResponse.json();
                    currentEvent.is_current = true;
                }

                if (!previousResponse.ok) {
                    throw new Error(
                        `Event API returned ${previousResponse.status}`
                    );
                }

                const previousData = await previousResponse.json();

                const completedEvents = Array.isArray(previousData)
                    ? previousData
                    : previousData.events || [];

                previousEvents = [
                    ...(currentEvent ? [currentEvent] : []),
                    ...completedEvents
                ];


                // Sort newest to oldest.
                previousEvents.sort((a, b) => {
                    const dateA = new Date(
                        a.event_date || a.ended_at ||
                        a.started_at || a.created_at || 0
                    ).getTime();

                    const dateB = new Date(
                        b.event_date || b.ended_at ||
                        b.started_at || b.created_at || 0
                    ).getTime();

                    return dateB - dateA;
                });

                eventSelect.innerHTML = '';

                if (previousEvents.length === 0) {
                    eventSelect.innerHTML =
                        '<option value="">No past events available</option>';

                    detailTag.textContent = 'No events';
                    detailTitle.textContent = 'No Past Events';
                    detailInfo.innerHTML =
                        '<p class="no-data">There are no completed events to display.</p>';

                    eventPosition.textContent = '0 of 0 events';
                    newerBtn.disabled = true;
                    olderBtn.disabled = true;

                    return;
                }

                // Build the dropdown.
                previousEvents.forEach((event, index) => {
                    const option = document.createElement('option');

                    option.value = String(index);
                    option.textContent = event.is_current
                        ? `${getEventTitle(event)} — ${getEventDate(event)} (Current)`
                        : `${getEventTitle(event)} — ${getEventDate(event)}`;

                    eventSelect.appendChild(option);
                });

                // Always begin with the newest event.
                selectedEventIndex = 0;

                renderEvent(previousEvents[selectedEventIndex]);

                eventRefreshController(eventsTabVisible);

            } catch (error) {
                console.error('Unable to load event history:', error);

                detailInfo.innerHTML =
                    '<p class="no-data">Unable to load events. Please try again later.</p>';

                eventSelect.innerHTML =
                    '<option value="">Unable to load events</option>';

                eventPosition.textContent = 'Unavailable';
                newerBtn.disabled = true;
                olderBtn.disabled = true;
            }
        }

        
        // Jump directly to a selected event.
        eventSelect.addEventListener('change', () => {
            selectedEventIndex = Number(eventSelect.value);

            if (previousEvents[selectedEventIndex]) {
                eventRefreshController(true);
                renderEvent(previousEvents[selectedEventIndex]);
            }
        });

        // Move toward newer events.
        newerBtn.addEventListener('click', () => {
            if (selectedEventIndex > 0) {
                selectedEventIndex--;
                eventRefreshController(true);
                renderEvent(previousEvents[selectedEventIndex]);
            }
        });

        // Move toward older events.
        olderBtn.addEventListener('click', () => {
            if (selectedEventIndex < previousEvents.length - 1) {
                selectedEventIndex++;
                eventRefreshController(true);
                renderEvent(previousEvents[selectedEventIndex]);
            }
        });

        // Load the event history once.
        loadEvents();
    }


    async function updateLiveStandings() {
        const API_URL = 'https://challengertrialsweb.onrender.com/live';
        const grid = document.querySelector('.teams-grid');

        if (!grid) return;

        try {
            const response = await fetch(API_URL, {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error(`API request failed: ${response.status}`);
            }

            const data = await response.json();

            if (!Array.isArray(data.teams) ||
                !Array.isArray(data.participants)) {
                throw new Error('Unexpected /live response format');
            }

            // Hide every team card before displaying event participants.
            const allTeamCards = grid.querySelectorAll('.team-card-score');

            allTeamCards.forEach(card => {
                card.classList.add('team-not-in-event');
            });

            // Determine which score field to use.
            const scoreField = data.score_type === 'in_game'
                ? 'game_score'
                : 'score';

            // Group participants by team.
            const participantsByTeam = new Map();

            data.participants.forEach(participant => {
                const teamId = String(participant.team_id);

                if (!participantsByTeam.has(teamId)) {
                    participantsByTeam.set(teamId, []);
                }

                participantsByTeam.get(teamId).push(participant);
            });

            // Sort teams by their current score.
            const sortedTeams = [...data.teams].sort(
                (a, b) =>
                    Number(b[scoreField] ?? 0) -
                    Number(a[scoreField] ?? 0)
            );

            sortedTeams.forEach(team => {
                const teamCard = Array.from(
                    grid.querySelectorAll('.team-card-score')
                ).find(card =>
                    card.classList.contains(`team-${team.team_id}`)
                );

                if (!teamCard) return;

                // This team belongs to the current event, so display it.
                teamCard.classList.remove('team-not-in-event');

                // Update team name.
                const nameElement = teamCard.querySelector('h3');

                if (nameElement && team.display_name) {
                    nameElement.textContent = team.display_name;
                }

                // Update team score.
                const scoreElement = teamCard.querySelector('.score-main');

                if (scoreElement) {
                    scoreElement.textContent =
                        Number(team[scoreField] ?? 0).toLocaleString();
                }

                // Update winner crown.
                const oldCrown = teamCard.querySelector('.team-crown');

                if (oldCrown) {
                    oldCrown.remove();
                }

                if (
                    data.event &&
                    data.event.winner_team_id === team.team_id
                ) {
                    const crown = document.createElement('img');

                    crown.src = 'ct-crown.png';
                    crown.className = 'team-crown';
                    crown.alt = 'Champion Crown';

                    teamCard.prepend(crown);
                }

                // Get this team's participants and sort by score.
                const teamParticipants = (
                    participantsByTeam.get(String(team.team_id)) || []
                )
                    .sort(
                        (a, b) =>
                            Number(b[scoreField] ?? 0) -
                            Number(a[scoreField] ?? 0)
                    )
                    .slice(0, 4);

                // Rebuild the player list.
                const playerList = teamCard.querySelector('.player-list');

                if (playerList) {
                    playerList.innerHTML = '';

                    teamParticipants.forEach(participant => {
                        const row = document.createElement('div');
                        row.className = 'live-player-row';

                        const face = document.createElement('img');
                        face.className = 'live-player-face';
                        face.alt = participant.ign;

                        const uuid = participant.participant_uuid;

                        face.src = uuid
                            ? `https://mc-heads.net/avatar/${encodeURIComponent(uuid)}/24`
                            : 'https://mc-heads.net/avatar/steve/24';

                        face.onerror = function () {
                            this.onerror = null;
                            this.src = 'https://mc-heads.net/avatar/steve/24';
                        };

                        const playerName = document.createElement('span');
                        playerName.textContent =
                            `${participant.ign}: ${Number(
                                participant[scoreField] ?? 0
                            ).toLocaleString()}`;

                        if (participant.ign.length > 12) {
                            playerName.classList.add('long-name');
                        }

                        row.appendChild(face);
                        row.appendChild(playerName);
                        playerList.appendChild(row);
                    });
                }

                // Move the card into its new standings position.
                grid.appendChild(teamCard);
            });

            console.log(
                `Live standings updated (${data.score_type} mode).`
            );

        } catch (error) {
            console.error('Unable to update live standings:', error);
        }
    }
});