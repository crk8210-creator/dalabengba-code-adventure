/**
 * 圖像化積木編輯器（支援拖拉吸附、點擊加入、C 型巢狀迴圈/條件/函式、即時積木計數）
 */
(function (global) {
  const BLOCK_DEFS = {
    forward: {
      type: 'forward',
      category: 'motion',
      catName: '移動',
      label: '⬆️ 向前走 1 格',
      hasChildren: false
    },
    turnLeft: {
      type: 'turnLeft',
      category: 'motion',
      catName: '移動',
      label: '↺ 向左轉 90°',
      hasChildren: false
    },
    turnRight: {
      type: 'turnRight',
      category: 'motion',
      catName: '移動',
      label: '↻ 向右轉 90°',
      hasChildren: false
    },
    jump: {
      type: 'jump',
      category: 'action',
      catName: '動作',
      label: '🦘 向前跳躍（跨過 1 格）',
      hasChildren: false
    },
    attack: {
      type: 'attack',
      category: 'action',
      catName: '動作',
      label: '⚔️ 揮劍攻擊前方',
      hasChildren: false
    },
    pickup: {
      type: 'pickup',
      category: 'action',
      catName: '動作',
      label: '✋ 拾取寶物',
      hasChildren: false
    },
    repeat: {
      type: 'repeat',
      category: 'control',
      catName: '迴圈控制',
      label: '🔁 重複',
      hasCount: true,
      defaultCount: 3,
      hasChildren: true
    },
    repeatUntilGoal: {
      type: 'repeatUntilGoal',
      category: 'control',
      catName: '迴圈控制',
      label: '♾️ 重複直到抵達終點',
      hasChildren: true
    },
    ifAhead: {
      type: 'ifAhead',
      category: 'logic',
      catName: '條件判斷',
      label: '❓ 如果前方有',
      hasCondition: true,
      defaultCondition: 'slime',
      hasChildren: true
    },
    ifElseAhead: {
      type: 'ifElseAhead',
      category: 'logic',
      catName: '條件判斷',
      label: '🔀 如果前方有',
      hasCondition: true,
      defaultCondition: 'trap',
      hasChildren: true,
      hasElse: true
    },
    defineCombo: {
      type: 'defineCombo',
      category: 'func',
      catName: '函式必殺技',
      label: '📦 定義「勇者連擊」',
      hasChildren: true
    },
    callCombo: {
      type: 'callCombo',
      category: 'func',
      catName: '函式必殺技',
      label: '⚡ 使出「勇者連擊」',
      hasChildren: false
    }
  };

  let uidCounter = 1;
  let draggedEl = null;
  let dragSourceType = null; // 'toolbox' | 'workspace'
  let currentMaxBlocks = 10;

  const BlockEditor = {
    BLOCK_DEFS,

    init() {
      const root = document.getElementById('workspace-root');
      this.bindDropZone(root);
    },

    renderToolbox(allowedTypes, maxBlocks) {
      currentMaxBlocks = maxBlocks || 10;
      const toolbox = document.getElementById('toolbox-list');
      toolbox.innerHTML = '';

      const grouped = {};
      allowedTypes.forEach(type => {
        const def = BLOCK_DEFS[type];
        if (!def) return;
        if (!grouped[def.catName]) grouped[def.catName] = [];
        grouped[def.catName].push(def);
      });

      Object.keys(grouped).forEach(catName => {
        const catLabel = document.createElement('div');
        catLabel.className = 'toolbox-category';
        catLabel.textContent = catName;
        toolbox.appendChild(catLabel);

        grouped[catName].forEach(def => {
          const item = this.createToolboxBlock(def);
          toolbox.appendChild(item);
        });
      });

      this.updateCounter();
    },

    createToolboxBlock(def) {
      const el = document.createElement('div');
      el.className = `code-block cat-${def.category}`;
      el.draggable = true;
      el.dataset.type = def.type;

      const header = document.createElement('div');
      header.className = 'block-header';
      const label = document.createElement('span');
      label.className = 'block-label';
      let text = def.label;
      if (def.hasCount) text += ` [${def.defaultCount} 次]`;
      if (def.hasCondition) text += ' [條件]';
      label.textContent = text;
      header.appendChild(label);
      el.appendChild(header);

      // 拖曳開始
      el.addEventListener('dragstart', e => {
        draggedEl = null;
        dragSourceType = 'toolbox';
        e.dataTransfer.setData('text/plain', def.type);
        e.dataTransfer.effectAllowed = 'copy';
        if (global.AudioEngine) global.AudioEngine.playClick();
      });

      // 點擊直接加入工作區（方便觸控板與平板操作）
      el.addEventListener('click', () => {
        const root = document.getElementById('workspace-root');
        const newBlock = this.createWorkspaceBlock(def.type);
        root.appendChild(newBlock);
        this.refreshPlaceholder();
        this.updateCounter();
        if (global.AudioEngine) global.AudioEngine.playSnap();
      });

      return el;
    },

    createWorkspaceBlock(type, options = {}) {
      const def = BLOCK_DEFS[type];
      const uid = `blk_${uidCounter++}`;

      const el = document.createElement('div');
      el.className = `code-block cat-${def.category}`;
      el.draggable = true;
      el.dataset.type = type;
      el.dataset.uid = uid;

      const header = document.createElement('div');
      header.className = 'block-header';

      const label = document.createElement('div');
      label.className = 'block-label';

      const titleSpan = document.createElement('span');
      titleSpan.textContent = def.label;
      label.appendChild(titleSpan);

      if (def.hasCount) {
        const input = document.createElement('input');
        input.type = 'number';
        input.className = 'block-input';
        input.min = 1;
        input.max = 20;
        input.value = options.count || def.defaultCount;
        input.addEventListener('mousedown', e => e.stopPropagation());
        input.addEventListener('click', e => e.stopPropagation());
        label.appendChild(input);

        const suffix = document.createElement('span');
        suffix.textContent = '次';
        label.appendChild(suffix);
      }

      if (def.hasCondition) {
        const sel = document.createElement('select');
        sel.className = 'block-select';
        [
          { val: 'trap', text: '尖刺陷阱' },
          { val: 'slime', text: '史萊姆' },
          { val: 'thorn', text: '荊棘' },
          { val: 'dragon', text: '惡龍' }
        ].forEach(opt => {
          const o = document.createElement('option');
          o.value = opt.val;
          o.textContent = opt.text;
          if ((options.condition || def.defaultCondition) === opt.val) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener('mousedown', e => e.stopPropagation());
        sel.addEventListener('click', e => e.stopPropagation());
        label.appendChild(sel);

        const suffix = document.createElement('span');
        suffix.textContent = '執行';
        label.appendChild(suffix);
      }

      const delBtn = document.createElement('button');
      delBtn.className = 'block-delete';
      delBtn.title = '刪除此積木';
      delBtn.textContent = '✕';
      delBtn.addEventListener('click', e => {
        e.stopPropagation();
        el.remove();
        this.refreshPlaceholder();
        this.updateCounter();
        if (global.AudioEngine) global.AudioEngine.playClick();
      });

      header.appendChild(label);
      header.appendChild(delBtn);
      el.appendChild(header);

      if (def.hasChildren) {
        const childrenBox = document.createElement('div');
        childrenBox.className = 'block-children';
        childrenBox.dataset.slot = 'children';
        this.bindDropZone(childrenBox);
        el.appendChild(childrenBox);

        if (def.hasElse) {
          const elseDiv = document.createElement('div');
          elseDiv.className = 'block-else-divider';
          elseDiv.textContent = '否則執行';
          el.appendChild(elseDiv);

          const elseBox = document.createElement('div');
          elseBox.className = 'block-children';
          elseBox.dataset.slot = 'elseChildren';
          this.bindDropZone(elseBox);
          el.appendChild(elseBox);
        }

        const footer = document.createElement('div');
        footer.className = 'block-footer';
        el.appendChild(footer);
      }

      // 工作區內拖曳排序與巢狀移動
      el.addEventListener('dragstart', e => {
        e.stopPropagation();
        draggedEl = el;
        dragSourceType = 'workspace';
        e.dataTransfer.setData('text/plain', type);
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => { el.style.opacity = '0.45'; }, 0);
      });

      el.addEventListener('dragend', () => {
        el.style.opacity = '1';
        draggedEl = null;
        dragSourceType = null;
        document.querySelectorAll('.drag-over').forEach(z => z.classList.remove('drag-over'));
      });

      return el;
    },

    bindDropZone(zone) {
      zone.addEventListener('dragover', e => {
        e.preventDefault();
        e.stopPropagation();
        zone.classList.add('drag-over');
      });

      zone.addEventListener('dragleave', e => {
        e.stopPropagation();
        zone.classList.remove('drag-over');
      });

      zone.addEventListener('drop', e => {
        e.preventDefault();
        e.stopPropagation();
        zone.classList.remove('drag-over');

        let blockToInsert = null;
        if (dragSourceType === 'workspace' && draggedEl) {
          // 防止把父積木拖進自己的子容器
          if (draggedEl === zone || draggedEl.contains(zone)) return;
          blockToInsert = draggedEl;
        } else {
          const type = e.dataTransfer.getData('text/plain');
          if (!BLOCK_DEFS[type]) return;
          blockToInsert = this.createWorkspaceBlock(type);
        }

        // 依滑鼠 Y 座標決定插入位置
        const afterEl = this.getDragAfterElement(zone, e.clientY);
        if (afterEl) {
          zone.insertBefore(blockToInsert, afterEl);
        } else {
          zone.appendChild(blockToInsert);
        }

        this.refreshPlaceholder();
        this.updateCounter();
        if (global.AudioEngine) global.AudioEngine.playSnap();
      });
    },

    getDragAfterElement(container, y) {
      const siblingBlocks = Array.from(container.children).filter(
        child => child.classList.contains('code-block') && child !== draggedEl
      );
      let closest = { offset: Number.NEGATIVE_INFINITY, element: null };
      siblingBlocks.forEach(child => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
          closest = { offset, element: child };
        }
      });
      return closest.element;
    },

    clearWorkspace() {
      const root = document.getElementById('workspace-root');
      root.querySelectorAll('.code-block').forEach(b => b.remove());
      this.refreshPlaceholder();
      this.updateCounter();
    },

    refreshPlaceholder() {
      const root = document.getElementById('workspace-root');
      const placeholder = document.getElementById('empty-placeholder');
      if (!placeholder) return;
      const hasBlocks = root.querySelector('.code-block') !== null;
      placeholder.style.display = hasBlocks ? 'none' : 'block';
    },

    countBlocks() {
      const root = document.getElementById('workspace-root');
      return root.querySelectorAll('.code-block').length;
    },

    updateCounter() {
      const count = this.countBlocks();
      const counterEl = document.getElementById('block-counter');
      if (!counterEl) return;
      if (currentMaxBlocks >= 99) {
        counterEl.textContent = `已用積木：${count}（自由創作）`;
        counterEl.classList.remove('over-limit');
      } else {
        counterEl.textContent = `已用積木：${count} / 建議上限 ${currentMaxBlocks}`;
        if (count > currentMaxBlocks) {
          counterEl.classList.add('over-limit');
        } else {
          counterEl.classList.remove('over-limit');
        }
      }
    },

    serializeContainer(container) {
      const nodes = [];
      Array.from(container.children).forEach(child => {
        if (!child.classList.contains('code-block')) return;
        const type = child.dataset.type;
        const uid = child.dataset.uid;
        const node = { type, uid };

        const countInput = child.querySelector(':scope > .block-header .block-input');
        if (countInput) {
          node.count = Math.max(1, Math.min(20, parseInt(countInput.value, 10) || 1));
        }

        const condSelect = child.querySelector(':scope > .block-header .block-select');
        if (condSelect) {
          node.condition = condSelect.value;
        }

        const childrenSlot = child.querySelector(':scope > .block-children[data-slot="children"]');
        if (childrenSlot) {
          node.children = this.serializeContainer(childrenSlot);
        }

        const elseSlot = child.querySelector(':scope > .block-children[data-slot="elseChildren"]');
        if (elseSlot) {
          node.elseChildren = this.serializeContainer(elseSlot);
        }

        nodes.push(node);
      });
      return nodes;
    },

    getProgram() {
      const root = document.getElementById('workspace-root');
      const allNodes = this.serializeContainer(root);
      let comboDef = [];
      const mainNodes = [];

      allNodes.forEach(node => {
        if (node.type === 'defineCombo') {
          comboDef = node.children || [];
        } else {
          mainNodes.push(node);
        }
      });

      return { mainNodes, comboDef };
    },

    highlightBlock(uid) {
      document.querySelectorAll('.code-block.executing').forEach(el => {
        el.classList.remove('executing');
      });
      if (uid) {
        const target = document.querySelector(`.code-block[data-uid="${uid}"]`);
        if (target) {
          target.classList.add('executing');
        }
      }
    }
  };

  global.BlockEditor = BlockEditor;
})(window);
