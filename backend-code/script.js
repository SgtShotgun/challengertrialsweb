document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.nav-link');
    const contents = document.querySelectorAll('.tab-content');
    const transitionOverlay = document.getElementById('page-transition');
    const animationToggle = document.getElementById('animation-toggle');
    let animationsEnabled = localStorage.getItem('tabAnimations') !== 'false';
    let twitchEmbed = null;
    let liveStandingsInterval = null;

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
                <p><strong>Classes:</strong></p>
                <ul>
                    <li><strong>Assassin:</strong> Iron sword, no armor.</li>
                    <li><strong>Knight:</strong> Leather boots and chestplate, stone sword.</li>
                    <li><strong>Arbalist:</strong> Leather pants, wooden sword, crossbow (1 slowness arrow, 8 regular arrows).</li>
                    <li><strong>Archer:</strong> Wooden sword, leather boots and tunic, bow, 16 arrows.</li>
                    <li><strong>Potioneer:</strong> 2 healing pots, 1 harming pot, wooden sword, leather boots and chestplate.</li>
                </ul>
                <p>Only one of each class may be selected on a team, so best that you coordinate!</p>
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

    function initPlayers() {
        const grid = document.getElementById('players-grid');
        const modal = document.getElementById('player-modal');
        const closeBtn = document.querySelector('.player-close-modal');
        const searchInput = document.getElementById('player-search');

        function displayPlayers(filteredPlayers) {
            grid.innerHTML = '';
            filteredPlayers.forEach(player => {
                const card = document.createElement('div');
                card.className = 'player-card';
                card.innerHTML = `
                    <div class="player-card-inner">
                        <img src="https://crafatar.com/avatars/${player.uuid}?size=128&overlay" alt="${player.name}" class="player-card-skin" onerror="this.src='https://minotar.net/helm/${player.uuid}/128'">
                        <div class="player-card-info">
                            <span class="player-card-name">${player.name}</span>
                            <button class="stats-btn">Stats</button>
                        </div>
                    </div>
                `;

                card.addEventListener('click', () => showPlayerStats(player));
                grid.appendChild(card);
            });

            if (filteredPlayers.length === 0) {
                grid.innerHTML = '<p class="no-data" style="grid-column: 1/-1; font-size: 1.2rem; margin-top: 20px;">No players found matching your search.</p>';
            }
        }

        // Initial display
        displayPlayers(playerData);

        // Search logic
        searchInput.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filteredPlayers = playerData.filter(player => 
                player.name.toLowerCase().includes(searchTerm)
            );
            displayPlayers(filteredPlayers);
        });

        closeBtn.addEventListener('click', () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });

        function showPlayerStats(player) {
            document.getElementById('player-detail-name').textContent = player.name;
            document.getElementById('player-detail-uuid').textContent = player.uuid;
            
            const detailSkin = document.getElementById('player-detail-skin');
            detailSkin.src = `https://mc-heads.net/body/${player.uuid}/512`;
            detailSkin.onerror = function() {
                this.src = `https://crafatar.com/renders/body/${player.uuid}?size=512&overlay`;
            };

            document.getElementById('stat-won').textContent = player.won;
            document.getElementById('stat-rank').textContent = player.rank;
            document.getElementById('stat-avg').textContent = player.avg;
            document.getElementById('stat-events').textContent = player.events;

            const scoresList = document.getElementById('player-scores-list');
            scoresList.innerHTML = '';
            
            if (player.scores.length === 0) {
                scoresList.innerHTML = '<p class="no-data">No event history available yet.</p>';
            } else {
                player.scores.forEach((scoreEntry, index) => {
                    const scoreItem = document.createElement('div');
                    scoreItem.className = 'score-item';
                    
                    const eventName = scoreEntry.event || `Event ${index + 1}`;
                    const scoreValue = scoreEntry.score !== undefined ? scoreEntry.score : scoreEntry;
                    
                    scoreItem.innerHTML = `
                        <span class="event-name">${eventName}</span>
                        <span class="event-score">${scoreValue.toLocaleString()}</span>
                    `;
                    scoresList.appendChild(scoreItem);
                });
            }

            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }
    }

    async function initPreviousEvents() {
        const API_BASE =
            'https://determined-kore-challengertrials-f861d4c5.koyeb.app';

        const grid = document.getElementById('previous-events-list');
        const modal = document.getElementById('event-modal');
        const closeBtn = document.querySelector('.event-close-modal');

        const detailTag = document.getElementById('event-detail-tag');
        const detailTitle = document.getElementById('event-detail-title');
        const detailInfo = document.getElementById('event-detail-full-info');

        const historyToggle = document.getElementById('event-history-toggle');
        const historyPanel = document.getElementById('event-history-panel');
        const historyClose = document.getElementById('event-history-close');
        const historyBackdrop = document.getElementById('event-history-backdrop');

        if (!grid || !modal) return;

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

        function getEventId(event) {
            return event.event_id ?? event.id ?? event.active_event_id;
        }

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

        function openHistoryPanel() {
            historyPanel?.classList.add('open');
            historyBackdrop?.classList.add('open');
            historyPanel?.setAttribute('aria-hidden', 'false');
        }

        function closeHistoryPanel() {
            historyPanel?.classList.remove('open');
            historyBackdrop?.classList.remove('open');
            historyPanel?.setAttribute('aria-hidden', 'true');
        }

        historyToggle?.addEventListener('click', openHistoryPanel);
        historyClose?.addEventListener('click', closeHistoryPanel);
        historyBackdrop?.addEventListener('click', closeHistoryPanel);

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

        function openEvent(event, isCurrent = false) {
            detailTag.textContent = isCurrent
                ? 'Currently Active'
                : getEventDate(event);

            detailTitle.textContent = getEventTitle(event);

            detailInfo.innerHTML = '';

            detailInfo.appendChild(
                showUnderConstruction(
                    '🏆 Team Standings',
                    'Historical team scores are not available yet.'
                )
            );

            detailInfo.appendChild(
                showUnderConstruction(
                    '👤 Player Leaderboard',
                    'Historical player scores are not available yet.'
                )
            );

            detailInfo.appendChild(
                showUnderConstruction(
                    '🎮 Games Played',
                    'Historical game order and results are not available yet.'
                )
            );

            if (isCurrent) {
                const currentMessage = document.createElement('p');
                currentMessage.textContent =
                    'This is the active event. Current standings are available in the Live tab.';

                detailInfo.prepend(currentMessage);
            }

            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';

            closeHistoryPanel();
        }

        function createEventCard(event, isCurrent = false) {
            const card = document.createElement('div');
            card.className = 'event-card';

            const header = document.createElement('div');
            header.className = 'event-card-header';

            const info = document.createElement('div');
            info.className = 'event-info';

            const tag = document.createElement('span');
            tag.className = 'event-tag';
            tag.textContent = isCurrent ? 'LIVE EVENT' : getEventDate(event);

            const title = document.createElement('h3');
            title.className = 'event-title';
            title.textContent = getEventTitle(event);

            info.appendChild(tag);
            info.appendChild(title);

            const winnerInfo = document.createElement('div');
            winnerInfo.className = 'event-winner-brief';

            const winnerId = event.winner_team_id;
            const winnerIcon = getTeamIcon(winnerId);

            if (winnerIcon) {
                const icon = document.createElement('img');
                icon.src = winnerIcon;
                icon.alt = 'Winning team';
                icon.className = 'winner-icon';

                const crown = document.createElement('span');
                crown.textContent = '👑';

                winnerInfo.appendChild(crown);
                winnerInfo.appendChild(icon);
            } else {
                winnerInfo.textContent = isCurrent
                    ? 'Currently active'
                    : 'Results unavailable';
            }

            header.appendChild(info);
            header.appendChild(winnerInfo);

            const status = document.createElement('span');
            status.className = 'event-history-status';
            status.textContent = isCurrent ? 'LIVE' : 'VIEW EVENT';

            card.appendChild(header);
            card.appendChild(status);

            card.addEventListener('click', () => {
                openEvent(event, isCurrent);
            });

            return card;
        }

        async function loadEvents() {
            grid.innerHTML = '<p>Loading events...</p>';

            try {
                const [currentResponse, previousResponse] = await Promise.all([
                    fetch(`${API_BASE}/event/current`),
                    fetch(`${API_BASE}/events/previous`)
                ]);

                let currentEvent = null;
                let previousEvents = [];

                if (currentResponse.ok) {
                    const currentData = await currentResponse.json();
                    currentEvent = currentData.event || currentData;
                }

                if (previousResponse.ok) {
                    const previousData = await previousResponse.json();

                    previousEvents = Array.isArray(previousData)
                        ? previousData
                        : previousData.events || [];
                }

                grid.innerHTML = '';

                // Show the active event first.
                if (currentEvent) {
                    grid.appendChild(createEventCard(currentEvent, true));
                }

                // The API already returns previous events newest first.
                previousEvents.forEach(event => {
                    grid.appendChild(createEventCard(event));
                });

                if (!currentEvent && previousEvents.length === 0) {
                    grid.innerHTML = '<p>No events are currently available.</p>';
                }

            } catch (error) {
                console.error('Unable to load event history:', error);
                grid.innerHTML =
                    '<p>Unable to load events. Please try again later.</p>';
            }
        }

        closeBtn?.addEventListener('click', () => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });

        // Close the event modal when clicking its backdrop.
        modal.addEventListener('click', event => {
            if (event.target === modal) {
                modal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });

        loadEvents();
    }

    async function updateLiveStandings() {
        const API_URL = 'https://determined-kore-challengertrials-f861d4c5.koyeb.app/teams';
        const grid = document.querySelector('.teams-grid');
        if (!grid) return;
        
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('API request failed');
            
            const data = await response.json();
            
            data.sort((a, b) => b.total_score - a.total_score);
            
            data.forEach((team, index) => {
                const teamCard = document.querySelector(`.team-card-score.team-${team.team_id}`);
                
                if (teamCard) {
                    const oldCrown = teamCard.querySelector('.team-crown');
                    if (oldCrown) oldCrown.remove();

                    if (team.winner || team.is_winner || (team.team_id === 'blue' && team.total_score === 9171)) {
                        const crown = document.createElement('img');
                        crown.src = 'ct-crown.png';
                        crown.className = 'team-crown';
                        crown.alt = 'Champion Crown';
                        teamCard.prepend(crown);
                    }

                    teamCard.querySelector('.score-main').textContent = team.total_score.toLocaleString();
                    
                    const playerList = teamCard.querySelector('.player-list');
                    if (playerList && team.players) {
                        playerList.innerHTML = team.players.map(p => {
                            const pData = playerData.find(pd => pd.name.toLowerCase() === p.name.toLowerCase());
                            const uuid = p.uuid || (pData ? pData.uuid : 'steve');
                            const faceUrl = `https://mc-heads.net/avatar/${uuid}/24`;
                            return `
                                <div class="live-player-row">
                                    <img src="${faceUrl}" alt="${p.name}" class="live-player-face" onerror="this.src='https://mc-heads.net/avatar/steve/24'">
                                    <span class="${p.name.length > 12 ? 'long-name' : ''}">${p.name}: ${p.score.toLocaleString()}</span>
                                </div>
                            `;
                        }).join('');
                    }

                    grid.appendChild(teamCard);
                }
            });
        } catch (error) {
            console.warn('Live standings API error or not available. Sorting existing cards by static scores.');
            
            const cards = Array.from(grid.querySelectorAll('.team-card-score'));
            cards.sort((a, b) => {
                const scoreA = parseInt(a.querySelector('.score-main').textContent.replace(/,/g, '')) || 0;
                const scoreB = parseInt(b.querySelector('.score-main').textContent.replace(/,/g, '')) || 0;
                return scoreB - scoreA;
            });

            cards.forEach((card, index) => {
                const oldCrown = card.querySelector('.team-crown');
                if (oldCrown) oldCrown.remove();

                const teamName = card.querySelector('h3').textContent;
                if (teamName === "Pink Pilots") {
                    const crown = document.createElement('img');
                    crown.src = 'ct-crown.png';
                    crown.className = 'team-crown';
                    crown.alt = 'Champion Crown';
                    card.prepend(crown);
                }

                const playerList = card.querySelector('.player-list');
                if (playerList) {
                    const players = Array.from(playerList.querySelectorAll('p, .live-player-row'));
                    playerList.innerHTML = players.map(pElement => {
                        const text = pElement.textContent;
                        let name, score;
                        if (text.includes(':')) {
                            [name, score] = text.split(':').map(s => s.trim());
                        } else {
                            name = text.trim();
                            score = null;
                        }
                        
                        const pData = playerData.find(pd => pd.name.toLowerCase() === name.toLowerCase());
                        const uuid = pData ? pData.uuid : 'steve';
                        const faceUrl = `https://mc-heads.net/avatar/${uuid}/24`;
                        return `
                            <div class="live-player-row">
                                <img src="${faceUrl}" alt="${name}" class="live-player-face" onerror="this.src='https://mc-heads.net/avatar/steve/24'">
                                <span class="${name.length > 12 ? 'long-name' : ''}">${name}${score ? ': ' + score : ''}</span>
                            </div>
                        `;
                    }).join('');
                }
                
                grid.appendChild(card);
            });
        }
    }
});