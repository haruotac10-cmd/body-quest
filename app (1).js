const STORAGE_KEY = "body_quest_pfc_v2";

let state = {
  selectedDate: getTodayStr(),
  isTrainingDay: true,
  apiKey: "",
  profile: {
    gender: "male",
    age: 20,
    height: 173,
    weight: 68,
    activity: 1.725,
    goal: "athlete_recomp",
    targetKcal: 2600,
    targetP: 145,
    targetF: 55,
    targetC: 380,
    trainCarbBonus: 75
  },
  logs: {},
  presets: [...DEFAULT_PRESETS]
};

let latestAiParsed = null;

function getTodayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = { ...state, ...parsed, profile: { ...state.profile, ...(parsed.profile || {}) } };
      if (state.apiKey) {
        state.apiKey = state.apiKey.trim();
      }
    }
  } catch (e) {
    console.error("Failed to load state", e);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function calcKcal(p, f, c) {
  return Math.round(p * 4 + f * 9 + c * 4);
}

function getActiveTargets() {
  const base = state.profile;
  const bonusC = state.isTrainingDay ? Number(base.trainCarbBonus || 0) : 0;
  const p = Number(base.targetP);
  const f = Number(base.targetF);
  const c = Number(base.targetC) + bonusC;
  const kcal = Number(base.targetKcal) + bonusC * 4;
  return { p, f, c, kcal };
}

function getDayLogs(dateStr = state.selectedDate) {
  return state.logs[dateStr] || [];
}

function addMealToLog(meal) {
  if (!state.logs[state.selectedDate]) state.logs[state.selectedDate] = [];
  state.logs[state.selectedDate].push({
    id: Date.now().toString(),
    name: meal.name,
    p: Number(meal.p),
    f: Number(meal.f),
    c: Number(meal.c),
    kcal: meal.kcal ? Number(meal.kcal) : calcKcal(meal.p, meal.f, meal.c)
  });
  saveState();
  renderAll();
}

function deleteMeal(id) {
  const list = getDayLogs();
  state.logs[state.selectedDate] = list.filter(m => m.id !== id);
  saveState();
  renderAll();
}

function renderAll() {
  renderHeader();
  renderDashboard();
  renderPresets();
  syncProfileInputs();
}

function renderHeader() {
  const modeBtn = document.getElementById("dayModeToggle");
  if (state.isTrainingDay) {
    modeBtn.textContent = `⚡ トレ日 (+${state.profile.trainCarbBonus}g C)`;
    modeBtn.classList.remove("is-off");
    modeBtn.classList.add("is-train");
  } else {
    modeBtn.textContent = "🛌 オフ日 (基準値)";
    modeBtn.classList.remove("is-train");
    modeBtn.classList.add("is-off");
  }

  const today = getTodayStr();
  const label = document.getElementById("currentDateLabel");
  label.textContent = state.selectedDate === today ? "今日" : state.selectedDate.slice(5);

  const activeDates = Object.keys(state.logs).filter(d => (state.logs[d] || []).length > 0).sort();
  const totalMeals = activeDates.reduce((acc, d) => acc + state.logs[d].length, 0);
  const lv = Math.max(1, Math.floor(totalMeals / 3) + 1);
  const ranks = ["ROOKIE", "TRAINEE", "CONTENDER", "ATHLETE", "ELITE", "PRO"];
  const rank = ranks[Math.min(ranks.length - 1, Math.floor((lv - 1) / 3))];

  document.getElementById("userLevel").textContent = lv;
  document.getElementById("userRank").textContent = rank;
  document.getElementById("userStreak").textContent = `${activeDates.length}日`;
}

function renderDashboard() {
  const targets = getActiveTargets();
  const meals = getDayLogs();

  const totals = meals.reduce(
    (acc, m) => {
      acc.p += m.p;
      acc.f += m.f;
      acc.c += m.c;
      acc.kcal += m.kcal;
      return acc;
    },
    { p: 0, f: 0, c: 0, kcal: 0 }
  );

  const remainKcal = Math.max(0, Math.round(targets.kcal - totals.kcal));
  document.getElementById("remainKcal").textContent = remainKcal;
  document.getElementById("targetKcalDisplay").textContent = `${targets.kcal} kcal`;
  document.getElementById("consumedKcalDisplay").textContent = `${Math.round(totals.kcal)} kcal`;

  const circumference = 2 * Math.PI * 72;
  const pct = Math.min(1, totals.kcal / Math.max(1, targets.kcal));
  const ring = document.getElementById("calorieRing");
  ring.style.strokeDashoffset = circumference * (1 - pct);
  ring.style.stroke = totals.kcal > targets.kcal * 1.08 ? "#f43f5e" : "#10b981";

  const macroKcal = totals.p * 4 + totals.f * 9 + totals.c * 4;
  if (macroKcal > 0) {
    const pPct = Math.round(((totals.p * 4) / macroKcal) * 100);
    const fPct = Math.round(((totals.f * 9) / macroKcal) * 100);
    const cPct = Math.max(0, 100 - pPct - fPct);
    document.getElementById("pfcRatioText").textContent = `${pPct}:${fPct}:${cPct}`;
  } else {
    document.getElementById("pfcRatioText").textContent = "0:0:0";
  }

  updateMacroBar("p", totals.p, targets.p);
  updateMacroBar("f", totals.f, targets.f);
  updateMacroBar("c", totals.c, targets.c);

  const goalNames = {
    athlete_recomp: "アスリート・維持",
    athlete_cut: "アスリート・減量",
    athlete_lean_bulk: "アスリート・クリーン増量"
  };
  document.getElementById("activeGoalBadge").textContent = goalNames[state.profile.goal] || "アスリート目標";

  const pOk = totals.p >= targets.p * 0.9;
  const fOk = totals.f <= targets.f * 1.15;
  const kcalOk = totals.kcal >= targets.kcal * 0.85 && totals.kcal <= targets.kcal * 1.1;
  document.getElementById("questBanner").classList.toggle("hidden", !(pOk && fOk && kcalOk && meals.length > 0));

  document.getElementById("mealCountBadge").textContent = `${meals.length}件`;
  const ul = document.getElementById("mealLogList");
  if (meals.length === 0) {
    ul.innerHTML = `<li class="empty-msg">まだ食事が記録されていません。「食事記録」または「AI栄養解析」から追加しましょう。</li>`;
  } else {
    ul.innerHTML = meals
      .map(
        m => `
      <li class="meal-item">
        <div>
          <div class="meal-title">${escapeHtml(m.name)}</div>
          <div class="meal-macros">${Math.round(m.kcal)}kcal ｜ P:${m.p.toFixed(1)}g / F:${m.f.toFixed(1)}g / C:${m.c.toFixed(1)}g</div>
        </div>
        <button class="del-btn" onclick="deleteMeal('${m.id}')" title="削除">🗑️</button>
      </li>`
      )
      .join("");
  }
}

function updateMacroBar(key, current, target) {
  const pct = Math.min(100, (current / Math.max(1, target)) * 100);
  const rem = Math.max(0, target - current).toFixed(1);
  document.getElementById(`${key}Current`).textContent = current.toFixed(1);
  document.getElementById(`${key}Target`).textContent = Math.round(target);
  document.getElementById(`${key}Remain`).textContent = `(残り ${rem}g)`;
  document.getElementById(`${key}Bar`).style.width = `${pct}%`;
}

function renderPresets() {
  const filter = document.getElementById("categoryFilter").value;
  const mult = Number(document.getElementById("portionMultiplier").value || 1);
  const grid = document.getElementById("presetGrid");

  const filtered = state.presets.filter(item => {
    if (filter === "all") return true;
    if (filter === "favorite") return item.favorite;
    return item.category === filter;
  });

  grid.innerHTML = filtered
    .map(item => {
      const p = (item.p * mult).toFixed(1);
      const f = (item.f * mult).toFixed(1);
      const c = (item.c * mult).toFixed(1);
      const kcal = calcKcal(item.p * mult, item.f * mult, item.c * mult);
      return `
      <button type="button" class="preset-card" onclick="addPresetMeal('${item.id}')">
        <span class="preset-name">${item.favorite ? "⭐ " : ""}${escapeHtml(item.name)}</span>
        <span class="preset-info">${kcal}kcal<br>P:${p} F:${f} C:${c}</span>
      </button>`;
    })
    .join("");
}

function addPresetMeal(id) {
  const item = state.presets.find(x => x.id === id);
  if (!item) return;
  const mult = Number(document.getElementById("portionMultiplier").value || 1);
  const label = mult === 1 ? item.name : `${item.name} ×${mult}`;
  addMealToLog({
    name: label,
    p: item.p * mult,
    f: item.f * mult,
    c: item.c * mult
  });
  switchTab("dashboard");
}

// Gemini API 共通リクエスト関数（エラー詳細取得＋モデル自動切替対応）
async function requestGeminiWithFallback(promptText, apiKey, requireJson = false) {
  const cleanKey = apiKey.replace(/\s+/g, "").trim();
  const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
  let lastErrorMsg = "";

  for (const model of models) {
    const bodyObj = {
      contents: [{ parts: [{ text: promptText }] }]
    };
    if (requireJson) {
      bodyObj.generationConfig = { responseMimeType: "application/json" };
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyObj)
      }
    );

    if (res.ok) {
      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (!rawText) throw new Error("AIからの応答が空でした。");
      return rawText;
    }

    let detail = "";
    try {
      const errJson = await res.json();
      detail = errJson.error?.message || JSON.stringify(errJson);
    } catch (_) {
      detail = await res.text();
    }
    lastErrorMsg = `[${model}] HTTP ${res.status}: ${detail}`;
  }

  throw new Error(lastErrorMsg);
}

