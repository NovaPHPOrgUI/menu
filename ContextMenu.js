/**
 * 右键菜单组件
 * API: $.menu({ x, y, actions })
 * actions: [{ text, icon?, action?, danger?, children? }]
 *
 * 用 mousedown 选中项（不是 click）：
 * mdui-icon 的 Shadow DOM 会让 document 的 contains(e.target) 误判为“点在外面”，
 * 菜单先被拆掉，click 永远到不了 action。
 */
class ContextMenu {
    constructor() {
        this.$el = null;
        this.currentActions = null;
        this._onDocDown = (e) => {
            if (!this.$el) return;
            if (this._eventInsideMenu(e)) return;
            this.hide();
        };
        this._onKeyDown = (e) => {
            if (e.key === 'Escape') {
                this.hide();
            }
        };
    }

    /** 点是否落在菜单内（含 mdui-icon Shadow DOM） */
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
        this.currentActions = options.actions;

        this.$el = $(`<div class="context-menu">${this.buildMenuItems(options.actions)}</div>`);
        this.$el.css({ left: `${options.x}px`, top: `${options.y}px` });
        $('body').append(this.$el);

        this.bindMenuEvents();
        this.clampPosition();

        // 延后绑定，避免打开菜单的那次按键立刻关掉
        setTimeout(() => {
            $(document).on('mousedown.contextmenu', this._onDocDown);
            $(document).on('keydown.contextmenu', this._onKeyDown);
        }, 0);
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

            // 兼容原有 danger 逻辑，同时支持显式 action.divider
            if (action.divider || (index < actions.length - 1 && actions[index + 1].danger)) {
                html += '<div class="context-menu-divider"></div>';
            }
        });

        return html;
    }

    bindMenuEvents() {
        // mousedown + stopPropagation：先于 document 关闭逻辑，避开 Shadow DOM 误判
        this.$el.on('mousedown', '[data-key]', (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();

            const key = $(e.currentTarget).attr('data-key');
            const item = this.findActionByKey(this.currentActions, key);
            const fn = item?.action;
            this.hide();
            fn?.();
        });

        // 动态处理子菜单溢出问题
        this.$el.on('mouseenter', '.has-children', function () {
            const $submenu = $(this).children('.context-menu');
            if (!$submenu.length) return;

            // 重置样式以获取真实布局尺寸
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
            if (!action) {
                return null;
            }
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
        if (left < 0) {
            left = 8;
        }
        if (top < 0) {
            top = 8;
        }

        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
    }

    hide() {
        $(document).off('.contextmenu');
        if (this.$el) {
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
