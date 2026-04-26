let currentUser = null;
let currentTab = 'shop';
let leaderboardType = 'currency';

// Auth screen
const authScreen = document.getElementById('auth-screen');
const authForm = document.getElementById('auth-form');
const authSubmit = document.getElementById('auth-submit');
const authError = document.getElementById('auth-error');
const emailGroup = document.getElementById('email-group');

document.querySelectorAll('#auth-screen .tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#auth-screen .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const isSignup = btn.dataset.tab === 'signup';
    emailGroup.style.display = isSignup ? 'block' : 'none';
    authSubmit.textContent = isSignup ? 'Sign Up' : 'Login';
  });
});

authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authError.textContent = '';

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const email = document.getElementById('email').value;
  const isSignup = authSubmit.textContent === 'Sign Up';

  authSubmit.disabled = true;

  try {
    if (isSignup) {
      const result = await api.signup(username, password, email);
      api.setToken(result.token);
      currentUser = result.user;
      showGameScreen();
    } else {
      const result = await api.login(username, password);
      api.setToken(result.token);
      currentUser = result.user;
      showGameScreen();
    }
  } catch (err) {
    authError.textContent = err.message;
  } finally {
    authSubmit.disabled = false;
  }
});

function showGameScreen() {
  authScreen.style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';

  if (currentUser.isAdmin) {
    document.getElementById('admin-btn').style.display = 'block';
  }

  loadGameData();
}

async function loadGameData() {
  try {
    const result = await api.getGameData();
    game.init(result.data);
  } catch (err) {
    alert(err.message);
  }
}

// Click button
document.getElementById('click-btn').addEventListener('click', () => {
  game.click();
});

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
  try {
    await api.logout();
  } catch (err) {
    console.error(err);
  }
  api.setToken(null);
  location.reload();
});

// Admin button
document.getElementById('admin-btn').addEventListener('click', () => {
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById('admin-screen').style.display = 'block';
  loadAdminUsers();
});

document.getElementById('admin-back-btn').addEventListener('click', () => {
  document.getElementById('admin-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'block';
});

// Game tabs
document.querySelectorAll('.tabs .tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const parent = btn.closest('.tabs');
    parent.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const tabId = btn.dataset.tab;
    const tabContent = document.getElementById(`tab-${tabId}`);
    if (tabContent) {
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tabContent.classList.add('active');
    }

    if (tabId === 'leaderboard') {
      loadLeaderboard();
    }
  });
});

// Buy pet crate
document.getElementById('buy-pet-crate').addEventListener('click', async () => {
  try {
    const result = await api.buyPetCrate();
    game.update(result.data);
    game.renderPets();
    alert(`You got ${result.pet.name} (${result.pet.rarity})!`);
  } catch (err) {
    alert(err.message);
  }
});

// Prestige
document.getElementById('prestige-btn').addEventListener('click', async () => {
  if (!confirm('Are you sure you want to prestige? This will reset your progress!')) return;
  try {
    const result = await api.prestige();
    game.update(result.data);
    game.render();
    alert(`Prestige! You earned ${result.prestigePointsEarned} prestige points!`);
  } catch (err) {
    alert(err.message);
  }
});

// Ascend
document.getElementById('ascend-btn').addEventListener('click', async () => {
  if (!confirm('Are you sure you want to ascend? This is a deeper reset!')) return;
  try {
    const result = await api.ascend();
    game.update(result.data);
    game.render();
    alert(`Ascension! You earned ${result.ascensionPointsEarned} ascension points!`);
  } catch (err) {
    alert(err.message);
  }
});

// Leaderboard filters
document.querySelectorAll('.leaderboard-filters .filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.leaderboard-filters .filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    leaderboardType = btn.dataset.type;
    loadLeaderboard();
  });
});

