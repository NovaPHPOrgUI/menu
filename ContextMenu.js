/**
 * 右键菜单
 * API: $.menu({ x, y, actions })
 * actions: [{ text, icon?, action?, danger?, children?, divider? }]
 *
 * 点击必须用 composedPath 找 [data-key]：
 * mdui-icon 的 Shadow DOM 会让 jQuery 委托的 closest 匹配失败，表现为“点了没反应”。
 */
class ContextMenu {
    constructor() {
        this.$el = null;
        this.currentActions = null;
        this._onDocPointerDown = (e) => {
            if (!this.$el) return;
            if (this._eventInsideMenu(e)) return;
            this.hide();
        };
        this._onKeyDown = (e) => {
            if (e.key === 'Escape') this.hide();
        };
        this._onItemPointerDown = (e) => {
            if (e.button != null && e.button !== 0) return;

            const itemEl = this._findDataKeyEl(e);
            if (!itemEl) return;

            e.preventDefault();
            e.stopPropagation();

            const key = itemEl.getAttribute('data-key');
            const item = this.findActionByKey(this.currentActions, key);
            const fn = item?.action;
            this.hide();
            // hide 清掉 DOM 后再执行，避免 action 里弹层被同步干扰
            queueMicrotask(() => fn?.());
        };
    }

    /** @param {Event} e */
    _findDataKeyEl(e) {
        const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
        for (const n of path) {
            if (n?.getAttribute && n.hasAttribute('data-key')) return n;
        }
        return e.target?.closest?.('[data-key]') || null;
    }

    /** 点是否落在菜单内（含 Shadow DOM） */
    _eventInsideMenu(e) {
        const root = this.$el?.[0];
        if (!root) return false;
        if (typeof e.composedPath === 'function' && e.composedPath().includes(root)) {
            return true;
        }
        return root.contains(e.target);
    }

    /**
     * @param {{x:number,y:number,actions:Array}} options
     */
    show(options) {
        this.hide();
        this.currentActions = options.actions || [];

        this.$el = $(`<div class="context-menu">${this.buildMenuItems(this.currentActions)}</div>`);
        this.$el.css({ left: `${options.x}px`, top: `${options.y}px` });
        $('body').append(this.$el);

        this.bindMenuEvents();
        this.clampPosition();

        // 延后绑定关闭，避开打开菜单的那次指针手势
        setTimeout(() => {
            document.addEventListener('pointerdown', this._onDocPointerDown, true);
            document.addEventListener('keydown', this._onKeyDown, true);
        }, 50);
    }

    buildMenuItems(actions, prefix = '') {
        let html = '';

        actions.forEach((action, index) => {
            if (action.type === 'divider') {
                html += '<div class="context-menu-divider"></div>';
                return;
            }

            const key = prefix === '' ? String(index) : `${prefix}-${index}`;
            const safeText = $.escapeHtml ? $.escapeHtml(action.text || '') : (action.text || '');
            const safeIcon = action.icon ? ($.escapeHtml ? $.escapeHtml(action.icon) : action.icon) : '';
            const iconHtml = safeIcon ? `<mdui-icon name="${safeIcon}"></mdui-icon>` : '';

            if (action.children && action.children.length > 0) {
                html += `
                    <div class="context-menu-item has-children">
                        ${iconHtml}
                        <span class="context-menu-label">${safeText}</span>
                        <mdui-icon name="keyboard_arrow_right" class="context-menu-arrow"></mdui-icon>
                        <div class="context-menu">${this.buildMenuItems(action.children, key)}</div>
                    </div>
                `;
            } else {
                const dangerClass = action.danger ? ' danger' : '';
                html += `
                    <div class="context-menu-item${dangerClass}" data-key="${key}">
                        ${iconHtml}
                        <span class="context-menu-label">${safeText}</span>
                    </div>
                `;
            }

            if (action.divider || (index < actions.length - 1 && actions[index + 1].danger)) {
                html += '<div class="context-menu-divider"></div>';
            }
        });

        return html;
    }

    bindMenuEvents() {
        const root = this.$el[0];
        root.addEventListener('pointerdown', this._onItemPointerDown);

        this.$el.on('mouseenter', '.has-children', function () {
            const $submenu = $(this).children('.context-menu');
            if (!$submenu.length) return;

            $submenu.css({ left: '', right: '', top: '', bottom: '' });

            const rect = $submenu[0].getBoundingClientRect();
            const styles = {};
            if (rect.right > window.innerWidth) {
                styles.left = 'auto';
                styles.right = '100%';
            }
            if (rect.bottom > window.innerHeight) {
                styles.top = 'auto';
                styles.bottom = '0';
            }
            $submenu.css(styles);
        });
    }

    findActionByKey(actions, key) {
        if (!actions) return null;

        const parts = String(key).split('-').map(Number);
        let list = actions;
        let action = null;

        for (const i of parts) {
            action = list[i];
            if (!action) return null;
            list = action.children || [];
        }
        return action;
    }

    clampPosition() {
        const el = this.$el[0];
        const rect = el.getBoundingClientRect();
        let left = parseFloat(el.style.left);
        let top = parseFloat(el.style.top);

        if (left + rect.width > window.innerWidth) {
            left = Math.max(8, window.innerWidth - rect.width - 8);
        }
        if (top + rect.height > window.innerHeight) {
            top = Math.max(8, window.innerHeight - rect.height - 8);
        }
        if (left < 0) left = 8;
        if (top < 0) top = 8;

        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
    }

    hide() {
        document.removeEventListener('pointerdown', this._onDocPointerDown, true);
        document.removeEventListener('keydown', this._onKeyDown, true);
        $(document).off('.contextmenu');
        if (this.$el) {
            this.$el[0]?.removeEventListener('pointerdown', this._onItemPointerDown);
            this.$el.remove();
            this.$el = null;
        }
        this.currentActions = null;
    }

    destroy() {
        this.hide();
    }
}

window.contextMenuInstance = new ContextMenu();

$.menu = function (options) {
    window.contextMenuInstance.show(options);
};
