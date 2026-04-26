const API_URL = process.env.API_URL || 'https://ggbg-48ay.onrender.com';

class API {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }

  async request(endpoint, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        this.setToken(null);
        window.location.reload();
      }
      throw new Error(data.message || 'Request failed');
    }

    return data;
  }

  async signup(username, password, email) {
    const body = { username, password };
    if (email) body.email = email;
    return this.request('/auth/signup', { method: 'POST', body: JSON.stringify(body) });
  }

  async login(username, password) {
    return this.request('/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
  }

  async me() {
    return this.request('/auth/me');
  }

  async logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  async getGameData() {
    return this.request('/game/data');
  }

  async updateGame(data) {
    return this.request('/game/update', { method: 'POST', body: JSON.stringify(data) });
  }

  async buyPhone(phoneId) {
    return this.request('/game/buy/phone', { method: 'POST', body: JSON.stringify({ phoneId }) });
  }

  async equipPhone(phoneId) {
    return this.request('/game/equip/phone', { method: 'POST', body: JSON.stringify({ phoneId }) });
  }

  async buyUpgrade(type) {
    return this.request('/game/buy/upgrade', { method: 'POST', body: JSON.stringify({ type }) });
  }

  async buyPetCrate() {
    return this.request('/game/buy/pet-crate', { method: 'POST', body: JSON.stringify({}) });
  }

  async prestige() {
    return this.request('/game/prestige', { method: 'POST', body: JSON.stringify({}) });
  }

  async ascend() {
    return this.request('/game/ascend', { method: 'POST', body: JSON.stringify({}) });
  }

  async claimQuest(questId) {
    return this.request('/game/claim-quest', { method: 'POST', body: JSON.stringify({ questId }) });
  }

  async getLeaderboard(type = 'currency') {
    return this.request(`/game/leaderboard?type=${type}`);
  }

  async getAllUsers() {
    return this.request('/admin/users');
  }

  async getUserById(id) {
    return this.request(`/admin/user/${id}`);
  }

  async updateUser(id, data) {
    return this.request(`/admin/user/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  }

  async givePet(userId, petId) {
    return this.request(`/admin/user/${userId}/give-pet`, { method: 'POST', body: JSON.stringify({ petId }) });
  }

  async givePhone(userId, phoneId) {
    return this.request(`/admin/user/${userId}/give-phone`, { method: 'POST', body: JSON.stringify({ phoneId }) });
  }

  async deleteUser(id) {
    return this.request(`/admin/user/${id}`, { method: 'DELETE' });
  }

  async getAllEvents() {
    return this.request('/admin/events');
  }

  async createEvent(eventData) {
    return this.request('/admin/events', { method: 'POST', body: JSON.stringify(eventData) });
  }

  async toggleEvent(id) {
    return this.request(`/admin/events/${id}/toggle`, { method: 'POST', body: JSON.stringify({}) });
  }
}

const api = new API();
