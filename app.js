(() => {
  const ELEMENTS = {
    metal: "金",
    wood: "木",
    water: "水",
    fire: "火",
    earth: "土",
  };

  const BEADS = [
    // 木
    {
      id: "m1",
      name: "绿檀",
      element: "wood",
      meaning: "温润沉静，宁心安神，助于修身养性。",
    },
    {
      id: "m2",
      name: "绿松石",
      element: "wood",
      meaning: "古称“松石”，被视为护身符，寓意逢凶化吉、心境通透。",
    },
    {
      id: "m3",
      name: "葡萄石",
      element: "wood",
      meaning: "如果实般饱满，象征收获圆满，与自然同频。",
    },
    // 火
    {
      id: "f1",
      name: "南红",
      element: "fire",
      meaning: "避邪化煞，温润喜庆，古有“赤玉”之称，主正阳之气。",
    },
    {
      id: "f2",
      name: "红玛瑙",
      element: "fire",
      meaning: "增强活力与勇气，驱散负面情绪，点燃内在热情。",
    },
    {
      id: "f3",
      name: "草莓晶",
      element: "fire",
      meaning: "柔和之火，寓意温暖与甜美的人际能量。",
    },
    // 水
    {
      id: "w1",
      name: "海蓝宝",
      element: "water",
      meaning: "如海水般清澈，助沟通表达，安抚情绪波动。",
    },
    {
      id: "w2",
      name: "黑曜石",
      element: "water",
      meaning: "吸纳杂念与负能量，如深海般沉稳有力。",
    },
    {
      id: "w3",
      name: "蓝晶石",
      element: "water",
      meaning: "理清思绪，提升专注与洞察力。",
    },
    // 金
    {
      id: "j1",
      name: "白水晶",
      element: "metal",
      meaning: "净化之石，放大正向意图，使五行能量更为通透。",
    },
    {
      id: "j2",
      name: "黄水晶",
      element: "metal",
      meaning: "聚财旺运，稳定自信与安全感。",
    },
    {
      id: "j3",
      name: "钛晶",
      element: "metal",
      meaning: "势如金针，寓意果断与执行力。",
    },
    // 土
    {
      id: "t1",
      name: "金太阳石",
      element: "earth",
      meaning: "阳光之石，带来自信、开阔与踏实的力量。",
    },
    {
      id: "t2",
      name: "虎眼石",
      element: "earth",
      meaning: "如大地之眼，帮助稳重决策与脚踏实地。",
    },
    {
      id: "t3",
      name: "黄铁矿",
      element: "earth",
      meaning: "金光似矿，象征资源与现实层面的丰盈。",
    },
  ];

  const SLOT_COUNT = 18;
  const LONG_PRESS_MS = 550;

  const beadShelfEl = document.getElementById("beadShelf");
  const elementBarEl = document.getElementById("elementBar");
  const traySlotsEl = document.getElementById("traySlots");
  const beadCountEl = document.getElementById("beadCount");
  const btnClear = document.getElementById("btnClear");

  const tooltipEl = document.getElementById("tooltip");
  const tooltipTitleEl = document.getElementById("tooltipTitle");
  const tooltipDescEl = document.getElementById("tooltipDesc");

  let activeFilter = "all";
  const slots = Array.from({ length: SLOT_COUNT }, () => null);

  let draggingBead = null;
  let longPressTimer = null;
  let lastPointerDownTarget = null;
  let tooltipLock = false;
  let selectedTemplateBead = null;
  let selectedTemplateEl = null;

  let touchDragGhost = null;
  let touchDragBead = null;
  let touchDragTouchId = null;
  let lastTouchClientX = 0;
  let lastTouchClientY = 0;
  let touchDragJustEnded = false;

  function createTouchDragGhost(bead, clientX, clientY) {
    const ghost = document.createElement("div");
    ghost.className = "bead bead--ghost";
    ghost.dataset.id = bead.id;
    ghost.dataset.element = bead.element;
    const inner = document.createElement("div");
    inner.className = "bead__inner";
    ghost.appendChild(inner);
    ghost.style.cssText = `position:fixed;left:${clientX}px;top:${clientY}px;transform:translate(-50%,-50%);z-index:9999;pointer-events:none;`;
    document.body.appendChild(ghost);
    return ghost;
  }

  function onTouchMove(e) {
    if (touchDragTouchId == null) return;
    const t = Array.from(e.changedTouches || e.touches || []).find((x) => x.identifier === touchDragTouchId);
    if (!t) return;
    e.preventDefault();
    lastTouchClientX = t.clientX;
    lastTouchClientY = t.clientY;
    if (touchDragGhost) {
      touchDragGhost.style.left = t.clientX + "px";
      touchDragGhost.style.top = t.clientY + "px";
    }
  }

  function onTouchEnd(e) {
    if (touchDragTouchId == null) return;
    const t = Array.from(e.changedTouches || []).find((x) => x.identifier === touchDragTouchId);
    if (!t) return;
    e.preventDefault();
    const slotEl = document.elementFromPoint(lastTouchClientX, lastTouchClientY)?.closest(".tray-slot");
    if (slotEl && touchDragBead) {
      const idx = parseInt(slotEl.dataset.index, 10);
      if (!isNaN(idx) && idx >= 0 && idx < SLOT_COUNT) placeBeadIntoSlot(touchDragBead, idx);
    }
    if (touchDragGhost && touchDragGhost.parentNode) touchDragGhost.remove();
    touchDragGhost = null;
    touchDragBead = null;
    touchDragTouchId = null;
    if (touchDragSourceEl) touchDragSourceEl.style.opacity = "";
    touchDragSourceEl = null;
    document.removeEventListener("touchmove", onTouchMove, { passive: false });
    document.removeEventListener("touchend", onTouchEnd, { passive: false });
    document.removeEventListener("touchcancel", onTouchEnd, { passive: false });
    touchDragJustEnded = true;
  }

  let touchDragSourceEl = null;

  function createShelfBead(bead) {
    const el = document.createElement("div");
    el.className = "bead";
    el.dataset.id = bead.id;
    el.dataset.element = bead.element;
    el.dataset.name = bead.name;
    el.dataset.meaning = bead.meaning;

    const inner = document.createElement("div");
    inner.className = "bead__inner";

    const label = document.createElement("div");
    label.className = "bead__label";
    label.textContent = bead.name;

    el.appendChild(inner);
    el.appendChild(label);

    el.draggable = true;

    el.addEventListener("dragstart", (e) => {
      draggingBead = bead;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", bead.id);
      requestAnimationFrame(() => {
        el.style.opacity = "0.4";
      });
    });

    el.addEventListener("dragend", () => {
      draggingBead = null;
      el.style.opacity = "";
    });

    el.addEventListener("pointerdown", (e) => {
      lastPointerDownTarget = el;
      tooltipLock = false;
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        tooltipLock = true;
        showTooltipForBead(bead, e.clientX, e.clientY);
      }, LONG_PRESS_MS);
    });

    el.addEventListener("pointerup", () => {
      clearTimeout(longPressTimer);
      if (!tooltipLock) {
        hideTooltip();
      }
    });

    el.addEventListener("pointerleave", () => {
      clearTimeout(longPressTimer);
    });

    el.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showTooltipForBead(bead, e.clientX, e.clientY);
    });

    el.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1 || touchDragGhost) return;
      const t = e.touches[0];
      touchDragBead = bead;
      touchDragTouchId = t.identifier;
      lastTouchClientX = t.clientX;
      lastTouchClientY = t.clientY;
      clearTimeout(longPressTimer);
      touchDragGhost = createTouchDragGhost(bead, t.clientX, t.clientY);
      touchDragSourceEl = el;
      el.style.opacity = "0.4";
      document.addEventListener("touchmove", onTouchMove, { passive: false });
      document.addEventListener("touchend", onTouchEnd, { passive: false });
      document.addEventListener("touchcancel", onTouchEnd, { passive: false });
    }, { passive: true });

    el.addEventListener("click", () => {
      if (touchDragJustEnded) {
        touchDragJustEnded = false;
        return;
      }
      if (selectedTemplateEl === el) {
        el.classList.remove("bead--selected");
        selectedTemplateEl = null;
        selectedTemplateBead = null;
        return;
      }
      if (selectedTemplateEl && selectedTemplateEl !== el) {
        selectedTemplateEl.classList.remove("bead--selected");
      }
      selectedTemplateEl = el;
      selectedTemplateBead = bead;
      el.classList.add("bead--selected");
    });

    return el;
  }

  function getTraySlotElement(index) {
    return traySlotsEl.querySelector(`[data-index="${index}"]`);
  }

  function refreshBeadFilter() {
    const beads = beadShelfEl.querySelectorAll(".bead");
    let visibleCount = 0;
    beads.forEach((el) => {
      const element = el.dataset.element;
      const match = activeFilter === "all" || element === activeFilter;
      el.classList.toggle("bead--hidden", !match);
      if (match) visibleCount += 1;
    });
    if (beadCountEl) {
      if (activeFilter === "all") {
        beadCountEl.textContent = `共 ${visibleCount} 颗`;
      } else {
        const label = ELEMENTS[activeFilter] || "";
        beadCountEl.textContent = `${label} 行 · ${visibleCount} 颗`;
      }
    }
  }

  function initElementFilter() {
    if (!elementBarEl) return;
    elementBarEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".element-chip");
      if (!btn) return;
      const element = btn.dataset.element;
      if (!element) return;
      activeFilter = element;
      Array.from(elementBarEl.querySelectorAll(".element-chip")).forEach((b) => {
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      refreshBeadFilter();
    });
  }

  function initBeadShelf() {
    if (!beadShelfEl) return;
    BEADS.forEach((bead) => {
      const el = createShelfBead(bead);
      beadShelfEl.appendChild(el);
    });
    refreshBeadFilter();
  }

  function beadDataToSlotContent(bead, slotIndex) {
    const container = document.createElement("div");
    container.className = "tray-slot__bead";
    container.dataset.id = bead.id;
    container.dataset.element = bead.element;
    container.dataset.name = bead.name;
    container.dataset.meaning = bead.meaning;

    const inner = document.createElement("div");
    inner.className = "tray-slot__bead-inner";

    container.appendChild(inner);

    container.addEventListener("click", () => {
      removeBeadFromSlot(slotIndex);
    });

    container.addEventListener("pointerdown", (e) => {
      lastPointerDownTarget = container;
      tooltipLock = false;
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        tooltipLock = true;
        showTooltipForBead(bead, e.clientX, e.clientY);
      }, LONG_PRESS_MS);
    });

    container.addEventListener("pointerup", () => {
      clearTimeout(longPressTimer);
      if (!tooltipLock) {
        hideTooltip();
      }
    });

    container.addEventListener("pointerleave", () => {
      clearTimeout(longPressTimer);
    });

    container.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      showTooltipForBead(bead, e.clientX, e.clientY);
    });

    return container;
  }

  function findBeadById(id) {
    return BEADS.find((b) => b.id === id) || null;
  }

  function placeBeadIntoSlot(bead, slotIndex) {
    if (!bead) return;
    const slotEl = getTraySlotElement(slotIndex);
    if (!slotEl) return;

    slots[slotIndex] = bead;

    slotEl.innerHTML = "";
    slotEl.classList.add("tray-slot--active");
    slotEl.appendChild(beadDataToSlotContent(bead, slotIndex));
  }

  function removeBeadFromSlot(slotIndex) {
    if (slotIndex == null || slotIndex < 0 || slotIndex >= SLOT_COUNT) return;
    if (!slots[slotIndex]) return;

    slots[slotIndex] = null;

    const slotEl = getTraySlotElement(slotIndex);
    if (slotEl) {
      slotEl.classList.remove("tray-slot--active");
      slotEl.innerHTML = "";
      const indexLabel = document.createElement("div");
      indexLabel.className = "tray-slot__index";
      indexLabel.textContent = String(slotIndex + 1).padStart(2, "0");
      slotEl.appendChild(indexLabel);
    }
  }

  function initTraySlots() {
    if (!traySlotsEl) return;
    traySlotsEl.innerHTML = "";

    const radius = 50;
    const centerX = 50;
    const centerY = 50;

    for (let i = 0; i < SLOT_COUNT; i += 1) {
      const angleRad = (2 * Math.PI * i) / SLOT_COUNT - Math.PI / 2;
      const x = centerX + radius * Math.cos(angleRad);
      const y = centerY + radius * Math.sin(angleRad);

      const slot = document.createElement("div");
      slot.className = "tray-slot";
      slot.dataset.index = String(i);
      slot.style.left = `${x}%`;
      slot.style.top = `${y}%`;

      const indexLabel = document.createElement("div");
      indexLabel.className = "tray-slot__index";
      indexLabel.textContent = String(i + 1).padStart(2, "0");

      slot.appendChild(indexLabel);

      slot.addEventListener("dragover", (e) => {
        if (!draggingBead) return;
        e.preventDefault();
      });

      slot.addEventListener("dragenter", (e) => {
        if (!draggingBead) return;
        e.preventDefault();
        slot.classList.add("tray-slot--active");
      });

      slot.addEventListener("dragleave", () => {
        if (!draggingBead && !slots[i]) {
          slot.classList.remove("tray-slot--active");
        }
      });

      slot.addEventListener("drop", (e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain") || draggingBead?.id;
        const bead = findBeadById(id);
        if (!bead) return;

        placeBeadIntoSlot(bead, i);
        draggingBead = null;
      });

      slot.addEventListener("click", () => {
        if (selectedTemplateBead) {
          // Place selected template bead into this slot (tap-to-place, good for mobile)
          placeBeadIntoSlot(selectedTemplateBead, i);
          return;
        }
        if (!slots[i]) return;
        removeBeadFromSlot(i);
      });

      traySlotsEl.appendChild(slot);
    }
  }

  function clearTray() {
    for (let i = 0; i < SLOT_COUNT; i += 1) {
      if (slots[i]) {
        removeBeadFromSlot(i);
      }
    }
  }

  function showTooltipForBead(bead, clientX, clientY) {
    if (!tooltipEl) return;
    tooltipTitleEl.textContent = `${bead.name} · ${ELEMENTS[bead.element] || ""}行`;
    tooltipDescEl.textContent = bead.meaning;
    tooltipEl.style.left = `${clientX}px`;
    tooltipEl.style.top = `${clientY - 16}px`;
    tooltipEl.dataset.visible = "true";
    tooltipEl.setAttribute("aria-hidden", "false");
  }

  function hideTooltip() {
    if (!tooltipEl) return;
    tooltipEl.dataset.visible = "false";
    tooltipEl.setAttribute("aria-hidden", "true");
  }

  document.addEventListener("pointerdown", (e) => {
    if (!tooltipEl) return;
    const target = e.target;
    if (target === tooltipEl || tooltipEl.contains(target)) return;
    if (target === lastPointerDownTarget) return;
    hideTooltip();
  });

  function initClearButton() {
    if (!btnClear) return;
    btnClear.addEventListener("click", () => {
      clearTray();
    });
  }

  function init() {
    initElementFilter();
    initBeadShelf();
    initTraySlots();
    initClearButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

