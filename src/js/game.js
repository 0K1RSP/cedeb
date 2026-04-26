class Game {
  constructor() {
    this.data = null;
    this.computed = null;
    this.autoSaveInterval = null;
    this.passiveIncomeInterval = null;
    this.clickCount = 0;
  }

  init(data) {
    this.data = data;
    this.computed = data.computed;
    this.startAutoSave();
    this.startPassiveIncome();
    this.render();
  }

  update(newData) {
    this.data = newData;
    this.computed = newData.computed;
    this.render();
  }

  startAutoSave() {
    if (this.autoSaveInterval) clearInterval(this.autoSaveInterval);
    this.autoSaveInterval = setInterval(() => {
      this.save();
    }, 30000); // Save every 30 seconds
  }

  startPassiveIncome() {
    if (this.passiveIncomeInterval) clearInterval(this.passiveIncomeInterval);
    this.passiveIncomeInterval = setInterval(() => {
      if (this.computed && this.computed.passiveIncome > 0) {
        this.data.currency += this.computed.passiveIncome;
        this.data.totalCurrencyEarned += this.computed.passiveIncome;
        this.updateUI();
      }
    }, 1000); // Add passive income every second
  }

  async save() {
    try {
      await api.updateGame({
        currency: this.data.currency,
        totalCurrencyEarned: this.data.totalCurrencyEarned,
        clickCount: this.clickCount
      });
    } catch (err) {
      console.error('Save failed:', err);
    }
  }

  click() {
    if (!this.computed) return;

    const isCrit = Math.random() < this.computed.critChance;
    let gain = this.computed.clickPower;

    if (isCrit) {
      gain *= this.computed.critMultiplier;
    }

    this.data.currency += gain;
    this.data.totalCurrencyEarned += gain;
    this.clickCount++;

    this.showClickEffect(gain, isCrit);
    this.updateUI();
  }

  showClickEffect(gain, isCrit) {
    const container = document.getElementById('click-effects');
    const effect = document.createElement('div');
    effect.className = 'click-effect';
    effect.textContent = `+${Math.floor(gain)}`;
    effect.style.left = `${Math.random() * 100}px`;
    effect.style.color = isCrit ? '#f59e0b' : '#6366f1';
    effect.style.fontSize = isCrit ? '28px' : '20px';
    container.appendChild(effect);

    setTimeout(() => {
      effect.remove();
    }, 1000);
  }

  updateUI() {
    document.getElementById('currency').textContent = this.formatNumber(this.data.currency);
    document.getElementById('click-power-display').textContent = this.formatNumber(this.computed.clickPower);
    document.getElementById('stat-click-power').textContent = this.formatNumber(this.computed.clickPower);
    document.getElementById('stat-passive-income').textContent = `${this.formatNumber(this.computed.passiveIncome)}/s`;
    document.getElementById('stat-crit-chance').textContent = `${(this.computed.critChance * 100).toFixed(1)}%`;
    document.getElementById('stat-crit-mult').textContent = `x${this.computed.critMultiplier.toFixed(1)}`;
    document.getElementById('stat-luck').textContent = this.computed.luck.toFixed(2);

    // Update button states
    document.getElementById('prestige-btn').disabled = !this.data.canPrestige;
    document.getElementById('ascend-btn').disabled = !this.data.canAscend;
    document.getElementById('prestige-points').textContent = this.formatNumber(this.data.prestigePoints);
    document.getElementById('prestige-earned').textContent = this.formatNumber(this.data.prestigePointsEarned);
    document.getElementById('total-prestiges').textContent = this.data.totalPrestiges;
    document.getElementById('ascension-points').textContent = this.formatNumber(this.data.ascensionPoints);
    document.getElementById('ascension-earned').textContent = this.formatNumber(Math.floor(Math.sqrt(this.data.totalCurrencyEarned / 50000000)));
    document.getElementById('total-ascensions').textContent = this.data.totalAscensions;
  }

  formatNumber(num) {
    if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return Math.floor(num).toString();
  }

  render() {
    this.updateUI();
    this.renderPhone();
    this.renderShop();
    this.renderUpgrades();
    this.renderPets();
    this.renderQuests();
    this.renderEvents();
  }

  renderPhone() {
    const currentPhone = this.data.phonesOwned.find(p => p.phoneId === this.data.currentPhoneId);
    if (currentPhone) {
      document.getElementById('current-phone-name').textContent = currentPhone.name;
      document.getElementById('current-phone-rarity').textContent = currentPhone.rarity;
    }
  }

  renderShop() {
    const container = document.getElementById('phone-list');
    container.innerHTML = '';

    this.data.availablePhones.forEach(phone => {
      const card = document.createElement('div');
      card.className = 'phone-card';
      card.innerHTML = `
        <div class="phone-info">
          <h3>${phone.name}</h3>
          <div class="phone-stats">
            Click: ${phone.baseClickPower} | Idle: ${phone.basePassiveIncome}/s
          </div>
          <div class="phone-rarity ${phone.rarity}">${phone.rarity}</div>
        </div>
        <button class="buy-btn" data-phone-id="${phone.phoneId}" data-cost="${phone.unlockCost}">
          ${this.formatNumber(phone.unlockCost)} DC
        </button>
      `;
      container.appendChild(card);
    });

    // Also render owned phones for equipping
    this.data.phonesOwned.forEach(phone => {
      if (phone.phoneId === this.data.currentPhoneId) return;
      const card = document.createElement('div');
      card.className = 'phone-card';
      card.innerHTML = `
        <div class="phone-info">
          <h3>${phone.name}</h3>
          <div class="phone-stats">
            Click: ${phone.baseClickPower} | Idle: ${phone.basePassiveIncome}/s
          </div>
          <div class="phone-rarity ${phone.rarity}">${phone.rarity}</div>
        </div>
        <button class="equip-btn" data-phone-id="${phone.phoneId}">Equip</button>
      `;
      container.appendChild(card);
    });

    // Add event listeners
    container.querySelectorAll('.buy-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const phoneId = btn.dataset.phoneId;
        const cost = parseInt(btn.dataset.cost);
        if (this.data.currency < cost) return;
        btn.disabled = true;
        try {
          const result = await api.buyPhone(phoneId);
          this.update(result.data);
          this.renderShop();
        } catch (err) {
          alert(err.message);
          btn.disabled = false;
        }
      });
    });

    container.querySelectorAll('.equip-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const phoneId = btn.dataset.phoneId;
        try {
          const result = await api.equipPhone(phoneId);
          this.data.currentPhoneId = result.currentPhoneId;
          this.computed = result.computed;
          this.render();
          this.renderShop();
        } catch (err) {
          alert(err.message);
        }
      });
    });
  }

  renderUpgrades() {
    const container = document.getElementById('upgrade-list');
    container.innerHTML = '';

    const upgrades = [
      { type: 'globalClick', name: 'Click Power', desc: '+10% click power' },
      { type: 'globalIdle', name: 'Passive Income', desc: '+10% passive income' },
      { type: 'luck', name: 'Luck', desc: '+5% luck' },
      { type: 'critChance', name: 'Crit Chance', desc: '+2% crit chance' },
      { type: 'critMult', name: 'Crit Multiplier', desc: '+10% crit multiplier' }
    ];

    upgrades.forEach(upgrade => {
      const level = this.data.upgrades[upgrade.type] || 0;
      const cost = this.data.upgradeCosts[upgrade.type];

      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-info">
          <h3>${upgrade.name} (Level ${level})</h3>
          <div class="upgrade-desc">${upgrade.desc}</div>
        </div>
        <button class="buy-btn" data-type="${upgrade.type}" data-cost="${cost}">
          ${this.formatNumber(cost)} DC
        </button>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll('.buy-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const type = btn.dataset.type;
        const cost = parseInt(btn.dataset.cost);
        if (this.data.currency < cost) return;
        btn.disabled = true;
        try {
          const result = await api.buyUpgrade(type);
          this.update(result.data);
          this.renderUpgrades();
        } catch (err) {
          alert(err.message);
          btn.disabled = false;
        }
      });
    });
  }

  renderPets() {
    const container = document.getElementById('owned-pets');
    container.innerHTML = '';

    this.data.petsOwned.forEach(pet => {
      const card = document.createElement('div');
      card.className = 'pet-card';
      const effects = [];
      if (pet.effects.clickMultiplier) effects.push(`Click +${(pet.effects.clickMultiplier * 100).toFixed(0)}%`);
      if (pet.effects.passiveMultiplier) effects.push(`Idle +${(pet.effects.passiveMultiplier * 100).toFixed(0)}%`);
      if (pet.effects.luckBonus) effects.push(`Luck +${pet.effects.luckBonus}`);
      if (pet.effects.critChanceBonus) effects.push(`Crit +${(pet.effects.critChanceBonus * 100).toFixed(0)}%`);
      card.innerHTML = `
        <div class="pet-info">
          <h3 class="pet-rarity ${pet.rarity}">${pet.name}</h3>
          <div class="pet-stats">${effects.join(' | ')}</div>
        </div>
      `;
      container.appendChild(card);
    });

    document.getElementById('buy-pet-crate').disabled = this.data.currency < 5000;
  }

  renderQuests() {
    const container = document.getElementById('quest-list');
    container.innerHTML = '';

    this.data.questsProgress.forEach(quest => {
      const card = document.createElement('div');
      card.className = `quest-card ${quest.completed ? 'completed' : ''} ${quest.claimed ? 'claimed' : ''}`;
      const progress = Math.min(100, (quest.current / quest.target) * 100);
      card.innerHTML = `
        <div class="quest-info">
          <h3>Quest ${quest.questId}</h3>
          <div class="quest-desc">Progress: ${this.formatNumber(quest.current)} / ${this.formatNumber(quest.target)}</div>
          <div class="quest-progress">
            <div class="quest-progress-bar" style="width: ${progress}%"></div>
          </div>
        </div>
        <button class="claim-btn" data-quest-id="${quest.questId}" ${!quest.completed || quest.claimed ? 'disabled' : ''}>
          ${quest.claimed ? 'Claimed' : 'Claim'}
        </button>
      `;
      container.appendChild(card);
    });

    container.querySelectorAll('.claim-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const questId = btn.dataset.questId;
        try {
          const result = await api.claimQuest(questId);
          this.update(result.data);
          this.renderQuests();
        } catch (err) {
          alert(err.message);
        }
      });
    });
  }

  renderEvents() {
    const banner = document.getElementById('events-banner');
    const eventText = document.getElementById('event-text');

    if (this.data.activeEvents && this.data.activeEvents.length > 0) {
      banner.style.display = 'block';
      const event = this.data.activeEvents[0];
      eventText.textContent = `${event.name}: x${event.multiplier}`;
    } else {
      banner.style.display = 'none';
    }
  }
}

const game = new Game();