// AI Food Analyzer (Gemini API + Smart Local Fallback)
async function analyzeFoodText() {
  const text = document.getElementById("aiFoodInput").value.trim();
  if (!text) return alert("食事内容を入力してください。");

  const btn = document.getElementById("analyzeFoodBtn");
  btn.disabled = true;
  btn.textContent = "⏳ 栄養とPFCを解析中...";

  try {
    let result;
    if (state.apiKey && state.apiKey.trim()) {
      result = await callGeminiNutritionApi(text, state.apiKey);
      document.getElementById("aiApiNotice").classList.add("hidden");
    } else {
      result = fallbackLocalNutritionAnalysis(text);
      document.getElementById("aiApiNotice").classList.remove("hidden");
    }

    latestAiParsed = result;
    document.getElementById("aiParsedName").textContent = result.name;
    document.getElementById("aiEditKcal").value = Math.round(result.kcal);
    document.getElementById("aiEditP").value = Number(result.p).toFixed(1);
    document.getElementById("aiEditF").value = Number(result.f).toFixed(1);
    document.getElementById("aiEditC").value = Number(result.c).toFixed(1);
    document.getElementById("aiCoachComment").textContent = result.comment;

    const rankBadge = document.getElementById("aiRankBadge");
    rankBadge.textContent = result.rank;
    rankBadge.className = `rank-circle rank-${result.rank}`;

    document.getElementById("aiResultCard").classList.remove("hidden");
  } catch (err) {
    alert("解析中にエラーが発生しました:\n\n" + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = "🔍 栄養とPFCバランスを解析する";
  }
}

async function callGeminiNutritionApi(foodText, apiKey) {
  const targets = getActiveTargets();
  const prompt = `あなたはアスリート専属のスポーツ栄養士です。以下の食事内容の栄養素（タンパク質p、脂質f、炭水化物c、カロリーkcal）を日本の一般的な食品成分表に基づき推定し、アスリート体型（ローファット・ハイカーボ・高タンパク）の観点からS/A/B/Cの4段階で評価してください。
現在の1日目標は P:${targets.p}g, F:${targets.f}g, C:${targets.c}g (${targets.kcal}kcal) です。

食事内容: 「${foodText}」

必ず以下のJSON形式のみで返答してください:
{"name":"要約したメニュー名","p":数値,"f":数値,"c":数値,"kcal":数値,"rank":"SまたはAまたはBまたはC","comment":"100文字以内の具体的なアスリート向けアドバイス"}`;

  const rawText = await requestGeminiWithFallback(prompt, apiKey, true);
  const cleanedJson = rawText.replace(/```json|```/g, "").trim();
  return JSON.parse(cleanedJson);
}

function fallbackLocalNutritionAnalysis(text) {
  let p = 0, f = 0, c = 0;
  const matchedNames = [];

  LOCAL_FOOD_DICTIONARY.forEach(item => {
    if (item.keywords.some(kw => text.includes(kw))) {
      const numMatch = text.match(new RegExp(`(${item.keywords.join("|")})[^0-9]{0,4}([2-5])`));
      const mult = numMatch ? Number(numMatch[2]) : 1;
      p += item.p * mult;
      f += item.f * mult;
      c += item.c * mult;
      matchedNames.push(mult > 1 ? `${item.name}×${mult}` : item.name);
    }
  });

  if (matchedNames.length === 0) {
    p = 20; f = 10; c = 50;
  }

  const kcal = calcKcal(p, f, c);
  let rank = "B";
  let comment = "標準的なバランスです。APIキーを設定すると任意の料理名でも精密にAI解析できます。";
  if (p >= 25 && f <= 12) {
    rank = "S";
    comment = "高タンパク・低脂質でアスリート体型に理想的なPFCバランスです！";
  } else if (f > 22) {
    rank = "C";
    comment = "脂質がやや高めです。次の食事は鶏むね肉や魚など低脂質な食材で調整しましょう。";
  }

  return {
    name: matchedNames.length ? matchedNames.join(" ＋ ") : text.slice(0, 24),
    p, f, c, kcal, rank, comment
  };
}

async function runDailyAiCheck() {
  const box = document.getElementById("aiDailyResult");
  const targets = getActiveTargets();
  const meals = getDayLogs();
  const totals = meals.reduce((a, m) => ({ p: a.p + m.p, f: a.f + m.f, c: a.c + m.c, kcal: a.kcal + m.kcal }), { p: 0, f: 0, c: 0, kcal: 0 });

  box.classList.remove("hidden");
  box.textContent = "⏳ 今日の栄養バランスを診断中...";

  if (!state.apiKey || !state.apiKey.trim()) {
    const remP = Math.max(0, targets.p - totals.p).toFixed(0);
    const remC = Math.max(0, targets.c - totals.c).toFixed(0);
    const overF = (totals.f - targets.f).toFixed(0);
    box.textContent =
      `【簡易バランス診断】\n` +
      `・タンパク質：あと ${remP}g 必要（鶏むね150gやプロテインで補給推奨）\n` +
      `・炭水化物：あと ${remC}g 必要（トレ前後は白米・餅・バナナが最適）\n` +
      `・脂質：${overF > 0 ? `${overF}g オーバー気味。残りはノンオイル調理を意識` : `残り ${Math.abs(overF)}g 以内で良好にコントロール中`}`;
    return;
  }

  try {
    const mealNames = meals.map(m => m.name).join("、") || "まだなし";
    const prompt = `アスリート体型を目指すユーザーの今日の食事状況を200文字以内でコーチング診断してください。
目標: P${targets.p}g / F${targets.f}g / C${targets.c}g (${targets.kcal}kcal)
現在: P${totals.p.toFixed(1)}g / F${totals.f.toFixed(1)}g / C${totals.c.toFixed(1)}g (${Math.round(totals.kcal)}kcal)
食べたもの: ${mealNames}
具体的に「あと何の食材をどれくらい食べると完璧になるか」を簡潔に提案してください。`;

    const reply = await requestGeminiWithFallback(prompt, state.apiKey, false);
    box.textContent = reply;
  } catch (e) {
    box.textContent = "診断エラー:\n" + e.message;
  }
}

function calculateAthleteTargets() {
  const gender = document.getElementById("profGender").value;
  const age = Number(document.getElementById("profAge").value);
  const height = Number(document.getElementById("profHeight").value);
  const weight = Number(document.getElementById("profWeight").value);
  const activity = Number(document.getElementById("profActivity").value);
  const goal = document.getElementById("profGoal").value;

  const bmr = gender === "male"
    ? 10 * weight + 6.25 * height - 5 * age + 5
    : 10 * weight + 6.25 * height - 5 * age - 161;

  let tdee = Math.round(bmr * activity);
  if (goal === "athlete_cut") tdee -= 350;
  if (goal === "athlete_lean_bulk") tdee += 250;

  const targetP = Math.round(weight * 2.1);
  const targetF = Math.round(weight * 0.8);
  const remainKcal = Math.max(400, tdee - (targetP * 4 + targetF * 9));
  const targetC = Math.round(remainKcal / 4);

  document.getElementById("targetKcalInput").value = tdee;
  document.getElementById("targetPInput").value = targetP;
  document.getElementById("targetFInput").value = targetF;
  document.getElementById("targetCInput").value = targetC;
}

function syncProfileInputs() {
  const p = state.profile;
  document.getElementById("profGender").value = p.gender;
  document.getElementById("profAge").value = p.age;
  document.getElementById("profHeight").value = p.height;
  document.getElementById("profWeight").value = p.weight;
  document.getElementById("profActivity").value = p.activity;
  document.getElementById("profGoal").value = p.goal;
  document.getElementById("targetKcalInput").value = p.targetKcal;
  document.getElementById("targetPInput").value = p.targetP;
  document.getElementById("targetFInput").value = p.targetF;
  document.getElementById("targetCInput").value = p.targetC;
  document.getElementById("trainCarbBonusInput").value = p.trainCarbBonus;
  document.getElementById("geminiApiKeyInput").value = state.apiKey || "";
}

function switchTab(tabName) {
  document.querySelectorAll(".tab-pane").forEach(el => el.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(el => el.classList.remove("active"));
  document.getElementById(`tab-${tabName}`).classList.add("active");
  document.querySelector(`.nav-btn[data-tab="${tabName}"]`).classList.add("active");
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]));
}

