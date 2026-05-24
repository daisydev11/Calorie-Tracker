/* ========================================
   CalTrack — Application Logic
   ======================================== */

(function () {
  'use strict';

  // ──── Constants & Config ────
  const STORAGE_PREFIX = 'caltrack_';
  const DEFAULT_GOALS = {
    calories: 2000,
    protein: 150,
    carbs: 250,
    fat: 65,
    water: 8,
  };

  const QUICK_ADD_ITEMS = [
    { name: 'Banana', emoji: '🍌', calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
    { name: 'Chicken Breast', emoji: '🍗', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { name: 'Rice (1 cup)', emoji: '🍚', calories: 206, protein: 4.3, carbs: 45, fat: 0.4 },
    { name: 'Egg', emoji: '🥚', calories: 78, protein: 6, carbs: 0.6, fat: 5 },
    { name: 'Apple', emoji: '🍎', calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
    { name: 'Oatmeal', emoji: '🥣', calories: 154, protein: 5, carbs: 27, fat: 2.6 },
    { name: 'Greek Yogurt', emoji: '🥛', calories: 100, protein: 17, carbs: 6, fat: 0.7 },
    { name: 'Avocado', emoji: '🥑', calories: 240, protein: 3, carbs: 13, fat: 22 },
    { name: 'Salmon', emoji: '🐟', calories: 208, protein: 20, carbs: 0, fat: 13 },
  ];

  // ──── State ────
  let currentDate = new Date();
  let selectedMeal = 'breakfast';

  // ──── DOM Refs ────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const dom = {
    prevDay: $('#prevDay'),
    nextDay: $('#nextDay'),
    dateDisplay: $('#dateDisplay'),
    historyBtn: $('#historyBtn'),
    settingsBtn: $('#settingsBtn'),

    ringProgress: $('#ringProgress'),
    ringCalories: $('#ringCalories'),
    ringRemaining: $('#ringRemaining'),

    proteinValue: $('#proteinValue'),
    carbsValue: $('#carbsValue'),
    fatValue: $('#fatValue'),
    proteinBar: $('#proteinBar'),
    carbsBar: $('#carbsBar'),
    fatBar: $('#fatBar'),

    breakfastItems: $('#breakfastItems'),
    lunchItems: $('#lunchItems'),
    dinnerItems: $('#dinnerItems'),
    snacksItems: $('#snacksItems'),
    breakfastCalories: $('#breakfastCalories'),
    lunchCalories: $('#lunchCalories'),
    dinnerCalories: $('#dinnerCalories'),
    snacksCalories: $('#snacksCalories'),

    waterGlasses: $('#waterGlasses'),
    waterCount: $('#waterCount'),

    fabAdd: $('#fabAdd'),

    addFoodModal: $('#addFoodModal'),
    addFoodForm: $('#addFoodForm'),
    modalClose: $('#modalClose'),
    mealSelectGroup: $('#mealSelectGroup'),
    quickAddGrid: $('#quickAddGrid'),
    foodName: $('#foodName'),
    foodCalories: $('#foodCalories'),
    foodServing: $('#foodServing'),
    foodProtein: $('#foodProtein'),
    foodCarbs: $('#foodCarbs'),
    foodFat: $('#foodFat'),

    settingsModal: $('#settingsModal'),
    settingsForm: $('#settingsForm'),
    settingsClose: $('#settingsClose'),
    goalCalories: $('#goalCalories'),
    goalProtein: $('#goalProtein'),
    goalCarbs: $('#goalCarbs'),
    goalFat: $('#goalFat'),
    goalWater: $('#goalWater'),
    clearDataBtn: $('#clearDataBtn'),

    historyModal: $('#historyModal'),
    historyClose: $('#historyClose'),
    historyChart: $('#historyChart'),
    historyList: $('#historyList'),

    toastContainer: $('#toastContainer'),
  };

  // ──── Helpers ────
  function dateKey(date) {
    const d = date || currentDate;
    return d.toISOString().split('T')[0]; // YYYY-MM-DD
  }

  function isToday(date) {
    const today = new Date();
    return dateKey(date) === dateKey(today);
  }

  function formatDateDisplay(date) {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    if (dateKey(date) === dateKey(today)) return '📅 Today';
    if (dateKey(date) === dateKey(yesterday)) return '📅 Yesterday';
    if (dateKey(date) === dateKey(tomorrow)) return '📅 Tomorrow';

    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }

  // ──── Storage ────
  function getGoals() {
    const raw = localStorage.getItem(STORAGE_PREFIX + 'goals');
    return raw ? JSON.parse(raw) : { ...DEFAULT_GOALS };
  }

  function saveGoals(goals) {
    localStorage.setItem(STORAGE_PREFIX + 'goals', JSON.stringify(goals));
  }

  function getDayData(date) {
    const key = STORAGE_PREFIX + 'day_' + dateKey(date);
    const raw = localStorage.getItem(key);
    return raw
      ? JSON.parse(raw)
      : { meals: { breakfast: [], lunch: [], dinner: [], snacks: [] }, water: 0 };
  }

  function saveDayData(date, data) {
    const key = STORAGE_PREFIX + 'day_' + dateKey(date);
    localStorage.setItem(key, JSON.stringify(data));
  }

  function clearDayData(date) {
    const key = STORAGE_PREFIX + 'day_' + dateKey(date);
    localStorage.removeItem(key);
  }

  // ──── Calculations ────
  function calcDayTotals(data) {
    let totalCal = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0;
    for (const mealType of ['breakfast', 'lunch', 'dinner', 'snacks']) {
      for (const item of data.meals[mealType]) {
        totalCal += item.calories || 0;
        totalProtein += item.protein || 0;
        totalCarbs += item.carbs || 0;
        totalFat += item.fat || 0;
      }
    }
    return { totalCal, totalProtein, totalCarbs, totalFat };
  }

  function calcMealCalories(items) {
    return items.reduce((sum, item) => sum + (item.calories || 0), 0);
  }

  // ──── UI: Date Navigation ────
  function updateDateDisplay() {
    dom.dateDisplay.textContent = formatDateDisplay(currentDate);
    dom.dateDisplay.classList.toggle('is-today', isToday(currentDate));
  }

  function navigateDay(offset) {
    currentDate.setDate(currentDate.getDate() + offset);
    updateDateDisplay();
    renderAll();
  }

  // ──── UI: Progress Ring ────
  function updateProgressRing(consumed, goal) {
    const circumference = 2 * Math.PI * 85; // radius = 85
    const progress = Math.min(consumed / goal, 1.25); // cap at 125%
    const offset = circumference - progress * circumference;
    const isOver = consumed > goal;

    dom.ringProgress.style.strokeDasharray = circumference;
    dom.ringProgress.style.strokeDashoffset = offset;
    dom.ringProgress.classList.toggle('over', isOver);

    // Animate calories number
    animateNumber(dom.ringCalories, consumed);
    dom.ringCalories.classList.toggle('over', isOver);

    const remaining = goal - consumed;
    if (remaining >= 0) {
      dom.ringRemaining.textContent = `${remaining} left`;
      dom.ringRemaining.classList.remove('over');
    } else {
      dom.ringRemaining.textContent = `${Math.abs(remaining)} over`;
      dom.ringRemaining.classList.add('over');
    }
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const diff = target - current;
    const duration = 600;
    const startTime = performance.now();

    function step(timestamp) {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const value = Math.round(current + diff * eased);
      el.textContent = value;
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // ──── UI: Macros ────
  function updateMacros(totals, goals) {
    dom.proteinValue.textContent = `${Math.round(totals.totalProtein)}g`;
    dom.carbsValue.textContent = `${Math.round(totals.totalCarbs)}g`;
    dom.fatValue.textContent = `${Math.round(totals.totalFat)}g`;

    const pPct = Math.min((totals.totalProtein / goals.protein) * 100, 100);
    const cPct = Math.min((totals.totalCarbs / goals.carbs) * 100, 100);
    const fPct = Math.min((totals.totalFat / goals.fat) * 100, 100);

    dom.proteinBar.style.width = `${pPct}%`;
    dom.carbsBar.style.width = `${cPct}%`;
    dom.fatBar.style.width = `${fPct}%`;
  }

  // ──── UI: Meal Items ────
  function renderMealItems(mealType, items) {
    const container = dom[mealType + 'Items'];
    const calLabel = dom[mealType + 'Calories'];

    if (items.length === 0) {
      container.innerHTML = `
        <div class="empty-meal">
          <span class="empty-icon">+</span>
          <span class="empty-text">Add your first ${mealType === 'snacks' ? 'snack' : 'meal'}</span>
        </div>`;
    } else {
      container.innerHTML = items
        .map(
          (item, idx) => `
        <div class="food-item" data-meal="${mealType}" data-index="${idx}">
          <div class="food-info">
            <span class="food-name">${escapeHtml(item.name)}</span>
            <div class="food-meta">
              ${item.serving ? `<span>${escapeHtml(item.serving)}</span>` : ''}
              ${item.protein ? `<span>P: ${item.protein}g</span>` : ''}
              ${item.carbs ? `<span>C: ${item.carbs}g</span>` : ''}
              ${item.fat ? `<span>F: ${item.fat}g</span>` : ''}
            </div>
          </div>
          <div class="food-actions">
            <span class="food-kcal">${item.calories} kcal</span>
            <button class="food-delete" data-meal="${mealType}" data-index="${idx}" aria-label="Delete ${escapeHtml(item.name)}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>`
        )
        .join('');
    }

    const total = calcMealCalories(items);
    calLabel.textContent = `${total} kcal`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ──── UI: Water ────
  function renderWater(dayData, goals) {
    const waterGoal = goals.water || 8;
    const filled = dayData.water || 0;

    dom.waterGlasses.innerHTML = '';
    for (let i = 0; i < waterGoal; i++) {
      const glass = document.createElement('div');
      glass.className = 'water-glass' + (i < filled ? ' filled' : '');
      glass.dataset.index = i;
      glass.setAttribute('aria-label', `Glass ${i + 1}`);
      dom.waterGlasses.appendChild(glass);
    }

    dom.waterCount.textContent = `${filled} / ${waterGoal} glasses`;
  }

  // ──── UI: Quick Add ────
  function renderQuickAdd() {
    dom.quickAddGrid.innerHTML = QUICK_ADD_ITEMS.map(
      (item, idx) => `
      <div class="quick-add-chip" data-quick-index="${idx}">
        <span class="chip-emoji">${item.emoji}</span>
        <span class="chip-name">${item.name}</span>
        <span class="chip-cal">${item.calories} kcal</span>
      </div>`
    ).join('');
  }

  // ──── UI: History ────
  function renderHistory() {
    const goals = getGoals();
    const today = new Date();
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const data = getDayData(d);
      const totals = calcDayTotals(data);
      days.push({
        date: d,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        fullLabel: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
        calories: totals.totalCal,
        isToday: isToday(d),
      });
    }

    const maxCal = Math.max(goals.calories, ...days.map((d) => d.calories), 100);

    // Chart bars
    dom.historyChart.innerHTML = days
      .map(
        (day) => `
      <div class="history-bar-wrapper">
        <span class="history-bar-value">${day.calories}</span>
        <div class="history-bar-track">
          <div class="history-bar-fill ${day.calories > goals.calories ? 'over' : ''}" style="height: ${(day.calories / maxCal) * 100}%"></div>
        </div>
        <span class="history-bar-label">${day.label}</span>
      </div>`
      )
      .join('');

    // Day list
    dom.historyList.innerHTML = days
      .map(
        (day) => `
      <div class="history-day ${day.isToday ? 'today' : ''}">
        <div>
          <div class="history-day-name">${day.fullLabel}</div>
        </div>
        <span class="history-day-cals">${day.calories} kcal</span>
      </div>`
      )
      .join('');
  }

  // ──── Render All ────
  function renderAll() {
    const dayData = getDayData(currentDate);
    const goals = getGoals();
    const totals = calcDayTotals(dayData);

    updateDateDisplay();
    updateProgressRing(totals.totalCal, goals.calories);
    updateMacros(totals, goals);

    for (const meal of ['breakfast', 'lunch', 'dinner', 'snacks']) {
      renderMealItems(meal, dayData.meals[meal]);
    }

    renderWater(dayData, goals);
  }

  // ──── Modal Helpers ────
  function openModal(modalEl) {
    modalEl.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(modalEl) {
    modalEl.classList.remove('active');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    closeModal(dom.addFoodModal);
    closeModal(dom.settingsModal);
    closeModal(dom.historyModal);
  }

  // ──── Toast ────
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 3200);
  }

  // ──── Add Food Logic ────
  function addFood(mealType, foodItem) {
    const dayData = getDayData(currentDate);
    dayData.meals[mealType].push(foodItem);
    saveDayData(currentDate, dayData);
    renderAll();
    showToast(`Added ${foodItem.name} to ${mealType}`);
  }

  function deleteFood(mealType, index) {
    const dayData = getDayData(currentDate);
    const removed = dayData.meals[mealType].splice(index, 1);
    saveDayData(currentDate, dayData);
    renderAll();
    if (removed.length) showToast(`Removed ${removed[0].name}`, 'error');
  }

  // ──── Event Listeners ────
  function initEvents() {
    // Date navigation
    dom.prevDay.addEventListener('click', () => navigateDay(-1));
    dom.nextDay.addEventListener('click', () => navigateDay(1));
    dom.dateDisplay.addEventListener('click', () => {
      currentDate = new Date();
      updateDateDisplay();
      renderAll();
    });

    // FAB & Add Food buttons
    dom.fabAdd.addEventListener('click', () => {
      selectedMeal = 'breakfast';
      updateMealSelectUI();
      dom.addFoodForm.reset();
      openModal(dom.addFoodModal);
      dom.foodName.focus();
    });

    document.querySelectorAll('.add-food-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMeal = btn.dataset.meal;
        updateMealSelectUI();
        dom.addFoodForm.reset();
        openModal(dom.addFoodModal);
        dom.foodName.focus();
      });
    });

    // Meal select buttons in modal
    dom.mealSelectGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.meal-select-btn');
      if (!btn) return;
      selectedMeal = btn.dataset.meal;
      updateMealSelectUI();
    });

    // Quick add chips
    dom.quickAddGrid.addEventListener('click', (e) => {
      const chip = e.target.closest('.quick-add-chip');
      if (!chip) return;
      const idx = parseInt(chip.dataset.quickIndex);
      const item = QUICK_ADD_ITEMS[idx];
      addFood(selectedMeal, {
        name: item.name,
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fat: item.fat,
        serving: '',
      });
      closeModal(dom.addFoodModal);
    });

    // Add food form submit
    dom.addFoodForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = dom.foodName.value.trim();
      const calories = parseInt(dom.foodCalories.value) || 0;

      if (!name || calories <= 0) {
        showToast('Please enter a name and calories', 'error');
        return;
      }

      addFood(selectedMeal, {
        name,
        calories,
        protein: parseFloat(dom.foodProtein.value) || 0,
        carbs: parseFloat(dom.foodCarbs.value) || 0,
        fat: parseFloat(dom.foodFat.value) || 0,
        serving: dom.foodServing.value.trim(),
      });

      dom.addFoodForm.reset();
      closeModal(dom.addFoodModal);
    });

    // Delete food items (event delegation on meals section)
    document.getElementById('mealsSection').addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.food-delete');
      if (!deleteBtn) return;
      const meal = deleteBtn.dataset.meal;
      const index = parseInt(deleteBtn.dataset.index);
      deleteFood(meal, index);
    });

    // Water glasses
    dom.waterGlasses.addEventListener('click', (e) => {
      const glass = e.target.closest('.water-glass');
      if (!glass) return;
      const idx = parseInt(glass.dataset.index);
      const dayData = getDayData(currentDate);
      const goals = getGoals();

      // Toggle: if clicking last filled glass, unfill it; otherwise fill up to clicked
      if (idx < dayData.water) {
        dayData.water = idx;
      } else {
        dayData.water = idx + 1;
      }

      saveDayData(currentDate, dayData);
      renderWater(dayData, goals);
    });

    // Modal close buttons
    dom.modalClose.addEventListener('click', () => closeModal(dom.addFoodModal));
    dom.settingsClose.addEventListener('click', () => closeModal(dom.settingsModal));
    dom.historyClose.addEventListener('click', () => closeModal(dom.historyModal));

    // Close modals on overlay click
    [dom.addFoodModal, dom.settingsModal, dom.historyModal].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // ESC key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // Settings
    dom.settingsBtn.addEventListener('click', () => {
      const goals = getGoals();
      dom.goalCalories.value = goals.calories;
      dom.goalProtein.value = goals.protein;
      dom.goalCarbs.value = goals.carbs;
      dom.goalFat.value = goals.fat;
      dom.goalWater.value = goals.water;
      openModal(dom.settingsModal);
    });

    dom.settingsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const goals = {
        calories: parseInt(dom.goalCalories.value) || DEFAULT_GOALS.calories,
        protein: parseInt(dom.goalProtein.value) || DEFAULT_GOALS.protein,
        carbs: parseInt(dom.goalCarbs.value) || DEFAULT_GOALS.carbs,
        fat: parseInt(dom.goalFat.value) || DEFAULT_GOALS.fat,
        water: parseInt(dom.goalWater.value) || DEFAULT_GOALS.water,
      };
      saveGoals(goals);
      closeModal(dom.settingsModal);
      renderAll();
      showToast('Settings saved');
    });

    dom.clearDataBtn.addEventListener('click', () => {
      if (confirm('Clear all data for ' + formatDateDisplay(currentDate) + '?')) {
        clearDayData(currentDate);
        renderAll();
        showToast('Day data cleared', 'error');
      }
    });

    // History
    dom.historyBtn.addEventListener('click', () => {
      renderHistory();
      openModal(dom.historyModal);
    });
  }

  function updateMealSelectUI() {
    dom.mealSelectGroup.querySelectorAll('.meal-select-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.meal === selectedMeal);
    });
  }

  // ──── Init ────
  function init() {
    updateDateDisplay();
    renderQuickAdd();
    renderAll();
    initEvents();
  }

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