async function loadLeaderboard() {
  try {
    const result = await api.getLeaderboard(leaderboardType);
    const container = document.getElementById('leaderboard-list');
    container.innerHTML = '';

    result.data.forEach((entry, index) => {
      const card = document.createElement('div');
      card.className = 'leaderboard-item';
      const rankClass = index < 3 ? 'top-3' : '';
      card.innerHTML = `
        <div class="leaderboard-rank ${rankClass}">#${index + 1}</div>
        <div class="leaderboard-username">${entry.username}</div>
        <div class="leaderboard-score">${game.formatNumber(
          leaderboardType === 'currency' ? entry.bestCurrency :
          leaderboardType === 'prestige' ? entry.bestPrestigePoints :
          entry.bestAscensionPoints
        )}</div>
      `;
      container.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

// Admin tabs
document.querySelectorAll('.admin-tabs .tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.admin-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const tabId = btn.dataset.tab;
    document.querySelectorAll('.admin-tab-content').forEach(c => c.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');

    if (tabId === 'admin-users') {
      loadAdminUsers();
    } else if (tabId === 'admin-events') {
      loadAdminEvents();
    }
  });
});

async function loadAdminUsers() {
  try {
    const result = await api.getAllUsers();
    const container = document.getElementById('admin-users-list');
    container.innerHTML = '';

    result.data.forEach(user => {
      const card = document.createElement('div');
      card.className = 'admin-item';
      card.innerHTML = `
        <div class="admin-user-info">
          <h3>${user.username}</h3>
          <div class="admin-user-meta">
            ID: ${user._id} | Admin: ${user.isAdmin ? 'Yes' : 'No'} | Banned: ${user.isBanned ? 'Yes' : 'No'}
          </div>
        </div>
        <div class="admin-actions">
          <button class="btn-secondary" data-action="view" data-id="${user._id}">View</button>
          <button class="btn-danger" data-action="ban" data-id="${user._id}">${user.isBanned ? 'Unban' : 'Ban'}</button>
          <button class="btn-danger" data-action="delete" data-id="${user._id}">Delete</button>
        </div>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll('.btn-secondary').forEach(btn => {
      btn.addEventListener('click', async () => {
        const userId = btn.dataset.id;
        try {
          const result = await api.getUserById(userId);
          const data = result.gameData;
          alert(`User: ${result.user.username}\nCurrency: ${data.currency}\nPrestige Points: ${data.prestigePoints}\nAscension Points: ${data.ascensionPoints}`);
        } catch (err) {
          alert(err.message);
        }
      });
    });

    container.querySelectorAll('.btn-danger').forEach(btn => {
      btn.addEventListener('click', async () => {
        const userId = btn.dataset.id;
        const action = btn.dataset.action;

        if (action === 'delete') {
          if (!confirm('Are you sure you want to delete this user?')) return;
          try {
            await api.deleteUser(userId);
            loadAdminUsers();
          } catch (err) {
            alert(err.message);
          }
        } else if (action === 'ban') {
          try {
            await api.updateUser(userId, { isBanned: true });
            loadAdminUsers();
          } catch (err) {
            alert(err.message);
          }
        }
      });
    });
  } catch (err) {
    console.error(err);
  }
}

async function loadAdminEvents() {
  try {
    const result = await api.getAllEvents();
    const container = document.getElementById('admin-events-list');
    container.innerHTML = '';

    result.data.forEach(event => {
      const card = document.createElement('div');
      card.className = 'admin-item';
      card.innerHTML = `
        <div class="admin-event-info">
          <h3>${event.name}</h3>
          <div class="admin-event-meta">
            Type: ${event.type} | Multiplier: x${event.multiplier} | Active: ${event.isActive ? 'Yes' : 'No'}
          </div>
        </div>
        <div class="admin-actions">
          <button class="btn-secondary" data-action="toggle" data-id="${event._id}">${event.isActive ? 'Deactivate' : 'Activate'}</button>
        </div>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll('.btn-secondary').forEach(btn => {
      btn.addEventListener('click', async () => {
        const eventId = btn.dataset.id;
        try {
          await api.toggleEvent(eventId);
          loadAdminEvents();
        } catch (err) {
          alert(err.message);
        }
      });
    });
  } catch (err) {
    console.error(err);
  }
}

document.getElementById('create-event-btn').addEventListener('click', () => {
  const name = prompt('Event name:');
  if (!name) return;

  const type = prompt('Event type (clickBoost, idleBoost, luckBoost, currencyRain, globalMultiplier):');
  if (!type) return;

  const multiplier = parseFloat(prompt('Multiplier (e.g., 2 for x2):'));
  if (isNaN(multiplier)) return;

  const duration = parseInt(prompt('Duration in minutes:'));
  if (isNaN(duration)) return;

  const isGlobal = confirm('Is this a global event?');

  api.createEvent({ name, type, multiplier, durationMinutes: duration, isGlobal })
    .then(() => loadAdminEvents())
    .catch(err => alert(err.message));
});

// Check for existing token on load
window.addEventListener('load', async () => {
  const token = localStorage.getItem('token');
  if (token) {
    api.setToken(token);
    try {
      const result = await api.me();
      currentUser = result.user;
      showGameScreen();
    } catch (err) {
      localStorage.removeItem('token');
    }
  }
});