document.addEventListener("DOMContentLoaded", () => {
  loadState();
  renderAll();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(err => console.log("SW error:", err));
  }

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll(".sub-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sub-tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".sub-pane").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`sub-${btn.dataset.sub}`).classList.add("active");
    });
  });

  document.getElementById("dayModeToggle").addEventListener("click", () => {
    state.isTrainingDay = !state.isTrainingDay;
    saveState();
    renderAll();
  });

  document.getElementById("prevDateBtn").addEventListener("click", () => {
    const d = new Date(state.selectedDate);
    d.setDate(d.getDate() - 1);
    state.selectedDate = d.toISOString().split("T")[0];
    renderAll();
  });
  document.getElementById("nextDateBtn").addEventListener("click", () => {
    const d = new Date(state.selectedDate);
    d.setDate(d.getDate() + 1);
    state.selectedDate = d.toISOString().split("T")[0];
    renderAll();
  });

  document.querySelectorAll(".chip-btn").forEach(chip => {
    chip.addEventListener("click", () => {
      document.getElementById("aiFoodInput").value = chip.dataset.prompt;
    });
  });
  document.getElementById("analyzeFoodBtn").addEventListener("click", analyzeFoodText);
  document.getElementById("aiDailyCheckBtn").addEventListener("click", runDailyAiCheck);

  document.getElementById("saveAiMealBtn").addEventListener("click", () => {
    if (!latestAiParsed) return;
    addMealToLog({
      name: document.getElementById("aiParsedName").textContent,
      p: Number(document.getElementById("aiEditP").value),
      f: Number(document.getElementById("aiEditF").value),
      c: Number(document.getElementById("aiEditC").value),
      kcal: Number(document.getElementById("aiEditKcal").value)
    });
    document.getElementById("aiFoodInput").value = "";
    document.getElementById("aiResultCard").classList.add("hidden");
    switchTab("dashboard");
  });

  document.getElementById("saveAiPresetBtn").addEventListener("click", () => {
    if (!latestAiParsed) return;
    state.presets.unshift({
      id: "custom_" + Date.now(),
      name: document.getElementById("aiParsedName").textContent,
      category: "balance",
      p: Number(document.getElementById("aiEditP").value),
      f: Number(document.getElementById("aiEditF").value),
      c: Number(document.getElementById("aiEditC").value),
      favorite: true
    });
    saveState();
    renderPresets();
    alert("マイ定番に保存しました！");
  });

  document.getElementById("customMealForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = document.getElementById("customName").value.trim();
    const p = Number(document.getElementById("customP").value);
    const f = Number(document.getElementById("customF").value);
    const c = Number(document.getElementById("customC").value);
    const fav = document.getElementById("saveAsFavorite").checked;

    addMealToLog({ name, p, f, c });
    if (fav) {
      state.presets.unshift({ id: "fav_" + Date.now(), name, category: "balance", p, f, c, favorite: true });
      saveState();
    }
    e.target.reset();
    switchTab("dashboard");
  });

  document.getElementById("categoryFilter").addEventListener("change", renderPresets);
  document.getElementById("portionMultiplier").addEventListener("change", renderPresets);

  document.getElementById("calcAutoTargetsBtn").addEventListener("click", calculateAthleteTargets);
  document.getElementById("profileForm").addEventListener("submit", e => {
    e.preventDefault();
    state.profile = {
      gender: document.getElementById("profGender").value,
      age: Number(document.getElementById("profAge").value),
      height: Number(document.getElementById("profHeight").value),
      weight: Number(document.getElementById("profWeight").value),
      activity: Number(document.getElementById("profActivity").value),
      goal: document.getElementById("profGoal").value,
      targetKcal: Number(document.getElementById("targetKcalInput").value),
      targetP: Number(document.getElementById("targetPInput").value),
      targetF: Number(document.getElementById("targetFInput").value),
      targetC: Number(document.getElementById("targetCInput").value),
      trainCarbBonus: Number(document.getElementById("trainCarbBonusInput").value)
    };
    saveState();
    renderAll();
    switchTab("dashboard");
  });

  document.getElementById("openSettingsModal").addEventListener("click", () => {
    document.getElementById("settingsModal").classList.remove("hidden");
  });
  document.getElementById("closeSettingsModal").addEventListener("click", () => {
    document.getElementById("settingsModal").classList.add("hidden");
  });
  document.getElementById("saveApiKeyBtn").addEventListener("click", () => {
    state.apiKey = document.getElementById("geminiApiKeyInput").value.replace(/\s+/g, "").trim();
    saveState();
    document.getElementById("settingsModal").classList.add("hidden");
    alert("APIキーを保存しました！");
  });
  document.getElementById("exportDataBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `body_quest_backup_${getTodayStr()}.json`;
    a.click();
  });
  document.getElementById("resetTodayBtn").addEventListener("click", () => {
    if (confirm("今日の食事記録をすべて削除しますか？")) {
      state.logs[state.selectedDate] = [];
      saveState();
      renderAll();
      document.getElementById("settingsModal").classList.add("hidden");
    }
  });
});
