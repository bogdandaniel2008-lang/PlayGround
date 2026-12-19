(() => {
  const stages = [
    { name: 'Unwind massage', short: 'Massage', icon: '☼', tool: 'massage', verb: 'massage', instruction: 'Give a slow, soothing massage', count: 4, points: [[330, 290], [421, 386], [328, 477], [378, 550]], toolIcon: '✳', subtitle: 'WARM OIL' },
    { name: 'Nourishing oil', short: 'Nourish', icon: '❋', tool: 'oil', verb: 'nourish', instruction: 'Smooth in a little nourishing oil', count: 4, points: [[282, 325], [424, 305], [285, 460], [411, 510]], toolIcon: '♧', subtitle: 'BOTANICAL BLEND' },
    { name: 'Red gloss finish', short: 'Red gloss', icon: '✦', tool: 'polish', verb: 'gloss', instruction: 'Add a glossy finish to those red tips', count: 5, points: [[177, 157], [252, 113], [342, 91], [435, 111], [536, 153]], toolIcon: '♥', subtitle: 'SIGNATURE RED' }
  ];
  const clients = [
    { name: 'Maya', label: "Maya's reset", quote: '“I could use a little me-time.”', request: 'A slow, luxurious reset', tip: 48, initial: 'M', tint: 'linear-gradient(140deg,#e8ba9e,#c88982)' },
    { name: 'Lena', label: "Lena's little escape", quote: '“A little sparkle always helps.”', request: 'A treat-yourself moment', tip: 62, initial: 'L', tint: 'linear-gradient(140deg,#cbb6d3,#a786ac)' },
    { name: 'Nina', label: "Nina's soft landing", quote: '“I have been on my feet all day!”', request: 'A well-earned wind-down', tip: 55, initial: 'N', tint: 'linear-gradient(140deg,#eccf9e,#c28d71)' }
  ];
  const tools = [
    { id: 'massage', icon: '✳', name: 'Warm massage', note: 'SLOW & SOOTHING' },
    { id: 'oil', icon: '♧', name: 'Botanical oil', note: 'SOFTEN & NOURISH' },
    { id: 'polish', icon: '♥', name: 'Red gloss', note: 'THAT FINAL SHINE' }
  ];
  const $ = (id) => document.getElementById(id);
  const state = { client: 0, stage: 0, hits: 0, active: false, finished: false, coins: 240, completed: 0, selectedTool: null, sound: true };
  const targetLayer = $('targetLayer');
  const effectsLayer = $('effectsLayer');
  let toastTimer;
  let audioContext;
  const currentClient = () => clients[state.client];
  const currentStage = () => stages[state.stage];

  function renderClient() {
    const client = currentClient();
    $('clientName').textContent = `Meet ${client.name}`;
    $('clientQuote').textContent = client.quote;
    $('orderClient').textContent = client.label;
    $('orderNumber').textContent = `#00${state.client + 1}`;
    $('tipAmount').textContent = client.tip;
    $('sceneCaption').textContent = `CLIENT 0${state.client + 1}  ·  SOAKED & READY`;
    document.querySelectorAll('.client-avatar').forEach((el) => {
      el.textContent = client.initial;
      el.style.background = client.tint;
    });
    $('sceneTitle').textContent = state.finished ? 'Another happy set of steps' : 'A little foot therapy';
    $('progressText').textContent = `${state.finished ? 3 : state.stage} / 3 steps`;
    $('progressBar').style.width = `${(state.finished ? 100 : state.stage / stages.length * 100)}%`;
    renderSteps();
  }

  function renderSteps() {
    $('stepsList').innerHTML = stages.map((step, index) => {
      const done = index < state.stage || state.finished;
      const active = index === state.stage && !state.finished;
      const status = done ? 'DONE ✓' : active ? (state.active ? `${state.hits}/${step.count}` : 'UP NEXT') : 'COMING UP';
      return `<div class="step-row ${done ? 'done' : ''} ${active ? 'active' : ''}"><span class="step-icon">${done ? '✓' : step.icon}</span><span class="step-copy"><strong>${step.name}</strong><small>${step.instruction}</small></span><span class="step-status">${status}</span></div>`;
    }).join('');
  }

  function renderTools() {
    const activeId = currentStage()?.tool;
    $('toolGrid').innerHTML = tools.map((tool) => {
      const selected = state.selectedTool === tool.id;
      const locked = state.active && tool.id !== activeId;
      return `<button class="tool-button ${selected ? 'selected' : ''} ${locked ? 'locked' : ''}" data-tool="${tool.id}" ${locked ? 'disabled' : ''} aria-pressed="${selected}"><span class="tool-icon">${tool.icon}</span><strong>${tool.name}</strong><small>${tool.note}</small></button>`;
    }).join('');
    document.querySelectorAll('.tool-button').forEach((button) => button.addEventListener('click', () => selectTool(button.dataset.tool)));
  }

  function syncButton() {
    const main = $('actionButton');
    const next = $('nextButton');
    if (state.finished) {
      main.classList.add('hidden');
      next.classList.remove('hidden');
      next.innerHTML = state.completed >= 3 ? 'START A NEW SHIFT <span>↻</span>' : 'MEET YOUR NEXT CLIENT <span>→</span>';
      return;
    }
    next.classList.add('hidden');
    main.classList.remove('hidden');
    main.disabled = !state.selectedTool || (state.active && state.selectedTool !== currentStage().tool);
    $('actionButtonText').textContent = state.active ? 'READY — TAP THE HIGHLIGHTS' : 'BEGIN TREATMENT';
  }

  function selectTool(id) {
    if (state.active && id !== currentStage().tool) return;
    state.selectedTool = id;
    renderTools();
    syncButton();
    if (!state.active) $('hintText').textContent = `${currentStage().instruction}. Choose it to begin your treatment.`;
  }

  function drawTargets() {
    targetLayer.innerHTML = '';
    if (!state.active || state.finished) return;
    const stage = currentStage();
    stage.points.forEach(([x, y], index) => {
      const done = index < state.hits;
      const target = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      target.setAttribute('class', `target${done ? ' done' : ''}`);
      target.setAttribute('data-point', index);
      target.setAttribute('transform', `translate(${x} ${y})`);
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('r', stage.tool === 'polish' ? '18' : '22');
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('y', '0.5');
      text.textContent = done ? '✓' : stage.tool === 'massage' ? '✳' : stage.tool === 'oil' ? '✧' : '✦';
      target.append(circle, text);
      target.addEventListener('click', (event) => { event.stopPropagation(); handleTarget(index, x, y); });
      targetLayer.appendChild(target);
    });
  }

  function startTreatment() {
    if (state.finished || !state.selectedTool) return;
    if (state.selectedTool !== currentStage().tool) {
      const rightTool = tools.find((tool) => tool.id === currentStage().tool);
      $('hintText').textContent = `This step calls for ${rightTool.name.toLowerCase()}. Pick that tool to continue.`;
      showToast(`Next up: ${rightTool.name.toLowerCase()}`);
      return;
    }
    state.active = true;
    $('hintText').textContent = `${currentStage().instruction}. Tap each of the ${currentStage().count} glowing spots.`;
    drawTargets();
    renderSteps();
    renderTools();
    syncButton();
    tone(510, .08);
  }

  function handleTarget(index, x, y) {
    if (!state.active || index !== state.hits || !currentStage()) return;
    state.hits++;
    effect(x, y, currentStage().tool);
    tone(540 + state.hits * 60, .12);
    if (state.hits >= currentStage().count) {
      const completedStage = currentStage();
      state.stage++;
      state.hits = 0;
      state.active = false;
      targetLayer.innerHTML = '';
      if (completedStage.tool === 'polish') document.querySelectorAll('.nail').forEach((nail) => nail.classList.add('polished'));
      $('hintText').textContent = state.stage === stages.length
        ? 'Every step, finished with care. Your client is ready to see the result!'
        : `Beautiful work! ${stages[state.stage].instruction} is up next.`;
      if (state.stage === stages.length) completeJob();
      else state.selectedTool = null;
      showToast(state.stage === stages.length ? 'A perfect little foot ritual! ✦' : `${completedStage.name} — lovely work!`);
    } else {
      $('hintText').textContent = `${currentStage().instruction}. ${currentStage().count - state.hits} more to go.`;
    }
    renderClient();
    renderTools();
    syncButton();
    drawTargets();
  }

  function effect(x, y, tool) {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('class', 'pop');
    group.setAttribute('transform', `translate(${x} ${y})`);
    if (tool === 'massage') {
      for (let i = 0; i < 3; i++) {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M${-13 + i * 13} -6q-4 5 0 10`);
        path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#fff9ee'); path.setAttribute('stroke-width', '3'); path.setAttribute('stroke-linecap', 'round'); group.appendChild(path);
      }
    } else if (tool === 'oil') {
      const drop = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      drop.setAttribute('d', 'M0 -15 C-4 -8 -12 1 -11 8 A11 11 0 0 0 11 8 C12 1 4 -8 0 -15Z');
      drop.setAttribute('fill', '#d2b776'); drop.setAttribute('stroke', '#fff7df'); drop.setAttribute('stroke-width', '2'); group.appendChild(drop);
    } else {
      for (let i = 0; i < 4; i++) {
        const star = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        const angle = Math.PI * i / 2;
        const dx = Math.cos(angle) * 13; const dy = Math.sin(angle) * 13;
        star.setAttribute('d', `M${dx} ${dy - 4}l1.2 2.8 2.8 1.2-2.8 1.2L${dx} ${dy + 4}l-1.2-2.8-2.8-1.2 2.8-1.2Z`);
        star.setAttribute('class', 'spark-effect'); group.appendChild(star);
      }
    }
    effectsLayer.appendChild(group);
    setTimeout(() => group.remove(), 550);
    if (tool === 'polish') {
      const nail = document.querySelector(`.nail[data-zone="nail-${state.hits}"]`);
      if (nail) nail.classList.add('polished');
    }
  }

  function completeJob() {
    state.finished = true;
    state.completed++;
    const earned = currentClient().tip + 72;
    state.coins += earned;
    $('wallet').textContent = state.coins;
    $('scene').classList.add('is-finished');
    $('sceneTitle').textContent = 'Another happy set of steps';
    $('sceneCaption').textContent = 'TREATMENT COMPLETE  ·  SOLE MATE APPROVED';
    $('hintText').textContent = `A little care goes a long way. You earned ${earned} coins — lovely work!`;
    $('progressBar').style.width = '100%';
    $('progressText').textContent = '3 / 3 steps';
    $('day-count');
    tone(790, .14);
    setTimeout(() => tone(990, .18), 120);
  }

  function nextClient() {
    if (state.completed >= 3) {
      state.completed = 0;
      state.client = 0;
      state.coins += 60;
      showToast('A fresh new shift — here we go! +60 coins');
    } else {
      state.client = (state.client + 1) % clients.length;
      showToast(`Welcome, ${clients[state.client].name}! ✦`);
    }
    state.stage = 0;
    state.hits = 0;
    state.active = false;
    state.finished = false;
    state.selectedTool = null;
    document.querySelectorAll('.nail').forEach((nail) => nail.classList.remove('polished'));
    $('scene').classList.remove('is-finished');
    $('hintText').textContent = 'Choose a treatment, then tap the glowing spots on the foot.';
    renderClient(); renderTools(); syncButton(); drawTargets();
  }

  function showToast(message) {
    const toast = $('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function tone(frequency, duration) {
    if (!state.sound) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'sine'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch { /* Audio is optional; the game remains playable without it. */ }
  }

  $('actionButton').addEventListener('click', startTreatment);
  $('nextButton').addEventListener('click', nextClient);
  $('soundButton').addEventListener('click', () => {
    state.sound = !state.sound;
    $('soundButton').textContent = state.sound ? '♫' : '♩';
    $('soundButton').setAttribute('aria-label', state.sound ? 'Turn sound off' : 'Turn sound on');
    showToast(state.sound ? 'Sound on' : 'Sound off');
    if (state.sound) tone(660, .1);
  });
  $('resetView').addEventListener('click', () => {
    $('footArt').classList.remove('view-reset');
    void $('footArt').offsetWidth;
    $('footArt').classList.add('view-reset');
  });

  renderClient(); renderTools(); syncButton();
})();
